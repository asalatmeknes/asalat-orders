-- =====================================================================
-- Asalat Orders — workers do not see draft orders (decision of 13/12)
-- Run AFTER chat.sql and isteps.sql (re-runnable). Replaces the read policy of chat.sql:
-- an order reaches a worker's device only once approved (status 'saved'); cancelled ones as before.
-- The manager sees every order. Nothing else changes.
-- =====================================================================
drop policy if exists docs_read on public.docs;
create policy docs_read on public.docs for select to anon, authenticated
  using (col = 'shares'
      or (public.is_active() and col not in ('follows','follow_fin','fnotes','chats','orders','creqs'))
      or (col = 'orders'     and public.is_active() and (public.is_manager() or coalesce(data->>'status','') in ('saved','canceled')))
      or (col = 'follows'    and public.follow_visible(data))
      or (col = 'follow_fin' and (public.is_manager() or (coalesce((data->>'paid')::boolean,false) and public.follow_collector(split_part(path,'/',2)))))
      or (col = 'fnotes'     and public.is_active() and (data->>'to' = auth.uid()::text or (data->>'to' = 'mgr' and public.is_manager())))
      or (col = 'chats'      and public.chat_visible(data))
      -- 21/12: the client's requests (client_requests.sql), the manager only
      or (col = 'creqs'      and public.is_manager()));
