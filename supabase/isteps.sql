-- =====================================================================
-- Asalat Orders — department work steps on a product (مراحل عمل الأقسام)
-- Run AFTER chat.sql (re-runnable). Decision of 13/12 (model ج):
--   - each department has steps per product kind (salon / curtain / other), set by the manager
--     in meta/staff: depts[].steps = {salon:[[step,...],...], curtain:[...], other:[...]}
--     a list of GROUPS: groups follow each other, the steps inside one group in any order;
--     an empty list = the department does not work on that kind; no list = one step «انتهى العمل»
--   - the worker marks a step «تم التنفيذ» (item_step) and may cancel a step HE marked (item_step_undo);
--     the manager may cancel any step (item_step_undo)
--   - a notification to the manager at every step; «قسم أنهى عمله» when the department's last step
--     is marked; «منتج جاهز» when every department concerned has finished
--   ireps/<orderId>.items[<itemUid>][<deptId>] = {s:{<idx>:{n,by,name,at}}, done, by, name, at}
--   (an older report {by,name,at} without s counts as the whole department finished)
--   ireps/<orderId>.items[<itemUid>]._t = time of the last step change: every device works out the product
--   status from the steps when they changed after the manager's last manual status (decision 13/12, model ب)
--   steps are closed on a delivered / cancelled product and on a paused or cancelled order
-- =====================================================================

create or replace function public.item_kind(t text) returns text language sql immutable as $$
  select case when t = 'salon' then 'salon' when t = 'curtain' then 'curtain' else 'other' end $$;

-- the step groups of a department for a product kind
create or replace function public.dept_steps(p_dept text, p_kind text) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select d->'steps'->p_kind from public.docs s, jsonb_array_elements(coalesce(s.data->'depts','[]'::jsonb)) d
                   where s.path = 'meta/staff' and d->>'id' = p_dept and jsonb_typeof(d->'steps'->p_kind) = 'array' limit 1),
                  '[["انتهى العمل"]]'::jsonb) $$;

-- a department's report is complete
create or replace function public.dept_done(rec jsonb, groups jsonb) returns boolean language sql immutable as $$
  select rec is not null and (coalesce((rec->>'done')::boolean, false) or (rec ? 'at' and not rec ? 's')
     or (select count(*) from jsonb_array_elements(groups) g, jsonb_array_elements(g) x) =
        (select count(*) from jsonb_object_keys(coalesce(rec->'s','{}'::jsonb)))) $$;

-- a product closed to steps: order cancelled or paused or delivered, product cancelled or delivered
create or replace function public.item_locked(o jsonb, it jsonb) returns boolean language sql immutable as $$
  select coalesce(o->>'status','') = 'canceled' or coalesce(o->>'stage','') in ('paused','done')
      or coalesce(it->>'stage','') in ('canceled','done') $$;

