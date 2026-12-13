-- =====================================================================
-- Asalat Orders — order chat (محادثة الطلبية)
-- Run AFTER ireports.sql (re-runnable); then run drafts.sql again (it replaces docs_read). Adds:
--   docs collection  chats/<msgId>   {id, order, by, w, name, to, kind, text, media, at}
--        to = 'all' | 'd:<deptId>' | 'w:<workerId>' (manager) — 'mgr' (a worker writes to the manager only)
--   table            chat_open        who has an order's chat open now (no notification for them)
--   functions        chat_send, chat_presence
-- A worker sees: messages to everyone, to his department, to himself, and his own.
-- The chat is closed once the order is delivered; the manager's app deletes it a month later.
-- Lock screen: «رسالة جديدة · طلبية #005» only — never the text.
-- =====================================================================

create table if not exists public.chat_open(
  uid uuid not null, order_id text not null, until timestamptz not null,
  primary key (uid, order_id));
alter table public.chat_open enable row level security;   -- no policy: only through chat_presence / chat_send
revoke all on public.chat_open from anon, authenticated;

create or replace function public.chat_visible(d jsonb) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.is_active() and (
       public.is_manager()
    or d->>'by' = auth.uid()::text
    or d->>'to' = 'all'
    or (public.my_dept() <> '' and d->>'to' = 'd:' || public.my_dept())
    or (public.my_worker_id() <> '' and d->>'to' = 'w:' || public.my_worker_id())), false)
$$;

-- the people a message reaches (the sender excluded)
create or replace function public.chat_targets(p_to text, p_by uuid) returns setof uuid
language sql stable security definer set search_path = public as $$
  select distinct p.uid from public.profiles p
  where p.status = 'active' and p.uid is distinct from p_by and (
        p.role = 'manager'
     or (p.role <> 'manager' and p_to = 'all')
     or (p.role <> 'manager' and p_to like 'w:%' and p.worker_id = substr(p_to, 3))
     or (p.role <> 'manager' and p_to like 'd:%' and exists(
           select 1 from public.docs s, jsonb_array_elements(coalesce(s.data->'workers','[]'::jsonb)) w
           where s.path = 'meta/staff' and w->>'id' = p.worker_id and w->>'dept' = substr(p_to, 3))))
$$;

