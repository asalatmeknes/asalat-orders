-- =====================================================================
-- Asalat Orders - the measuring appointment through WhatsApp (chosen 30/12/2026: the card leaves by itself when the appointment is saved)
-- Run AFTER wa.sql, visits.sql, client_link.sql, client_visit.sql (re-runnable; changes no existing appointment).
--   wa_cfg.mode : 'off'  nothing leaves | 'test' only the appointments whose phone is test_to | 'live' every client, and only the cards named in wa_cfg.live
--   visits/<id> gains wa {k the time and phone it was sent for, id the card, n its name, s 'go'|'sent'|'delivered'|'read'|'failed', at, day, pg}, here = he said this morning that he is there, op = he opened his page
--   wa_cfg.page (agreed 30/12): false = the first cards, confirmed by a press. true = the card opens his page and he confirms there (asalat_visit_page),
--     one reminder the next day at 10:00 (asalat_visit_wait), a card when the manager accepts his other time (asalat_visit_confirmed); the day's card stays a press.
--   A press counts only for the time written on its card. Another time = another card, and the old one is dead.
-- =====================================================================
alter table public.wa_cfg drop constraint if exists wa_cfg_mode_check;
alter table public.wa_cfg add constraint wa_cfg_mode_check check (mode in ('off','test','live'));
alter table public.wa_cfg add column if not exists live text[] not null default '{}';
alter table public.wa_cfg add column if not exists page boolean not null default false;
alter table public.wa_cfg add column if not exists map_key text;   -- the key of Google's map (it is seen in the page: it must be limited to this site in Google's console); written by the manager in the settings
alter table public.wa_out drop constraint if exists wa_out_st_check;
alter table public.wa_out add constraint wa_out_st_check check (st in ('new','go','sent','failed','wait','done','old'));
alter table public.wa_out add column if not exists vid text, add column if not exists vfor text, add column if not exists vars jsonb not null default '[]', add column if not exists token text;
create index if not exists wa_out_vid on public.wa_out(vid);

create or replace function public.wa_tel(p text) returns text language sql immutable as $$
  select case when d ~ '^[1-9]\d{8,14}$' then '+' || d else '' end from (select regexp_replace(regexp_replace(regexp_replace(coalesce(p,''),'\D','','g'),'^00',''),'^0','971') d) x $$;
create or replace function public.wa_on(p_name text, p_tel text) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select p_tel <> '' and case mode when 'test' then p_tel = test_to when 'live' then p_name = any(live) or p_tel = test_to else false end from public.wa_cfg where id = 1), false) $$;
create or replace function public.wa_day(d date) returns text language sql immutable as $$
  select (array['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'])[extract(dow from d)::int + 1] || ' ' || extract(day from d)::int || ' ' ||
         (array['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'])[extract(month from d)::int] $$;
create or replace function public.wa_token(p_order text) returns text language plpgsql security definer set search_path = public as $$
declare t text;
begin
  insert into public.client_links(order_id, token) values (p_order, translate(encode(substring(uuid_send(gen_random_uuid()) from 1 for 6) || substring(uuid_send(gen_random_uuid()) from 1 for 2), 'base64'), '+/=', '-_')) on conflict (order_id) do nothing;
  select token into t from public.client_links where order_id = p_order; return t;
end $$;
create or replace function public.wa_go(p_id uuid) returns void language plpgsql security definer set search_path = public as $$
declare c record;
begin
  select fn_url, secret into c from public.push_cfg where id = 1;
  if coalesce(c.fn_url,'') <> '' then
    perform net.http_post(url := regexp_replace(c.fn_url, '[^/]+$', 'whatsapp-send'), body := jsonb_build_object('do','row','id',p_id), headers := jsonb_build_object('Content-Type','application/json','x-push-secret', c.secret));
  end if;