create or replace function public.item_step(p_order text, p_item text, p_idx int, p_eid text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare o jsonb; it jsonb; kind text; dep text; dname text; r jsonb; rec jsonb; groups jsonb; g jsonb; n int := 0; gi int := 0;
        my_g int := -1; sname text; total int; ds jsonb; d jsonb; base jsonb; all_done boolean := true; done boolean;
begin
  if not public.is_active() or public.is_manager() then raise exception 'forbidden'; end if;
  dep := public.my_dept(); if dep = '' then raise exception 'no_dept'; end if;
  if coalesce(p_eid,'') <> '' then
    begin insert into public.notify_log(eid) values (p_eid); exception when unique_violation then return jsonb_build_object('ok', true, 'dup', true); end;
  end if;
  select data into o from public.docs where path = 'orders/' || p_order;
  if o is null then raise exception 'no_order'; end if;
  select x into it from jsonb_array_elements(coalesce(o->'items','[]'::jsonb)) x where x->>'uid' = p_item limit 1;
  if it is null then raise exception 'no_item'; end if;
  if public.item_locked(o, it) then raise exception 'step_locked'; end if;
  kind := public.item_kind(it->>'type'); groups := public.dept_steps(dep, kind);
  if jsonb_array_length(groups) = 0 then raise exception 'not_concerned'; end if;
  -- the group of the step, and how many steps come before that group
  for g in select * from jsonb_array_elements(groups) loop
    if p_idx >= n and p_idx < n + jsonb_array_length(g) then my_g := gi; sname := g->>(p_idx - n); exit; end if;
    n := n + jsonb_array_length(g); gi := gi + 1;
  end loop;
  if my_g < 0 then raise exception 'no_step'; end if;
  select data into r from public.docs where path = 'ireps/' || p_order;
  r := coalesce(r, jsonb_build_object('id', p_order, 'items', '{}'::jsonb));
  rec := r->'items'->p_item->dep;
  if public.dept_done(rec, groups) and not coalesce(rec ? 's', false) then return jsonb_build_object('ok', true, 'again', true); end if;
  rec := coalesce(rec, jsonb_build_object('s', '{}'::jsonb));
  if rec->'s' ? p_idx::text then return jsonb_build_object('ok', true, 'again', true); end if;
  -- every step of the groups before must be done
  if (select count(*) from generate_series(0, n - 1) k where not (rec->'s' ? k::text)) > 0 then raise exception 'earlier_group'; end if;
  rec := jsonb_set(rec, array['s', p_idx::text], jsonb_build_object('n', sname, 'by', public.my_worker_id(), 'name', public.my_name(), 'at', public.fnow()));
  done := public.dept_done(rec, groups);
  if done then rec := rec || jsonb_build_object('done', true, 'by', public.my_worker_id(), 'name', public.my_name(), 'at', public.fnow()); end if;
  r := jsonb_set(r, array['items', p_item], coalesce(r->'items'->p_item, '{}'::jsonb) || jsonb_build_object(dep, rec, '_t', public.fnow()), true);
  perform public.fput('ireps/' || p_order, r);
  ds := coalesce((select data->'depts' from public.docs where path = 'meta/staff'), '[]'::jsonb);
  dname := coalesce((select x->>'name' from jsonb_array_elements(ds) x where x->>'id' = dep limit 1), '');
  base := jsonb_build_object('oid', p_order, 'ono', o->'no', 'title', coalesce(o->'client'->>'nick', o->'client'->>'name', ''),
                             'item', p_item, 'dept', dname, 'step', sname, 'at', public.fnow(), 'from', public.my_name(), 'to', 'mgr');
  perform public.fput('fnotes/n' || replace(gen_random_uuid()::text,'-',''), base || jsonb_build_object('k', case when done then 'irep' else 'istep' end));
  if done then
    for d in select * from jsonb_array_elements(ds) loop
      if jsonb_array_length(public.dept_steps(d->>'id', kind)) > 0 and not public.dept_done(r->'items'->p_item->(d->>'id'), public.dept_steps(d->>'id', kind)) then all_done := false; end if;
    end loop;
    if all_done then perform public.fput('fnotes/n' || replace(gen_random_uuid()::text,'-',''), base || jsonb_build_object('k','iready','dept','','step','')); end if;
  else all_done := false; end if;
  return jsonb_build_object('ok', true, 'done', done, 'all', all_done);
end $$;

-- cancel a step: the manager any step, a worker only a step he marked; the steps of the later groups go with it
create or replace function public.item_step_undo(p_order text, p_item text, p_dept text, p_idx int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare o jsonb; it jsonb; r jsonb; rec jsonb; st jsonb; groups jsonb; g jsonb; n int := 0; cut int := -1; k text; mgr boolean; dname text; base jsonb; u uuid;
begin
  if not public.is_active() then raise exception 'forbidden'; end if;
  mgr := public.is_manager();
  if not mgr and p_dept <> public.my_dept() then raise exception 'forbidden'; end if;
  select data into r from public.docs where path = 'ireps/' || p_order;
  rec := r->'items'->p_item->p_dept; st := rec->'s'->p_idx::text;
  if st is null then return jsonb_build_object('ok', true, 'none', true); end if;
  select data into o from public.docs where path = 'orders/' || p_order;
  select x into it from jsonb_array_elements(coalesce(o->'items','[]'::jsonb)) x where x->>'uid' = p_item limit 1;
  if not mgr and public.item_locked(o, it) then raise exception 'step_locked'; end if;
  if not mgr and coalesce(st->>'by','') <> public.my_worker_id() then raise exception 'not_yours'; end if;
  groups := public.dept_steps(p_dept, public.item_kind(it->>'type'));
  for g in select * from jsonb_array_elements(groups) loop      -- first step of the group after the cancelled step
    n := n + jsonb_array_length(g); if p_idx < n then cut := n; exit; end if;
  end loop;
  rec := jsonb_set(rec, array['s'], (rec->'s') - p_idx::text) - 'done' - 'by' - 'name' - 'at';
  if cut >= 0 then for k in select * from jsonb_object_keys(rec->'s') loop
    if k::int >= cut then rec := jsonb_set(rec, array['s'], (rec->'s') - k); end if; end loop; end if;
  r := jsonb_set(r, array['items', p_item, p_dept], rec);
  r := jsonb_set(r, array['items', p_item, '_t'], to_jsonb(public.fnow()));
  perform public.fput('ireps/' || p_order, r);
  dname := coalesce((select d->>'name' from public.docs s, jsonb_array_elements(coalesce(s.data->'depts','[]'::jsonb)) d
                     where s.path = 'meta/staff' and d->>'id' = p_dept limit 1), '');
  base := jsonb_build_object('oid', p_order, 'ono', o->'no', 'title', coalesce(o->'client'->>'nick', o->'client'->>'name', ''),
                             'item', p_item, 'dept', dname, 'step', st->>'n', 'at', public.fnow(), 'from', public.my_name());
  if mgr then
    if coalesce(st->>'by','') <> '' then
      for u in select * from public.uids_of_worker(st->>'by') loop perform public.fnote_to(u::text, base || jsonb_build_object('k','irepx')); end loop;
    end if;
  else
    perform public.fput('fnotes/n' || replace(gen_random_uuid()::text,'-',''), base || jsonb_build_object('k','istepx','to','mgr'));
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- 19/12: what a worker marked is never lost by a change of the product status.
--   p_fill = true : the manager completes the steps that are missing; each one he adds carries m:true (by ''),
--                   and a department he closes carries m:true too. The workers' own steps stay as they are.
--   p_fill = false: take back what the manager added (steps and closings with m:true or by ''): the product is
--                   again as the workers left it. The time _t is NOT moved, so the manual status just set stands.
--   item_steps_wipe: the old «clear»: every step of the product goes, the workers' too (asked for explicitly).
-- no notification
create or replace function public.item_steps_set(p_order text, p_item text, p_fill boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare o jsonb; it jsonb; kind text; r jsonb; cur jsonb; old jsonb; rec jsonb; d jsonb; g jsonb; x text; k text; n int; total int; groups jsonb; was boolean;
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  select data into o from public.docs where path = 'orders/' || p_order;
  if o is null then raise exception 'no_order'; end if;
  select y into it from jsonb_array_elements(coalesce(o->'items','[]'::jsonb)) y where y->>'uid' = p_item limit 1;
  if it is null then raise exception 'no_item'; end if;
  kind := public.item_kind(it->>'type');
  select data into r from public.docs where path = 'ireps/' || p_order;
  r := coalesce(r, jsonb_build_object('id', p_order, 'items', '{}'::jsonb));
  old := coalesce(r->'items'->p_item, '{}'::jsonb);
  if p_fill then
    cur := old || jsonb_build_object('_t', public.fnow());
    for d in select * from jsonb_array_elements(coalesce((select data->'depts' from public.docs where path = 'meta/staff'), '[]'::jsonb)) loop
      groups := public.dept_steps(d->>'id', kind); if jsonb_array_length(groups) = 0 then continue; end if;
      rec := coalesce(old->(d->>'id'), '{}'::jsonb);
      if rec ? 'at' and not rec ? 's' then continue; end if;          -- an older whole-department report: already finished
      if not rec ? 's' then rec := jsonb_build_object('s', '{}'::jsonb); end if;
      was := coalesce((rec->>'done')::boolean, false);
      n := 0;
      for g in select * from jsonb_array_elements(groups) loop
        for x in select * from jsonb_array_elements_text(g) loop
          if not rec->'s' ? n::text then rec := jsonb_set(rec, array['s', n::text], jsonb_build_object('n', x, 'by', '', 'name', public.my_name(), 'at', public.fnow(), 'm', true)); end if;
          n := n + 1;
        end loop;
      end loop;
      if not was then rec := rec || jsonb_build_object('done', true, 'by', '', 'name', public.my_name(), 'at', public.fnow(), 'm', true); end if;
      cur := cur || jsonb_build_object(d->>'id', rec);
    end loop;
  else
    cur := jsonb_build_object('_t', coalesce(old->'_t', to_jsonb(public.fnow())));
    for k in select * from jsonb_object_keys(old) loop
      if k = '_t' then continue; end if;
      rec := old->k;
      if jsonb_typeof(rec) <> 'object' then continue; end if;
      if not rec ? 's' then                                           -- an older whole-department report
        if rec ? 'at' and coalesce(rec->>'by','') <> '' then cur := cur || jsonb_build_object(k, rec); end if;
        continue;
      end if;
      for x in select * from jsonb_object_keys(rec->'s') loop
        if coalesce((rec->'s'->x->>'m')::boolean, false) or coalesce(rec->'s'->x->>'by','') = '' then rec := jsonb_set(rec, array['s'], (rec->'s') - x); end if;
      end loop;
      total := (select count(*) from jsonb_array_elements(public.dept_steps(k, kind)) gg, jsonb_array_elements(gg) xx);
      if coalesce((rec->>'m')::boolean, false) or coalesce(rec->>'by','') = '' or (select count(*) from jsonb_object_keys(rec->'s')) < total then
        rec := rec - 'done' - 'by' - 'name' - 'at' - 'm';
      end if;
      if (select count(*) from jsonb_object_keys(rec->'s')) > 0 or coalesce((rec->>'done')::boolean, false) then cur := cur || jsonb_build_object(k, rec); end if;
    end loop;
  end if;
  r := jsonb_set(r, array['items', p_item], cur, true);
  perform public.fput('ireps/' || p_order, r);
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.item_steps_wipe(p_order text, p_item text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  if not exists (select 1 from public.docs where path = 'orders/' || p_order) then raise exception 'no_order'; end if;
  select data into r from public.docs where path = 'ireps/' || p_order;
  r := coalesce(r, jsonb_build_object('id', p_order, 'items', '{}'::jsonb));
  r := jsonb_set(r, array['items', p_item], jsonb_build_object('_t', public.fnow()), true);
  perform public.fput('ireps/' || p_order, r);
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.item_steps_wipe(text,text) from public, anon;
grant execute on function public.item_steps_wipe(text,text) to authenticated;
revoke all on function public.item_steps_set(text,text,boolean) from public, anon;
grant execute on function public.item_steps_set(text,text,boolean) to authenticated;
revoke all on function public.item_step(text,text,int,text) from public, anon;
revoke all on function public.item_step_undo(text,text,text,int) from public, anon;
revoke all on function public.dept_steps(text,text) from public, anon;
grant execute on function public.item_step(text,text,int,text) to authenticated;
grant execute on function public.item_step_undo(text,text,text,int) to authenticated;
grant execute on function public.dept_steps(text,text) to authenticated;
