\set ON_ERROR_STOP 0
\pset footer off
insert into auth.users(id,email,raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111','p1@x','{"name":"المدير"}'),('22222222-2222-2222-2222-222222222222','p2@x','{"name":"عمر"}'),
 ('33333333-3333-3333-3333-333333333333','p3@x','{"name":"فاطمة"}'),('44444444-4444-4444-4444-444444444444','p4@x','{"name":"حميد"}');
create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub',u,false) $$;
set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.admin_set_profile('22222222-2222-2222-2222-222222222222','active','worker','عمر','w1');
select public.admin_set_profile('33333333-3333-3333-3333-333333333333','active','worker','فاطمة','w2');
select public.admin_set_profile('44444444-4444-4444-4444-444444444444','active','worker','حميد','w3');
insert into docs(path,data) values('meta/staff','{"depts":[{"id":"d1","name":"النجارة","steps":{"salon":[["a"]],"curtain":[]}},{"id":"d2","name":"الخياطة"},{"id":"d3","name":"مساعد"}],"workers":[{"id":"w1","dept":"d1"},{"id":"w2","dept":"d2"},{"id":"w3","dept":"d3"}]}');
delete from docs where col='fnotes';
insert into docs(path,data) values('orders/o1', jsonb_build_object('id','o1','no',5,'status','draft','items','[{"uid":"i1","type":"curtain"}]'::jsonb));
select 'B01 a draft tells nobody' t, count(*)=0 ok from docs where col='fnotes';
update docs set data = data || jsonb_build_object('status','saved','dates',jsonb_build_object('approved',1000)) where path='orders/o1';
select 'B01a recorded, not confirmed: tells nobody' t, count(*)=0 ok from docs where col='fnotes';
update docs set data = data || jsonb_build_object('conf',jsonb_build_object('at',public.fnow(),'by','hand')) where path='orders/o1';
reset role;
select 'B02 approved curtain: sewing told, not carpentry (no curtain steps), not helpers' t, string_agg(data->>'to',',')='33333333-3333-3333-3333-333333333333' and bool_and(data->>'k'='oassign') ok from docs where col='fnotes';
select 'B03 sewing is now the order audience' t, exists(select 1 from order_aud where order_id='o1' and aud='d:d2') ok;
set role authenticated; update docs set data = data || '{"note":"x"}' where path='orders/o1'; reset role;
select 'B04 a later save does not tell again' t, count(*)=1 ok from docs where col='fnotes';
set role authenticated; insert into docs(path,data) values('orders/o2', jsonb_build_object('id','o2','status','saved','conf',jsonb_build_object('at',public.fnow(),'by','hand'),'dates',jsonb_build_object('approved',public.fnow()),'items','[{"uid":"i1","type":"salon"}]'::jsonb));
reset role;
select 'B05 approved salon: carpentry and sewing told, not helpers' t, (select count(*) from docs where col='fnotes' and data->>'oid'='o2')=2 and not exists(select 1 from docs where col='fnotes' and data->>'to'='44444444-4444-4444-4444-444444444444') ok;
set role authenticated; insert into docs(path,data) values('orders/o3', jsonb_build_object('id','o3','status','saved','conf',jsonb_build_object('at',1000,'by','old'),'dates',jsonb_build_object('approved',1000),'items','[{"uid":"i1","type":"salon"}]'::jsonb));
reset role;
select 'B06 an old order (restored backup) tells nobody' t, count(*)=0 ok from docs where col='fnotes' and data->>'oid'='o3';

set role authenticated; update docs set data = data - 'conf' where path='orders/o2'; reset role;
select 'B07 the confirmation taken back: its notices are gone, the others stay' t, count(*) filter (where data->>'oid'='o2')=0 and count(*) filter (where data->>'oid'='o1')=1 ok from docs where col='fnotes';