exception when others then null;   -- wa_scan sends it again
end $$;
-- the card of an appointment; gives what is written in the appointment
create or replace function public.wa_name(p_kind text) returns text language sql stable security definer set search_path = public as $$
  select case when p_kind = 'today' then 'asalat_visit_today' when p_kind = 'eve' or not coalesce((select page from public.wa_cfg where id = 1), false) then 'asalat_visit'
    when p_kind = 'again' then 'asalat_visit_wait' when p_kind = 'ok' then 'asalat_visit_confirmed' else 'asalat_visit_page' end $$;
-- the name on a card: the full name only, as on his page (client_view); never the nickname, it is the workshop's own label (his choice, 30/12)
create or replace function public.wa_who(p_order text) returns text language sql stable security definer set search_path = public as $$
  select coalesce(nullif(left(btrim(regexp_replace(coalesce((select c.data->>'name' from public.docs o join public.docs c on c.path = 'clients/' || (o.data->>'clientId') where o.path = 'orders/' || p_order),''),'\s+',' ','g')),60),''),
    nullif(left(btrim(regexp_replace(coalesce((select data->'client'->>'name' from public.docs where path = 'orders/' || p_order),''),'\s+',' ','g')),60),''), 'زبوننا العزيز') $$;
create or replace function public.wa_visit_card(v jsonb, p_kind text) returns jsonb language plpgsql security definer set search_path = public as $$
declare i uuid; p_name text := public.wa_name(p_kind); tel text := public.wa_tel(v->>'ph'); nm text := coalesce(nullif(v->'adx'->>'name',''), public.wa_who(v->>'oid'));
begin
  update public.wa_out set st = 'old' where vid = v->>'id' and st in ('new','wait');
  insert into public.wa_out(name, order_id, test, to_tel, vid, vfor, vars, token) values (p_name, v->>'oid', (select mode <> 'live' from public.wa_cfg where id = 1), tel, v->>'id', (v->>'d') || ' ' || (v->>'t'),
    case when p_name = 'asalat_visit_today' then jsonb_build_array(nm, v->>'t') else jsonb_build_array(nm, public.wa_day((v->>'d')::date), v->>'t') end, public.wa_token(v->>'oid')) returning id into i;
  perform public.wa_go(i);
  return jsonb_build_object('id', i, 'n', p_name, 's', 'go', 'at', public.fnow(), 'day', (now() at time zone 'Asia/Dubai')::date::text, 'k', (v->>'d') || ' ' || (v->>'t') || ' ' || tel || case when (v->>'no')::boolean then ' no' else '' end)
    || case when (select page from public.wa_cfg where id = 1) then '{"pg":true}'::jsonb else '{}'::jsonb end;
end $$;
create or replace function public.wa_visit() returns trigger language plpgsql security definer set search_path = public as $$
declare v jsonb := new.data; o jsonb; k text; kd text;
begin
  if tg_op = 'UPDATE' then o := old.data;
  elsif exists(select 1 from public.docs where path = new.path) then return new; end if;   -- fput(): the insert that becomes an update passes here first
  if v->>'st' <> 'new' then
    if o->>'st' = 'new' then update public.wa_out set st = 'old' where vid = v->>'id' and st in ('new','wait'); end if;
    return new;
  end if;
  if o->>'st' = 'new' and v ? 'adx' and v->'adx' = o->'adx' and v->>'ad' is distinct from o->>'ad' then v := v - array['adx','adBy','adOld']; new.data := v; end if;   -- the manager wrote another address after him
  k := (v->>'d') || ' ' || (v->>'t') || ' ' || public.wa_tel(v->>'ph') || case when (v->>'no')::boolean then ' no' else '' end;
  if o->>'st' = 'new' and (o->>'d', o->>'t') is distinct from (v->>'d', v->>'t') then update public.wa_out set st = 'old' where vid = v->>'id' and st in ('new','wait'); v := v - 'here' - 'op'; new.data := v; end if;
  if v->'wa'->>'k' = k then return new; end if;
  -- only a new appointment, another time, another phone, or «not possible»: nothing leaves for a change of the address, or for appointments made before
  if o->>'st' = 'new' and (o->>'d', o->>'t', public.wa_tel(o->>'ph'), coalesce(o->>'no','')) is not distinct from (v->>'d', v->>'t', public.wa_tel(v->>'ph'), coalesce(v->>'no','')) then return new; end if;
  if v->>'cf' = 'ask' or v->>'cf' = 'xr' or ((v->>'d') || ' ' || (v->>'t'))::timestamp <= (now() at time zone 'Asia/Dubai') then return new; end if;
  if o->>'no' = 'true' and v->>'no' is null and (o->>'d', o->>'t', o->>'ph') is not distinct from (v->>'d', v->>'t', v->>'ph') then return new; end if;   -- he confirmed after «not possible»
  kd := case when v->>'cf' = 'ok' and o->>'cf' = 'ask' then 'ok' when (v->>'no')::boolean then 'again' else 'visit' end;
  if not public.wa_on(public.wa_name(kd), public.wa_tel(v->>'ph')) then new.data := v - 'wa'; return new; end if;
  new.data := v || jsonb_build_object('wa', public.wa_visit_card(v, kd));
  return new;
