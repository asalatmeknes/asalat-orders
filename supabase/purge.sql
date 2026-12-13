-- =====================================================================
-- Asalat Orders — permanent deletion of a deleted worker account (decision of 13/12)
-- Run AFTER schema.sql (re-runnable). The manager deletes for good an account that is already
-- «deleted»: its login (auth.users) goes, with its profile and its devices (on delete cascade).
-- Orders, steps, follow-ups and messages stay: they keep the name written at the time.
-- The phone number / email can then be used for a new account.
-- =====================================================================
create or replace function public.admin_purge_account(p_uid uuid) returns jsonb
language plpgsql security definer set search_path = public, auth as $$
declare p record;
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  select * into p from public.profiles where uid = p_uid;
  if p is null then return jsonb_build_object('ok', true, 'none', true); end if;
  if p_uid = auth.uid() or p.role = 'manager' then raise exception 'forbidden'; end if;
  if p.status <> 'deleted' then raise exception 'not_deleted'; end if;
  delete from public.chat_open where uid = p_uid;
  delete from public.docs where col = 'fnotes' and data->>'to' = p_uid::text;
  delete from auth.users where id = p_uid;          -- the profile and its devices go with it (cascade)
  delete from public.profiles where uid = p_uid;    -- in case there was no login row
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.admin_purge_account(uuid) from public, anon;
grant execute on function public.admin_purge_account(uuid) to authenticated;
