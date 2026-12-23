-- =====================================================================
-- Asalat Orders — did the notification reach the worker's phone? (asked 23/12, points 8 and 9)
-- Run AFTER push.sql, push_lang.sql, pushgate.sql and attendance.sql (re-runnable). Replaces push_targets and push_done.
--   reach/<note id>  one important notification sent to a worker (orders, appointments, follow-ups):
--                    { id, uid, w, n name, k, oid, ono, fid, vid, t title, at, ok (time it arrived), via 'push'|'app', al (the manager was told) }
--   reach/u-<uid>    the state of a worker's phones: { u: true, uid, w, n, dev how many, pr (a phone has confirmed before), ok last sign of life }
-- The phone confirms by itself when a notification arrives (sw.js → push-send → push_ack), and the app when it is opened (push_here).
-- Not arrived after one hour of WORKING time: the manager is told once, until the phone answers again. Nobody is accused on a guess:
-- a phone that never confirmed anything only shows «أُرسل» and raises no alert. Only the manager reads these rows; only the server writes them.
-- =====================================================================
alter table public.push_subs add column if not exists ack_at timestamptz;
drop policy if exists docs_reach_read on public.docs;
create policy docs_reach_read on public.docs as restrictive for select to anon, authenticated using (col <> 'reach' or public.is_manager());
drop policy if exists docs_reach_ins on public.docs;
create policy docs_reach_ins on public.docs as restrictive for insert to anon, authenticated with check (split_part(path,'/',1) <> 'reach');
drop policy if exists docs_reach_upd on public.docs;
create policy docs_reach_upd on public.docs as restrictive for update to anon, authenticated using (split_part(path,'/',1) <> 'reach') with check (split_part(path,'/',1) <> 'reach');
drop policy if exists docs_reach_del on public.docs;
create policy docs_reach_del on public.docs as restrictive for delete to anon, authenticated using (split_part(path,'/',1) <> 'reach');

create or replace function public.reach_kind(k text) returns boolean language sql immutable as $$
  select k in ('oassign','oedit','osheet','orec','opause','oresume','ocancel','vsnew','vsch','vsx','assign','edit','reply','ready','collect','payok','reopen') $$;
create or replace function public.reach_tok(p_id text) returns text language sql stable security definer set search_path = public as $$
  select left(encode(sha256(convert_to(secret || '|ack|' || p_id,'UTF8')),'hex'),32) from public.push_cfg where id = 1 $$;
create or replace function public.reach_exempt(p_w text) returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.docs d, jsonb_array_elements(coalesce(d.data->'workers','[]'::jsonb)) w
    where d.path = 'meta/staff' and w->>'id' = p_w and coalesce((w->>'pushExempt')::boolean,false)) $$;
create or replace function public.reach_off(p_w text, p_k text) returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.docs d, jsonb_array_elements(coalesce(d.data->'workers','[]'::jsonb)) w
    where d.path = 'meta/staff' and w->>'id' = p_w and coalesce(w->'pushOff','[]'::jsonb) ? p_k) $$;
-- the state of one worker's phones; p_ok: he has just given a sign of life
create or replace function public.reach_w(p_uid uuid, p_ok boolean) returns void
language plpgsql security definer set search_path = public as $$
declare p record; o jsonb; d jsonb;
begin
  select * into p from public.profiles where uid = p_uid;
  if p is null or p.role <> 'worker' or p.status <> 'active' then delete from public.docs where path = 'reach/u-' || p_uid; return; end if;
  select data into o from public.docs where path = 'reach/u-' || p_uid;
  d := jsonb_build_object('id','u-' || p_uid,'u',true,'uid',p_uid,'w',coalesce(p.worker_id,''),'n',p.name,
    'dev',(select count(*) from public.push_subs where uid = p_uid),'pr',exists(select 1 from public.push_subs where uid = p_uid and ack_at is not null),
    'ok',case when p_ok then public.fnow() else coalesce((o->>'ok')::bigint,0) end);
  if d is distinct from o then perform public.fput('reach/u-' || p_uid, d); end if;
end $$;
create or replace function public.reach_subs() returns trigger language plpgsql security definer set search_path = public as $$
begin
  begin perform public.reach_w(case when tg_op = 'DELETE' then old.uid else new.uid end, false); exception when others then null; end;
  return null;
end $$;
drop trigger if exists reach_subs on public.push_subs;
create trigger reach_subs after insert or delete or update of uid on public.push_subs for each row execute function public.reach_subs();

-- each important notification written for a worker is followed; it never blocks the notification itself
create or replace function public.reach_new() returns trigger language plpgsql security definer set search_path = public as $$
declare p record; n jsonb := new.data; i text := split_part(new.path,'/',2);
begin
  if coalesce(n->>'to','') = 'mgr' or not public.reach_kind(coalesce(n->>'k','')) then return new; end if;
  begin
    select * into p from public.profiles where uid = (n->>'to')::uuid;
    if p is null or p.role <> 'worker' or public.reach_off(p.worker_id, n->>'k') then return new; end if;
    perform public.fput('reach/' || i, jsonb_strip_nulls(jsonb_build_object('id',i,'uid',p.uid,'w',p.worker_id,'n',p.name,'k',n->>'k','oid',n->>'oid','ono',n->'ono','fid',n->>'fid','vid',n->>'vid','t',left(coalesce(n->>'title',''),80),'at',public.fnow())));
    if not exists(select 1 from public.docs where path = 'reach/u-' || p.uid) then perform public.reach_w(p.uid, false); end if;
  exception when others then null; end;
  return new;
