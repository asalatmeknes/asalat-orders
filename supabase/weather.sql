-- =====================================================================
-- Asalat Orders — «تنبيهات الطقس»: tomorrow's weather, every evening (asked 26/12, chosen on the model)
-- Run AFTER push.sql, attendance.sql, visits.sql and followups.sql (re-runnable; changes no existing data).
--   wx/cfg      { id, on, fc the emirate of the workshop, ll its exact place [lat, lon] and nm its name when he gave them, rt {emirate: [the emirates crossed on the way there]}, to 'all'|'out' who is told about another emirate, L {wind km/h, rain mm, heat °C: [yellow from, red from], fog 1|2}, hh the hour, am again in the morning,
--                 ok say it when the weather is normal, T {rain|wind|fog|heat|road: {ar, am, en}} what the workers have to do (road: those who drive through) }
--   wx/<day>    { id, d, at, to, m (checked again in the morning), p: [ { e, fc, u [the workers who go there, '*' = not known], rd [only crossed: the emirates they drive to], wind, rain, heat, fog, al: [{k, a, b, l 1 yellow «انتباه» | 2 red «خطر»}], err } ] }
--   wxs/<day>   { id, d, s: {uid: {n name, k: {warning: when he pressed «فهمت»}}} }: read by the manager only
-- The workshop is looked at every evening; another emirate only when a delivery (orders.dlv.d), a measuring appointment or a follow-up to deliver is planned there the next day.
-- 26/12: the road too: a delivery in Abu Dhabi crosses Sharjah and Dubai. The workshop has its own place ('@' in wx_run), apart from the city of its emirate.
-- The forecast: MET Norway, Locationforecast (CC BY 4.0, also for companies). Its rules: a User-Agent that says who we are, 4 decimals at most, not on the hour, never asked again
-- before it expires. Here: once in the evening for each place, and once in the morning for a place that had a warning; again only when the service did not answer (3 times at most).
-- =====================================================================
do $$ begin
  drop policy if exists docs_wx_ins on public.docs;
  create policy docs_wx_ins on public.docs as restrictive for insert to anon, authenticated with check (split_part(path,'/',1) <> 'wx');
  drop policy if exists docs_wx_upd on public.docs;
  create policy docs_wx_upd on public.docs as restrictive for update to anon, authenticated using (split_part(path,'/',1) <> 'wx') with check (split_part(path,'/',1) <> 'wx');
  drop policy if exists docs_wx_del on public.docs;
  create policy docs_wx_del on public.docs as restrictive for delete to anon, authenticated using (split_part(path,'/',1) <> 'wx');
end $$;

do $$ begin
  drop policy if exists docs_wxs_read on public.docs;
  create policy docs_wxs_read on public.docs as restrictive for select to anon, authenticated using (col <> 'wxs' or public.is_manager());
  drop policy if exists docs_wxs_ins on public.docs;
  create policy docs_wxs_ins on public.docs as restrictive for insert to anon, authenticated with check (split_part(path,'/',1) <> 'wxs');
  drop policy if exists docs_wxs_upd on public.docs;
  create policy docs_wxs_upd on public.docs as restrictive for update to anon, authenticated using (split_part(path,'/',1) <> 'wxs') with check (split_part(path,'/',1) <> 'wxs');
  drop policy if exists docs_wxs_del on public.docs;
  create policy docs_wxs_del on public.docs as restrictive for delete to anon, authenticated using (split_part(path,'/',1) <> 'wxs');
end $$;

-- the questions asked to the service, and their answers
create table if not exists public.wx_run(d date not null, k text not null, e text not null, req bigint, tries int not null default 0, at timestamptz not null default now(), res jsonb, primary key (d, k, e));
alter table public.wx_run enable row level security;
revoke all on public.wx_run from public, anon, authenticated;

