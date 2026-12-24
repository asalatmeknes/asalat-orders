-- =====================================================================
-- Asalat Orders — «إعلان للجميع»: a message of the manager to all the workers, about no order (asked 25/12)
-- Run AFTER push.sql, push_lang.sql, attendance.sql and reach.sql (re-runnable; changes no existing data).
--   ann/<id>    the announcement, read by the manager only:
--               { id, k 'c' congratulation | 'w' warning | 'i' news, x text, tr {am,en}, at made, due when to send, st 'w' waiting | 's' sent | 'x' cancelled,
--                 sentAt, exp (its window no longer opens after this), n how many workers, off (when it was stopped after being sent) }
--   annr/<rid>  one worker's copy: { id, ann, uid, w, n name, k, x, tr, at, exp, seen (he pressed «فهمت»), off }. He reads his own only.
--   fnotes/<rid> and reach/<rid> have the same id: the notification on his phone, and whether it arrived (reach.sql).
-- A warning ends 24 hours after it is sent, the others after 3 days. Only the server writes these rows.
-- =====================================================================
do $$ declare c text; begin
  foreach c in array array['ann','annr'] loop
    execute format('drop policy if exists docs_%s_ins on public.docs', c);
    execute format('create policy docs_%s_ins on public.docs as restrictive for insert to anon, authenticated with check (split_part(path,''/'',1) <> %L)', c, c);
    execute format('drop policy if exists docs_%s_upd on public.docs', c);
    execute format('create policy docs_%s_upd on public.docs as restrictive for update to anon, authenticated using (split_part(path,''/'',1) <> %L) with check (split_part(path,''/'',1) <> %L)', c, c, c);
    execute format('drop policy if exists docs_%s_del on public.docs', c);
    execute format('create policy docs_%s_del on public.docs as restrictive for delete to anon, authenticated using (split_part(path,''/'',1) <> %L)', c, c);
  end loop;
end $$;
drop policy if exists docs_ann_read on public.docs;
create policy docs_ann_read on public.docs as restrictive for select to anon, authenticated using (col <> 'ann' or public.is_manager());
drop policy if exists docs_annr_read on public.docs;
create policy docs_annr_read on public.docs as restrictive for select to anon, authenticated
  using (col <> 'annr' or public.is_manager() or (public.is_active() and data->>'uid' = auth.uid()::text));

-- its arrival on each phone is followed too (the list of reach.sql, plus 'ann')
create or replace function public.reach_kind(k text) returns boolean language sql immutable as $$
  select k in ('oassign','oedit','osheet','orec','opause','oresume','ocancel','vsnew','vsch','vsx','assign','edit','reply','ready','collect','payok','reopen','ann') $$;

-- to every active worker account, now
create or replace function public.ann_send(p_id text) returns int
language plpgsql security definer set search_path = public as $$
declare a jsonb; p record; r text; n int := 0; t bigint := public.fnow(); e bigint;
begin
  select data into a from public.docs where path = 'ann/' || p_id for update;
  if a is null or a->>'st' <> 'w' then return 0; end if;
  e := t + (case when a->>'k' = 'w' then 1 else 3 end) * 86400000::bigint;
  for p in select * from public.profiles where role = 'worker' and status = 'active' loop
    r := 'n' || replace(p.uid::text,'-','') || p_id;
    perform public.fput('annr/' || r, jsonb_build_object('id',r,'ann',p_id,'uid',p.uid,'w',p.worker_id,'n',p.name,'k',a->>'k','x',a->>'x','tr',a->'tr','at',t,'exp',e));
    perform public.fput('fnotes/' || r, jsonb_build_object('k','ann','ak',a->>'k','to',p.uid,'title',a->>'x','tr',a->'tr','from','','at',t));
    n := n + 1;
  end loop;
  perform public.fput('ann/' || p_id, a || jsonb_build_object('st','s','sentAt',t,'exp',e,'n',n));
  return n;
end $$;

