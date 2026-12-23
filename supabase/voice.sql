-- =====================================================================
-- Asalat Orders — «انتهت من النجارة» said by voice (24/12). Run AFTER isteps.sql (re-runnable).
-- Adds TWO functions, changes nothing that exists. Manager only.
--   voice_dept_done: completes the missing steps of ONE department on the chosen products of one order. Every step added
--     carries m:true and by '' like «إكمال المراحل الباقية» (item_steps_set); the workers' own steps stay as they are.
--     Returns what is needed to take it back: [{i:item, s:[idx…], d:closed by this call, t:old _t, n:new _t}]
--   voice_dept_undo: takes back exactly that.
-- =====================================================================
create or replace function public.voice_dept_done(p_order text, p_items jsonb, p_dept text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare o jsonb; it jsonb; r jsonb; rec jsonb; groups jsonb; g jsonb; x text; u text; n int; was boolean; added jsonb; undo jsonb := '[]'::jsonb; ts jsonb; old_t jsonb;
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  select data into o from public.docs where path = 'orders/' || p_order;
  if o is null then raise exception 'no_order'; end if;
  if not exists (select 1 from public.docs s, jsonb_array_elements(coalesce(s.data->'depts','[]'::jsonb)) d where s.path = 'meta/staff' and d->>'id' = p_dept) then raise exception 'no_dept'; end if;
  select data into r from public.docs where path = 'ireps/' || p_order for update;
  r := coalesce(r, jsonb_build_object('id', p_order, 'items', '{}'::jsonb));
  for u in select distinct * from jsonb_array_elements_text(p_items) loop
    it := null;
    select y into it from jsonb_array_elements(coalesce(o->'items','[]'::jsonb)) y where y->>'uid' = u limit 1;
    if it is null then raise exception 'no_item'; end if;
    if public.item_locked(o, it) then raise exception 'step_locked'; end if;
    groups := public.dept_steps(p_dept, public.item_kind(it->>'type'));
    if jsonb_array_length(groups) = 0 then raise exception 'not_concerned'; end if;
    rec := r->'items'->u->p_dept; was := public.dept_done(rec, groups);
    if was then continue; end if;
    rec := coalesce(rec, '{}'::jsonb); if not rec ? 's' then rec := rec || jsonb_build_object('s', '{}'::jsonb); end if;
    n := 0; added := '[]'::jsonb;
    for g in select * from jsonb_array_elements(groups) loop
      for x in select * from jsonb_array_elements_text(g) loop
        if not rec->'s' ? n::text then
          rec := jsonb_set(rec, array['s', n::text], jsonb_build_object('n', x, 'by', '', 'name', public.my_name(), 'at', public.fnow(), 'm', true)); added := added || to_jsonb(n);
        end if;
        n := n + 1;
      end loop;
    end loop;
    rec := rec || jsonb_build_object('done', true, 'by', '', 'name', public.my_name(), 'at', public.fnow(), 'm', true);
    old_t := r->'items'->u->'_t'; ts := to_jsonb(public.fnow());
    r := jsonb_set(r, array['items', u], coalesce(r->'items'->u, '{}'::jsonb) || jsonb_build_object(p_dept, rec, '_t', ts), true);
    undo := undo || jsonb_build_array(jsonb_build_object('i', u, 's', added, 't', old_t, 'n', ts));
  end loop;
  if jsonb_array_length(undo) > 0 then perform public.fput('ireps/' || p_order, r); end if;
  return jsonb_build_object('ok', true, 'undo', undo);
end $$;

create or replace function public.voice_dept_undo(p_order text, p_dept text, p_undo jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare o jsonb; it jsonb; r jsonb; rec jsonb; items jsonb; e jsonb; k text; u text;
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  select data into o from public.docs where path = 'orders/' || p_order;
  select data into r from public.docs where path = 'ireps/' || p_order for update;
  if r is null then return jsonb_build_object('ok', true, 'none', true); end if;
  for e in select * from jsonb_array_elements(p_undo) loop
    u := e->>'i'; items := r->'items'->u; rec := items->p_dept;
    if rec is null then continue; end if;
    it := null; select y into it from jsonb_array_elements(coalesce(o->'items','[]'::jsonb)) y where y->>'uid' = u limit 1;
    if it is not null and public.item_locked(o, it) then raise exception 'step_locked'; end if;
    for k in select * from jsonb_array_elements_text(e->'s') loop      -- only the steps this command added
      if coalesce((rec->'s'->k->>'m')::boolean, false) then rec := jsonb_set(rec, array['s'], (rec->'s') - k); end if;
    end loop;
    rec := rec - 'done' - 'by' - 'name' - 'at' - 'm';
    if (select count(*) from jsonb_object_keys(coalesce(rec->'s','{}'::jsonb))) = 0 then items := items - p_dept; else items := items || jsonb_build_object(p_dept, rec); end if;
    if items->'_t' = e->'n' then       -- nothing happened since: the product status is worked out as before
      if jsonb_typeof(e->'t') = 'number' then items := items || jsonb_build_object('_t', e->'t'); else items := items - '_t'; end if;
    end if;
    r := jsonb_set(r, array['items', u], items, true);
  end loop;
  perform public.fput('ireps/' || p_order, r);
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.voice_dept_done(text,jsonb,text) from public, anon;
revoke all on function public.voice_dept_undo(text,text,jsonb) from public, anon;
grant execute on function public.voice_dept_done(text,jsonb,text) to authenticated;
grant execute on function public.voice_dept_undo(text,text,jsonb) to authenticated;