exception when others then new.data := coalesce(new.data, v) - 'wa'; return new;   -- WhatsApp never stops the saving; he sends it by hand
end $$;
drop trigger if exists wa_visit on public.docs;
create trigger wa_visit before insert or update on public.docs for each row when (new.path like 'visits/%') execute function public.wa_visit();

-- the function takes the card once, then tells what became of it
create or replace function public.wa_take(p_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.wa_out; n int;
begin
  update public.wa_out set st = 'go' where id = p_id and st = 'new' returning * into r;
  if r.id is null then return null; end if;
  select count(*) into n from public.wa_out where at > now() - interval '1 day' and st <> 'old';
  if not public.wa_on(r.name, r.to_tel) then perform public.wa_state(p_id, 'failed', null, null, 'off'); return null; end if;
  if n > (select day_max from public.wa_cfg where id = 1) then perform public.wa_state(p_id, 'failed', null, null, 'day_max'); return null; end if;
  return to_jsonb(r);
end $$;
create or replace function public.wa_rank(s text) returns int language sql immutable as $$ select coalesce(array_position(array['go','accepted','sent','delivered','read','failed'], s), 0) $$;
create or replace function public.wa_state(p_id uuid, p_s text, p_wamid text, p_keys jsonb, p_err text) returns void language plpgsql security definer set search_path = public as $$
declare r public.wa_out; s text := case when p_s in ('sent','delivered','read','failed') then p_s else 'sent' end;
begin
  select * into r from public.wa_out where id = p_id for update;
  if r.id is null or public.wa_rank(p_s) <= public.wa_rank(r.dstate) or (p_s = 'failed' and r.dstate in ('delivered','read')) then return; end if;
  update public.wa_out set dstate = p_s, wamid = coalesce(p_wamid, wamid), keys = coalesce(p_keys, keys), err = left(p_err,300),
    st = case when p_s = 'failed' then 'failed' when st = 'go' then case when coalesce(p_keys, keys) = '{}'::jsonb then 'sent' else 'wait' end else st end where id = p_id;
  if r.vid is not null then
    update public.docs set data = data || jsonb_build_object('wa', (data->'wa') || jsonb_build_object('s', s)) || case when s <> 'failed' and data->>'d' || ' ' || (data->>'t') = r.vfor then jsonb_build_object('lk', r.vfor) else '{}'::jsonb end
      where path = 'visits/' || r.vid and data->'wa'->>'id' = p_id::text;
  end if;
end $$;
create or replace function public.wa_dstate(p_wamid text, p_s text, p_err text) returns void language plpgsql security definer set search_path = public as $$
declare i uuid; begin select id into i from public.wa_out where wamid = p_wamid; if i is not null then perform public.wa_state(i, p_s, null, null, p_err); end if; end $$;

-- a press, counted once: the event, the card and the appointment change together
create or replace function public.wa_press(p_ev text, p_wamid text, p_act text) returns boolean language plpgsql security definer set search_path = public as $$
declare r public.wa_out; v jsonb;
begin
  insert into public.wa_ev(id) values (p_ev) on conflict do nothing;
  if not found then return false; end if;
  update public.wa_out set st = 'done', ans = p_act, ans_at = now() where wamid = p_wamid and st = 'wait' and (exp is null or exp > now()) returning * into r;
  if r.id is null then return false; end if;
  if r.vid is not null and p_act in ('visit_ok','visit_here') then
    select data into v from public.docs where path = 'visits/' || r.vid for update;
    if v->>'st' = 'new' and (v->>'d') || ' ' || (v->>'t') = r.vfor and (v->>'d')::date >= (now() at time zone 'Asia/Dubai')::date and coalesce(v->>'cf','') not in ('ask','xr') then
      if coalesce(v->>'cf','') <> 'ok' or (p_act = 'visit_here' and v->>'here' is null) then
        perform public.fput('fnotes/n' || replace(gen_random_uuid()::text,'-',''), jsonb_build_object('k','vcok','to','mgr','vid',r.vid,'title',coalesce(v->>'name',''),'from',coalesce(v->>'name',''),'at',public.fnow(),'d',v->>'d','t',v->>'t'));
      end if;
      v := case when v->>'cf' = 'ok' then v else (v - 'ask' - 'no') || jsonb_build_object('cf','ok','cfBy','client','cfAt',public.fnow(),'cfn',coalesce((v->>'cfn')::int,0) + 1) end || case when p_act = 'visit_here' then jsonb_build_object('here', public.fnow()) else '{}'::jsonb end;
      perform public.fput('visits/' || r.vid, v);
    end if;
  end if;
  return true;
end $$;

-- «تذكير»: once a day; at once when the last one did not arrive
create or replace function public.wa_again(p_id text) returns jsonb language plpgsql security definer set search_path = public as $$
declare v jsonb; td date := (now() at time zone 'Asia/Dubai')::date; n text;
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  select data into v from public.docs where path = 'visits/' || p_id for update;
  if v is null or v->>'st' <> 'new' or coalesce(v->>'cf','') <> '' or ((v->>'d') || ' ' || (v->>'t'))::timestamp <= (now() at time zone 'Asia/Dubai') then raise exception 'step'; end if;
  if v->'wa'->>'day' = td::text and v->'wa'->>'s' <> 'failed' then raise exception 'today'; end if;
  n := case when (v->>'d')::date = td and not coalesce((select page from public.wa_cfg where id = 1), false) then 'today' else 'again' end;
  if not public.wa_on(public.wa_name(n), public.wa_tel(v->>'ph')) then raise exception 'off'; end if;
  v := v || jsonb_build_object('wa', public.wa_visit_card(v, n)); perform public.fput('visits/' || p_id, v);
  return jsonb_build_object('ok', true, 'visit', v);
end $$;

-- every five minutes: the reminder (9:00 the same day; for an appointment before 11:00, 22:00 the evening before, with the day written), and a card whose sending was lost
create or replace function public.wa_scan(p_now timestamptz default now()) returns int language plpgsql security definer set search_path = public as $$
declare w timestamp := p_now at time zone 'Asia/Dubai'; r record; v jsonb; due timestamp; n int := 0; early boolean; nm text;
begin
  for r in select path, data from public.docs where col = 'visits' and data->>'st' = 'new' and data ? 'wa' and (data->>'d')::date between w::date and w::date + 1 and coalesce(data->>'cf','') in ('','ok') for update loop
    v := r.data; early := v->>'t' < '11:00'; due := case when early then (v->>'d')::date - 1 + time '22:00' else (v->>'d')::date + time '09:00' end;
    if w < due or w >= due + interval '1 hour' or (to_timestamp((v->'wa'->>'at')::bigint/1000.0) at time zone 'Asia/Dubai') > due - interval '3 hours' or v->>'here' is not null then continue; end if;
    nm := case when coalesce(v->>'cf','') = '' and coalesce((select page from public.wa_cfg where id = 1), false) then 'again' when early then 'eve' else 'today' end;   -- not confirmed yet: his page, where his address is asked; never a press
    if not public.wa_on(public.wa_name(nm), public.wa_tel(v->>'ph')) or not public.att_once('waday|' || (v->>'id') || '|' || (v->>'d') || (v->>'t')) then continue; end if;
    perform public.fput(r.path, v || jsonb_build_object('wa', public.wa_visit_card(v, nm))); n := n + 1;
  end loop;
  -- his page: not confirmed since yesterday, one reminder at 10:00; not when the appointment is today or tomorrow (the day's card is enough)
  if (select page from public.wa_cfg where id = 1) and w::time >= '10:00' and w::time < '11:00' then
    for r in select path, data from public.docs where col = 'visits' and data->>'st' = 'new' and coalesce(data->>'cf','') = '' and data->'wa'->>'n' = 'asalat_visit_page' and data->'wa'->>'s' <> 'failed' and data->'wa'->>'day' < w::date::text and (data->>'d')::date > w::date + 1 for update loop
      v := r.data;
      if not public.wa_on('asalat_visit_wait', public.wa_tel(v->>'ph')) or not public.att_once('wawait|' || (v->>'id') || '|' || (v->>'d') || (v->>'t')) then continue; end if;
      perform public.fput(r.path, v || jsonb_build_object('wa', public.wa_visit_card(v, 'again'))); n := n + 1;
    end loop;
  end if;
  for r in select id from public.wa_out where st = 'new' and at between now() - interval '30 minutes' and now() - interval '2 minutes' loop perform public.wa_go(r.id); end loop;
  for r in select id from public.wa_out where st = 'new' and at < now() - interval '30 minutes' loop update public.wa_out set st = 'go' where id = r.id; perform public.wa_state(r.id, 'failed', null, null, 'not sent'); end loop;
  return n;
end $$;
-- his address, written by himself once he has confirmed (agreed 30/12): adx {name, em, area, house, note}, ad the same in one line, map, adBy 'client', adAt, adOld what was there before
create or replace function public.wa_page(p_ph text) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select page from public.wa_cfg where id = 1), false) and public.wa_on('asalat_visit_page', public.wa_tel(p_ph)) $$;
create or replace function public.map_key() returns text language sql stable security definer set search_path = public as $$ select nullif(map_key,'') from public.wa_cfg where id = 1 $$;
create or replace function public.map_key_set(p_key text) returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  if btrim(coalesce(p_key,'')) !~ '^([A-Za-z0-9_-]{20,100})?$' then raise exception 'key'; end if;
  update public.wa_cfg set map_key = nullif(btrim(p_key),'') where id = 1; return public.map_key() is not null;
