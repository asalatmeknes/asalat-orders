-- =====================================================================
-- Asalat Orders — the client's requests from his tracking page (decision of 21/12)
-- Run AFTER client_link.sql (re-runnable); then run client_link.sql again only if it is changed later.
--   «خدمة ما بعد البيع»  kind repair | edit | add : text, photos, videos — only after delivery (order stage done)
--   «استفسار»            kind ask                 : text and photos, one message and one reply
-- The client has no account: everything goes through his secret order link (client_links.token).
--   docs collection   creqs/<id>     one request (read by the manager only)
--   client (anon)     client_req_send(token, id, kind, text, media)   client_req_fee(token, id, ok)
--   manager           creq_answer(id, reply, fee)   creq_set(id, act)
--   files             media bucket, under c/<sha256 of the token>/<name>, written by the client page
-- Statuses: new (مستلم) → fee (بانتظار موافقة الزبون, only when the manager set a fee) → work (قيد المعالجة)
--           → done (تم); no (ملغى: the client refused the fee, or the manager cancelled); ask: new → ans (تم الرد)
-- 22/12: refusing the fee asks a reason (why: price | noneed | self | other + note). «السعر مرتفع» on the first offer keeps the request
--        open (feeno «رفض الرسوم») for one second offer (creq_offer); any other reason, or refusing the second offer, cancels it.
--        Two offers in all. The client always sees why it was cancelled (cx: fee = he refused, mgr = the manager, with cxWhy).
-- The fee is shown to the client only once the manager has set it; nothing is paid through the app.
-- The manager is told (fnotes, push) of each new request, and of the client's answer to a fee.
-- =====================================================================
create sequence if not exists public.creq_no_seq;

-- the upload folder of a link: the token itself never appears in a file name
create or replace function public.creq_folder(p_token text) returns text
language sql immutable as $$ select encode(sha256(convert_to(coalesce(p_token,''), 'UTF8')), 'hex') $$;

-- the order of a link that may send requests: approved (not cancelled); 21/12: the link no longer ends after delivery
create or replace function public.creq_order_of(p_token text) returns text
language plpgsql stable security definer set search_path = public as $$
declare l public.client_links; o jsonb;
begin
  if p_token is null or length(p_token) < 10 then return null; end if;
  select * into l from public.client_links where token = p_token;
  if l.order_id is null then return null; end if;
  select data into o from public.docs where path = 'orders/' || l.order_id;
  if o is null or coalesce(o->>'status','') <> 'saved' then return null; end if;
  return l.order_id;
end $$;

-- may the client page put this file in storage? c/<folder of a valid link>/<name>, at most 60 files per link
create or replace function public.client_upload_ok(p_name text) returns boolean
language plpgsql stable security definer set search_path = public, storage as $$
declare h text := split_part(coalesce(p_name,''), '/', 2); f text := split_part(coalesce(p_name,''), '/', 3);
begin
  if split_part(p_name, '/', 1) <> 'c' or h !~ '^[0-9a-f]{64}$' or f !~ '^[A-Za-z0-9_-]{6,60}\.[a-z0-9]{2,5}$' or split_part(p_name, '/', 4) <> '' then return false; end if;
  if not exists (select 1 from public.client_links l where public.creq_folder(l.token) = h and public.creq_order_of(l.token) is not null) then return false; end if;
  return (select count(*) from storage.objects where bucket_id = 'media' and name like 'c/' || h || '/%') < 60;
end $$;
revoke all on function public.client_upload_ok(text) from public;
grant execute on function public.client_upload_ok(text) to anon, authenticated;

drop policy if exists media_client_insert on storage.objects;
create policy media_client_insert on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'media' and name like 'c/%' and public.client_upload_ok(name));

