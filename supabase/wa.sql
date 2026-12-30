-- =====================================================================
-- Asalat Orders - WhatsApp cards through YCloud (30/12/2026): what was sent, and the client's own presses.
-- Re-runnable; changes no existing data. No key and no phone number is written in this file.
--   wa_cfg : one row. mode 'off' | 'test'. In 'test' every card goes to test_to only, whatever the caller asks.
--   wa_out : one row for each card sent by the app
--   wa_ev  : the presses already handled (the same event can arrive twice)
-- Nobody reads these tables from the phone: only the server functions.
-- Messages that clients write in WhatsApp are never stored.
-- =====================================================================
create table if not exists public.wa_cfg (id int primary key check (id = 1), mode text not null default 'off' check (mode in ('off','test')), test_to text, day_max int not null default 30, hook_secret text, hook_id text);
insert into public.wa_cfg(id) values (1) on conflict do nothing;
create table if not exists public.wa_out (
  id uuid primary key default gen_random_uuid(), at timestamptz not null default now(), name text not null, order_id text, test boolean not null default true, to_tel text not null,
  keys jsonb not null default '{}', st text not null default 'new' check (st in ('new','sent','failed','wait','done','old')), exp timestamptz,
  wamid text unique, yid text, dstate text, err text, ans text, ans_at timestamptz);
create index if not exists wa_out_at on public.wa_out(at);
create table if not exists public.wa_ev (id text primary key, at timestamptz not null default now());
alter table public.wa_cfg enable row level security; alter table public.wa_out enable row level security; alter table public.wa_ev enable row level security;
revoke all on public.wa_cfg, public.wa_out, public.wa_ev from public, anon, authenticated;
grant all on public.wa_cfg, public.wa_out, public.wa_ev to service_role;
-- one press, counted once: the event and the card change together, or not at all
create or replace function public.wa_press(p_ev text, p_wamid text, p_act text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  insert into public.wa_ev(id) values (p_ev) on conflict do nothing;
  if not found then return false; end if;
  update public.wa_out set st = 'done', ans = p_act, ans_at = now() where wamid = p_wamid and st = 'wait' and (exp is null or exp > now());
  return found;
end $$;
revoke all on function public.wa_press(text,text,text) from public, anon, authenticated;
grant execute on function public.wa_press(text,text,text) to service_role;
select 'wa ready' as result;
