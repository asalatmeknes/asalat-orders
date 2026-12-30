"""Local Supabase stand-in for browser tests.
The browser gets a small supabase-js look-alike (SUPA_JS) whose calls go to this Python object,
which runs them on a LOCAL PostgreSQL with the REAL supabase/schema.sql: real tables, triggers,
row-level security and functions, executed as role anon/authenticated with the caller's user id.
What is emulated: the HTTP layer, sign-in tokens, Storage bytes (kept in memory; the
storage.objects rows and their RLS are real), and Realtime (polling of a change log filtered
by what each user may read)."""
import json, subprocess, uuid, base64, time, threading, os
PSQL = ['psql', '-h', '/tmp/pg', '-p', '5499', '-U', 'postgres', '-d', os.environ.get('ASL_DB','t'), '-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1']
HERE = os.path.dirname(os.path.abspath(__file__))
def lit(v):
    if v is None: return 'null'
    if isinstance(v, bool): return 'true' if v else 'false'
    if isinstance(v, (int, float)): return repr(v)
    if isinstance(v, (dict, list)): v = json.dumps(v, ensure_ascii=False)
    return "'" + str(v).replace("'", "''") + "'"
IDENT_OK = set('abcdefghijklmnopqrstuvwxyz_0123456789,* ')
class FakeSupa:
    def __init__(s, reset=True, confirm=False):   # 26/12: confirm=True keeps the real rule (an order reaches the workers once confirmed); by default the orders of the tests are confirmed as they are saved
        s.confirm = confirm; s.files = {}; s.log = []; s.lock = threading.Lock(); s.calls = 0
        if reset: s.reset()
    def reset(s):
        root = os.path.abspath(HERE + '/../..')
        subprocess.run(['psql', '-h', '/tmp/pg', '-p', '5499', '-U', 'postgres', '-q', '-c', 'drop database if exists ' + PSQL[8], '-c', 'create database ' + PSQL[8]], capture_output=True)
        for f in [root + '/tests/sql/mock_supabase.sql', root + '/supabase/schema.sql', root + '/supabase/followups.sql', root + '/supabase/push.sql', root + '/supabase/push_lang.sql', root + '/supabase/ireports.sql', root + '/supabase/chat.sql', root + '/supabase/pushgate.sql', root + '/supabase/isteps.sql', root + '/supabase/steps_order.sql', root + '/supabase/drafts.sql', root + '/supabase/purge.sql', root + '/supabase/accounts.sql', root + '/supabase/approve_notify.sql', root + '/supabase/cids.sql', root + '/supabase/attendance.sql', root + '/supabase/reach.sql', root + '/supabase/visits.sql', root + '/supabase/deals.sql', root + '/supabase/client_link.sql', root + '/supabase/client_visit.sql', root + '/supabase/client_requests.sql', root + '/supabase/client_push.sql', root + '/supabase/due.sql', root + '/supabase/voice.sql', root + '/supabase/announce.sql', root + '/supabase/weather.sql', root + '/supabase/services.sql', root + '/supabase/breaks.sql', root + '/supabase/wa.sql', root + '/supabase/wa_visit.sql']:
            r = subprocess.run(PSQL + ['-f', f], capture_output=True, text=True)
            if r.returncode: raise RuntimeError(r.stderr)
        if not s.confirm: subprocess.run(PSQL + ['-c', """create function public.test_conf() returns trigger language plpgsql as $$ begin
          if new.path like 'orders/%' and new.data->>'status' in ('saved','canceled') and not new.data ? 'conf' then new.data := new.data || jsonb_build_object('conf', jsonb_build_object('at', coalesce((new.data->'dates'->>'approved')::bigint, 1), 'by', 'old')); end if; return new; end $$;
          create trigger a_test_conf before insert or update on public.docs for each row execute function public.test_conf()"""], capture_output=True)
        subprocess.run(PSQL + ['-c', "update public.push_cfg set vapid_public='BEl62iUYgUivxIkv69yViEuiBIa', vapid_private='test' where id=1"], capture_output=True)   # keys as on the live server (t14 makes its own)
    def sql(s, q, uid=None, role=None):
        pre = ''
        if role:
            pre = f"set local role {role}; select set_config('request.jwt.claim.sub', {lit(uid or '')}, true);\n"
        r = subprocess.run(PSQL, input=f"begin;\n{pre}{q};\ncommit;\n", capture_output=True, text=True)
        if r.returncode:
            msg = r.stderr.strip().split('\n')[0].replace('psql:<stdin>:', '')
            code = '42501' if 'row-level security' in msg or 'permission denied' in msg else 'P0001'
            return None, {'message': msg, 'code': code}
        out = [l for l in r.stdout.split('\n') if l.strip()]
        return (out[-1] if out else None), None
    def j(s, q, uid=None, role=None):
        out, e = s.sql(f"select coalesce(jsonb_agg(t),'[]'::jsonb)::text from ({q}) t", uid, role)
        return (json.loads(out) if out else []), e
    # ------------------------------------------------------------------ dispatcher
    def handle(s, source, req):
        with s.lock:
            s.calls += 1
            try: return json.dumps(s._handle(json.loads(req)), ensure_ascii=False)
            except Exception as ex: return json.dumps({'error': {'message': 'harness: ' + repr(ex)}})
    def _handle(s, r):
        op, tok = r['op'], r.get('token')
        role = 'authenticated' if tok else 'anon'
        if op == 'signup':
            ex, _ = s.j(f"select id from auth.users where email={lit(r['email'])}")
            if ex: return {'error': {'message': 'User already registered'}}
            uid = str(uuid.uuid4())
            _, e = s.sql(f"insert into auth.users(id,email,encrypted_password,raw_user_meta_data) values({lit(uid)},{lit(r['email'])},extensions.crypt({lit(r['password'])},extensions.gen_salt('bf')),{lit(r.get('data') or {})}::jsonb)")
            if e: return {'error': e}
            s.note_all()
            return {'data': {'user': {'id': uid, 'email': r['email']}, 'session': {'access_token': uid, 'user': {'id': uid, 'email': r['email']}}}}
        if op == 'signin':
            u, _ = s.j(f"select id,email from auth.users where email={lit(r['email'])} and encrypted_password=extensions.crypt({lit(r['password'])},encrypted_password)")
            if not u: return {'error': {'message': 'Invalid login credentials'}}
            u = u[0]; return {'data': {'user': u, 'session': {'access_token': u['id'], 'user': u}}}
        if op == 'updateuser':
            if 'password' in r: s.sql(f"update auth.users set encrypted_password=extensions.crypt({lit(r['password'])},extensions.gen_salt('bf')) where id={lit(tok)}")
            if 'email' in r:
                ex, _ = s.j(f"select id from auth.users where email={lit(r['email'])} and id<>{lit(tok)}")
                if ex: return {'error': {'message': 'A user with this email address has already been registered'}}
                s.sql(f"update auth.users set email={lit(r['email'])} where id={lit(tok)}")
            u, _ = s.j(f"select id,email from auth.users where id={lit(tok)}"); return {'data': {'user': u[0]}}
        if op == 'getuser':
            u, _ = s.j(f"select id,email from auth.users where id={lit(tok)}"); return {'data': {'user': u[0] if u else None}}
        if op == 'query': return s.query(r, tok, role)
        if op == 'rpc':
            args = ','.join(f"{k} => {lit(v)}" for k, v in r['args'].items())
            fol = r['fn'].startswith(('follow', 'fnotes', 'order_notify', 'notify_me', 'item_', 'chat_', 'push_lost', 'client_req', 'client_design', 'creq_', 'att_', 'deal_', 'client_deal', 'client_visit', 'client_push', 'client_told', 'client_view', 'visit_', 'push_here', 'voice_', 'ann_', 'srv_'))
            if fol:
                t0, _ = s.sql("select extract(epoch from clock_timestamp())")
                before, _ = s.j("select path from public.docs where col in ('follows','follow_fin','fnotes','ireps','chats','creqs','att','deals','visits','visitn','reach','cpush','ann','annr','orders','srv')")
            out, e = s.sql(f"select to_jsonb(public.{r['fn']}({args}))::text", tok, role)
            if e: return {'error': e}
            if fol:
                after, _ = s.j(f"select path, updated_at > to_timestamp({t0}) ch from public.docs where col in ('follows','follow_fin','fnotes','ireps','chats','creqs','att','deals','visits','visitn','reach','cpush','ann','annr','orders','srv')")
                ap = {x['path'] for x in after}
                for x in after:
                    if x['ch']: s.note(x['path'])
                for x in before:
                    if x['path'] not in ap: s.log.append((time.time(), 'docs', 'DELETE', x['path']))
            s.note_all()
            return {'data': json.loads(out) if out else None}
        if op == 'upload':
            _, e = s.sql(f"insert into storage.objects(bucket_id,name) values({lit(r['bucket'])},{lit(r['name'])})", tok, role)
            if e: return {'error': {'message': 'new row violates row-level security policy', 'statusCode': '403'}}
            s.files[r['name']] = (r['type'], r['b64']); return {'data': {'path': r['name']}}
        if op == 'remove':
            for n in r['names']:
                s.sql(f"delete from storage.objects where bucket_id={lit(r['bucket'])} and name={lit(n)}", tok, role)
                ok, _ = s.j(f"select 1 from storage.objects where name={lit(n)}")
                if not ok: s.files.pop(n, None)
            return {'data': []}
        if op == 'download':
            ok, _ = s.j(f"select name from storage.objects where bucket_id={lit(r['bucket'])} and name={lit(r['name'])}", tok, role)
            if not ok or r['name'] not in s.files: return {'error': {'message': 'Object not found'}}
            t, b = s.files[r['name']]; return {'data': {'type': t, 'b64': b}}
        if op == 'poll': return s.poll(r, tok, role)
        return {'error': {'message': 'unknown op ' + op}}
    # ------------------------------------------------------------------ tables
    def where(s, f):
        sp = [x for x in (f or []) if len(x) > 2 and x[2] in ('is', 'not')]   # only «is null» / «not is null» on data->>key, as the app asks
        if sp:
            assert all(x[0] == 'data->>arc' and x[1] is None for x in sp)
            return ' and '.join([s.where([x for x in f if x not in sp])] + ["data->>'arc' is " + ('null' if x[2] == 'is' else 'not null') for x in sp])
        return ' and '.join((f"{x[0]} in ({','.join(lit(v) for v in x[1])})" if len(x) > 2 else f"{x[0]} = {lit(x[1])}") for x in f) if f else 'true'
    def query(s, r, tok, role):
        t = r['table']; assert t in ('docs', 'profiles')
        if r['action'] == 'select':
            cols = r.get('cols') or '*'; assert set(cols) <= IDENT_OK
            q = f"select {cols} from public.{t} where {s.where(r.get('filters'))}"
            if r.get('order'): q += f" order by {r['order']}"
            if r.get('range'): a, b = r['range']; q += f" offset {int(a)} limit {int(b) - int(a) + 1}"
            rows, e = s.j(q, tok, role)
            if e: return {'error': e}
            if r.get('single'): return {'data': rows[0] if rows else None}
            return {'data': rows}
        if r['action'] == 'upsert':
            v = r['values']
            before, _ = s.j(f"select path from public.docs where path={lit(v['path'])}")
            out, e = s.sql(f"insert into public.docs(path,col,data) values({lit(v['path'])},{lit(v.get('col',''))},{lit(v['data'])}::jsonb) on conflict(path) do update set data=excluded.data", tok, role)
            if e: return {'error': e}
            s.note(v['path']); return {'data': None}
        if r['action'] == 'delete':
            paths, _ = s.j(f"select path from public.docs where {s.where(r.get('filters'))}")
            _, e = s.sql(f"delete from public.docs where {s.where(r.get('filters'))}", tok, role)
            if e: return {'error': e}
            for p in paths:
                still, _ = s.j(f"select 1 from public.docs where path={lit(p['path'])}")
                if not still: s.log.append((time.time(), 'docs', 'DELETE', p['path']))
            return {'data': None}
        return {'error': {'message': 'action'}}
    # ------------------------------------------------------------------ realtime (polled)
    def note(s, path): s.log.append((time.time(), 'docs', 'UPSERT', path))
    def note_all(s): s.log.append((time.time(), 'profiles', 'UPSERT', '*'))
    def poll(s, r, tok, role):
        since = r.get('since', 0); ev = [x for x in s.log if x[0] > since]; out = []
        for ts, table, kind, path in ev:
            if table == 'docs':
                if kind == 'DELETE': out.append({'ts': ts, 'table': 'docs', 'eventType': 'DELETE', 'old': {'path': path}})
                else:
                    rows, _ = s.j(f"select path,col,data,updated_at from public.docs where path={lit(path)}", tok, role)
                    if rows: out.append({'ts': ts, 'table': 'docs', 'eventType': 'UPDATE', 'new': rows[0]})
            else:
                rows, _ = s.j("select * from public.profiles", tok, role)
                for x in rows: out.append({'ts': ts, 'table': 'profiles', 'eventType': 'UPDATE', 'new': x})
        return {'data': out, 'now': max([x[0] for x in s.log] + [since])}

