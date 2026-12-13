-- =====================================================================
-- Asalat Orders — a worker and his login account are one thing (decision of 13/12)
-- Run AFTER followups.sql and purge.sql (re-runnable).
--   - every worker has an account; the link (profiles.worker_id <-> meta/staff workers[].id) is set here only
--   - admin_link_worker: approve a registration / add a worker created by the manager / link an account:
--     the account becomes active and its worker is in meta/staff with his department, in one step
--   - admin_remove_worker: the worker leaves the list (kept in meta/staff.gone) and his account is «deleted»
--   - admin_restore_account: the account comes back with its worker; without a worker it waits for approval
--   - admin_purge_account (purge.sql) also forgets the worker kept in «gone»
--   - a registration by the worker himself notifies the manager (k = 'newacc')
-- =====================================================================

create or replace function public.staff_doc() returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce((select data from public.docs where path = 'meta/staff'), '{}'::jsonb) $$;

create or replace function public.admin_link_worker(p_uid uuid, p_dept text, p_name text, p_wid text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare p record; s jsonb; ws jsonb; gone jsonb; wid text; nm text; w jsonb; i int; found boolean := false;
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  select * into p from public.profiles where uid = p_uid;
  if p is null then raise exception 'no_account'; end if;
  if p.role = 'manager' or p_uid = auth.uid() then raise exception 'forbidden'; end if;
  s := public.staff_doc();
  if coalesce(p_dept,'') = '' or not exists(select 1 from jsonb_array_elements(coalesce(s->'depts','[]'::jsonb)) d where d->>'id' = p_dept) then raise exception 'no_dept'; end if;
  nm := coalesce(nullif(trim(p_name),''), nullif(p.name,''), 'عامل');
  wid := coalesce(nullif(p_wid,''), nullif(p.worker_id,''), 'w' || substr(md5(random()::text || clock_timestamp()::text), 1, 8));
  ws := coalesce(s->'workers','[]'::jsonb); gone := coalesce(s->'gone','[]'::jsonb);
  -- another account already linked to this worker: refuse (one account per worker)
  if exists(select 1 from public.profiles x where x.worker_id = wid and x.uid <> p_uid and x.status <> 'deleted') then raise exception 'worker_taken'; end if;
  for i in 0 .. jsonb_array_length(ws) - 1 loop
    if ws->i->>'id' = wid then ws := jsonb_set(ws, array[i::text], (ws->i) || jsonb_build_object('dept', p_dept, 'name', nm)); found := true; end if;
  end loop;
  if not found then
    select x into w from jsonb_array_elements(gone) x where x->>'id' = wid limit 1;
    gone := coalesce((select jsonb_agg(x) from jsonb_array_elements(gone) x where x->>'id' <> wid), '[]'::jsonb);
    ws := ws || jsonb_build_array(coalesce(w, '{}'::jsonb) - 'goneAt' || jsonb_build_object('id', wid, 'name', nm, 'dept', p_dept));
  end if;
  perform public.fput('meta/staff', s || jsonb_build_object('workers', ws, 'gone', gone));
  update public.profiles set status = 'active', role = 'worker', worker_id = wid, name = nm, updated_at = now() where uid = p_uid;
  return jsonb_build_object('ok', true, 'wid', wid);
end $$;

create or replace function public.admin_remove_worker(p_wid text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s jsonb; w jsonb;
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  s := public.staff_doc();
  select x into w from jsonb_array_elements(coalesce(s->'workers','[]'::jsonb)) x where x->>'id' = p_wid limit 1;
  if w is not null then
    perform public.fput('meta/staff', s || jsonb_build_object(
      'workers', coalesce((select jsonb_agg(x) from jsonb_array_elements(s->'workers') x where x->>'id' <> p_wid), '[]'::jsonb),
      'gone', coalesce(s->'gone','[]'::jsonb) || jsonb_build_array(w || jsonb_build_object('goneAt', public.fnow()))));
  end if;
  update public.profiles set status = 'deleted', updated_at = now() where worker_id = p_wid and role <> 'manager' and status <> 'deleted';
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.admin_restore_account(p_uid uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare p record; s jsonb; w jsonb;
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  select * into p from public.profiles where uid = p_uid;
  if p is null or p.role = 'manager' then raise exception 'forbidden'; end if;
  s := public.staff_doc();
  select x into w from jsonb_array_elements(coalesce(s->'gone','[]'::jsonb)) x where x->>'id' = coalesce(p.worker_id,'') limit 1;
  if w is not null and exists(select 1 from jsonb_array_elements(coalesce(s->'depts','[]'::jsonb)) d where d->>'id' = w->>'dept') then
    return public.admin_link_worker(p_uid, w->>'dept', coalesce(w->>'name', p.name), p.worker_id);
  end if;
  if exists(select 1 from jsonb_array_elements(coalesce(s->'workers','[]'::jsonb)) x where x->>'id' = coalesce(p.worker_id,'')) then
    update public.profiles set status = 'active', updated_at = now() where uid = p_uid;
    return jsonb_build_object('ok', true, 'state', 'active');
  end if;
  update public.profiles set status = 'pending', updated_at = now() where uid = p_uid;   -- no worker: choose his department
  return jsonb_build_object('ok', true, 'state', 'pending');
end $$;

-- permanent deletion also forgets the worker kept in «gone»
create or replace function public.admin_purge_account(p_uid uuid) returns jsonb
language plpgsql security definer set search_path = public, auth as $$
declare p record; s jsonb;
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  select * into p from public.profiles where uid = p_uid;
  if p is null then return jsonb_build_object('ok', true, 'none', true); end if;
  if p_uid = auth.uid() or p.role = 'manager' then raise exception 'forbidden'; end if;
  if p.status <> 'deleted' then raise exception 'not_deleted'; end if;
  if coalesce(p.worker_id,'') <> '' then
    s := public.staff_doc();
    if s ? 'gone' then perform public.fput('meta/staff', s || jsonb_build_object('gone',
      coalesce((select jsonb_agg(x) from jsonb_array_elements(s->'gone') x where x->>'id' <> p.worker_id), '[]'::jsonb))); end if;
  end if;
  delete from public.chat_open where uid = p_uid;
  delete from public.docs where col = 'fnotes' and data->>'to' = p_uid::text;
  delete from auth.users where id = p_uid;
  delete from public.profiles where uid = p_uid;
  return jsonb_build_object('ok', true);
end $$;

-- a worker who registers himself: the manager is told (not for an account the manager creates)
create or replace function public.newacc_notify() returns trigger
language plpgsql security definer set search_path = public, auth as $$
begin
  if new.status = 'pending' and new.role <> 'manager'
     and coalesce((select raw_user_meta_data->>'by' from auth.users where id = new.uid), '') <> 'mgr' then
    perform public.fput('fnotes/n' || replace(gen_random_uuid()::text,'-',''), jsonb_build_object(
      'k', 'newacc', 'to', 'mgr', 'title', coalesce(new.name,''), 'phone', coalesce(new.phone,''), 'at', public.fnow(), 'from', coalesce(new.name,'')));
  end if;
  return new;
end $$;
drop trigger if exists newacc_notify on public.profiles;
create trigger newacc_notify after insert on public.profiles for each row execute function public.newacc_notify();

revoke all on function public.admin_link_worker(uuid,text,text,text), public.admin_remove_worker(text), public.admin_restore_account(uuid),
  public.admin_purge_account(uuid), public.staff_doc() from public, anon;
grant execute on function public.admin_link_worker(uuid,text,text,text), public.admin_remove_worker(text), public.admin_restore_account(uuid),
  public.admin_purge_account(uuid) to authenticated;
