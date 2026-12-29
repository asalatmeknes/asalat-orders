-- =====================================================================
-- Asalat Orders — 27/12 (asked): the status the steps give, the day of the delivery, the public holidays and three reminders
-- Run AFTER isteps.sql, drafts.sql, attendance.sql, deals.sql, client_link.sql and client_push.sql. Re-runnable.
--   orders.dlv = { d the day, w [who goes], auto 1 counted from the contract, calc the counted day }: a day the manager wrote himself is never replaced (calc is kept beside it)
--   meta/att.hol = [{ n, from, to, x 1 = follows the moon, expected }]: written with the working hours; a holiday counts like a rest day
--   cidp/<order>.f / .b = { id, oid, u }: the two pictures of the identity card the client sent, until the manager has checked them (deals.sql, client_deal 'info'): the manager only. 29/12: the slips and the cheques too (deals.sql)
-- =====================================================================
do $$ begin
  drop policy if exists docs_cidp_read on public.docs;
  create policy docs_cidp_read on public.docs as restrictive for select to anon, authenticated using (col <> 'cidp' or public.is_manager());
  drop policy if exists docs_cidp_ins on public.docs;
  create policy docs_cidp_ins on public.docs as restrictive for insert to anon, authenticated with check (split_part(path,'/',1) <> 'cidp');
  drop policy if exists docs_cidp_upd on public.docs;
  create policy docs_cidp_upd on public.docs as restrictive for update to anon, authenticated using (split_part(path,'/',1) <> 'cidp') with check (split_part(path,'/',1) <> 'cidp');
  drop policy if exists docs_cidp_del on public.docs;
  create policy docs_cidp_del on public.docs as restrictive for delete to anon, authenticated using (split_part(path,'/',1) <> 'cidp');
end $$;

-- the status of a product and of an order as the app shows it: what the manager set, or what the steps say when they changed after it (13c-steps.js, 11-stage in the app)
create or replace function public.item_eff(o jsonb, it jsonb) returns text language plpgsql stable security definer set search_path = public as $$
declare m text := coalesce(nullif(it->>'stage',''), nullif(case when o->>'stage' = 'paused' then o->>'prevStage' else o->>'stage' end,''), 'new'); r jsonb; t bigint; k text := public.item_kind(it->>'type'); d jsonb; g jsonb; n int := 0; alld boolean := true; anyd boolean := false;
begin
  if m in ('canceled','done') or o->>'stage' = 'paused' then return m; end if;
  select data->'items'->(it->>'uid') into r from public.docs where path = 'ireps/' || (o->>'id');
  t := coalesce((r->>'_t')::bigint, 0);
  if t <= greatest(coalesce((o->>'stAt')::bigint,0), case when coalesce(it->>'stage','') <> '' then coalesce((it->>'stAt')::bigint,0) else 0 end) then return m; end if;
  for d in select * from jsonb_array_elements(coalesce((select data->'depts' from public.docs where path = 'meta/staff'),'[]'::jsonb)) loop
    g := public.dept_steps(d->>'id', k); if jsonb_array_length(g) = 0 then continue; end if; n := n + 1;
    if not coalesce(public.dept_done(r->(d->>'id'), g), false) then alld := false; end if;
    if coalesce((r->(d->>'id')->>'done')::boolean,false) or coalesce(r->(d->>'id') ? 'at',false) or coalesce(r->(d->>'id')->'s','{}'::jsonb) <> '{}'::jsonb then anyd := true; end if;
  end loop;
  if n = 0 then return m; end if;
  return case when alld then 'ready' when anyd then 'work' else 'new' end;
end $$;
create or replace function public.order_eff(o jsonb) returns text language plpgsql stable security definer set search_path = public as $$
declare b text := coalesce(nullif(o->>'stage',''),'new'); it jsonb; e text; mn int; mx int; ch boolean := false; v int;
begin
  if o->>'status' is distinct from 'saved' or b in ('paused','done') then return b; end if;
  for it in select * from jsonb_array_elements(coalesce(o->'items','[]'::jsonb)) loop
    e := public.item_eff(o, it); if e <> coalesce(nullif(it->>'stage',''), b) then ch := true; end if;
    if e = 'canceled' then continue; end if;
    v := case e when 'work' then 1 when 'ready' then 2 when 'done' then 3 else 0 end; mn := least(coalesce(mn,v),v); mx := greatest(coalesce(mx,v),v);
  end loop;
  if mn is null or not ch then return b; end if;
  return case when mn = 3 then 'done' when mn >= 2 then 'ready' when mx >= 1 then 'work' else 'new' end;
end $$;

