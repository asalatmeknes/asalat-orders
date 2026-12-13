\set ON_ERROR_STOP 0
\pset footer off
insert into auth.users(id,email,raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111','p1@x','{"name":"المدير"}'),
 ('22222222-2222-2222-2222-222222222222','p2@x','{"name":"عمر"}'),
 ('33333333-3333-3333-3333-333333333333','p3@x','{"name":"سعيد"}');
create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub',u,false) $$;
set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.admin_set_profile('22222222-2222-2222-2222-222222222222','deleted','worker','عمر','w1');
select public.admin_set_profile('33333333-3333-3333-3333-333333333333','active','worker','سعيد','w2');
insert into docs(path,data) values('orders/o1','{"id":"o1","status":"saved","items":[]}');
do $$ begin perform public.admin_purge_account('33333333-3333-3333-3333-333333333333'); raise notice 'U01 FAIL'; exception when others then raise notice 'U01 ok: an active account cannot be purged'; end $$;
do $$ begin perform public.admin_purge_account('11111111-1111-1111-1111-111111111111'); raise notice 'U02 FAIL'; exception when others then raise notice 'U02 ok: not the manager himself'; end $$;
select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
do $$ begin perform public.admin_purge_account('22222222-2222-2222-2222-222222222222'); raise notice 'U03 FAIL'; exception when others then raise notice 'U03 ok: a worker cannot purge'; end $$;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.admin_purge_account('22222222-2222-2222-2222-222222222222');
reset role;
select 'U04 deleted account purged: login and profile gone' t, not exists(select 1 from auth.users where id='22222222-2222-2222-2222-222222222222') and not exists(select 1 from public.profiles where uid='22222222-2222-2222-2222-222222222222') ok;
select 'U05 orders untouched, other accounts untouched' t, exists(select 1 from docs where path='orders/o1') and exists(select 1 from public.profiles where uid='33333333-3333-3333-3333-333333333333') ok;
