-- =====================================================================
-- Asalat Orders — the appointments for taking the measurements (decisions of 23/12). Run AFTER attendance.sql and BEFORE deals.sql. Re-runnable.
--   visits/<id> = { id, oid, ono, name, ph, ad, map, wk[], d, t, fee, who 'mgr'|<worker id>, lv 'm' measurements only|'f' the client's choices too,
--                   st 'new'|'sent'|'ok'|'x', items[], ch{}, note, sentAt, feeAt ''|'agent'|'mgr'|'bank'|'no', feeWas, at, okAt,
--                   why 'client'|'noans'|'other'|'swap' (cancelled), hid (taken off the list, its paid fee still counts) }
--   visitn/<id> = the client of the visit for the manager only: { id, name, ph, ad, map, wk[], cid, mk (the order was made by this visit), why text }.
--                 It stays after the visit is closed (the name in the list, «a new appointment for the same client»).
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

drop policy if exists docs_visitn_read on public.docs;
create policy docs_visitn_read on public.docs as restrictive for select to anon, authenticated using (col <> 'visitn' or public.is_manager());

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
  select (v - array['name','ph','ad','map','items','ch','note','wk','adx','adOld']) || jsonb_build_object('n', case when jsonb_typeof(v->'items') = 'array' then jsonb_array_length(v->'items') else 0 end) $$;

