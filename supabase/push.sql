-- =====================================================================
-- Asalat Orders — notifications (bell in the app + Web Push to phones and computers)
-- Run AFTER schema.sql and followups.sql (re-runnable). Free: Web Push (VAPID) sent by
-- the Edge Function "push-send"; no Firebase, no paid service.
--   fnotes/<id>      one notification for one person ('to' = a user id, or 'mgr')
--   push_subs        the devices that receive notifications (one row per device)
--   push_cfg         VAPID keys + shared secret (nobody can read it except the server)
--   order_aud        which department / worker received a sheet of which order
--   notify_log       ids of events already notified (no duplicates)
-- =====================================================================
do $$ begin create extension if not exists pg_net; exception when others then raise notice 'pg_net not available here'; end $$;   -- calls the Edge Function after each new notification

create table if not exists public.push_subs(
  endpoint   text primary key,
  uid        uuid not null references auth.users(id) on delete cascade,
  p256dh     text not null,
  auth       text not null,
  ua         text not null default '',
  created_at timestamptz not null default now(),
  last_ok    timestamptz
);
create table if not exists public.push_cfg(
  id int primary key default 1 check (id = 1),
  fn_url text not null default '',          -- https://<project>.supabase.co/functions/v1/push-send
  secret text not null default encode(extensions.gen_random_bytes(24), 'hex'),
  vapid_public text not null default '',
  vapid_private text not null default '',
  subject text not null default 'mailto:asalat.meknes@gmail.com'
);
insert into public.push_cfg(id) values (1) on conflict do nothing;
create table if not exists public.order_aud(
  order_id text not null, aud text not null, item text not null default '', at timestamptz not null default now(),
  primary key (order_id, aud, item)
);
create table if not exists public.notify_log(eid text primary key, at timestamptz not null default now());
alter table public.push_subs enable row level security;
alter table public.push_cfg  enable row level security;
alter table public.order_aud enable row level security;
alter table public.notify_log enable row level security;
drop policy if exists push_subs_own on public.push_subs;
create policy push_subs_own on public.push_subs for select to authenticated using (uid = auth.uid());
revoke all on public.push_cfg, public.order_aud, public.notify_log from anon, authenticated;
revoke insert, update, delete on public.push_subs from anon, authenticated;
grant select on public.push_subs to authenticated;

-- ------------------------------------------------------------ recipients
-- staff worker id -> active worker accounts linked to it
create or replace function public.uids_of_worker(w text) returns setof uuid
language sql stable security definer set search_path = public as $$
  select uid from public.profiles where worker_id = w and w <> '' and status = 'active' and role = 'worker'
$$;
-- an audience of a sheet or a recording ('all', 'd:<dept>', 'w:<worker>') -> staff worker ids
create or replace function public.workers_of_aud(a text) returns setof text
language sql stable security definer set search_path = public as $$
  select w->>'id' from public.docs d, jsonb_array_elements(coalesce(d.data->'workers','[]'::jsonb)) w
  where d.path = 'meta/staff' and (a = 'all' or a = 'w:' || (w->>'id') or a = 'd:' || coalesce(w->>'dept',''))
$$;

-- one notification for one account (in the bell, and pushed by the trigger below)
create or replace function public.fnote_to(p_uid text, base jsonb) returns void
language sql security definer set search_path = public as $$
  select public.fput('fnotes/n' || replace(gen_random_uuid()::text,'-',''), base || jsonb_build_object('to', p_uid))
$$;
-- replaces the version of followups.sql: same recipients, plus the manager's own other devices for 'force' kinds
create or replace function public.fnotify(p_to text, d jsonb, p_kind text) returns void
language plpgsql security definer set search_path = public as $$
declare r uuid; base jsonb;
begin
  if coalesce(p_to,'') = '' then return; end if;
  base := jsonb_build_object('fid', d->>'id', 'no', d->'no', 'title', coalesce(d->>'title',''), 'k', p_kind,
                             'at', public.fnow(), 'from', public.my_name());
  if p_to = 'mgr' then
    if public.is_manager() and p_kind not in ('backup','late','test') then return; end if;
    perform public.fput('fnotes/n' || replace(gen_random_uuid()::text,'-',''), base || jsonb_build_object('to','mgr'));
  else
    for r in select * from public.uids_of_worker(p_to) loop
      if r is distinct from auth.uid() then perform public.fnote_to(r::text, base); end if;
    end loop;
  end if;
end $$;

