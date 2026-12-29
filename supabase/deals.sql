-- =====================================================================
-- Asalat Orders — the price offer, the contract and the payments of an order, and what the client's page shows (decisions of 23/12). visits.sql comes first.
-- Run AFTER attendance.sql and BEFORE client_link.sql / client_requests.sql (client_view calls deal_client). Re-runnable, changes no data.
--   deals/<order id> = { id, ono,
--     q:  { v, st 'draft'|'sent'|'ok'|'no', lines:[{d,q,p,g,k,u,n}], disc, dt, dv, ship, em, no, hi, vat, trn, sub, tax, total, note, until, at, okAt, okBy 'client'|'mgr', why, seen },
--     c:  { no, st 'draft'|'sent'|'signed'|'skip', date, name, idn, phone, email, days, storage, fine, notes, sp:{}, pays:[{a,d}], party:{}, terms:[], at,
--           sig:{n, at, p:[...]}, sha }          the text is copied into the contract: a later change of the terms never touches it
--     25/12: q,c: code, rcv:{at,by,how 'wa'|'hand',why,rep} the WhatsApp message received · dl:{at,code,rcv} received by the client · oq:[offers replaced] · wx:[conversations exported]
--     rc: [ { id, a, d, how, note, at, by, x } ]  what was received (x = cancelled, kept)
--     27/12: inf:{st 'sent'|'back'|'ok', at, name, idn, phone, email, bad:[fields], why, okAt} what the client wrote for the contract, checked by the manager before it is made; its pictures: cidp/<order>.f/.b (due.sql)
--     force  the page opened whole by hand · old:[contracts cancelled] · hist:[...] }
-- The client's page (his secret link): the offer only → once agreed, the contract → signed, the first payment → received, everything.
-- An order without a deal keeps the page it has today. Prices, contract and payments: the manager only, never a worker.
-- Nothing is paid through the app: the manager writes what he received.
-- =====================================================================
create sequence if not exists public.deal_no_seq;
revoke all on sequence public.deal_no_seq from public, anon, authenticated;

drop policy if exists docs_deals_read on public.docs;
create policy docs_deals_read on public.docs as restrictive for select to anon, authenticated using (col <> 'deals' or public.is_manager());
drop policy if exists docs_deals_ins on public.docs;
create policy docs_deals_ins on public.docs as restrictive for insert to anon, authenticated with check (split_part(path,'/',1) <> 'deals');
drop policy if exists docs_deals_upd on public.docs;
create policy docs_deals_upd on public.docs as restrictive for update to anon, authenticated using (split_part(path,'/',1) <> 'deals') with check (split_part(path,'/',1) <> 'deals');
drop policy if exists docs_deals_del on public.docs;
create policy docs_deals_del on public.docs as restrictive for delete to anon, authenticated using (split_part(path,'/',1) <> 'deals');

create or replace function public.deal_num(p text, p_max numeric) returns numeric language plpgsql immutable as $$
declare n numeric;
begin
  if coalesce(p,'') !~ '^\d{1,9}(\.\d{1,2})?$' then raise exception 'num'; end if;
  n := p::numeric; if n > p_max then raise exception 'num'; end if; return n;
end $$;
create or replace function public.deal_got(d jsonb) returns numeric language sql immutable as $$
  select coalesce(sum((x->>'a')::numeric),0) from jsonb_array_elements(coalesce(d->'rc','[]'::jsonb)) x where not coalesce((x->>'x')::boolean,false) $$;
-- 29/12 (asked): cheques and the slip of a payment.
--   pays: {a, d, dep, h 'chq', w 'done'|'dlv' (no date: due when the order is finished / delivered, r = it is)}
--   d.chq: [{id, i which payment, a, d, st 'held'|'ok'|'ret'|'paid'|'old', why, fine, fin the fine inside its amount, fp the fine paid, at, by}], its picture cidp/<order>.<id>
--   d.pf: {id, st 'sent'|'back', how, a, at, why} what the client says he paid, its picture cidp/<order>.p, once confirmed cidp/<order>.<payment id>
--   rc: i = the payment it is for, q = the cheque, f = the fine received with it, pf = there is a picture
create or replace function public.deal_chqs(d jsonb) returns setof jsonb language sql immutable as $$
  select x from jsonb_array_elements(coalesce(d->'chq','[]'::jsonb)) x where x->>'st' <> 'old' $$;
-- every cheque of the contract has been handed over: as good as the deposit for starting the work (his rule)
create or replace function public.deal_chq_all(d jsonb) returns boolean language sql immutable as $$
  select coalesce(bool_and(exists(select 1 from jsonb_array_elements(coalesce(d->'chq','[]'::jsonb)) q where (q->>'i')::int = z.i - 1)), false)
    from jsonb_array_elements(coalesce(d->'c'->'pays','[]'::jsonb)) with ordinality z(v,i) where z.v->>'h' = 'chq' $$;
create or replace function public.deal_fines(d jsonb) returns numeric language sql stable set search_path = public as $$
  select coalesce(sum(coalesce((x->>'fine')::numeric,0) + coalesce((x->>'fin')::numeric,0)),0) from public.deal_chqs(d) x where x->>'st' in ('held','ret') $$;
-- which money is for which payment: a cheque pays its own, the rest fills them in order (not the ones a cheque is waiting for)
create or replace function public.deal_alloc(d jsonb) returns jsonb language plpgsql stable set search_path = public as $$
declare P jsonb := coalesce(d->'c'->'pays','[]'::jsonb); n int := jsonb_array_length(P); g numeric[]; pool numeric := 0; x jsonb; k int; v numeric; r jsonb := '[]'::jsonb; q jsonb;
begin
  if n = 0 then return r; end if; g := array_fill(0::numeric, array[n]);
  for x in select z.v from jsonb_array_elements(coalesce(d->'rc','[]'::jsonb)) with ordinality z(v,o) where not coalesce((z.v->>'x')::boolean,false) order by z.o loop
    k := (x->>'i')::int; v := (x->>'a')::numeric;
    if k is not null and k between 0 and n-1 then g[k+1] := g[k+1] + least(v, (P->k->>'a')::numeric - g[k+1]); end if;
  end loop;
  -- what came for a payment is never more than the payment: nothing of it is left over
  pool := public.deal_got(d) - (select coalesce(sum(y),0) from unnest(g) y);
  for k in 0..n-1 loop
    select z into q from public.deal_chqs(d) z where (z->>'i')::int = k limit 1;
    if pool > 0 and not coalesce(q->>'st' in ('held','ret'), false) then v := least(pool, (P->k->>'a')::numeric - g[k+1]); g[k+1] := g[k+1] + v; pool := pool - v; end if;
    r := r || jsonb_build_array((P->k) || jsonb_build_object('left', (P->k->>'a')::numeric - g[k+1], 'i', k) || case when q is null then '{}'::jsonb else jsonb_build_object('q', q) end);
  end loop;
  return r;
end $$;
-- 25/12 (his rule): an agreement or a signature is complete only when the client's WhatsApp message has arrived: the manager presses «وصلتني» (x.rcv).
-- Every offer and contract sent from now on carries a code (x.code), written in the message and on the paper. Without a code = from before this rule: complete.
create or replace function public.deal_ok(x jsonb) returns boolean language sql immutable as $$
  select x is not null and (x ? 'rcv' or not x ? 'code' or coalesce(x->>'okBy','') = 'mgr') $$;
