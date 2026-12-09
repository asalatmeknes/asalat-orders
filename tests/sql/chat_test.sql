\set ON_ERROR_STOP 0
\pset footer off
insert into auth.users(id,email,raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111','p1@x','{"name":"المدير"}'),
 ('22222222-2222-2222-2222-222222222222','p2@x','{"name":"عمر"}'),
 ('33333333-3333-3333-3333-333333333333','p3@x','{"name":"عبد الله"}'),
 ('44444444-4444-4444-4444-444444444444','p4@x','{"name":"جمال"}');
create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub',u,false) $$;
set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.admin_set_profile('22222222-2222-2222-2222-222222222222','active','worker','عمر','w1');
select public.admin_set_profile('33333333-3333-3333-3333-333333333333','active','worker','عبد الله','w2');
select public.admin_set_profile('44444444-4444-4444-4444-444444444444','active','worker','جمال','w3');
insert into docs(path,data) values('orders/o1','{"id":"o1","no":5,"client":{"nick":"اب منصور"},"items":[{"uid":"i1"}],"status":"saved","stage":"work"}'),
 ('orders/o2','{"id":"o2","no":6,"client":{"nick":"س"},"items":[],"status":"saved","stage":"done"}'),
 ('meta/staff','{"depts":[{"id":"d1","name":"النجارة"},{"id":"d2","name":"الخياطة"}],"workers":[{"id":"w1","name":"عمر","dept":"d1"},{"id":"w2","name":"عبد الله","dept":"d2"},{"id":"w3","name":"جمال","dept":"d2"}]}');
select 'Q01 manager writes to everyone' t, (public.chat_send('mA000001','o1','all','text','التسليم قبل الجمعة',null)->>'ok')::bool ok;
select 'Q02 to the sewing department' t, (public.chat_send('mA000002','o1','d:d2','text','القماش الرمادي',null)->>'ok')::bool ok;
select 'Q03 to Omar only' t, (public.chat_send('mA000003','o1','w:w1','text','انتبه للزاوية B',null)->>'ok')::bool ok;
select 'Q04 resent message counted once' t, (public.chat_send('mA000003','o1','w:w1','text','انتبه للزاوية B',null)->>'dup')::bool ok;
do $$ begin perform public.chat_send('mA000004','o1','d:zz','text','x',null); raise notice 'Q05 FAIL'; exception when others then raise notice 'Q05 ok: unknown department refused'; end $$;
do $$ begin perform public.chat_send('mA000005','o2','all','text','x',null); raise notice 'Q06 FAIL'; exception when others then raise notice 'Q06 ok: delivered order is closed'; end $$;
do $$ begin perform public.chat_send('mA000006','o1','all','text','   ',null); raise notice 'Q07 FAIL'; exception when others then raise notice 'Q07 ok: empty message refused'; end $$;
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select 'Q08 Omar sees: everyone + his own message (2)' t, count(*)=2 ok from docs where col='chats';
select 'Q09 a worker''s message goes to the manager only' t, public.chat_send('mB000001','o1','all','text','الخشب جاهز غداً',null)->>'to'='mgr' ok;
do $$ begin insert into docs(path,data) values('chats/zz000001','{"to":"all"}'); raise notice 'Q10 FAIL'; exception when others then raise notice 'Q10 ok: no direct writes'; end $$;
select pg_temp.as_user('44444444-4444-4444-4444-444444444444');
select 'Q11 Jamal (sewing) sees everyone + sewing, not Omar''s (2)' t, count(*)=2 and bool_and(data->>'to' in ('all','d:d2')) ok from docs where col='chats';
select 'Q12 Jamal has one notification for this order, counter 2' t, count(*)=1 and max((data->>'cnt')::int)=2 ok from docs where col='fnotes' and data->>'k'='chat';
select public.chat_presence('o1', true);
select 'Q13 opening the chat clears his notification' t, count(*)=0 ok from docs where col='fnotes' and data->>'k'='chat';
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.chat_send('mA000007','o1','all','text','رسالة والمحادثة مفتوحة عند جمال',null);
select pg_temp.as_user('44444444-4444-4444-4444-444444444444');
select 'Q14 no notification while his chat is open' t, count(*)=0 ok from docs where col='fnotes' and data->>'k'='chat';
select public.chat_presence('o1', false);
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.chat_send('mA000008','o1','all','image','',jsonb_build_object('id','m1','kind','image','parts',jsonb_build_array('f/1')));
select 'Q15 manager sees all messages (6)' t, count(*)=6 ok from docs where col='chats';
select 'Q16 manager notified of Omar''s message (no text on the notification)' t, count(*)=1 and bool_and(not (data ? 'text') and data->>'title'='') ok from docs where col='fnotes' and data->>'k'='chat' and data->>'to'='11111111-1111-1111-1111-111111111111';
select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
select 'Q17 Abdallah: counter counts every message (4)' t, max((data->>'cnt')::int)=4 ok from docs where col='fnotes' and data->>'k'='chat';
do $$ begin delete from docs where path='chats/mA000001'; if found then raise notice 'Q18 FAIL'; else raise notice 'Q18 ok: worker cannot delete'; end if; end $$;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
delete from docs where path='chats/mA000001';
select 'Q19 manager can delete (monthly cleanup)' t, not exists(select 1 from docs where path='chats/mA000001') ok;
