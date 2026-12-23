-- =====================================================================
-- Asalat Orders — the appointments for taking the measurements (decisions of 23/12). Run AFTER attendance.sql and BEFORE deals.sql. Re-runnable.
--   visits/<id> = { id, oid, ono, name, ph, ad, map, wk[], d, t, fee, who 'mgr'|<worker id>, lv 'm' measurements only|'f' the client's choices too,
--                   st 'new'|'sent'|'ok'|'x', items[], ch{}, note, sentAt, feeAt ''|'agent'|'mgr'|'bank'|'no', feeWas, at, okAt }
-- The manager makes the appointment (and a draft order for the client). The worker allowed to measure («meas» in meta/staff) reads his own
-- visits only, writes the measurements with the app's own screens and sends them; the manager approves: they go into the draft order, and
-- everything about the client is taken out of the visit, so he disappears from that worker's phone. The worker never sees a price but the visit's fee.
-- =====================================================================
drop policy if exists docs_visits_read on public.docs;
create policy docs_visits_read on public.docs as restrictive for select to anon, authenticated
  using (col <> 'visits' or public.is_manager() or (public.my_worker_id() <> '' and data->>'who' = public.my_worker_id()));
drop policy if exists docs_visits_ins on public.docs;
create policy docs_visits_ins on public.docs as restrictive for insert to anon, authenticated with check (split_part(path,'/',1) <> 'visits');
drop policy if exists docs_visits_upd on public.docs;
create policy docs_visits_upd on public.docs as restrictive for update to anon, authenticated using (split_part(path,'/',1) <> 'visits') with check (split_part(path,'/',1) <> 'visits');
drop policy if exists docs_visits_del on public.docs;
create policy docs_visits_del on public.docs as restrictive for delete to anon, authenticated using (split_part(path,'/',1) <> 'visits');

create or replace function public.deal_num(p text, p_max numeric) returns numeric language plpgsql immutable as $$
declare n numeric;
begin
  if coalesce(p,'') !~ '^\d{1,9}(\.\d{1,2})?$' then raise exception 'num'; end if;
  n := p::numeric; if n > p_max then raise exception 'num'; end if; return n;
end $$;
create or replace function public.visit_can(p_w text) returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.docs d, jsonb_array_elements(coalesce(d.data->'workers','[]'::jsonb)) w
    where d.path = 'meta/staff' and w->>'id' = p_w and coalesce((w->>'meas')::boolean,false)) $$;
create or replace function public.visit_note(v jsonb, p_kind text, p_to text) returns void
language plpgsql security definer set search_path = public as $$
declare u text;
begin
  for u in select 'mgr' where p_to = 'mgr' union all select x::text from public.uids_of_worker(case when p_to = 'mgr' then '' else p_to end) x loop
    perform public.fput('fnotes/n' || replace(gen_random_uuid()::text,'-',''), jsonb_build_object('k',p_kind,'to',u,'vid',v->>'id','title',v->>'name','from',public.my_name(),'d',v->>'d','t',v->>'t','at',public.fnow()));
  end loop;