-- what the client sees of one of his requests: never the manager's notes or the follow-up behind it
create or replace function public.creq_pub(d jsonb) returns jsonb
language sql immutable as $$
  select jsonb_strip_nulls(jsonb_build_object('id', d->'id', 'kind', d->'kind', 'text', d->'text', 'status', d->'status', 'at', d->'created',
    'img', (select count(*) from jsonb_array_elements(coalesce(d->'media','[]'::jsonb)) m where m->>'kind' = 'image'),
    'vid', (select count(*) from jsonb_array_elements(coalesce(d->'media','[]'::jsonb)) m where m->>'kind' = 'video'),
    'reply', case when d->>'status' <> 'new' then d->'reply' end,
    'fee', case when d->>'status' <> 'new' and coalesce((d->>'fee')::numeric, 0) > 0 then d->'fee' end,
    'feeOk', d->'feeOk', 'offer', d->'offer', 'why', d->'why', 'note', d->'note', 'cx', d->'cx', 'cxWhy', d->'cxWhy',
    'offers', (select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('fee', x->'fee', 'why', x->'why', 'note', x->'note'))) from jsonb_array_elements(coalesce(d->'offers','[]'::jsonb)) x)))
$$;
-- the requests of one order, newest first (for client_view)
create or replace function public.creq_of_order(p_order text) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(public.creq_pub(data) order by (data->>'created')::bigint desc), '[]'::jsonb)
  from public.docs where col = 'creqs' and data->>'order' = p_order and data->>'deleted' is null
$$;
revoke all on function public.creq_of_order(text) from public, anon, authenticated;

drop function if exists public.creq_notify(jsonb, text);
create or replace function public.creq_notify(d jsonb, p_kind text, p_extra jsonb default '{}'::jsonb) returns void
language sql security definer set search_path = public as $$
  select public.fput('fnotes/n' || replace(gen_random_uuid()::text,'-',''), coalesce(p_extra,'{}'::jsonb) || jsonb_build_object(
    'k', p_kind, 'to', 'mgr', 'crid', d->>'id', 'oid', d->>'order', 'ono', d->'ono',
    'title', coalesce(nullif(d->'oclient'->>'nick',''), nullif(d->'oclient'->>'name',''), ''),
    'from', coalesce(nullif(d->'oclient'->>'nick',''), nullif(d->'oclient'->>'name',''), ''), 'at', public.fnow()))
$$;
revoke all on function public.creq_notify(jsonb, text, jsonb) from public, anon, authenticated;

