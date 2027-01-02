-- =====================================================================
-- Asalat Orders — order tracking link for the client (decision of 13/12)
-- Run AFTER schema.sql, push.sql (re-runnable), then client_requests.sql (client_view uses it, 21/12).
-- The manager makes a secret link for ONE order and sends it by WhatsApp. The client opens a small
-- public page (docs/t/) with no app and no account; that page calls client_view(token), which returns
-- only what the client may see: no prices, no workers, no internal notes, no chat.
--   table     client_links   one secret token per order (no policy: only through the functions below)
--   functions admin_client_link(order) / admin_client_unlink(order)   manager only
--             client_view(token)                                       anyone with the link
-- Each opening is counted; the manager is told «فتح الزبون رابط المتابعة» (k='cview'), each time
-- (23/12; the page loaded again within a minute = the same visit). The link stops only when the manager stops it (21/12: no more end 30 days after delivery).
-- What the page shows will be decided later: change client_view only.
-- =====================================================================
create table if not exists public.client_links(
  order_id   text primary key,
  token      text not null unique,
  created_at timestamptz not null default now(),
  opens      int not null default 0,
  last_open  timestamptz,
  told_at    timestamptz
);
alter table public.client_links enable row level security;   -- no policy on purpose
revoke all on public.client_links from anon, authenticated;

-- 27/12 (asked): a new salon whose fabric and wood were not chosen in 3D yet (d3w, taken off by the first save in 3D): nothing to show the client
create or replace function public.order_d3w(o jsonb) returns boolean language sql stable security definer set search_path = public as $$
  select o->>'status' = 'saved' and jsonb_typeof(o->'dz') is distinct from 'object' and jsonb_typeof(o->'conf') is distinct from 'object' and coalesce(o->>'stage','') in ('','new') and public.deal_client(o->>'id') is null
    and exists(select 1 from jsonb_array_elements(coalesce(o->'items','[]'::jsonb)) i where i ? 'd3w' and i->>'type' = 'salon' and i->>'shape' in ('I','L','U','O','P','X') and coalesce(i->>'stage','') <> 'canceled') $$;
