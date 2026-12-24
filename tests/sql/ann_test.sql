\set ON_ERROR_STOP 0
\pset footer off
insert into auth.users(id,email,raw_user_meta_data) values ('11111111-1111-1111-1111-111111111111','p1@x','{"name":"المدير"}'),('22222222-2222-2222-2222-222222222222','p2@x','{"name":"سعيد"}'),('33333333-3333-3333-3333-333333333333','p3@x','{"name":"أبيبي"}'),('44444444-4444-4444-4444-444444444444','p4@x','{"name":"ينتظر"}');
create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub',u,false) $$;
create function pg_temp.bad(n text, q text) returns void language plpgsql as $$ begin execute q; raise notice '% | f (accepted)', n; exception when others then raise notice '% | t', n; end $$;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select pg_temp.bad('T01 nobody to send to', $q$select public.ann_save('{"id":"b12345678","k":"w","x":"م"}',null)$q$);
update public.profiles set status='active', worker_id='w'||left(uid::text,1) where role='worker' and name<>'ينتظر';
select 'T02 sent to the two active workers', (public.ann_save('{"id":"b12345678","k":"w","x":" انتباه، أمطار غداً ","tr":{"en":"Rain","zz":"no"}}',null)->>'n')='2';
select 'T03 text trimmed, only known languages', data->>'x'='انتباه، أمطار غداً' and data->'tr'='{"en":"Rain"}' and data->>'st'='s' from public.docs where path='ann/b12345678';
select 'T04 a warning lasts one day', (data->>'exp')::bigint-(data->>'sentAt')::bigint=86400000 from public.docs where path='ann/b12345678';
select 'T05 one notification each, followed', (select count(*) from public.docs where col='fnotes' and data->>'k'='ann')=2 and (select count(*) from public.docs where col='reach' and data->>'k'='ann')=2;
select 'T06 the same one again sends nothing', public.ann_save('{"id":"b12345678","k":"w","x":"م"}',null)->>'dup'='true' and (select count(*) from public.docs where col='fnotes' and data->>'k'='ann')=2;
select pg_temp.bad('T07 empty', $q$select public.ann_save('{"id":"b22345678","k":"w","x":"  "}',null)$q$);
select pg_temp.bad('T08 a time that has passed', $q$select public.ann_save(jsonb_build_object('id','b22345678','k','w','x','م','due',public.fnow()-3600000),null)$q$);
select 'T09 planned: nothing is sent yet', public.ann_save(jsonb_build_object('id','b32345678','k','c','x','عيد مبارك','due',public.fnow()+3600000),null)->>'n'='0' and public.ann_scan()=0 and (select count(*) from public.docs where col='annr')=2;
update public.docs set data=data||jsonb_build_object('due',public.fnow()-1000) where path='ann/b32345678';
select public.ann_scan() as x \gset
select 'T10 its time: sent once', :x=1 and public.ann_scan()=0 and (select count(*) from public.docs where col='annr')=4;
select 'T11 a congratulation lasts 3 days', (data->>'exp')::bigint-(data->>'sentAt')::bigint=3*86400000::bigint from public.docs where path='ann/b32345678';
select public.ann_save(jsonb_build_object('id','b42345678','k','i','x','ملغى','due',public.fnow()+3600000),null) as x \gset
select public.ann_stop('b42345678') as x \gset
update public.docs set data=data||jsonb_build_object('due',public.fnow()-1000) where path='ann/b42345678';
select 'T12 cancelled: never sent', public.ann_scan()=0 and (select data->>'st' from public.docs where path='ann/b42345678')='x';
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
set role authenticated;
select 'T13 a worker reads his own copies only', (select count(*) from public.docs where col='annr')=2 and (select count(*) from public.docs where col='ann')=0;
select pg_temp.bad('T14 a worker cannot send', $q$select public.ann_save('{"id":"b52345678","k":"w","x":"م"}',null)$q$);
select pg_temp.bad('T15 …nor stop', $q$select public.ann_stop('b12345678')$q$);
select pg_temp.bad('T16 …nor run the sending', $q$select public.ann_send('b12345678')$q$);
select 'T17 he read it', public.ann_seen('n22222222222222222222222222222222b12345678')->>'ok'='true';
select 'T18 not in the name of another', public.ann_seen('n33333333333333333333333333333333b12345678')->>'ok'='false';
reset role;
select 'T19 kept: one of two', (select count(*) from public.docs where col='annr' and data->>'ann'='b12345678' and data ? 'seen')=1 and (select (data->>'read')::boolean from public.docs where path='fnotes/n22222222222222222222222222222222b12345678');
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
set role authenticated;
select pg_temp.bad('T20 not written around the functions', $q$insert into public.docs(path,col,data) values('ann/b99999999','ann','{}')$q$);
select 'T21 stopped', public.ann_stop('b12345678')->>'ok'='true';
reset role;
select 'T22 out of the bells, window off, who read it is kept', (select count(*) from public.docs where col='fnotes' and data->>'title'='انتباه، أمطار غداً')=0 and (select count(*) from public.docs where col='annr' and data->>'ann'='b12345678' and data ? 'off')=2 and (select count(*) from public.docs where col='annr' and data->>'ann'='b12345678' and data ? 'seen')=1;
update public.docs set data=data||jsonb_build_object('sentAt',1,'at',1) where col in ('ann','annr');
select public.ann_scan() as x \gset
select 'T23 90 days: gone', (select count(*) from public.docs where col in ('ann','annr'))=0;
