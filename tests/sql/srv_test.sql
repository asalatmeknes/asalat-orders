\set ON_ERROR_STOP 0
\pset footer off
insert into auth.users(id,email,raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111','p1@x','{"name":"المدير"}'),('22222222-2222-2222-2222-222222222222','p2@x','{"name":"عمر"}'),('33333333-3333-3333-3333-333333333333','p3@x','{"name":"علي"}'),('44444444-4444-4444-4444-444444444444','p4@x','{"name":"سعد"}');
create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub',u,false) $$;
create function pg_temp.err(q text) returns text language plpgsql as $$ begin execute q; return ''; exception when others then return sqlerrm; end $$;
set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.admin_set_profile('22222222-2222-2222-2222-222222222222','active','worker','عمر','w1');
select public.admin_set_profile('33333333-3333-3333-3333-333333333333','active','worker','علي','w2');
select 'S01 the manager saves the book' t, public.srv_save('book','{"L":[{"id":"n1","c":"pk","z":3,"b":"الذيد","r":[{"e":"دبي","v":300}]},{"id":"n2","c":"pk","z":3,"b":"الذيد","r":[]}],"P":["w1"]}')->>'ok'='true' ok;
select 'S02 nobody writes the documents directly' t, pg_temp.err($q$insert into docs(path,data) values('srv/q9','{"id":"q9"}')$q$)<>'' ok;
select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
select 'S03 a worker reads the book' t, count(*)=1 ok from docs where col='srv';
select 'S04 a worker cannot save the book' t, pg_temp.err($q$select public.srv_save('book','{"L":[],"P":["w2"]}')$q$)='forbidden' ok;
select 'S05 a worker not in charge cannot make a request' t, pg_temp.err($q$select public.srv_save('q','{"id":"q1"}')$q$)='forbidden' ok;
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select 'S06 the worker in charge makes a request, in his own name' t, public.srv_save('q','{"id":"q1","u":"w2","b":"الذيد","e":"عجمان","A":{"n1":{"p":200}}}')->>'ok'='true' ok;
select 'S06b' t, data->>'u'='w1' ok from docs where path='srv/q1';
select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
select 'S07 another worker does not see it' t, count(*)=0 ok from docs where path='srv/q1';
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select 'S08 the manager sees it and confirms: the price is written in the book' t, public.srv_save('q','{"id":"q1","u":"w1","b":"الذيد","e":"عجمان","A":{},"w":"n1","wv":200}')->>'ok'='true' ok;
select 'S08b' t, data->'L'->0->'r'='[{"e":"دبي","v":300},{"e":"عجمان","v":200}]' and data->'L'->0 ? 'd' and data->'L'->1->'r'='[]' and data->'P'='["w1"]' ok from docs where path='srv/book';
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select 'S09 the second one is told it is closed' t, pg_temp.err($q$select public.srv_save('q','{"id":"q1","b":"الذيد","e":"عجمان","A":{},"w":"n2","wv":100}')$q$)='closed' ok;
select 'S10 a bad id refused' t, pg_temp.err($q$select public.srv_save('q','{"id":"../orders/o1"}')$q$)='bad' ok;
select 'S11 he removes his request' t, public.srv_save('q','{"id":"q1","del":1}')->>'ok'='true' ok;
select 'S11b' t, count(*)=0 ok from docs where path='srv/q1';
reset role; set role anon; select pg_temp.as_user('');
select 'S12 without an account: nothing' t, (select count(*) from docs where col='srv')=0 and pg_temp.err($q$select public.srv_save('book','{}')$q$)<>'' ok; reset role;
