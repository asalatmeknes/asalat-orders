-- =====================================================================
-- Asalat Orders — the client's page on his phone: reminders by themselves (agreed 23/12, second of two steps)
-- Run AFTER push.sql, visits.sql, deals.sql, client_link.sql, client_visit.sql and client_requests.sql (re-runnable, changes no data).
--   client_subs       the phones that asked for the reminders, one row per phone and order (nobody reads it; at most 6 per order)
--   cpush/<id>        what the client was told: { id, oid, k what, s its mark (told once), d, t, at, ok when it reached a phone, wa by WhatsApp }
--   cpush/u-<order>   { u: true, oid, n how many phones, ok last sign of life }        manager only, written by the server only
-- The triggers read what the manager does (a new time, an offer, a contract, a payment received, the stage of the work, an answer) and tell
-- the phones of THAT order through push-send. No amount of money and no address in a notification. A failure never blocks the work itself.
-- =====================================================================
create table if not exists public.client_subs(
  endpoint text not null, order_id text not null, p256dh text not null, auth text not null, ua text not null default '',
  created_at timestamptz not null default clock_timestamp(), last_ok timestamptz, ack_at timestamptz, primary key (endpoint, order_id));
alter table public.client_subs enable row level security;   -- no policy on purpose
revoke all on public.client_subs from anon, authenticated;
drop policy if exists docs_cpush_read on public.docs;
create policy docs_cpush_read on public.docs as restrictive for select to anon, authenticated using (col <> 'cpush' or public.is_manager());
drop policy if exists docs_cpush_ins on public.docs;
create policy docs_cpush_ins on public.docs as restrictive for insert to anon, authenticated with check (split_part(path,'/',1) <> 'cpush');
drop policy if exists docs_cpush_upd on public.docs;
create policy docs_cpush_upd on public.docs as restrictive for update to anon, authenticated using (split_part(path,'/',1) <> 'cpush') with check (split_part(path,'/',1) <> 'cpush');
drop policy if exists docs_cpush_del on public.docs;
create policy docs_cpush_del on public.docs as restrictive for delete to anon, authenticated using (split_part(path,'/',1) <> 'cpush');

create or replace function public.cpush_state(p_oid text, p_ok boolean) returns void language plpgsql security definer set search_path = public as $$
declare o jsonb; n int;
begin
  select data into o from public.docs where path = 'cpush/u-' || p_oid; select count(*) into n from public.client_subs where order_id = p_oid;
  if o is null and n = 0 then return; end if;
  perform public.fput('cpush/u-' || p_oid, jsonb_build_object('id','u-' || p_oid,'u',true,'oid',p_oid,'n',n,'ok',case when p_ok then public.fnow() else coalesce((o->>'ok')::bigint,0) end));
end $$;
create or replace function public.client_push_key(p_token text) returns text language sql stable security definer set search_path = public as $$
  select nullif(c.vapid_public,'') from public.push_cfg c where c.id = 1 and exists(select 1 from public.client_links where token = p_token and length(p_token) >= 10) $$;
-- only the push services of the browsers: the server never calls an address somebody made up
create or replace function public.client_push_sub(p_token text, p_endpoint text, p_p256dh text, p_auth text, p_ua text) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_oid text;
begin
  if length(coalesce(p_token,'')) < 10 then raise exception 'bad_link'; end if;
  select order_id into v_oid from public.client_links where token = p_token; if v_oid is null then raise exception 'bad_link'; end if;
  if length(coalesce(p_endpoint,'')) > 1000 or coalesce(p_endpoint,'') !~ '^https://(fcm\.googleapis\.com|android\.googleapis\.com|web\.push\.apple\.com|[a-z0-9-]+\.push\.apple\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)/[^\s"''<>]+$' then raise exception 'bad_endpoint'; end if;
  if coalesce(p_p256dh,'') !~ '^[A-Za-z0-9_-]{80,100}$' or coalesce(p_auth,'') !~ '^[A-Za-z0-9_-]{16,40}$' then raise exception 'bad_key'; end if;
  perform pg_advisory_xact_lock(hashtext('csub' || v_oid));
  insert into public.client_subs(endpoint, order_id, p256dh, auth, ua) values (p_endpoint, v_oid, p_p256dh, p_auth, left(coalesce(p_ua,''),200))
    on conflict (endpoint, order_id) do update set p256dh = excluded.p256dh, auth = excluded.auth, ua = excluded.ua;
  delete from public.client_subs where order_id = v_oid and endpoint in (select endpoint from public.client_subs where order_id = v_oid order by created_at desc offset 6);
  perform public.cpush_state(v_oid, true); return true;