SUPA_JS = open(os.path.join(HERE, 'supa_mock.js'), encoding='utf-8').read()
# test stand-in for the phone's push service (no real push server here): granted + subscribed unless push_on=False
PUSH_JS = r'''(()=>{const on=%s;let perm=on?'granted':'default',sub=null;
 const mk=()=>({endpoint:'https://push.test/'+Math.random().toString(36).slice(2),options:{},toJSON(){return{endpoint:this.endpoint,keys:{p256dh:'k',auth:'a'}}},unsubscribe:async function(){sub=null;return true}});
 if(on)sub=mk();
 window.__push={deny(){perm='denied';sub=null},revoke(){perm='default';sub=null}};
 Object.defineProperty(Notification,'permission',{get:()=>perm,configurable:true});
 Notification.requestPermission=async()=>{if(perm==='default')perm='granted';return perm};
 if(window.PushManager){PushManager.prototype.getSubscription=async function(){return sub};PushManager.prototype.subscribe=async function(){sub=sub||mk();return sub}}})()'''
def phone(b, fs, name, url, w=390, h=844, push_on=True, **kw):
    ctx = b.new_context(viewport={'width': w, 'height': h}, **kw)
    ctx.expose_binding('__sb', lambda source, req: fs.handle(source, req))
    ctx.add_init_script(f"window.__DEVNAME={json.dumps(name)};" + SUPA_JS)
    ctx.add_init_script(PUSH_JS % ('true' if push_on else 'false'))
    pg = ctx.new_page(); pg.errs = []
    pg.on('pageerror', lambda e: pg.errs.append(str(e)))
    pg.on('console', lambda m: pg.errs.append('console: ' + m.text) if m.type == 'error' else None)
    pg.goto(url); pg.wait_for_timeout(1200)
    return ctx, pg
