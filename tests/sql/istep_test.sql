\set ON_ERROR_STOP 0
\pset footer off
insert into auth.users(id,email,raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111','p1@x','{"name":"المدير"}'),
 ('22222222-2222-2222-2222-222222222222','p2@x','{"name":"عمر"}'),
 ('33333333-3333-3333-3333-333333333333','p3@x','{"name":"عبد الله"}'),
 ('55555555-5555-5555-5555-555555555555','p5@x','{"name":"سعيد"}');
create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub',u,false) $$;
set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.admin_set_profile('22222222-2222-2222-2222-222222222222','active','worker','عمر','w1');
select public.admin_set_profile('33333333-3333-3333-3333-333333333333','active','worker','عبد الله','w2');
select public.admin_set_profile('55555555-5555-5555-5555-555555555555','active','worker','سعيد','w4');
insert into docs(path,data) values('orders/o1','{"id":"o1","no":7,"client":{"nick":"اب منصور"},"items":[{"uid":"i1","type":"salon"},{"uid":"i2","type":"curtain"}],"status":"saved"}'),
 ('meta/staff','{"depts":[{"id":"d1","name":"النجارة","steps":{"salon":[["تقطيع"],["تجميع"],["صنفرة","معجون","طولات"],["جاهزة"]],"curtain":[]}},{"id":"d2","name":"الخياطة","steps":{"salon":[["تفصيل"],["خياطة"]]}}],"workers":[{"id":"w1","name":"عمر","dept":"d1"},{"id":"w2","name":"عبد الله","dept":"d2"},{"id":"w4","name":"سعيد","dept":"d1"}]}');
do $$ begin perform public.item_step('o1','i1',0,null); raise notice 'S01 FAIL'; exception when others then raise notice 'S01 ok: the manager does not mark steps'; end $$;
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select 'S02 carpentry marks step 1' t, (public.item_step('o1','i1',0,'s1')->>'ok')::bool ok;
select 'S03 resent request counted once' t, (public.item_step('o1','i1',0,'s1')->>'dup')::bool ok;
do $$ begin perform public.item_step('o1','i1',2,'s2'); raise notice 'S04 FAIL'; exception when others then raise notice 'S04 ok: a step of a later group is refused'; end $$;
select 'S05 step 2' t, (public.item_step('o1','i1',1,'s3')->>'ok')::bool ok;
select 'S06 inside the group: «طولات» before «صنفرة»' t, (public.item_step('o1','i1',4,'s4')->>'ok')::bool ok;
do $$ begin perform public.item_step('o1','i1',5,'s5'); raise notice 'S07 FAIL'; exception when others then raise notice 'S07 ok: next group waits for the whole group'; end $$;
do $$ begin perform public.item_step('o1','i2',0,'s6'); raise notice 'S08 FAIL'; exception when others then raise notice 'S08 ok: carpentry is not concerned by curtains'; end $$;
do $$ begin perform public.item_step('o1','i1',9,'s7'); raise notice 'S09 FAIL'; exception when others then raise notice 'S09 ok: unknown step refused'; end $$;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select 'S10 manager notified at every step, with the step name' t, count(*)=3 and bool_and(data->>'k'='istep') and bool_or(data->>'step'='طولات') ok from docs where col='fnotes' and data->>'to'='mgr' and data->>'k'<>'newacc';
select pg_temp.as_user('55555555-5555-5555-5555-555555555555');
do $$ begin perform public.item_step_undo('o1','i1','d1',4); raise notice 'S11 FAIL'; exception when others then raise notice 'S11 ok: a worker cannot cancel a step marked by another'; end $$;
select 'S12 same department continues the group' t, (public.item_step('o1','i1',2,'s8')->>'ok')::bool and (public.item_step('o1','i1',3,'s9')->>'ok')::bool ok;
select 'S13 last step = department finished' t, (public.item_step('o1','i1',5,'s10')->>'done')::bool ok;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select 'S14 «department finished» notice' t, count(*)=1 ok from docs where col='fnotes' and data->>'k'='irep' and data->>'dept'='النجارة';
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select 'S15 worker cancels his own step; the later group goes with it' t, (public.item_step_undo('o1','i1','d1',1)->>'ok')::bool ok;
select 'S16 after cancel: steps 3..6 removed, not done' t, (data->'items'->'i1'->'d1'->'s') ? '0' and not ((data->'items'->'i1'->'d1'->'s') ? '1') and not ((data->'items'->'i1'->'d1'->'s') ? '4') and not ((data->'items'->'i1'->'d1'->'s') ? '5') and not coalesce((data->'items'->'i1'->'d1'->>'done')::bool,false) ok from docs where path='ireps/o1';
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select 'S17 manager told of the worker cancel' t, count(*)=1 ok from docs where col='fnotes' and data->>'k'='istepx';
select 'S18 manager cancels any step' t, (public.item_step_undo('o1','i1','d1',0)->>'ok')::bool ok;
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select 'S19 the worker is told' t, count(*)=1 ok from docs where col='fnotes' and data->>'k'='irepx' and data->>'step'='تقطيع';
do $$ begin perform public.item_step_undo('o1','i1','d2',0); raise notice 'S20 FAIL'; exception when others then raise notice 'S20 ok: a worker cannot cancel another department'; end $$;
select 'S21 all again' t, (public.item_step('o1','i1',0,'a1')->>'ok')::bool and (public.item_step('o1','i1',1,'a2')->>'ok')::bool and (public.item_step('o1','i1',2,'a3')->>'ok')::bool and (public.item_step('o1','i1',3,'a4')->>'ok')::bool and (public.item_step('o1','i1',4,'a5')->>'ok')::bool and (public.item_step('o1','i1',5,'a6')->>'all') = 'false' ok;
select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
select 'S22 sewing finishes = product ready' t, (public.item_step('o1','i1',0,'b1')->>'ok')::bool and (public.item_step('o1','i1',1,'b2')->>'all')::bool ok;
select 'S23 curtain: department without a list = one step «انتهى العمل»' t, (public.item_step('o1','i2',0,'b3')->>'all')::bool ok;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select 'S24 «ready» notices: salon + curtain' t, count(*)=2 ok from docs where col='fnotes' and data->>'k'='iready';
do $$ begin insert into docs(path,data) values('ireps/o9','{}'); raise notice 'S25 FAIL'; exception when others then raise notice 'S25 ok: no direct writes'; end $$;
select 'S26 every change records its time' t, (data->'items'->'i1'->>'_t')::bigint > 0 ok from docs where path='ireps/o1';
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.item_steps_set('o1','i1',false);
select 'S27 19/12: taking back the manager''s additions keeps every step the workers marked' t, (data->'items'->'i1'->'d1'->>'done')::bool and (select count(*) from jsonb_object_keys(data->'items'->'i1'->'d1'->'s'))=6 and (data->'items'->'i1'->'d2'->>'done')::bool ok from docs where path='ireps/o1';
select public.item_step_undo('o1','i1','d1',3);
select (select count(*) from jsonb_object_keys(data->'items'->'i1'->'d1'->'s')) as n0 from docs where path='ireps/o1' \gset
select public.item_steps_set('o1','i1',true);
select 'S27b fill adds only the missing steps, marked as the manager''s' t, :n0 < 6 and (data->'items'->'i1'->'d1'->>'done')::bool and (data->'items'->'i1'->'d1'->>'m')::bool and (data->'items'->'i1'->'d1'->'s'->'5'->>'m')::bool and (select count(*) from jsonb_each(data->'items'->'i1'->'d1'->'s') e where (e.value->>'m')::bool) = 6 - :n0 and not (data->'items'->'i1'->'d1'->'s'->'0' ? 'm') and data->'items'->'i1'->'d1'->'s'->'0'->>'by' = 'w1' and not (data->'items'->'i1'->'d2' ? 'm') ok from docs where path='ireps/o1';
select data->'items'->'i1'->>'_t' as t1 from docs where path='ireps/o1' \gset
select public.item_steps_set('o1','i1',false);
select 'S27c back: the manager''s steps go, the workers'' stay, the department is open again, the other one untouched' t, not (data->'items'->'i1'->'d1' ? 'done') and not (data->'items'->'i1'->'d1' ? 'm') and (select count(*) from jsonb_object_keys(data->'items'->'i1'->'d1'->'s'))= :n0 and (select count(*) from jsonb_each(data->'items'->'i1'->'d1'->'s') e where e.value ? 'm') = 0 and (data->'items'->'i1'->'d2'->>'done')::bool ok from docs where path='ireps/o1';
select 'S27d back does not move the time of the steps' t, data->'items'->'i1'->>'_t' = :'t1' ok from docs where path='ireps/o1';
select public.item_steps_wipe('o1','i1');
select 'S27e wipe clears all steps of a product, the workers'' too' t, not ((data->'items'->'i1') ? 'd1') and not ((data->'items'->'i1') ? 'd2') and (data->'items'->'i1') ? '_t' ok from docs where path='ireps/o1';
select public.item_steps_set('o1','i1',false);
select 'S27f back on an empty product stays empty' t, not ((data->'items'->'i1') ? 'd1') ok from docs where path='ireps/o1';
select public.item_steps_set('o1','i1',true);
select 'S28 manager completes every step' t, (data->'items'->'i1'->'d1'->>'done')::bool and jsonb_typeof(data->'items'->'i1'->'d1'->'s'->'4')='object' and (data->'items'->'i1'->'d2'->>'done')::bool ok from docs where path='ireps/o1';
update docs set data = jsonb_set(data,'{items,0,stage}','"done"') where path='orders/o1';
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
do $$ begin perform public.item_step_undo('o1','i1','d1',0); raise notice 'S29 FAIL'; exception when others then if sqlerrm like '%step_locked%' then raise notice 'S29 ok: steps closed on a delivered product'; else raise notice 'S29 FAIL %', sqlerrm; end if; end $$;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
update docs set data = jsonb_set(jsonb_set(data,'{items,0,stage}','"work"'),'{stage}','"paused"') where path='orders/o1';
select public.item_steps_set('o1','i1',false);
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
do $$ begin perform public.item_step('o1','i1',0,'p1'); raise notice 'S30 FAIL'; exception when others then if sqlerrm like '%step_locked%' then raise notice 'S30 ok: steps closed on a paused order'; else raise notice 'S30 FAIL %', sqlerrm; end if; end $$;
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
do $$ begin perform public.item_steps_set('o1','i1',true); raise notice 'S31 FAIL'; exception when others then raise notice 'S31 ok: only the manager completes'; end $$;
do $$ begin perform public.item_steps_wipe('o1','i1'); raise notice 'S32 FAIL'; exception when others then raise notice 'S32 ok: only the manager wipes'; end $$;
