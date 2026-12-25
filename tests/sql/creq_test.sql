\set ON_ERROR_STOP 0
\pset footer off
-- 21/12: the client's requests from his tracking page (supabase/client_requests.sql)
insert into auth.users(id,email,raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111','p1@x','{"name":"المدير"}'),('22222222-2222-2222-2222-222222222222','p2@x','{"name":"عمر"}');
create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub',u,false) $$;
create function pg_temp.err(q text) returns boolean language plpgsql as $$ begin execute q; return false; exception when others then return true; end $$;
create function pg_temp.errm(q text) returns text language plpgsql as $$ begin execute q; return ''; exception when others then return sqlerrm; end $$;
set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.admin_set_profile('22222222-2222-2222-2222-222222222222','active','worker','عمر','w1');
insert into docs(path,data) values('orders/o1', jsonb_build_object('id','o1','no',62,'status','saved','stage','done','client',jsonb_build_object('nick','أم سلطان','name','فاطمة','phone','0522'),
  'items','[{"uid":"i1","type":"salon","room":"الصالة"}]'::jsonb));
insert into docs(path,data) values('orders/o2', jsonb_build_object('id','o2','no',63,'status','saved','stage','work','client',jsonb_build_object('nick','أبو خالد')));
create temp table k as select public.admin_client_link('o1')->>'token' tk, public.admin_client_link('o2')->>'token' tk2;
reset role; grant select on k to anon; delete from docs where col='fnotes';
create temp table h as select public.creq_folder(tk) f, public.creq_folder(tk2) f2 from k; grant select on h to anon;

set role anon; select pg_temp.as_user('');
select 'R01 the page gets its upload folder, not the token' t, (public.client_view((select tk from k))->>'up') = (select f from h) and (select f from h) <> (select tk from k) and (public.client_view((select tk from k))->>'canreq')::boolean ok;
select 'R02 the client may put a photo in his own folder' t, not pg_temp.err(format($q$insert into storage.objects(bucket_id,name) values('media','c/%s/p1abcdef.jpg')$q$, (select f from h))) ok;
select 'R03 …not in another folder, nor a strange name' t, pg_temp.err($q$insert into storage.objects(bucket_id,name) values('media','c/0000000000000000000000000000000000000000000000000000000000000000/p1abcdef.jpg')$q$)
   and pg_temp.err(format($q$insert into storage.objects(bucket_id,name) values('media','c/%s/../x.jpg')$q$, (select f from h)))
   and pg_temp.err($q$insert into storage.objects(bucket_id,name) values('media','m/202612/x.jpg')$q$) ok;
insert into storage.objects(bucket_id,name) select 'media','c/'||f||'/v1abcdef.mp4' from h;
select 'R04 a request with text, a photo and a video' t, (public.client_req_send((select tk from k),'rq000001','repair','المسند الأيمن يتحرك',
   jsonb_build_array(jsonb_build_object('path','c/'||(select f from h)||'/p1abcdef.jpg','kind','image','type','image/jpeg','size',1200),
                     jsonb_build_object('path','c/'||(select f from h)||'/v1abcdef.mp4','kind','video','type','video/mp4','size',90000)))->'req'->>'status') = 'new' ok;
select 'R05 sent twice: kept once' t, (public.client_req_send((select tk from k),'rq000001','repair','المسند الأيمن يتحرك','[]')->>'ok')::boolean ok;
select 'R06 a file that was not uploaded is refused' t, pg_temp.errm(format($q$select public.client_req_send('%s','rq000002','repair','x',jsonb_build_array(jsonb_build_object('path','c/%s/none1234.jpg','kind','image')))$q$, (select tk from k), (select f from h))) like '%bad_media%' ok;
select 'R07 a file of another link is refused' t, pg_temp.errm(format($q$select public.client_req_send('%s','rq000003','ask','x',jsonb_build_array(jsonb_build_object('path','c/%s/p1abcdef.jpg','kind','image')))$q$, (select tk2 from k), (select f from h))) like '%bad_media%' ok;
select 'R08 an «استفسار» needs text and takes no video' t, pg_temp.errm(format($q$select public.client_req_send('%s','rq000004','ask','',jsonb_build_array(jsonb_build_object('path','c/%s/p1abcdef.jpg','kind','image')))$q$, (select tk from k), (select f from h))) like '%empty%'
   and pg_temp.errm(format($q$select public.client_req_send('%s','rq000004','ask','سؤال',jsonb_build_array(jsonb_build_object('path','c/%s/v1abcdef.mp4','kind','video')))$q$, (select tk from k), (select f from h))) like '%bad_media%' ok;
select 'R09 an empty request is refused, a wrong kind too' t, pg_temp.errm(format($q$select public.client_req_send('%s','rq000005','edit','  ','[]')$q$, (select tk from k))) like '%empty%'
   and pg_temp.errm(format($q$select public.client_req_send('%s','rq000005','sell','x','[]')$q$, (select tk from k))) like '%bad_kind%' ok;
select 'R10 a wrong token sends nothing' t, pg_temp.errm($q$select public.client_req_send(repeat('a',64),'rq000006','edit','x','[]')$q$) like '%bad_link%' ok;
select public.client_req_send((select tk from k),'rq000007','ask','كيف أنظف القماش؟',jsonb_build_array(jsonb_build_object('path','c/'||(select f from h)||'/p1abcdef.jpg','kind','image')));
select 'R11 anon cannot read the requests' t, (select count(*) from docs where col='creqs')=0 ok;
reset role;
select 'R12 the manager is told: one notice per request, with the order and the nickname' t,
  (select count(*) from docs where col='fnotes' and data->>'k'='creq' and data->>'to'='mgr' and data->>'oid'='o1' and data->>'crid'='rq000001' and data->>'title'='أم سلطان')=1
  and (select count(*) from docs where col='fnotes' and data->>'k'='cask')=0 ok;
select 'R13 the request: numbered, the order, the files as assets, no phone' t, (select (data->>'no')::int>0 and data->>'ono'='62' and jsonb_array_length(data->'media')=2 and data->'media'->0->>'asset' like 'c/%' and data::text not like '%0522%' from docs where path='creqs/rq000001') ok;

set role authenticated; select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select 'R14 a worker cannot read them nor answer' t, (select count(*) from docs where col='creqs')=0 and pg_temp.err($q$select public.creq_answer('rq000001','x',0)$q$) ok;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select 'R15 the manager reads them' t, (select count(*) from docs where col='creqs')=2 ok;
select 'R16 a reply needs text' t, pg_temp.errm($q$select public.creq_answer('rq000001','  ',150)$q$) like '%empty%' ok;
select 'R17 a reply with a fee waits for the client' t, public.creq_answer('rq000001','سيزوركم الفني يوم الخميس',150)->'data'->>'status'='fee' ok;
select 'R18 cannot answer twice' t, pg_temp.err($q$select public.creq_answer('rq000001','x',0)$q$) ok;
select 'R19 an «استفسار» answered is closed, never a fee' t, (select d->>'status'='ans' and d->'fee' is null from (select public.creq_answer('rq000007','بقطعة مبللة',99)->'data' d) x) ok;
reset role; set role anon;
create temp table v as select public.client_view((select tk from k)) j;
select 'R20 the client sees his requests, newest first, the reply and the fee' t, (select jsonb_array_length(j->'reqs')=2 and j->'reqs'->0->>'id'='rq000007' and j->'reqs'->1->>'fee'='150' and j->'reqs'->1->>'reply' like 'سيزوركم%' and (j->'reqs'->1->>'img')::int=1 and (j->'reqs'->1->>'vid')::int=1 from v) ok;
select 'R21 …nothing of the files or of the manager' t, (select j::text not like '%asset%' and j::text not like '%c/%' and j::text not like '%hist%' from v) ok;
select 'R22 another order''s link does not see them' t, jsonb_array_length(public.client_view((select tk2 from k))->'reqs')=0 ok;
select 'R23 another link cannot answer the fee' t, pg_temp.errm(format($q$select public.client_req_fee('%s','rq000001',true)$q$, (select tk2 from k))) like '%not_found%' ok;
select 'R24 the client accepts the fee: the work starts' t, public.client_req_fee((select tk from k),'rq000001',true)->'req'->>'status'='work' ok;
select 'R25 accepted twice: no error, no change' t, public.client_req_fee((select tk from k),'rq000001',true)->'req'->>'status'='work' and pg_temp.err(format($q$select public.client_req_fee('%s','rq000001',false)$q$, (select tk from k))) ok;
reset role;
select 'R26 the manager is told of the answer' t, (select count(*) from docs where col='fnotes' and data->>'k'='cfee' and data->>'crid'='rq000001')=1 ok;
set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select 'R27 the manager marks it done' t, public.creq_set('rq000001','done')->'data'->>'status'='done' and pg_temp.err($q$select public.creq_set('rq000001','done')$q$) ok;
reset role; set role anon;
select public.client_req_send((select tk from k),'rq000008','add','أريد مخدتين','[]');
reset role; set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.creq_answer('rq000008','سعر المخدتين',300);
reset role; set role anon;
select 'R28 refusing the fee cancels the request' t, public.client_req_fee((select tk from k),'rq000008',false)->'req'->>'status'='no' ok;
reset role;
select 'R29 …and the manager is told' t, (select count(*) from docs where col='fnotes' and data->>'k'='cfeex')=1 ok;
set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
-- 22/12: the reason of a refusal, the second offer, the reason of a cancel
set role anon;
select public.client_req_send((select tk from k),'pr000001','repair','المسند','[]');
reset role; set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.creq_answer('pr000001','الفني يوم الخميس',500);
reset role; set role anon;
select 'R40 «سبب آخر» needs a note' t, pg_temp.errm(format($q$select public.client_req_fee('%s','pr000001',false,'other','  ')$q$, (select tk from k))) like '%need_note%' ok;
select 'R41 an unknown reason is refused' t, pg_temp.errm(format($q$select public.client_req_fee('%s','pr000001',false,'xx',null)$q$, (select tk from k))) like '%bad_why%' ok;
select 'R42 «السعر مرتفع» on the first offer keeps it open (feeno), with the reason' t, (select r->>'status'='feeno' and r->>'why'='price' and r->'offers'->0->>'fee'='500' and r->>'cx' is null from (select public.client_req_fee((select tk from k),'pr000001',false,'price','غالي شوي')->'req' r) x) ok;
reset role;
select 'R43 the manager is told the reason' t, (select count(*) from docs where col='fnotes' and data->>'k'='cfeex' and data->>'crid'='pr000001' and data->>'why'='price' and data->>'wnote'='غالي شوي')=1 ok;
set role authenticated; select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select 'R44 a worker cannot make an offer' t, pg_temp.errm($q$select public.creq_offer('pr000001',400)$q$) like '%forbidden%' ok;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select 'R45 the second offer: waits for the client again, offer 2' t, (select d->>'status'='fee' and d->>'offer'='2' and d->>'fee'='400' and d->'why' is null from (select public.creq_offer('pr000001',400)->'data' d) x) ok;
select 'R46 no third offer' t, pg_temp.errm($q$select public.creq_offer('pr000001',300)$q$) like '%bad_step%' ok;
reset role; set role anon;
select 'R47 refusing the second offer (even «السعر مرتفع») closes it: cancelled, both offers kept' t, (select r->>'status'='no' and r->>'cx'='fee' and jsonb_array_length(r->'offers')=2 and r->'offers'->1->>'fee'='400' from (select public.client_req_fee((select tk from k),'pr000001',false,'price',null)->'req' r) x) ok;
select public.client_req_send((select tk from k),'pr000002','repair','x','[]');
reset role; set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.creq_answer('pr000002','ok',200);
reset role; set role anon;
select 'R48 any other reason cancels at once' t, public.client_req_fee((select tk from k),'pr000002',false,'self',null)->'req'->>'status'='no' ok;
select public.client_req_send((select tk from k),'pr000003','edit','x','[]');
reset role; set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select 'R49 the manager must give a reason to cancel' t, pg_temp.errm($q$select public.creq_set('pr000003','cancel')$q$) like '%empty%' ok;
select 'R50 …kept with the cancel' t, (select d->>'status'='no' and d->>'cx'='mgr' and d->>'cxWhy'='القطعة غير متوفرة' from (select public.creq_set('pr000003','cancel',null,'القطعة غير متوفرة')->'data' d) x) ok;
reset role; set role anon;
select 'R51 the client sees why it was cancelled' t, public.client_view((select tk from k))::text like '%القطعة غير متوفرة%' ok;
reset role; set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select 'R30 a reply without a fee starts the work at once' t, (select public.client_req_send((select tk from k),'rq000009','edit','تغيير القماش','[]') is not null)
   and public.creq_answer('rq000009','تم',0)->'data'->>'status'='work' ok;
select 'R31 the manager links the follow-up he made' t, public.creq_set('rq000009','fid','fabc123')->'data'->>'fid'='fabc123' ok;
reset role; set role anon;
reset role; set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select 'R31b 21/12: «أُبلغ الزبون» is kept for the current status' t, (public.creq_set('rq000009','told')->'data'->'told'->>'work') is not null ok;
reset role; set role anon;
select 'R32 the follow-up id is not shown to the client' t, public.client_view((select tk from k))::text not like '%fabc123%' ok;
reset role;
-- flood: 10 a day for one order
set role anon;
select 'R32b 21/12: before delivery no «خدمة ما بعد البيع»' t, pg_temp.errm(format($q$select public.client_req_send('%s','nd000001','repair','x','[]')$q$, (select tk2 from k))) like '%not_delivered%' ok;
reset role;
do $$ declare i int; begin for i in 1..10 loop perform public.client_req_send((select tk2 from k),'fl'||lpad(i::text,6,'0'),'ask','x','[]'); end loop; end $$;
set role anon;
select 'R33 …but «استفسار» at any time; at most 10 requests a day for one order' t, (select count(*) from docs where col='creqs' and data->>'order'='o2')=10 and pg_temp.errm(format($q$select public.client_req_send('%s','fl0000xx','ask','x','[]')$q$, (select tk2 from k))) like '%too_many%' ok;
reset role;
-- a cancelled order or a stopped link: nothing more
update docs set data = data || '{"status":"canceled"}' where path='orders/o2';
set role anon;
select 'R34 a cancelled order cannot send, upload nor see the form' t, pg_temp.errm(format($q$select public.client_req_send('%s','zz000001','edit','x','[]')$q$, (select tk2 from k))) like '%bad_link%'
   and pg_temp.err(format($q$insert into storage.objects(bucket_id,name) values('media','c/%s/p2abcdef.jpg')$q$, (select f2 from h)))
   and not coalesce((public.client_view((select tk2 from k))->>'canreq')::boolean, false) ok;
reset role;
update docs set data = data || jsonb_build_object('dates',jsonb_build_object('delivered',public.fnow()-31::bigint*86400000)) where path='orders/o1';
set role anon;
select 'R35 21/12: 31 days after delivery the link still works' t, (public.client_req_send((select tk from k),'zz000002','edit','x','[]')->>'ok')::boolean ok;
reset role;
set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select 'R36 21/12: deleting moves the request to the trash (kept, files kept)' t, (public.creq_set('rq000007','delete')->'data'->>'deleted') is not null and (select count(*) from docs where path='creqs/rq000007')=1 ok;
select 'R36b …a deleted request cannot be answered nor changed' t, pg_temp.errm($q$select public.creq_set('rq000007','done')$q$) like '%deleted%' ok;
reset role; set role anon;
select 'R36c …and the client no longer sees it' t, public.client_view((select tk from k))::text not like '%rq000007%' ok;
reset role; set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select 'R36d restore brings it back to the client' t, (public.creq_set('rq000007','restore')->'data'->>'deleted') is null ok;
reset role; set role anon;
select 'R36e …seen again' t, public.client_view((select tk from k))::text like '%rq000007%' ok;
reset role; set role authenticated; select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
create temp table dl as select public.creq_set('rq000007','purge') r;
select 'R36f purge: gone for good, its files are given back to remove' t, (select jsonb_array_length(r->'media')=1 from dl) and (select count(*) from docs where path='creqs/rq000007')=0 ok;
reset role; set role authenticated; select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select 'R36g a worker cannot delete' t, pg_temp.errm($q$select public.creq_set('rq000009','delete')$q$) like '%forbidden%' ok;
reset role;
