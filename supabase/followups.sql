-- =====================================================================
-- Asalat Orders — follow-ups (المتابعات)
-- Run AFTER schema.sql (re-runnable). Adds:
--   docs collections  follows/<id>      one follow-up (no money in it)
--                     follow_fin/<id>   its money (manager only)
--                     fnotes/<id>       in-app notifications
--   functions         follow_save, follow_act, follow_propose, follow_delete,
--                     follow_restore, follow_purge (all checked on the server)
-- Follow-ups are written ONLY through these functions: the docs policies below
-- refuse direct writes to the three collections, even from the manager.
-- =====================================================================

create sequence if not exists public.follow_no_seq;

-- ------------------------------------------------------------ who am I
create or replace function public.my_worker_id() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select worker_id from public.profiles where uid = auth.uid() and status = 'active'), '')
$$;
create or replace function public.my_dept() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select w->>'dept' from public.docs d, jsonb_array_elements(coalesce(d.data->'workers','[]'::jsonb)) w
                   where d.path = 'meta/staff' and w->>'id' = public.my_worker_id() and public.my_worker_id() <> '' limit 1), '')
$$;
-- may the current user see / act on this follow-up?
create or replace function public.follow_mine(d jsonb) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.is_active() and d->>'deleted' is null and (
       (public.my_worker_id() <> '' and (coalesce(d->>'worker','') = public.my_worker_id() or coalesce(d->>'deliver','') = public.my_worker_id()))
    or (coalesce(d->>'worker','') = '' and coalesce(d->>'dept','') <> '' and d->>'dept' = public.my_dept())
    or coalesce(d->>'by','') = coalesce(auth.uid()::text,'-')), false)
$$;
-- the person who hands the piece to the client (and collects a fee): the delivery worker, else the worker
-- workers the manager authorised to collect money (meta/staff: workers[].collect)
create or replace function public.can_collect(w text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(w,'') <> '' and exists(select 1 from public.docs d, jsonb_array_elements(coalesce(d.data->'workers','[]'::jsonb)) x
                where d.path = 'meta/staff' and x->>'id' = w and coalesce((x->>'collect')::boolean,false))
$$;
create or replace function public.follow_collector(p_id text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select public.is_active() and public.can_collect(public.my_worker_id()) and
     (case when coalesce(data->>'deliver','') <> '' then data->>'deliver' else coalesce(data->>'worker','') end) = public.my_worker_id()
   from public.docs where path = 'follows/' || p_id and data->>'deleted' is null), false)
$$;
-- a fee not paid yet blocks the delivery (paid to the manager, collected by the worker, or delivery approved by the manager)
-- what is left of a fee: the amount minus what was received (nothing once the manager marks it paid)
create or replace function public.fee_left(f jsonb) returns numeric
language sql immutable as $$
  select case when f is null or not coalesce((f->>'paid')::boolean,false) or coalesce(f->>'pstat','unpaid') = 'paid' then 0
              else greatest(coalesce((f->>'amount')::numeric,0) - coalesce((f->>'got')::numeric,0), 0) end
$$;
-- a fee not fully received blocks the delivery, unless the manager approved the delivery (the rest is then a debt)
create or replace function public.fee_open(p_id text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select public.fee_left(data) > 0 and coalesce(data->>'pstat','unpaid') <> 'approved'
                   from public.docs where path = 'follow_fin/' || p_id), false)
$$;
-- delivered (or approved) without the full fee: a debt kept on the collecting worker until it is collected
create or replace function public.fee_debt(p_id text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select public.fee_left(data) > 0 and data->>'pstat' = 'approved'
                   from public.docs where path = 'follow_fin/' || p_id), false)
$$;
create or replace function public.follow_visible(d jsonb) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_manager() or public.follow_mine(d)
$$;

