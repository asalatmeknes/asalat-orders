-- =====================================================================
-- Asalat Orders — Supabase database (trial version 1)
-- Paste the whole file into Supabase → SQL Editor → Run.
-- It can be run again: it DELETES the app data and rebuilds the tables
-- (trial data only). Accounts in Authentication are not deleted.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------- clean rebuild ----------
drop table if exists public.docs cascade;
drop table if exists public.leases cascade;
drop table if exists public.profiles cascade;
drop function if exists public.is_active() cascade;
drop function if exists public.is_manager() cascade;
drop function if exists public.handle_new_user() cascade;
drop function if exists public.docs_stamp() cascade;
drop function if exists public.acquire_lease(text, text, int) cascade;
drop function if exists public.login_identity(text) cascade;
drop function if exists public.set_my_contact(text, text, text) cascade;
drop function if exists public.admin_set_password(uuid, text) cascade;
drop function if exists public.admin_set_profile(uuid, text, text, text, text) cascade;

-- ---------- accounts: role and status (the source of truth for permissions) ----------
create table public.profiles(
  uid        uuid primary key references auth.users(id) on delete cascade,
  role       text not null default 'worker'  check (role in ('manager','worker')),
  status     text not null default 'pending' check (status in ('pending','active','suspended','deleted')),
  name       text not null default '',
  phone      text not null default '',
  email      text not null default '',
  worker_id  text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- app data: one JSON document per path (orders/<id>, clients/<id>, meta/settings …) ----------
create table public.docs(
  path       text primary key check (path ~ '^[A-Za-z0-9_-]+/[A-Za-z0-9_.:-]+(/[A-Za-z0-9_-]+/[A-Za-z0-9_.:-]+)*$'),
  col        text not null,
  data       jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid
);
create index docs_col_idx on public.docs(col);

-- short locks used by order numbering and backups
create table public.leases(
  path   text primary key,
  holder text not null,
  until  timestamptz not null
);

-- ---------- helpers ----------
create or replace function public.is_active() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles where uid = auth.uid() and status = 'active')
$$;
create or replace function public.is_manager() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles where uid = auth.uid() and status = 'active' and role = 'manager')
$$;

create or replace function public.docs_stamp() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  new.col := regexp_replace(new.path, '/[^/]+$', '');
  return new;
end $$;
create trigger docs_stamp before insert or update on public.docs
for each row execute function public.docs_stamp();

-- first account = manager (active); every later account = worker waiting for the manager's approval
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare has_mgr boolean;
begin
  perform pg_advisory_xact_lock(7049);
  select exists(select 1 from public.profiles where role = 'manager' and status <> 'deleted') into has_mgr;
  insert into public.profiles(uid, role, status, name, phone, email)
  values (new.id,
          case when has_mgr then 'worker' else 'manager' end,
          case when has_mgr then 'pending' else 'active' end,
          coalesce(new.raw_user_meta_data->>'name', ''),
          coalesce(new.raw_user_meta_data->>'phone', ''),
          coalesce(new.raw_user_meta_data->>'email', ''));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------- row level security ----------
alter table public.profiles enable row level security;
alter table public.docs     enable row level security;
alter table public.leases   enable row level security;   -- no policy: only reachable through acquire_lease()

create policy profiles_read on public.profiles for select to authenticated
  using (uid = auth.uid() or public.is_manager());
create policy profiles_manage on public.profiles for update to authenticated
  using (public.is_manager()) with check (public.is_manager());

-- read: every active account (manager and workers). Worker shares (M06) are encrypted with
-- their code, so the share documents alone are readable without signing in.
create policy docs_read on public.docs for select to anon, authenticated
  using (public.is_active() or col = 'shares');
-- write: the manager only. A worker may only write his own preferences/devices document.
create policy docs_insert on public.docs for insert to authenticated
  with check (public.is_manager() or (public.is_active() and path = 'users/' || auth.uid()::text));
create policy docs_update on public.docs for update to authenticated
  using (public.is_manager() or (public.is_active() and path = 'users/' || auth.uid()::text))
  with check (public.is_manager() or (public.is_active() and path = 'users/' || auth.uid()::text));
create policy docs_delete on public.docs for delete to authenticated
  using (public.is_manager());

revoke all on public.leases from anon, authenticated;

