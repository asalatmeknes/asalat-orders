\set ON_ERROR_STOP 0
\pset footer off
insert into auth.users(id,email,raw_user_meta_data) values ('11111111-1111-1111-1111-111111111111','p1@x','{"name":"المدير"}'),('22222222-2222-2222-2222-222222222222','p2@x','{"name":"عمر"}');
create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub',u,false) $$;
set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.admin_set_profile('22222222-2222-2222-2222-222222222222','active','worker','عمر','w1');
insert into docs(path,data) values('orders/o1','{"id":"o1","no":7,"client":{"nick":"x"},"items":[{"uid":"i1","type":"salon"},{"uid":"i2","type":"box"},{"uid":"i3","type":"salon"}],"status":"saved"}'),
 ('meta/staff','{"depts":[{"id":"d1","name":"A","cinfo":{"a":1},"steps":{"salon":[["a"],["b"],["c"]],"other":[["a"],["b"]],"curtain":[]}},{"id":"d2","name":"B"}],"workers":[{"id":"w1","name":"عمر","dept":"d1"}]}');
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select public.item_step('o1','i1',0,'e1'),public.item_step('o1','i1',1,'e2'),public.item_step('o1','i2',0,'e3');
select public.item_step('o1','i3',0,'e4'),public.item_step('o1','i3',1,'e5'),public.item_step('o1','i3',2,'e6');
do $$ begin perform public.dept_steps_save('d1','{}','{}','{}'); raise notice 'O01 FAIL'; exception when others then raise notice 'O01 ok: a worker may not (%)', sqlerrm; end $$;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
do $$ begin perform public.dept_steps_save('d1','{"salon":[["z"]]}','{}','{}'); raise notice 'O02 FAIL'; exception when others then raise notice 'O02 ok: refused when the steps changed meanwhile (%)', sqlerrm; end $$;
create temp table t0 as select data->'items'->'i1'->'_t' t from docs where path='ireps/o1';
-- b and c change places
select 'O03 saved, one order touched' t, public.dept_steps_save('d1','{"salon":[["a"],["b"],["c"]],"other":[["a"],["b"]],"curtain":[]}','{"salon":[["a"],["c"],["b"]],"other":[["a"],["b"]],"curtain":[]}','{"salon":{"0":0,"1":2,"2":1}}')->>'orders'='1' ok;
select 'O04 the marks moved with their steps' t, data#>>'{items,i1,d1,s,0,n}'='a' and data#>>'{items,i1,d1,s,2,n}'='b' and not (data#>'{items,i1,d1,s}' ? '1') ok from docs where path='ireps/o1';
select 'O05 another kind untouched' t, data#>'{items,i2,d1,s}' ? '0' ok from docs where path='ireps/o1';
select 'O06 finished stays finished' t, (data#>>'{items,i3,d1,done}')::bool and data#>>'{items,i3,d1,s,1,n}'='c' ok from docs where path='ireps/o1';
select 'O07 the status time is not moved' t, data->'items'->'i1'->'_t'=(select t from t0) ok from docs where path='ireps/o1';
select 'O08 staff: the rest is kept' t, data#>'{depts,0,cinfo}'='{"a":1}' and data#>>'{depts,1,id}'='d2' and jsonb_array_length(data->'workers')=1 and data#>>'{depts,0,steps,salon,1,0}'='c' ok from docs where path='meta/staff';
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select 'O09 the worker goes on with the missing step' t, (public.item_step('o1','i1',1,'e7')->>'done')::bool ok;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select 'O10 a deleted step takes its mark away' t, (public.dept_steps_save('d1',(select data#>'{depts,0,steps}' from docs where path='meta/staff'),'{"salon":[["c"],["b"]],"other":[["a"],["b"]],"curtain":[]}','{"salon":{"1":0,"2":1}}')->>'ok')::bool ok;
select 'O11 …and the others follow' t, data#>>'{items,i1,d1,s,0,n}'='c' and data#>>'{items,i1,d1,s,1,n}'='b' and not (data#>'{items,i1,d1,s}' ? '2') ok from docs where path='ireps/o1';
