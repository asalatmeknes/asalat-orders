\set ON_ERROR_STOP 0
\pset footer off
insert into auth.users(id,email,raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111','p1@x','{"name":"المدير"}'),
 ('22222222-2222-2222-2222-222222222222','p2@x','{"name":"عمر"}');
create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub',u,false) $$;
set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.admin_set_profile('22222222-2222-2222-2222-222222222222','active','worker','عمر','w1');
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select 'G01 no device yet' t, not public.push_has_sub('https://push.example/a') ok;
select public.push_sub('https://push.example/a','k','a','ua');
select 'G02 device registered' t, public.push_has_sub('https://push.example/a') ok;
select 'G03 worker reports notifications off' t, (public.push_lost()->>'ok')::bool ok;
select 'G04 second report the same day counted once' t, (public.push_lost()->>'dup')::bool ok;
select 'G05 worker cannot read the managers'' note' t, count(*)=0 ok from docs where col='fnotes' and data->>'k'='pushoff';
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select 'G06 manager has one note, with the worker''s name' t, count(*)=1 and max(data->>'from')='عمر' ok from docs where col='fnotes' and data->>'k'='pushoff';
select 'G07 manager does not see the worker''s device' t, not public.push_has_sub('https://push.example/a') ok;
select 'G08 a manager reporting is ignored' t, not (public.push_lost()->>'ok')::bool ok;
reset role;
set role anon;
do $$ begin perform public.push_lost(); raise notice 'G09 FAIL'; exception when others then raise notice 'G09 ok: not for anonymous'; end $$;
