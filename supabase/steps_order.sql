-- =====================================================================
-- Asalat Orders — reordering the work steps of a department (22/12)
-- Run AFTER isteps.sql (re-runnable). Adds ONE function, changes nothing that exists.
-- The workers' marks are stored by the step's NUMBER (ireps … s:{<idx>:…}). When the manager changes the
-- order of the steps (or deletes one), the marks must move with their steps, in the same transaction:
--   p_old  = the steps the manager started from  {salon:[[…]],…}; refused («stale») if they changed meanwhile
--   p_new  = the new steps, same shape
--   p_map  = {kind: {"<old idx>": <new idx>}}; an old number that is absent = a deleted step
-- A finished department stays finished. _t is not moved: the product status is not worked out again.
-- =====================================================================
create or replace function public.dept_steps_save(p_dept text, p_old jsonb, p_new jsonb, p_map jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare st jsonb; ds jsonb; dp jsonb; doc record; r jsonb; o jsonb; u text; rec jsonb; m jsonb; s jsonb; k text; kind text; n int := 0; hit boolean;
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  if jsonb_typeof(p_new) is distinct from 'object' then raise exception 'bad_steps'; end if;
  select data into st from public.docs where path = 'meta/staff' for update;
  ds := coalesce(st->'depts', '[]'::jsonb);
  select d into dp from jsonb_array_elements(ds) d where d->>'id' = p_dept limit 1;
  if dp is null then raise exception 'no_dept'; end if;
  if dp ? 'steps' and dp->'steps' is distinct from p_old then raise exception 'stale'; end if;
  for doc in select path, data from public.docs where path like 'ireps/%' for update loop
    r := doc.data; hit := false;
    select data into o from public.docs where path = 'orders/' || substr(doc.path, 7);
    if o is null then continue; end if;
    for u in select * from jsonb_object_keys(coalesce(r->'items', '{}'::jsonb)) loop
      rec := r->'items'->u->p_dept;
      if jsonb_typeof(rec->'s') is distinct from 'object' then continue; end if;
      kind := null;
      select public.item_kind(x->>'type') into kind from jsonb_array_elements(coalesce(o->'items','[]'::jsonb)) x where x->>'uid' = u limit 1;
      m := p_map->kind;
      if m is null then continue; end if;
      s := '{}'::jsonb;
      for k in select * from jsonb_object_keys(rec->'s') loop
        if m ? k then s := s || jsonb_build_object(m->>k, rec->'s'->k); end if;
      end loop;
      if s is distinct from rec->'s' then
        r := jsonb_set(r, array['items', u, p_dept, 's'], s); hit := true;
      end if;
    end loop;
    if hit then perform public.fput(doc.path, r); n := n + 1; end if;
  end loop;
  ds := (select jsonb_agg(case when d->>'id' = p_dept then jsonb_set(d, '{steps}', p_new) else d end order by i) from jsonb_array_elements(ds) with ordinality t(d, i));
  perform public.fput('meta/staff', jsonb_set(st, '{depts}', ds));
  return jsonb_build_object('ok', true, 'orders', n);
end $$;
revoke all on function public.dept_steps_save(text,jsonb,jsonb,jsonb) from public, anon;
grant execute on function public.dept_steps_save(text,jsonb,jsonb,jsonb) to authenticated;
select 'steps_order ready' as result;
