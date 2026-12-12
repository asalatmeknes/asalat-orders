\set ON_ERROR_STOP 0
\pset footer off
-- follow-ups: permissions and steps checked in the database itself
insert into auth.users(id,email,raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111','p1@x','{"name":"المدير"}'),
 ('22222222-2222-2222-2222-222222222222','p2@x','{"name":"حميد"}'),
 ('33333333-3333-3333-3333-333333333333','p3@x','{"name":"سعيد"}');
create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub',u,false) $$;
set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.admin_set_profile('22222222-2222-2222-2222-222222222222','active','worker','حميد','w1');
select public.admin_set_profile('33333333-3333-3333-3333-333333333333','active','worker','سعيد','w2');
insert into docs(path,data) values('orders/o1','{"id":"o1","no":3,"client":{"nick":"الشيخ"},"items":[{"type":"salon"}],"status":"saved","stage":"delivered"}'),
 ('meta/staff','{"depts":[{"id":"d1","name":"الخياطة"},{"id":"d2","name":"التوصيل"}],"workers":[{"id":"w1","name":"حميد","dept":"d1"},{"id":"w2","name":"سعيد","dept":"d2","collect":true}]}');

-- F01 manager creates; server numbers, stamps, keeps money apart
select 'F01 manager creates follow-up' t, (public.follow_save('fa1','{"order":"o1","item":0,"type":"addon","title":"مخدة إضافية","worker":"w1","make":true,"deliverNeed":true,"status":"wait","dev":"A"}','{"paid":true,"amount":"150","pstat":"paid"}',0)->'data'->>'no') is not null ok;
select 'F02 money is not inside the follow-up' t, not (data ? 'amount') and not (data ? 'paid') ok from docs where path='follows/fa1';
select 'F03 money stored apart' t, (data->>'amount')::numeric=150 ok from docs where path='follow_fin/fa1';
select 'F04 order status unchanged' t, data->>'stage'='delivered' and data->>'status'='saved' ok from docs where path='orders/o1';
reset role; select 'F05 worker w1 notified' t, count(*)=1 ok from docs where col='fnotes' and data->>'to'='22222222-2222-2222-2222-222222222222' and data->>'k'='assign'; set role authenticated;
do $$ begin insert into docs(path,data) values('follows/x1','{"id":"x1"}'); raise notice 'F06 FAIL'; exception when others then raise notice 'F06 ok: even the manager cannot write follows directly'; end $$;
select 'F07 conflict detected (old version)' t, (public.follow_save('fa1','{"order":"o1","title":"قديم","status":"wait","dev":"B"}',null,0)->>'conflict')::bool ok;
select 'F08 save on the right version' t, (public.follow_save('fa1','{"order":"o1","type":"addon","title":"مخدة إضافية 60×60","worker":"w1","make":true,"deliverNeed":true,"deliver":"w2","status":"wait","dev":"A"}',null,1)->'data'->>'rev')::int=2 ok;
select 'F09 same save sent twice is not a conflict' t, (public.follow_save('fa1','{"order":"o1","title":"x","status":"wait","dev":"A"}',null,1)->>'ok')::bool ok;
select public.follow_save('fb1','{"order":"o1","type":"repair","title":"إصلاح مسند","worker":"w2","make":true,"deliverNeed":false,"status":"new","dev":"A"}',null,0);

-- worker w1
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select 'F10 worker sees only his follow-ups' t, count(*)=1 ok from docs where col='follows';
select 'F11 worker sees no money' t, count(*)=0 ok from docs where col='follow_fin';
select 'F12 worker sees his notifications only' t, count(*)>=1 and bool_and(data->>'to'='22222222-2222-2222-2222-222222222222') ok from docs where col='fnotes';
select 'F13 worker starts' t, public.follow_act('fa1','start',null,'',null,'e1')->'data'->>'status'='doing' ok;
select 'F14 repeated tap applied once' t, (public.follow_act('fa1','start',null,'',null,'e1')->>'dup')::bool ok;
do $$ begin perform public.follow_act('fa1','delivered',null,'',null,'e2'); raise notice 'F15 FAIL'; exception when others then raise notice 'F15 ok: cannot jump to delivered (%)',sqlerrm; end $$;
select 'F16 worker finishes making' t, public.follow_act('fa1','done',null,'',null,'e3')->'data'->>'status'='done' ok;
select 'F17 making done does not close it (needs delivery)' t, data->>'status'='done' ok from docs where path='follows/fa1';
select 'F18 worker: ready for delivery' t, public.follow_act('fa1','ready',null,'',null,'e4')->'data'->>'status'='ready' ok;
do $$ begin perform public.follow_act('fa1','delivered',null,'',null,'e5'); raise notice 'F19 FAIL'; exception when others then raise notice 'F19 ok: delivery belongs to the delivery worker'; end $$;
select 'F20 worker adds a note with a photo' t, jsonb_array_length(public.follow_act('fa1','note',null,'تم التجهيز','[{"id":"m1","kind":"image","parts":["f/x"]}]','e6')->'data'->'media')=1 ok;
select 'F21 worker asks to postpone' t, (public.follow_act('fa1','postpone',null,'القماش غير متوفر',null,'e7')->>'ok')::bool ok;
do $$ begin perform public.follow_act('fb1','start',null,'',null,'e8'); raise notice 'F22 FAIL'; exception when others then raise notice 'F22 ok: cannot touch another worker follow-up'; end $$;
do $$ begin perform public.follow_act('fa1','close',null,'',null,'e9'); raise notice 'F23 FAIL'; exception when others then raise notice 'F23 ok: worker cannot close'; end $$;
do $$ begin perform public.follow_save('fa1','{"order":"o1","title":"x","status":"closed"}',null,99); raise notice 'F24 FAIL'; exception when others then raise notice 'F24 ok: worker cannot edit'; end $$;
do $$ begin perform public.follow_delete('fa1'); raise notice 'F25 FAIL'; exception when others then raise notice 'F25 ok: worker cannot delete'; end $$;
update docs set data='{"hack":1}' where path='follows/fa1';
select 'F26 direct update blocked' t, not (data ? 'hack') ok from docs where path='follows/fa1';
update docs set data='{"hack":1}' where path='orders/o1';
select 'F27 worker still cannot edit the order' t, not (data ? 'hack') ok from docs where path='orders/o1';
select 'F28 worker records a follow-up for review' t, (public.follow_propose('fw1','{"order":"o1","type":"broken","title":"زجاج مكسور"}')->'data'->>'proposed')::bool ok;
select 'F29 proposal sent twice stays one' t, (public.follow_propose('fw1','{"order":"o1","type":"broken","title":"زجاج مكسور"}')->>'ok')::bool and (select count(*)=1 from docs where path='follows/fw1') ok;
do $$ begin perform public.follow_propose('fw2','{"order":"nope","title":"x"}'); raise notice 'F30 FAIL'; exception when others then raise notice 'F30 ok: unknown order refused'; end $$;
insert into storage.objects(bucket_id,name) values('media','f/202612/w1');
select 'F31 worker uploads follow-up media under f/' t, count(*)=1 ok from storage.objects where name='f/202612/w1';
do $$ begin insert into storage.objects(bucket_id,name) values('media','m/202612/w1'); raise notice 'F32 FAIL'; exception when others then raise notice 'F32 ok: worker cannot upload elsewhere'; end $$;

-- worker w2 (delivery)
select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
select 'F33 delivery worker sees the handed-over follow-up' t, count(*)=2 ok from docs where col='follows';
select 'F34 delivery worker confirms delivery' t, public.follow_act('fa1','delivered',null,'',null,'e10')->'data'->>'status'='delivered' ok;
select 'F35 w2 cannot see w1 proposal' t, count(*)=0 ok from docs where path='follows/fw1';

-- manager again
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select 'F36 manager told: done, ready, delivered, postpone, proposal' t, count(distinct data->>'k')>=5 ok from docs where col='fnotes' and data->>'to'='mgr';
select 'F37 manager closes' t, public.follow_act('fa1','close',null,'',null,'e11')->'data'->>'status'='closed' ok;
select 'F38 manager reopens' t, public.follow_act('fa1','reopen',null,'',null,'e12')->'data'->>'status'='wait' ok;
select 'F39 pause keeps the step' t, public.follow_act('fb1','pause',null,'',null,'e13')->'data'->>'pausedFrom'='new' ok;
select 'F40 resume returns to it' t, public.follow_act('fb1','resume',null,'',null,'e14')->'data'->>'status'='new' ok;
select 'F41 skip steps (manager)' t, public.follow_act('fb1','set','done','',null,'e15')->'data'->>'status'='done' ok;
select 'F42 history keeps every change with its date' t, jsonb_array_length(data->'hist')>=6 ok from docs where path='follows/fa1';
select 'F43 trash' t, (public.follow_delete('fb1')->'data'->>'deleted') is not null ok;
select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
select 'F44 deleted follow-up hidden from the worker' t, count(*)=0 ok from docs where path='follows/fb1';
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select 'F45 restore' t, not ((public.follow_restore('fb1')->'data') ? 'deleted') ok;
select public.follow_purge('fa1'); select 'F46 purge removes follow-up and money' t, count(*)=0 ok from docs where path in ('follows/fa1','follow_fin/fa1');
select public.fnotes_seen((select jsonb_agg(split_part(path,'/',2)) from docs where col='fnotes' and data->>'to'='mgr'));
select 'F47 notifications marked read' t, count(*)>0 and bool_and((data->>'read')::bool) ok from docs where col='fnotes' and data->>'to'='mgr';
reset role;
set role anon; select pg_temp.as_user('');
select 'F48 no account sees nothing' t, count(*)=0 ok from docs where col in ('follows','follow_fin','fnotes');
reset role; set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.follow_import('[{"id":"fi1","order":"o1","no":77,"title":"مستوردة","status":"wait","hist":[{"k":"st","to":"wait"}]}]','{"fi1":{"paid":true,"amount":20}}',false);
select 'F49 import keeps number and history' t, (data->>'no')::int=77 and jsonb_array_length(data->'hist')=1 ok from docs where path='follows/fi1';
select 'F50 numbering continues after the imported number' t, (public.follow_save('fn1','{"order":"o1","title":"جديدة","status":"new","dev":"A"}',null,0)->'data'->>'no')::int=78 ok;
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
do $$ begin perform public.follow_import('[]','{}',true); raise notice 'F51 FAIL'; exception when others then raise notice 'F51 ok: worker cannot import'; end $$;
-- fees: collected by the delivery worker, or approved by the manager
reset role; set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.follow_save('fc1','{"order":"o1","type":"addon","title":"مخدة","worker":"w1","deliver":"w2","make":false,"deliverNeed":true,"status":"wait","dev":"A"}','{"paid":true,"amount":"150","pstat":"unpaid"}',0);
select public.follow_act('fc1','ready',null,'',null,'c1');
reset role; select 'F52 delivery worker told to collect' t, count(*)=1 ok from docs where col='fnotes' and data->>'k'='collect' and data->>'to'='33333333-3333-3333-3333-333333333333'; set role authenticated;
select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
select 'F53 delivery worker sees the amount of his follow-up' t, count(*)=1 ok from docs where path='follow_fin/fc1';
do $$ begin perform public.follow_act('fc1','delivered',null,'',null,'c2'); raise notice 'F54 FAIL'; exception when others then raise notice 'F54 ok: no delivery before the fee'; end $$;
select 'F55 worker confirms he collected' t, (public.follow_act('fc1','collected',null,'',null,'c3')->>'ok')::bool ok;
select 'F56 then he can deliver' t, public.follow_act('fc1','delivered',null,'',null,'c4')->'data'->>'status'='delivered' ok;
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select 'F57 the maker (not the collector) sees no money' t, count(*)=0 ok from docs where path='follow_fin/fc1';
do $$ begin perform public.follow_pay('fc1','paid'); raise notice 'F58 FAIL'; exception when others then raise notice 'F58 ok: only the manager sets the payment'; end $$;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.follow_save('fc2','{"order":"o1","type":"addon","title":"x","worker":"w2","make":false,"deliverNeed":true,"status":"ready","dev":"A"}','{"paid":true,"amount":"80","pstat":"unpaid"}',0);
select 'F59 manager approves the delivery without payment' t, (public.follow_pay('fc2','approved')->>'ok')::bool ok;
select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
select 'F60 approved → delivery allowed' t, public.follow_act('fc2','delivered',null,'',null,'c5')->'data'->>'status'='delivered' ok;
reset role; select 'F61 manager told: collected' t, count(*)=1 ok from docs where col='fnotes' and data->>'k'='collected';
-- partial payment, debt, cash handed to the manager
reset role; set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.follow_save('fc3','{"order":"o1","type":"addon","title":"y","worker":"w1","deliver":"w2","make":false,"deliverNeed":true,"status":"ready","dev":"A"}','{"paid":true,"amount":"200","pstat":"unpaid"}',0);
select 'F62 manager records a partial amount' t, (public.follow_pay('fc3','got',120)->>'ok')::bool ok;
do $$ begin perform public.follow_pay('fc3','got',250); raise notice 'F63 FAIL'; exception when others then raise notice 'F63 ok: more than the amount refused'; end $$;
select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
do $$ begin perform public.follow_act('fc3','delivered',null,'',null,'d1'); raise notice 'F64 FAIL'; exception when others then raise notice 'F64 ok: partial payment still blocks the delivery'; end $$;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.follow_pay('fc3','approved'); select 'F65 manager approves the rest: a debt' t, public.fee_debt('fc3') ok;
select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
select 'F66 then delivered' t, public.follow_act('fc3','delivered',null,'',null,'d2')->'data'->>'status'='delivered' ok;
reset role;
select public.follow_late_scan(); select public.follow_late_scan();
select 'F67 daily debt reminder, once a day' t, count(*)=1 ok from docs where col='fnotes' and data->>'k'='debt' and data->>'fid'='fc3';
select 'F68 no amount inside the follow-up' t, (select data::text from docs where path='follows/fc3') !~ '"(amount|got|paid)": ' and (select data::text from docs where path='follows/fc3') !~ '"120"|: 120[,}]' ok;
set role authenticated; select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
select 'F69 the collector still sees the debt' t, count(*)=1 ok from docs where path='follow_fin/fc3';
select public.follow_act('fc3','collected',null,'',null,'d3'); select 'F70 he collects the rest later' t, not public.fee_debt('fc3') ok;
do $$ begin perform public.follow_pay('fc3','recv'); raise notice 'F71 FAIL'; exception when others then raise notice 'F71 ok: only the manager confirms receiving the cash'; end $$;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.follow_pay('fc3','recv'); select 'F72 manager received the cash' t, (select (data->>'recv')::bool from docs where path='follow_fin/fc3') ok;
select public.follow_pay('fc1','got',100); select 'F73 less received after delivery → debt' t, public.fee_debt('fc1') ok;
select public.follow_pay('fc1','paid'); select 'F74 paid in full clears it' t, not public.fee_debt('fc1') and not public.fee_open('fc1') ok;
reset role; select 'F75 worker told when the delivery is allowed' t, count(*)>=2 ok from docs where col='fnotes' and data->>'k'='payok';
-- amount to collect on an order: only workers allowed to collect
set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
do $$ begin perform public.follow_save('fk1','{"order":"o1","type":"collect","title":"تحصيل","worker":"w1","make":false,"deliverNeed":true,"status":"ready","dev":"A"}','{"paid":true,"amount":"500","pstat":"unpaid"}',0); raise notice 'F76 FAIL'; exception when others then raise notice 'F76 ok: worker not allowed to collect refused'; end $$;
select 'F77 amount to collect given to an allowed worker' t, (public.follow_save('fk2','{"order":"o1","type":"collect","title":"تحصيل","worker":"w2","make":false,"deliverNeed":true,"status":"ready","dev":"A"}','{"paid":true,"amount":"500","pstat":"unpaid"}',0)->>'ok')::bool ok;
reset role; select 'F78 he is told there is money to collect' t, count(*)=1 ok from docs where col='fnotes' and data->>'k'='collect' and data->>'fid'='fk2';
set role authenticated;
select public.follow_save('fk3','{"order":"o1","type":"addon","title":"z","worker":"w2","deliver":"w1","make":false,"deliverNeed":true,"status":"ready","dev":"A"}','{"paid":true,"amount":"90","pstat":"unpaid"}',0);
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select 'F79 a delivery worker not allowed to collect sees no amount' t, count(*)=0 ok from docs where path='follow_fin/fk3';
do $$ begin perform public.follow_act('fk3','collected',null,'',null,'k1'); raise notice 'F80 FAIL'; exception when others then raise notice 'F80 ok: and cannot mark it collected'; end $$;
-- 12/12: follow-ups without an order, and after their order is deleted for good
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select 'F81 a follow-up with no order (client only)' t, (public.follow_save('fz1','{"order":"","client":{"nick":"زبون قديم","phone":"0501"},"type":"repair","title":"x","status":"new","dev":"A"}',null,0)->'data'->'oclient'->>'nick')='زبون قديم' ok;
do $$ begin perform public.follow_save('fq2','{"order":"","type":"repair","title":"x","status":"new","dev":"A"}',null,0); raise notice 'F82 FAIL'; exception when others then raise notice 'F82 ok: no order and no client is refused'; end $$;
do $$ begin perform public.follow_save('fq3','{"order":"","client":{"nick":"a"},"type":"collect","title":"x","status":"new","dev":"A"}',null,0); raise notice 'F83 FAIL'; exception when others then raise notice 'F83 ok: an amount to collect needs an order'; end $$;
select 'F84a follow-up on o1' t, (public.follow_save('fq4','{"order":"o1","type":"repair","title":"y","status":"new","dev":"A"}',null,0)->>'ok')::bool ok;
reset role; delete from public.docs where path='orders/o1'; set role authenticated;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select 'F84 its order deleted for good: the follow-up still saves, keeping the order number' t, (public.follow_save('fq4','{"order":"o1","type":"repair","title":"y2","status":"wait","dev":"A"}',null,1)->'data'->>'ono') is not null ok;
do $$ begin perform public.follow_save('fq5','{"order":"nope","type":"repair","title":"x","status":"new","dev":"A"}',null,0); raise notice 'F85 FAIL'; exception when others then raise notice 'F85 ok: a new follow-up on a missing order is refused'; end $$;
