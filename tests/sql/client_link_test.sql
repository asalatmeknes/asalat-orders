\set ON_ERROR_STOP 0
\pset footer off
insert into auth.users(id,email,raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111','p1@x','{"name":"المدير"}'),('22222222-2222-2222-2222-222222222222','p2@x','{"name":"عمر"}');
create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub',u,false) $$;
create function pg_temp.err(q text) returns boolean language plpgsql as $$ begin execute q; return false; exception when others then return true; end $$;
set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.admin_set_profile('22222222-2222-2222-2222-222222222222','active','worker','عمر','w1');
insert into docs(path,data) values('meta/settings','{"company":"أصالة مكناس","cPhone":"0501234567","secret":"x"}');
insert into docs(path,data) values('orders/o1', jsonb_build_object('id','o1','no',62,'status','draft','client',jsonb_build_object('nick','ابراهيم ابوظبي','phone','0522'),
  'price',18500,'notes','داخلي','items','[{"uid":"i1","type":"salon","room":"الصالة","price":9000,"stage":"ready"},{"uid":"i2","type":"curtain","room":"غرفة النوم"},{"uid":"i3","type":"other","name":"طاولة","stage":"canceled"}]'::jsonb));
select 'L01 no link for a draft' t, pg_temp.err($q$select public.admin_client_link('o1')$q$) ok;
reset role; update docs set data = data || '{"status":"saved","stage":"work"}' where path='orders/o1'; delete from docs where col='fnotes';
set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
create temp table k as select public.admin_client_link('o1')->>'token' tk;
select 'L02 21/12: manager gets a short secret token (11 characters, base64url)' t, tk ~ '^[A-Za-z0-9_-]{11}$' ok from k;
select 'L03 same link the second time' t, public.admin_client_link('o1')->>'token' = tk ok from k;
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select 'L04 a worker cannot make a link' t, pg_temp.err($q$select public.admin_client_link('o1')$q$) ok;
reset role; grant select on k to anon; set role anon; select pg_temp.as_user('');
create temp table v as select public.client_view((select tk from k)) j;
select 'L05 client sees name, number, stage, 2 products (cancelled one hidden)' t, (j->>'ok')::boolean and j->>'name'='زبوننا العزيز' and (j->>'no')::int=62 and j->>'stage'='work' and jsonb_array_length(j->'items')=2 ok from v;
select 'L06 product stages: own stage, else the order''s' t, j->'items'->0->>'stage'='ready' and j->'items'->1->>'stage'='work' ok from v;
select 'L07 nothing private: no price, notes, phone, other settings' t, j::text not like '%18500%' and j::text not like '%9000%' and j::text not like '%داخلي%' and j::text not like '%0522%' and j::text not like '%secret%' and j->>'company'='أصالة مكناس' ok from v;
select 'L08 a wrong token gives nothing' t, (public.client_view(repeat('a',64))->>'ok')::boolean = false ok;
select 'L09 anon cannot read the links table' t, pg_temp.err($q$select count(*) from public.client_links$q$) ok;
select 'L10 anon cannot make a link' t, pg_temp.err($q$select public.admin_client_link('o1')$q$) ok;
reset role;
select 'L11 the manager is told once, opening counted' t, (select count(*) from docs where col='fnotes' and data->>'k'='cview' and data->>'to'='mgr' and data->>'title'='ابراهيم ابوظبي')=1 and (select opens from client_links)=1 ok;
set role anon; select public.client_view((select tk from k)); reset role;
select 'L12 opened again soon: counted, not told again' t, (select count(*) from docs where col='fnotes' and data->>'k'='cview')=1 and (select opens from client_links)=2 ok;
update client_links set told_at = now() - interval '61 seconds';
set role anon; select public.client_view((select tk from k)); reset role;
select 'L13 after a minute: told again' t, (select count(*) from docs where col='fnotes' and data->>'k'='cview')=2 ok;
set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111'); select public.client_view((select tk from k)); reset role;
select 'L14 the manager opening it is not counted' t, (select opens from client_links)=3 and (select count(*) from docs where col='fnotes' and data->>'k'='cview')=2 ok;
set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select 'L15 info for the manager' t, (public.admin_client_link_info('o1')->>'opens')::int=3 ok;
create temp table k2 as select public.admin_client_link('o1', true)->>'token' tk;
reset role; grant select on k2 to anon; set role anon;
select 'L16 new link: the old one stops' t, (public.client_view((select tk from k))->>'ok')::boolean=false and (public.client_view((select tk from k2))->>'ok')::boolean ok;
reset role; update docs set data = jsonb_set(data,'{client,name}','"  إبراهيم محمد "') where path='orders/o1'; set role anon;
select 'L16b 19/12: greeted by the full name of the order, not the nickname' t, public.client_view((select tk from k2))->>'name'='إبراهيم محمد' ok;
reset role; insert into docs(path,data) values('clients/c9','{"id":"c9","nick":"أبو خالد","name":"إبراهيم محمد العلي"}'); update docs set data = data || '{"clientId":"c9"}' where path='orders/o1'; set role anon;
select 'L16c the client file''s full name comes first' t, public.client_view((select tk from k2))->>'name'='إبراهيم محمد العلي' ok;
reset role; update docs set data = data || jsonb_build_object('stage','done','dates',jsonb_build_object('delivered',public.fnow()-31::bigint*86400000)) where path='orders/o1';
set role anon;
select 'L17 21/12: does not stop 30 days after delivery; no 3D salon after delivery' t, (public.client_view((select tk from k2))->>'ok')::boolean and public.client_view((select tk from k2))->>'stage'='done' and public.client_view((select tk from k2))::text not like '%"g"%' ok;
reset role; set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111'); select public.admin_client_unlink('o1'); reset role;
select 'L18 the manager stops the link' t, (select count(*) from client_links)=0 ok;
-- 26/12: an order in the bin is not shown to the client; taken out of the bin, the same link shows it again
set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
create temp table k3 as select public.admin_client_link('o1', false)->>'token' tk; reset role; grant select on k3 to anon;
update docs set data = data || '{"deleted":1}' where path='orders/o1'; set role anon;
select 'L19 in the bin: gone, nothing of the order' t, public.client_view((select tk from k3))='{"ok":false,"gone":true}'::jsonb ok;
reset role; update docs set data = data - 'deleted' where path='orders/o1'; set role anon;
select 'L20 taken out of the bin: shown again' t, (public.client_view((select tk from k3))->>'ok')::boolean ok; reset role;

-- 26/12: the client agrees to the design or asks for a change
update docs set data = (data - 'stage' - 'deals') || '{"status":"saved","client":{"nick":"بو سعيد"},"items":[{"uid":"a","type":"salon","shape":"L","wood":{"A":"400","B":"300"},"cdes":{},"note":"سر","media":[{"id":"x"}]},{"uid":"b","type":"curtain"}]}' where path='orders/o1'; delete from docs where col='fnotes';
create function pg_temp.dz(ok boolean, t text) returns jsonb language sql as $$ select public.client_design((select tk from k3), public.client_view((select tk from k3))->'dz'->>'v', ok, t) $$;
set role anon;
select 'L21 he is asked; nothing answered; not confirmed' t, j->'dz' ? 'v' and not j->'dz' ? 'st' and not j->'dz' ? 'old' and not (j->>'conf')::boolean ok from (select public.client_view((select tk from k3)) j) x;
select 'L22 a change without words refused' t, pg_temp.err($q$select pg_temp.dz(false,'  ')$q$) ok;
select 'L23 another design than the one shown refused' t, pg_temp.err($q$select public.client_design((select tk from k3),'zz',true,null)$q$) ok;
select 'L24 a wrong link refused' t, pg_temp.err($q$select public.client_design('abcdefghijklm','zz',true,null)$q$) ok;
select 'L25 a change asked' t, r->'dz'->>'st'='chg' and r->'dz'->>'t'='لون أفتح' ok from (select pg_temp.dz(false,'لون أفتح') r) x;
reset role; select 'L26 the manager told; the design kept without notes or media' t, (select count(*) from docs where col='fnotes' and data->>'k'='dzno' and data->>'to'='mgr')=1 and data->'dz'->'g'='[{"shape":"L","wood":{"A":"400","B":"300"}}]' and jsonb_array_length(data->'dzh')=1 ok from docs where path='orders/o1';
update docs set data = jsonb_set(data,'{items,0,color}','"بني"') where path='orders/o1'; set role anon;
select 'L27 the design changed: asked again' t, j->'dz'->>'old'='chg' and not j->'dz' ? 'st' ok from (select public.client_view((select tk from k3)) j) x;
select 'L28 agreed' t, r->'dz'->>'st'='ok' ok from (select pg_temp.dz(true,null) r) x;
select 'L29 twice = once' t, r->'dz'->>'st'='ok' ok from (select pg_temp.dz(true,null) r) x;
reset role; select 'L30 one notice of the agreement' t, count(*)=1 ok from docs where col='fnotes' and data->>'k'='dzok';
update docs set data = data || '{"conf":{"at":1,"by":"old"}}' where path='orders/o1'; set role anon;
select 'L31 an order from before the rule: nothing changes on his page' t, j->'dz'->>'st'='ok' and not (j->>'conf')::boolean ok from (select public.client_view((select tk from k3)) j) x;
reset role; update docs set data = data || '{"conf":{"at":1,"by":"hand"}}' where path='orders/o1'; set role anon;
select 'L32 confirmed: no longer asked' t, coalesce(j->'dz','null')='null' and (j->>'conf')::boolean ok from (select public.client_view((select tk from k3)) j) x; reset role;

-- 27/12: up to three looks: he sees them, chooses one, and the order takes it
reset role; delete from docs where col='fnotes'; insert into docs(path,data) values('s3ph/pA','{"id":"pA","u":"data:image/jpeg;base64,AA"}'),('s3ph/pB','{"id":"pB","u":"data:image/jpeg;base64,BB"}'),('s3ph/pC','{"id":"pC","u":"data:image/jpeg;base64,CC"}');
update docs set data = data || '{"tmodels":[{"id":"m1","type":"arm","h":"60"}]}' where path='meta/settings';
update docs set data = (data - 'conf' - 'dz' - 'dzh') || '{"items":[{"uid":"b","type":"curtain"},{"uid":"a","type":"salon","shape":"L","wood":{"A":"400","B":"300"},"color":"بني","scu":{},"mh":{"m2":"70"},"s3f":{"A":{"id":"pA"}},"fsel":{"n":"281","ok":1},"looks":[{"id":"l1","u":"data:image/jpeg;base64,x","t":"سر","d":{"color":"بني","s3f":{"A":{"id":"pA"}},"fsel":{"n":"281"},"price":9}},{"id":"l2","u":"javascript:1","d":{"color":"أبيض","s3f":{"A":{"id":"pB"}},"fsel":{"n":"340"},"wood":{"A":"1"},"scu":{"hide":1}}}]}]}' where path='orders/o1';
set role anon;
create temp table lv as select public.client_view((select tk from k3)) j;
select 'L33 the looks, his salon place, the one shown' t, j->'items'->1->>'i'='1' and (j->'items'->1->>'li')::int=0 and jsonb_array_length(j->'items'->1->'lk')=2 and j->'items'->1->'lk'->1->'g'->>'color'='أبيض' and j->'items'->1->'lk'->1->'g'->'s3f'->'A'->>'id'='pB' and j->'items'->1->'lk'->1->'g'->'wood'->>'A'='400' ok from lv;
select 'L34 heights: the settings and this salon''s own; small cushions kept' t, j->'items'->1->'g'->'mh'='{"m1":"60","m2":"70"}' and j->'items'->1->'g' ? 'scu' ok from lv;
select 'L35 nothing private in the looks' t, j::text not like '%سر%' and j::text not like '%javascript%' and j::text not like '%fsel%' and j::text not like '%price%' ok from lv;
select 'L36 the photo of a look, not another one' t, public.client_photo((select tk from k3),'pB')->>'u' like '%BB' and public.client_photo((select tk from k3),'pC') is null ok;
-- 02/01/2027: the 3D file of an accessory: only one this order uses, only a 3D file
reset role; insert into docs(path,data) values('s3ph/gpA','{"id":"gpA","u":"{\"v\":1,\"r\":1,\"P\":[]}"}'),('s3ph/gpB','{"id":"gpB","u":"{\"v\":1,\"r\":1,\"P\":[]}"}'),('s3ph/gpC','{"id":"gpC","u":"secret"}');
create temp table ob as select data from docs where path='orders/o1';
update docs set data = jsonb_set(data,'{items,1,s3acc}','{"tb":"x1","x":{"x1":{"n":"v","g":{"id":"gpA"}},"x2":{"g":{"id":"gpC"}},"x3":{"g":{"id":"pC"}}}}') where path='orders/o1'; set role anon;
select 'L36a the 3D file of his vase' t, public.client_photo((select tk from k3),'gpA')->>'m' like '{"v":1,%' ok;
select 'L36b not one of another order' t, public.client_photo((select tk from k3),'gpB') is null ok;
select 'L36c nothing that is not a 3D file' t, public.client_photo((select tk from k3),'gpC') is null and public.client_photo((select tk from k3),'pC') is null ok;
select 'L36d nothing with a wrong link; photos as before' t, public.client_photo('abcdefghijklm','gpA') is null and public.client_photo((select tk from k3),'pB')->>'u' like '%BB' ok;
reset role; update docs set data = (select data from ob) where path='orders/o1';
update docs set data = jsonb_set(data,'{items,1,looks,1,d,s3acc}','{"x":{"x1":{"g":{"id":"gpB"}}}}') where path='orders/o1'; set role anon;
select 'L36e of one of his looks' t, public.client_photo((select tk from k3),'gpB')->>'m' is not null ok;
reset role; update docs set data = (select data from ob) where path='orders/o1'; set role anon;
select 'L37 he agrees to the second look' t, public.client_design((select tk from k3), j->'dz'->>'v', true, null, '{"1":1,"0":1,"9":0,"x":2}')->'dz'->>'st'='ok' ok from lv;
reset role; select 'L38 the order takes it, nothing else' t, i->>'color'='أبيض' and i->'s3f'->'A'->>'id'='pB' and i->'fsel'->>'n'='340' and (i->'fsel'->>'ok')::bigint>1 and not i ? 'price' and i->'wood'->>'A'='400' and i->>'look'='1' and i->>'lookId'='l2' and not i ? 'mh' and data->'items'->0='{"uid":"b","type":"curtain"}' and data->'dz'->'g'=public.order_design(data) ok from (select data, data->'items'->1 i from docs where path='orders/o1') x;
update docs set data = jsonb_set(data,'{items,1,looks,0,id}','"l9"') where path='orders/o1'; set role anon;
select 'L39 another set of looks = another version; the old page (4 arguments) still answered' t, public.client_view((select tk from k3))->'dz'->>'v' <> j->'dz'->>'v' and public.client_design(p_token=>(select tk from k3), p_v=>public.client_view((select tk from k3))->'dz'->>'v', p_ok=>false, p_t=>'x')->'dz'->>'st'='chg' ok from lv; reset role;
