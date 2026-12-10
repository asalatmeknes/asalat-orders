-- Asalat Orders — notifications required for workers (decision of 10/12)
-- Run after push.sql. Safe to run again.
--   push_has_sub(endpoint)  does the server still have this device? (an expired one is dropped by push_done)
--   push_lost()             a worker's app found its notifications off: the managers are told, once a day per worker

create or replace function public.push_has_sub(p_endpoint text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.push_subs where endpoint = p_endpoint and uid = auth.uid())
$$;

create or replace function public.push_lost() returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_active() or public.is_manager() then return jsonb_build_object('ok', false); end if;
  begin
    insert into public.notify_log(eid) values ('pushoff-' || auth.uid()::text || '-' || to_char(now() at time zone 'Asia/Dubai', 'YYYYMMDD'));
  exception when unique_violation then return jsonb_build_object('ok', true, 'dup', true); end;
  perform public.fput('fnotes/n' || replace(gen_random_uuid()::text,'-',''),
    jsonb_build_object('k', 'pushoff', 'title', '', 'at', public.fnow(), 'from', public.my_name(), 'to', 'mgr'));
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.push_has_sub(text), public.push_lost() from public, anon;
grant execute on function public.push_has_sub(text), public.push_lost() to authenticated;