-- ------------------------------------------------------------ docs policies (replace those of schema.sql)
drop policy if exists docs_read   on public.docs;
drop policy if exists docs_insert on public.docs;
drop policy if exists docs_update on public.docs;
drop policy if exists docs_delete on public.docs;
create policy docs_read on public.docs for select to anon, authenticated
  using (col = 'shares'
      or (public.is_active() and col not in ('follows','follow_fin','fnotes'))
      or (col = 'follows'    and public.follow_visible(data))
      or (col = 'follow_fin' and (public.is_manager() or (coalesce((data->>'paid')::boolean,false) and public.follow_collector(split_part(path,'/',2)))))
      or (col = 'fnotes'     and public.is_active() and (data->>'to' = auth.uid()::text or (data->>'to' = 'mgr' and public.is_manager()))));
create policy docs_insert on public.docs for insert to authenticated
  with check (split_part(path,'/',1) not in ('follows','follow_fin','fnotes')
              and (public.is_manager() or (public.is_active() and path = 'users/' || auth.uid()::text)));
create policy docs_update on public.docs for update to authenticated
  using (split_part(path,'/',1) not in ('follows','follow_fin','fnotes')
         and (public.is_manager() or (public.is_active() and path = 'users/' || auth.uid()::text)))
  with check (split_part(path,'/',1) not in ('follows','follow_fin','fnotes')
              and (public.is_manager() or (public.is_active() and path = 'users/' || auth.uid()::text)));
create policy docs_delete on public.docs for delete to authenticated
  using (public.is_manager() and split_part(path,'/',1) not in ('follows','follow_fin'));

-- workers may upload follow-up photos and recordings (only under f/)
drop policy if exists media_insert on storage.objects;
create policy media_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (public.is_manager() or (public.is_active() and name like 'f/%')));

-- ------------------------------------------------------------ helpers
create or replace function public.fput(p_path text, p_data jsonb) returns void
language sql security definer set search_path = public as $$
  insert into public.docs(path, col, data) values (p_path, '', p_data)
  on conflict (path) do update set data = excluded.data
