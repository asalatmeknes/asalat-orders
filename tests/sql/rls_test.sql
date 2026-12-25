\set ON_ERROR_STOP 0
\pset footer off
-- accounts (as the platform would create them)
insert into auth.users(id,email,raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111','p971501111111@x','{"name":"المدير","phone":"0501111111"}'),
 ('22222222-2222-2222-2222-222222222222','p971502222222@x','{"name":"حميد","phone":"0502222222"}'),
 ('33333333-3333-3333-3333-333333333333','p971503333333@x','{"name":"عامل جديد"}');
select 'T01 first account is manager/active' t, role='manager' and status='active' ok from profiles where uid='11111111-1111-1111-1111-111111111111';
select 'T02 later accounts are worker/pending' t, bool_and(role='worker' and status='pending') ok from profiles where uid<>'11111111-1111-1111-1111-111111111111';
create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub',u,false) $$;

set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
insert into docs(path,data) values('orders/o1','{"id":"o1","status":"saved","conf":{"at":1,"by":"hand"},"client":{"nick":"س"},"items":[]}'),('meta/settings','{"company":"أصالة"}'),('shares/s1','{"active":true,"ct":"x","assets":["a/obj1"]}');
select 'T03 manager writes docs' t, count(*)=3 ok from docs where col<>'fnotes';
select 'T04 col derived from path' t, bool_and(col=split_part(path,'/',1)) ok from docs;
select public.admin_set_profile('22222222-2222-2222-2222-222222222222','active','worker','حميد','w1');select 'T05 manager activates worker' t, status='active' ok from profiles where uid='22222222-2222-2222-2222-222222222222';
select 'T06 manager sees all profiles' t, count(*)=3 ok from profiles;
select 'T07 lease acquired' t, (acquire_lease('meta/counter','devA',3000)->>'acquired')::bool ok;
select 'T08 lease busy for another device' t, not (acquire_lease('meta/counter','devB',3000)->>'acquired')::bool ok;
select 'T09 same holder renews' t, (acquire_lease('meta/counter','devA',3000)->>'acquired')::bool ok;
insert into storage.objects(bucket_id,name) values('media','a/obj1'),('media','a/obj2');
select 'T10 manager uploads' t, count(*)=2 ok from storage.objects;
do $$ begin perform public.admin_set_profile('11111111-1111-1111-1111-111111111111','suspended','manager',null,null); raise notice 'T11 FAIL'; exception when others then raise notice 'T11 ok: manager cannot suspend himself (%)',sqlerrm; end $$;

-- worker (active): read only
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select 'T12 worker reads orders' t, count(*)=1 ok from docs where col='orders';
select 'T13 worker sees only own profile' t, count(*)=1 ok from profiles;
do $$ begin insert into docs(path,data) values('orders/o2','{}'); raise notice 'T14 FAIL'; exception when others then raise notice 'T14 ok: worker cannot create order'; end $$;
update docs set data='{"hack":1}' where path='orders/o1';
select 'T15 worker update silently blocked' t, not (data ? 'hack') ok from docs where path='orders/o1';
delete from docs where path='orders/o1';
select 'T16 worker delete blocked' t, count(*)=1 ok from docs where path='orders/o1';
insert into docs(path,data) values('users/22222222-2222-2222-2222-222222222222','{"prefs":{"font":"l"}}');
select 'T17 worker writes own prefs doc' t, count(*)=1 ok from docs where path like 'users/2222%';
do $$ begin insert into docs(path,data) values('users/11111111-1111-1111-1111-111111111111','{}'); raise notice 'T18 FAIL'; exception when others then raise notice 'T18 ok: worker cannot write other user doc'; end $$;
update profiles set role='manager' where uid='22222222-2222-2222-2222-222222222222';
select 'T19 worker cannot promote himself' t, role='worker' ok from profiles where uid='22222222-2222-2222-2222-222222222222';
do $$ begin perform public.admin_set_password('11111111-1111-1111-1111-111111111111','hacked1'); raise notice 'T20 FAIL'; exception when others then raise notice 'T20 ok: worker cannot reset passwords'; end $$;
select 'T21 worker no lease' t, not (acquire_lease('meta/x','w',3000)->>'acquired')::bool ok;
do $$ begin insert into storage.objects(bucket_id,name) values('media','w/x'); raise notice 'T22 FAIL'; exception when others then raise notice 'T22 ok: worker cannot upload'; end $$;
select 'T23 worker reads media' t, count(*)=2 ok from storage.objects;

-- pending account: nothing
select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
select 'T24 pending sees no orders' t, count(*)=0 ok from docs where col<>'shares';
select 'T25 pending sees own profile (status)' t, status='pending' ok from profiles;

-- anonymous (share page)
reset role; set role anon; select pg_temp.as_user('');
select 'T26 anon sees only shares' t, count(*)=1 and bool_and(col='shares') ok from docs;
select 'T27 anon reads only shared files' t, count(*)=1 and min(name)='a/obj1' ok from storage.objects;
select 'T28 anon login_identity works' t, true ok from (select public.login_identity('nobody@x')) q;

-- suspension cuts access immediately
reset role; set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.admin_set_profile('22222222-2222-2222-2222-222222222222','suspended','worker',null,null);
update docs set data='{"id":"o1","v":2}' where path='orders/o1';
select 'T29 manager updates (updated_by set)' t, updated_by='11111111-1111-1111-1111-111111111111' ok from docs where path='orders/o1';
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select 'T30 suspended worker sees nothing' t, count(*)=0 ok from docs where col<>'shares';
-- manager sets temp password
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.admin_set_password('22222222-2222-2222-2222-222222222222','temp123');
reset role;
select 'T31 temp password stored as bcrypt' t, encrypted_password = extensions.crypt('temp123',encrypted_password) ok from auth.users where id='22222222-2222-2222-2222-222222222222';
