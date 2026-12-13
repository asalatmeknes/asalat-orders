\set ON_ERROR_STOP 0
\pset footer off
insert into auth.users(id,email,raw_user_meta_data) values ('11111111-1111-1111-1111-111111111111','p1@x','{"name":"المدير"}');
insert into docs(path,data) values('meta/staff','{"depts":[{"id":"d1","name":"النجارة"},{"id":"d2","name":"الخياطة"}],"workers":[{"id":"w1","name":"عمر","dept":"d1","collect":true}]}');
insert into auth.users(id,email,raw_user_meta_data) values ('22222222-2222-2222-2222-222222222222','p2@x','{"name":"سعيد","phone":"0502"}'),
 ('33333333-3333-3333-3333-333333333333','p3@x','{"name":"حميد","phone":"0503","by":"mgr"}');
select 'A01 self-registration is pending' t, status='pending' ok from profiles where uid='22222222-2222-2222-2222-222222222222';
select 'A02 manager told of a self-registration, not of his own creation' t, count(*)=1 and bool_and(data->>'title'='سعيد') ok from docs where col='fnotes' and data->>'k'='newacc';
create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub',u,false) $$;
set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
do $$ begin perform public.admin_link_worker('22222222-2222-2222-2222-222222222222','dX','',''); raise notice 'A03 FAIL'; exception when others then raise notice 'A03 ok: a department is required'; end $$;
select 'A04 approve with a department' t, (public.admin_link_worker('22222222-2222-2222-2222-222222222222','d2','','')->>'ok')::bool ok;
reset role;
select 'A05 account active and linked, worker added with his department' t, p.status='active' and exists(select 1 from docs s, jsonb_array_elements(s.data->'workers') w where s.path='meta/staff' and w->>'id'=p.worker_id and w->>'dept'='d2' and w->>'name'='سعيد') ok from profiles p where uid='22222222-2222-2222-2222-222222222222';
set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select 'A06 link an account to an existing worker keeps the worker (id, permissions)' t, (public.admin_link_worker('33333333-3333-3333-3333-333333333333','d1','','w1')->>'wid')='w1' ok;
reset role;
select 'A07 one worker entry, permissions kept' t, (select count(*) from docs s, jsonb_array_elements(s.data->'workers') w where s.path='meta/staff' and w->>'id'='w1')=1 and (select (w->>'collect')::bool from docs s, jsonb_array_elements(s.data->'workers') w where s.path='meta/staff' and w->>'id'='w1') ok;
set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.admin_remove_worker('w1');
reset role;
select 'A08 remove: worker out of the list, kept in gone, account deleted' t, not exists(select 1 from docs s, jsonb_array_elements(s.data->'workers') w where s.path='meta/staff' and w->>'id'='w1') and exists(select 1 from docs s, jsonb_array_elements(s.data->'gone') w where s.path='meta/staff' and w->>'id'='w1') and (select status from profiles where uid='33333333-3333-3333-3333-333333333333')='deleted' ok;
set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select 'A09 restore brings the worker back with his department' t, (public.admin_restore_account('33333333-3333-3333-3333-333333333333')->>'ok')::bool ok;
reset role;
select 'A10 worker back (same id, permissions), account active' t, exists(select 1 from docs s, jsonb_array_elements(s.data->'workers') w where s.path='meta/staff' and w->>'id'='w1' and (w->>'collect')::bool and w->>'dept'='d1') and (select status from profiles where uid='33333333-3333-3333-3333-333333333333')='active' ok;
update profiles set status='deleted', worker_id='' where uid='22222222-2222-2222-2222-222222222222';
set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select 'A11 restore without a worker: waits for approval' t, public.admin_restore_account('22222222-2222-2222-2222-222222222222')->>'state'='pending' ok;
do $$ begin perform public.admin_link_worker('22222222-2222-2222-2222-222222222222','d2','','w1'); raise notice 'A12 FAIL'; exception when others then raise notice 'A12 ok: one account per worker'; end $$;
select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
do $$ begin perform public.admin_remove_worker('w1'); raise notice 'A13 FAIL'; exception when others then raise notice 'A13 ok: a worker cannot remove'; end $$;
