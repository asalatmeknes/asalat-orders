\set ON_ERROR_STOP 0
\pset footer off
insert into auth.users(id,email,raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111','p1@x','{"name":"المدير"}'),
 ('22222222-2222-2222-2222-222222222222','p2@x','{"name":"عمر"}'),
 ('33333333-3333-3333-3333-333333333333','p3@x','{"name":"عبد الله"}'),
 ('44444444-4444-4444-4444-444444444444','p4@x','{"name":"بدون قسم"}');
create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub',u,false) $$;
set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.admin_set_profile('22222222-2222-2222-2222-222222222222','active','worker','عمر','w1');
select public.admin_set_profile('33333333-3333-3333-3333-333333333333','active','worker','عبد الله','w2');
select public.admin_set_profile('44444444-4444-4444-4444-444444444444','active','worker','بدون قسم','w3');
insert into docs(path,data) values('orders/o1','{"id":"o1","no":5,"client":{"nick":"اب منصور"},"items":[{"uid":"i1"},{"uid":"i2"}],"status":"saved"}'),
 ('meta/staff','{"depts":[{"id":"d1","name":"النجارة"},{"id":"d2","name":"الخياطة"}],"workers":[{"id":"w1","name":"عمر","dept":"d1"},{"id":"w2","name":"عبد الله","dept":"d2"},{"id":"w3","name":"بدون قسم","dept":""}]}');
do $$ begin perform public.item_done('o1','i1','m1'); raise notice 'R01 FAIL'; exception when others then raise notice 'R01 ok: the manager does not report'; end $$;
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select 'R02 carpentry reports i1' t, (public.item_done('o1','i1','e1')->>'ok')::bool ok;
select 'R03 resent request counted once' t, (public.item_done('o1','i1','e1')->>'dup')::bool ok;
select 'R04 second tap from the same dept changes nothing' t, (public.item_done('o1','i1','e2')->>'again')::bool ok;
do $$ begin perform public.item_done('o1','zz','e3'); raise notice 'R05 FAIL'; exception when others then raise notice 'R05 ok: unknown product refused'; end $$;
do $$ begin insert into docs(path,data) values('ireps/o2','{}'); raise notice 'R06 FAIL'; exception when others then raise notice 'R06 ok: no direct writes to reports'; end $$;
do $$ begin update docs set data='{}' where path='orders/o1'; if found then raise notice 'R07 FAIL'; else raise notice 'R07 ok: worker still cannot change the order'; end if; exception when others then raise notice 'R07 ok: worker still cannot change the order'; end $$;
select 'R08 worker sees the reports' t, count(*)=1 ok from docs where path='ireps/o1';
select pg_temp.as_user('44444444-4444-4444-4444-444444444444');
do $$ begin perform public.item_done('o1','i1','e4'); raise notice 'R09 FAIL'; exception when others then raise notice 'R09 ok: worker without a department cannot report'; end $$;
select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
select 'R10 sewing reports i1 = all departments done' t, (public.item_done('o1','i1','e5')->>'all')::bool ok;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select 'R11 manager got two reports and one «ready»' t, count(*) filter (where data->>'k'='irep')=2 and count(*) filter (where data->>'k'='iready')=1 ok from docs where col='fnotes' and data->>'to'='mgr';
select 'R12 report carries department name, no money' t, bool_and(data->>'dept' in ('النجارة','الخياطة')) ok from docs where col='fnotes' and data->>'k'='irep';
do $$ begin perform public.item_undo('o1','i1','d1'); end $$;
select 'R13 manager cancels the carpentry report' t, not ((data->'items'->'i1') ? 'd1') and ((data->'items'->'i1') ? 'd2') ok from docs where path='ireps/o1';
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select 'R14 the reporter is told' t, count(*)=1 ok from docs where col='fnotes' and data->>'k'='irepx';
do $$ begin perform public.item_undo('o1','i1','d2'); raise notice 'R15 FAIL'; exception when others then raise notice 'R15 ok: only the manager cancels'; end $$;
select 'R16 he can report again after a cancel' t, (public.item_done('o1','i1','e6')->>'ok')::bool and not coalesce((public.item_done('o1','i1','e7')->>'dup')::bool,false) ok;