end $$;
drop trigger if exists fnote_reach on public.docs;
create trigger fnote_reach after insert on public.docs for each row when (new.col = 'fnotes') execute function public.reach_new();

-- a sign of life: the alert already given about him says since when he is back
create or replace function public.reach_back(p_uid uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.reach_w(p_uid, true);
  update public.docs set data = data || jsonb_build_object('okAt', public.fnow()) where col = 'fnotes' and data->>'k' in ('pmiss','pgone') and data->>'uid' = p_uid::text and not data ? 'okAt';
end $$;
-- the phone received it (called by push-send only; the token comes inside the encrypted notification)
create or replace function public.push_ack(p_id text, p_t text, p_e text) returns boolean
language plpgsql security definer set search_path = public as $$
declare u uuid;
begin
  if coalesce(p_id,'') !~ '^[A-Za-z0-9_-]{4,60}$' or p_t is distinct from public.reach_tok(p_id) then return false; end if;
  select uid into u from public.push_subs where md5(endpoint) = p_e; if u is null then return false; end if;
  update public.push_subs set ack_at = now() where md5(endpoint) = p_e;
  update public.docs set data = data || jsonb_build_object('ok',public.fnow(),'via','push') where path = 'reach/' || p_id and data->>'uid' = u::text and not data ? 'ok';
  perform public.reach_back(u); return true;
end $$;
-- the worker's app is open and has its notifications: everything sent to him has arrived
create or replace function public.push_here() returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_active() or public.is_manager() then return; end if;
  update public.docs set data = data || jsonb_build_object('ok',public.fnow(),'via','app') where col = 'reach' and data->>'uid' = auth.uid()::text and not data ? 'ok' and not data ? 'u';
  perform public.reach_back(auth.uid());
end $$;

-- working minutes since a moment (the hours of «الحضور», with their special periods)
create or replace function public.reach_mins(p_at bigint) returns int language plpgsql stable security definer set search_path = public as $$
declare a timestamp := to_timestamp(p_at/1000.0) at time zone 'Asia/Dubai'; b timestamp := now() at time zone 'Asia/Dubai'; d date; x jsonb; n int := 0; f int; t int;
begin
  for d in select g::date from generate_series(greatest(a::date, b::date - 7), b::date, interval '1 day') g loop
    f := case when d = a::date then extract(hour from a)::int*60 + extract(minute from a)::int else 0 end;
    t := case when d = b::date then extract(hour from b)::int*60 + extract(minute from b)::int else 1440 end;
    for x in select * from jsonb_array_elements(public.att_day(d)) loop n := n + greatest(0, least(t,(x->>1)::int) - greatest(f,(x->>0)::int)); end loop;
  end loop;
  return n;
end $$;
-- every 10 minutes: what has not arrived after an hour of work → the manager, once per worker until he is back
create or replace function public.reach_scan() returns int language plpgsql security definer set search_path = public as $$
declare s jsonb; c int; o bigint; n int := 0;
begin
  if not exists(select 1 from public.docs where col = 'reach') then return 0; end if;
  delete from public.docs where col = 'reach' and not data ? 'u' and (data->>'at')::bigint < public.fnow() - 14*86400000::bigint;
  if jsonb_array_length(public.att_day((now() at time zone 'Asia/Dubai')::date)) = 0 then return 0; end if;
  for s in select data from public.docs where col = 'reach' and data ? 'u' loop
    if not exists(select 1 from public.profiles where uid = (s->>'uid')::uuid and status = 'active' and role = 'worker') then delete from public.docs where path = 'reach/u-' || (s->>'uid'); continue; end if;
    if (not (s->>'pr')::boolean and (s->>'dev')::int > 0) or public.reach_exempt(s->>'w') then continue; end if;
    select count(*), min((data->>'at')::bigint) into c, o from public.docs where col = 'reach' and data->>'uid' = s->>'uid' and not data ? 'u' and not data ? 'ok' and (data->>'at')::bigint > (s->>'ok')::bigint;
    if c = 0 or public.reach_mins(o) < 60 then continue; end if;
    if exists(select 1 from public.docs where col = 'reach' and data->>'uid' = s->>'uid' and data ? 'al' and not data ? 'ok' and (data->>'at')::bigint > (s->>'ok')::bigint) then continue; end if;
    update public.docs set data = data || '{"al":true}'::jsonb where col = 'reach' and data->>'uid' = s->>'uid' and not data ? 'u' and not data ? 'ok' and (data->>'at')::bigint > (s->>'ok')::bigint;
    perform public.fput('fnotes/n' || replace(gen_random_uuid()::text,'-',''), jsonb_build_object('k','pmiss','to','mgr','uid',s->>'uid','title','','from',s->>'n','c',c,'dev',(s->>'dev')::int,'at',public.fnow())); n := n + 1;
  end loop;
  return n;
end $$;

-- the devices of the recipient, now with what a worker's phone needs to confirm
create or replace function public.push_targets(p_secret text, p_path text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c record; n jsonb; tos uuid[]; i text := split_part(p_path,'/',2);
begin
  select * into c from public.push_cfg where id = 1;
  if c.secret is null or p_secret is distinct from c.secret then raise exception 'forbidden'; end if;
  select data into n from public.docs where path = p_path and col = 'fnotes';
  if n is null then return jsonb_build_object('subs','[]'::jsonb); end if;
  if n->>'to' = 'mgr' then tos := array(select uid from public.profiles where role = 'manager' and status = 'active');
  else tos := array[(n->>'to')::uuid]; end if;
  -- kinds turned off: the manager's own choice (users/<uid>); for a worker, the manager's choice for him (meta/staff, decision of 09/12)
  tos := array(select t from unnest(tos) t where not exists(select 1 from public.docs u, public.profiles p where p.uid = t and p.role = 'manager'
             and u.path = 'users/' || t and coalesce(u.data->'pushOff','[]'::jsonb) ? (n->>'k'))
           and not exists(select 1 from public.profiles p, public.docs s, jsonb_array_elements(coalesce(s.data->'workers','[]'::jsonb)) w
             where p.uid = t and p.role <> 'manager' and s.path = 'meta/staff' and w->>'id' = p.worker_id and coalesce(w->'pushOff','[]'::jsonb) ? (n->>'k')));
  return jsonb_build_object('note', n, 'id', i,
    'vapid', jsonb_build_object('public', c.vapid_public, 'private', c.vapid_private, 'subject', c.subject),
    'subs', coalesce((select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth,
                        'lang', coalesce(nullif((select u.data->'prefs'->>'lang' from public.docs u where u.path = 'users/' || s.uid::text), ''), 'ar'))
                        || case when n->>'to' <> 'mgr' and c.fn_url <> '' then jsonb_build_object('a', jsonb_build_object('u', c.fn_url, 'i', i, 't', public.reach_tok(i), 'e', md5(s.endpoint))) else '{}'::jsonb end)
                      from public.push_subs s where s.uid = any(tos)), '[]'::jsonb));