-- ------------------------------------------------------------ order events (sent by the manager's app when they happen)
-- p_kind: sheet (a sheet issued to p_aud) | rec (recording for p_aud list) | edit (approved edit of p_items)
--         pause | resume | cancel      p_eid: made by the phone, so a resent request counts once
create or replace function public.order_notify(p_order text, p_kind text, p_aud jsonb, p_items jsonb, p_eid text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare o jsonb; base jsonb; k text; a text; w text; ws text[] := '{}'; it text; n int := 0; r uuid;
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  if coalesce(p_eid,'') <> '' then
    begin insert into public.notify_log(eid) values (p_eid); exception when unique_violation then return jsonb_build_object('ok', true, 'dup', true); end;
  end if;
  select data into o from public.docs where path = 'orders/' || p_order;
  if o is null then raise exception 'no_order'; end if;
  if not public.order_open(o) then return jsonb_build_object('ok', true, 'sent', 0, 'kind', 'hidden'); end if;   -- 26/12: not confirmed yet, the workers do not see it (drafts.sql)
  k := case p_kind when 'sheet' then 'osheet' when 'rec' then 'orec' when 'edit' then 'oedit' when 'pause' then 'opause'
                   when 'resume' then 'oresume' when 'cancel' then 'ocancel' else null end;
  if k is null then raise exception 'bad_kind'; end if;
  if p_kind = 'sheet' then
    for a in select jsonb_array_elements_text(coalesce(p_aud,'[]'::jsonb)) loop
      it := coalesce((select jsonb_array_elements_text(coalesce(p_items,'[]'::jsonb)) limit 1), '');
      -- first sheet of this order for this audience = the order is assigned to it
      if not exists(select 1 from public.order_aud where order_id = p_order and aud = a) then k := 'oassign'; else k := 'osheet'; end if;
      insert into public.order_aud(order_id, aud, item) values (p_order, a, it) on conflict do nothing;
      ws := ws || array(select public.workers_of_aud(a));
    end loop;
  elsif p_kind = 'rec' then
    for a in select jsonb_array_elements_text(coalesce(p_aud,'["all"]'::jsonb)) loop
      if a = 'all' then ws := ws || array(select public.workers_of_aud(x.aud) from public.order_aud x where x.order_id = p_order);
      else ws := ws || array(select public.workers_of_aud(a)); end if;
    end loop;
  else
    -- everyone who received a sheet of this order; for an edit, only of the changed products (or of the whole order)
    ws := array(select public.workers_of_aud(x.aud) from public.order_aud x where x.order_id = p_order
                and (p_kind <> 'edit' or x.item = '' or coalesce(p_items,'[]'::jsonb) ? x.item));
  end if;
  base := jsonb_build_object('oid', p_order, 'ono', o->'no', 'title', coalesce(o->'client'->>'nick', o->'client'->>'name', ''),
                             'k', k, 'at', public.fnow(), 'from', public.my_name());
  for w in select distinct x from unnest(ws) x where x is not null loop
    for r in select * from public.uids_of_worker(w) loop perform public.fnote_to(r::text, base); n := n + 1; end loop;
  end loop;
  return jsonb_build_object('ok', true, 'sent', n, 'kind', k);
end $$;

-- the manager's own events (backup failed on one of his devices) and the test button
create or replace function public.notify_me(p_kind text, p_text text, p_eid text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_active() then raise exception 'forbidden'; end if;
  if p_kind not in ('backup','test') or (p_kind = 'backup' and not public.is_manager()) then raise exception 'bad_kind'; end if;
  if coalesce(p_eid,'') <> '' then
    begin insert into public.notify_log(eid) values (p_eid); exception when unique_violation then return jsonb_build_object('ok', true, 'dup', true); end;
  end if;
  perform public.fnote_to(auth.uid()::text, jsonb_build_object('k', p_kind, 'title', left(coalesce(p_text,''),120), 'at', public.fnow(), 'from', public.my_name()));
  return jsonb_build_object('ok', true);
end $$;

-- late follow-ups: once a day per follow-up (pg_cron, see the end of this file)
create or replace function public.follow_late_scan() returns int
language plpgsql security definer set search_path = public as $$
declare f jsonb; n int := 0; day text := to_char(now() at time zone 'Asia/Dubai', 'YYYY-MM-DD');
begin
  for f in select data from public.docs where col = 'follows' and data->>'deleted' is null
      and coalesce(data->>'due','') <> '' and (data->>'due')::date < (now() at time zone 'Asia/Dubai')::date
      and data->>'status' not in ('closed','canceled','delivered','paused')
      and not (data->>'status' = 'done' and not coalesce((data->>'deliverNeed')::boolean,false)) loop
    begin insert into public.notify_log(eid) values ('late-' || (f->>'id') || '-' || day); exception when unique_violation then continue; end;
    perform public.fnotify('mgr', f, 'late'); perform public.fnotify(f->>'worker', f, 'late'); n := n + 1;
  end loop;
  -- a fee delivered without being fully paid: reminds the manager every day until it is collected
  for f in select d.data from public.docs d
      where d.col = 'follows' and d.data->>'deleted' is null and d.data->>'status' <> 'canceled' and public.fee_debt(d.data->>'id') loop
    begin insert into public.notify_log(eid) values ('debt-' || (f->>'id') || '-' || day); exception when unique_violation then continue; end;
    perform public.fnotify('mgr', f, 'debt'); n := n + 1;
  end loop;
  -- tidy: read notifications after 7 days, test ones after a day, any after 90 days, old event ids after 60 days
  delete from public.docs where col = 'fnotes' and ((coalesce((data->>'read')::boolean,false) and (data->>'at')::bigint < public.fnow() - 7::bigint*864e5)
                                                   or (data->>'k' = 'test' and (data->>'at')::bigint < public.fnow() - 864e5::bigint)
                                                   or (data->>'at')::bigint < public.fnow() - 90::bigint*864e5);
  delete from public.notify_log where at < now() - interval '60 days';
  return n;
end $$;

-- the bell: mark as read (kept 7 days in the history); a test notification is removed once seen
drop function if exists public.fnotes_seen(jsonb);
create or replace function public.fnotes_seen(p_ids jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare p text;
begin
  for p in select path from public.docs where col = 'fnotes' and coalesce(p_ids,'[]'::jsonb) ? split_part(path,'/',2)
       and not coalesce((data->>'read')::boolean,false)
       and (data->>'to' = auth.uid()::text or (data->>'to' = 'mgr' and public.is_manager())) loop
    if (select data->>'k' from public.docs where path = p) = 'test' then delete from public.docs where path = p;
    else perform public.fput(p, (select data from public.docs where path = p) || jsonb_build_object('read', true)); end if;
  end loop;
end $$;

-- ------------------------------------------------------------ devices
create or replace function public.push_public_key() returns text
language sql stable security definer set search_path = public as $$ select nullif(vapid_public,'') from public.push_cfg where id = 1 $$;
create or replace function public.push_sub(p_endpoint text, p_p256dh text, p_auth text, p_ua text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_active() then raise exception 'forbidden'; end if;
  if p_endpoint !~ '^https://' or length(p_endpoint) > 1000 then raise exception 'bad_endpoint'; end if;
  insert into public.push_subs(endpoint, uid, p256dh, auth, ua) values (p_endpoint, auth.uid(), p_p256dh, p_auth, left(coalesce(p_ua,''),200))
  on conflict (endpoint) do update set uid = excluded.uid, p256dh = excluded.p256dh, auth = excluded.auth, ua = excluded.ua;
end $$;
create or replace function public.push_unsub(p_endpoint text) returns void
language sql security definer set search_path = public as $$
  delete from public.push_subs where endpoint = p_endpoint and uid = auth.uid()
$$;

-- ------------------------------------------------------------ for the Edge Function only (service role)
-- what to send for one new notification: the devices of its recipient(s) that want this kind
create or replace function public.push_targets(p_secret text, p_path text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c record; n jsonb; tos uuid[];
begin
  select * into c from public.push_cfg where id = 1;
  if c.secret is null or p_secret is distinct from c.secret then raise exception 'forbidden'; end if;
  select data into n from public.docs where path = p_path and col = 'fnotes';
  if n is null then return jsonb_build_object('subs','[]'::jsonb); end if;
  if n->>'to' = 'mgr' then tos := array(select uid from public.profiles where role = 'manager' and status = 'active');
  else tos := array[(n->>'to')::uuid]; end if;
  -- kinds turned off: the manager's own choice (users/<uid>); for a worker, the manager's choice for him (meta/staff, decision of 09/12)
  tos := array(select t from unnest(tos) t where not exists(select 1 from public.docs u, public.profiles p where p.uid = t and p.role = 'manager'
             and u.path = 'users/' || t and coalesce(u.data->'pushOff','[]'::jsonb) ? (n->>'k'))
           and not exists(select 1 from public.profiles p, public.docs s, jsonb_array_elements(coalesce(s.data->'workers','[]'::jsonb)) w
             where p.uid = t and p.role <> 'manager' and s.path = 'meta/staff' and w->>'id' = p.worker_id and coalesce(w->'pushOff','[]'::jsonb) ? (n->>'k')));
  return jsonb_build_object('note', n, 'id', split_part(p_path,'/',2),
    'vapid', jsonb_build_object('public', c.vapid_public, 'private', c.vapid_private, 'subject', c.subject),
    'subs', coalesce((select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth))
                      from public.push_subs s where s.uid = any(tos)), '[]'::jsonb));
end $$;
create or replace function public.push_done(p_secret text, p_ok jsonb, p_gone jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_secret is distinct from (select secret from public.push_cfg where id = 1) then raise exception 'forbidden'; end if;
  delete from public.push_subs where coalesce(p_gone,'[]'::jsonb) ? endpoint;          -- expired devices
  update public.push_subs set last_ok = now() where coalesce(p_ok,'[]'::jsonb) ? endpoint;
end $$;
-- first run of the Edge Function: it makes the VAPID key pair once (the private key never leaves the server)
create or replace function public.push_set_keys(p_public text, p_private text) returns text
language plpgsql security definer set search_path = public as $$
begin
  update public.push_cfg set vapid_public = p_public, vapid_private = p_private where id = 1 and vapid_public = '';
  return (select vapid_public from public.push_cfg where id = 1);
end $$;
create or replace function public.push_has_keys() returns boolean
language sql stable security definer set search_path = public as $$ select vapid_public <> '' from public.push_cfg where id = 1 $$;

-- ------------------------------------------------------------ the trigger: each new notification -> Edge Function
create or replace function public.fnote_push() returns trigger
language plpgsql security definer set search_path = public as $$
declare c record;
begin
  select fn_url, secret into c from public.push_cfg where id = 1;
  if coalesce(c.fn_url,'') <> '' then
    begin
      perform net.http_post(url := c.fn_url, body := jsonb_build_object('path', new.path),
                            headers := jsonb_build_object('Content-Type','application/json','x-push-secret', c.secret));
    exception when others then null;   -- a notification that cannot be pushed never blocks the save
    end;
  end if;
  return new;
end $$;
drop trigger if exists fnote_push on public.docs;
create trigger fnote_push after insert on public.docs for each row when (new.col = 'fnotes') execute function public.fnote_push();

-- ------------------------------------------------------------ follow-ups: the manager's reply notifies the worker
create or replace function public.follow_reply_notify() returns trigger
language plpgsql security definer set search_path = public as $$
declare h jsonb;
begin
  if new.col <> 'follows' or not public.is_manager() then return new; end if;
  h := new.data->'hist'->-1;
  if h is not null and h->>'k' in ('note','problem','postpone') and jsonb_array_length(coalesce(new.data->'hist','[]')) > jsonb_array_length(coalesce(old.data->'hist','[]')) then
    perform public.fnotify(new.data->>'worker', new.data, 'reply');
    if coalesce(new.data->>'deliver','') <> '' and new.data->>'deliver' <> coalesce(new.data->>'worker','') then perform public.fnotify(new.data->>'deliver', new.data, 'reply'); end if;
  end if;
  return new;
end $$;
drop trigger if exists follow_reply_notify on public.docs;
create trigger follow_reply_notify after update on public.docs for each row when (new.col = 'follows') execute function public.follow_reply_notify();

revoke all on function public.fnote_to(text, jsonb), public.push_targets(text, text), public.push_done(text, jsonb, jsonb),
  public.push_set_keys(text, text), public.push_has_keys(), public.follow_late_scan(), public.uids_of_worker(text), public.workers_of_aud(text)
  from public, anon, authenticated;
do $$ begin
  grant execute on function public.push_targets(text, text), public.push_done(text, jsonb, jsonb), public.push_set_keys(text, text), public.push_has_keys() to service_role;
exception when undefined_object then null; end $$;
revoke all on function public.order_notify(text, text, jsonb, jsonb, text), public.notify_me(text, text, text), public.fnotes_seen(jsonb),
  public.push_public_key(), public.push_sub(text, text, text, text), public.push_unsub(text) from public, anon;
grant execute on function public.order_notify(text, text, jsonb, jsonb, text), public.notify_me(text, text, text), public.fnotes_seen(jsonb),
  public.push_public_key(), public.push_sub(text, text, text, text), public.push_unsub(text) to authenticated;

-- daily check of late follow-ups (07:00 Dubai). Needs the pg_cron extension (free): Database → Extensions → pg_cron.
do $$ begin
  if exists(select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'asalat-late-follows';
    perform cron.schedule('asalat-late-follows', '0 3 * * *', 'select public.follow_late_scan()');
  end if;
end $$;

select 'Asalat notifications ready' as result;