create or replace function public.ann_save(p jsonb, p_eid text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_id text := coalesce(p->>'id',''); x text := btrim(coalesce(p->>'x','')); tr jsonb := '{}'; l text; due bigint := (p->>'due')::bigint; n int := 0;
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  if v_id !~ '^b[a-z0-9]{8,14}$' or x = '' or length(x) > 200 or coalesce(p->>'k','') not in ('c','w','i') then raise exception 'bad'; end if;
  if due is not null and (due < public.fnow() - 60000 or due > public.fnow() + 60 * 86400000::bigint) then raise exception 'past'; end if;
  if not exists(select 1 from public.profiles where role = 'worker' and status = 'active') then raise exception 'nobody'; end if;
  if not public.att_once(p_eid) or exists(select 1 from public.docs where path = 'ann/' || v_id) then return jsonb_build_object('ok', true, 'dup', true); end if;
  foreach l in array array['am','en'] loop
    if btrim(coalesce(p->'tr'->>l,'')) <> '' then tr := tr || jsonb_build_object(l, left(btrim(p->'tr'->>l),400)); end if;
  end loop;
  perform public.fput('ann/' || v_id, jsonb_build_object('id',v_id,'k',p->>'k','x',x,'tr',tr,'at',public.fnow(),'due',due,'st','w'));
  if due is null then n := public.ann_send(v_id); end if;
  return jsonb_build_object('ok', true, 'n', n);
end $$;

-- before it is sent: cancelled. After: its window closes in the workers' app and leaves their bell (a phone may still show what it received)
create or replace function public.ann_stop(p_id text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a jsonb; r record;
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  select data into a from public.docs where path = 'ann/' || p_id for update;
  if a is null then raise exception 'not_found'; end if;
  if a->>'st' = 'w' then perform public.fput('ann/' || p_id, a || jsonb_build_object('st','x'));
  elsif a->>'st' = 's' and not a ? 'off' then
    perform public.fput('ann/' || p_id, a || jsonb_build_object('off',public.fnow()));
    for r in select path, data from public.docs where col = 'annr' and data->>'ann' = p_id loop
      perform public.fput(r.path, r.data || '{"off":true}'::jsonb);
      delete from public.docs where path = 'fnotes/' || (r.data->>'id');
      delete from public.docs where path = 'reach/' || (r.data->>'id') and not data ? 'ok';
    end loop;
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- the worker pressed «فهمت»
create or replace function public.ann_seen(p_id text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d jsonb;
begin
  select data into d from public.docs where path = 'annr/' || p_id for update;
  if d is null or not public.is_active() or d->>'uid' <> auth.uid()::text then return jsonb_build_object('ok', false); end if;
  if not d ? 'seen' then perform public.fput('annr/' || p_id, d || jsonb_build_object('seen', public.fnow())); end if;
  perform public.fnotes_seen(jsonb_build_array(p_id));
  return jsonb_build_object('ok', true);
end $$;

-- every 5 minutes: what is due; and once an announcement is 90 days old, it goes
create or replace function public.ann_scan() returns int
language plpgsql security definer set search_path = public as $$
declare i text; n int := 0;
begin
  for i in select data->>'id' from public.docs where col = 'ann' and data->>'st' = 'w' and (data->>'due')::bigint <= public.fnow() loop perform public.ann_send(i); n := n + 1; end loop;
  delete from public.docs where col = 'annr' and (data->>'at')::bigint < public.fnow() - 90 * 86400000::bigint;
  delete from public.docs where col = 'ann' and coalesce((data->>'sentAt')::bigint, case when data->>'st' = 'x' then (data->>'at')::bigint end) < public.fnow() - 90 * 86400000::bigint;
  return n;
end $$;

revoke all on function public.reach_kind(text), public.ann_send(text), public.ann_scan(), public.ann_save(jsonb,text), public.ann_stop(text), public.ann_seen(text) from public, anon, authenticated;
grant execute on function public.ann_save(jsonb,text), public.ann_stop(text), public.ann_seen(text) to authenticated;
do $$ begin
  if exists(select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'asalat-ann-scan';
    perform cron.schedule('asalat-ann-scan', '*/5 * * * *', 'select public.ann_scan()');
  end if;
end $$;
select 'announcements ready' as result;
