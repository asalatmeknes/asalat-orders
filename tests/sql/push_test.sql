\set ON_ERROR_STOP 0
\pset footer off
insert into auth.users(id,email,raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111','p1@x','{"name":"المدير"}'),
 ('22222222-2222-2222-2222-222222222222','p2@x','{"name":"حميد"}'),
 ('33333333-3333-3333-3333-333333333333','p3@x','{"name":"سعيد"}');
create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub',u,false) $$;
update public.push_cfg set fn_url='https://x.supabase.co/functions/v1/push-send', secret='s3cret';
set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.admin_set_profile('22222222-2222-2222-2222-222222222222','active','worker','حميد','w1');
select public.admin_set_profile('33333333-3333-3333-3333-333333333333','active','worker','سعيد','w2');
insert into docs(path,data) values('orders/o1','{"id":"o1","no":3,"status":"saved","conf":{"at":1,"by":"hand"},"client":{"nick":"الشيخ"},"items":[{"uid":"i1"},{"uid":"i2"}],"status":"saved"}'),
 ('meta/staff','{"depts":[{"id":"d1","name":"الخياطة"},{"id":"d2","name":"النجارة"}],"workers":[{"id":"w1","name":"حميد","dept":"d1"},{"id":"w2","name":"سعيد","dept":"d2"}]}');
select 'P01 sheet to the sewing dept = assignment for w1' t, public.order_notify('o1','sheet','["d:d1"]','["i1"]','e1')->>'kind'='oassign' ok;
select 'P02 same order, same dept again = sheet updated' t, public.order_notify('o1','sheet','["d:d1"]','["i1"]','e2')->>'kind'='osheet' ok;
select 'P03 resent request counted once' t, (public.order_notify('o1','sheet','["d:d1"]','["i1"]','e2')->>'dup')::bool ok;
select 'P04 edit of product i2 does not reach w1 (his sheet is for i1)' t, (public.order_notify('o1','edit',null,'["i2"]','e3')->>'sent')::int=0 ok;
select 'P05 edit of i1 reaches w1' t, (public.order_notify('o1','edit',null,'["i1"]','e4')->>'sent')::int=1 ok;
select 'P06 pause reaches only workers of this order' t, (public.order_notify('o1','pause',null,null,'e5')->>'sent')::int=1 ok;
select 'P07 recording for everyone = everyone on this order' t, (public.order_notify('o1','rec','["all"]',null,'e6')->>'sent')::int=1 ok;
select 'P08 recording for the carpentry dept reaches w2' t, (public.order_notify('o1','rec','["d:d2"]',null,'e7')->>'sent')::int=1 ok;
select 'P09 manager backup failure reaches his own devices' t, (public.notify_me('backup','تعذّر رفع النسخة','e8')->>'ok')::bool ok;
reset role;
select 'P10 every new notification calls the Edge Function once, with the secret' t, (select count(*) from net.calls)=(select count(*) from docs where col='fnotes' and data->>'k'<>'newacc') and bool_and(headers->>'x-push-secret'='s3cret') ok from net.calls;
select 'P11 no money / details in the call (path only)' t, bool_and(body ? 'path' and not body ? 'data') ok from net.calls;
set role authenticated;
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
do $$ begin perform public.order_notify('o1','pause',null,null,'x'); raise notice 'P12 FAIL'; exception when others then raise notice 'P12 ok: worker cannot send order notifications'; end $$;
do $$ begin perform public.notify_me('backup','x','y'); raise notice 'P13 FAIL'; exception when others then raise notice 'P13 ok: backup kind is the manager''s'; end $$;
select 'P14 worker sees his notifications' t, count(*)=5 ok from docs where col='fnotes';
select public.push_sub('https://push.example/w1-phone','kP','kA','iPhone');
select public.push_sub('https://push.example/w1-pc','kP','kA','PC');
select 'P15 worker registers two devices' t, count(*)=2 ok from push_subs;
do $$ begin insert into push_subs(endpoint,uid,p256dh,auth) values('https://x','11111111-1111-1111-1111-111111111111','a','b'); raise notice 'P16 FAIL'; exception when others then raise notice 'P16 ok: no direct writes to devices'; end $$;
do $$ begin perform 1 from push_cfg; raise notice 'P17 FAIL'; exception when others then raise notice 'P17 ok: keys table unreadable'; end $$;
do $$ begin perform public.push_targets('s3cret','fnotes/x'); raise notice 'P18 FAIL'; exception when others then raise notice 'P18 ok: targets only for the server'; end $$;
select public.fnotes_seen((select jsonb_agg(split_part(path,'/',2)) from docs where col='fnotes'));
select 'P19 marked read, kept in the history' t, count(*)=5 and bool_and((data->>'read')::bool) ok from docs where col='fnotes';
select public.notify_me('test','تجربة','t1');
select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
select 'P20 w2 sees none of w1''s notifications' t, count(*)=0 ok from docs where col='fnotes' and data->>'to'='22222222-2222-2222-2222-222222222222';
select 'P21 w2 cannot see w1 devices' t, count(*)=0 ok from push_subs;
reset role;
select 'P22 targets: w1 devices for a w1 notification' t, jsonb_array_length(public.push_targets('s3cret',(select path from docs where col='fnotes' and data->>'k'='test' limit 1))->'subs')=2 ok;
insert into docs(path,data) values('users/22222222-2222-2222-2222-222222222222','{"pushOff":["test"]}') on conflict (path) do update set data=docs.data||'{"pushOff":["test"]}';
select 'P23a a worker''s own old choice no longer decides' t, jsonb_array_length(public.push_targets('s3cret',(select path from docs where col='fnotes' and data->>'k'='test' limit 1))->'subs')=2 ok;
update docs set data=jsonb_set(data,'{workers,0,pushOff}','["test"]') where path='meta/staff';
select 'P23 kinds the manager switched off for this worker are not pushed' t, jsonb_array_length(public.push_targets('s3cret',(select path from docs where col='fnotes' and data->>'k'='test' limit 1))->'subs')=0 ok;
select 'P24 manager notifications go to every manager device' t, public.push_targets('s3cret',(select path from docs where col='fnotes' and data->>'to' like '1111%' limit 1)) ? 'subs' ok;
do $$ begin perform public.push_targets('wrong',(select path from docs where col='fnotes' limit 1)); raise notice 'P25 FAIL'; exception when others then raise notice 'P25 ok: wrong secret refused'; end $$;
select public.push_done('s3cret','["https://push.example/w1-pc"]','["https://push.example/w1-phone"]');
select 'P26 expired device removed, working one stamped' t, (select count(*) from push_subs)=1 and (select last_ok is not null from push_subs) ok;
-- follow-ups
set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.follow_save('fa1','{"order":"o1","type":"repair","title":"إصلاح","worker":"w1","status":"wait","due":"2026-01-01","dev":"A"}',null,0);
select public.follow_act('fa1','note',null,'استعمل القماش الأخضر',null,'n1');
reset role;
select 'P27 manager reply on a follow-up reaches the worker' t, count(*)=1 ok from docs where col='fnotes' and data->>'k'='reply' and data->>'to'='22222222-2222-2222-2222-222222222222';
select 'P28 late scan: once a day' t, public.follow_late_scan()=1 and public.follow_late_scan()=0 ok;
select 'P29 late reaches manager and worker' t, count(*)=2 ok from docs where col='fnotes' and data->>'k'='late';
-- history: a test notification goes once seen; read ones stay a week
set role authenticated; select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select public.fnotes_seen((select jsonb_agg(split_part(path,'/',2)) from docs where col='fnotes' and data->>'k'='test'));
reset role;
select 'P30 test notification removed once seen' t, count(*)=0 ok from docs where col='fnotes' and data->>'k'='test' and data->>'to'='22222222-2222-2222-2222-222222222222';
update docs set data=data||jsonb_build_object('at',public.fnow()-8*864e5::bigint,'read',true) where col='fnotes' and data->>'k'='reply';
update docs set data=data||jsonb_build_object('at',public.fnow()-6*864e5::bigint,'read',true) where col='fnotes' and data->>'k'='late';
select public.follow_late_scan();
select 'P31 read after a week removed, younger kept' t, (select count(*) from docs where col='fnotes' and data->>'k'='reply')=0 and (select count(*) from docs where col='fnotes' and data->>'k'='late')=2 ok;
