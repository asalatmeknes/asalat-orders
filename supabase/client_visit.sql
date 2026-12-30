-- =====================================================================
-- Asalat Orders — the client answers his measuring appointment on his own link (agreed 23/12, first of two steps)
-- Run AFTER visits.sql, deals.sql and client_link.sql (re-runnable, changes no data). One link from the appointment to the delivery.
--   visits/<id> gains: cf '' | 'ok' confirmed | 'ask' he proposes another time | 'xr' he asks to cancel, cfBy 'client'|'mgr', cfAt, ask {d,t},
--                      lk = the day and time that were sent to him (d t), no = his proposal was not possible, cfn = how many answers
--   The client changes nothing by himself but his confirmation: another time and a cancellation are requests, the manager decides.
-- =====================================================================
create or replace function public.visit_client(p_order text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v jsonb; w text;
begin
  select data into v from public.docs where col = 'visits' and data->>'oid' = p_order and coalesce(data->>'why','') <> 'swap'
    order by (data->>'st' in ('new','sent')) desc, (data->>'at')::bigint desc limit 1;
  if v is null then return null; end if;
  if v->>'st' = 'x' then return '{"st":"x"}'::jsonb; end if;
  if v->>'st' in ('sent','ok') then return '{"st":"done"}'::jsonb; end if;
  select x->>'name' into w from public.docs d, jsonb_array_elements(coalesce(d.data->'workers','[]'::jsonb)) x where d.path = 'meta/staff' and x->>'id' = v->>'who';
  return jsonb_strip_nulls(jsonb_build_object('st','new','d',v->>'d','t',v->>'t','ad',v->>'ad','fee',(v->>'fee')::numeric,'paid',coalesce(v->>'feeAt','') in ('agent','mgr','bank'),
    'wk',v->'wk','cf',coalesce(v->>'cf',''),'ask',v->'ask','no',v->'no','w',case when v->>'cf' = 'ok' then w end,'today',(now() at time zone 'Asia/Dubai')::date::text,'hi',(v->'wa'->>'pg')::boolean,
    'adr',case when (v->'wa'->>'pg')::boolean then public.visit_addr(v) end,'mk',case when (v->'wa'->>'pg')::boolean then public.map_key() end,'adk',case when v->>'adBy' = 'client' then true end));   -- hi: his page begins with this card (wa_visit.sql)
end $$;

create or replace function public.client_visit(p_token text, p_act text, p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_oid text; v jsonb; o jsonb; td date := (now() at time zone 'Asia/Dubai')::date; k text; ask jsonb; t text; ad0 text;
begin
  if p_token is null or length(p_token) < 10 then raise exception 'bad_link'; end if;
  select order_id into v_oid from public.client_links where token = p_token;
  if v_oid is null then raise exception 'bad_link'; end if;
  select data into o from public.docs where path = 'orders/' || v_oid;
  if o is null or coalesce(o->>'status','') not in ('saved','draft') then raise exception 'bad_link'; end if;
  select data into v from public.docs where col = 'visits' and data->>'oid' = v_oid and data->>'st' = 'new' order by (data->>'at')::bigint desc limit 1 for update;
  if v is null or (v->>'d')::date < td or p->>'d0' is distinct from v->>'d' or p->>'t0' is distinct from v->>'t' then raise exception 'changed'; end if;   -- he answers the time he read
  if coalesce((v->>'cfn')::int,0) >= 20 then raise exception 'many'; end if;
  ad0 := v->>'ad';
  -- 30/12 (his rule): from the card's page nothing is confirmed, and no other time asked, before his name, his address and his house on the map are there
  if v->'wa'->>'pg' = 'true' and p_act in ('ok','ask') and v->>'cf' is distinct from 'ok' then v := public.visit_addr_put(v, coalesce(p->'adr', public.visit_addr(v))); end if;
  if p_act = 'ok' then
    if v->>'cf' = 'ok' then return jsonb_build_object('ok', true, 'visit', public.visit_client(v_oid)); end if;
    v := (v - 'ask' - 'no') || '{"cf":"ok"}'::jsonb; k := 'vcok';
  elsif p_act = 'ask' then
    if coalesce(p->>'t','') !~ '^([01]\d|2[0-3]):[0-5]\d$' or coalesce(p->>'d','') !~ '^\d{4}-\d\d-\d\d$' or (p->>'d')::date not between td and td + 90 then raise exception 'dates'; end if;
    ask := jsonb_build_object('d', p->>'d', 't', p->>'t');
    if ask = jsonb_build_object('d', v->>'d', 't', v->>'t') then raise exception 'dates'; end if;
    v := (v - 'no') || jsonb_build_object('cf','ask','ask',ask); k := 'vcask';
  elsif p_act = 'xr' then
    if v->>'cf' = 'xr' then return jsonb_build_object('ok', true, 'visit', public.visit_client(v_oid)); end if;
    v := (v - 'ask' - 'no') || '{"cf":"xr"}'::jsonb; k := 'vcx';
  else raise exception 'bad'; end if;
  v := v || jsonb_build_object('cfBy','client','cfAt',public.fnow(),'cfn',coalesce((v->>'cfn')::int,0) + 1);
  perform public.fput('visits/' || (v->>'id'), v);
  if p_act = 'ok' and v->>'who' <> 'mgr' and v->>'ad' is distinct from ad0 then perform public.visit_note(v, 'vsch', v->>'who'); end if;   -- who goes learns the address
  t := coalesce(nullif(v->>'name',''), '');
  perform public.fput('fnotes/n' || replace(gen_random_uuid()::text,'-',''), jsonb_build_object('k',k,'to','mgr','vid',v->>'id','title',t,'from',t,'at',public.fnow(),'d',coalesce(ask->>'d',v->>'d'),'t',coalesce(ask->>'t',v->>'t')));
  return jsonb_build_object('ok', true, 'visit', public.visit_client(v_oid));
end $$;

-- the day before (or the same day): not confirmed yet → the manager, once for that day
create or replace function public.visit_remind() returns int language plpgsql security definer set search_path = public as $$
declare v jsonb; n int := 0; td date := (now() at time zone 'Asia/Dubai')::date;
begin
  for v in select data from public.docs where col = 'visits' and data->>'st' = 'new' and coalesce(data->>'cf','') = '' and (data->>'d')::date between td and td + 1 and (data->>'at')::bigint < public.fnow() - 7200000 loop
    if not public.att_once('vcw|' || (v->>'id') || '|' || (v->>'d')) then continue; end if;
    perform public.fput('fnotes/n' || replace(gen_random_uuid()::text,'-',''), jsonb_build_object('k','vcwait','to','mgr','vid',v->>'id','title',v->>'name','from',v->>'name','at',public.fnow(),'d',v->>'d','t',v->>'t')); n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.visit_client(text), public.client_visit(text,text,jsonb), public.visit_remind() from public, anon, authenticated;
grant execute on function public.client_visit(text,text,jsonb) to anon, authenticated;
do $$ begin
  if exists(select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'asalat-visit-remind';
    perform cron.schedule('asalat-visit-remind', '15 5-16 * * *', 'select public.visit_remind()');
  end if;
end $$;
select 'client visit ready' as result;