end $$;
create or replace function public.client_push_unsub(p_token text, p_endpoint text) returns void language plpgsql security definer set search_path = public as $$
declare v_oid text;
begin
  select order_id into v_oid from public.client_links where token = p_token and length(p_token) >= 10; if v_oid is null then return; end if;
  delete from public.client_subs where endpoint = p_endpoint and order_id = v_oid; perform public.cpush_state(v_oid, false);
end $$;

-- one thing to tell the phones of an order, once per mark
create or replace function public.client_tell(p_oid text, p_k text, p_s text, p_x jsonb default '{}'::jsonb) returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not exists(select 1 from public.client_subs s join public.client_links l on l.order_id = s.order_id where s.order_id = p_oid) then return false; end if;
  if not public.att_once('cp|' || p_oid || '|' || p_s) then return false; end if;
  perform public.fput('cpush/c' || replace(gen_random_uuid()::text,'-',''), jsonb_strip_nulls(coalesce(p_x,'{}'::jsonb) || jsonb_build_object('oid',p_oid,'k',p_k,'s',p_s,'at',public.fnow())));
  return true;
end $$;
-- the first payment not fully received: its place and its date
create or replace function public.deal_next(d jsonb) returns jsonb language plpgsql stable set search_path = public as $$
declare x jsonb; i int;
begin
  for x, i in select z.v, z.o from jsonb_array_elements(public.deal_alloc(d)) with ordinality z(v,o) loop   -- 29/12: not a cheque, nor one with no date yet
    if (x->>'left')::numeric > 0 and x->>'h' is distinct from 'chq' and (not x ? 'w' or x ? 'r') then return jsonb_build_object('i', i - 1, 'd', x->>'d'); end if;
  end loop; return null;
end $$;
create or replace function public.client_ev() returns trigger language plpgsql security definer set search_path = public as $$
declare n jsonb := new.data; o jsonb := case when tg_op = 'UPDATE' then old.data end; v_oid text; k text; x jsonb;
begin
  v_oid := case new.col when 'visits' then n->>'oid' when 'creqs' then n->>'order' when 'fnotes' then n->>'oid' else n->>'id' end;
  if v_oid is null or not exists(select 1 from public.client_subs where order_id = v_oid) then return new; end if;
  begin
    if new.col = 'visits' and coalesce(n->>'why','') <> 'swap' then
      x := jsonb_build_object('d',n->>'d','t',n->>'t');
      if n->>'st' = 'new' and o is not null and (o->>'d',o->>'t') is distinct from (n->>'d',n->>'t') then perform public.client_tell(v_oid, case when o->>'cf' = 'ask' and n->>'cf' = 'ok' then 'vyes' else 'vtime' end, 'v|' || (n->>'d') || ' ' || (n->>'t') || '|' || public.fnow(), x);
      elsif n->>'st' = 'new' and o is null and exists(select 1 from public.docs where col = 'visits' and path <> new.path and data->>'oid' = v_oid) and not exists(select 1 from public.docs where col = 'visits' and path <> new.path and data->>'oid' = v_oid and data->>'d' = n->>'d' and data->>'t' = n->>'t') then perform public.client_tell(v_oid, 'vtime', 'v|' || (n->>'d') || ' ' || (n->>'t') || '|' || public.fnow(), x);
      elsif n->>'st' = 'new' and o is not null and n ? 'no' and not o ? 'no' then perform public.client_tell(v_oid, 'vno', 'n|' || public.fnow(), x);
      elsif n->>'st' = 'x' and o->>'st' in ('new','sent') then perform public.client_tell(v_oid, 'vx', 'x|' || (n->>'id'), x);
      elsif n->>'st' in ('sent','ok') and o->>'st' = 'new' then perform public.client_tell(v_oid, 'vdone', 'd|' || (n->>'id')); end if;
    elsif new.col = 'deals' then
      if n->'q'->>'st' = 'sent' and (o->'q'->>'st' is distinct from 'sent' or o->'q'->>'v' is distinct from n->'q'->>'v') then perform public.client_tell(v_oid, 'offer', 'q|' || (n->'q'->>'v')); end if;
      if n->'inf'->>'st' = 'back' and o->'inf'->>'st' is distinct from 'back' then perform public.client_tell(v_oid, 'info', 'i|' || (n->'inf'->>'at')); end if;   -- 27/12
      if n->'c'->>'st' = 'sent' and (o->'c'->>'st' is distinct from 'sent' or o->'c'->>'at' is distinct from n->'c'->>'at') then perform public.client_tell(v_oid, 'contract', 'c|' || (n->'c'->>'at')); end if;
      if jsonb_array_length(coalesce(n->'rc','[]'::jsonb)) > jsonb_array_length(coalesce(o->'rc','[]'::jsonb)) then perform public.client_tell(v_oid, 'paid', 'r|' || (n->'rc'->-1->>'id')); end if;
    elsif new.col = 'orders' then
      -- 27/12 (asked): the design he wanted changed was changed: told once for each request
      if n->>'status' = 'saved' and o->'dz'->>'st' = 'chg' and n->'dz' is not distinct from o->'dz' and o->'dz'->'g' = public.order_design(o) and public.order_design(n) is distinct from public.order_design(o) then perform public.client_tell(v_oid, 'design', 'g|' || (o->'dz'->>'at')); end if;
      if n->>'status' = 'saved' and n->>'stage' in ('work','ready','done') and n->>'stage' is distinct from o->>'stage' then perform public.client_tell(v_oid, n->>'stage', 's|' || (n->>'stage')); end if;
    elsif new.col = 'creqs' then
      if n->>'status' in ('fee','work','ans','done') and n->>'status' is distinct from o->>'status' and n->>'deleted' is null then perform public.client_tell(v_oid, case when n->>'status' = 'done' then 'rdone' else 'reply' end, 'a|' || (n->>'id') || '|' || (n->>'status')); end if;
    elsif new.col = 'fnotes' and tg_op = 'INSERT' and n->>'k' in ('dqmsg','dcmsg') then perform public.client_tell(v_oid, 'msgwa', 'm|' || (n->>'k') || '|' || public.fnow());   -- 25/12
    elsif new.col = 'fnotes' and tg_op = 'INSERT' and n->>'k' = 'dprem' then
      select data into x from public.docs where path = 'deals/' || v_oid; x := public.deal_next(x);
      if x is not null then perform public.client_tell(v_oid, 'payrem', 'p|' || (x->>'i') || '|' || (x->>'d'), jsonb_build_object('d', x->>'d')); end if;
    end if;
  exception when others then raise warning 'client_ev: %', sqlerrm; end;
  return new;