create or replace function public.deal_code() returns text language sql volatile set search_path = public as $$ select upper(substr(md5(gen_random_uuid()::text),1,4)) $$;
-- offer → okwa (agreed, the message awaited) → agreed → contract → signwa (signed, the message awaited) → pay → open
create or replace function public.deal_phase(d jsonb) returns text language sql immutable set search_path = public as $$
  select case when d ? 'lost' then 'closed' when d is null or coalesce((d->>'force')::boolean,false) then 'open'
    when d->'c'->>'st' = 'signed' and not public.deal_ok(d->'c') then 'signwa'
    when coalesce(d->'c'->>'st','') in ('signed','skip') then case when (public.deal_got(d) >= coalesce((d->'c'->'pays'->0->>'a')::numeric, 0) and public.deal_got(d) > 0) or public.deal_chq_all(d) then 'open' else 'pay' end
    when d->'c'->>'st' = 'sent' then 'contract'
    when d->'q'->>'st' = 'ok' then case when public.deal_ok(d->'q') then 'agreed' else 'okwa' end
    when d->'q'->>'st' in ('sent','no') then 'offer' else 'none' end $$;
create or replace function public.deal_h(d jsonb, e jsonb) returns jsonb language sql stable security definer set search_path = public as $$
  select d || jsonb_build_object('hist', coalesce(d->'hist','[]'::jsonb) || jsonb_build_array(e || jsonb_build_object('at', public.fnow()))) $$;

-- the plan of the payments: each one an amount and a date, the sum = the total
create or replace function public.deal_pays(p jsonb, p_total numeric) returns jsonb language plpgsql immutable set search_path = public as $$
declare x jsonb; r jsonb := '[]'::jsonb; s numeric := 0; a numeric; prev date;
begin
  if jsonb_typeof(p) <> 'array' or jsonb_array_length(p) not between 1 and 12 then raise exception 'pays'; end if;
  for x in select * from jsonb_array_elements(p) loop
    a := public.deal_num(x->>'a', 100000000); if a <= 0 then raise exception 'pays'; end if;
    if (x->>'d')::date is null then raise exception 'dates'; end if;
    if coalesce(x->>'w','') not in ('done','dlv') then if prev is not null and (x->>'d')::date < prev then raise exception 'dates'; end if; prev := (x->>'d')::date; end if;
    s := s + a; r := r || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('a', a, 'd', (x->>'d')::date::text, 'dep', case when jsonb_typeof(x->'dep') is not null and x->>'dep' <> '0' then 1 end, 'h', case when x->>'h' = 'chq' then 'chq' end, 'w', case when x->>'w' in ('done','dlv') then x->>'w' end)));
  end loop;
  if s <> p_total then raise exception 'pays'; end if;
  return r;
end $$;