create or replace function public.wx_place(e text) returns numeric[] language sql immutable as $$
  select case e when 'أبوظبي' then array[24.4539,54.3773] when 'دبي' then array[25.2048,55.2708] when 'الشارقة' then array[25.3463,55.4209] when 'عجمان' then array[25.4052,55.5136]
    when 'أم القيوين' then array[25.5647,55.5552] when 'رأس الخيمة' then array[25.8007,55.9762] when 'الفجيرة' then array[25.1288,56.3265] end::numeric[] $$;

-- the emirate of an order: the client's file first, then what was written in the order
create or replace function public.wx_oe(o jsonb) returns text language sql stable security definer set search_path = public as $$
  select coalesce(nullif((select data->>'emirate' from public.docs where path = 'clients/' || coalesce(o->>'clientId','-')),''), nullif(o->'client'->>'emirate',''), '') $$;

-- who works outside that day: {emirate: [worker ids]}
create or replace function public.wx_out(p_d date) returns table(e text, u jsonb)
language sql stable security definer set search_path = public as $$
  with x(e, w) as (
    select public.wx_oe(o.data), v.w from public.docs o cross join lateral (select jsonb_array_elements_text(case when jsonb_typeof(o.data->'dlv'->'w') = 'array' and o.data->'dlv'->'w' <> '[]'::jsonb then o.data->'dlv'->'w' else '["*"]'::jsonb end) w) v
      where o.col = 'orders' and o.data->'dlv'->>'d' = p_d::text and o.data->>'status' = 'saved' and coalesce(o.data->>'stage','') <> 'done' and not o.data ? 'deleted'
    union all
    select public.wx_oe(o.data), coalesce(nullif(v.data->>'who',''),'*') from public.docs v join public.docs o on o.path = 'orders/' || (v.data->>'oid')
      where v.col = 'visits' and v.data->>'d' = p_d::text and coalesce(v.data->>'st','new') = 'new'
    union all
    select public.wx_oe(o.data), coalesce(nullif(f.data->>'deliver',''), nullif(f.data->>'worker',''), '*') from public.docs f join public.docs o on o.path = 'orders/' || (f.data->>'order')
      where f.col = 'follows' and f.data->>'due' = p_d::text and f.data->>'deleted' is null and f.data->>'status' not in ('delivered','closed','canceled','paused')
        and (coalesce((f.data->>'deliverNeed')::boolean,false) or coalesce(f.data->>'deliver','') <> ''))
  select x.e, jsonb_agg(distinct x.w) from x where public.wx_place(x.e) is not null group by x.e $$;

-- every place to look at that day: the workshop, where they go, and what they cross
create or replace function public.wx_places(p_d date, c jsonb) returns table(k text, e text, fc boolean, u jsonb, rd jsonb)
language sql stable security definer set search_path = public as $$
  with o as (select * from public.wx_out(p_d)),
    r as (select v.v e, jsonb_agg(distinct o.e) rd, jsonb_agg(distinct w.w) u from o cross join lateral jsonb_array_elements_text(case when jsonb_typeof(c->'rt'->o.e) = 'array' then c->'rt'->o.e else '[]'::jsonb end) v(v)
      cross join lateral jsonb_array_elements_text(o.u) w(w) where public.wx_place(v.v) is not null and v.v not in (select o2.e from o o2) group by v.v)
  select '@', coalesce(nullif(c->>'nm',''), c->>'fc'), true, '[]'::jsonb, null::jsonb
  union all select o.e, o.e, false, o.u, null from o where c ? 'll' or o.e <> c->>'fc'
  union all select r.e, r.e, false, r.u, r.rd from r where c ? 'll' or r.e <> c->>'fc' $$;