-- the counted day: the working days of the contract after the first payment (its fifth article), without the weekly rest and the holidays
create or replace function public.due_off(p_d date) returns boolean language sql stable security definer set search_path = public as $$ select public.att_hol(p_d) or jsonb_array_length(public.att_day(p_d)) = 0 $$;
create or replace function public.due_of(p_order text) returns date language plpgsql stable security definer set search_path = public as $$
declare d jsonb; c jsonb; x jsonb; g numeric := 0; s date; n int := 0; i int := 0;
begin
  select data into d from public.docs where path = 'deals/' || p_order; c := d->'c';
  if c is null or c->>'st' <> 'signed' or d ? 'lost' or coalesce(c->>'days','') !~ '^\d{1,3}$' then return null; end if;
  for x in select v from jsonb_array_elements(coalesce(d->'rc','[]'::jsonb)) with ordinality z(v,k) where not coalesce((v->>'x')::boolean,false) order by v->>'d', k loop
    g := g + (x->>'a')::numeric; if g >= (c->'pays'->0->>'a')::numeric then s := (x->>'d')::date; exit; end if;
  end loop;
  -- 29/12: all the cheques in hand count like the first payment
  if public.deal_chq_all(d) then s := least(s, (select max(to_timestamp(m/1000.0) at time zone 'Asia/Dubai')::date from (select min((q->>'at')::bigint) m from jsonb_array_elements(d->'chq') q group by q->>'i') z)); end if;
  if s is null then return null; end if;
  while n < (c->>'days')::int and i < 3000 loop s := s + 1; i := i + 1; if not public.due_off(s) then n := n + 1; end if; end loop;
  return s;
end $$;
create or replace function public.due_set(p_order text) returns void language plpgsql security definer set search_path = public as $$
declare o jsonb; v date; w jsonb;
begin
  select data into o from public.docs where path = 'orders/' || p_order for update;
  if o is null or o->>'status' is distinct from 'saved' or o->>'stage' = 'done' then return; end if;
  v := public.due_of(p_order); w := case when jsonb_typeof(o->'dlv') = 'object' then o->'dlv' end;
  if v is null then w := case when w ? 'auto' then null else w - 'calc' end;
  elsif w is null or w ? 'auto' then w := jsonb_build_object('d', v::text, 'w', coalesce(w->'w','[]'::jsonb), 'auto', 1, 'calc', v::text);
  else w := w || jsonb_build_object('calc', v::text); end if;
  if w is not distinct from (case when jsonb_typeof(o->'dlv') = 'object' then o->'dlv' end) then return; end if;
  update public.docs set data = (o - 'dlv') || case when w is null then '{}'::jsonb else jsonb_build_object('dlv', w) end || jsonb_build_object('ts', public.fnow(), 'rev', coalesce((o->>'rev')::int,0) + 1) where path = 'orders/' || p_order;
end $$;
-- the working hours or the holidays changed: the days still to come are counted again
create or replace function public.due_att() returns trigger language plpgsql security definer set search_path = public as $$
declare r record;
begin
  if tg_op = 'UPDATE' and old.data->'hol' is not distinct from new.data->'hol' and old.data->'days' is not distinct from new.data->'days' and old.data->'periods' is not distinct from new.data->'periods' then return new; end if;
  for r in select d.data->>'id' id from public.docs d where d.col = 'deals' and d.data->'c'->>'st' = 'signed' and (d.data ? 'rc' or d.data ? 'chq') loop
    begin perform public.due_set(r.id); exception when others then raise warning 'due_att: %', sqlerrm; end;
  end loop; return new;
end $$;
drop trigger if exists due_att on public.docs;
create trigger due_att after insert or update on public.docs for each row when (new.path = 'meta/att') execute function public.due_att();