-- the manager: make or change an appointment
create or replace function public.visit_save(p jsonb, p_eid text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v jsonb; n jsonb; x jsonb; i text := p->>'id'; f numeric; td date := (now() at time zone 'Asia/Dubai')::date;
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  if coalesce(i,'') !~ '^[A-Za-z0-9_-]{6,40}$' or coalesce(p->>'oid','') !~ '^[A-Za-z0-9_-]{2,60}$' then raise exception 'bad_id'; end if;
  if not public.att_once(p_eid) then return jsonb_build_object('ok', true, 'visit', (select data from public.docs where path = 'visits/' || i)); end if;
  if btrim(coalesce(p->>'name','')) = '' or btrim(coalesce(p->>'ph','')) = '' or (btrim(coalesce(p->>'ad','')) = '' and not public.wa_page(p->>'ph')) then raise exception 'fields'; end if;   -- 30/12: the client writes his address himself, on his page (wa_visit.sql)
  if coalesce(p->>'t','') !~ '^([01]\d|2[0-3]):[0-5]\d$' or p->>'d' is null then raise exception 'dates'; end if;
  f := public.deal_num(coalesce(nullif(p->>'fee',''),'0'), 100000);
  if coalesce(p->>'lv','') not in ('m','f') then raise exception 'fields'; end if;
  if coalesce(p->>'who','') <> 'mgr' and not public.visit_can(coalesce(p->>'who','')) then raise exception 'who'; end if;
  select data into v from public.docs where path = 'visits/' || i for update;
  if v is not null then
    if coalesce(v->>'st','') not in ('new','sent') then raise exception 'step'; end if;
    if v->>'who' <> p->>'who' then raise exception 'who'; end if;        -- another person = another visit (the first one is cancelled)
    if coalesce(v->>'feeAt','') in ('agent','mgr','bank') and (v->>'fee')::numeric <> f then raise exception 'paid'; end if;
    if v->>'st' = 'sent' and v->>'oid' <> p->>'oid' then raise exception 'step'; end if;    -- measurements never go to another client
  end if;
  if (p->>'d')::date < td and (v is null or v->>'d' <> p->>'d') then raise exception 'dates'; end if;
  n := coalesce(v, jsonb_build_object('id', i, 'st', 'new', 'feeAt', '', 'at', public.fnow())) || jsonb_build_object('oid', p->>'oid', 'ono', p->'ono', 'name', left(btrim(p->>'name'),120), 'ph', left(btrim(p->>'ph'),40), 'ad', left(btrim(p->>'ad'),300),
    'map', case when length(p->>'map') <= 500 and p->>'map' ~ '^https://[^\s"''<>`]+$' then p->>'map' else '' end, 'wk', coalesce(p->'wk','[]'::jsonb), 'd', (p->>'d')::date::text, 't', p->>'t', 'fee', f, 'who', p->>'who', 'lv', p->>'lv');
  if v is not null and (v->>'d', v->>'t') is distinct from (n->>'d', n->>'t') then n := n - array['cf','cfBy','cfAt','ask','no']; end if;   -- another time: the client confirms again
  -- 30/12: the parts of the address he wrote himself, so that the client completes only what is missing (visit_addr); what the client wrote stays his while it is not changed
  if jsonb_typeof(p->'adx') = 'object' then
    x := jsonb_strip_nulls(jsonb_build_object('name', left(btrim(translate(coalesce(p->'adx'->>'name',''),'<>"`','    ')),80), 'em', left(btrim(translate(coalesce(p->'adx'->>'em',''),'<>"`','    ')),20), 'area', left(btrim(translate(coalesce(p->'adx'->>'area',''),'<>"`','    ')),200), 'house', left(btrim(translate(coalesce(p->'adx'->>'house',''),'<>"`','    ')),60), 'one', case when p->'adx'->>'one' = 'true' then true end));
    n := n || jsonb_build_object('ad', case when x->>'area' = '' and x->>'house' = '' then '' else public.addr_line(x) end);
    if not coalesce(v->>'adBy' = 'client' and (v->'adx') - array['note','one'] = x - 'one', false) then n := (n - array['adBy','adOld']) || jsonb_build_object('adx', x, 'adBy', 'mgr'); end if;
  end if;
  perform public.fput('visits/' || i, n);
  perform public.fput('visitn/' || i, coalesce((select data from public.docs where path = 'visitn/' || i), '{}'::jsonb) || jsonb_build_object('id', i, 'name', n->>'name', 'ph', n->>'ph', 'ad', n->>'ad', 'map', n->>'map', 'wk', n->'wk',
    'cid', left(coalesce(p->>'cid',''),60), 'mk', coalesce((p->>'mk')::boolean,false)));
  if n->>'who' <> 'mgr' then
    if v is null then perform public.visit_note(n, 'vsnew', n->>'who');
    elsif (v->>'d', v->>'t', v->>'ad', v->>'lv', v->>'ph', (v->>'fee')::numeric) is distinct from (n->>'d', n->>'t', n->>'ad', n->>'lv', n->>'ph', f) then perform public.visit_note(n, 'vsch', n->>'who'); end if;
  end if;
  return jsonb_build_object('ok', true, 'visit', (select data from public.docs where path = 'visits/' || i));   -- 30/12: as kept (wa_visit.sql adds the card)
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

-- one measured product into a product the order already has: only what he measured, the photos and notes of both
create or replace function public.visit_merge(o jsonb, y jsonb, k jsonb) returns jsonb language sql immutable as $$
  select o || coalesce((select jsonb_object_agg(e.key, e.value) from jsonb_each(y) e where k ? e.key and e.key not in ('uid','type','media','note','stage')),'{}'::jsonb)
    || jsonb_build_object('media', (case when jsonb_typeof(o->'media') = 'array' then o->'media' else '[]'::jsonb end) || (case when jsonb_typeof(y->'media') = 'array' then y->'media' else '[]'::jsonb end),
         'note', btrim(coalesce(o->>'note','') || E'\n' || coalesce(y->>'note',''), E'\n ')) $$;

-- fee (who holds the money), ok (into the order, the client leaves the worker's phone), x (cancelled), move (the paid fee of a cancelled
-- visit follows the client to his new order), del (out of the list; a paid fee stays counted)
-- ok: p.map = { <uid measured>: { to: 'skip' | <uid, or #place, of a product of the order>, k: [what was measured] } }; not in the map = a new product
create or replace function public.visit_act(p_id text, p_act text, p jsonb, p_eid text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v jsonb; o jsonb; m boolean := public.is_manager(); t text := coalesce(p->>'to',''); its jsonb; y jsonb; mp jsonb; j int; sv boolean;
begin
  if not public.att_once(p_eid) then return jsonb_build_object('ok', true, 'visit', (select data from public.docs where path = 'visits/' || p_id and (m or data->>'who' = public.my_worker_id()))); end if;
  select data into v from public.docs where path = 'visits/' || p_id for update;
  if v is null or not (m or (public.is_active() and public.my_worker_id() <> '' and v->>'who' = public.my_worker_id())) then raise exception 'forbidden'; end if;
  if p_act = 'fee' then
    if coalesce((v->>'fee')::numeric,0) <= 0 then raise exception 'step'; end if;
    if m then if t not in ('mgr','agent','bank','no') then raise exception 'step'; end if;
    elsif v->>'st' not in ('new','sent') or t not in ('agent','bank','no') or v->>'feeAt' = 'mgr' then raise exception 'closed'; end if;
    v := v || jsonb_build_object('feeAt', t, 'feeTs', public.fnow()) || case when m and t = 'mgr' and v->>'feeAt' = 'agent' then '{"feeWas":"agent"}'::jsonb else '{}'::jsonb end;
  elsif not m then raise exception 'forbidden';
  elsif p_act = 'move' then
    if v->>'st' <> 'x' or v->>'feeAt' not in ('agent','mgr','bank') or not exists(select 1 from public.docs where path = 'orders/' || t) or exists(select 1 from public.docs where path = 'deals/' || (v->>'oid')) then raise exception 'step'; end if;
    v := v || jsonb_build_object('oid', t);
  elsif p_act = 'del' then
    if v->>'st' not in ('ok','x') then raise exception 'step'; end if;
    if v->>'feeAt' = 'agent' and v->>'who' <> 'mgr' then raise exception 'held'; end if;
    if v->>'feeAt' in ('agent','mgr','bank') then v := v || '{"hid":true}'::jsonb;
    else delete from public.docs where path in ('visits/' || p_id, 'visitn/' || p_id); return jsonb_build_object('ok', true, 'gone', p_id); end if;
  elsif p_act in ('lk','cfok','cfyes','cfno') then      -- the client's confirmation (client_visit.sql): sent to him, confirmed by phone, his time accepted, not possible
    if v->>'st' <> 'new' then raise exception 'step'; end if;
    if p_act = 'lk' then v := v || jsonb_build_object('lk', (v->>'d') || ' ' || (v->>'t'));
    elsif p_act = 'cfok' then v := (v - 'ask' - 'no') || jsonb_build_object('cf','ok','cfBy','mgr','cfAt',public.fnow());
    else
      if coalesce(v->>'cf','') not in ('ask','xr') or (p_act = 'cfyes' and v->>'cf' <> 'ask') then raise exception 'step'; end if;
      if p_act = 'cfno' then v := (v - 'ask' - 'cf') || '{"no":true}'::jsonb;
      else
        if (v->'ask'->>'d')::date < (now() at time zone 'Asia/Dubai')::date then raise exception 'dates'; end if;
        v := (v - 'ask' - 'no') || (v->'ask') || jsonb_build_object('cf','ok','cfBy','client','cfAt',public.fnow());
        if v->>'who' <> 'mgr' then perform public.visit_note(v, 'vsch', v->>'who'); end if;
      end if;
    end if;
  elsif v->>'st' not in ('new','sent') then raise exception 'step';
  elsif p_act = 'x' then
    delete from public.docs where col = 'fnotes' and data->>'vid' = p_id and data->>'to' <> 'mgr';
    if v->>'who' <> 'mgr' then perform public.visit_note(v - 'name', 'vsx', v->>'who'); end if;
    t := case when p->>'why' in ('client','noans','swap') then p->>'why' else 'other' end;
    if btrim(coalesce(p->>'txt','')) <> '' then update public.docs set data = data || jsonb_build_object('why', left(btrim(p->>'txt'),200)) where path = 'visitn/' || p_id; end if;
    v := public.visit_strip(v) || jsonb_build_object('st','x','why',t,'okAt',public.fnow());
  elsif p_act = 'ok' then
    if v->>'who' <> 'mgr' then
      if v->>'st' <> 'sent' then raise exception 'step'; end if;
      select data into o from public.docs where path = 'orders/' || (v->>'oid') for update;
      if o is null or coalesce(o->>'status','') = 'canceled' then raise exception 'not_found'; end if;
      sv := coalesce(o->>'status','') = 'saved';                          -- approved already: its choices are not written over
      select coalesce(jsonb_agg(x order by i),'[]'::jsonb) into its from jsonb_array_elements(coalesce(o->'items','[]'::jsonb)) with ordinality z(x,i)
        where not exists(select 1 from jsonb_array_elements(v->'items') n where n->>'uid' = x->>'uid');
      for y in select * from jsonb_array_elements(v->'items') loop
        mp := p->'map'->(y->>'uid');
        if mp is null then its := its || jsonb_build_array(y);
        elsif mp->>'to' = 'skip' then null;
        else
          select i::int - 1 into j from jsonb_array_elements(its) with ordinality z(x,i) where x->>'type' = y->>'type' and (x->>'uid' = mp->>'to' or (not x ? 'uid' and '#' || (i-1) = mp->>'to')) limit 1;
          if j is null or jsonb_typeof(mp->'k') <> 'array' then raise exception 'items'; end if;
          its := jsonb_set(its, array[j::text], public.visit_merge(its->j, y, mp->'k'));
        end if;
      end loop;
      o := o || jsonb_build_object('items', its, 'ch', case when sv then coalesce(v->'ch','{}'::jsonb) || coalesce(o->'ch','{}'::jsonb) else coalesce(o->'ch','{}'::jsonb) || coalesce(v->'ch','{}'::jsonb) end, 'rev', coalesce((o->>'rev')::int,0) + 1, 'ts', public.fnow(), 'dev', 'visit')
        || case when coalesce(v->>'note','') <> '' then jsonb_build_object('note', btrim(coalesce(o->>'note','') || E'\n' || (v->>'note'), E'\n ')) else '{}'::jsonb end;
      perform public.fput('orders/' || (v->>'oid'), o);
    end if;
    delete from public.docs where col = 'fnotes' and data->>'vid' = p_id and data->>'to' <> 'mgr';
    v := public.visit_strip(v) || jsonb_build_object('st','ok','okAt',public.fnow());
  else raise exception 'bad'; end if;
  perform public.fput('visits/' || p_id, v);
  return jsonb_build_object('ok', true, 'visit', (select data from public.docs where path = 'visits/' || p_id), 'order', o);
end $$;
-- the visit's fee already paid for an order (a cancelled visit too: the fee is kept): taken off its price
create or replace function public.visit_paid(p_order text) returns numeric language sql stable security definer set search_path = public as $$
  select coalesce(sum((data->>'fee')::numeric),0) from public.docs where col = 'visits' and data->>'oid' = p_order and data->>'feeAt' in ('agent','mgr','bank') $$;
-- cancelled appointments leave after 30 days, unless a fee was paid
create or replace function public.visit_scan() returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  delete from public.docs where col = 'visits' and data->>'st' = 'x' and coalesce(data->>'feeAt','') not in ('agent','mgr','bank') and coalesce((data->>'okAt')::bigint,0) < public.fnow() - 30*86400000::bigint;
  get diagnostics n = row_count;
  delete from public.docs a where a.col = 'visitn' and not exists(select 1 from public.docs b where b.path = 'visits/' || (a.data->>'id'));
  return n;
end $$;
revoke all on function public.deal_num(text,numeric), public.visit_can(text), public.visit_note(jsonb,text,text), public.visit_clean(jsonb), public.visit_strip(jsonb), public.visit_paid(text), public.visit_merge(jsonb,jsonb,jsonb), public.visit_scan(),
  public.visit_save(jsonb,text), public.visit_send(text,jsonb,text), public.visit_act(text,text,jsonb,text) from public, anon, authenticated;
grant execute on function public.visit_save(jsonb,text), public.visit_send(text,jsonb,text), public.visit_act(text,text,jsonb,text) to authenticated;
-- the appointments made before 23/12 (evening): their client, for the manager
insert into public.docs(path,col,data) select 'visitn/' || (data->>'id'), 'visitn', jsonb_build_object('id',data->>'id','name',data->>'name','ph',data->>'ph','ad',data->>'ad','map',data->>'map','wk',data->'wk','cid','','mk',true)
  from public.docs where col = 'visits' and data ? 'name' on conflict (path) do nothing;
do $$ begin
  if exists(select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'asalat-visit-scan';
    perform cron.schedule('asalat-visit-scan', '35 0 * * *', 'select public.visit_scan()');
  end if;
end $$;
select 'Asalat visits ready' as result;