create or replace function public.chat_send(p_id text, p_order text, p_to text, p_kind text, p_text text, p_media jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare o jsonb; t text; msg jsonb; u uuid; np text; cnt int;
begin
  if not public.is_active() then raise exception 'forbidden'; end if;
  if coalesce(p_id,'') !~ '^[A-Za-z0-9_-]{6,40}$' then raise exception 'bad_id'; end if;
  if exists(select 1 from public.docs where path = 'chats/' || p_id) then return jsonb_build_object('ok', true, 'dup', true); end if;
  select data into o from public.docs where path = 'orders/' || p_order;
  if o is null then raise exception 'no_order'; end if;
  if coalesce(o->>'stage','') = 'done' or coalesce(o->>'status','') = 'canceled' then raise exception 'locked'; end if;
  if p_kind not in ('text','audio','image','video') then raise exception 'bad_kind'; end if;
  if p_kind = 'text' and length(btrim(coalesce(p_text,''))) = 0 then raise exception 'empty'; end if;
  if length(coalesce(p_text,'')) > 2000 then raise exception 'too_long'; end if;
  if p_kind <> 'text' and (p_media is null or jsonb_typeof(p_media) <> 'object') then raise exception 'no_media'; end if;
  if public.is_manager() then
    t := coalesce(p_to, 'all');
    if not (t = 'all'
         or (t like 'd:%' and exists(select 1 from public.docs s, jsonb_array_elements(coalesce(s.data->'depts','[]'::jsonb)) d
                                     where s.path = 'meta/staff' and d->>'id' = substr(t, 3)))
         or (t like 'w:%' and exists(select 1 from public.docs s, jsonb_array_elements(coalesce(s.data->'workers','[]'::jsonb)) w
                                     where s.path = 'meta/staff' and w->>'id' = substr(t, 3)))) then raise exception 'bad_to'; end if;
  else
    t := 'mgr';   -- a worker writes to the manager only, whatever the phone sent
  end if;
  msg := jsonb_build_object('id', p_id, 'order', p_order, 'by', auth.uid()::text, 'w', public.my_worker_id(), 'name', public.my_name(),
                            'to', t, 'kind', p_kind, 'text', coalesce(p_text,''), 'at', public.fnow())
         || case when p_kind <> 'text' then jsonb_build_object('media', p_media) else '{}'::jsonb end;
  perform public.fput('chats/' || p_id, msg);
  -- one notification per person and order, replaced by each new message (it rings again, counter +1)
  for u in select * from public.chat_targets(t, auth.uid()) loop
    if exists(select 1 from public.chat_open c where c.uid = u and c.order_id = p_order and c.until > now()) then continue; end if;
    np := 'fnotes/c' || replace(u::text,'-','') || '_' || p_order;
    select coalesce((data->>'cnt')::int, 0) into cnt from public.docs where path = np;
    delete from public.docs where path = np;
    insert into public.docs(path, col, data) values (np, '', jsonb_build_object('k','chat','to', u::text, 'oid', p_order, 'ono', o->'no',
      'title', '', 'cnt', coalesce(cnt,0) + 1, 'at', public.fnow(), 'from', public.my_name()));
  end loop;
  return jsonb_build_object('ok', true, 'to', t);
end $$;

-- the chat is open on this phone (p_on) or closed: no notification while it is open, and opening it clears the counter
create or replace function public.chat_presence(p_order text, p_on boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_active() then raise exception 'forbidden'; end if;
  if p_on then
    insert into public.chat_open(uid, order_id, until) values (auth.uid(), p_order, now() + interval '45 seconds')
    on conflict (uid, order_id) do update set until = excluded.until;
    delete from public.docs where path = 'fnotes/c' || replace(auth.uid()::text,'-','') || '_' || p_order;
  else
    delete from public.chat_open where uid = auth.uid() and order_id = p_order;
  end if;
  delete from public.chat_open where until < now() - interval '1 hour';
end $$;

revoke all on function public.chat_send(text,text,text,text,text,jsonb), public.chat_presence(text,boolean),
  public.chat_targets(text,uuid) from public, anon;
grant execute on function public.chat_send(text,text,text,text,text,jsonb), public.chat_presence(text,boolean) to authenticated;

-- ------------------------------------------------------------ docs policies (replace those of ireports.sql)
drop policy if exists docs_read   on public.docs;
drop policy if exists docs_insert on public.docs;
drop policy if exists docs_update on public.docs;
drop policy if exists docs_delete on public.docs;
create policy docs_read on public.docs for select to anon, authenticated
  using (col = 'shares'
      or (public.is_active() and col not in ('follows','follow_fin','fnotes','chats'))
      or (col = 'follows'    and public.follow_visible(data))
      or (col = 'follow_fin' and (public.is_manager() or (coalesce((data->>'paid')::boolean,false) and public.follow_collector(split_part(path,'/',2)))))
      or (col = 'fnotes'     and public.is_active() and (data->>'to' = auth.uid()::text or (data->>'to' = 'mgr' and public.is_manager())))
      or (col = 'chats'      and public.chat_visible(data)));
create policy docs_insert on public.docs for insert to authenticated
  with check (split_part(path,'/',1) not in ('follows','follow_fin','fnotes','ireps','chats')
              and (public.is_manager() or (public.is_active() and path = 'users/' || auth.uid()::text)));
create policy docs_update on public.docs for update to authenticated
  using (split_part(path,'/',1) not in ('follows','follow_fin','fnotes','ireps','chats')
         and (public.is_manager() or (public.is_active() and path = 'users/' || auth.uid()::text)))
  with check (split_part(path,'/',1) not in ('follows','follow_fin','fnotes','ireps','chats')
              and (public.is_manager() or (public.is_active() and path = 'users/' || auth.uid()::text)));
-- the manager deletes a chat a month after delivery (with its files, from his app)
create policy docs_delete on public.docs for delete to authenticated
  using (public.is_manager() and split_part(path,'/',1) not in ('follows','follow_fin'));
