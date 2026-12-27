-- =====================================================================
-- Asalat Orders — «الحضور»: overtime hours, leaves and absences of the workers (decisions of 23/12)
-- Run AFTER cids.sql and push_lang.sql (re-runnable; changes no existing data).
--   att/<id> = { id, kind, worker, src, at, d, ... , status, ack, hist:[...] }
--     kind  'ot'    overtime:  d (day), f, t (minutes from 00:00 of d; t may pass 1440), oid, ono, why, h0 (minutes the worker's
--                   hours give, counted by the server), h (minutes that count), rest (part of h0 on a rest day)
--           'leave' leave asked by the worker or recorded by the manager: d, d2, days (working days), why
--           'abs'   absence recorded by the manager, or by the worker himself (excused|sick|late, then the manager approves, or makes it
--                   «unexcused»; type0 / h0 = what the worker wrote): type excused|unexcused|sick|late ; d, d2, days ; late → h (minutes)
--     src    who recorded it: 'worker' | 'mgr'
--     status 'w' waiting · 'y' approved as asked · 'e' corrected and approved · 'n' refused · 'm' recorded by the manager · 'x' cancelled
--     ack    the worker's answer to a decision that differs from what he wrote (e, n) or that he did not ask for (m):
--            'ask' waiting · 'ok' he agrees · 'obj' he objects · 'none' no answer in 3 days · 'fin' decided after an objection
--     wn     true = recorded by the manager because the worker did not record it himself: a warning;
--            pn = which time it is, counted over pm months · ded true = deduction decided by the manager, by hand (days or hours)
--   meta/att = { pen:{months}, days:{"0":[[480,780],[840,1080]],...}, periods:[{from,to,days}] }  (0 = Sunday); an empty day = rest day.
-- Every worker reads his own rows only, and every write goes through the functions below (even the manager's).
-- =====================================================================

-- who reads: the manager, and the worker himself (restrictive = on top of the other read rules, which it can only narrow)
drop policy if exists docs_att_read on public.docs;
create policy docs_att_read on public.docs as restrictive for select to anon, authenticated
  using (col <> 'att' or public.is_manager() or (public.is_active() and public.my_worker_id() <> '' and data->>'worker' = public.my_worker_id()));
drop policy if exists docs_att_ins on public.docs;
create policy docs_att_ins on public.docs as restrictive for insert to anon, authenticated with check (split_part(path,'/',1) <> 'att');
drop policy if exists docs_att_upd on public.docs;
create policy docs_att_upd on public.docs as restrictive for update to anon, authenticated using (split_part(path,'/',1) <> 'att') with check (split_part(path,'/',1) <> 'att');
drop policy if exists docs_att_del on public.docs;
create policy docs_att_del on public.docs as restrictive for delete to anon, authenticated using (split_part(path,'/',1) <> 'att');

-- ------------------------------------------------------------ the working hours
create or replace function public.att_day(p_d date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare m jsonb; k text := extract(dow from p_d)::int::text; r jsonb;
begin
  select data into m from public.docs where path = 'meta/att';
  select p->'days'->k into r from jsonb_array_elements(case when jsonb_typeof(m->'periods') = 'array' then m->'periods' else '[]'::jsonb end) p
    where p->>'from' <= p_d::text and p->>'to' >= p_d::text and jsonb_typeof(p->'days'->k) = 'array' limit 1;
  if r is null and jsonb_typeof(m->'days'->k) = 'array' then r := m->'days'->k; end if;
  return coalesce(r, case k when '1' then '[]'::jsonb when '5' then '[[480,720],[840,1080]]'::jsonb else '[[480,780],[840,1080]]'::jsonb end);
end $$;
-- 27/12: an official holiday (meta/att.hol, written by the manager or due.sql)
create or replace function public.att_hol(p_d date) returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.docs, jsonb_array_elements(case when jsonb_typeof(data->'hol') = 'array' then data->'hol' else '[]'::jsonb end) h where path = 'meta/att' and h->>'from' <= p_d::text and h->>'to' >= p_d::text) $$;
revoke all on function public.att_hol(date) from public, anon, authenticated;
-- 27/12 (his rule): work on a holiday counts like on a rest day, once the worker has asked and he has agreed
-- minutes outside the working hours, and how many of them on a rest day
create or replace function public.att_mins(p_d date, p_f int, p_t int) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare i int; a int; b int; s jsonb; x jsonb; n int := 0; rest int := 0; m int;
begin
  for i in 0..1 loop
    a := greatest(p_f, i*1440) - i*1440; b := least(p_t, (i+1)*1440) - i*1440;
    if b <= a then continue; end if;
    s := case when public.att_hol(p_d + i) then '[]'::jsonb else public.att_day(p_d + i) end; m := b - a;
    if jsonb_array_length(s) = 0 then rest := rest + m;
    else for x in select * from jsonb_array_elements(s) loop m := m - greatest(0, least(b,(x->>1)::int) - greatest(a,(x->>0)::int)); end loop; end if;
    n := n + m;
  end loop;
  return jsonb_build_object('n', n, 'rest', rest);
end $$;
create or replace function public.att_wdays(p_a date, p_b date) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from generate_series(p_a, p_b, interval '1 day') g where jsonb_array_length(public.att_day(g::date)) > 0 $$;
create or replace function public.att_today() returns date language sql stable as $$ select (now() at time zone 'Asia/Dubai')::date $$;

-- ------------------------------------------------------------ helpers
create or replace function public.att_note(d jsonb, p_to text, p_kind text) returns void
language plpgsql security definer set search_path = public as $$
declare base jsonb; u uuid;
begin
  -- what the row is about, without any reason (it shows on the lock screen)
  base := jsonb_build_object('k', p_kind, 'aid', d->>'id', 'at', public.fnow(), 'from', public.my_name(),
    'title', case when d->>'kind' = 'ot' or d->>'type' = 'late' then to_char((d->>'d')::date,'DD/MM') || ' · ' || trim(to_char(coalesce((d->>'h')::numeric,0)/60,'FM990.99'),'.') || 'h'
             else to_char((d->>'d')::date,'DD/MM') || case when d->>'d2' <> d->>'d' then ' – ' || to_char((d->>'d2')::date,'DD/MM') else '' end end);
  if p_to = 'mgr' then perform public.fput('fnotes/n' || replace(gen_random_uuid()::text,'-',''), base || jsonb_build_object('to','mgr'));
  else for u in select * from public.uids_of_worker(d->>'worker') loop perform public.fnote_to(u::text, base); end loop; end if;
end $$;
create or replace function public.att_h(d jsonb, e jsonb) returns jsonb language sql stable security definer set search_path = public as $$
  select d || jsonb_build_object('hist', coalesce(d->'hist','[]'::jsonb) || jsonb_build_array(e || jsonb_build_object('at', public.fnow(), 'by', public.my_name(), 'mgr', public.is_manager()))) $$;
-- a request sent twice (double tap, weak connection) counts once
create or replace function public.att_once(p_eid text) returns boolean language plpgsql security definer set search_path = public as $$
begin
  if coalesce(p_eid,'') = '' then return true; end if;
  insert into public.notify_log(eid) values (p_eid); return true;
exception when unique_violation then return false; end $$;
-- the same hours, or the same days, already recorded for this worker
create or replace function public.att_clash(p_w text, p_kind text, p_id text, p_d date, p_f int, p_t int, p_d2 date) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.docs x where x.col = 'att' and x.data->>'worker' = p_w and x.data->>'id' <> coalesce(p_id,'') and x.data->>'status' <> 'x' and
    case when p_kind = 'ot' then x.data->>'kind' = 'ot'
           and ((x.data->>'d')::date - p_d)*1440 + (x.data->>'f')::int < p_t and ((x.data->>'d')::date - p_d)*1440 + (x.data->>'t')::int > p_f
         else x.data->>'kind' in ('leave','abs') and coalesce(x.data->>'type','') <> 'late' and x.data->>'status' <> 'n'
           and (x.data->>'d')::date <= p_d2 and (x.data->>'d2')::date >= p_d end) $$;