revoke all on function public.order_d3w(jsonb) from public, anon, authenticated;
-- the manager: make (or give back) the order's link; p_new = a fresh token, the old link stops
create or replace function public.admin_client_link(p_order text, p_new boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare o jsonb; t text; l public.client_links;
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  select data into o from public.docs where path = 'orders/' || p_order;
  if o is null then raise exception 'not_found'; end if;
  if coalesce(o->>'status','') <> 'saved' and not (o->>'status' = 'draft' and (public.deal_client(p_order) is not null or public.visit_client(p_order) is not null)) then raise exception 'not_approved'; end if;   -- 23/12: a draft once its offer is sent
  select * into l from public.client_links where order_id = p_order;
  if l.order_id is null and public.order_d3w(o) then raise exception 'design'; end if;   -- 27/12: no link before the fabric and the wood were chosen in 3D
  if l.order_id is null or p_new then
    -- 21/12: a short token for a short link: 11 characters (64 random bits, base64url); the old 64-character links still work
    t := translate(encode(substring(uuid_send(gen_random_uuid()) from 1 for 6) || substring(uuid_send(gen_random_uuid()) from 1 for 2), 'base64'), '+/=', '-_');
    insert into public.client_links(order_id, token) values (p_order, t)
    on conflict (order_id) do update set token = excluded.token, created_at = now(), opens = 0, last_open = null, told_at = null;
    select * into l from public.client_links where order_id = p_order;
  end if;
  return jsonb_build_object('token', l.token, 'opens', l.opens, 'last_open', extract(epoch from l.last_open) * 1000);
end $$;

-- the manager: the order's link and how many times it was opened ({} = no link)
create or replace function public.admin_client_link_info(p_order text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare l public.client_links;
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  select * into l from public.client_links where order_id = p_order;
  if l.order_id is null then return '{}'::jsonb; end if;
  return jsonb_build_object('token', l.token, 'opens', l.opens, 'last_open', extract(epoch from l.last_open) * 1000);
end $$;

-- the manager: stop the link
create or replace function public.admin_client_unlink(p_order text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  delete from public.client_links where order_id = p_order;
end $$;

-- 26/12: the design he agrees to: these fields of each salon (the same list as DZ_F in the app, 13d2-design-ok.js), empty ones left out
create or replace function public.order_design(o jsonb) returns jsonb language sql immutable set search_path = public as $$
  select coalesce(jsonb_agg((select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb) from jsonb_each(it) e
    where e.key = any(array['shape','pn','cjoin','bstyle','depth','height','front','fgap','wood','corners','ends','etype','eshape','dafter','dlen','mids','cush','color','wcol','s3c','s3f','cdes','back','tables','scu','sew','s3acc','mh'])
      and e.value not in ('null'::jsonb, '""'::jsonb, '{}'::jsonb, '[]'::jsonb)) order by i), '[]'::jsonb)
  from jsonb_array_elements(coalesce(o->'items','[]'::jsonb)) with ordinality z(it,i) where it->>'type' = 'salon' and coalesce(it->>'stage','') <> 'canceled' $$;
-- what his page asks: v = the design shown; st = his answer to this very design; old = his answer to an earlier one. Null: nothing to ask
create or replace function public.design_client(o jsonb) returns jsonb language sql immutable set search_path = public as $$
  select case when g = '[]'::jsonb or o->>'status' is distinct from 'saved' or o ? 'deleted' or coalesce(o->>'stage','new') not in ('','new') or coalesce(o->'conf'->>'by','old') <> 'old' then null
    else jsonb_build_object('left', greatest(0, 2 - (select count(*) from jsonb_array_elements(coalesce(o->'dzh','[]'::jsonb)) h where h->>'st' = 'chg')),   -- 27/12 (his rule): he may ask twice
      'v', md5(g::text || coalesce((select string_agg(l->>'id', ',' order by i, k) from jsonb_array_elements(coalesce(o->'items','[]'::jsonb)) with ordinality a(it,i), jsonb_array_elements(case when jsonb_typeof(it->'looks') = 'array' then it->'looks' else '[]'::jsonb end) with ordinality b(l,k)), '')))   -- 27/12: the looks kept for him are part of what he is shown
      || case when jsonb_typeof(o->'dz') is distinct from 'object' then '{}'::jsonb
      when o->'dz'->'g' = g then jsonb_build_object('st', o->'dz'->'st', 'at', o->'dz'->'at', 't', coalesce(o->'dz'->>'t','')) else jsonb_build_object('old', o->'dz'->'st') end end
  from (select public.order_design(o) g) x $$;
-- «موافق على التصميم», or «طلب تعديل» with a message. Only for the design he was shown (p_v), before any offer
-- 27/12: p_lk = the look he chose of each salon ({"<place of the salon in the order>": <number of the look, from 0>}): its fields are copied into the salon
create or replace function public.salon_look(it jsonb, n int) returns jsonb language sql immutable set search_path = public as $$
  select case when l is null or jsonb_typeof(l->'d') is distinct from 'object' then it else
    (select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb) from jsonb_each(it) e where e.key <> all(f) or (e.key in ('ends','cush') and not (l->'d') ? e.key))
    || (select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb) from jsonb_each(l->'d') e where e.key = any(f)) end
  from (select case when jsonb_typeof(it->'looks') = 'array' and n >= 0 then it->'looks'->n end l,
    array['color','wcol','cdes','s3c','s3f','fsel','cfab','cfws','scu','sew','s3acc','eshape','front','fgap','ends','dlen','cush','mh'] f) x $$;