-- explicit API access (works whether or not "Grant API access to new tables automatically" was ticked);
-- row level security above still decides which rows each account may see or change
grant usage on schema public to anon, authenticated;
grant select on public.docs to anon, authenticated;
grant insert, update, delete on public.docs to authenticated;
grant select, update on public.profiles to authenticated;
grant execute on function public.is_active() to anon, authenticated;
grant execute on function public.is_manager() to anon, authenticated;

-- ---------- functions called by the app ----------
-- lock with expiry (numbering, backups)
create or replace function public.acquire_lease(p_path text, p_holder text, p_ttl_ms int)
returns json language plpgsql security definer set search_path = public as $$
declare ok boolean;
begin
  if not public.is_manager() then return json_build_object('acquired', false); end if;
  insert into public.leases as l(path, holder, until)
  values (p_path, p_holder, now() + make_interval(secs => greatest(p_ttl_ms, 500) / 1000.0))
  on conflict (path) do update set holder = excluded.holder, until = excluded.until
     where l.until < now() or l.holder = excluded.holder
  returning true into ok;
  return json_build_object('acquired', coalesce(ok, false));
end $$;

-- sign in with an e-mail address: returns the internal login of that account
create or replace function public.login_identity(p_email text)
returns text language sql stable security definer set search_path = public as $$
  select u.email from auth.users u join public.profiles p on p.uid = u.id
  where p.status <> 'deleted' and p.email <> '' and lower(p.email) = lower(trim(p_email)) limit 1
$$;

-- the signed-in user updates his own contact details (name, phone, e-mail)
create or replace function public.set_my_contact(p_name text, p_phone text, p_email text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if p_email <> '' and exists(select 1 from public.profiles where lower(email) = lower(p_email) and uid <> auth.uid() and status <> 'deleted') then
    raise exception 'email_taken';
  end if;
  update public.profiles set name = coalesce(p_name, name), phone = coalesce(p_phone, phone),
         email = coalesce(p_email, email), updated_at = now()
  where uid = auth.uid();
end $$;

-- manager: give a worker a temporary password (no SMS needed)
create or replace function public.admin_set_password(p_uid uuid, p_password text)
returns void language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  if length(coalesce(p_password, '')) < 6 then raise exception 'short_password'; end if;
  update auth.users set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')), updated_at = now()
  where id = p_uid;
end $$;

-- manager: activate / suspend / delete an account, set role and the worker it belongs to
create or replace function public.admin_set_profile(p_uid uuid, p_status text, p_role text, p_name text, p_worker_id text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  if p_uid = auth.uid() and (p_status is distinct from 'active' or p_role is distinct from 'manager') then
    raise exception 'cannot_demote_self';
  end if;
  update public.profiles set
    status = coalesce(p_status, status), role = coalesce(p_role, role),
    name = coalesce(p_name, name), worker_id = coalesce(p_worker_id, worker_id), updated_at = now()
  where uid = p_uid;
end $$;

revoke execute on function public.acquire_lease(text, text, int) from anon;
revoke execute on function public.set_my_contact(text, text, text) from anon;
revoke execute on function public.admin_set_password(uuid, text) from anon;
revoke execute on function public.admin_set_profile(uuid, text, text, text, text) from anon;
grant execute on function public.login_identity(text) to anon, authenticated;
grant execute on function public.acquire_lease(text, text, int) to authenticated;
grant execute on function public.set_my_contact(text, text, text) to authenticated;
grant execute on function public.admin_set_password(uuid, text) to authenticated;
grant execute on function public.admin_set_profile(uuid, text, text, text, text) to authenticated;

-- ---------- live sync ----------
alter table public.docs replica identity full;
alter table public.profiles replica identity full;
do $$ begin
  begin alter publication supabase_realtime add table public.docs;     exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.profiles; exception when duplicate_object then null; end;
end $$;

-- ---------- files: photos, voice notes, videos, backups ----------
insert into storage.buckets(id, name, public, file_size_limit)
values ('media', 'media', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = 52428800;

drop policy if exists media_read   on storage.objects;
drop policy if exists media_insert on storage.objects;
drop policy if exists media_delete on storage.objects;
-- read: active accounts; and, without signing in, only the files listed in an active worker share
create policy media_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'media' and (public.is_active() or exists(
    select 1 from public.docs d where d.col = 'shares'
      and coalesce((d.data->>'active')::boolean, false)
      and d.data->'assets' ? storage.objects.name)));
create policy media_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.is_manager());
create policy media_delete on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.is_manager());

-- done
select 'Asalat Orders database ready' as result;
