\set ON_ERROR_STOP 0
\pset footer off
insert into auth.users(id,email,raw_user_meta_data) values ('11111111-1111-1111-1111-111111111111','p1@x','{"name":"المدير"}'),('22222222-2222-2222-2222-222222222222','p2@x','{"name":"سعيد"}'),('33333333-3333-3333-3333-333333333333','p3@x','{"name":"أبيبي"}');
create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub',u,false) $$;
create function pg_temp.bad(n text, q text) returns void language plpgsql as $$ begin execute q; raise notice '% | f (accepted)', n; exception when others then raise notice '% | t', n; end $$;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
update public.profiles set status='active', worker_id='w'||left(uid::text,1) where role='worker';
-- a forecast of the service: hourly, in UTC. wind in m/s
create function pg_temp.fc(day date, js jsonb) returns text language sql as $$
  select jsonb_build_object('properties', jsonb_build_object('timeseries', jsonb_agg(jsonb_build_object('time', to_char((day + make_interval(hours => h)) at time zone 'Asia/Dubai' at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    'data', jsonb_build_object('instant', jsonb_build_object('details', jsonb_build_object('air_temperature', case when js ? 'heat' and h between 11 and 15 then (js->>'heat')::numeric else 27 end, 'wind_speed', case when js ? 'wind' and h between 13 and 16 then (js->>'wind')::numeric else 3 end, 'fog_area_fraction', case when js ? 'fog' and h between 5 and 8 then 90 else 0 end)),
      'next_1_hours', jsonb_build_object('details', jsonb_build_object('precipitation_amount', case when js ? 'rain' and h between 8 and 9 then (js->>'rain')::numeric else 0 end)))))))::text from generate_series(0,30) h $$;
create function pg_temp.ans(day date, js jsonb, st int default 200) returns void language sql as $$ insert into net._http_response(id,status_code,content) select r.req, st, pg_temp.fc(day, js) from public.wx_run r where r.res is null and not exists(select 1 from net._http_response x where x.id = r.req) $$;
\set day '''2027-01-05'''
\set nt '''2027-01-04 21:04+04'''
\set cfg '''{"on":true,"fc":"دبي","to":"out","hh":21,"am":true,"ok":false,"L":{"wind":40,"rain":1,"heat":43},"T":{"rain":{"ar":"أدخلوا الأغراض","en":"Bring things in","am":"አስገቡ"},"wind":{"ar":"ثبّتوا"},"fog":{"ar":"ض"},"heat":{"ar":"ح"}}}'''
select 'X01 not switched on: nothing', public.wx_scan(:nt)=0;
select 'X02 saved', public.wx_save(:cfg)->>'ok'='true';
select pg_temp.bad('X03 an unknown place', $q$select public.wx_save('{"fc":"مكناس","to":"all","hh":21,"L":{"wind":40,"rain":1,"heat":43}}')$q$);
select 'X04 too early', public.wx_scan('2027-01-04 20:59+04')=0;
insert into public.docs(path,data) values ('clients/c1','{"id":"c1","emirate":"أبوظبي"}'),('orders/o1','{"id":"o1","status":"saved","stage":"ready","clientId":"c1","client":{"emirate":"عجمان"},"dlv":{"d":"2027-01-05","w":["w2"]}}'),
  ('orders/o2','{"id":"o2","status":"saved","stage":"done","client":{"emirate":"الفجيرة"},"dlv":{"d":"2027-01-05"}}'),('orders/o3','{"id":"o3","status":"saved","stage":"ready","client":{"emirate":"الشارقة"},"dlv":{"d":"2027-01-06"}}');
select public.wx_scan(:nt) as x \gset
select 'X05 the workshop, and the emirate of the delivery only', :x=2 and (select string_agg(e,',' order by e) from public.wx_run)='@,أبوظبي';
select 'X06 it says who asks, 4 decimals', bool_and(headers->>'User-Agent' like 'AsalatMeknes%' and body->>'lat' ~ '^\d+\.\d{1,4}$') from net.calls where url like '%api.met.no%';
select 'X07 not asked twice', public.wx_scan(:nt)=0 and (select count(*) from net.calls where url like '%api.met.no%')=2 and (select count(*) from public.docs where path='wx/2027-01-05')=0;
insert into net._http_response(id,status_code,content) select req,200,pg_temp.fc(:day,case when e='@' then '{"rain":3}'::jsonb else '{"wind":15}'::jsonb end) from public.wx_run;
select public.wx_scan(:nt) as x \gset
select 'X08 the day is written', data->'p'->0->>'e'='دبي' and data->'p'->0->'al'='[{"a":8,"b":10,"k":"rain","l":1}]' and data->'p'->1->'al'='[{"a":13,"b":17,"k":"wind","l":1}]' and (data->'p'->1->>'wind')='54' from public.docs where path='wx/2027-01-05';
select 'X09 the manager: both', count(*)=2 from public.docs where col='fnotes' and data->>'to'='mgr' and data->>'k'='wx';
select 'X10 who goes there: both. The other: the workshop only', (select count(*) from public.docs where col='fnotes' and data->>'to' like '2222%')=2 and (select count(*) from public.docs where col='fnotes' and data->>'to' like '3333%')=1;
select 'X11 the words', data->>'title'='مطر غداً في دبي من 08:00 إلى 10:00. أدخلوا الأغراض' and data->'tr'->>'en'='Rain tomorrow in Dubai, 08:00 to 10:00. Bring things in' from public.docs where col='fnotes' and data->>'to' like '3333%';
select 'X12 once', public.wx_scan(:nt)=0 and (select count(*) from public.docs where col='fnotes' and data->>'k'='wx')=5;
select 'X13 the morning: asked again', public.wx_scan('2027-01-05 06:04+04')=2;
insert into net._http_response(id,status_code,content) select req,200,pg_temp.fc(:day,case when e='@' then '{"rain":3}'::jsonb else '{}'::jsonb end) from public.wx_run where k='m';
select public.wx_scan('2027-01-05 06:09+04') as x \gset
select 'X14 what is over is not said again', (select count(*) from public.docs where col='fnotes' and data->>'title' like '%اليوم%')=3 and (select data->'p'->1->'al' from public.docs where path='wx/2027-01-05')='[]';
delete from public.docs where col='fnotes'; select public.wx_save((:cfg)::jsonb||'{"to":"all","ok":true}') as x \gset
select 'X15 the next evening', public.wx_scan('2027-01-05 21:04+04')=2;
select pg_temp.ans('2027-01-06','{}'); select public.wx_scan('2027-01-05 21:09+04') as x \gset
select 'X16 normal weather: said, since he asked for it', count(*)=3 and bool_and(data->>'title'='طقس الغد عادي.') from public.docs where col='fnotes';
delete from public.docs where col='fnotes'; select public.wx_scan('2027-01-06 21:04+04') as x \gset
select pg_temp.ans('2027-01-07','{}',500); select public.wx_scan('2027-01-06 21:09+04') as x \gset
select 'X17 no answer: asked again', tries=2 from public.wx_run where d='2027-01-07';
select pg_temp.ans('2027-01-07','{}',500); select public.wx_scan('2027-01-06 21:14+04') as x \gset
select pg_temp.ans('2027-01-07','{}',500); select public.wx_scan('2027-01-06 21:19+04') as x \gset
select 'X18 three times, then the manager is told; never «normal»', count(*)=1 and bool_and(data->>'to'='mgr' and data->>'title' like 'تعذّر%') from public.docs where col='fnotes';
select 'X19 heat and fog', public.wx_read(pg_temp.fc('2027-01-08','{"heat":46,"fog":1}')::jsonb,'2027-01-08','{"wind":40,"rain":1,"heat":43}')->'al'='[{"a":5,"b":9,"k":"fog","l":1},{"a":11,"b":16,"k":"heat","l":1}]';
select 'X20 an answer without the day is an error', public.wx_read(pg_temp.fc('2027-01-08','{}')::jsonb,'2027-01-20','{"wind":40,"rain":1,"heat":43}')='{"err": true}';
select pg_temp.bad('X25 a place outside the country', $q$select public.wx_save('{"fc":"دبي","ll":[33.9,-5.5],"to":"all","hh":21,"L":{"wind":40,"rain":1,"heat":43}}')$q$);
select public.wx_save((:cfg)::jsonb||'{"ll":[25.123456,55.234567]}') as x \gset
select public.wx_get('2027-01-09','n','@') as x \gset
select public.wx_get('2027-01-09','n','عجمان') as x \gset
select 'X26 the exact place of the workshop, 4 decimals; the others as before', (select string_agg(body->>'lat',',' order by id) from (select * from net.calls order by id desc limit 2) z)='25.1235,25.4052';
-- the road: the workshop in Al Dhaid, a delivery in Abu Dhabi and one in the city of Sharjah
delete from public.docs where col in ('fnotes','orders') or path='wx/2027-01-11'; delete from public.wx_run;
select public.wx_save((:cfg)::jsonb||'{"fc":"الشارقة","nm":"الذيد","ll":[25.2065,55.9637],"rt":{"أبوظبي":["الشارقة","دبي","أبوظبي","مكناس"],"مراكش":["دبي"]},"T":{"rain":{"ar":"أدخلوا الأغراض"},"road":{"ar":"غطّوا الحمولة","en":"Cover the load"}}}') as x \gset
select 'X27 the road is kept, only real places', data->'rt'='{"أبوظبي":["الشارقة","دبي"]}' or data->'rt'='{"أبوظبي":["دبي","الشارقة"]}' from public.docs where path='wx/cfg';
insert into public.docs(path,data) values ('orders/o7','{"id":"o7","status":"saved","client":{"emirate":"أبوظبي"},"dlv":{"d":"2027-01-11","w":["w2"]}}'),('orders/o8','{"id":"o8","status":"saved","client":{"emirate":"الشارقة"},"dlv":{"d":"2027-01-11","w":["w3"]}}');
select public.wx_scan('2027-01-10 21:04+04') as x \gset
select 'X28 four places: the workshop, two deliveries, Dubai on the way', :x=4 and (select string_agg(e,',' order by e collate "C") from public.wx_run)='@,أبوظبي,الشارقة,دبي';
insert into net._http_response(id,status_code,content) select req,200,pg_temp.fc('2027-01-11',case when e='دبي' then '{"rain":3,"heat":47}'::jsonb else '{}'::jsonb end) from public.wx_run;
select public.wx_scan('2027-01-10 21:09+04') as x \gset
select 'X29 rain on the way: who drives there and the manager, not the others; no heat', (select count(*) from public.docs where col='fnotes')=2 and (select count(*) from public.docs where col='fnotes' and data->>'to' like '2222%')=1;
select 'X30 the words', data->>'title'='مطر غداً في الطريق إلى أبوظبي (دبي) من 08:00 إلى 10:00. غطّوا الحمولة' and data->'tr'->>'en'='Rain tomorrow on the road to Abu Dhabi (Dubai), 08:00 to 10:00. Cover the load' from public.docs where col='fnotes' and data->>'to' like '2222%';
select 'X49 the manager: without the advice; the worker: with it', (select data->>'title' from public.docs where col='fnotes' and data->>'to'='mgr')='مطر غداً في الطريق إلى أبوظبي (دبي) من 08:00 إلى 10:00.' and (select data->>'title' like '%غطّوا الحمولة%' from public.docs where col='fnotes' and data->>'to' like '2222%');
select 'X31 the page: the workshop first, by its name; the road last', data->'p'->0->>'e'='الذيد' and data->'p'->0->'fc'='true' and data->'p'->3->'rd'='["أبوظبي"]' and data->'p'->3->'u'='["w2"]' from public.docs where path='wx/2027-01-11';
select 'X32 in the morning the road again', public.wx_scan('2027-01-11 06:04+04')=1;
insert into net._http_response(id,status_code,content) select req,200,pg_temp.fc('2027-01-11','{"rain":3}'::jsonb) from public.wx_run where k='m';
select public.wx_scan('2027-01-11 06:09+04') as x \gset
select 'X33 …still on the way', count(*)=2 from public.docs where col='fnotes' and data->>'title' like 'مطر اليوم في الطريق إلى أبوظبي (دبي)%';
-- the bell: gone when the hours of the warning are over, not before
select public.wx_scan('2027-01-11 09:59+04') as x \gset
select 'X43 still there during the warning', count(*)=2 from public.docs where col='fnotes' and data->>'title' like 'مطر اليوم%';
select public.wx_scan('2027-01-11 10:04+04') as x \gset
select 'X44 gone after it, read or not', count(*)=0 from public.docs where col='fnotes' and data->>'k'='wx';
insert into public.docs(path,data) values ('fnotes/zz','{"k":"late","to":"mgr","at":1}');
update public.docs set data=data||'{"on":false}' where path='wx/cfg';
select public.wx_note('mgr','x','{}','off',1,1,public.wx_end('2027-01-11',12)) as x \gset
select public.wx_scan('2027-01-11 12:04+04') as x \gset
select 'X45 also with the warnings off; the other notifications stay', count(*)=1 and bool_and(data->>'k'='late') from public.docs where col='fnotes';
update public.docs set data=data||'{"on":true}' where path='wx/cfg'; delete from public.docs where path='fnotes/zz';
-- yellow and red
\set lm '''{"wind":[20,40],"rain":[1,10],"heat":[40,47],"fog":2}'''
select 'X34 yellow or red', (select string_agg(x->>'k'||(x->>'l'),',' order by x->>'k') from jsonb_array_elements(public.wx_read(pg_temp.fc('2027-01-08','{"heat":46,"fog":1,"wind":15,"rain":6}')::jsonb,'2027-01-08',:lm)->'al') x)='fog2,heat1,rain2,wind2';
select 'X35 the two limits are kept', public.wx_save((:cfg)::jsonb||jsonb_build_object('L',(:lm)::jsonb))->'cfg'->'L'=(:lm)::jsonb;
select pg_temp.bad('X36 red under yellow', $q$select public.wx_save('{"fc":"دبي","to":"all","hh":21,"L":{"wind":[40,20],"rain":[1,10],"heat":[40,47]}}')$q$);
select 'X37 a red warning says so', public.wx_say('{"k":"rain","a":8,"b":10,"l":2}','دبي','{}',false,'ar',null)='مطر غزير غداً في دبي من 08:00 إلى 10:00. ';
select 'X46 Darija', public.wx_say('{"k":"rain","a":8,"b":10,"l":2}','الذيد','{"rain":{"ar":"أدخلوا الأغراض إلى المحل وغطّوا الخشب."}}',false,'ar-MA',null)='شتا قوية غدا فالذيد من 08:00 حتى 10:00. دخلو الحوايج للمحل وغطيو الخشب.';
select 'X47 Egyptian, on the road, his own words kept', public.wx_say('{"k":"wind","a":13,"b":17,"l":1}','دبي','{"road":{"ar":"كلام المدير"}}',true,'ar-EG','["أبوظبي"]')='هوا جامد النهارده في الطريق إلى أبوظبي (دبي) من 13:00 إلى 17:00. كلام المدير';
select 'X48 the notifications carry the four languages', count(*)>0 from (select public.wx_tr('{"k":"fog","a":5,"b":9,"l":1}','الذيد','{}',false,null) t) z where t ?& array['am','en','ar-MA','ar-EG'];
select public.wx_note('mgr','x','{}','kk',1,2,null) as x \gset
select 'X38 the notification has its level', data->>'lv'='2' from public.docs where path='fnotes/n'||md5('wxkkmgr');
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select public.wx_seen('2027-01-11','["الذيد|rain|1|n"]') as x \gset
select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
select public.wx_seen('2027-01-11','["الذيد|rain|1|n","دبي|rain|1|n"]') as x \gset
select 'X39 who pressed', data->'s'->'22222222-2222-2222-2222-222222222222'->>'n'='سعيد' and (select count(*) from jsonb_object_keys(data->'s'->'33333333-3333-3333-3333-333333333333'->'k'))=2 from public.docs where path='wxs/2027-01-11';
select 'X40 a day that is not there', public.wx_seen('2030-01-01','["a"]')->>'ok'='false';
select pg_temp.as_user('22222222-2222-2222-2222-222222222222'); set role authenticated;
select 'X21 a worker reads the weather', count(*)>0 from public.docs where col='wx';
select pg_temp.bad('X22 …does not change it', $q$select public.wx_save('{"fc":"دبي","to":"all","hh":21,"L":{"wind":40,"rain":1,"heat":43}}')$q$);
select pg_temp.bad('X23 …nor write a day', $q$insert into public.docs(path,data) values ('wx/2027-02-01','{}')$q$);
select pg_temp.bad('X24 …nor run it', $q$select public.wx_scan()$q$);
select 'X41 a worker does not read who pressed', count(*)=0 from public.docs where col='wxs';
select pg_temp.bad('X42 …nor write it', $q$insert into public.docs(path,data) values ('wxs/2027-02-01','{}')$q$);
