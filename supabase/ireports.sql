-- =====================================================================
-- Asalat Orders — product reports (إبلاغ العامل بإنهاء عمله على منتج)
-- Run AFTER push.sql (re-runnable). Adds:
--   docs collection  ireps/<orderId>   {id, items:{<itemUid>:{<deptId>:{by,name,at}}}}
--   functions        item_done  (a worker: "my department finished this product")
--                    item_undo  (the manager cancels one department's report)
-- A report changes no status: the manager alone sets product and order statuses.
-- ireps is written only through these functions (direct writes refused below).
-- =====================================================================

create or replace function public.item_done(p_order text, p_item text, p_eid text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare o jsonb; dep text; dname text; r jsonb; ds jsonb; base jsonb; all_done boolean;
begin
  if not public.is_active() or public.is_manager() then raise exception 'forbidden'; end if;
  dep := public.my_dept(); if dep = '' then raise exception 'no_dept'; end if;
  if coalesce(p_eid,'') <> '' then
    begin insert into public.notify_log(eid) values (p_eid); exception when unique_violation then return jsonb_build_object('ok', true, 'dup', true); end;
  end if;
  select data into o from public.docs where path = 'orders/' || p_order;
  if o is null then raise exception 'no_order'; end if;
  if not exists(select 1 from jsonb_array_elements(coalesce(o->'items','[]'::jsonb)) x where x->>'uid' = p_item) then raise exception 'no_item'; end if;
  select data into r from public.docs where path = 'ireps/' || p_order;
  r := coalesce(r, jsonb_build_object('id', p_order, 'items', '{}'::jsonb));
  if coalesce(r->'items'->p_item, '{}'::jsonb) ? dep then return jsonb_build_object('ok', true, 'again', true); end if;
  r := jsonb_set(r, array['items', p_item], coalesce(r->'items'->p_item, '{}'::jsonb)
        || jsonb_build_object(dep, jsonb_build_object('by', public.my_worker_id(), 'name', public.my_name(), 'at', public.fnow())), true);
  perform public.fput('ireps/' || p_order, r);
  ds := coalesce((select data->'depts' from public.docs where path = 'meta/staff'), '[]'::jsonb);
  dname := coalesce((select d->>'name' from jsonb_array_elements(ds) d where d->>'id' = dep limit 1), '');
  base := jsonb_build_object('oid', p_order, 'ono', o->'no', 'title', coalesce(o->'client'->>'nick', o->'client'->>'name', ''),
                             'item', p_item, 'dept', dname, 'at', public.fnow(), 'from', public.my_name(), 'to', 'mgr');
  perform public.fput('fnotes/n' || replace(gen_random_uuid()::text,'-',''), base || jsonb_build_object('k','irep'));
  all_done := jsonb_array_length(ds) > 0 and not exists(select 1 from jsonb_array_elements(ds) d where not (r->'items'->p_item ? (d->>'id')));
  if all_done then
    perform public.fput('fnotes/n' || replace(gen_random_uuid()::text,'-',''), base || jsonb_build_object('k','iready','dept',''));
  end if;
  return jsonb_build_object('ok', true, 'all', all_done);
end $$;

create or replace function public.item_undo(p_order text, p_item text, p_dept text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare o jsonb; r jsonb; rep jsonb; dname text; base jsonb; u uuid;
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  select data into r from public.docs where path = 'ireps/' || p_order;
  rep := r->'items'->p_item->p_dept;
  if rep is null then return jsonb_build_object('ok', true, 'none', true); end if;
  r := jsonb_set(r, array['items', p_item], (r->'items'->p_item) - p_dept);
  perform public.fput('ireps/' || p_order, r);
  select data into o from public.docs where path = 'orders/' || p_order;
  dname := coalesce((select d->>'name' from public.docs s, jsonb_array_elements(coalesce(s.data->'depts','[]'::jsonb)) d
                     where s.path = 'meta/staff' and d->>'id' = p_dept limit 1), '');
  base := jsonb_build_object('oid', p_order, 'ono', o->'no', 'title', coalesce(o->'client'->>'nick', o->'client'->>'name', ''),
                             'item', p_item, 'dept', dname, 'k', 'irepx', 'at', public.fnow(), 'from', public.my_name());
  for u in select * from public.uids_of_worker(rep->>'by') loop perform public.fnote_to(u::text, base); end loop;
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.item_done(text,text,text) from public, anon;
revoke all on function public.item_undo(text,text,text) from public, anon;
grant execute on function public.item_done(text,text,text) to authenticated;
grant execute on function public.item_undo(text,text,text) to authenticated;

-- ------------------------------------------------------------ docs policies: ireps only through the functions above
drop policy if exists docs_insert on public.docs;
drop policy if exists docs_update on public.docs;
drop policy if exists docs_delete on public.docs;
create policy docs_insert on public.docs for insert to authenticated
  with check (split_part(path,'/',1) not in ('follows','follow_fin','fnotes','ireps')
              and (public.is_manager() or (public.is_active() and path = 'users/' || auth.uid()::text)));
create policy docs_update on public.docs for update to authenticated
  using (split_part(path,'/',1) not in ('follows','follow_fin','fnotes','ireps')
         and (public.is_manager() or (public.is_active() and path = 'users/' || auth.uid()::text)))
  with check (split_part(path,'/',1) not in ('follows','follow_fin','fnotes','ireps')
              and (public.is_manager() or (public.is_active() and path = 'users/' || auth.uid()::text)));
create policy docs_delete on public.docs for delete to authenticated
  using (public.is_manager() and split_part(path,'/',1) not in ('follows','follow_fin'));
