\set ON_ERROR_STOP 0
\pset footer off
insert into auth.users(id,email,raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111','p1@x','{"name":"المدير"}'),
 ('22222222-2222-2222-2222-222222222222','p2@x','{"name":"عمر"}');
create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub',u,false) $$;
set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.admin_set_profile('22222222-2222-2222-2222-222222222222','active','worker','عمر','w1');
insert into docs(path,data) values('orders/o1','{"id":"o1","status":"saved","conf":{"at":1,"by":"old"},"items":[]}'),('orders/o2','{"id":"o2","status":"draft","items":[]}'),('orders/o3','{"id":"o3","items":[]}'),('orders/o4','{"id":"o4","status":"canceled","conf":{"at":1,"by":"hand"},"items":[]}');
select 'D01 manager sees every order' t, count(*)=4 ok from docs where col='orders';
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select 'D02 worker sees approved and cancelled only' t, string_agg(path,',' order by path)='orders/o1,orders/o4' ok from docs where col='orders';
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
update docs set data=jsonb_set(data,'{status}','"saved"') where path='orders/o2';
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select 'D04 recorded but not confirmed: still hidden' t, count(*)=0 ok from docs where path='orders/o2';
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select 'D04a and no notice about it' t, public.order_notify('o2','rec','["all"]','[]','e1')->>'kind'='hidden' ok;
update docs set data=data||'{"conf":{"at":1,"by":"hand"}}' where path='orders/o2';
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select 'D04b confirmed: it reaches the worker' t, count(*)=1 ok from docs where path='orders/o2';
select pg_temp.as_user('11111111-1111-1111-1111-111111111111'); update docs set data=(data-'conf')||'{"stage":"work"}' where path='orders/o2'; select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select 'D04c in progress = confirmed' t, count(*)=1 ok from docs where path='orders/o2';
reset role; select set_config('request.jwt.claim.sub','',false); set role anon;
select 'D05 anonymous sees no order' t, count(*)=0 ok from docs where col='orders';
