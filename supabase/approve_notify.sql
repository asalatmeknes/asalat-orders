-- =====================================================================
-- Asalat Orders — workers told when an order is approved (decision of 13/12)
-- Run AFTER push.sql and isteps.sql (re-runnable).
-- When an order becomes «saved» (approved), every worker of the departments that work on its
-- products (their steps for that kind are not empty) is told «طلبية جديدة مسندة إليك» — except the
-- «مساعد» department. Those departments become the order's audience, so later edits reach them.
-- Done in the database, so it does not depend on the manager's phone being online at that moment.
-- Only for an approval of the last day (a restored backup tells nobody).
-- 26/12: told when the order is confirmed (order_open, drafts.sql), no longer when it is recorded; a confirmation taken back removes what was told.
-- =====================================================================
create or replace function public.order_approved_notify() returns trigger
language plpgsql security definer set search_path = public as $$
declare d jsonb; base jsonb; w text; r uuid; deps text[] := '{}';
begin
  if new.col <> 'orders' then return new; end if;
  if tg_op = 'UPDATE' and public.order_open(old.data) and coalesce(new.data->>'status','') = 'saved' and not public.order_open(new.data) then
    delete from public.docs where col = 'fnotes' and data->>'oid' = new.data->>'id' and data->>'to' <> 'mgr' and data->>'k' in ('oassign','osheet','oedit','orec','opause','oresume')
      and not exists(select 1 from public.profiles p where p.uid::text = docs.data->>'to' and p.role = 'manager');
    return new;
  end if;
  if coalesce(new.data->>'status','') <> 'saved' or not public.order_open(new.data) then return new; end if;
  if tg_op = 'UPDATE' and coalesce(old.data->>'status','') = 'saved' and public.order_open(old.data) then return new; end if;
  if coalesce((new.data->'conf'->>'at')::bigint, (new.data->'dates'->>'approved')::bigint, 0) < public.fnow() - 86400000 then return new; end if;
  for d in select * from jsonb_array_elements(coalesce((select data->'depts' from public.docs where path = 'meta/staff'), '[]'::jsonb)) loop
    if coalesce(d->>'name','') like '%مساعد%' then continue; end if;
    if exists(select 1 from jsonb_array_elements(coalesce(new.data->'items','[]'::jsonb)) it
              where jsonb_array_length(public.dept_steps(d->>'id', public.item_kind(it->>'type'))) > 0
                and coalesce(it->>'stage','') <> 'canceled') then deps := deps || (d->>'id'); end if;
  end loop;
  if array_length(deps, 1) is null then return new; end if;
  base := jsonb_build_object('oid', new.data->>'id', 'ono', new.data->'no', 'title', coalesce(new.data->'client'->>'nick', new.data->'client'->>'name', ''),
                             'k', 'oassign', 'at', public.fnow(), 'from', public.my_name());
  insert into public.order_aud(order_id, aud, item) select new.data->>'id', 'd:' || x, '' from unnest(deps) x on conflict do nothing;
  for w in select distinct x from unnest(deps) dep, public.workers_of_aud('d:' || dep) x loop
    for r in select * from public.uids_of_worker(w) loop perform public.fnote_to(r::text, base); end loop;
  end loop;
  return new;
end $$;
drop trigger if exists order_approved_notify on public.docs;
create trigger order_approved_notify after insert or update on public.docs for each row
  when (new.col = 'orders') execute function public.order_approved_notify();