end $$;
-- a worker's texts end in the manager's screens: letters that could be read as code are refused (the app replaces them before sending)
create or replace function public.visit_clean(p jsonb) returns boolean language sql immutable as $$
  select not exists(select 1 from jsonb_path_query(p,'strict $.**') v where jsonb_typeof(v) = 'string' and v#>>'{}' ~ '[<>"`]')
     and not exists(select 1 from jsonb_path_query(p,'strict $.**') v, lateral jsonb_object_keys(case when jsonb_typeof(v) = 'object' then v else '{}'::jsonb end) k where k !~ '^[A-Za-z0-9_:.-]{1,40}$') $$;
create or replace function public.visit_strip(v jsonb) returns jsonb language sql immutable as $$
  select (v - array['name','ph','ad','map','items','ch','note','wk']) || jsonb_build_object('n', case when jsonb_typeof(v->'items') = 'array' then jsonb_array_length(v->'items') else 0 end) $$;

-- the manager: make or change an appointment
create or replace function public.visit_save(p jsonb, p_eid text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v jsonb; n jsonb; i text := p->>'id'; f numeric; td date := (now() at time zone 'Asia/Dubai')::date;
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  if coalesce(i,'') !~ '^[A-Za-z0-9_-]{6,40}$' or coalesce(p->>'oid','') !~ '^[A-Za-z0-9_-]{2,60}$' then raise exception 'bad_id'; end if;
  if not public.att_once(p_eid) then return jsonb_build_object('ok', true, 'visit', (select data from public.docs where path = 'visits/' || i)); end if;
  if btrim(coalesce(p->>'name','')) = '' or btrim(coalesce(p->>'ph','')) = '' or btrim(coalesce(p->>'ad','')) = '' then raise exception 'fields'; end if;
  if coalesce(p->>'t','') !~ '^([01]\d|2[0-3]):[0-5]\d$' or p->>'d' is null then raise exception 'dates'; end if;
  f := public.deal_num(coalesce(nullif(p->>'fee',''),'0'), 100000);
  if coalesce(p->>'lv','') not in ('m','f') then raise exception 'fields'; end if;
  if coalesce(p->>'who','') <> 'mgr' and not public.visit_can(coalesce(p->>'who','')) then raise exception 'who'; end if;
  select data into v from public.docs where path = 'visits/' || i for update;
  if v is not null then
    if coalesce(v->>'st','') not in ('new','sent') then raise exception 'step'; end if;
    if v->>'who' <> p->>'who' then raise exception 'who'; end if;        -- another person = another visit (the first one is cancelled)
    if coalesce(v->>'feeAt','') in ('agent','mgr','bank') and (v->>'fee')::numeric <> f then raise exception 'paid'; end if;
  end if;
  if (p->>'d')::date < td and (v is null or v->>'d' <> p->>'d') then raise exception 'dates'; end if;
  n := coalesce(v, jsonb_build_object('id', i, 'st', 'new', 'feeAt', '', 'at', public.fnow())) || jsonb_build_object('oid', p->>'oid', 'ono', p->'ono', 'name', left(btrim(p->>'name'),120), 'ph', left(btrim(p->>'ph'),40), 'ad', left(btrim(p->>'ad'),300),
    'map', case when length(p->>'map') <= 500 and p->>'map' ~ '^https://[^\s"''<>`]+$' then p->>'map' else '' end, 'wk', coalesce(p->'wk','[]'::jsonb), 'd', (p->>'d')::date::text, 't', p->>'t', 'fee', f, 'who', p->>'who', 'lv', p->>'lv');
  perform public.fput('visits/' || i, n);
  if n->>'who' <> 'mgr' and (v is null or (v->>'d', v->>'t', v->>'ad', v->>'lv') is distinct from (n->>'d', n->>'t', n->>'ad', n->>'lv')) then perform public.visit_note(n, 'vsnew', n->>'who'); end if;
  return jsonb_build_object('ok', true, 'visit', n);
end $$;

-- the worker: the measurements (and the choices); again as often as he wants until the manager approves
create or replace function public.visit_send(p_id text, p jsonb, p_eid text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v jsonb; x jsonb; me text := public.my_worker_id();
begin
  if not public.att_once(p_eid) then return jsonb_build_object('ok', true, 'visit', (select data from public.docs where path = 'visits/' || p_id and data->>'who' = me)); end if;
  select data into v from public.docs where path = 'visits/' || p_id for update;
  if v is null or me = '' or v->>'who' <> me or not public.is_active() then raise exception 'forbidden'; end if;
  if v->>'st' not in ('new','sent') then raise exception 'closed'; end if;
  if jsonb_typeof(p->'items') <> 'array' or jsonb_array_length(p->'items') not between 1 and 20 or length(p::text) > 400000 or jsonb_typeof(coalesce(p->'ch','{}'::jsonb)) <> 'object' then raise exception 'items'; end if;
  if not public.visit_clean(jsonb_build_object('i', p->'items', 'c', coalesce(p->'ch','{}'::jsonb), 'n', coalesce(p->>'note',''))) then raise exception 'chars'; end if;
  for x in select * from jsonb_array_elements(p->'items') loop
    if coalesce(x->>'type','') not in ('salon','curtain','tbig','tsmall','box','arm','other') or coalesce(x->>'uid','') !~ '^[A-Za-z0-9_-]{4,40}$' then raise exception 'items'; end if;
    if exists(select 1 from jsonb_array_elements(case when jsonb_typeof(x->'media') = 'array' then x->'media' else '[]'::jsonb end) m, jsonb_array_elements_text(case when jsonb_typeof(m->'parts') = 'array' then m->'parts' else '[]'::jsonb end) f where f not like 'f/%') then raise exception 'items'; end if;
  end loop;
  v := v || jsonb_build_object('st','sent','items',p->'items','ch',case when v->>'lv' = 'f' then coalesce(p->'ch','{}'::jsonb) else '{}'::jsonb end,'note',left(coalesce(p->>'note',''),2000),'sentAt',public.fnow());
  perform public.fput('visits/' || p_id, v); perform public.visit_note(v, 'vssent', 'mgr');
  return jsonb_build_object('ok', true, 'visit', v);
end $$;

-- fee (who holds the money), ok (into the order, the client leaves the worker's phone), x (cancelled)
create or replace function public.visit_act(p_id text, p_act text, p jsonb, p_eid text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v jsonb; o jsonb; m boolean := public.is_manager(); t text := coalesce(p->>'to',''); its jsonb;
begin
  if not public.att_once(p_eid) then return jsonb_build_object('ok', true, 'visit', (select data from public.docs where path = 'visits/' || p_id and (m or data->>'who' = public.my_worker_id()))); end if;
  select data into v from public.docs where path = 'visits/' || p_id for update;
  if v is null or not (m or (public.is_active() and public.my_worker_id() <> '' and v->>'who' = public.my_worker_id())) then raise exception 'forbidden'; end if;
  if p_act = 'fee' then
    if coalesce((v->>'fee')::numeric,0) <= 0 then raise exception 'step'; end if;
    if m then if t not in ('mgr','agent','bank','no') or v->>'st' = 'x' then raise exception 'step'; end if;
    elsif v->>'st' not in ('new','sent') or t not in ('agent','bank','no') or v->>'feeAt' = 'mgr' then raise exception 'closed'; end if;
    v := v || jsonb_build_object('feeAt', t, 'feeTs', public.fnow()) || case when m and t = 'mgr' and v->>'feeAt' = 'agent' then '{"feeWas":"agent"}'::jsonb else '{}'::jsonb end;
  elsif not m then raise exception 'forbidden';
  elsif v->>'st' not in ('new','sent') then raise exception 'step';
  elsif p_act = 'x' then
    delete from public.docs where col = 'fnotes' and data->>'vid' = p_id and data->>'to' <> 'mgr';
    if v->>'who' <> 'mgr' then perform public.visit_note(v - 'name', 'vsx', v->>'who'); end if;
    v := public.visit_strip(v) || jsonb_build_object('st','x','okAt',public.fnow());
  elsif p_act = 'ok' then
    if v->>'who' <> 'mgr' then
      if v->>'st' <> 'sent' then raise exception 'step'; end if;
      select data into o from public.docs where path = 'orders/' || (v->>'oid') for update;
      if o is null or coalesce(o->>'status','') = 'canceled' then raise exception 'not_found'; end if;
      select coalesce(jsonb_agg(x order by i),'[]'::jsonb) into its from jsonb_array_elements(coalesce(o->'items','[]'::jsonb)) with ordinality z(x,i)
        where not exists(select 1 from jsonb_array_elements(v->'items') y where y->>'uid' = x->>'uid');
      o := o || jsonb_build_object('items', its || (v->'items'), 'ch', coalesce(o->'ch','{}'::jsonb) || coalesce(v->'ch','{}'::jsonb), 'rev', coalesce((o->>'rev')::int,0) + 1, 'ts', public.fnow(), 'dev', 'visit')
        || case when coalesce(v->>'note','') <> '' then jsonb_build_object('note', btrim(coalesce(o->>'note','') || E'\n' || (v->>'note'), E'\n ')) else '{}'::jsonb end;
      perform public.fput('orders/' || (v->>'oid'), o);
    end if;
    delete from public.docs where col = 'fnotes' and data->>'vid' = p_id and data->>'to' <> 'mgr';
    v := public.visit_strip(v) || jsonb_build_object('st','ok','okAt',public.fnow());
  else raise exception 'bad'; end if;
  perform public.fput('visits/' || p_id, v);
  return jsonb_build_object('ok', true, 'visit', v, 'order', o);
end $$;
-- the visit's fee already paid for an order: taken off its price
create or replace function public.visit_paid(p_order text) returns numeric language sql stable security definer set search_path = public as $$
  select coalesce(sum((data->>'fee')::numeric),0) from public.docs where col = 'visits' and data->>'oid' = p_order and data->>'feeAt' in ('agent','mgr','bank') and data->>'st' <> 'x' $$;
revoke all on function public.deal_num(text,numeric), public.visit_can(text), public.visit_note(jsonb,text,text), public.visit_clean(jsonb), public.visit_strip(jsonb), public.visit_paid(text),
  public.visit_save(jsonb,text), public.visit_send(text,jsonb,text), public.visit_act(text,text,jsonb,text) from public, anon, authenticated;
grant execute on function public.visit_save(jsonb,text), public.visit_send(text,jsonb,text), public.visit_act(text,text,jsonb,text) to authenticated;
select 'Asalat visits ready' as result;