$$;
create or replace function public.my_name() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select name from public.profiles where uid = auth.uid()), '')
$$;
-- in-app notification: p_to = 'mgr' or a staff worker id (sent to that worker's accounts)
create or replace function public.fnotify(p_to text, d jsonb, p_kind text) returns void
language plpgsql security definer set search_path = public as $$
declare r record; base jsonb;
begin
  if coalesce(p_to,'') = '' then return; end if;
  base := jsonb_build_object('fid', d->>'id', 'no', d->'no', 'title', coalesce(d->>'title',''), 'k', p_kind,
                             'at', (extract(epoch from now())*1000)::bigint, 'from', public.my_name());
  if p_to = 'mgr' then
    if public.is_manager() then return; end if;              -- nobody notifies himself
    perform public.fput('fnotes/n' || replace(gen_random_uuid()::text,'-',''), base || jsonb_build_object('to','mgr'));
  else
    for r in select uid from public.profiles where worker_id = p_to and status = 'active' and role = 'worker' and uid <> coalesce(auth.uid(),'00000000-0000-0000-0000-000000000000'::uuid) loop
      perform public.fput('fnotes/n' || replace(gen_random_uuid()::text,'-',''), base || jsonb_build_object('to', r.uid::text));
    end loop;
  end if;
end $$;
create or replace function public.fnow() returns bigint language sql stable as $$ select (extract(epoch from now())*1000)::bigint $$;
create or replace function public.fhist(d jsonb, e jsonb) returns jsonb
language sql stable as $$
  select jsonb_set(d, '{hist}', coalesce(d->'hist','[]'::jsonb) || jsonb_build_array(
    e || jsonb_build_object('at', public.fnow(), 'by', coalesce(auth.uid()::text,''), 'name', public.my_name())))
$$;
create or replace function public.fstatus_ok(s text) returns boolean language sql immutable as $$
  select s in ('new','wait','doing','done','ready','delivered','closed','paused','canceled')
$$;

-- ------------------------------------------------------------ manager: create / edit (with conflict check)
-- p_rev = the version this device edited (0 for a new follow-up). Returns {ok,data} or {conflict,data}.
create or replace function public.follow_save(p_id text, p_data jsonb, p_fin jsonb, p_rev int)
returns jsonb language plpgsql security definer set search_path = public as $$
declare cur jsonb; d jsonb; ord jsonb; st text;
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  if p_id !~ '^[A-Za-z0-9_-]{3,64}$' then raise exception 'bad_id'; end if;
  select data into cur from public.docs where path = 'follows/' || p_id for update;
  if cur is not null and coalesce((cur->>'rev')::int,0) <> coalesce(p_rev,0) then
    if (cur->>'rev')::int = coalesce(p_rev,0) + 1 and cur->>'dev' = p_data->>'dev' then   -- same save sent twice
      return jsonb_build_object('ok', true, 'data', cur);
    end if;
    return jsonb_build_object('conflict', true, 'data', cur);
  end if;
  -- 12/12: a follow-up may have no order (an old order never recorded in the app: the client only), and it keeps the
  -- order number and client it was made with if that order is later deleted for good
  if coalesce(p_data->>'order','') <> '' then
    select data into ord from public.docs where path = 'orders/' || (p_data->>'order');
    if ord is null then
      if cur is null or cur->>'order' is distinct from p_data->>'order' then raise exception 'no_order'; end if;
      ord := jsonb_build_object('client', cur->'oclient', 'no', cur->'ono');
    end if;
  else
    if p_data->>'type' = 'collect' then raise exception 'no_order'; end if;
    if coalesce(p_data->'client'->>'nick','') = '' and coalesce(p_data->'client'->>'name','') = '' then raise exception 'no_client'; end if;
    ord := jsonb_build_object('client', p_data->'client', 'no', null);
  end if;
  st := coalesce(p_data->>'status', 'new');
  if p_data->>'type' = 'collect' and not public.can_collect(p_data->>'worker') then raise exception 'not_collector'; end if;
  if not public.fstatus_ok(st) then raise exception 'bad_status'; end if;
  -- fields the server owns
  d := p_data - '{no,rev,created,updated,hist,by,deleted,amount,paid}'::text[];
  d := d || jsonb_build_object('id', p_id, 'status', st,
        'no',      coalesce(cur->'no', to_jsonb(nextval('public.follow_no_seq'))),
        'created', coalesce(cur->'created', to_jsonb(public.fnow())),
        'by',      coalesce(cur->'by', to_jsonb(auth.uid()::text)),
        'hist',    coalesce(cur->'hist', '[]'::jsonb),
        'updated', public.fnow(),
        'rev',     coalesce((cur->>'rev')::int, 0) + 1,
        'oclient', coalesce(ord->'client','{}'::jsonb),
        'ono',     coalesce(ord->'no', 'null'::jsonb));
  if cur is null then
    d := public.fhist(d, jsonb_build_object('k','st','to',st));
    -- an amount to collect on an order: the delivery worker is told there is money to collect
    perform public.fnotify(d->>'worker', d, case when d->>'type' = 'collect' then 'collect' else 'assign' end);
  else
    if cur->>'status' is distinct from st then
      d := public.fhist(d, jsonb_build_object('k','st','from',cur->>'status','to',st));
      if st = 'wait' and cur->>'status' in ('closed','canceled','delivered') then perform public.fnotify(d->>'worker', d, 'reopen'); end if;
    end if;
    if coalesce(cur->>'worker','') is distinct from coalesce(d->>'worker','') then
      d := public.fhist(d, jsonb_build_object('k','worker','from',cur->>'worker','to',d->>'worker'));
      perform public.fnotify(d->>'worker', d, 'assign');
    elsif (cur->>'title', cur->>'desc', cur->'specs', cur->>'qty') is distinct from (d->>'title', d->>'desc', d->'specs', d->>'qty') then
      perform public.fnotify(d->>'worker', d, 'edit');
    end if;
    if coalesce(cur->>'deliver','') is distinct from coalesce(d->>'deliver','') and coalesce(d->>'deliver','') <> '' then
      perform public.fnotify(d->>'deliver', d, 'assign');
    end if;
  end if;
  perform public.fput('follows/' || p_id, d);
  if p_fin is not null then
    perform public.fput('follow_fin/' || p_id, coalesce((select data from public.docs where path = 'follow_fin/' || p_id), '{}'::jsonb) || jsonb_build_object('id', p_id,
      'paid', coalesce((p_fin->>'paid')::boolean, false),
      'amount', case when coalesce((p_fin->>'paid')::boolean,false) then nullif(p_fin->>'amount','')::numeric else null end,
      'pstat', case when coalesce((p_fin->>'paid')::boolean,false) then case when p_fin->>'pstat' in ('paid','approved','collected') then p_fin->>'pstat' else 'unpaid' end else null end,
      'updated', public.fnow()));
  end if;
  return jsonb_build_object('ok', true, 'data', d);
end $$;

-- ------------------------------------------------------------ status changes, notes, media (manager or the assigned worker)
-- p_act: start done ready delivered note problem postpone   (worker or manager)
--        set (p_to) pause resume cancel close reopen       (manager only)
-- p_eid: id made by the phone, so a repeated tap or a resent request is applied once.
create or replace function public.follow_act(p_id text, p_act text, p_to text, p_note text, p_media jsonb, p_eid text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare d jsonb; st text; nx text; mgr boolean := public.is_manager(); me text := public.my_worker_id();
        mk boolean; dl boolean; may_deliver boolean;
begin
  if not public.is_active() then raise exception 'forbidden'; end if;
  select data into d from public.docs where path = 'follows/' || p_id for update;
  if d is null or d->>'deleted' is not null then raise exception 'not_found'; end if;
  if not mgr and not coalesce(public.follow_mine(d),false) then raise exception 'forbidden'; end if;
  if coalesce(p_eid,'') <> '' and exists(select 1 from jsonb_array_elements(coalesce(d->'hist','[]'::jsonb)) h where h->>'eid' = p_eid) then
    return jsonb_build_object('ok', true, 'data', d, 'dup', true);
  end if;
  st := d->>'status'; mk := coalesce((d->>'make')::boolean, true); dl := coalesce((d->>'deliverNeed')::boolean, false);
  may_deliver := mgr or (coalesce(d->>'deliver','') <> '' and d->>'deliver' = me) or (coalesce(d->>'deliver','') = '' and d->>'worker' = me and me <> '');
  nx := case p_act
    when 'start'     then case when st in ('new','wait') then 'doing' end
    when 'done'      then case when st in ('new','wait','doing') then 'done' end
    when 'ready'     then case when dl and (st in ('done') or (not mk and st in ('new','wait','doing'))) then 'ready' end
    when 'delivered' then case when dl and st = 'ready' and may_deliver and not public.fee_open(p_id) then 'delivered' end
    when 'set'       then case when mgr and public.fstatus_ok(p_to) then p_to end
    when 'pause'     then case when mgr and st not in ('paused','closed','canceled') then 'paused' end
    when 'resume'    then case when mgr and st = 'paused' then coalesce(d->>'pausedFrom','wait') end
    when 'cancel'    then case when mgr and st not in ('canceled') then 'canceled' end
    when 'close'     then case when mgr and st <> 'closed' then 'closed' end
    when 'reopen'    then case when mgr and st in ('closed','canceled','delivered','done') then 'wait' end
    else null end;
  if p_act in ('start','done','ready','delivered','set','pause','resume','cancel','close','reopen') then
    if nx is null then raise exception 'bad_step'; end if;
    if p_act = 'pause' then d := d || jsonb_build_object('pausedFrom', st); end if;
    if p_act = 'resume' then d := d - 'pausedFrom'; end if;
    if nx = 'done' then d := d || jsonb_build_object('doneAt', public.fnow()); end if;
    if nx = 'delivered' then d := d || jsonb_build_object('deliveredAt', public.fnow()); end if;
    if nx = 'closed' then d := d || jsonb_build_object('closedAt', public.fnow()); end if;
    d := public.fhist(d, jsonb_build_object('k','st','from',st,'to',nx,'note',coalesce(p_note,''),'eid',p_eid));
    d := d || jsonb_build_object('status', nx);
    if nx = 'done' then perform public.fnotify('mgr', d, 'done'); end if;
    if nx = 'ready' then perform public.fnotify('mgr', d, 'ready');
      perform public.fnotify(coalesce(nullif(d->>'deliver',''), d->>'worker'), d, case when public.fee_open(p_id) and public.can_collect(coalesce(nullif(d->>'deliver',''), d->>'worker')) then 'collect' else 'ready' end); end if;
    if nx = 'delivered' then perform public.fnotify('mgr', d, 'delivered'); end if;
    if p_act = 'reopen' then perform public.fnotify(d->>'worker', d, 'reopen'); end if;
  elsif p_act = 'collected' then
    -- the delivery person received the fee from the client
    -- (also the rest of a debt, after the delivery). The full amount is assumed; only the manager corrects it.
    if not (mgr or public.follow_collector(p_id)) or not (public.fee_open(p_id) or public.fee_debt(p_id)) then raise exception 'bad_step'; end if;
    perform public.fput('follow_fin/' || p_id, (select data || jsonb_build_object('pstat','collected','got', data->'amount','recv', false,
      'collectedAt', public.fnow(), 'collectedBy', public.my_name()) from public.docs where path = 'follow_fin/' || p_id));
    d := public.fhist(d, jsonb_build_object('k','collected','note',coalesce(p_note,''),'eid',p_eid));
    perform public.fnotify('mgr', d, 'collected');
  elsif p_act in ('note','problem','postpone') then
    if coalesce(trim(p_note),'') = '' and coalesce(jsonb_array_length(p_media),0) = 0 then raise exception 'empty'; end if;
    d := public.fhist(d, jsonb_build_object('k',p_act,'note',coalesce(p_note,''),'eid',p_eid,'media',coalesce(p_media,'[]'::jsonb)));
    if p_act in ('problem','postpone') then perform public.fnotify('mgr', d, p_act);
    elsif not mgr then perform public.fnotify('mgr', d, 'note'); end if;
  else raise exception 'bad_act';
  end if;
  if coalesce(jsonb_array_length(p_media),0) > 0 then
    d := jsonb_set(d, '{media}', coalesce(d->'media','[]'::jsonb) || (
      select coalesce(jsonb_agg(m || jsonb_build_object('by', auth.uid()::text)), '[]'::jsonb) from jsonb_array_elements(p_media) m
      where not exists(select 1 from jsonb_array_elements(coalesce(d->'media','[]'::jsonb)) x where x->>'id' = m->>'id')));
  end if;
  d := d || jsonb_build_object('updated', public.fnow(), 'rev', coalesce((d->>'rev')::int,0) + 1);
  perform public.fput('follows/' || p_id, d);
  return jsonb_build_object('ok', true, 'data', d);
end $$;

-- ------------------------------------------------------------ manager: payment of a fee
-- p_act: paid (paid in full to the manager) | approved (deliver without the rest: a debt) | unpaid (reset)
--        got (the amount really received, p_got) | recv (the manager received the cash from the worker)
-- No amount goes into the follow-up itself (the maker can read it): only into follow_fin.
drop function if exists public.follow_pay(text, text);
create or replace function public.follow_pay(p_id text, p_act text, p_got numeric default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare f jsonb; d jsonb; amt numeric; g numeric; was boolean;
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  if p_act not in ('unpaid','paid','approved','got','recv') then raise exception 'bad_status'; end if;
  select data into f from public.docs where path = 'follow_fin/' || p_id;
  select data into d from public.docs where path = 'follows/' || p_id;
  if f is null or d is null or not coalesce((f->>'paid')::boolean,false) then raise exception 'not_found'; end if;
  amt := coalesce((f->>'amount')::numeric, 0);
  if p_got is not null and (p_got < 0 or p_got > amt) then raise exception 'bad_amount'; end if;
  was := public.fee_open(p_id);
  if p_act = 'paid' then f := f || jsonb_build_object('pstat','paid','got',amt);
  elsif p_act = 'unpaid' then f := (f - 'got' - 'recv' - 'recvAt') || jsonb_build_object('pstat','unpaid');
  elsif p_act = 'approved' then f := f || jsonb_build_object('pstat','approved') || case when p_got is null then '{}'::jsonb else jsonb_build_object('got',p_got) end;
  elsif p_act = 'got' then
    if p_got is null then raise exception 'bad_amount'; end if;
    f := f || jsonb_build_object('got', p_got);
    -- less than the full amount after the delivery: the rest becomes a debt
    if p_got < amt and coalesce(f->>'pstat','unpaid') = 'collected' and d->>'status' in ('delivered','closed') then f := f || jsonb_build_object('pstat','approved'); end if;
  else
    if coalesce(f->>'pstat','') not in ('collected','approved') or coalesce((f->>'got')::numeric,0) <= 0 then raise exception 'bad_step'; end if;
    f := f || jsonb_build_object('recv', true, 'recvAt', public.fnow());
  end if;
  perform public.fput('follow_fin/' || p_id, f || jsonb_build_object('updated', public.fnow()));
  d := public.fhist(d, jsonb_build_object('k','pay','to',p_act));
  d := d || jsonb_build_object('updated', public.fnow(), 'rev', coalesce((d->>'rev')::int,0) + 1);
  perform public.fput('follows/' || p_id, d);
  if was and not public.fee_open(p_id) then perform public.fnotify(coalesce(nullif(d->>'deliver',''), d->>'worker'), d, 'payok'); end if;
  return jsonb_build_object('ok', true, 'data', d);
end $$;

-- ------------------------------------------------------------ worker: record a new follow-up (the manager reviews it)
create or replace function public.follow_propose(p_id text, p_data jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare d jsonb; ord jsonb; cur jsonb;
begin
  if not public.is_active() then raise exception 'forbidden'; end if;
  if p_id !~ '^[A-Za-z0-9_-]{3,64}$' then raise exception 'bad_id'; end if;
  select data into cur from public.docs where path = 'follows/' || p_id;
  if cur is not null then
    if cur->>'by' = auth.uid()::text then return jsonb_build_object('ok', true, 'data', cur); end if;   -- sent twice
    raise exception 'bad_id';
  end if;
  select data into ord from public.docs where path = 'orders/' || (p_data->>'order');
  if ord is null then raise exception 'no_order'; end if;
  d := jsonb_build_object('id', p_id, 'order', p_data->>'order', 'item', p_data->'item', 'type', coalesce(p_data->>'type','other'),
        'title', left(coalesce(p_data->>'title',''),200), 'desc', left(coalesce(p_data->>'desc',''),4000),
        'qty', p_data->'qty', 'specs', coalesce(p_data->'specs','""'::jsonb), 'urgent', coalesce((p_data->>'urgent')::boolean,false),
        'make', coalesce((p_data->>'make')::boolean,true), 'deliverNeed', coalesce((p_data->>'deliverNeed')::boolean,false),
        'retNeed', coalesce((p_data->>'retNeed')::boolean,false), 'media', coalesce(p_data->'media','[]'::jsonb),
        'worker', public.my_worker_id(), 'dept', public.my_dept(), 'deliver', '', 'due', null,
        'status', 'new', 'proposed', true, 'no', nextval('public.follow_no_seq'),
        'created', public.fnow(), 'updated', public.fnow(), 'by', auth.uid()::text, 'rev', 1,
        'oclient', coalesce(ord->'client','{}'::jsonb), 'ono', coalesce(ord->'no','null'::jsonb), 'hist', '[]'::jsonb);
  d := public.fhist(d, jsonb_build_object('k','st','to','new'));
  perform public.fput('follows/' || p_id, d);
  perform public.fnotify('mgr', d, 'proposed');
  return jsonb_build_object('ok', true, 'data', d);
end $$;

-- ------------------------------------------------------------ manager: trash, restore, delete for good
create or replace function public.follow_delete(p_id text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d jsonb;
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  select data into d from public.docs where path = 'follows/' || p_id for update;
  if d is null then raise exception 'not_found'; end if;
  d := d || jsonb_build_object('deleted', public.fnow(), 'updated', public.fnow(), 'rev', coalesce((d->>'rev')::int,0) + 1);
  perform public.fput('follows/' || p_id, d);
  return jsonb_build_object('ok', true, 'data', d);
end $$;
create or replace function public.follow_restore(p_id text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d jsonb;
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  select data into d from public.docs where path = 'follows/' || p_id for update;
  if d is null then raise exception 'not_found'; end if;
  d := (d - 'deleted') || jsonb_build_object('updated', public.fnow(), 'rev', coalesce((d->>'rev')::int,0) + 1);
  perform public.fput('follows/' || p_id, d);
  return jsonb_build_object('ok', true, 'data', d);
end $$;
create or replace function public.follow_purge(p_id text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d jsonb;
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  select data into d from public.docs where path = 'follows/' || p_id;
  delete from public.docs where path in ('follows/' || p_id, 'follow_fin/' || p_id);
  delete from public.docs where col = 'fnotes' and data->>'fid' = p_id;
  return jsonb_build_object('ok', true, 'media', coalesce(d->'media','[]'::jsonb));
end $$;
-- the notifications of the current user that he has read
drop function if exists public.fnotes_seen(text[]);
create or replace function public.fnotes_seen(p_ids jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from public.docs where col = 'fnotes' and p_ids ? split_part(path,'/',2)
    and (data->>'to' = auth.uid()::text or (data->>'to' = 'mgr' and public.is_manager()));
end $$;


-- manager: put back follow-ups from a backup or an import, as they were (number and history kept)
create or replace function public.follow_import(p_list jsonb, p_fin jsonb, p_replace boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare f jsonb; n int := 0; mx bigint;
begin
  if not public.is_manager() then raise exception 'forbidden'; end if;
  if p_replace then
    delete from public.docs where col in ('follows','follow_fin')
      and split_part(path,'/',2) not in (select x->>'id' from jsonb_array_elements(coalesce(p_list,'[]'::jsonb)) x);
  end if;
  for f in select * from jsonb_array_elements(coalesce(p_list,'[]'::jsonb)) loop
    if coalesce(f->>'id','') !~ '^[A-Za-z0-9_-]{3,64}$' or coalesce(f->>'order','') = '' then continue; end if;
    perform public.fput('follows/' || (f->>'id'), (f - '_pend') || jsonb_build_object('rev', coalesce((f->>'rev')::int,0) + 1));
    if p_fin ? (f->>'id') then perform public.fput('follow_fin/' || (f->>'id'), p_fin->(f->>'id')); end if;
    n := n + 1;
  end loop;
  select max((data->>'no')::bigint) into mx from public.docs where col = 'follows';
  if mx is not null and mx >= (select last_value from public.follow_no_seq) then perform setval('public.follow_no_seq', mx); end if;
  return jsonb_build_object('ok', true, 'count', n);
end $$;

revoke all on function public.fput(text, jsonb) from public, anon, authenticated;
revoke all on function public.fnotify(text, jsonb, text) from public, anon, authenticated;
revoke all on function public.fhist(jsonb, jsonb) from public, anon, authenticated;
do $$ declare f text; begin
  foreach f in array array['my_worker_id()','my_dept()','follow_mine(jsonb)','follow_visible(jsonb)','my_name()',
    'follow_save(text,jsonb,jsonb,int)','follow_act(text,text,text,text,jsonb,text)','follow_propose(text,jsonb)',
    'follow_delete(text)','follow_restore(text)','follow_import(jsonb,jsonb,boolean)','follow_pay(text,text,numeric)','follow_collector(text)','fee_open(text)','fee_debt(text)','can_collect(text)','follow_purge(text)','fnotes_seen(jsonb)'] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
grant execute on function public.fnow() to authenticated;
grant execute on function public.fstatus_ok(text) to authenticated;
-- anon still needs follow_visible for the docs_read policy evaluation (returns false for anon)
grant execute on function public.follow_visible(jsonb) to anon;
grant execute on function public.follow_collector(text) to anon;
grant execute on function public.can_collect(text) to anon;
grant execute on function public.follow_mine(jsonb) to anon;
grant execute on function public.my_worker_id() to anon;
grant execute on function public.my_dept() to anon;

select 'Asalat follow-ups ready' as result;