-- everything the manager does
create or replace function public.deal_set(p_order text, p_act text, p jsonb, p_eid text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare o jsonb; d jsonb; q jsonb; c jsonb; x jsonb; L jsonb := '[]'::jsonb; sub numeric := 0; tax numeric := 0; a numeric; n numeric; t text; s jsonb; td date := (now() at time zone 'Asia/Dubai')::date; e jsonb := '{}'::jsonb; fee numeric; disc numeric := 0; ship numeric := 0; dv numeric := 0; zq jsonb; ff numeric := 0;
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  if not public.att_once(p_eid) then return jsonb_build_object('ok', true, 'deal', (select data from public.docs where path = 'deals/' || p_order)); end if;
  perform pg_advisory_xact_lock(hashtext('deal' || p_order));
  select data into o from public.docs where path = 'orders/' || p_order;
  if o is null then raise exception 'not_found'; end if;
  if coalesce(o->>'status','') not in ('saved','draft') then raise exception 'canceled'; end if;   -- a draft too: the offer comes before the order is approved for the workshop
  select data into d from public.docs where path = 'deals/' || p_order;
  if d is null then
    if p_act not in ('offer') then raise exception 'step'; end if;
    d := jsonb_build_object('id', p_order, 'at', public.fnow());
  end if;
  d := d || jsonb_build_object('ono', o->'no');
  q := d->'q'; c := d->'c';
  if d ? 'lost' and p_act <> 'back' then raise exception 'step'; end if;   -- not agreed: opened again first

  if p_act = 'offer' then                         -- write or change the offer (send = the client sees it)
    if coalesce(c->>'st','') in ('sent','signed','skip') then raise exception 'step'; end if;
    -- 27/12 (his rule): no price for the client before he agreed to the design; an offer sent before this rule, with no design asked, goes on
    if coalesce((p->>'send')::boolean,false) and o->>'status' = 'saved' and coalesce(o->>'stage','') in ('','new') and jsonb_typeof(o->'conf') is distinct from 'object' and public.order_design(o) <> '[]'::jsonb
      and (coalesce(o->'dz'->>'st','') <> 'ok' or o->'dz'->'g' is distinct from public.order_design(o))
      and (jsonb_typeof(o->'dz') = 'object' or not (coalesce(q->>'st','draft') <> 'draft' or jsonb_array_length(coalesce(d->'oq','[]'::jsonb)) > 0)) then raise exception 'design'; end if;
    if jsonb_typeof(p->'lines') <> 'array' or jsonb_array_length(p->'lines') not between 1 and 150 then raise exception 'lines'; end if;
    for x in select * from jsonb_array_elements(p->'lines') loop
      t := left(btrim(coalesce(x->>'d','')),200); if t = '' then raise exception 'lines'; end if;
      n := public.deal_num(x->>'q', 9999); a := public.deal_num(x->>'p', 100000000); if n <= 0 then raise exception 'lines'; end if;
      sub := sub + round(n*a,2); L := L || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('d',t,'q',n,'p',a,   -- 25/12: g the product, k the piece, u the unit, n a word beside it
        'g',nullif(left(btrim(coalesce(x->>'g','')),200),''),'k',nullif(left(coalesce(x->>'k',''),10),''),'u',nullif(left(btrim(coalesce(x->>'u','')),20),''),'n',nullif(left(btrim(coalesce(x->>'n','')),200),''))));
    end loop;
    if sub <= 0 then raise exception 'lines'; end if;
    -- 25/12: a discount on the whole offer (percent or amount) and the delivery; the tax is counted on what is left
    dv := public.deal_num(coalesce(nullif(p->>'dv',''),'0'), 100000000); ship := public.deal_num(coalesce(nullif(p->>'ship',''),'0'), 1000000);
    if p->>'dt' = 'f' then disc := dv; else if dv > 100 then raise exception 'num'; end if; disc := round(sub*dv/100,2); end if;
    if disc > sub then raise exception 'num'; end if;
    if coalesce((p->>'vat')::boolean,false) then
      select data into s from public.docs where path = 'meta/settings';
      if coalesce(s->>'lTrn','') !~ '^\d{15}$' then raise exception 'trn'; end if;
      tax := round((sub-disc+ship)*0.05,2);
    end if;
    if (p->>'until')::date < td then raise exception 'dates'; end if;
    -- 25/12: what was sent to the client is never overwritten: every replaced offer stays, with its answer
    if coalesce(q->>'st','') in ('sent','ok','no') then d := d || jsonb_build_object('oq', coalesce(d->'oq','[]'::jsonb) || jsonb_build_array(q || jsonb_build_object('repAt', public.fnow()))); end if;
    fee := public.visit_paid(p_order);                                    -- the visit's fee, already paid, is taken off
    if sub - disc + ship + tax - fee <= 0 then raise exception 'lines'; end if;
    q := jsonb_build_object('v', coalesce((q->>'v')::int,0) + 1, 'st', case when coalesce((p->>'send')::boolean,false) then 'sent' else 'draft' end, 'lines', L, 'vat', tax > 0,
           'sub', sub, 'tax', tax, 'fee', fee, 'total', sub - disc + ship + tax - fee, 'disc', disc, 'dt', case when p->>'dt' = 'f' then 'f' else 'p' end, 'dv', dv, 'ship', ship, 'em', left(btrim(coalesce(p->>'em','')),40), 'no', left(btrim(coalesce(p->>'no','')),30), 'hi', left(btrim(coalesce(p->>'hi','')),1000), 'note', left(btrim(coalesce(p->>'note','')),1000), 'until', (p->>'until')::date::text, 'co', left(btrim(coalesce(p->>'co','')),120), 'wa', left(regexp_replace(coalesce(p->>'wa',''),'\D','','g'),15), 'ch', case when jsonb_typeof(p->'ch') = 'array' then p->'ch' else '[]'::jsonb end, 'at', public.fnow(),
           'ms', case when jsonb_typeof(p->'ms') = 'array' and length((p->'ms')::text) < 40000 then p->'ms' else '[]'::jsonb end,
           'pt', case when jsonb_typeof(p->'pt') = 'object' and length((p->'pt')::text) < 1500 then p->'pt' else '{}'::jsonb end)   -- the company as it was that day, for the paper
         || case when coalesce((p->>'send')::boolean,false) then jsonb_build_object('code', public.deal_code()) else '{}'::jsonb end
         || case when tax > 0 then jsonb_build_object('trn', s->>'lTrn') else '{}'::jsonb end;
    d := (d - 'c' - 'force') || jsonb_build_object('q', q); e := jsonb_build_object('v', q->'v', 'total', q->'total', 'send', q->>'st' = 'sent');
  elsif p_act = 'agreed' then                     -- agreed on WhatsApp: the offer was sent, the client does not have to press
    if coalesce(q->>'st','') not in ('sent','no') then raise exception 'step'; end if;
    d := d || jsonb_build_object('q', (q - 'why') || jsonb_build_object('st','ok','okAt',public.fnow(),'okBy','mgr'));
  elsif p_act in ('contract','skip') then         -- skip = no contract, only the plan of the payments
    if coalesce(q->>'st','') <> 'ok' or coalesce(c->>'st','') in ('signed','skip') then raise exception 'step'; end if;
    if not public.deal_ok(q) then raise exception 'ack'; end if;
    if p_act = 'contract' and c is null and coalesce(d->'inf'->>'st','') <> 'ok' then raise exception 'info'; end if;   -- 27/12: his details first, checked
    if c->>'st' = 'sent' then d := d || jsonb_build_object('old', coalesce(d->'old','[]'::jsonb) || jsonb_build_array(c || jsonb_build_object('voidAt',public.fnow(),'voidWhy','استُبدل بنسخة معدّلة'))); end if;
    x := public.deal_pays(p->'pays', (q->>'total')::numeric);
    if p_act = 'skip' then c := jsonb_build_object('st','skip','pays',x,'at',public.fnow());
    else
      if btrim(coalesce(p->>'name','')) = '' then raise exception 'name'; end if;
      if coalesce(p->>'days','') !~ '^\d{1,3}$' or (p->>'days')::int < 1 then raise exception 'days'; end if;
      if jsonb_typeof(p->'terms') <> 'array' or jsonb_array_length(p->'terms') not between 1 and 60 or length(p::text) > 90000 then raise exception 'terms'; end if;
      c := jsonb_build_object('no', coalesce(c->>'no', to_char(td,'YYYY') || '-' || lpad(nextval('public.deal_no_seq')::text,4,'0')),
        'st', case when coalesce((p->>'send')::boolean,false) then 'sent' else 'draft' end, 'date', td::text, 'name', left(btrim(p->>'name'),120), 'idn', left(btrim(coalesce(p->>'idn','')),40),
        'phone', left(btrim(coalesce(p->>'phone','')),40), 'email', left(btrim(coalesce(p->>'email','')),120), 'days', (p->>'days')::int,
        'storage', public.deal_num(coalesce(nullif(p->>'storage',''),'0'), 100000), 'fine', public.deal_num(coalesce(nullif(p->>'fine',''),'0'), 100000), 'notes', left(btrim(coalesce(p->>'notes','')),2000),
        'sp', coalesce(p->'sp','{}'::jsonb), 'pays', x, 'party', coalesce(p->'party','{}'::jsonb), 'terms', p->'terms', 'total', q->'total', 'at', public.fnow())
        || case when coalesce((p->>'send')::boolean,false) then jsonb_build_object('code', public.deal_code()) else '{}'::jsonb end;
    end if;
    d := d || jsonb_build_object('c', c); e := jsonb_build_object('no', c->'no', 'send', c->>'st' = 'sent');
  elsif p_act = 'cvoid' then                      -- a contract sent or signed is cancelled (kept), a new one can be made
    if c is null or coalesce(c->>'st','') not in ('sent','signed','skip') then raise exception 'step'; end if;
    t := left(btrim(coalesce(p->>'why','')),500); if t = '' then raise exception 'why'; end if;
    if public.deal_got(d) > 0 or exists(select 1 from public.deal_chqs(d)) then raise exception 'paid'; end if;
    d := (d - 'c' - 'force' - 'pf') || jsonb_build_object('old', coalesce(d->'old','[]'::jsonb) || jsonb_build_array(c || jsonb_build_object('voidAt',public.fnow(),'voidWhy',t))); e := jsonb_build_object('no', c->'no', 'why', t);
  elsif p_act = 'pay' then
    if coalesce(c->>'st','') not in ('signed','skip') then raise exception 'step'; end if;
    if c->>'st' = 'signed' and not public.deal_ok(c) then raise exception 'ack'; end if;
    a := public.deal_num(p->>'a', 100000000);
    if coalesce(p->>'pf','') <> '' and (d->'pf'->>'st' is distinct from 'sent' or d->'pf'->>'id' is distinct from p->>'pf') then raise exception 'step'; end if;
    -- 29/12: a returned cheque paid in another way, with its fine
    select z into zq from public.deal_chqs(d) z where z->>'st' = 'ret' and case when coalesce(p->>'chq','') <> '' then z->>'id' = p->>'chq' else coalesce(p->>'pf','') <> '' and (z->>'a')::numeric + coalesce((z->>'fine')::numeric,0) = a end limit 1;
    if coalesce(p->>'chq','') <> '' and zq is null then raise exception 'step'; end if;
    if zq is not null then ff := coalesce((zq->>'fine')::numeric,0) + coalesce((zq->>'fin')::numeric,0); if a <> (zq->>'a')::numeric + coalesce((zq->>'fine')::numeric,0) then raise exception 'much'; end if; a := a - ff; end if;
    if a <= 0 or a > (q->>'total')::numeric - public.deal_got(d) then raise exception 'much'; end if;
    if (p->>'d')::date > td or coalesce(p->>'how','') not in ('cash','bank','cheque','card') then raise exception 'dates'; end if;
    x := jsonb_build_object('id','rc' || replace(gen_random_uuid()::text,'-',''), 'n', jsonb_array_length(coalesce(d->'rc','[]'::jsonb)) + 1, 'a', a, 'd', (p->>'d')::date::text, 'how', p->>'how',
      'note', left(btrim(coalesce(p->>'note','')),300), 'at', public.fnow(), 'by', public.my_name())
      || case when d->'pf'->>'st' = 'sent' then '{"pf":1}'::jsonb else '{}'::jsonb end
      || case when zq is null then '{}'::jsonb else jsonb_build_object('i', zq->'i', 'q', zq->'id') || case when ff > 0 then jsonb_build_object('f', ff) else '{}'::jsonb end end;
    if d->'pf'->>'st' = 'sent' then update public.docs set path = 'cidp/' || p_order || '.' || (x->>'id'), data = data || jsonb_build_object('id', p_order || '.' || (x->>'id')) where path = 'cidp/' || p_order || '.p'; end if;
    d := d - 'pf';
    if zq is not null then d := d || jsonb_build_object('chq', (select jsonb_agg(case when z->>'id' = zq->>'id' then z || jsonb_build_object('st','paid','fp',ff,'fine',0) else z end order by i) from jsonb_array_elements(d->'chq') with ordinality y(z,i))); end if;
    d := d || jsonb_build_object('rc', coalesce(d->'rc','[]'::jsonb) || jsonb_build_array(x)); e := jsonb_build_object('a', a);
  elsif p_act = 'unpay' then
    t := left(btrim(coalesce(p->>'why','')),300); if t = '' then raise exception 'why'; end if;
    if not exists(select 1 from jsonb_array_elements(coalesce(d->'rc','[]'::jsonb)) r where r->>'id' = p->>'id' and not coalesce((r->>'x')::boolean,false)) then raise exception 'not_found'; end if;
    d := d || jsonb_build_object('rc', (select jsonb_agg(case when r->>'id' = p->>'id' then r || jsonb_build_object('x',true,'xwhy',t) else r end order by i) from jsonb_array_elements(d->'rc') with ordinality z(r,i))); e := jsonb_build_object('why', t);
    select r->>'q' into t from jsonb_array_elements(d->'rc') r where r->>'id' = p->>'id';
    if t is not null then d := d || jsonb_build_object('chq', (select jsonb_agg(case when z->>'id' <> t then z when z->>'st' = 'paid' then (z - 'fp') || jsonb_build_object('st','ret','fine', coalesce((z->>'fp')::numeric,0) - coalesce((z->>'fin')::numeric,0)) when z->>'st' = 'ok' then (z - 'fp') || '{"st":"held"}'::jsonb else z end order by i) from jsonb_array_elements(d->'chq') with ordinality y(z,i))); end if;
  elsif p_act = 'pfback' then                     -- the slip he sent: the money did not arrive, or it cannot be read
    t := left(btrim(coalesce(p->>'why','')),300); if d->'pf'->>'st' is distinct from 'sent' or d->'pf'->>'id' is distinct from p->>'id' then raise exception 'step'; end if; if t = '' then raise exception 'why'; end if;
    d := d || jsonb_build_object('pf', (d->'pf') || jsonb_build_object('st','back','why',t)); e := jsonb_build_object('why', t);
  elsif p_act = 'chqget' then                     -- the cheques are in his hand: the picture and the date of each
    if coalesce(c->>'st','') not in ('signed','skip') or (c->>'st' = 'signed' and not public.deal_ok(c)) then raise exception 'step'; end if;
    if jsonb_typeof(p->'L') <> 'array' or jsonb_array_length(p->'L') not between 1 and 12 then raise exception 'step'; end if;
    for x in select * from jsonb_array_elements(p->'L') loop
      if coalesce(x->>'i','') !~ '^\d{1,2}$' or c->'pays'->(x->>'i')::int is null then raise exception 'step'; end if;
      zq := null; select z into zq from public.deal_chqs(d) z where (z->>'i')::int = (x->>'i')::int limit 1;
      if zq is not null and (zq->>'st' <> 'ret' or zq->>'id' is distinct from x->>'re') then raise exception 'step'; end if;
      if zq is null and coalesce(((public.deal_alloc(d))->(x->>'i')::int->>'left')::numeric,0) <> (c->'pays'->(x->>'i')::int->>'a')::numeric then raise exception 'step'; end if;   -- already paid
      if coalesce(x->>'d','') !~ '^\d{4}-\d\d-\d\d$' then raise exception 'dates'; end if;
      if coalesce(x->>'u','') !~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$' or length(x->>'u') > 2000000 then raise exception 'bad'; end if;
      ff := coalesce((zq->>'fine')::numeric,0) + coalesce((zq->>'fin')::numeric,0); a := case when zq is null then (c->'pays'->(x->>'i')::int->>'a')::numeric else (zq->>'a')::numeric - coalesce((zq->>'fin')::numeric,0) end + ff;
      t := 'q' || replace(gen_random_uuid()::text,'-',''); perform public.fput('cidp/' || p_order || '.' || t, jsonb_build_object('id', p_order || '.' || t, 'oid', p_order, 'u', x->'u', 'at', public.fnow()));
      if zq is not null then d := d || jsonb_build_object('chq', (select jsonb_agg(case when z->>'id' = zq->>'id' then z || '{"st":"old"}'::jsonb else z end order by i) from jsonb_array_elements(d->'chq') with ordinality y(z,i))); end if;
      d := d || jsonb_build_object('chq', coalesce(d->'chq','[]'::jsonb) || jsonb_build_array(jsonb_build_object('id',t,'i',(x->>'i')::int,'a',a,'d',(x->>'d')::date::text,'st','held','at',public.fnow(),'by',public.my_name()) || case when ff > 0 then jsonb_build_object('fin',ff) else '{}'::jsonb end));
    end loop; e := jsonb_build_object('n', jsonb_array_length(p->'L'));
  elsif p_act in ('chqok','chqret','chqfine') then -- the bank paid it, or it came back (the manager alone sees the account); the fine put on or taken off
    select z into zq from public.deal_chqs(d) z where z->>'id' = p->>'id' and z->>'st' = case when p_act = 'chqfine' then 'ret' else 'held' end; if zq is null then raise exception 'step'; end if;
    if p_act = 'chqok' then
      ff := coalesce((zq->>'fin')::numeric,0); a := (zq->>'a')::numeric - ff; if a > (q->>'total')::numeric - public.deal_got(d) then raise exception 'much'; end if;
      x := jsonb_build_object('id','rc' || replace(gen_random_uuid()::text,'-',''), 'n', jsonb_array_length(coalesce(d->'rc','[]'::jsonb)) + 1, 'i', zq->'i', 'q', zq->'id', 'a', a, 'd', td::text, 'how', 'cheque', 'note', '', 'at', public.fnow(), 'by', public.my_name()) || case when ff > 0 then jsonb_build_object('f', ff) else '{}'::jsonb end;
      d := d || jsonb_build_object('rc', coalesce(d->'rc','[]'::jsonb) || jsonb_build_array(x)); s := jsonb_build_object('st','ok','okAt',public.fnow()) || case when ff > 0 then jsonb_build_object('fp',ff) else '{}'::jsonb end; e := jsonb_build_object('a', a);
    elsif p_act = 'chqret' then
      t := left(btrim(coalesce(p->>'why','')),200); if t = '' then raise exception 'why'; end if;
      s := jsonb_build_object('st','ret','why',t,'fine',public.deal_num(coalesce(nullif(p->>'fine',''),'0'), 100000),'rat',public.fnow()); e := jsonb_build_object('why', t, 'a', zq->'a');
    else s := jsonb_build_object('fine', public.deal_num(coalesce(nullif(p->>'fine',''),'0'), 100000)); e := s; end if;
    d := d || jsonb_build_object('chq', (select jsonb_agg(case when z->>'id' = zq->>'id' then z || s else z end order by i) from jsonb_array_elements(d->'chq') with ordinality y(z,i)));
  elsif p_act = 'ack' then                        -- «وصلتني»: his message is there (wa); or completed by hand with the reason: signed on paper, no WhatsApp … (hand)
    t := p->>'k'; x := case t when 'q' then q when 'c' then c when 'd' then d->'dl' end;
    if x is null or (t = 'q' and x->>'st' <> 'ok') or (t = 'c' and x->>'st' <> 'signed') then raise exception 'step'; end if;
    if x ? 'rcv' then return jsonb_build_object('ok', true, 'deal', d); end if;
    if p->>'how' = 'hand' then if btrim(coalesce(p->>'why','')) = '' then raise exception 'why'; end if; elsif coalesce(p->>'how','') <> 'wa' then raise exception 'bad'; end if;
    x := x || jsonb_build_object('rcv', jsonb_strip_nulls(jsonb_build_object('at', public.fnow(), 'by', public.my_name(), 'how', p->>'how', 'why', nullif(left(btrim(coalesce(p->>'why','')),300),''))));
    d := d || jsonb_build_object(case t when 'd' then 'dl' else t end, x); e := jsonb_strip_nulls(jsonb_build_object('w', t, 'how', p->>'how', 'why', x->'rcv'->'why'));
  elsif p_act = 'msg' then                        -- the manager opened WhatsApp with his answer (q, c, d) or the receipt of a payment (r)
    t := p->>'k';
    if t = 'r' then
      if not exists(select 1 from jsonb_array_elements(coalesce(d->'rc','[]'::jsonb)) r where r->>'id' = p->>'id') then raise exception 'not_found'; end if;
      d := d || jsonb_build_object('rc', (select jsonb_agg(case when r->>'id' = p->>'id' then r || jsonb_build_object('msg',public.fnow()) else r end order by i) from jsonb_array_elements(d->'rc') with ordinality z(r,i)));
    else
      x := case t when 'q' then q when 'c' then c when 'd' then d->'dl' end; if x is null or not x ? 'rcv' then raise exception 'step'; end if;
      d := d || jsonb_build_object(case t when 'd' then 'dl' else t end, x || jsonb_build_object('rcv', (x->'rcv') || jsonb_build_object('rep', public.fnow())));
    end if; e := jsonb_build_object('w', t);
  elsif p_act = 'chat' then                       -- the WhatsApp conversation exported from his phone, kept with the file (only added)
    x := p->'f'; if jsonb_typeof(x) <> 'object' or coalesce(x->>'name','') = '' or length(x::text) > 6000 then raise exception 'bad'; end if;
    d := d || jsonb_build_object('wx', coalesce(d->'wx','[]'::jsonb) || jsonb_build_array(x || jsonb_build_object('at', public.fnow(), 'by', public.my_name()))); e := jsonb_build_object('name', x->'name');
  elsif p_act in ('infok','infback') then         -- 27/12: the details he sent for the contract: right, or what he has to send again
    x := d->'inf'; if coalesce(x->>'st','') <> 'sent' or p->>'at' is distinct from x->>'at' then raise exception 'step'; end if;
    if p_act = 'infok' then
      d := d || jsonb_build_object('inf', (x - 'bad' - 'why') || jsonb_build_object('st','ok','okAt',public.fnow()));
      if coalesce((p->>'kept')::boolean,false) then delete from public.docs where path in ('cidp/' || p_order || '.f', 'cidp/' || p_order || '.b'); end if;
    else
      s := (select coalesce(jsonb_agg(v),'[]'::jsonb) from jsonb_array_elements_text(case when jsonb_typeof(p->'bad') = 'array' then p->'bad' else '[]'::jsonb end) v where v in ('name','idn','phone','email','f','b'));
      if s = '[]'::jsonb then raise exception 'why'; end if;
      d := d || jsonb_build_object('inf', x || jsonb_build_object('st','back','bad',s,'why',left(btrim(coalesce(p->>'why','')),300),'at',public.fnow())); e := jsonb_build_object('bad', s);
    end if;
  elsif p_act = 'd3' and public.deal_phase(d) in ('contract','signwa','pay') then   -- 27/12; from 29/12 the 3D is always there with the contract and the app has no such button: d3c is read by nothing
    d := case when coalesce((p->>'on')::boolean,false) then d || jsonb_build_object('d3c',true) else d - 'd3c' end; e := jsonb_build_object('on', coalesce((p->>'on')::boolean,false));
  elsif p_act = 'd3' then                         -- the 3D shown with the offer, the rest of the page still closed
    d := case when coalesce((p->>'on')::boolean,false) then d - 'd3' else d || jsonb_build_object('d3',false) end; e := jsonb_build_object('on', coalesce((p->>'on')::boolean,false));
  elsif p_act = 'lost' then                       -- no agreement, with the reason (the app archives the order)
    if coalesce(c->>'st','') in ('signed','skip') or public.deal_got(d) > 0 then raise exception 'step'; end if;
    t := left(btrim(coalesce(p->>'why','')),300); if t = '' then raise exception 'why'; end if;
    d := d || jsonb_build_object('lost', jsonb_build_object('why',t,'at',public.fnow())); e := jsonb_build_object('why', t);
  elsif p_act = 'back' then d := d - 'lost';
  elsif p_act = 'open' then
    if coalesce(q->>'st','') not in ('sent','ok','no') then raise exception 'step'; end if;   -- the offer is always sent first
    d := case when coalesce((p->>'on')::boolean,false) then d || jsonb_build_object('force',true) else d - 'force' end; e := jsonb_build_object('on', coalesce((p->>'on')::boolean,false));
  else raise exception 'bad'; end if;
  d := public.deal_h(d, jsonb_build_object('k', p_act, 'by', public.my_name()) || e);
  perform public.fput('deals/' || p_order, d);
  if p_act in ('pay','unpay','chqget','chqok','cvoid','lost','back') then perform public.due_set(p_order); end if;   -- 27/12: the day of the delivery (due.sql)
  -- 27/12: the first payment no longer confirms the order: the manager confirms it himself, once the contract is signed
  return jsonb_build_object('ok', true, 'deal', d);