end $$;
drop trigger if exists client_ev on public.docs;
create trigger client_ev after insert or update on public.docs for each row when (new.col in ('visits','deals','orders','creqs','fnotes')) execute function public.client_ev();
drop trigger if exists cpush_push on public.docs;
create trigger cpush_push after insert on public.docs for each row when (new.col = 'cpush' and not new.data ? 'u' and not new.data ? 'wa') execute function public.fnote_push();

-- the manager: told by WhatsApp (kept, so the button does not ask again), or a reminder of the payment sent to the phone with one press
create or replace function public.client_told(p_order text, p_k text, p_s text, p_push boolean) returns boolean language plpgsql security definer set search_path = public as $$
declare x jsonb;
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  if coalesce(p_s,'') !~ '^[a-z]\|[A-Za-z0-9_|: .-]{1,80}$' or coalesce(p_k,'') not in ('offer','contract','pay1','payrem','work','ready','done','link','vtime','design') or not exists(select 1 from public.docs where path = 'orders/' || p_order) then raise exception 'bad'; end if;
  if coalesce(p_push,false) then
    if p_k <> 'payrem' then raise exception 'bad'; end if;
    select public.deal_next(data) into x from public.docs where path = 'deals/' || p_order; if x is null then raise exception 'bad'; end if;
    return public.client_tell(p_order, 'payrem', p_s || '|' || to_char(now() at time zone 'Asia/Dubai','YYYYMMDD'), jsonb_build_object('d', x->>'d'));
  end if;
  perform public.fput('cpush/c' || replace(gen_random_uuid()::text,'-',''), jsonb_build_object('oid',p_order,'k',p_k,'s',p_s,'at',public.fnow(),'wa',true)); return true;
end $$;

