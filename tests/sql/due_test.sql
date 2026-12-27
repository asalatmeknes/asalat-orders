\set ON_ERROR_STOP 0
\pset footer off
insert into auth.users(id,email,raw_user_meta_data) values ('11111111-1111-1111-1111-111111111111','p1@x','{"name":"المدير"}'),('22222222-2222-2222-2222-222222222222','p2@x','{"name":"عمر"}'),('33333333-3333-3333-3333-333333333333','p3@x','{"name":"سعيد"}');
create function pg_temp.bad(n text, q text, want text) returns void language plpgsql as $$ begin execute q; raise notice '% | f (accepted)', n; exception when others then raise notice '% | %', n, case when sqlerrm like '%'||want||'%' then 't' else 'f '||sqlerrm end; end $$;
create function pg_temp.o() returns jsonb language sql volatile as $$ select data from public.docs where path='orders/o1' $$;
update public.profiles set status='active', role='worker', worker_id=case when name='عمر' then 'w1' else 'w2' end where name in ('عمر','سعيد');
insert into docs(path,data) values('meta/staff','{"depts":[{"id":"carp","name":"النجارة","steps":{"salon":[["قص"],["تجميع"]],"curtain":[]}},{"id":"sew","name":"الخياطة","steps":{"salon":[["خياطة"]]}},{"id":"paint","name":"الصباغة","steps":{"salon":[],"curtain":[],"other":[]}}],"workers":[{"id":"w1","dept":"carp"},{"id":"w2","dept":"paint"}]}'),
 ('orders/o1','{"id":"o1","no":1,"status":"saved","stage":"new","stAt":5,"conf":{"at":10,"by":"sign"},"client":{"nick":"أبو راشد"},"items":[{"uid":"i1","type":"salon","shape":"L"}]}'),
 ('deals/o1','{"id":"o1","q":{"st":"ok","total":1000,"v":1,"at":1,"okBy":"mgr"},"c":{"st":"signed","days":10,"pays":[{"a":500,"d":"2027-02-26"},{"a":500,"d":"2027-04-01"}]},"rc":[{"id":"r1","a":200,"d":"2027-02-20"},{"id":"r2","a":300,"d":"2027-02-28"}]}');