-- absences the worker did not record carry a warning with its number (pn), counted again after every change. The app never makes a
-- deduction by itself (decision of 23/12): only the manager does, by hand, on one record (att_decide 'ded').
create or replace function public.att_pens(p_w text) returns void
language plpgsql security definer set search_path = public as $$
declare r record; n int;
begin
  for r in select path, data from public.docs where col = 'att' and data->>'worker' = p_w and data ? 'wn' and data->>'status' = 'm' loop
    select count(*)::int into n from public.docs x where x.col = 'att' and x.data->>'worker' = p_w and x.data ? 'wn' and x.data->>'status' = 'm'
      and (x.data->>'d')::date > (r.data->>'d')::date - make_interval(months => (r.data->>'pm')::int)
      and (x.data->>'d', (x.data->>'at')::bigint, x.path) <= (r.data->>'d', (r.data->>'at')::bigint, r.path);
    if coalesce((r.data->>'pn')::int,0) <> n then perform public.fput(r.path, r.data || jsonb_build_object('pn', n)); end if;
  end loop;
end $$;

-- ------------------------------------------------------------ record (or change while it waits)
create or replace function public.att_save(p jsonb, p_eid text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare mgr boolean; w text; k text := p->>'kind'; v_id text := p->>'id'; old jsonb; d jsonb; da date; db date; f int; t int; c jsonb; why text := left(btrim(coalesce(p->>'why','')),500); ono jsonb; ty text;
begin
  if not public.is_active() then raise exception 'forbidden'; end if;
  mgr := public.is_manager(); w := case when mgr then coalesce(p->>'worker','') else public.my_worker_id() end;
  if w = '' then raise exception 'no_worker'; end if;
  if mgr and not exists(select 1 from public.docs s, jsonb_array_elements(coalesce(s.data->'workers','[]'::jsonb)) x where s.path = 'meta/staff' and x->>'id' = w) then raise exception 'no_worker'; end if;
  if coalesce(v_id,'') !~ '^a[a-z0-9]{8,30}$' then raise exception 'bad'; end if;
  if k not in ('ot','leave','abs') or (k = 'abs' and not mgr and coalesce(p->>'type','') not in ('excused','sick','late')) then raise exception 'forbidden'; end if;
  perform pg_advisory_xact_lock(hashtext('att' || w));      -- two phones at the same moment: one after the other
  if not public.att_once(p_eid) then return jsonb_build_object('ok', true, 'dup', true); end if;
  select data into old from public.docs where path = 'att/' || v_id;
  if old is not null and (old->>'worker' <> w or old->>'kind' <> k or old->>'status' <> 'w' or mgr) then raise exception 'decided'; end if;
  da := (p->>'d')::date;
  if da < public.att_today() - (case when mgr then 400 else 3 end) and k <> 'leave' then raise exception 'late'; end if;
  if k = 'ot' then
    f := (p->>'f')::int; t := (p->>'t')::int;
    if f < 0 or f >= 1440 or t <= f or t - f > 960 then raise exception 'bad'; end if;
    if (da + make_interval(mins => t)) > (now() at time zone 'Asia/Dubai') + interval '5 minutes' then raise exception 'future'; end if;
    if public.att_clash(w,'ot',v_id,da,f,t,da) then raise exception 'overlap'; end if;
    c := public.att_mins(da,f,t);
    if (c->>'n')::int <= 0 then raise exception 'inside'; end if;
    if coalesce(p->>'oid','') <> '' then
      select o.data->'no' into ono from public.docs o where o.path = 'orders/' || (p->>'oid');
      if not found then raise exception 'no_order'; end if;
    end if;
    d := jsonb_build_object('d',da::text,'f',f,'t',t,'oid',coalesce(p->>'oid',''),'ono',ono,'why',why,'h0',c->'n','h',c->'n','rest',c->'rest');
  else
    ty := coalesce(p->>'type','');
    if k = 'abs' and ty not in ('excused','unexcused','sick','late') then raise exception 'bad'; end if;
    if k = 'abs' and not mgr and ty <> 'sick' and why = '' then raise exception 'why'; end if;
    if ty = 'late' then
      if coalesce((p->>'h')::int,0) not between 1 and 720 then raise exception 'bad'; end if;
      if exists(select 1 from public.docs x where x.col = 'att' and x.data->>'worker' = w and x.data->>'type' = 'late' and x.data->>'d' = da::text and x.data->>'id' <> v_id and x.data->>'status' not in ('x','n')) then raise exception 'overlap'; end if;
      d := jsonb_build_object('type',ty,'d',da::text,'d2',da::text,'h',(p->>'h')::int,'days',0,'why',why);
    else
      db := coalesce((p->>'d2')::date, da);
      if db < da or db - da > 90 then raise exception 'bad'; end if;
      if k = 'leave' and not mgr and da < public.att_today() - 3 then raise exception 'late'; end if;
      if k = 'leave' and not mgr and why = '' then raise exception 'why'; end if;
      if public.att_wdays(da,db) = 0 then raise exception 'rest'; end if;
      if public.att_clash(w,k,v_id,da,null,null,db) then raise exception 'overlap'; end if;
      d := jsonb_build_object('d',da::text,'d2',db::text,'days',public.att_wdays(da,db),'why',why) || case when k = 'abs' then jsonb_build_object('type',ty) else '{}'::jsonb end;
    end if;
    if k = 'abs' and not mgr then d := d || jsonb_build_object('type0',ty) || case when ty = 'late' then jsonb_build_object('h0',d->'h') else '{}'::jsonb end; end if;
  end if;
  if old is not null then d := public.att_h((old - 'h' - 'h0') || d, jsonb_build_object('k','edit'));
  else
    d := jsonb_build_object('id',v_id,'kind',k,'worker',w,'src',case when mgr then 'mgr' else 'worker' end,'at',public.fnow(),
           'status',case when mgr then 'm' else 'w' end) || d;
    if mgr then d := d || jsonb_build_object('ack','ask','ackAt',public.fnow()); end if;
    if mgr and k = 'abs' and coalesce((p->>'wn')::boolean, false) then
      select s.data->'pen' into c from public.docs s where s.path = 'meta/att';
      d := d || jsonb_build_object('wn', true, 'pm', least(24, greatest(1, coalesce((c->>'months')::int, 12))));
    end if;
    d := public.att_h(d, jsonb_build_object('k','new'));
  end if;
  perform public.fput('att/' || v_id, d);
  if d ? 'wn' then perform public.att_pens(w); select data into d from public.docs where path = 'att/' || v_id; end if;
  if old is null then perform public.att_note(d, case when mgr then 'w' else 'mgr' end, case when mgr then case when d ? 'wn' then 'atwrn' when k = 'abs' then 'atabs' else 'atadd' end when k = 'ot' then 'atreq' when k = 'abs' then 'atabw' else 'atlv' end); end if;
  return jsonb_build_object('ok', true, 'att', d);
end $$;

-- taken back: by the worker while it waits, by the manager at any time (kept in the record as cancelled, never counted)
create or replace function public.att_cancel(p_id text, p_eid text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d jsonb;
begin
  if not public.is_active() then raise exception 'forbidden'; end if;
  select data into d from public.docs where path = 'att/' || p_id for update;
  if d is null or not (public.is_manager() or (public.my_worker_id() <> '' and d->>'worker' = public.my_worker_id())) then raise exception 'not_found'; end if;
  if d->>'status' = 'x' then return jsonb_build_object('ok', true, 'att', d); end if;
  if not public.is_manager() and d->>'status' <> 'w' then raise exception 'decided'; end if;
  d := public.att_h((d - 'ack' - 'ackAt') || jsonb_build_object('status','x'), jsonb_build_object('k','cancel'));
  perform public.fput('att/' || p_id, d);
  if d ? 'wn' then perform public.att_pens(d->>'worker'); end if;
  if public.is_manager() then perform public.att_note(d,'w','atdel'); end if;
  return jsonb_build_object('ok', true, 'att', d);
end $$;

-- the manager's decision: y approve · e correct (p_h minutes) · u the absence is without excuse · n refuse · re open again ;
-- after an objection: ok the worker is right · c another number · k my decision stays
create or replace function public.att_decide(p_id text, p_act text, p_h int, p_why text, p_eid text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d jsonb; s text; why text := left(btrim(coalesce(p_why,'')),500); obj boolean; ot boolean; h int; nk text;
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  if not public.att_once(p_eid) then return jsonb_build_object('ok', true, 'dup', true); end if;
  select data into d from public.docs where path = 'att/' || p_id for update;
  if d is null then raise exception 'not_found'; end if;
  s := d->>'status'; obj := coalesce(d->>'ack','') = 'obj'; ot := d->>'kind' = 'ot' or d->>'type' = 'late'; h := (d->>'h')::int;
  if s = 'x' or (p_act in ('y','n') and s <> 'w') or (p_act in ('ok','c','k') and not obj) or (p_act = 're' and s not in ('n','e','y'))
     or (p_act = 'e' and (obj or s = 'n')) or (p_act in ('e','c') and not ot) then raise exception 'decided'; end if;
  if p_act = 'u' and (s <> 'w' or d->>'kind' <> 'abs' or d->>'type' = 'late') then raise exception 'decided'; end if;
  if (p_act = 'ded' and (d->>'kind' <> 'abs' or s not in ('m','y','e') or obj or d ? 'ded')) or (p_act = 'unded' and not d ? 'ded') then raise exception 'decided'; end if;
  if p_act in ('e','u','n','c','k','ded') and why = '' then raise exception 'why'; end if;
  if p_act in ('e','c') and (p_h is null or p_h < 1 or p_h > 1440) then raise exception 'bad'; end if;
  if p_act = 'y' then d := (d - 'ack' - 'ackAt') || jsonb_build_object('status','y'); nk := 'atyes';
  elsif p_act = 'e' then
    if p_h = coalesce((d->>'h0')::int, -1) and s = 'w' then d := (d - 'ack' - 'ackAt') || jsonb_build_object('status','y'); nk := 'atyes';
    else d := d || jsonb_build_object('status', case when s = 'm' then 'm' else 'e' end, 'h', p_h, 'ack','ask','ackAt',public.fnow()); nk := 'atfix'; end if;
  elsif p_act = 'u' then d := d || jsonb_build_object('status','e','type','unexcused','ack','ask','ackAt',public.fnow()); nk := 'atfix';
  elsif p_act = 'n' then d := d || jsonb_build_object('status','n','ack','ask','ackAt',public.fnow()) || case when ot then jsonb_build_object('h',0) else '{}'::jsonb end; nk := 'atno';
  elsif p_act = 'ded' then d := d || jsonb_build_object('ded',true,'ack','ask','ackAt',public.fnow()); nk := 'atded';
  elsif p_act = 'unded' then d := d - 'ded'; if obj then d := (d - 'ackAt') || jsonb_build_object('ack','fin'); end if; nk := 'atfix';
  elsif p_act = 're' then d := (d - 'ack' - 'ackAt' - 'ded') || jsonb_build_object('status','w') || case when d ? 'h0' then jsonb_build_object('h',d->'h0') else '{}'::jsonb end || case when d ? 'type0' then jsonb_build_object('type',d->'type0') else '{}'::jsonb end; nk := null;
  elsif p_act = 'ok' and d ? 'ded' then d := (d - 'ackAt' - 'ded') || jsonb_build_object('ack','fin'); nk := 'atfin';   -- he objects to the deduction: it goes, the record stays
  elsif p_act = 'ok' then
    d := (d - 'ackAt') || jsonb_build_object('ack','fin','status', case when s = 'm' then 'x' else 'y' end) || case when d ? 'h0' then jsonb_build_object('h',d->'h0') else '{}'::jsonb end || case when d ? 'type0' then jsonb_build_object('type',d->'type0') else '{}'::jsonb end; nk := 'atfin';
    if d->>'kind' = 'ot' and s = 'm' then d := d || jsonb_build_object('status','m','h',d->'h0'); end if;
  elsif p_act = 'c' then d := (d - 'ackAt') || jsonb_build_object('ack','fin','h',p_h,'status',case when s = 'm' then 'm' else 'e' end); nk := 'atfin';
  elsif p_act = 'k' then d := (d - 'ackAt') || jsonb_build_object('ack','fin'); nk := 'atfin';
  else raise exception 'bad'; end if;
  d := public.att_h(d, jsonb_build_object('k',p_act,'why',why) || case when p_act in ('e','c') then jsonb_build_object('from',h,'to',p_h) else '{}'::jsonb end);
  perform public.fput('att/' || p_id, d);
  if d ? 'wn' then perform public.att_pens(d->>'worker'); end if;
  if nk is not null then perform public.att_note(d,'w',nk); end if;
  return jsonb_build_object('ok', true, 'att', d);
end $$;

-- the worker's answer: he agrees, or objects once (with a reason, and a photo or a recording if he wants)
create or replace function public.att_answer(p_id text, p_ok boolean, p_why text, p_media jsonb, p_eid text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d jsonb; why text := left(btrim(coalesce(p_why,'')),500);
begin
  if not public.is_active() or public.my_worker_id() = '' then raise exception 'forbidden'; end if;
  if not public.att_once(p_eid) then return jsonb_build_object('ok', true, 'dup', true); end if;
  select data into d from public.docs where path = 'att/' || p_id for update;
  if d is null or d->>'worker' <> public.my_worker_id() then raise exception 'not_found'; end if;
  if coalesce(d->>'ack','') <> 'ask' then raise exception 'decided'; end if;
  if coalesce((d->>'ackAt')::bigint,0) < public.fnow() - 3*86400000::bigint then raise exception 'late'; end if;
  if p_ok then d := public.att_h((d - 'ackAt') || jsonb_build_object('ack','ok'), jsonb_build_object('k','agree'));
  else
    if why = '' then raise exception 'why'; end if;
    d := public.att_h((d - 'ackAt') || jsonb_build_object('ack','obj'), jsonb_build_object('k','obj','why',why,
           'media', case when jsonb_typeof(p_media) = 'array' and jsonb_array_length(p_media) <= 5 then p_media else '[]'::jsonb end));
    perform public.att_note(d,'mgr','atobj');
  end if;
  perform public.fput('att/' || p_id, d);
  return jsonb_build_object('ok', true, 'att', d);
end $$;

-- every hour: a reminder after 2 days (between 8 and 20, Dubai), «no answer» after 3 days (never written as an agreement)
create or replace function public.att_scan() returns int
language plpgsql security definer set search_path = public as $$
declare d jsonb; n int := 0; hr int := extract(hour from now() at time zone 'Asia/Dubai')::int;
begin
  for d in select data from public.docs where col = 'att' and data->>'ack' = 'ask' for update loop
    if (d->>'ackAt')::bigint < public.fnow() - 3*86400000::bigint then
      d := (d - 'ackAt') || jsonb_build_object('ack','none','hist', coalesce(d->'hist','[]'::jsonb) || jsonb_build_array(jsonb_build_object('k','none','at',public.fnow(),'by','')));
      perform public.fput('att/' || (d->>'id'), d); n := n + 1;
    elsif (d->>'ackAt')::bigint < public.fnow() - 2*86400000::bigint and coalesce((d->>'rem')::bigint,0) < (d->>'ackAt')::bigint and hr between 8 and 19 then
      d := d || jsonb_build_object('rem', public.fnow());
      perform public.fput('att/' || (d->>'id'), d); perform public.att_note(d,'w','atask'); n := n + 1;
    end if;
  end loop;
  return n;
end $$;

revoke all on function public.att_day(date), public.att_mins(date,int,int), public.att_wdays(date,date), public.att_note(jsonb,text,text), public.att_h(jsonb,jsonb), public.att_once(text),
  public.att_clash(text,text,text,date,int,int,date), public.att_scan(), public.att_pens(text), public.att_save(jsonb,text), public.att_cancel(text,text), public.att_decide(text,text,int,text,text),
  public.att_answer(text,boolean,text,jsonb,text) from public, anon, authenticated;
grant execute on function public.att_save(jsonb,text), public.att_cancel(text,text), public.att_decide(text,text,int,text,text), public.att_answer(text,boolean,text,jsonb,text) to authenticated;

do $$ begin
  if exists(select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'asalat-att-scan';
    perform cron.schedule('asalat-att-scan', '20 * * * *', 'select public.att_scan()');
  end if;
end $$;
select 'Asalat attendance ready' as result;