create or replace function public.wx_get(p_d date, p_k text, p_e text) returns void
language plpgsql security definer set search_path = public as $$
declare g numeric[]; i bigint; c jsonb;
begin
  select data into c from public.docs where path = 'wx/cfg';
  if p_e = '@' and jsonb_typeof(c->'ll') = 'array' then g := array[(c->'ll'->>0)::numeric, (c->'ll'->>1)::numeric]; else g := public.wx_place(case when p_e = '@' then c->>'fc' else p_e end); end if;
  select net.http_get(url := 'https://api.met.no/weatherapi/locationforecast/2.0/complete', params := jsonb_build_object('lat', g[1]::text, 'lon', g[2]::text),
    headers := '{"User-Agent":"AsalatMeknesOrders/1.0 https://asalatmeknes.github.io/asalat-orders/","Accept":"application/json"}'::jsonb, timeout_milliseconds := 20000) into i;
  insert into public.wx_run(d,k,e,req,tries,at) values (p_d,p_k,p_e,i,1,clock_timestamp())
    on conflict (d,k,e) do update set req = excluded.req, tries = wx_run.tries + 1, at = excluded.at;
end $$;

-- a limit: yellow (0) or red (1); a single number (before 26/12) is the yellow one
create or replace function public.wx_lim(L jsonb, k text, i int) returns numeric language sql immutable as $$
  select case jsonb_typeof(L->k) when 'array' then (L->k->>i)::numeric when 'number' then case when i = 0 then (L->>k)::numeric end end $$;