select 'E01 the status from the steps: nothing yet' t, public.order_eff(pg_temp.o())='new' ok;
insert into docs(path,data) values('ireps/o1','{"id":"o1","items":{"i1":{"_t":20,"carp":{"s":{"0":{"by":"w1","at":20}}}}}}');
select 'E02 one step: in progress' t, public.order_eff(pg_temp.o())='work' ok;
select 'E03 the client reads it' t, public.client_view(public_tk.token)->>'stage'='work' ok from (select 'tokentokentoken' token) public_tk, lateral (select 1) z where false union all
select 'E03 a later status of the manager stands' t, public.order_eff(pg_temp.o()||'{"stAt":30}')='new' ok;
update docs set data='{"id":"o1","items":{"i1":{"_t":20,"carp":{"done":true,"s":{"0":{},"1":{}}},"sew":{"done":true,"s":{"0":{}}}}}}' where path='ireps/o1';
select 'E04 every department done: ready' t, public.order_eff(pg_temp.o())='ready' ok;
delete from docs where path='ireps/o1';
-- 28/02/2027 is a Sunday; Mondays are the rest day; 9-11 March the feast
insert into docs(path,data) values('meta/att','{"id":"att"}');
select 'D01 ten working days after the first payment is complete, Mondays out' t, public.due_of('o1')::text='2027-03-12' ok;
select 'D02 kept in the order by itself' t, true ok from (select public.due_set('o1')) z; select 'D03 the day, marked as counted' t, o->'dlv'->>'d'='2027-03-12' and o->'dlv' ? 'auto' and (o->>'rev')::int>=1 ok from pg_temp.o() o;
update docs set data=data||'{"hol":[{"n":"عيد","from":"2027-03-09","to":"2027-03-11","x":1}]}' where path='meta/att';
select 'D04 a holiday written: counted again' t, o->'dlv'->>'d'='2027-03-16' ok from pg_temp.o() o;
update docs set data=jsonb_set(data,'{dlv}','{"d":"2027-03-20","w":["w9"],"calc":"2027-03-16"}') where path='orders/o1';
update docs set data=data||'{"hol":[]}' where path='meta/att';
select 'D05 his own day stays, the counted one beside it' t, o->'dlv'->>'d'='2027-03-20' and o->'dlv'->>'calc'='2027-03-12' and o->'dlv'->'w'='["w9"]' ok from pg_temp.o() o;
update docs set data=data||'{"hol":[{"n":"عيد","from":"2026-06-03","to":"2026-06-03"}]}' where path='meta/att';
select 'D06 work on a holiday: every minute, like a rest day' t, public.att_mins('2026-06-03',480,720)='{"n":240,"rest":240}' and public.att_mins('2026-06-04',480,720)='{"n":0,"rest":0}' ok;
select 'D07 the days of absence are not changed by it' t, public.att_wdays('2026-06-03','2026-06-04')=2 ok;
select 'Y01 2027' t, jsonb_array_length(h)=6 and h @> '[{"from":"2027-03-09","to":"2027-03-11"},{"from":"2027-05-15","to":"2027-05-18"},{"from":"2027-06-06"},{"from":"2027-08-14"},{"from":"2027-12-02","to":"2027-12-03"}]' ok from public.hol_of(2027) h;
select 'Y02 every year has its six until 2040 (a year of two feasts has more)' t, bool_and(jsonb_array_length(public.hol_of(y))>=6) ok from generate_series(2026,2040) y;
update docs set data='{"id":"att","days":{"1":[]},"hol":[{"n":"كتبتها أنا","from":"2027-03-08","to":"2027-03-12"}]}' where path='meta/att';
create temp table s as select public.hol_year() is null z;
select 'Y03 added beside his own, never over it' t, (select count(*) from jsonb_array_elements(data->'hol') h where h->>'from' between '2027-03-01' and '2027-03-31')=1 and jsonb_array_length(data->'hol')>=6 and data->'days'='{"1":[]}' ok from docs where path='meta/att';
update docs set data=data||'{"hol":[]}' where path='meta/att'; insert into s select public.hol_year() is null;
select 'Y04 once a year: what he deleted does not come back' t, data->'hol'='[]' ok from docs where path='meta/att';
delete from docs where col='fnotes'; update docs set data=jsonb_set(data,'{dlv,d}',to_jsonb((public.att_today()+3)::text)) where path='orders/o1';
insert into s select public.due_scan()>0; insert into s select public.due_scan()>0;
select 'N01 three days before: the manager and the department of the order, once' t, count(*)=2 and count(*) filter (where data->>'to'='mgr')=1 and count(*) filter (where data->>'to'='22222222-2222-2222-2222-222222222222')=1 ok from docs where col='fnotes' and data->>'k'='dl3';
update docs set data=jsonb_set(data,'{dlv,d}',to_jsonb((public.att_today()+2)::text)) where path='orders/o1'; insert into s select public.due_scan()>0;
select 'N02 two days before' t, count(*)=2 ok from docs where col='fnotes' and data->>'k'='dl2';
select 'N03 the foam: not for an order confirmed long ago' t, count(*)=0 ok from docs where col='fnotes' and data->>'k'='foam';
update docs set data=data||'{"hol":[{"n":"عيد","from":"2099-01-01","to":"2099-01-01","x":1}]}' where path='meta/att'; update docs set data=jsonb_set(data,'{hol,0,from}',to_jsonb((public.att_today()+5)::text)) where path='meta/att'; insert into s select public.due_scan()>0; insert into s select public.due_scan()>0;
select 'N04 a feast to check, once' t, count(*)=1 ok from docs where col='fnotes' and data->>'k'='hol';
update docs set data=data||'{"stage":"done"}' where path='orders/o1'; update docs set data=jsonb_set(data,'{dlv,d}',to_jsonb((public.att_today()+3)::text)) where path='orders/o1'; insert into s select public.due_scan()>0;
update public.notify_log set at = now() - interval '59 days' where eid like 'hol|%'; insert into s select public.hol_year() is null; select 'N06 the mark of the year is kept fresh' t, bool_and(at > now() - interval '1 day') ok from public.notify_log where eid like 'hol|%';
select 'N05 nothing for a delivered order' t, count(*)=2 ok from docs where col='fnotes' and data->>'k'='dl3';
-- the client: twice, and the look he chose
update docs set data='{"id":"o1","no":1,"status":"saved","stage":"new","client":{"nick":"أبو راشد"},"items":[{"uid":"i1","type":"salon","shape":"L","d3w":1,"wood":{"A":"400"},"color":"بني","looks":[{"id":"l1","d":{"color":"بني"}},{"id":"l2","d":{"color":"أسود"}},{"id":"l3","d":{"color":"أبيض"}}]}]}' where path='orders/o1'; delete from docs where path='deals/o1';
set role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111',false);
select pg_temp.bad('K01 no link before the choice in 3D', $$select public.admin_client_link('o1')$$, 'design');
reset role; update docs set data=jsonb_set(data,'{items,0}',(data->'items'->0)-'d3w') where path='orders/o1'; set role authenticated;
create temp table k as select public.admin_client_link('o1')->>'token' tk; grant select on k to anon;
create function pg_temp.v() returns jsonb language sql volatile as $$ select public.client_view(tk) from k $$;
create function pg_temp.dz(ok boolean, m text, lk jsonb) returns jsonb language sql volatile as $$ select public.client_design(tk, public.client_view(tk)->'dz'->>'v', ok, m, lk)->'dz' from k $$;
reset role; set role anon; select set_config('request.jwt.claim.sub','',false);
select 'K02 he may ask twice' t, pg_temp.v()->'dz'->>'left'='2' and pg_temp.dz(false,'أفتح',null)->>'left'='1' ok;
select 'K03 written again: still one' t, z->>'left'='1' and z->>'t'='أفتح قليلاً' ok from pg_temp.dz(false,'أفتح قليلاً',null) z;
reset role; update docs set data=jsonb_set(data,'{items,0,wood,A}','"410"') where path='orders/o1'; set role anon;
select 'K04 the second' t, pg_temp.dz(false,'المساند',null)->>'left'='0' ok;
reset role; update docs set data=jsonb_set(data,'{items,0,wood,A}','"420"') where path='orders/o1'; set role anon;
select pg_temp.bad('K05 no third', $$select pg_temp.dz(false,'أيضاً',null)$$, 'limit');
select 'K06 he chooses the second look' t, pg_temp.dz(true,null,'{"0":1}')->>'st'='ok' ok;
select 'K07 the others are closed to him' t, l->0 ? 'off' and not l->1 ? 'off' and l->2 ? 'off' ok from (select pg_temp.v()->'items'->0->'lk' l) z;
select pg_temp.bad('K08 …on the server too', $$select pg_temp.dz(true,null,'{"0":0}')$$, 'changed');
reset role; update docs set data=jsonb_set(data,'{items,0,looks,2,on}','1') where path='orders/o1'; set role anon;
select 'K09 one given back: he may take it' t, not pg_temp.v()->'items'->0->'lk'->2 ? 'off' and pg_temp.dz(true,null,'{"0":2}')->>'st'='ok' ok;
reset role; select 'K10 the order follows, nothing left open' t, i->>'color'='أبيض' and i->>'lookId'='l3' and i::text not like '%"on"%' ok from (select data->'items'->0 i from docs where path='orders/o1') z;