-- the public holidays of the UAE (Cabinet Resolution 27 of 2024). 1 January and 2-3 December are fixed; the others from the Umm al-Qura calendar: the expected day (x)
create or replace function public.hol_of(p_y int) returns jsonb language sql immutable as $$
  select jsonb_build_array(jsonb_build_object('n','رأس السنة الميلادية','from',p_y||'-01-01','to',p_y||'-01-01'), jsonb_build_object('n','عيد الاتحاد','from',p_y||'-12-02','to',p_y||'-12-03'))
    || coalesce((select jsonb_agg(jsonb_build_object('n',n,'from',f::text,'to',(f+k)::text,'x',1) order by f) from (values
      ('عيد الفطر',date '2026-03-20',2),('يوم عرفة وعيد الأضحى',date '2026-05-26',3),('رأس السنة الهجرية',date '2026-06-16',0),('المولد النبوي',date '2026-08-25',0),
      ('عيد الفطر',date '2027-03-09',2),('يوم عرفة وعيد الأضحى',date '2027-05-15',3),('رأس السنة الهجرية',date '2027-06-06',0),('المولد النبوي',date '2027-08-14',0),
      ('عيد الفطر',date '2028-02-26',2),('يوم عرفة وعيد الأضحى',date '2028-05-04',3),('رأس السنة الهجرية',date '2028-05-25',0),('المولد النبوي',date '2028-08-03',0),
      ('عيد الفطر',date '2029-02-14',2),('يوم عرفة وعيد الأضحى',date '2029-04-23',3),('رأس السنة الهجرية',date '2029-05-14',0),('المولد النبوي',date '2029-07-24',0),
      ('عيد الفطر',date '2030-02-04',2),('يوم عرفة وعيد الأضحى',date '2030-04-12',3),('رأس السنة الهجرية',date '2030-05-04',0),('المولد النبوي',date '2030-07-13',0),
      ('عيد الفطر',date '2031-01-24',2),('يوم عرفة وعيد الأضحى',date '2031-04-01',3),('رأس السنة الهجرية',date '2031-04-23',0),('المولد النبوي',date '2031-07-02',0),
      ('عيد الفطر',date '2032-01-14',2),('يوم عرفة وعيد الأضحى',date '2032-03-21',3),('رأس السنة الهجرية',date '2032-04-11',0),('المولد النبوي',date '2032-06-20',0),
      ('عيد الفطر',date '2033-01-03',2),('يوم عرفة وعيد الأضحى',date '2033-03-11',3),('رأس السنة الهجرية',date '2033-04-01',0),('المولد النبوي',date '2033-06-10',0),
      ('عيد الفطر',date '2033-12-23',2),('يوم عرفة وعيد الأضحى',date '2034-02-28',3),('رأس السنة الهجرية',date '2034-03-22',0),('المولد النبوي',date '2034-05-30',0),
      ('عيد الفطر',date '2034-12-12',2),('يوم عرفة وعيد الأضحى',date '2035-02-18',3),('رأس السنة الهجرية',date '2035-03-11',0),('المولد النبوي',date '2035-05-20',0),
      ('عيد الفطر',date '2035-12-01',2),('يوم عرفة وعيد الأضحى',date '2036-02-07',3),('رأس السنة الهجرية',date '2036-02-29',0),('المولد النبوي',date '2036-05-09',0),
      ('عيد الفطر',date '2036-11-19',2),('يوم عرفة وعيد الأضحى',date '2037-01-26',3),('رأس السنة الهجرية',date '2037-02-17',0),('المولد النبوي',date '2037-04-28',0),
      ('عيد الفطر',date '2037-11-09',2),('يوم عرفة وعيد الأضحى',date '2038-01-15',3),('رأس السنة الهجرية',date '2038-02-06',0),('المولد النبوي',date '2038-04-17',0),
      ('عيد الفطر',date '2038-10-29',2),('يوم عرفة وعيد الأضحى',date '2039-01-04',3),('رأس السنة الهجرية',date '2039-01-26',0),('المولد النبوي',date '2039-04-06',0),
      ('عيد الفطر',date '2039-10-19',2),('يوم عرفة وعيد الأضحى',date '2039-12-25',3),('رأس السنة الهجرية',date '2040-01-15',0),('المولد النبوي',date '2040-03-25',0),
      ('عيد الفطر',date '2040-10-07',2),('يوم عرفة وعيد الأضحى',date '2040-12-14',3)
      ) z(n,f,k) where extract(year from f) = p_y), '[]'::jsonb) $$;
create or replace function public.hol_year() returns void language plpgsql security definer set search_path = public as $$
declare td date := public.att_today(); y int; m jsonb; h jsonb; L jsonb; r jsonb;
begin
  update public.notify_log set at = now() where eid like 'hol|%';   -- the marks are cleaned after 60 days (push.sql): these stay, or a holiday he deleted would come back
  foreach y in array array[extract(year from td)::int, extract(year from td)::int + 1] loop
    if not public.att_once('hol|' || y) then continue; end if;
    select data into m from public.docs where path = 'meta/att'; m := coalesce(m, '{"id":"att"}'::jsonb);
    L := coalesce((select jsonb_agg(v) from jsonb_array_elements(case when jsonb_typeof(m->'hol') = 'array' then m->'hol' else '[]'::jsonb end) v where v->>'to' >= (extract(year from td)::int - 1) || '-01-01'), '[]'::jsonb);
    for h in select * from jsonb_array_elements(public.hol_of(y)) loop
      if not exists(select 1 from jsonb_array_elements(L) v where v->>'from' <= h->>'to' and v->>'to' >= h->>'from') then L := L || jsonb_build_array(h); end if;
    end loop;
    perform public.fput('meta/att', m || jsonb_build_object('hol', (select jsonb_agg(v order by v->>'from') from jsonb_array_elements(L) v)));
  end loop;