-- the answer of the service → the day between 05:00 and 22:00 in Dubai, and what is above the limits
create or replace function public.wx_read(j jsonb, p_d date, L jsonb) returns jsonb
language plpgsql set search_path = public as $$
declare r jsonb; al jsonb := '[]'; n int; x record;
begin
  create temp table if not exists wx_h(h int, wind numeric, heat numeric, fog numeric, rain numeric) on commit drop; delete from wx_h where true;
  insert into wx_h select extract(hour from s.t)::int, (s.v#>>'{data,instant,details,wind_speed}')::numeric * 3.6, (s.v#>>'{data,instant,details,air_temperature}')::numeric,
      coalesce((s.v#>>'{data,instant,details,fog_area_fraction}')::numeric, 0), coalesce((s.v#>>'{data,next_1_hours,details,precipitation_amount}')::numeric, (s.v#>>'{data,next_6_hours,details,precipitation_amount}')::numeric, 0)
    from (select v, (v->>'time')::timestamptz at time zone 'Asia/Dubai' t from jsonb_array_elements(j#>'{properties,timeseries}') v) s where s.t::date = p_d and extract(hour from s.t) between 5 and 21;
  select count(*) into n from wx_h where wind is not null and heat is not null;
  if n < 3 then return jsonb_build_object('err', true); end if;
  select jsonb_build_object('wind', round(max(wind)), 'rain', round(sum(rain),1), 'heat', round(max(heat)), 'fog', max(fog) >= 50) into r from wx_h;
  for x in select 'rain' k, min(h) a, max(h) b from wx_h where rain >= .1 having (r->>'rain')::numeric >= public.wx_lim(L,'rain',0)
    union all select 'wind', min(h), max(h) from wx_h where round(wind) >= public.wx_lim(L,'wind',0) having count(*) > 0
    union all select 'fog', min(h), max(h) from wx_h where fog >= 50 having count(*) > 0
    union all select 'heat', min(h), max(h) from wx_h where round(heat) >= public.wx_lim(L,'heat',0) having count(*) > 0
  loop if x.a is not null then al := al || jsonb_build_array(jsonb_build_object('k', x.k, 'a', x.a, 'b', x.b + 1, 'l', case when x.k = 'fog' then coalesce((L->>'fog')::int,1) when (r->>x.k)::numeric >= public.wx_lim(L,x.k,1) then 2 else 1 end)); end if; end loop;
  return r || jsonb_build_object('al', al);
exception when others then return jsonb_build_object('err', true);
end $$;

-- the names of the places
create or replace function public.wx_nm(e text, lg text) returns text language sql immutable as $$
  select coalesce((array[am, en])[array_position(array['am','en'], lg)], e) from (select
    case e when 'أبوظبي' then 'አቡ ዳቢ' when 'دبي' then 'ዱባይ' when 'الشارقة' then 'ሻርጃ' when 'عجمان' then 'አጅማን' when 'أم القيوين' then 'ኡም አል ቁዋይን' when 'رأس الخيمة' then 'ራስ አል ኸይማ' when 'الفجيرة' then 'ፉጃይራ' when 'الذيد' then 'አል ዳይድ' end am,
    case e when 'أبوظبي' then 'Abu Dhabi' when 'دبي' then 'Dubai' when 'الشارقة' then 'Sharjah' when 'عجمان' then 'Ajman' when 'أم القيوين' then 'Umm Al Quwain' when 'رأس الخيمة' then 'Ras Al Khaimah' when 'الفجيرة' then 'Fujairah' when 'الذيد' then 'Al Dhaid' end en) z $$;

-- 30/12: the ready sentences in Darija and Egyptian (the same as WX_SAY in 24j-weather.js); a sentence the manager wrote himself stays as he wrote it
create or replace function public.wx_ready(k text, ar text, lg text) returns text language sql immutable as $$
  select coalesce((select case lg when 'ar-MA' then v.ma when 'ar-EG' then v.eg end from (values
    ('rain','أدخلوا الأغراض إلى المحل وغطّوا الخشب.','دخلو الحوايج للمحل وغطيو الخشب.','دخّلوا الحاجة المحل وغطّوا الخشب.'),
    ('wind','ثبّتوا الأغراض وأدخلوا ما في الخارج.','تبتو الحوايج ودخلو اللي برا.','ثبّتوا الحاجة ودخّلوا اللي برّه.'),
    ('fog','انطلقوا متأخرين وقودوا بهدوء.','خرجو معطلين وسوقو بشوية.','اتحركوا متأخر وسوقوا بالراحة.'),
    ('road','غطّوا الحمولة وقودوا بهدوء.','غطيو السلعة وسوقو بشوية.','غطّوا الحمولة وسوقوا بالراحة.'),
    ('heat','اشربوا الماء وخذوا راحة في الظل.','شربو الما ورتاحو فالضل.','اشربوا مية وارتاحوا في الضل.')) v(k,ar,ma,eg) where v.k = wx_ready.k and v.ar = wx_ready.ar), ar) $$;

-- one warning in the five languages written here (the others read the Arabic or the English); rd = on the way to these places
drop function if exists public.wx_say(jsonb,text,jsonb,boolean,text);
create or replace function public.wx_say(a jsonb, e text, T jsonb, m boolean, lg text, rd jsonb) returns text language sql immutable as $$
  select case lg
    when 'am' then format('%s %s፦ %s፣ ከ%s እስከ %s ሰዓት (24 ሰዓት አቆጣጠር)። %s', case when m then 'ዛሬ' else 'ነገ' end, case when w.t is null then w.n else format('ወደ %s በሚወስደው መንገድ (%s)', w.t, w.n) end, (array['ዝናብ','ኃይለኛ ነፋስ','ጭጋግ','ከፍተኛ ሙቀት','ከባድ ዝናብ','አደገኛ ነፋስ','ጥቅጥቅ ያለ ጭጋግ','አደገኛ ሙቀት'])[i.n], h.a, h.b, x.t)
    when 'en' then format('%s %s %s, %s to %s. %s', (array['Rain','Strong wind','Fog','Strong heat','Heavy rain','Dangerous wind','Dense fog','Dangerous heat'])[i.n], case when m then 'today' else 'tomorrow' end, case when w.t is null then 'in ' || w.n else format('on the road to %s (%s)', w.t, w.n) end, h.a, h.b, x.t)
    when 'ar-MA' then format('%s %s %s من %s حتى %s. %s', (array['شتا','ريح قاصح','ضبابة','سخونية بزاف','شتا قوية','ريح خطيرة','ضبابة قاصحة','سخونية خطيرة'])[i.n], case when m then 'اليوم' else 'غدا' end, case when w.t is null then 'ف' || w.n else format('فالطريق ل%s (%s)', w.t, w.n) end, h.a, h.b, x.t)
    when 'ar-EG' then format('%s %s %s من %s إلى %s. %s', (array['مطر','هوا جامد','شبورة','حر جامد','مطر شديد','هوا خطير','شبورة تقيلة','حر خطير'])[i.n], case when m then 'النهارده' else 'بكرة' end, case when w.t is null then 'في ' || w.n else format('في الطريق إلى %s (%s)', w.t, w.n) end, h.a, h.b, x.t)
    else format('%s %s %s من %s إلى %s. %s', (array['مطر','ريح قوية','ضباب','حر شديد','مطر غزير','ريح خطيرة','ضباب كثيف','حر خطير'])[i.n], case when m then 'اليوم' else 'غداً' end, case when w.t is null then 'في ' || w.n else format('في الطريق إلى %s (%s)', w.t, w.n) end, h.a, h.b, x.t) end
  from (select array_position(array['rain','wind','fog','heat'], a->>'k') + case when a->>'l' = '2' then 4 else 0 end n) i, (select lpad(a->>'a',2,'0') || ':00' a, lpad(a->>'b',2,'0') || ':00' b) h,
    (select case when rd is not null and T ? 'road' then 'road' else a->>'k' end k) g, lateral (select coalesce(nullif(T->g.k->>lg,''), public.wx_ready(g.k, T->g.k->>'ar', lg), '') t) x,
    (select public.wx_nm(e, lg) n, (select string_agg(public.wx_nm(v, lg), case when lg like 'ar%' then ' و' else ', ' end) from jsonb_array_elements_text(rd) v) t) w $$;

drop function if exists public.wx_note(text,text,text,text,text,bigint);
drop function if exists public.wx_note(text,text,text,text,text,bigint,int);
drop function if exists public.wx_note(text,text,text,text,text,bigint,int,bigint);
-- 26/12: the notification has its end (ex): it leaves the bell by itself when the hours of the warning are over
create or replace function public.wx_end(p_d date, p_h int) returns bigint language sql immutable as $$
  select (extract(epoch from (p_d + make_interval(hours => p_h)) at time zone 'Asia/Dubai') * 1000)::bigint $$;
create or replace function public.wx_note(p_to text, p_ar text, p_tr jsonb, p_key text, p_t bigint, p_l int, p_x bigint) returns void
language plpgsql security definer set search_path = public as $$
begin perform public.fput('fnotes/n' || md5('wx' || p_key || p_to), jsonb_strip_nulls(jsonb_build_object('k','wx','to',p_to,'title',p_ar,'tr',p_tr,'from','','at',p_t,'lv',p_l,'ex',p_x))); end $$;
-- 30/12: the languages other than the Arabic one, as the phones ask for them (push-send reads tr[language])
create or replace function public.wx_tr(a jsonb, e text, T jsonb, m boolean, rd jsonb) returns jsonb language sql immutable as $$
  select jsonb_object_agg(l, public.wx_say(a, e, T, m, l, rd)) from unnest(array['am','en','ar-MA','ar-EG']) l $$;

-- on the road the heat is no warning
create or replace function public.wx_road(res jsonb, x jsonb) returns jsonb language sql immutable as $$
  select case when x ? 'rd' and res ? 'al' then res || jsonb_build_object('al', (select coalesce(jsonb_agg(a),'[]'::jsonb) from jsonb_array_elements(res->'al') a where a->>'k' <> 'heat')) else res end $$;

-- every place has answered (or never will): the day's page, and each warning to those it concerns
create or replace function public.wx_done(p_d date, p_k text, c jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare o jsonb; ps jsonb := '[]'; r record; a jsonb; q jsonb; m boolean := p_k = 'm'; n int := 0; bad int := 0; t bigint := public.fnow(); ky text;
begin
  select data into o from public.docs where path = 'wx/' || p_d;
  if m and o is not null then     -- the morning: the places looked at again take the place of the evening's
    select coalesce(jsonb_agg(coalesce((select (x - array['wind','rain','heat','fog','al','err']) || public.wx_road(w.res, x) from public.wx_run w where w.d = p_d and w.k = 'm' and w.e = case when (x->>'fc')::boolean then '@' else x->>'e' end and not w.res ? 'err'), x)),'[]') into ps from jsonb_array_elements(o->'p') x;
  else
    select coalesce(jsonb_agg(b.b || public.wx_road(w.res, b.b) order by (w.e = '@') desc, (b.b ? 'rd'), w.e),'[]') into ps
      from public.wx_run w left join public.wx_places(p_d, c) u on u.k = w.e
      cross join lateral (select jsonb_strip_nulls(jsonb_build_object('e', coalesce(u.e, nullif(w.e,'@'), c->>'fc'), 'fc', w.e = '@', 'u', coalesce(u.u,'[]'::jsonb), 'rd', u.rd)) b) b where w.d = p_d and w.k = p_k;
  end if;
  perform public.fput('wx/' || p_d, jsonb_build_object('id', p_d::text, 'd', p_d::text, 'at', t, 'to', c->>'to', 'p', ps) || case when m then '{"m":true}'::jsonb else '{}'::jsonb end);
  for q in select * from jsonb_array_elements(ps) loop
    if m and not exists(select 1 from public.wx_run w where w.d = p_d and w.k = 'm' and w.e = case when (q->>'fc')::boolean then '@' else q->>'e' end and not w.res ? 'err') then continue; end if;
    if q ? 'err' then bad := bad + 1; continue; end if;
    for a in select * from jsonb_array_elements(q->'al') loop
      n := n + 1; ky := p_d || p_k || (q->>'e') || (a->>'k');
      -- 30/12 (asked): the manager is told what, where and when, without the advice, which is for the workers
      perform public.wx_note('mgr', btrim(public.wx_say(a, q->>'e', '{}'::jsonb, m, 'ar', q->'rd')), public.wx_tr(a, q->>'e', '{}'::jsonb, m, q->'rd'), ky, t, coalesce((a->>'l')::int,1), public.wx_end(p_d, (a->>'b')::int));
      for r in select uid, worker_id from public.profiles where role = 'worker' and status = 'active' loop
        if (q->>'fc')::boolean or c->>'to' = 'all' or q->'u' ? '*' or q->'u' ? coalesce(r.worker_id,'-') then
          perform public.wx_note(r.uid::text, public.wx_say(a, q->>'e', c->'T', m, 'ar', q->'rd'), public.wx_tr(a, q->>'e', c->'T', m, q->'rd'), ky, t, coalesce((a->>'l')::int,1), public.wx_end(p_d, (a->>'b')::int)); end if;
      end loop;
    end loop;
  end loop;
  -- no answer is never «normal weather»: the manager is told
  if bad > 0 then perform public.wx_note('mgr', 'تعذّر جلب طقس الغد. تحقق منه بنفسك هذه الليلة.', '{"am":"የነገን የአየር ሁኔታ ማግኘት አልተቻለም።","en":"Tomorrow''s weather could not be fetched. Please check it yourself tonight.","ar-MA":"ما قدرناش نجيبو الطقس ديال غدا. شوفو بنفسك هاد الليلة.","ar-EG":"ما قدرناش نجيب طقس بكرة. اتأكد منه بنفسك الليلة."}'::jsonb, p_d || p_k || 'err', t, null, public.wx_end(p_d, coalesce((c->>'hh')::int,21)));
  elsif n = 0 and not m and coalesce((c->>'ok')::boolean,false) then
    for r in select 'mgr' x union all select uid::text from public.profiles where role = 'worker' and status = 'active' loop perform public.wx_note(r.x, 'طقس الغد عادي.', '{"am":"የነገ የአየር ሁኔታ መደበኛ ነው።","en":"Normal weather tomorrow.","ar-MA":"الطقس ديال غدا عادي.","ar-EG":"الجو بكرة عادي."}'::jsonb, p_d || 'ok', t, null, public.wx_end(p_d, coalesce((c->>'hh')::int,21))); end loop;
  end if;
end $$;

create or replace function public.wx_scan(p_now timestamptz default now()) returns int
language plpgsql security definer set search_path = public as $$
declare c jsonb; w timestamp := p_now at time zone 'Asia/Dubai'; h int := extract(hour from w); r record; s int; b text; n int := 0;
begin
  delete from public.docs where col = 'fnotes' and data->>'k' = 'wx' and (data->>'ex')::bigint <= extract(epoch from p_now) * 1000;
  select data into c from public.docs where path = 'wx/cfg';
  if c is null or not coalesce((c->>'on')::boolean,false) then return 0; end if;
  if h >= (c->>'hh')::int and not exists(select 1 from public.wx_run where d = w::date + 1 and k = 'n') then
    for r in select x.k from public.wx_places(w::date + 1, c) x loop perform public.wx_get(w::date + 1, 'n', r.k); n := n + 1; end loop;
  end if;
  if coalesce((c->>'am')::boolean,false) and h between 6 and 8 and not exists(select 1 from public.wx_run where d = w::date and k = 'm') then
    for r in select case when (x->>'fc')::boolean then '@' else x->>'e' end e from public.docs, jsonb_array_elements(data->'p') x where path = 'wx/' || w::date and jsonb_array_length(coalesce(x->'al','[]'::jsonb)) > 0 loop perform public.wx_get(w::date, 'm', r.e); n := n + 1; end loop;
  end if;
  for r in select * from public.wx_run where res is null loop
    s := null; b := null; select status_code, content into s, b from net._http_response where id = r.req;
    if s in (200, 203) then
      begin update public.wx_run set res = public.wx_read(b::jsonb, r.d, c->'L') where d = r.d and k = r.k and e = r.e; exception when others then update public.wx_run set res = '{"err":true}' where d = r.d and k = r.k and e = r.e; end;
    elsif found or r.at < clock_timestamp() - interval '4 minutes' then
      if r.tries < 3 then perform public.wx_get(r.d, r.k, r.e); else update public.wx_run set res = '{"err":true}' where d = r.d and k = r.k and e = r.e; end if;
    end if;
  end loop;
  for r in select d, k from public.wx_run where d >= w::date group by d, k having bool_and(res is not null) loop
    begin insert into public.notify_log(eid) values ('wx-' || r.k || '-' || r.d); exception when unique_violation then continue; end;
    perform public.wx_done(r.d, r.k, c);
  end loop;
  delete from public.wx_run where d < w::date - 7; delete from public.docs where col in ('wx','wxs') and data->>'d' < (w::date - 30)::text;
  return n;
end $$;

create or replace function public.wx_save(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare k text; g text; T jsonb := '{}'; x jsonb; d jsonb;
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  if public.wx_place(p->>'fc') is null or coalesce(p->>'to','') not in ('all','out') or coalesce((p->>'hh')::int,0) not between 17 and 22
    or not coalesce((select bool_and(coalesce(public.wx_lim(p->'L',z.k,0),0) between z.a and z.b and coalesce(public.wx_lim(p->'L',z.k,1), public.wx_lim(p->'L',z.k,0)+1) > public.wx_lim(p->'L',z.k,0) and coalesce(public.wx_lim(p->'L',z.k,1),z.a) <= z.b)
      from (values ('wind',10,120),('rain',.1,100),('heat',25,60)) z(k,a,b)), false) then raise exception 'bad'; end if;
  foreach k in array array['rain','wind','fog','heat','road'] loop x := '{}';
    foreach g in array array['ar','am','en'] loop if btrim(coalesce(p->'T'->k->>g,'')) <> '' then x := x || jsonb_build_object(g, left(btrim(p->'T'->k->>g),200)); end if; end loop;
    T := T || jsonb_build_object(k, x);
  end loop;
  d := jsonb_build_object('id','cfg','on',coalesce((p->>'on')::boolean,false),'fc',p->>'fc','to',p->>'to','hh',(p->>'hh')::int,'am',coalesce((p->>'am')::boolean,false),'ok',coalesce((p->>'ok')::boolean,false),
    'L',jsonb_build_object('wind',p->'L'->'wind','rain',p->'L'->'rain','heat',p->'L'->'heat','fog',case when p->'L'->>'fog' = '2' then 2 else 1 end),'T',T,'at',public.fnow());
  if jsonb_typeof(p->'ll') = 'array' then
    if (p->'ll'->>0)::numeric not between 22 and 27 or (p->'ll'->>1)::numeric not between 51 and 57 then raise exception 'bad'; end if;
    d := d || jsonb_build_object('ll', jsonb_build_array(round((p->'ll'->>0)::numeric,4), round((p->'ll'->>1)::numeric,4)));
  end if;
  if btrim(coalesce(p->>'nm','')) <> '' then d := d || jsonb_build_object('nm', left(btrim(p->>'nm'),40)); end if;
  if jsonb_typeof(p->'rt') = 'object' then
    x := '{}'; for k in select jsonb_object_keys(p->'rt') loop if public.wx_place(k) is not null and jsonb_typeof(p->'rt'->k) = 'array' then
      x := x || jsonb_build_object(k, (select coalesce(jsonb_agg(distinct v),'[]'::jsonb) from jsonb_array_elements_text(p->'rt'->k) v where public.wx_place(v) is not null and v <> k)); end if; end loop;
    d := d || jsonb_build_object('rt', x);
  end if;
  perform public.fput('wx/cfg', d);
  return jsonb_build_object('ok', true, 'cfg', d);
end $$;

-- a worker pressed «فهمت» on one or more warnings
create or replace function public.wx_seen(p_d text, p_k jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d jsonb; me text := auth.uid()::text; k text; m jsonb;
begin
  if not public.is_active() or p_d !~ '^\d{4}-\d\d-\d\d$' or jsonb_typeof(p_k) <> 'array' or jsonb_array_length(p_k) > 30 or not exists(select 1 from public.docs where path = 'wx/' || p_d) then return jsonb_build_object('ok', false); end if;
  perform pg_advisory_xact_lock(hashtext('wxs' || p_d));
  select data into d from public.docs where path = 'wxs/' || p_d;
  d := coalesce(d, jsonb_build_object('id', p_d, 'd', p_d, 's', '{}'::jsonb)); m := coalesce(d->'s'->me->'k', '{}'::jsonb);
  for k in select left(x,80) from jsonb_array_elements_text(p_k) x loop if not m ? k then m := m || jsonb_build_object(k, public.fnow()); end if; end loop;
  perform public.fput('wxs/' || p_d, d || jsonb_build_object('s', (d->'s') || jsonb_build_object(me, jsonb_build_object('n', (select name from public.profiles where uid = auth.uid()), 'k', m))));
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.wx_lim(jsonb,text,int), public.wx_seen(text,jsonb), public.wx_place(text), public.wx_oe(jsonb), public.wx_out(date), public.wx_places(date,jsonb), public.wx_road(jsonb,jsonb), public.wx_nm(text,text), public.wx_get(date,text,text), public.wx_read(jsonb,date,jsonb), public.wx_say(jsonb,text,jsonb,boolean,text,jsonb),
  public.wx_note(text,text,jsonb,text,bigint,int,bigint), public.wx_tr(jsonb,text,jsonb,boolean,jsonb), public.wx_ready(text,text,text), public.wx_end(date,int), public.wx_done(date,text,jsonb), public.wx_scan(timestamptz), public.wx_save(jsonb) from public, anon, authenticated;
grant execute on function public.wx_save(jsonb), public.wx_seen(text,jsonb) to authenticated;
do $$ begin
  if exists(select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'asalat-wx-scan';
    perform cron.schedule('asalat-wx-scan', '4-59/5 * * * *', 'select public.wx_scan()');
  end if;
end $$;
select 'weather ready' as result;