end $$;
create or replace function public.map_key_has() returns boolean language sql stable security definer set search_path = public as $$ select public.is_manager() and public.map_key() is not null $$;
create or replace function public.addr_line(x jsonb) returns text language sql immutable as $$
  select left(concat_ws('، ', case when position(coalesce(x->>'em','') in coalesce(x->>'area','')) = 0 then nullif(x->>'em','') end, nullif(x->>'area',''), nullif(x->>'house','')), 300) $$;
-- what is known of his address: {name, em, area, house, note, one: the address is one old line, map, lat, lng}
create or replace function public.visit_addr(v jsonb) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare o jsonb; c jsonb; x jsonb; m text[];
begin
  select data into o from public.docs where path = 'orders/' || (v->>'oid');
  select data into c from public.docs where path = 'clients/' || coalesce(o->>'clientId','-');
  if v ? 'adx' then x := v->'adx';
  elsif jsonb_typeof(c->'adx') = 'object' and public.addr_line(c->'adx') = v->>'ad' then x := c->'adx';
  else x := jsonb_build_object('area', coalesce(v->>'ad','')) || case when coalesce(v->>'ad','') <> '' then '{"one":true}'::jsonb else '{}'::jsonb end; end if;
  m := regexp_match(coalesce(v->>'map',''), '[?&](?:q|query)=(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)');
  return jsonb_build_object('name', coalesce(nullif(x->>'name',''), nullif(btrim(c->>'name'),''), btrim(o->'client'->>'name'), ''), 'em', coalesce(nullif(x->>'em',''), nullif(c->>'emirate',''), o->'client'->>'emirate', ''),
    'area', coalesce(x->>'area',''), 'house', coalesce(x->>'house',''), 'note', coalesce(x->>'note',''), 'one', coalesce((x->>'one')::boolean,false), 'map', coalesce(v->>'map','') <> '')
    || case when m is not null then jsonb_build_object('lat', m[1]::numeric, 'lng', m[2]::numeric) else '{}'::jsonb end;
