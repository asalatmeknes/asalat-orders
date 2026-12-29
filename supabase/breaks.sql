-- =====================================================================
-- Asalat Orders - the short breaks (asked 29/12): one minute before a break starts, and one minute before it ends, the workers are told.
-- Run AFTER attendance.sql, push.sql and reach.sql (re-runnable; changes no existing data).
--   meta/att.br  = [{ t minute of the day, m minutes }] (written by the manager with the working hours; missing = 10:00 and 16:00, 15 minutes each)
--   meta/att.brn = 0: no alerts
-- Not on a rest day, not on a holiday, not outside the hours of the day, not to a worker who is on leave or absent that day.
-- The alert (fnotes k 'brs' | 'bre', exp) leaves the bell by itself after 10 minutes; the worker can also swipe it away (asked 29/12).
-- =====================================================================
create or replace function public.break_scan(p_now timestamptz default now()) returns int
language plpgsql security definer set search_path = public as $$
declare w timestamp := p_now at time zone 'Asia/Dubai'; d date := w::date; mn int := extract(hour from w)::int*60 + extract(minute from w)::int; m jsonb; x jsonb; s int; e int; k text; r record; n int := 0; ms bigint := (extract(epoch from p_now)*1000)::bigint;
begin
  delete from public.docs where col = 'fnotes' and data->>'k' in ('brs','bre') and (data->>'exp')::bigint <= ms;
  select data into m from public.docs where path = 'meta/att';
  if m->>'brn' = '0' or public.att_hol(d) then return 0; end if;
  for x in select v from jsonb_array_elements(case when jsonb_typeof(m->'br') = 'array' then m->'br' else '[{"t":600,"m":15},{"t":960,"m":15}]'::jsonb end) v limit 4 loop
    s := (x->>'t')::int; e := s + (x->>'m')::int;
    k := case mn when s - 1 then 'brs' when e - 1 then 'bre' end;
    if k is null or not exists(select 1 from jsonb_array_elements(public.att_day(d)) h where (h->>0)::int <= s and (h->>1)::int >= e) then continue; end if;
    begin insert into public.notify_log(eid) values (k || '-' || d || '-' || s); exception when unique_violation then continue; end;
    for r in select p.uid, p.worker_id from public.profiles p where p.role = 'worker' and p.status = 'active'
      and not exists(select 1 from public.docs a where a.col = 'att' and a.data->>'worker' = p.worker_id and a.data->>'kind' in ('leave','abs') and coalesce(a.data->>'type','') <> 'late'
        and a.data->>'status' in ('y','e','m') and a.data->>'d' <= d::text and coalesce(a.data->>'d2', a.data->>'d') >= d::text) loop
      perform public.fput('fnotes/n' || md5(k || d || s || r.uid), jsonb_build_object('k',k,'to',r.uid::text,'from','','at',ms,
        'title', to_char(time '00:00' + make_interval(mins => s),'HH24:MI') || ' – ' || to_char(time '00:00' + make_interval(mins => e),'HH24:MI'),
        'exp', ms + 600000));
      n := n + 1;
    end loop;
  end loop;
  return n;
end $$;
revoke all on function public.break_scan(timestamptz) from public, anon, authenticated;
drop policy if exists docs_break_del on public.docs;
create policy docs_break_del on public.docs for delete to authenticated using (col = 'fnotes' and data->>'k' in ('brs','bre') and data->>'to' = auth.uid()::text and public.is_active());
-- the phone: these two go to their own small function (break-push), every other alert as before
create or replace function public.fnote_push() returns trigger
language plpgsql security definer set search_path = public as $$
declare c record;
begin
  select fn_url, secret into c from public.push_cfg where id = 1;
  if coalesce(c.fn_url,'') <> '' then
    begin
      perform net.http_post(url := case when new.data->>'k' in ('brs','bre') then regexp_replace(c.fn_url, '[^/]+$', 'break-push') else c.fn_url end, body := jsonb_build_object('path', new.path),
                            headers := jsonb_build_object('Content-Type','application/json','x-push-secret', c.secret));
    exception when others then null;   -- a notification that cannot be pushed never blocks the save
    end;
  end if;
  return new;
end $$;
do $$ begin
  if exists(select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'asalat-break-scan';
    perform cron.schedule('asalat-break-scan', '* 0-19 * * *', 'select public.break_scan()');   -- 04:00 to 23:59 in Dubai
  end if;
end $$;
select 'breaks ready' as result;