-- ------------------------------------------------------------ the client
-- p_id: made by the page, so a request sent twice (bad connection) is kept once
-- p_media: [{path, kind: image|video, type, size}], files the page has just put under c/<folder>/
create or replace function public.client_req_send(p_token text, p_id text, p_kind text, p_text text, p_media jsonb)
returns jsonb language plpgsql security definer set search_path = public, storage as $$
declare oid text := public.creq_order_of(p_token); o jsonb; cur jsonb; d jsonb; m jsonb; ms jsonb := '[]'::jsonb; h text; t text := btrim(coalesce(p_text,''));
begin
  if oid is null then raise exception 'bad_link'; end if;
  if coalesce(p_id,'') !~ '^[A-Za-z0-9_-]{6,40}$' then raise exception 'bad_id'; end if;
  if p_kind not in ('repair','edit','add','ask') then raise exception 'bad_kind'; end if;
  -- 21/12: «خدمة ما بعد البيع» only once the order is delivered; «استفسار» at any time
  if p_kind <> 'ask' and coalesce((select data->>'stage' from public.docs where path = 'orders/' || oid), '') <> 'done' then raise exception 'not_delivered'; end if;
  select data into cur from public.docs where path = 'creqs/' || p_id;
  if cur is not null then
    if cur->>'order' = oid then return jsonb_build_object('ok', true, 'req', public.creq_pub(cur)); end if;
    raise exception 'bad_id';
  end if;
  if length(t) > 2000 then t := left(t, 2000); end if;
  h := public.creq_folder(p_token);
  if jsonb_typeof(coalesce(p_media,'[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(p_media,'[]'::jsonb)) > 12 then raise exception 'bad_media'; end if;
  for m in select * from jsonb_array_elements(coalesce(p_media,'[]'::jsonb)) loop
    if coalesce(m->>'kind','') not in ('image','video') or (p_kind = 'ask' and m->>'kind' <> 'image')
       or coalesce(m->>'path','') not like 'c/' || h || '/%'
       or not exists (select 1 from storage.objects s where s.bucket_id = 'media' and s.name = m->>'path') then raise exception 'bad_media'; end if;
    ms := ms || jsonb_build_array(jsonb_build_object('id', 'cm' || replace(gen_random_uuid()::text,'-',''), 'kind', m->>'kind', 'asset', m->>'path',
      'type', left(coalesce(m->>'type',''), 60), 'size', coalesce((m->>'size')::bigint, 0), 'ts', public.fnow()));
  end loop;
  if t = '' and (p_kind = 'ask' or jsonb_array_length(ms) = 0) then raise exception 'empty'; end if;
  -- no flood: at most 10 requests a day for one order
  if (select count(*) from public.docs where col = 'creqs' and data->>'order' = oid and (data->>'created')::bigint > public.fnow() - 86400000) >= 10 then
    raise exception 'too_many';
  end if;
  select data into o from public.docs where path = 'orders/' || oid;
  d := jsonb_build_object('id', p_id, 'order', oid, 'ono', o->'no', 'cid', o->'clientId',
    'oclient', jsonb_strip_nulls(jsonb_build_object('nick', o->'client'->'nick', 'name', o->'client'->'name')),
    'kind', p_kind, 'text', t, 'media', ms, 'status', 'new', 'no', nextval('public.creq_no_seq'),
    'created', public.fnow(), 'updated', public.fnow(), 'rev', 1,
    'hist', jsonb_build_array(jsonb_build_object('k', 'new', 'at', public.fnow())));
  perform public.fput('creqs/' || p_id, d);
  -- 25/12: a question is only a mark on its order in the app; no notification for it
  if p_kind <> 'ask' then perform public.creq_notify(d, 'creq'); end if;
  return jsonb_build_object('ok', true, 'req', public.creq_pub(d));
end $$;

-- the client accepts (p_ok) or refuses the fee the manager set; a refusal gives its reason (22/12)
drop function if exists public.client_req_fee(text, text, boolean);
create or replace function public.client_req_fee(p_token text, p_id text, p_ok boolean, p_why text default null, p_note text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare oid text := public.creq_order_of(p_token); d jsonb; n int; keep boolean; t text := left(btrim(coalesce(p_note,'')), 300);
begin
  if oid is null then raise exception 'bad_link'; end if;
  select data into d from public.docs where path = 'creqs/' || p_id for update;
  if d is null or d->>'order' <> oid or d->>'deleted' is not null then raise exception 'not_found'; end if;
  if d->>'status' <> 'fee' then
    if (p_ok and d->>'status' in ('work','done')) or (not p_ok and d->>'status' in ('no','feeno')) then return jsonb_build_object('ok', true, 'req', public.creq_pub(d)); end if;
    raise exception 'bad_step';
  end if;
  if p_ok then
    d := d || jsonb_build_object('status', 'work', 'feeOk', true, 'feeAt', public.fnow());
  else
    if p_why is not null and p_why not in ('price','noneed','self','other') then raise exception 'bad_why'; end if;
    if p_why = 'other' and t = '' then raise exception 'need_note'; end if;
    n := coalesce((d->>'offer')::int, 1);
    keep := p_why = 'price' and n < 2;
    d := (d - 'note') || jsonb_build_object('status', case when keep then 'feeno' else 'no' end, 'feeOk', false, 'feeAt', public.fnow(), 'why', p_why)
         || case when t <> '' then jsonb_build_object('note', t) else '{}'::jsonb end
         || case when keep then '{}'::jsonb else jsonb_build_object('cx', 'fee') end;
    d := jsonb_set(d, '{offers}', coalesce(d->'offers','[]'::jsonb) || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('fee', d->'fee', 'why', p_why, 'note', nullif(t,''), 'at', public.fnow()))));
  end if;
  d := d || jsonb_build_object('updated', public.fnow(), 'rev', coalesce((d->>'rev')::int,0) + 1);
  d := jsonb_set(d, '{hist}', coalesce(d->'hist','[]'::jsonb) || jsonb_build_array(jsonb_build_object('k', case when p_ok then 'feeok' else 'feeno' end, 'why', p_why, 'at', public.fnow())));
  perform public.fput('creqs/' || p_id, d);
  perform public.creq_notify(d, case when p_ok then 'cfee' else 'cfeex' end, case when p_ok then '{}'::jsonb else jsonb_strip_nulls(jsonb_build_object('why', p_why, 'wnote', nullif(t,''), 'open', d->>'status' = 'feeno')) end);
  return jsonb_build_object('ok', true, 'req', public.creq_pub(d));
end $$;

revoke all on function public.creq_folder(text), public.creq_order_of(text), public.creq_pub(jsonb) from public, anon, authenticated;
revoke all on function public.client_req_send(text,text,text,text,jsonb), public.client_req_fee(text,text,boolean,text,text) from public;
grant execute on function public.client_req_send(text,text,text,text,jsonb), public.client_req_fee(text,text,boolean,text,text) to anon, authenticated;

-- ------------------------------------------------------------ the manager
-- the reply: a fee (> 0) waits for the client's approval; none: the work starts; an «استفسار» is then answered (closed)
create or replace function public.creq_answer(p_id text, p_reply text, p_fee numeric) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d jsonb; st text; r text := btrim(coalesce(p_reply,''));
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  select data into d from public.docs where path = 'creqs/' || p_id for update;
  if d is null then raise exception 'not_found'; end if;
  if d->>'deleted' is not null then raise exception 'deleted'; end if;
  if r = '' then raise exception 'empty'; end if;
  if d->>'status' <> 'new' then raise exception 'bad_step'; end if;
  if coalesce(p_fee, 0) < 0 then raise exception 'bad_amount'; end if;
  st := case when d->>'kind' = 'ask' then 'ans' when coalesce(p_fee, 0) > 0 then 'fee' else 'work' end;
  d := (d - 'fee') || jsonb_build_object('status', st, 'reply', left(r, 2000), 'replyAt', public.fnow(), 'updated', public.fnow(), 'rev', coalesce((d->>'rev')::int,0) + 1)
       || case when st = 'fee' then jsonb_build_object('fee', round(p_fee, 2)::float8) else '{}'::jsonb end;
  d := jsonb_set(d, '{hist}', coalesce(d->'hist','[]'::jsonb) || jsonb_build_array(jsonb_build_object('k', 'reply', 'to', st, 'at', public.fnow())));
  perform public.fput('creqs/' || p_id, d);
  return jsonb_build_object('ok', true, 'data', d);
end $$;

-- p_act: done (the work is finished) | cancel | fid (p_fid: the follow-up made from this request)
--        told (21/12: the manager pressed «إبلاغ الزبون عبر واتساب»: the time, kept for the current status)
--        delete (21/12, swipe: to «سلة المحذوفات», hidden from the client, files kept) | restore | purge (for good: the files are given back to remove)
--        cancel (22/12): p_note = the reason, shown to the client
drop function if exists public.creq_set(text, text, text);
create or replace function public.creq_set(p_id text, p_act text, p_fid text default null, p_note text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d jsonb; st text;
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  select data into d from public.docs where path = 'creqs/' || p_id for update;
  if d is null then raise exception 'not_found'; end if;
  if p_act = 'purge' then
    delete from public.docs where path = 'creqs/' || p_id;
    return jsonb_build_object('ok', true, 'media', coalesce(d->'media','[]'::jsonb));
  end if;
  st := d->>'status';
  if p_act = 'delete' then
    if d->>'deleted' is not null then return jsonb_build_object('ok', true, 'data', d); end if;
    d := d || jsonb_build_object('deleted', public.fnow());
  elsif p_act = 'restore' then
    if d->>'deleted' is null then return jsonb_build_object('ok', true, 'data', d); end if;
    d := d - 'deleted';
  elsif d->>'deleted' is not null then raise exception 'deleted';
  elsif p_act = 'done' then
    if st <> 'work' then raise exception 'bad_step'; end if;
    d := d || jsonb_build_object('status', 'done', 'doneAt', public.fnow());
  elsif p_act = 'cancel' then
    if st not in ('new','fee','feeno','work') then raise exception 'bad_step'; end if;
    if btrim(coalesce(p_note,'')) = '' then raise exception 'empty'; end if;
    d := d || jsonb_build_object('status', 'no', 'cx', 'mgr', 'cxWhy', left(btrim(p_note), 300));
  elsif p_act = 'told' then
    d := d || jsonb_build_object('told', coalesce(d->'told','{}'::jsonb) || jsonb_build_object(st, public.fnow()));
  elsif p_act = 'fid' then
    if coalesce(p_fid,'') !~ '^[A-Za-z0-9_-]{3,64}$' then raise exception 'bad_id'; end if;
    d := d || jsonb_build_object('fid', p_fid);
  else raise exception 'bad_act';
  end if;
  d := d || jsonb_build_object('updated', public.fnow(), 'rev', coalesce((d->>'rev')::int,0) + 1);
  d := jsonb_set(d, '{hist}', coalesce(d->'hist','[]'::jsonb) || jsonb_build_array(jsonb_build_object('k', p_act, 'from', st, 'at', public.fnow())));
  perform public.fput('creqs/' || p_id, d);
  return jsonb_build_object('ok', true, 'data', d);
end $$;
-- 22/12: the second and last offer, after the client refused the first one as too expensive
create or replace function public.creq_offer(p_id text, p_fee numeric) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d jsonb;
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  select data into d from public.docs where path = 'creqs/' || p_id for update;
  if d is null then raise exception 'not_found'; end if;
  if d->>'deleted' is not null then raise exception 'deleted'; end if;
  if d->>'status' <> 'feeno' or coalesce((d->>'offer')::int, 1) >= 2 then raise exception 'bad_step'; end if;
  if coalesce(p_fee, 0) <= 0 then raise exception 'bad_amount'; end if;
  d := (d - 'feeOk' - 'why' - 'note') || jsonb_build_object('status', 'fee', 'fee', round(p_fee, 2)::float8, 'offer', 2, 'updated', public.fnow(), 'rev', coalesce((d->>'rev')::int,0) + 1);
  d := jsonb_set(d, '{hist}', coalesce(d->'hist','[]'::jsonb) || jsonb_build_array(jsonb_build_object('k', 'offer', 'fee', round(p_fee, 2)::float8, 'at', public.fnow())));
  perform public.fput('creqs/' || p_id, d);
  return jsonb_build_object('ok', true, 'data', d);
end $$;
revoke all on function public.creq_answer(text,text,numeric), public.creq_set(text,text,text,text), public.creq_offer(text,numeric) from public, anon;
grant execute on function public.creq_answer(text,text,numeric), public.creq_set(text,text,text,text), public.creq_offer(text,numeric) to authenticated;

-- ------------------------------------------------------------ docs: the requests are read by the manager only, written only by the functions
-- (replaces the read policy of drafts.sql — the same, plus creqs; drafts.sql carries the same text)
drop policy if exists docs_read on public.docs;
create policy docs_read on public.docs for select to anon, authenticated
  using (col = 'shares'
      or (public.is_active() and col not in ('follows','follow_fin','fnotes','chats','orders','creqs'))
      or (col = 'orders'     and public.is_active() and (public.is_manager() or coalesce(data->>'status','') in ('saved','canceled')))
      or (col = 'follows'    and public.follow_visible(data))
      or (col = 'follow_fin' and (public.is_manager() or (coalesce((data->>'paid')::boolean,false) and public.follow_collector(split_part(path,'/',2)))))
      or (col = 'fnotes'     and public.is_active() and (data->>'to' = auth.uid()::text or (data->>'to' = 'mgr' and public.is_manager())))
      or (col = 'chats'      and public.chat_visible(data))
      or (col = 'creqs'      and public.is_manager()));

select 'Asalat client requests ready' as result;