end $$;
-- his name, address and house, checked and written into the appointment (the caller saves v)
create or replace function public.visit_addr_put(v jsonb, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare x jsonb := '{}'; k text; ad text; old text := coalesce(v->>'ad',''); was jsonb := public.visit_addr(v); one boolean; n int := coalesce((v->>'adn')::int,0) + 1;
begin
  if p is null or jsonb_typeof(p) <> 'object' or pg_column_size(p) > 4000 then raise exception 'fields'; end if;
  foreach k in array array['name','em','area','house','note'] loop x := x || jsonb_build_object(k, btrim(regexp_replace(coalesce(p->>k,''), '\s+', ' ', 'g'))); end loop;
  if not public.visit_clean(x) then raise exception 'chars'; end if;
  one := (was->>'one')::boolean and x->>'area' = was->>'area' and x->>'house' = '';
  if length(x->>'name') not between 3 and 80 or length(x->>'area') not between 3 and 200 or length(x->>'house') > 60 or length(x->>'note') > 200 or (x->>'house' = '' and not one)
    or not (x->>'em' = any(array['أبوظبي','دبي','الشارقة','عجمان','أم القيوين','رأس الخيمة','الفجيرة'])) then raise exception 'fields'; end if;
  if one then x := x || '{"one":true}'::jsonb; end if;
  if p ? 'link' then
    if length(p->>'link') > 500 or p->>'link' !~ '^https://(maps\.app\.goo\.gl/|goo\.gl/maps/|maps\.google\.[a-z.]{2,6}/|(www\.)?google\.[a-z.]{2,6}/maps)[^\s"''<>`]*$' then raise exception 'map'; end if;
    v := v || jsonb_build_object('map', p->>'link');
  elsif jsonb_typeof(p->'lat') = 'number' and jsonb_typeof(p->'lng') = 'number' and ((p->>'lat')::numeric is distinct from (was->>'lat')::numeric or (p->>'lng')::numeric is distinct from (was->>'lng')::numeric) then
    if (p->>'lat')::numeric not between 22.4 and 26.4 or (p->>'lng')::numeric not between 51 and 56.7 then raise exception 'map'; end if;   -- the Emirates
    v := v || jsonb_build_object('map', 'https://www.google.com/maps?q=' || round((p->>'lat')::numeric,6) || ',' || round((p->>'lng')::numeric,6));
  end if;
  if coalesce(v->>'map','') = '' then raise exception 'map'; end if;
  ad := public.addr_line(x);
  v := (v - 'adOld') || jsonb_build_object('adx', x, 'ad', ad, 'name', x->>'name', 'adBy', 'client', 'adAt', public.fnow(), 'adn', n) || case when old <> '' and old <> ad and position(old in ad) = 0 then jsonb_build_object('adOld', old) else '{}'::jsonb end;
  update public.docs set data = data || jsonb_build_object('name', v->>'name', 'ad', ad, 'map', v->>'map') where path = 'visitn/' || (v->>'id');
  return v;
end $$;
-- he corrects it after having confirmed
create or replace function public.client_addr(p_token text, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare v_oid text; v jsonb; o jsonb;
begin
  if p_token is null or length(p_token) < 10 then raise exception 'bad_link'; end if;
  select order_id into v_oid from public.client_links where token = p_token;
  if v_oid is null then raise exception 'bad_link'; end if;
  if not exists(select 1 from public.docs where path = 'orders/' || v_oid and not data ? 'deleted' and data->>'status' in ('saved','draft')) then raise exception 'bad_link'; end if;
  select data into o from public.docs where col = 'visits' and data->>'oid' = v_oid and data->>'st' = 'new' order by (data->>'at')::bigint desc limit 1 for update;
  if o is null or (o->>'d')::date < (now() at time zone 'Asia/Dubai')::date or o->>'cf' is distinct from 'ok' or o->'wa'->>'pg' is distinct from 'true' then raise exception 'changed'; end if;
  if coalesce((o->>'adn')::int,0) >= 20 then raise exception 'many'; end if;
  v := public.visit_addr_put(o, p);
  perform public.fput('visits/' || (v->>'id'), v);
  if (o->>'ad', o->>'map') is distinct from (v->>'ad', v->>'map') then
    perform public.fput('fnotes/n' || replace(gen_random_uuid()::text,'-',''), jsonb_build_object('k','vcad','to','mgr','vid',v->>'id','title',v->>'name','from',v->>'name','at',public.fnow(),'d',v->>'d','t',v->>'t'));
    if v->>'who' <> 'mgr' then perform public.visit_note(v, 'vsch', v->>'who'); end if;
  end if;
  return jsonb_build_object('ok', true, 'visit', public.visit_client(v_oid));
end $$;
revoke all on function public.map_key(), public.map_key_set(text), public.map_key_has(), public.addr_line(jsonb), public.visit_addr_put(jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.map_key_set(text), public.map_key_has() to authenticated;
revoke all on function public.wa_page(text), public.visit_addr(jsonb), public.client_addr(text,jsonb) from public, anon, authenticated;
grant execute on function public.wa_page(text) to authenticated; grant execute on function public.client_addr(text,jsonb) to anon, authenticated;
-- he opened his page (never the manager's own look: client_view does not count it)
create or replace function public.wa_open() returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.docs set data = data || jsonb_build_object('op', public.fnow()) where col = 'visits' and data->>'oid' = new.order_id and data->>'st' = 'new' and data->'wa'->>'pg' = 'true' and not data ? 'op';
  return null;
exception when others then return null;
end $$;
drop trigger if exists wa_open on public.client_links;
create trigger wa_open after update of opens on public.client_links for each row when (new.opens > old.opens) execute function public.wa_open();
revoke all on function public.wa_open(), public.wa_name(text), public.wa_who(text), public.wa_on(text,text), public.wa_token(text), public.wa_go(uuid), public.wa_visit_card(jsonb,text), public.wa_visit(), public.wa_take(uuid), public.wa_state(uuid,text,text,jsonb,text), public.wa_dstate(text,text,text), public.wa_press(text,text,text), public.wa_scan(timestamptz), public.wa_again(text) from public, anon, authenticated;
grant execute on function public.wa_take(uuid), public.wa_state(uuid,text,text,jsonb,text), public.wa_dstate(text,text,text), public.wa_press(text,text,text) to service_role;
grant execute on function public.wa_again(text) to authenticated;
do $$ begin
  if exists(select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'asalat-wa';
    perform cron.schedule('asalat-wa', '*/5 * * * *', 'select public.wa_scan()');
  end if;
end $$;
select 'wa visit ready' as result;
