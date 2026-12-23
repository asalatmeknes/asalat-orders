\set ON_ERROR_STOP 0
\pset footer off
insert into auth.users(id,email,raw_user_meta_data) values ('11111111-1111-1111-1111-111111111111','p1@x','{"name":"المدير"}'),('22222222-2222-2222-2222-222222222222','p2@x','{"name":"عمر"}');
create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub',u,false) $$;
create temp table keep(k text, v jsonb); grant all on keep to authenticated;
set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.admin_set_profile('22222222-2222-2222-2222-222222222222','active','worker','عمر','w1');
insert into docs(path,data) values('orders/o1','{"id":"o1","no":25,"client":{},"items":[{"uid":"i1","type":"salon"},{"uid":"i2","type":"curtain"},{"uid":"i3","type":"salon","stage":"done"}],"status":"saved"}'),
 ('meta/staff','{"depts":[{"id":"d1","name":"النجارة","steps":{"salon":[["تقطيع"],["تجميع"],["صنفرة"]],"curtain":[]}},{"id":"d2","name":"الخياطة","steps":{"salon":[["تفصيل"]]}}],"workers":[{"id":"w1","name":"عمر","dept":"d1"}]}');
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
do $$ begin perform public.voice_dept_done('o1','["i1"]','d1'); raise notice 'V01 FAIL'; exception when others then raise notice 'V01 ok: a worker is refused'; end $$;
select 'V02 the worker marks his first step' t, (public.item_step('o1','i1',0,'e1')->>'ok')::bool ok;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
insert into keep select 'before', data from docs where path='ireps/o1';
insert into keep select 'undo', public.voice_dept_done('o1','["i1"]','d1')->'undo';
select 'V03 only the missing steps are added, the worker''s stays his' t, data->'items'->'i1'->'d1'->'s'->'0'->>'by'='w1' and (data->'items'->'i1'->'d1'->'s'->'1'->>'m')::bool and (data->'items'->'i1'->'d1'->>'done')::bool and not data->'items'->'i1' ? 'd2' ok from docs where path='ireps/o1';
select 'V04 said twice: nothing more' t, jsonb_array_length(public.voice_dept_done('o1','["i1"]','d1')->'undo')=0 ok;
select 'V05 undo' t, (public.voice_dept_undo('o1','d1',(select v from keep where k='undo'))->>'ok')::bool ok;
select 'V06 exactly as before' t, d.data->'items'=k.v->'items' ok from docs d, keep k where d.path='ireps/o1' and k.k='before';
do $$ begin perform public.voice_dept_done('o1','["i2"]','d1'); raise notice 'V07 FAIL'; exception when others then raise notice 'V07 ok: carpentry is not concerned by curtains'; end $$;
do $$ begin perform public.voice_dept_done('o1','["i1","i3"]','d1'); raise notice 'V08 FAIL'; exception when others then raise notice 'V08 ok: a delivered product is refused'; end $$;
select 'V09 and nothing was half saved' t, d.data->'items'=k.v->'items' ok from docs d, keep k where d.path='ireps/o1' and k.k='before';
reset role; set role anon;
do $$ begin perform public.voice_dept_done('o1','["i1"]','d1'); raise notice 'V10 FAIL'; exception when others then raise notice 'V10 ok: no account, refused'; end $$;