end $$;
-- a phone the push service no longer knows: the app was deleted, or its notifications were turned off
create or replace function public.push_done(p_secret text, p_ok jsonb, p_gone jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare us uuid[]; p record;
begin
  if p_secret is distinct from (select secret from public.push_cfg where id = 1) then raise exception 'forbidden'; end if;
  us := array(select distinct uid from public.push_subs where coalesce(p_gone,'[]'::jsonb) ? endpoint);
  delete from public.push_subs where coalesce(p_gone,'[]'::jsonb) ? endpoint;          -- expired devices
  update public.push_subs set last_ok = now() where coalesce(p_ok,'[]'::jsonb) ? endpoint;
  for p in select * from public.profiles where uid = any(us) and role = 'worker' and status = 'active' and not exists(select 1 from public.push_subs s where s.uid = profiles.uid) loop
    if public.reach_exempt(p.worker_id) then continue; end if;
    begin insert into public.notify_log(eid) values ('pgone-' || p.uid || '-' || to_char(now() at time zone 'Asia/Dubai','YYYYMMDD')); exception when unique_violation then continue; end;
    update public.docs set data = data || '{"al":true}'::jsonb where col = 'reach' and data->>'uid' = p.uid::text and not data ? 'u' and not data ? 'ok';
    perform public.fput('fnotes/n' || replace(gen_random_uuid()::text,'-',''), jsonb_build_object('k','pgone','to','mgr','uid',p.uid,'title','','from',p.name,'at',public.fnow()));
  end loop;
end $$;

revoke all on function public.reach_kind(text), public.reach_tok(text), public.reach_exempt(text), public.reach_off(text,text), public.reach_w(uuid,boolean), public.reach_subs(), public.reach_new(), public.reach_back(uuid),
  public.push_ack(text,text,text), public.push_here(), public.reach_mins(bigint), public.reach_scan(), public.push_targets(text,text), public.push_done(text,jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.push_here() to authenticated;
do $$ begin grant execute on function public.push_targets(text,text), public.push_done(text,jsonb,jsonb), public.push_ack(text,text,text) to service_role; exception when undefined_object then null; end $$;
do $$ declare u uuid; begin for u in select uid from public.profiles where role = 'worker' and status = 'active' loop perform public.reach_w(u,false); end loop; end $$;
do $$ begin
  if exists(select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'asalat-reach-scan';
    perform cron.schedule('asalat-reach-scan', '*/10 * * * *', 'select public.reach_scan()');
  end if;
end $$;
select 'reach ready' as result;
