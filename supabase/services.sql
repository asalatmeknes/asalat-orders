-- =====================================================================
-- Asalat Orders — «أرقام الخدمات» (chosen on the model 26/12, applied 27/12)
-- Run AFTER followups.sql and attendance.sql (re-runnable).
--   srv/book   {L: the numbers with the prices agreed to each place, P: the workers in charge}: every active account reads it, only the manager writes it
--   srv/q…     a request for a pick-up (A: the answers, w: the driver chosen, wv: his price, u: who made it): the manager, and the worker in charge who made it
-- Everything is written by srv_save only. The first who confirms closes a request; the price confirmed is written in the book.
-- =====================================================================
create or replace function public.srv_charge() returns boolean language sql stable security definer set search_path = public as $$
  select public.my_worker_id() <> '' and coalesce((select data->'P' ? public.my_worker_id() from public.docs where path = 'srv/book'), false) $$;
drop policy if exists docs_srv_read on public.docs;
create policy docs_srv_read on public.docs as restrictive for select to anon, authenticated
  using (col <> 'srv' or public.is_manager() or path = 'srv/book' or (data->>'u' = public.my_worker_id() and public.srv_charge()));
drop policy if exists docs_srv_ins on public.docs;
create policy docs_srv_ins on public.docs as restrictive for insert to anon, authenticated with check (split_part(path,'/',1) <> 'srv');
drop policy if exists docs_srv_upd on public.docs;
create policy docs_srv_upd on public.docs as restrictive for update to anon, authenticated using (split_part(path,'/',1) <> 'srv') with check (split_part(path,'/',1) <> 'srv');
drop policy if exists docs_srv_del on public.docs;
create policy docs_srv_del on public.docs as restrictive for delete to anon, authenticated using (split_part(path,'/',1) <> 'srv');

create or replace function public.srv_save(p_k text, p_d jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare m boolean := public.is_manager(); me text := public.my_worker_id(); bk jsonb; old jsonb; d jsonb := p_d; pth text; l jsonb; dt timestamptz := now() at time zone 'Asia/Dubai';
begin
  if not public.is_active() or jsonb_typeof(d) is distinct from 'object' or length(d::text) > 300000 then raise exception 'forbidden'; end if;
  perform pg_advisory_xact_lock(hashtext('srv'));
  select data into bk from public.docs where path = 'srv/book' for update;
  bk := coalesce(bk, '{"id":"book","L":[],"P":[]}'::jsonb);
  if p_k = 'book' then
    if not m then raise exception 'forbidden'; end if;
    if jsonb_typeof(d->'L') is distinct from 'array' or jsonb_typeof(d->'P') is distinct from 'array' then raise exception 'bad'; end if;
    perform public.fput('srv/book', jsonb_build_object('id', 'book', 'L', d->'L', 'P', d->'P')); return '{"ok":true}'::jsonb;
  end if;
  if not m and not public.srv_charge() then raise exception 'forbidden'; end if;
  if coalesce(d->>'id','') !~ '^q[A-Za-z0-9_]{1,40}$' then raise exception 'bad'; end if;
  pth := 'srv/' || (d->>'id');
  select data into old from public.docs where path = pth for update;
  if old is not null and not m and old->>'u' is distinct from me then raise exception 'forbidden'; end if;
  if d ? 'del' then delete from public.docs where path = pth; return '{"ok":true}'::jsonb; end if;
  if coalesce(old->>'w','') <> '' and old->>'w' is distinct from d->>'w' then raise exception 'closed'; end if;
  if not m then d := d || jsonb_build_object('u', me); end if;
  if coalesce(d->>'w','') <> '' and coalesce(old->>'w','') = '' then
    d := d || jsonb_build_object('wu', case when m then 'mgr' else me end);
    -- the price confirmed becomes the driver's price to that place
    if coalesce(d->>'wv','') ~ '^\d{1,6}(\.\d+)?$' then
      select coalesce(jsonb_agg(case when z->>'id' = d->>'w' and z->>'b' = d->>'b' then
          z || jsonb_build_object('d', extract(day from dt)::int || '/' || extract(month from dt)::int || '/' || extract(year from dt)::int, 'r',
            (select coalesce(jsonb_agg(case when q->>'e' = d->>'e' then q || jsonb_build_object('v', d->'wv') else q end order by k), '[]'::jsonb) from jsonb_array_elements(case when jsonb_typeof(z->'r') = 'array' then z->'r' else '[]'::jsonb end) with ordinality a(q,k))
            || case when exists(select 1 from jsonb_array_elements(case when jsonb_typeof(z->'r') = 'array' then z->'r' else '[]'::jsonb end) q where q->>'e' = d->>'e') then '[]'::jsonb else jsonb_build_array(jsonb_build_object('e', d->'e', 'v', d->'wv')) end)
          else z end order by i), '[]'::jsonb) into l from jsonb_array_elements(case when jsonb_typeof(bk->'L') = 'array' then bk->'L' else '[]'::jsonb end) with ordinality y(z,i);
      perform public.fput('srv/book', bk || jsonb_build_object('L', l));
    end if;
  end if;
  perform public.fput(pth, d); return '{"ok":true}'::jsonb;
end $$;
revoke all on function public.srv_save(text, jsonb), public.srv_charge() from public;
revoke all on function public.srv_save(text, jsonb) from anon;
grant execute on function public.srv_save(text, jsonb) to authenticated;
grant execute on function public.srv_charge() to anon, authenticated;   -- called by the read policy
