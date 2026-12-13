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
select 'L02 manager gets a long secret token' t, length(tk)=64 ok from k;
select 'L03 same link the second time' t, public.admin_client_link('o1')->>'token' = tk ok from k;
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select 'L04 a worker cannot make a link' t, pg_temp.err($q$select public.admin_client_link('o1')$q$) ok;
reset role; grant select on k to anon; set role anon; select pg_temp.as_user('');
create temp table v as select public.client_view((select tk from k)) j;
select 'L05 client sees name, number, stage, 2 products (cancelled one hidden)' t, (j->>'ok')::boolean and j->>'name'='ابراهيم ابوظبي' and (j->>'no')::int=62 and j->>'stage'='work' and jsonb_array_length(j->'items')=2 ok from v;
select 'L06 product stages: own stage, else the order''s' t, j->'items'->0->>'stage'='ready' and j->'items'->1->>'stage'='work' ok from v;
select 'L07 nothing private: no price, notes, phone, other settings' t, j::text not like '%18500%' and j::text not like '%9000%' and j::text not like '%داخلي%' and j::text not like '%0522%' and j::text not like '%secret%' and j->>'company'='أصالة مكناس' ok from v;
select 'L08 a wrong token gives nothing' t, (public.client_view(repeat('a',64))->>'ok')::boolean = false ok;
select 'L09 anon cannot read the links table' t, pg_temp.err($q$select count(*) from public.client_links$q$) ok;
select 'L10 anon cannot make a link' t, pg_temp.err($q$select public.admin_client_link('o1')$q$) ok;
reset role;
select 'L11 the manager is told once, opening counted' t, (select count(*) from docs where col='fnotes' and data->>'k'='cview' and data->>'to'='mgr' and data->>'title'='ابراهيم ابوظبي')=1 and (select opens from client_links)=1 ok;
set role anon; select public.client_view((select tk from k)); reset role;
select 'L12 opened again soon: counted, not told again' t, (select count(*) from docs where col='fnotes' and data->>'k'='cview')=1 and (select opens from client_links)=2 ok;
update client_links set told_at = now() - interval '31 minutes';
set role anon; select public.client_view((select tk from k)); reset role;
select 'L13 after 30 minutes: told again' t, (select count(*) from docs where col='fnotes' and data->>'k'='cview')=2 ok;
set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111'); select public.client_view((select tk from k)); reset role;
select 'L14 the manager opening it is not counted' t, (select opens from client_links)=3 and (select count(*) from docs where col='fnotes' and data->>'k'='cview')=2 ok;
set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select 'L15 info for the manager' t, (public.admin_client_link_info('o1')->>'opens')::int=3 ok;
create temp table k2 as select public.admin_client_link('o1', true)->>'token' tk;
reset role; grant select on k2 to anon; set role anon;
select 'L16 new link: the old one stops' t, (public.client_view((select tk from k))->>'ok')::boolean=false and (public.client_view((select tk from k2))->>'ok')::boolean ok;
reset role; update docs set data = data || jsonb_build_object('stage','done','dates',jsonb_build_object('delivered',public.fnow()-31::bigint*86400000)) where path='orders/o1';
set role anon;
select 'L17 stops 30 days after delivery' t, (public.client_view((select tk from k2))->>'expired')::boolean ok;
reset role; set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111'); select public.admin_client_unlink('o1'); reset role;
select 'L18 the manager stops the link' t, (select count(*) from client_links)=0 ok;
