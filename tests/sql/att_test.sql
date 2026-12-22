\set ON_ERROR_STOP 0
\pset footer off
insert into auth.users(id,email,raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111','p1@x','{"name":"المدير"}'),
 ('22222222-2222-2222-2222-222222222222','p2@x','{"name":"عمر"}'),
 ('33333333-3333-3333-3333-333333333333','p3@x','{"name":"عبد الله"}'),
 ('44444444-4444-4444-4444-444444444444','p4@x','{"name":"جديد"}');
create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub',u,false) $$;
create function pg_temp.d(n int) returns text language sql as $$ select ((now() at time zone 'Asia/Dubai')::date - n)::text $$;
-- the row as it is now (a call in the same statement would see the old one)
create function pg_temp.r(p text) returns jsonb language plpgsql volatile as $$ begin return (select data from public.docs where path='att/'||p); end $$;
create function pg_temp.bad(n text, q text, want text) returns void language plpgsql as $$ begin execute q; raise notice '% | f (accepted)', n; exception when others then raise notice '% | %', n, case when sqlerrm like '%'||want||'%' then 't' else 'f '||sqlerrm end; end $$;
-- the working hours of the shop
select 'H01 Tuesday 18:00-21:00 = 3 h' t, public.att_mins('2026-12-22',1080,1260) = '{"n":180,"rest":0}' ok;
select 'H02 the break counts' t, public.att_mins('2026-12-22',780,840)->>'n' = '60' ok;
select 'H03 inside the hours = 0; 17:00-20:00 = 2 h' t, public.att_mins('2026-12-22',600,720)->>'n' = '0' and public.att_mins('2026-12-22',1020,1200)->>'n' = '120' ok;
select 'H04 Friday morning ends at 12' t, public.att_mins('2026-12-25',720,840)->>'n' = '120' ok;
select 'H05 Monday: all of it, as rest day' t, public.att_mins('2026-12-21',480,1080) = '{"n":600,"rest":600}' ok;
select 'H06 Sunday 22:00 to 01:00 = 2 h + 1 h of Monday (rest)' t, public.att_mins('2026-12-20',1320,1500) = '{"n":180,"rest":60}' ok;
select 'H07 working days of a week = 6' t, public.att_wdays('2026-12-21','2026-12-27') = 6 ok;
set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.admin_set_profile('22222222-2222-2222-2222-222222222222','active','worker','عمر','w1');
select public.admin_set_profile('33333333-3333-3333-3333-333333333333','active','worker','عبد الله','w2');
insert into docs(path,data) values('meta/staff','{"depts":[],"workers":[{"id":"w1","name":"عمر"},{"id":"w2","name":"عبد الله"}]}'),('orders/o1','{"id":"o1","no":7,"status":"saved"}'),
 ('meta/att','{"days":{"1":[[480,780],[840,1080]],"5":[[480,780],[840,1080]]},"periods":[{"from":"2027-02-08","to":"2027-03-09","days":{"0":[[540,900]],"1":[],"2":[[540,900]]}}]}');
reset role;
select 'H09 Ramadan Tuesday 15:00-16:00 = 1 h, the week before = 0' t, public.att_mins('2027-02-09',900,960)->>'n' = '60' and public.att_mins('2027-02-02',900,960)->>'n' = '0' ok;
set role authenticated; select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
-- overtime
select 'H10 the worker sends' t, (att_save(jsonb_build_object('id','aworker0001','kind','ot','d',pg_temp.d(1),'f',1080,'t',1260,'oid','o1','why','تسليم مستعجل'),'e1')->>'ok')::bool ok;
select 'H11 sent twice = once' t, (att_save(jsonb_build_object('id','aworker0001','kind','ot','d',pg_temp.d(1),'f',1080,'t',1260,'oid','o1'),'e1')->>'dup')::bool and (select count(*)=1 from docs where col='att') ok;
select 'H12 counted by the server, waiting' t, data->>'h'='180' and data->>'status'='w' and data->>'worker'='w1' and data->>'ono'='7' ok from docs where path='att/aworker0001';
select pg_temp.bad('H13 the same hours again', format('select public.att_save(%L::jsonb,%L)', jsonb_build_object('id','aworker0002','kind','ot','d',pg_temp.d(1),'f',1080,'t',1260), 'e2'),'overlap');
select pg_temp.bad('H14 a part of them', format('select public.att_save(%L::jsonb,%L)', jsonb_build_object('id','aworker0002','kind','ot','d',pg_temp.d(1),'f',1200,'t',1320), 'e3'),'overlap');
select 'H15 the new part only' t, (att_save(jsonb_build_object('id','aworker0002','kind','ot','d',pg_temp.d(1),'f',1260,'t',1320),'e4')->>'ok')::bool ok;
select pg_temp.bad('H16 past midnight overlaps the next day too', format('select public.att_save(%L::jsonb,%L)', jsonb_build_object('id','aworker0003','kind','ot','d',pg_temp.d(2),'f',1380,'t',1440+1090), 'e5'),'bad');
select pg_temp.bad('H17 older than 3 days', format('select public.att_save(%L::jsonb,%L)', jsonb_build_object('id','aworker0003','kind','ot','d',pg_temp.d(4),'f',1080,'t',1200), 'e6'),'late');
select pg_temp.bad('H18 not happened yet', format('select public.att_save(%L::jsonb,%L)', jsonb_build_object('id','aworker0003','kind','ot','d',pg_temp.d(-1),'f',1080,'t',1200), 'e7'),'future');
select pg_temp.bad('H19 inside the working hours', format('select public.att_save(%L::jsonb,%L)', jsonb_build_object('id','aworker0003','kind','ot','d',pg_temp.d(1),'f',600,'t',700), 'e8'),'inside');
select 'H20 changed while it waits' t, (att_save(jsonb_build_object('id','aworker0002','kind','ot','d',pg_temp.d(1),'f',1260,'t',1380),'e9')->>'ok')::bool and (pg_temp.r('aworker0002')->>'h'='120' and jsonb_array_length(pg_temp.r('aworker0002')->'hist')=2) ok;
select pg_temp.bad('H21 a worker does not decide', 'select public.att_decide(''aworker0001'',''y'',null,'''',''x1'')','forbidden');
select pg_temp.bad('H22 nor records an unexcused absence', format('select public.att_save(%L::jsonb,%L)', jsonb_build_object('id','aworker0009','kind','abs','type','unexcused','d',pg_temp.d(0)), 'x2'),'forbidden');
select pg_temp.bad('H23 no direct write', 'insert into docs(path,data) values(''att/zz'',''{"worker":"w1"}'')','row-level');
with u as (update docs set data=data||'{"h":999}' where path='att/aworker0001' returning 1) select 'H24 no direct change' t, count(*)=0 ok from u;
with u as (delete from docs where path='att/aworker0001' returning 1) select 'H25 no direct delete' t, count(*)=0 ok from u;
select 'H26 he names another worker: still his own row' t, (att_save(jsonb_build_object('id','aworker0004','kind','ot','worker','w2','d',pg_temp.d(2),'f',1080,'t',1140),'e10')->>'ok')::bool and (pg_temp.r('aworker0004')->>'worker'='w1') ok;
select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
select 'H27 another worker sees nothing of it' t, count(*)=0 ok from docs where col='att';
select 'H28 another worker, same time, same order: allowed' t, (att_save(jsonb_build_object('id','abworker001','kind','ot','d',pg_temp.d(1),'f',1080,'t',1260,'oid','o1'),'f1')->>'ok')::bool ok;
select pg_temp.bad('H29 he cannot cancel it', 'select public.att_cancel(''aworker0001'',''f2'')','not_found');
select pg_temp.bad('H30 nor answer it', 'select public.att_answer(''aworker0001'',true,'''',null,''f3'')','not_found');
select pg_temp.as_user('44444444-4444-4444-4444-444444444444');
select 'H31 an account not approved reads nothing' t, count(*)=0 ok from docs where col='att';
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select 'H32 the manager sees all, and was told' t, count(*)=4 and (select count(*)=4 from docs where col='fnotes' and data->>'k'='atreq') ok from docs where col='att';
select 'H33 the notice says day and hours, not the reason' t, data->>'title' like '%3h' and data::text not like '%مستعجل%' ok from docs where col='fnotes' and data->>'aid'='aworker0001' and data->>'k'='atreq';
-- decisions
select 'H34 approved' t, (att_decide('abworker001','y',null,'','m1')->>'ok')::bool and (pg_temp.r('abworker001')->>'status'='y' and not pg_temp.r('abworker001') ? 'ack') ok;
select pg_temp.bad('H35 a correction needs a reason', 'select public.att_decide(''aworker0001'',''e'',120,'''',''m2'')','why');
select 'H36 corrected 3 h to 2 h: his answer is awaited' t, (att_decide('aworker0001','e',120,'انتهى العمل 20:00','m3')->>'ok')::bool and (pg_temp.r('aworker0001')->>'status'='e' and pg_temp.r('aworker0001')->>'h'='120' and pg_temp.r('aworker0001')->>'h0'='180' and pg_temp.r('aworker0001')->>'ack'='ask') ok;
select 'H37 refused with a reason: 0 h' t, (att_decide('aworker0002','n',null,'لم أطلب هذا العمل','m4')->>'ok')::bool and (pg_temp.r('aworker0002')->>'h'='0' and pg_temp.r('aworker0002')->>'ack'='ask') ok;
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select 'H38 the worker is told of each' t, count(*)=2 ok from docs where col='fnotes' and data->>'to'='22222222-2222-2222-2222-222222222222' and data->>'k' in ('atfix','atno');
select pg_temp.bad('H39 refused hours are not recorded again', format('select public.att_save(%L::jsonb,%L)', jsonb_build_object('id','aworker0005','kind','ot','d',pg_temp.d(1),'f',1260,'t',1320), 'e11'),'overlap');
select pg_temp.bad('H40 nor changed', format('select public.att_save(%L::jsonb,%L)', jsonb_build_object('id','aworker0002','kind','ot','d',pg_temp.d(1),'f',1260,'t',1290), 'e12'),'decided');
select pg_temp.bad('H41 an objection needs a reason', 'select public.att_answer(''aworker0001'',false,'''',null,''e13'')','why');
select 'H42 he objects, with a photo' t, (att_answer('aworker0001',false,'بقيت حتى 21:00','[{"id":"m1","kind":"image"}]','e14')->>'ok')::bool and (pg_temp.r('aworker0001')->>'ack'='obj' and pg_temp.r('aworker0001')->>'h'='120' and pg_temp.r('aworker0001')->'hist'->-1->'media'->0->>'id'='m1') ok;
select pg_temp.bad('H43 one objection only', 'select public.att_answer(''aworker0001'',false,''مرة أخرى'',null,''e15'')','decided');
select 'H44 he agrees with the refusal' t, (att_answer('aworker0002',true,'',null,'e16')->>'ok')::bool and (pg_temp.r('aworker0002')->>'ack'='ok') ok;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select 'H45 the manager is told of the objection' t, count(*)=1 ok from docs where col='fnotes' and data->>'k'='atobj';
select pg_temp.bad('H46 keeping his decision needs a reason', 'select public.att_decide(''aworker0001'',''k'',null,'''',''m5'')','why');
select 'H47 the worker is right: 3 h' t, (att_decide('aworker0001','ok',null,'','m6')->>'ok')::bool and (pg_temp.r('aworker0001')->>'h'='180' and pg_temp.r('aworker0001')->>'status'='y' and pg_temp.r('aworker0001')->>'ack'='fin') ok;
select 'H48 nothing of the history is lost' t, (select string_agg(x->>'k',',') from jsonb_array_elements(data->'hist') x)='new,e,obj,ok' ok from docs where path='att/aworker0001';
select 'H49 reopened, then approved' t, (att_decide('aworker0002','re',null,'','m7')->>'ok')::bool and (pg_temp.r('aworker0002')->>'h'='120' and pg_temp.r('aworker0002')->>'status'='w') and (att_decide('aworker0002','y',null,'','m8')->>'ok')::bool ok;
-- leave and absence
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select pg_temp.bad('H50 a leave needs a reason', format('select public.att_save(%L::jsonb,%L)', jsonb_build_object('id','aleave00001','kind','leave','d',pg_temp.d(-5),'d2',pg_temp.d(-7)), 'l1'),'why');
select 'H51 leave of 3 days asked' t, (att_save(jsonb_build_object('id','aleave00001','kind','leave','d',pg_temp.d(-5),'d2',pg_temp.d(-7),'why','سفر'),'l2')->>'ok')::bool and (pg_temp.r('aleave00001')->>'days'='3') ok;
select pg_temp.bad('H52 the same days twice', format('select public.att_save(%L::jsonb,%L)', jsonb_build_object('id','aleave00002','kind','leave','d',pg_temp.d(-7),'d2',pg_temp.d(-9),'why','x'), 'l3'),'overlap');
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select 'H53 refused, and he may ask for other days' t, (att_decide('aleave00001','n',null,'توصيل كبير','m9')->>'ok')::bool ok;
select 'H54 the manager records an absence' t, (att_save(jsonb_build_object('id','aabs0000001','kind','abs','type','unexcused','worker','w1','d',pg_temp.d(0)),'m10')->>'ok')::bool and (pg_temp.r('aabs0000001')->>'status'='m' and pg_temp.r('aabs0000001')->>'ack'='ask') ok;
select pg_temp.bad('H55 for a worker who exists', format('select public.att_save(%L::jsonb,%L)', jsonb_build_object('id','aabs0000002','kind','abs','type','sick','worker','w9','d',pg_temp.d(0)), 'm11'),'no_worker');
select 'H56 late, in minutes; days older than 3 are his to record' t, (att_save(jsonb_build_object('id','aabs0000003','kind','abs','type','late','h',45,'worker','w2','d',pg_temp.d(20)),'m12')->>'ok')::bool ok;
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select 'H57 the worker objects to the absence' t, (att_answer('aabs0000001',false,'كنت في موقع الزبون',null,'l4')->>'ok')::bool ok;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select 'H58 he is right: the absence is cancelled' t, (att_decide('aabs0000001','ok',null,'','m13')->>'ok')::bool and (pg_temp.r('aabs0000001')->>'status'='x') ok;
select 'H59 the manager records hours; the worker cannot record them again' t, (att_save(jsonb_build_object('id','amgr0000001','kind','ot','worker','w1','d',pg_temp.d(3),'f',1080,'t',1200),'m14')->>'ok')::bool ok;
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select pg_temp.bad('H60 already recorded by the manager', format('select public.att_save(%L::jsonb,%L)', jsonb_build_object('id','aworker0006','kind','ot','d',pg_temp.d(3),'f',1080,'t',1200), 'e17'),'overlap');
select 'H61 the worker takes back a waiting request; twice = no error' t, (att_cancel('aworker0004','e18')->>'ok')::bool and (att_cancel('aworker0004','e19')->>'ok')::bool ok;
select pg_temp.bad('H62 an approved one stays', 'select public.att_cancel(''aworker0002'',''e20'')','decided');
select pg_temp.bad('H63 the daily check is not callable from the app', 'select public.att_scan()','permission');
-- the worker records his own absence
select pg_temp.bad('H68 hours absent need a reason', format('select public.att_save(%L::jsonb,%L)', jsonb_build_object('id','aself000001','kind','abs','type','late','h',120,'d',pg_temp.d(2)), 's1'),'why');
select 'H69 he records 2 hours; it waits for the manager' t, (att_save(jsonb_build_object('id','aself000001','kind','abs','type','late','h',120,'d',pg_temp.d(2),'why','موعد'),'s2')->>'ok')::bool and (pg_temp.r('aself000001')->>'status'='w' and pg_temp.r('aself000001')->>'h0'='120' and not pg_temp.r('aself000001') ? 'ack') ok;
select pg_temp.bad('H70 the same day twice', format('select public.att_save(%L::jsonb,%L)', jsonb_build_object('id','aself000002','kind','abs','type','late','h',60,'d',pg_temp.d(2),'why','x'), 's3'),'overlap');
select 'H71 a day of absence' t, (att_save(jsonb_build_object('id','aself000003','kind','abs','type','excused','d',pg_temp.d(1),'d2',pg_temp.d(1),'why','ظرف عائلي'),'s4')->>'ok')::bool ok;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select 'H72 the manager is told of both' t, count(*)=2 ok from docs where col='fnotes' and data->>'k'='atabw';
select 'H73 the manager: without excuse, his answer is awaited' t, (att_decide('aself000003','u',null,'لم يخبرني','s5')->>'ok')::bool and (pg_temp.r('aself000003')->>'type'='unexcused' and pg_temp.r('aself000003')->>'status'='e' and pg_temp.r('aself000003')->>'ack'='ask') ok;
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select 'H74 he objects' t, (att_answer('aself000003',false,'أخبرتك بالهاتف',null,'s6')->>'ok')::bool ok;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select 'H75 accepted: back to what he wrote' t, (att_decide('aself000003','ok',null,'','s7')->>'ok')::bool and (pg_temp.r('aself000003')->>'type'='excused' and pg_temp.r('aself000003')->>'status'='y') ok;
select 'H76 hours corrected 2 h to 1 h' t, (att_decide('aself000001','e',60,'رجع 10:00','s8')->>'ok')::bool and (pg_temp.r('aself000001')->>'h'='60' and pg_temp.r('aself000001')->>'h0'='120') ok;
-- absences the worker did not record: warning, then deduction
create temp table pq as select 1; grant all on pq to public;
create function pg_temp.m(i text, n int, wn boolean) returns boolean language sql as $$ select (public.att_save(jsonb_build_object('id',i,'kind','abs','type','unexcused','worker','w2','d',pg_temp.d(n),'wn',wn),'q'||i)->>'ok')::bool $$;
select 'H77 found by the manager: a warning, no deduction' t, pg_temp.m('apen0000001',10,true) and pg_temp.r('apen0000001')->>'pn'='1' and not pg_temp.r('apen0000001') ? 'ded' ok;
select 'H78 he had told the manager: no warning, not counted' t, pg_temp.m('apen0000002',9,false) and not pg_temp.r('apen0000002') ? 'wn' ok;
select 'H79 again: warning number 2, still no deduction' t, pg_temp.m('apen0000003',8,true) and pg_temp.r('apen0000003')->>'pn'='2' and not pg_temp.r('apen0000003') ? 'ded' ok;
select 'H80 the first cancelled: the second is number 1' t, (att_cancel('apen0000001','q9')->>'ok')::bool and pg_temp.r('apen0000003')->>'pn'='1' ok;
select 'H81 more than 12 months before: does not count' t, pg_temp.m('apen0000004',390,true) and pg_temp.r('apen0000003')->>'pn'='1' ok;
select 'H82 an older one recorded later counts; never a deduction by itself' t, pg_temp.m('apen0000005',12,true) and pg_temp.m('apen0000006',7,true) and pg_temp.r('apen0000006')->>'pn'='3' and (select count(*)=0 from docs where col='att' and data ? 'ded') ok;
select pg_temp.bad('H83 a deduction by hand needs a reason', 'select public.att_decide(''apen0000006'',''ded'',null,'''',''q12'')','why');
select 'H84 the manager deducts one record; the others are not touched' t, (att_decide('apen0000006','ded',null,'المرة الثالثة','q13')->>'ok')::bool and pg_temp.r('apen0000006')->>'ded'='true' and not pg_temp.r('apen0000003') ? 'ded' and pg_temp.r('apen0000006')->>'ack'='ask' ok;
select pg_temp.bad('H85 not twice', 'select public.att_decide(''apen0000006'',''ded'',null,''x'',''q14'')','decided');
select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
select 'H86 the worker is told' t, count(*) filter (where data->>'k'='atwrn')=5 and count(*) filter (where data->>'k'='atded')=1 ok from docs where col='fnotes';
select pg_temp.bad('H87 a worker cannot touch a deduction', 'select public.att_decide(''apen0000006'',''unded'',null,'''',''q15'')','forbidden');
select 'H88 he objects' t, (att_answer('apen0000006',false,'كنت مريضاً',null,'q16')->>'ok')::bool ok;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select 'H89 accepted: the deduction goes, the absence stays' t, (att_decide('apen0000006','ok',null,'','q17')->>'ok')::bool and not pg_temp.r('apen0000006') ? 'ded' and pg_temp.r('apen0000006')->>'status'='m' ok;
select 'H90 recorded, then cancelled by hand' t, (att_decide('apen0000003','ded',null,'x','q18')->>'ok')::bool and (att_decide('apen0000003','unded',null,'','q19')->>'ok')::bool and not pg_temp.r('apen0000003') ? 'ded' ok;
-- no answer
reset role;
update docs set data=jsonb_set(data,'{ackAt}',to_jsonb(public.fnow()-4*86400000::bigint)) where path='att/amgr0000001';
select 'H64 3 days without an answer: «no answer», not «agreed»' t, public.att_scan()>=1 and (pg_temp.r('amgr0000001')->>'ack'='none' and pg_temp.r('amgr0000001')->'hist'->-1->>'k'='none') ok;
select 'H65 the check again changes nothing' t, public.att_scan()=0 ok;
set role anon; select set_config('request.jwt.claim.sub','',false);
select 'H66 without an account: nothing' t, count(*)=0 ok from docs where col='att';
select pg_temp.bad('H67 nor any function', 'select public.att_save(''{}''::jsonb,''z'')','permission');