-- 27/12 (asked): once he has chosen a look the others are closed to him, until the manager gives one back (on)
create or replace function public.look_off(it jsonb, l jsonb) returns boolean language sql immutable set search_path = public as $$
  select coalesce(it->>'lookId','') <> '' and l->>'id' is distinct from it->>'lookId' and not l ? 'on' and exists(select 1 from jsonb_array_elements(it->'looks') z where z->>'id' = it->>'lookId') $$;
revoke all on function public.look_off(jsonb,jsonb) from public, anon, authenticated;
drop function if exists public.client_design(text, text, boolean, text);
create or replace function public.client_design(p_token text, p_v text, p_ok boolean, p_t text, p_lk jsonb default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare oid text; o jsonb; z jsonb; t text := left(btrim(coalesce(p_t,'')),1000); r jsonb; nm text; it jsonb; ix int; lx int; q record; chg boolean := false; hs jsonb;
begin
  if p_token is null or length(p_token) < 10 or p_ok is null then raise exception 'bad_link'; end if;
  select order_id into oid from public.client_links where token = p_token;
  if oid is null then raise exception 'bad_link'; end if;
  select data into o from public.docs where path = 'orders/' || oid for update;
  z := public.design_client(o);
  if z is null or z->>'v' is distinct from p_v or public.deal_client(oid) is not null then raise exception 'changed'; end if;
  if not p_ok and t = '' then raise exception 'why'; end if;
  if not p_ok and coalesce(z->>'st','') <> 'chg' and (z->>'left')::int < 1 then raise exception 'limit'; end if;
  if p_ok and jsonb_typeof(p_lk) = 'object' then
    for q in select key, value from jsonb_each_text(p_lk) loop
      if q.key !~ '^\d{1,3}$' or q.value !~ '^\d$' then continue; end if;
      it := o->'items'->(q.key::int); if jsonb_typeof(it->'looks') is distinct from 'array' or it->'looks'->(q.value::int) is null then continue; end if;
      if it->'looks'->(q.value::int)->>'id' is distinct from it->>'lookId' then chg := true; if public.look_off(it, it->'looks'->(q.value::int)) then raise exception 'changed'; end if; end if;
    end loop;
  end if;
  if (p_ok and z->>'st' = 'ok' and not chg) or (not p_ok and z->>'st' = 'chg' and z->>'t' = t) then return jsonb_build_object('ok', true, 'dz', z); end if;
  if (select count(*) from jsonb_array_elements(coalesce(o->'dzh','[]'::jsonb)) h where (h->>'at')::bigint > public.fnow() - 3600000) >= 20 then raise exception 'many'; end if;
  if p_ok and jsonb_typeof(p_lk) = 'object' then
    for q in select key, value from jsonb_each_text(p_lk) loop
      if q.key !~ '^\d{1,3}$' or q.value !~ '^\d$' then continue; end if;
      ix := q.key::int; lx := q.value::int; it := o->'items'->ix;
      if it->>'type' is distinct from 'salon' or jsonb_typeof(it->'looks') is distinct from 'array' or it->'looks'->lx is null then continue; end if;
      it := public.salon_look(it, lx) || jsonb_build_object('look', lx, 'lookId', it->'looks'->lx->'id', 'looks', (select jsonb_agg(v - 'on' order by k) from jsonb_array_elements(it->'looks') with ordinality w(v,k)));
      if jsonb_typeof(it->'fsel') = 'object' then it := jsonb_set(it, '{fsel,ok}', to_jsonb(public.fnow())); end if;
      o := jsonb_set(o, array['items', ix::text], it);
    end loop;
  end if;
  r := jsonb_build_object('st', case when p_ok then 'ok' else 'chg' end, 'at', public.fnow(), 't', case when p_ok then '' else t end);
  hs := coalesce(o->'dzh','[]'::jsonb); if not p_ok and z->>'st' = 'chg' then hs := hs - (-1); end if;   -- a request written again before the design changed counts once
  o := o || jsonb_build_object('dz', r || jsonb_build_object('g', public.order_design(o)) || case when p_ok and z->>'st' = 'chg' then jsonb_build_object('n', z->>'t') else '{}'::jsonb end, 'ts', public.fnow(), 'rev', coalesce((o->>'rev')::int,0) + 1,
    'dzh', (select jsonb_agg(h order by i) from (select h, i from jsonb_array_elements(hs || jsonb_build_array(r)) with ordinality y(h,i) order by i desc limit 30) k));
  update public.docs set data = o where path = 'orders/' || oid;
  nm := coalesce(nullif(o->'client'->>'nick',''), nullif(o->'client'->>'name',''), '');
  perform public.fput('fnotes/n' || replace(gen_random_uuid()::text,'-',''), jsonb_build_object('k', case when p_ok then 'dzok' else 'dzno' end, 'to', 'mgr', 'oid', oid, 'ono', o->'no', 'title', nm, 'from', nm, 'at', public.fnow()));
  return jsonb_build_object('ok', true, 'dz', public.design_client(o));
end $$;
revoke all on function public.client_design(text, text, boolean, text, jsonb) from public;
grant execute on function public.client_design(text, text, boolean, text, jsonb) to anon, authenticated;
revoke all on function public.salon_look(jsonb, int) from public, anon, authenticated;

-- 27/12: one salon as its 3D view needs it (taken out of client_view: also used for each look)
create or replace function public.salon_3d(it jsonb) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_strip_nulls(jsonb_build_object('type', 'salon', 'shape', it->'shape', 'odd', it->'odd', 'xs', it->'xs', 'xe', it->'xe', 'pn', it->'pn', 'cjoin', it->'cjoin', 'bstyle', it->'bstyle', 'depth', it->'depth', 'height', it->'height', 'front', it->'front', 'fgap', it->'fgap',
        'wood', it->'wood', 'corners', it->'corners', 'ends', it->'ends', 'etype', it->'etype', 'eshape', it->'eshape', 'dafter', it->'dafter', 'dlen', it->'dlen',
        'mids', it->'mids', 'cush', it->'cush', 'color', it->'color', 'wcol', it->'wcol', 's3c', it->'s3c', 'scu', it->'scu', 'sew', it->'sew', 's3acc', it->'s3acc',
        -- 19/12: the photos of the fabrics (A, B, C; 20/12: D, the second accessory) and of the wooden front (W) and the rug (R), from s3ph/<id>
        -- 21/12: without the photos themselves (they made the page about 1 MB): the page asks for each one with client_photo once it is shown
        's3f', (select jsonb_object_agg(f.key, jsonb_build_object('id', f.value->'id', 'c', f.value->'c', 'w', f.value->'w', 'mode', f.value->'mode', 'rot', f.value->'rot', 'cen', f.value->'cen', 'p', f.value->'p'))
                from jsonb_each(case when jsonb_typeof(it->'s3f') = 'object' then it->'s3f' else '{}'::jsonb end) f
                join public.docs p on p.path = 's3ph/' || (f.value->>'id')
                where f.key in ('A','B','C','D','W','R') and (p.data->>'u') like 'data:image/jpeg;base64,%'),
        -- the heights of the armrest and box models, as written in the settings
        'mh', nullif(coalesce((select jsonb_object_agg(m->>'id', m->'h') from public.docs d, jsonb_array_elements(case when jsonb_typeof(d.data->'tmodels') = 'array' then d.data->'tmodels' else '[]'::jsonb end) m
               where d.path = 'meta/settings' and m->>'type' in ('arm','box') and coalesce(m->>'id','') <> '' and coalesce(m->>'h','') <> ''), '{}'::jsonb) || case when jsonb_typeof(it->'mh') = 'object' then it->'mh' else '{}'::jsonb end, '{}'::jsonb),   -- 27/12: this salon's own heights first
        'cdes', case when jsonb_typeof(it->'cdes') = 'object' then (it->'cdes') end,
        'back', case when jsonb_typeof(it->'back') = 'object' then (it->'back') - 'extra' end,
        'tables', (select jsonb_agg(jsonb_build_object('type', 'tbig', 'shape', t->'shape', 'rd', t->'rd', 'dims', t->'dims'))
                   from jsonb_array_elements(case when jsonb_typeof(it->'tables') = 'array' then it->'tables' else '[]'::jsonb end) t where t->>'type' = 'tbig'))) $$;
revoke all on function public.salon_3d(jsonb) from public, anon, authenticated;

-- the client's page: only what the client may see
-- 21/12: p_pv = the manager's «معاينة» (not counted, no notice)
drop function if exists public.client_view(text);
drop function if exists public.client_view(text, boolean);
create or replace function public.client_view(p_token text, p_pv boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare l public.client_links; o jsonb; s jsonb; it jsonb; g jsonb; items jsonb := '[]'::jsonb; st text; ost text; del bigint; nm text; dl jsonb; vs jsonb; lk jsonb; ix bigint; ef text; dw boolean;
begin
  if p_token is null or length(p_token) < 10 then return jsonb_build_object('ok', false); end if;
  select * into l from public.client_links where token = p_token;
  if l.order_id is null then return jsonb_build_object('ok', false); end if;
  select data into o from public.docs where path = 'orders/' || l.order_id;
  if o ? 'deleted' then return jsonb_build_object('ok', false, 'gone', true); end if;   -- 26/12: an order in the bin is not shown; taken out of the bin, it is back
  vs := public.visit_client(l.order_id);   -- 23/12: the measuring appointment (client_visit.sql), the first step of the same link
  if o is null or (coalesce(o->>'status','') not in ('saved','canceled') and not (o->>'status' = 'draft' and (public.deal_client(l.order_id) is not null or vs is not null))) then return jsonb_build_object('ok', false); end if;
  -- 21/12: the link no longer stops 30 days after delivery (after delivery the page shows «تم التسليم» and the after-sales service)
  ef := public.order_eff(o);   -- 27/12: also what the workers' steps say (due.sql): the page stayed at «مؤكدة» while they worked
  ost := case when o->>'status' = 'canceled' then 'canceled' when ef in ('paused','work','ready','done') then ef else 'new' end;
  dw := public.order_d3w(o);
  dl := public.deal_client(l.order_id);   -- 23/12: the offer, the contract, the payments (deals.sql); before the first payment nothing else is shown
  for it, ix in select z.v, z.n - 1 from jsonb_array_elements(case when dl is null and o->>'status' = 'draft' then '[]'::jsonb when dl is not null and dl->>'phase' <> 'open' and not coalesce((dl->>'d3')::boolean,false) then '[]'::jsonb else coalesce(o->'items','[]'::jsonb) end) with ordinality z(v,n) loop
    st := case when ost in ('canceled','paused') then coalesce(nullif(it->>'stage',''), ost) else public.item_eff(o, it) end;
    if st = 'canceled' then continue; end if;
    if dl is not null and dl->>'phase' <> 'open' and it->>'type' is distinct from 'salon' then continue; end if;   -- 23/12: the 3D alone, with the offer
    -- 19/12: the salon in 3D, only when the manager switched it on for this order (o.c3d): the fields needed to draw it,
    -- one by one — never notes, media, supplier fabric numbers or anything else of the product
    g := null;
    -- 21/12: always shown (the switch is gone)
    -- 21/12: not after delivery (the page then shows «تم التسليم» and the after-sales service only)
    if not dw and ost not in ('canceled','done') and it->>'type' = 'salon' and it->>'shape' in ('I','L','U','O','P','X') then
      g := public.salon_3d(it);
      -- 27/12: up to three looks kept for him: each one drawn from the same salon, with its small picture; only while he is still to answer
      lk := null;
      if dl is null and coalesce(o->'conf'->>'by','') = '' and jsonb_typeof(it->'looks') = 'array' and jsonb_array_length(it->'looks') between 2 and 3 then
        select jsonb_build_object('lk', jsonb_agg(jsonb_build_object('u', case when lo->>'u' like 'data:image/%' then lo->'u' end, 'g', public.salon_3d(public.salon_look(it, (k-1)::int))) || case when public.look_off(it, lo) then '{"off":true}'::jsonb else '{}'::jsonb end order by k),
          'li', coalesce(min(k-1) filter (where lo->>'id' = it->>'lookId'), 0)) into lk from jsonb_array_elements(it->'looks') with ordinality b(lo,k);
      end if;
      g := jsonb_build_object('g', g, 'i', ix) || coalesce(lk, '{}'::jsonb);
    end if;
    items := items || jsonb_build_array(coalesce(g, '{}'::jsonb) || jsonb_build_object(
      'type', coalesce(it->>'type',''), 'name', coalesce(it->>'name',''), 'room', coalesce(it->>'room',''),
      'stage', case when st in ('work','ready','done','paused') then st else 'new' end));
  end loop;
  s := coalesce((select data from public.docs where path = 'meta/settings'), '{}'::jsonb);
  -- 19/12: the client is greeted by the full name entered (the client file's first, then the order's), never by the
  -- nickname (it is the workshop's own label); with no full name: «زبوننا العزيز»
  nm := coalesce(nullif(btrim((select data->>'name' from public.docs where path = 'clients/' || coalesce(o->>'clientId',''))), ''),
                 nullif(btrim(o->'client'->>'name'), ''), 'زبوننا العزيز');
  -- counted, and the manager told each time (23/12; not when he opens it himself; the page loaded again within a minute = the same visit)
  if not public.is_manager() and not coalesce(p_pv, false) then
    update public.client_links set opens = opens + 1, last_open = now() where order_id = l.order_id;
    if l.told_at is null or l.told_at < now() - interval '1 minute' then
      update public.client_links set told_at = now() where order_id = l.order_id;
      perform public.fput('fnotes/n' || replace(gen_random_uuid()::text,'-',''), jsonb_build_object(
        'k', 'cview', 'to', 'mgr', 'oid', l.order_id, 'ono', o->'no', 'title', coalesce(nullif(o->'client'->>'nick',''), nullif(o->'client'->>'name',''), ''), 'from', coalesce(nullif(o->'client'->>'nick',''), nullif(o->'client'->>'name',''), ''), 'at', public.fnow()));
    end if;
  end if;
  -- 21/12: his requests («خدمة ما بعد البيع», «استفسار») and the folder for their files (client_requests.sql)
  return jsonb_build_object('ok', true, 'name', nm, 'no', o->'no', 'stage', ost, 'items', items,
    'deal', case when ost <> 'canceled' then dl end, 'conf', coalesce(o->'conf'->>'by','old') <> 'old', 'dz', case when dl is null and not dw then public.design_client(o) end, 'dw', dw,
    -- 27/12 (asked): the day of the delivery, once the order is confirmed and the first payment received
    'dlv', case when public.order_open(o) and ost in ('new','work','ready') and (dl is null or dl->>'phase' = 'open') then o->'dlv'->'d' end, 'pre', o->>'status' = 'draft' and dl is null, 'vis', vs is not null,
    'visit', case when ost <> 'canceled' and (vs->>'st' = 'new' or (dl is null and o->>'status' = 'draft')) then vs end,
    'reqs', public.creq_of_order(l.order_id), 'canreq', o->>'status' = 'saved' and (dl is null or dl->>'phase' = 'open'),
    'up', case when ost <> 'canceled' then encode(sha256(convert_to(l.token, 'UTF8')), 'hex') end,
    'company', coalesce(s->>'company',''), 'phone', coalesce(s->>'cPhone',''),
    'nopre', coalesce(s->>'numPrefix',''), 'nopad', coalesce(s->>'numPad','3'), 'at', public.fnow());
end $$;

-- 21/12: one photo of the client's salon (a fabric, the wooden front or the rug), only one the order's 3D view uses, and only
-- while the link is valid and the 3D view is switched on. The light copy (s3ph/<id>.s, about a fifth of the size) when there is one:
-- {u, w, h}, w × h the size of the photo it was made from, so that the crops written in the order still fit
create or replace function public.client_photo(p_token text, p_id text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare l public.client_links; o jsonb; d jsonb;
begin
  if p_token is null or length(p_token) < 10 or coalesce(p_id,'') = '' or p_id !~ '^[A-Za-z0-9_-]+$' then return null; end if;
  select * into l from public.client_links where token = p_token;
  if l.order_id is null then return null; end if;
  select data into o from public.docs where path = 'orders/' || l.order_id;
  if o is null or o ? 'deleted' or coalesce(o->>'status','') not in ('saved','draft') or (o->>'status' = 'draft' and public.deal_client(l.order_id) is null) then return null; end if;
  if coalesce(public.deal_client(l.order_id)->>'phase','open') <> 'open' and not coalesce((public.deal_client(l.order_id)->>'d3')::boolean,false) then return null; end if;   -- 23/12
  -- 02/01/2027: the 3D file of a chandelier or a vase that this order uses (its copy in s3acc.x, of the salon or of one of its looks): {m}
  if exists (select 1 from jsonb_array_elements(coalesce(o->'items','[]'::jsonb)) it, lateral (select it->'s3acc'->'x' x union all select lo->'d'->'s3acc'->'x' from jsonb_array_elements(case when jsonb_typeof(it->'looks') = 'array' then it->'looks' else '[]'::jsonb end) lo) z,
                 jsonb_each(case when jsonb_typeof(z.x) = 'object' then z.x else '{}'::jsonb end) f
                 where it->>'type' = 'salon' and f.value->'g'->>'id' = p_id) then
    select data into d from public.docs where path = 's3ph/' || p_id;
    if d is not null and (d->>'u') like '{"v":1,%' then return jsonb_build_object('m', d->'u'); end if;
    return null;
  end if;
  if not exists (select 1 from jsonb_array_elements(coalesce(o->'items','[]'::jsonb)) it, lateral (select it->'s3f' x union all select lo->'d'->'s3f' from jsonb_array_elements(case when jsonb_typeof(it->'looks') = 'array' then it->'looks' else '[]'::jsonb end) lo) z,
                 jsonb_each(case when jsonb_typeof(z.x) = 'object' then z.x else '{}'::jsonb end) f
                 where it->>'type' = 'salon' and f.key in ('A','B','C','D','W','R') and f.value->>'id' = p_id) then return null; end if;
  select data into d from public.docs where path = 's3ph/' || p_id || '.s';
  if d is not null and (d->>'u') like 'data:image/jpeg;base64,%' then return jsonb_build_object('u', d->'u', 'w', d->'w', 'h', d->'h'); end if;
  select data into d from public.docs where path = 's3ph/' || p_id;
  if d is not null and (d->>'u') like 'data:image/jpeg;base64,%' then return jsonb_build_object('u', d->'u'); end if;
  return null;
end $$;
revoke all on function public.client_photo(text, text) from public;
grant execute on function public.client_photo(text, text) to anon, authenticated;

revoke all on function public.admin_client_link(text, boolean), public.admin_client_link_info(text), public.admin_client_unlink(text),
  public.client_view(text, boolean) from public, anon;
grant execute on function public.admin_client_link(text, boolean), public.admin_client_link_info(text), public.admin_client_unlink(text) to authenticated;
grant execute on function public.client_view(text, boolean) to anon, authenticated;