end $$;

-- every hour of the day (08:05 to 20:05): three and two days before a delivery (the manager, the departments of the order, whoever goes); the foam not asked three days after the
-- confirmation, and a holiday of the moon to check a week before (the manager)
create or replace function public.due_scan() returns int language plpgsql security definer set search_path = public as $$
declare td date := public.att_today(); r record; o jsonb; b jsonb; st text; n int; k int := 0; u uuid; h jsonb;
begin
  perform public.hol_year();
  for r in select data from public.docs where col = 'orders' and data->>'status' = 'saved' and not data ? 'deleted' and not data ? 'arc' and coalesce(data->>'stage','') not in ('done','paused','ready')
      and (data->'dlv'->>'d' in ((td+2)::text,(td+3)::text) or (jsonb_typeof(data->'conf') = 'object' and not data ? 'foam')) loop
    o := r.data; if not public.order_open(o) then continue; end if; st := public.order_eff(o); if st not in ('new','work') then continue; end if;
    b := jsonb_build_object('oid', o->>'id', 'ono', o->'no', 'title', coalesce(nullif(o->'client'->>'nick',''), nullif(o->'client'->>'name',''), ''), 'from', '', 'at', public.fnow());
    n := case o->'dlv'->>'d' when (td+3)::text then 3 when (td+2)::text then 2 end;
    if n is not null and public.att_once('dl' || n || '|' || (o->>'id') || '|' || (o->'dlv'->>'d')) then
      perform public.fput('fnotes/n' || replace(gen_random_uuid()::text,'-',''), b || jsonb_build_object('k','dl'||n,'to','mgr')); k := k + 1;
      for u in select distinct p.uid from public.docs s, jsonb_array_elements(coalesce(s.data->'workers','[]'::jsonb)) w join public.profiles p on p.worker_id = w->>'id' and p.role = 'worker' and p.status = 'active'
        where s.path = 'meta/staff' and (coalesce(o->'dlv'->'w','[]'::jsonb) ? (w->>'id') or (coalesce(w->>'dept','') <> '' and exists(select 1 from jsonb_array_elements(coalesce(o->'items','[]'::jsonb)) it
          where coalesce(it->>'stage','') <> 'canceled' and jsonb_array_length(public.dept_steps(w->>'dept', public.item_kind(it->>'type'))) > 0))) loop
        perform public.fnote_to(u::text, b || jsonb_build_object('k','dl'||n)); end loop;
    end if;
    -- only the orders confirmed since this reminder exists
    if not o ? 'foam' and coalesce((o->'conf'->>'at')::bigint,0) between 1798315200000 and public.fnow() - 3*86400000::bigint
      and exists(select 1 from jsonb_array_elements(coalesce(o->'items','[]'::jsonb)) it where it->>'type' = 'salon' and coalesce(it->>'stage','') <> 'canceled' and coalesce(it->>'sv','') <> 'w')
      and public.att_once('foam|' || (o->>'id')) then
      perform public.fput('fnotes/n' || replace(gen_random_uuid()::text,'-',''), b || jsonb_build_object('k','foam','to','mgr')); k := k + 1; end if;
  end loop;
  for h in select v from public.docs, jsonb_array_elements(case when jsonb_typeof(data->'hol') = 'array' then data->'hol' else '[]'::jsonb end) v where path = 'meta/att' and v ? 'x' and (v->>'from')::date between td + 1 and td + 7 loop
    if public.att_once('holx|' || (h->>'from')) then
      perform public.fput('fnotes/n' || replace(gen_random_uuid()::text,'-',''), jsonb_build_object('k','hol','to','mgr','title',(h->>'n') || ' ' || to_char((h->>'from')::date,'DD/MM'),'from','','at',public.fnow())); k := k + 1; end if;
  end loop;
  -- the pictures of an offer that came to nothing are not kept
  delete from public.docs a where a.col = 'cidp' and not exists(select 1 from public.docs d where d.path = 'deals/' || (a.data->>'oid') and not d.data ? 'lost' and (d.data ? 'inf' or d.data ? 'chq' or d.data ? 'pf' or d.data ? 'rc'));
  return k;
end $$;
revoke all on function public.item_eff(jsonb,jsonb), public.order_eff(jsonb), public.due_off(date), public.due_of(text), public.due_set(text), public.due_att(), public.hol_of(int), public.hol_year(), public.due_scan() from public, anon, authenticated;
do $$ begin
  if exists(select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'asalat-due-scan';
    perform cron.schedule('asalat-due-scan', '5 4-16 * * *', 'select public.due_scan()');
  end if;
end $$;
select 'due ready' as result;