-- for push-send only: the phones, the client's link (it opens his page), and what each phone needs to confirm
create or replace function public.cpush_targets(p_secret text, p_path text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare c record; n jsonb; tk text; i text := split_part(p_path,'/',2);
begin
  select * into c from public.push_cfg where id = 1; if c.secret is null or p_secret is distinct from c.secret then raise exception 'forbidden'; end if;
  select data into n from public.docs where path = p_path and col = 'cpush'; select token into tk from public.client_links where order_id = n->>'oid';
  if n is null or tk is null then return '{"subs":[]}'::jsonb; end if;
  return jsonb_build_object('note', n, 'id', i, 'url', '#' || tk, 'vapid', jsonb_build_object('public',c.vapid_public,'private',c.vapid_private,'subject',c.subject),
    'subs', coalesce((select jsonb_agg(jsonb_build_object('endpoint',s.endpoint,'p256dh',s.p256dh,'auth',s.auth,'a',jsonb_build_object('u',c.fn_url,'c',1,'i',i,'t',public.reach_tok('c|' || i),'e',md5(s.endpoint)))) from public.client_subs s where s.order_id = n->>'oid'),'[]'::jsonb));
end $$;
create or replace function public.cpush_done(p_secret text, p_ok jsonb, p_gone jsonb) returns void language plpgsql security definer set search_path = public as $$
declare v_oid text; os text[];
begin
  if p_secret is distinct from (select secret from public.push_cfg where id = 1) then raise exception 'forbidden'; end if;
  update public.client_subs set last_ok = now() where coalesce(p_ok,'[]'::jsonb) ? endpoint;
  os := array(select distinct order_id from public.client_subs where coalesce(p_gone,'[]'::jsonb) ? endpoint);
  delete from public.client_subs where coalesce(p_gone,'[]'::jsonb) ? endpoint;
  foreach v_oid in array os loop perform public.cpush_state(v_oid, false); end loop;
end $$;
create or replace function public.cpush_ack(p_id text, p_t text, p_e text) returns boolean language plpgsql security definer set search_path = public as $$
declare v_oid text;
begin
  if coalesce(p_id,'') !~ '^[A-Za-z0-9_-]{4,60}$' or p_t is distinct from public.reach_tok('c|' || p_id) then return false; end if;
  select data->>'oid' into v_oid from public.docs where path = 'cpush/' || p_id; if v_oid is null then return false; end if;
  update public.client_subs set ack_at = now() where order_id = v_oid and md5(endpoint) = p_e; if not found then return false; end if;
  update public.docs set data = data || jsonb_build_object('ok', public.fnow()) where path = 'cpush/' || p_id and not data ? 'ok';
  perform public.cpush_state(v_oid, true); return true;
end $$;

-- the client's own reminder, the day before a confirmed appointment; and the tidying
create or replace function public.client_remind() returns int language plpgsql security definer set search_path = public as $$
declare v jsonb; n int := 0; td date := (now() at time zone 'Asia/Dubai')::date;
begin
  if exists(select 1 from public.client_subs) then
    for v in select data from public.docs where col = 'visits' and data->>'st' = 'new' and data->>'cf' = 'ok' and (data->>'d')::date = td + 1 loop
      if public.client_tell(v->>'oid', 'vrem', 'm|' || (v->>'d') || ' ' || (v->>'t'), jsonb_build_object('d',v->>'d','t',v->>'t')) then n := n + 1; end if;
    end loop;
  end if;
  delete from public.client_subs s where not exists(select 1 from public.client_links l where l.order_id = s.order_id);
  delete from public.docs where col = 'cpush' and not data ? 'u' and (data->>'at')::bigint < public.fnow() - 180*86400000::bigint;
  delete from public.docs a where a.col = 'cpush' and a.data ? 'u' and not exists(select 1 from public.docs b where b.path = 'orders/' || (a.data->>'oid'));
  return n;
end $$;
revoke all on function public.cpush_state(text,boolean), public.client_push_key(text), public.client_push_sub(text,text,text,text,text), public.client_push_unsub(text,text), public.client_tell(text,text,text,jsonb), public.deal_next(jsonb), public.client_ev(),
  public.client_told(text,text,text,boolean), public.cpush_targets(text,text), public.cpush_done(text,jsonb,jsonb), public.cpush_ack(text,text,text), public.client_remind() from public, anon, authenticated;
grant execute on function public.client_push_key(text), public.client_push_sub(text,text,text,text,text), public.client_push_unsub(text,text) to anon, authenticated;
grant execute on function public.client_told(text,text,text,boolean) to authenticated;
do $$ begin grant execute on function public.cpush_targets(text,text), public.cpush_done(text,jsonb,jsonb), public.cpush_ack(text,text,text) to service_role; exception when undefined_object then null; end $$;
do $$ begin
  if exists(select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'asalat-client-remind';
    perform cron.schedule('asalat-client-remind', '5 6-15 * * *', 'select public.client_remind()');
  end if;
end $$;
select 'client push ready' as result;