end $$;

-- 25/12: the default prices of the pieces and of the delivery: deals/_prices, the manager only (meta/settings is on every worker's phone)
create or replace function public.deal_prices(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d jsonb := jsonb_build_object('id','_prices','at',public.fnow()); r jsonb; g text; x record;
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  foreach g in array array['pr','em'] loop
    r := '{}'::jsonb;
    if jsonb_typeof(p->g) <> 'object' or (select count(*) from jsonb_object_keys(p->g)) > 60 then raise exception 'bad'; end if;
    for x in select * from jsonb_each_text(p->g) loop
      if length(x.key) > 40 then raise exception 'bad'; end if;
      r := r || jsonb_build_object(x.key, public.deal_num(x.value, 100000000));
    end loop;
    d := d || jsonb_build_object(g, r);
  end loop;
  perform public.fput('deals/_prices', d);
  return jsonb_build_object('ok', true, 'prices', d);
end $$;

-- what the client may see of it (null: nothing was sent, the page stays as it is today)
create or replace function public.deal_client(p_order text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare d jsonb; q jsonb; c jsonb; ph text; r jsonb; h text; s jsonb; cl jsonb;
begin
  select data into d from public.docs where path = 'deals/' || p_order;
  if d is null then return null; end if;
  h := public.deal_hold((select data from public.docs where path = 'orders/' || p_order), d);
  if h = 'design' then return null; end if;                        -- 27/12: his page is at the design again
  if h = 'price' then return jsonb_build_object('phase','wait'); end if;
  q := d->'q'; c := d->'c'; ph := public.deal_phase(d);
  if ph = 'closed' then return jsonb_build_object('phase','closed','wa',q->'wa'); end if;
  if ph = 'none' then return case when jsonb_array_length(coalesce(d->'oq','[]'::jsonb)) > 0 then jsonb_build_object('phase','wait') end; end if;   -- a new offer is being written
  if coalesce(q->>'st','') = 'draft' then return null; end if;
  r := jsonb_build_object('phase', ph, 'today', (now() at time zone 'Asia/Dubai')::date::text, 'offer', q - 'okBy' - 'seen' - 'rcv' - 'ms' - 'doc', 'd3', ph in ('contract','signwa','pay') or coalesce((d->>'d3')::boolean,true));   -- 29/12 (asked): with the contract the 3D is always there   -- 26/12: the 3D is always shown with the offer, unless he turned it off
  -- 27/12: his details for the contract: what he still has to write, never the number of his card nor its pictures
  if q->>'st' = 'ok' and (c is null or (c->>'st' = 'draft' and d ? 'inf')) then
    s := d->'inf'; cl := coalesce((select x.data from public.docs od join public.docs x on x.path = 'clients/' || coalesce(od.data->>'clientId','-') where od.path = 'orders/' || p_order), (select data->'client' from public.docs where path = 'orders/' || p_order), '{}'::jsonb);
    r := r || jsonb_build_object('inf', case when s->>'st' in ('sent','ok') then jsonb_build_object('st', s->'st') else jsonb_build_object('st', coalesce(s->>'st','need'), 'at', coalesce((s->>'at')::bigint,0),
      'v', jsonb_build_object('name', coalesce(s->>'name', cl->>'name', ''), 'phone', coalesce(s->>'phone', cl->>'phone', ''), 'email', coalesce(s->>'email', cl->>'email', '')))
      || case when s ? 'bad' then jsonb_build_object('bad', s->'bad', 'why', coalesce(s->>'why','')) else '{}'::jsonb end end);
  end if;
  if c is not null and c->>'st' in ('sent','signed') then
    -- the number of the identity card is never shown whole on a page that opens with a link
    r := r || jsonb_build_object('contract', (c - 'sha' - 'rcv') || jsonb_build_object('idn', case when length(c->>'idn') > 7 then left(c->>'idn',3) || '••••••' || right(c->>'idn',4) else '' end));
  end if;
  if c is not null and c->>'st' in ('signed','skip') then
    r := r || jsonb_build_object('pays', (select coalesce(jsonb_agg((x - 'q' - 'i') || case when x->'q'->>'st' in ('held','ret') then jsonb_build_object('cq', x->'q'->'st', 'd', x->'q'->'d') || case when coalesce((x->'q'->>'fine')::numeric,0) + coalesce((x->'q'->>'fin')::numeric,0) > 0 then jsonb_build_object('fine', coalesce((x->'q'->>'fine')::numeric,0) + coalesce((x->'q'->>'fin')::numeric,0)) else '{}'::jsonb end else '{}'::jsonb end order by (x->>'i')::int),'[]'::jsonb) from jsonb_array_elements(public.deal_alloc(d)) x),
      'got', public.deal_got(d), 'fines', public.deal_fines(d), 'total', q->'total',
      'rc', (select coalesce(jsonb_agg(jsonb_build_object('n',x->'n','a',x->'a','d',x->'d','how',x->'how') order by x->>'d', (x->>'n')::int),'[]'::jsonb) from jsonb_array_elements(coalesce(d->'rc','[]'::jsonb)) x where not coalesce((x->>'x')::boolean,false)));
  end if;
  if d ? 'pf' and r ? 'pays' then r := r || jsonb_build_object('pf', jsonb_strip_nulls(jsonb_build_object('st',d->'pf'->'st','how',d->'pf'->'how','a',d->'pf'->'a','why',d->'pf'->'why'))); end if;
  if d ? 'dl' then r := r || jsonb_build_object('dl', jsonb_build_object('at', d->'dl'->'at', 'code', d->'dl'->'code', 'ok', public.deal_ok(d->'dl'))); end if;
  return r;
end $$;

-- 27/12: while the order is not confirmed and nothing is paid: 'design' = the design is not (or no longer) the one he agreed to; 'price' = he agreed to a changed
-- design after the offer was sent, so the price is sent again. The same rule as dzHold in the app. An order he was never asked about (no dz) goes on as before.
create or replace function public.deal_hold(o jsonb, d jsonb) returns text language plpgsql stable set search_path = public as $$
begin
  if d is null or d ? 'lost' or o->>'status' is distinct from 'saved' or coalesce(o->>'stage','new') not in ('','new') or jsonb_typeof(o->'conf') = 'object'
    or jsonb_typeof(o->'dz') is distinct from 'object' or public.deal_got(d) > 0 or public.order_design(o) = '[]'::jsonb then return null; end if;
  if o->'dz'->>'st' = 'chg' or o->'dz'->'g' is distinct from public.order_design(o) then return 'design'; end if;
  if coalesce(d->'q'->>'st','') in ('sent','ok','no') and (o->'dz'->>'at')::bigint > (d->'q'->>'at')::bigint then return 'price'; end if;
  return null;
end $$;
-- the client answers: he agrees with the offer, asks for a change, signs the contract
create or replace function public.client_deal(p_token text, p_act text, p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare oid text; o jsonb; d jsonb; q jsonb; c jsonb; t text; pts jsonb; x jsonb; nk text;
begin
  if p_token is null or length(p_token) < 10 then raise exception 'bad_link'; end if;
  select order_id into oid from public.client_links where token = p_token;
  if oid is null then raise exception 'bad_link'; end if;
  perform pg_advisory_xact_lock(hashtext('deal' || oid));
  select data into o from public.docs where path = 'orders/' || oid;
  if o is null or coalesce(o->>'status','') not in ('saved','draft') then raise exception 'bad_link'; end if;
  select data into d from public.docs where path = 'deals/' || oid; q := d->'q'; c := d->'c';
  if d ? 'lost' then raise exception 'changed'; end if;
  if p_act in ('ask','yes','no','sign','info','proof') and public.deal_hold(o, d) is not null then raise exception 'changed'; end if;   -- 27/12
  if p_act = 'ask' then                           -- he wants a change: it is talked over on WhatsApp, the offer stays as it is
    if coalesce(q->>'st','') <> 'sent' then raise exception 'changed'; end if;
    if q ? 'chg' then return jsonb_build_object('ok', true, 'deal', public.deal_client(oid)); end if;
    d := d || jsonb_build_object('q', q || jsonb_build_object('chg', public.fnow())); nk := 'dqno';
  elsif p_act = 'doc' then                        -- he opened WhatsApp to send the signed contract
    if coalesce(c->>'st','') <> 'signed' then raise exception 'changed'; end if;
    if not c ? 'doc' then d := d || jsonb_build_object('c', c || jsonb_build_object('doc', public.fnow())); perform public.fput('deals/' || oid, d); end if;
    return jsonb_build_object('ok', true, 'deal', public.deal_client(oid));
  elsif p_act = 'qdoc' then                       -- he opened WhatsApp to send his agreement
    if coalesce(q->>'st','') <> 'ok' then raise exception 'changed'; end if;
    if not q ? 'doc' then d := d || jsonb_build_object('q', q || jsonb_build_object('doc', public.fnow())); perform public.fput('deals/' || oid, d); end if;
    return jsonb_build_object('ok', true, 'deal', public.deal_client(oid));
  elsif p_act = 'info' then                       -- 27/12: his details for the contract, all of them or only what the manager marked
    x := coalesce(d->'inf','{}'::jsonb);
    if coalesce(q->>'st','') <> 'ok' or coalesce(c->>'st','draft') <> 'draft' or coalesce(x->>'st','') in ('sent','ok') or p->>'at' is distinct from coalesce(x->>'at','0') then raise exception 'changed'; end if;
    for t in select v from jsonb_array_elements_text(case when x->>'st' = 'back' then x->'bad' else '["name","idn","phone","email","f","b"]'::jsonb end) v loop
      if t in ('f','b') then
        if coalesce(p->>t,'') !~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$' or length(p->>t) > 2000000 then raise exception 'bad'; end if;
        perform public.fput('cidp/' || oid || '.' || t, jsonb_build_object('id', oid || '.' || t, 'oid', oid, 'u', p->>t, 'at', public.fnow()));
      else
        nk := left(btrim(coalesce(p->>t,'')), case t when 'idn' then 40 when 'phone' then 40 else 120 end);
        if nk = '' or (t = 'idn' and regexp_replace(nk,'\D','','g') !~ '^784\d{12}$') or (t = 'email' and nk !~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$') then raise exception 'bad'; end if;
        x := x || jsonb_build_object(t, nk);
      end if;
    end loop;
    d := d || jsonb_build_object('inf', (x - 'bad' - 'why') || jsonb_build_object('st','sent','at',public.fnow())); nk := 'dinf';
  elsif p_act = 'proof' then                      -- 29/12: he paid, and sends the slip of the transfer or the receipt he was given; it counts once the manager confirms it
    if coalesce(c->>'st','') not in ('signed','skip') or (c->>'st' = 'signed' and not public.deal_ok(c)) or d->'pf'->>'st' = 'sent' then raise exception 'changed'; end if;
    if coalesce(p->>'how','') not in ('bank','cash') or coalesce(p->>'u','') !~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$' or length(p->>'u') > 2000000 then raise exception 'bad'; end if;
    if public.deal_num(p->>'a', 100000000) <= 0 or public.deal_num(p->>'a', 100000000) > (q->>'total')::numeric - public.deal_got(d) + public.deal_fines(d) then raise exception 'bad'; end if;
    perform public.fput('cidp/' || oid || '.p', jsonb_build_object('id', oid || '.p', 'oid', oid, 'u', p->'u', 'at', public.fnow()));
    d := d || jsonb_build_object('pf', jsonb_build_object('id','pf' || replace(gen_random_uuid()::text,'-',''),'st','sent','how',p->>'how','a',public.deal_num(p->>'a', 100000000),'at',public.fnow())); nk := 'dproof';
  elsif p_act = 'got' then                        -- delivered: he received everything, in good state
    if coalesce(o->>'stage','') <> 'done' or q is null then raise exception 'changed'; end if;
    if d ? 'dl' then return jsonb_build_object('ok', true, 'deal', public.deal_client(oid)); end if;
    d := d || jsonb_build_object('dl', jsonb_build_object('at', public.fnow(), 'code', public.deal_code())); nk := 'dcgot';
  elsif p_act in ('yes','no') then
    if coalesce(q->>'st','') <> 'sent' or (p->>'v') is distinct from (q->>'v') then raise exception 'changed'; end if;    -- he answers the offer he read
    if p_act = 'yes' then
      if (q->>'until')::date < (now() at time zone 'Asia/Dubai')::date then raise exception 'expired'; end if;
      d := d || jsonb_build_object('q', q || jsonb_build_object('st','ok','okAt',public.fnow(),'okBy','client')); nk := 'dqyes';
    else
      t := left(btrim(coalesce(p->>'why','')),1000); if t = '' then raise exception 'why'; end if;
      d := d || jsonb_build_object('q', q || jsonb_build_object('st','no','why',t)); nk := 'dqno';
    end if;
  elsif p_act = 'sign' then
    if coalesce(c->>'st','') <> 'sent' or (p->>'at') is distinct from (c->>'at') then raise exception 'changed'; end if;
    t := left(btrim(coalesce(p->>'n','')),120); pts := p->'p';
    if t = '' then raise exception 'name'; end if;
    if jsonb_typeof(pts) <> 'array' or jsonb_array_length(pts) not between 1 and 80 or length(pts::text) > 40000 then raise exception 'sign'; end if;
    for x in select * from jsonb_array_elements(pts) loop if jsonb_typeof(x) <> 'string' or (x#>>'{}') !~ '^\d{1,3},\d{1,3}( \d{1,3},\d{1,3})*$' then raise exception 'sign'; end if; end loop;
    if length(pts::text) < 25 then raise exception 'sign'; end if;
    c := c || jsonb_build_object('st','signed','sig', jsonb_build_object('n',t,'at',public.fnow(),'p',pts), 'sha', encode(sha256(convert_to(c::text,'UTF8')),'hex'));   -- the fingerprint of what was signed
    d := d || jsonb_build_object('c', c); nk := 'dcsign';
  else raise exception 'bad'; end if;
  d := public.deal_h(d, jsonb_build_object('k','cl_' || p_act,'by',''));
  perform public.fput('deals/' || oid, d);
  t := coalesce(nullif(o->'client'->>'nick',''), nullif(o->'client'->>'name',''), '');
  perform public.fput('fnotes/n' || replace(gen_random_uuid()::text,'-',''), jsonb_build_object('k',nk,'to','mgr','oid',oid,'ono',o->'no','title',t,'from',t,'at',public.fnow(),'deal',true));
  return jsonb_build_object('ok', true, 'deal', public.deal_client(oid));
end $$;

-- the link of the client's message opened by the manager: which order is it?
create or replace function public.deal_find(p_token text) returns text language plpgsql stable security definer set search_path = public as $$
begin if not public.is_manager() then raise exception 'forbidden'; end if; return (select order_id from public.client_links where token = p_token); end $$;

-- 25/12: an order with a signed contract (or money received) is a proof: it is archived, never deleted for good — by the app or by hand
create or replace function public.deal_keep(p_path text) returns boolean language sql stable security definer set search_path = public as $$
  select split_part(p_path,'/',1) = 'orders' and exists(select 1 from public.docs where path = 'deals/' || split_part(p_path,'/',2)
    and (data->'c'->>'st' in ('signed','skip') or public.deal_got(data) > 0 or jsonb_path_exists(data, '$.old[*] ? (exists(@.sig))'))) $$;
drop policy if exists docs_deals_keep on public.docs;
create policy docs_deals_keep on public.docs as restrictive for delete to anon, authenticated using (not public.deal_keep(path));

-- once a day (09:25 in Dubai): no answer to an offer for 3 days; a payment two days before, on its day, and when it is late — each told once to the manager
create or replace function public.deal_scan() returns int
language plpgsql security definer set search_path = public as $$
declare r record; d jsonb; o jsonb; x jsonb; i int; g numeric; lf numeric; k text; n int := 0; td date := (now() at time zone 'Asia/Dubai')::date; q jsonb; t text;
begin
  for r in select path, data from public.docs where col = 'deals' and not data ? 'lost' loop
    d := r.data; q := d->'q'; select data into o from public.docs where path = 'orders/' || (d->>'id');
    if o is null or coalesce(o->>'status','') = 'canceled' or o ? 'arc' or o ? 'deleted' then continue; end if;
    t := coalesce(nullif(o->'client'->>'nick',''), nullif(o->'client'->>'name',''), '');
    if q->>'st' = 'sent' and td - (to_timestamp((q->>'at')::bigint/1000) at time zone 'Asia/Dubai')::date >= 3 and public.att_once('dqw|' || (d->>'id') || '|' || (q->>'v')) then
      perform public.fput('fnotes/n' || replace(gen_random_uuid()::text,'-',''), jsonb_build_object('k','dqwait','to','mgr','oid',d->>'id','ono',o->'no','title',t,'from',t,'at',public.fnow(),'deal',true)); n := n + 1;
    end if;
    -- 25/12: agreed or signed, and his WhatsApp message has not been confirmed since yesterday: the manager is told, and the client's phone (client_push.sql)
    if q->>'st' = 'ok' and not public.deal_ok(q) and td > (to_timestamp((q->>'okAt')::bigint/1000) at time zone 'Asia/Dubai')::date and public.att_once('dqmsg|' || (d->>'id') || '|' || (q->>'v')) then
      perform public.fput('fnotes/n' || replace(gen_random_uuid()::text,'-',''), jsonb_build_object('k','dqmsg','to','mgr','oid',d->>'id','ono',o->'no','title',t,'from',t,'at',public.fnow(),'deal',true)); n := n + 1;
    end if;
    if d->'c'->>'st' = 'signed' and not public.deal_ok(d->'c') then
      if td > (to_timestamp((d->'c'->'sig'->>'at')::bigint/1000) at time zone 'Asia/Dubai')::date and public.att_once('dcmsg|' || (d->>'id') || '|' || (d->'c'->>'no')) then
        perform public.fput('fnotes/n' || replace(gen_random_uuid()::text,'-',''), jsonb_build_object('k','dcmsg','to','mgr','oid',d->>'id','ono',o->'no','title',t,'from',t,'at',public.fnow(),'deal',true)); n := n + 1;
      end if; continue;
    end if;
    if coalesce(d->'c'->>'st','') not in ('signed','skip') then continue; end if;
    -- 29/12: «when the work is finished / when it is delivered» becomes due that day
    if jsonb_path_exists(d, '$.c.pays[*] ? (exists(@.w) && !exists(@.r))') then
      k := public.order_eff(o); if k in ('ready','done') then
        perform pg_advisory_xact_lock(hashtext('deal' || (d->>'id'))); select data into d from public.docs where path = r.path;
        d := jsonb_set(d, '{c,pays}', (select jsonb_agg(case when y ? 'w' and not y ? 'r' and (k = 'done' or y->>'w' = 'done') then y || jsonb_build_object('r',1,'d',td::text) else y end order by z) from jsonb_array_elements(d->'c'->'pays') with ordinality v(y,z))); perform public.fput(r.path, d);
      end if;
    end if;
    -- the day before the date of a cheque (his choice)
    for x in select z from public.deal_chqs(d) z where z->>'st' = 'held' and (z->>'d')::date = td + 1 loop
      if public.att_once('chqday|' || (d->>'id') || '|' || td::text) then
        perform public.fput('fnotes/n' || replace(gen_random_uuid()::text,'-',''), jsonb_build_object('k','chqday','to','mgr','oid',d->>'id','ono',o->'no','title',t,'from',t,'at',public.fnow(),'deal',true)); n := n + 1; end if;
    end loop;
    if d->'pf'->>'st' = 'sent' then continue; end if;   -- he sent the slip: nothing to remind of
    for x, i in select z.v, z.o from jsonb_array_elements(public.deal_alloc(d)) with ordinality z(v,o) loop
      lf := (x->>'left')::numeric;
      if lf <= 0 or x->>'h' = 'chq' or (x ? 'w' and not x ? 'r') then continue; end if;
      k := case when td = (x->>'d')::date then 'dpday' when td > (x->>'d')::date then 'dplate' when td >= (x->>'d')::date - 2 then 'dprem' end;
      if k is not null and public.att_once(k || '|' || (d->>'id') || '|' || coalesce(d->'c'->>'no', d->'c'->>'at') || '|' || i || '|' || (x->>'d')) then
        perform public.fput('fnotes/n' || replace(gen_random_uuid()::text,'-',''), jsonb_build_object('k',k,'to','mgr','oid',d->>'id','ono',o->'no','title',t,'from',t,'at',public.fnow(),'deal',true)); n := n + 1;
      end if;
    end loop;
  end loop;
  return n;
end $$;
do $$ begin
  if exists(select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'asalat-deal-scan';
    perform cron.schedule('asalat-deal-scan', '25 5 * * *', 'select public.deal_scan()');
  end if;
end $$;

revoke all on function public.deal_chqs(jsonb), public.deal_chq_all(jsonb), public.deal_fines(jsonb), public.deal_alloc(jsonb), public.deal_hold(jsonb,jsonb), public.deal_ok(jsonb), public.deal_code(), public.deal_find(text), public.deal_scan(), public.deal_num(text,numeric), public.deal_got(jsonb), public.deal_phase(jsonb), public.deal_h(jsonb,jsonb), public.deal_pays(jsonb,numeric), public.deal_client(text),
  public.deal_set(text,text,jsonb,text), public.deal_prices(jsonb), public.client_deal(text,text,jsonb) from public, anon, authenticated;
grant execute on function public.deal_set(text,text,jsonb,text), public.deal_prices(jsonb), public.deal_find(text) to authenticated;
grant execute on function public.client_deal(text,text,jsonb), public.deal_keep(text) to anon, authenticated;   -- deal_keep: called by the policy above
select 'Asalat deals ready' as result;
