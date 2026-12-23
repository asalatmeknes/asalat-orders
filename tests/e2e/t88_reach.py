from base import *
# 23/12: did the notification reach the worker's phone? The real service worker (a push sent by the browser's own tools), the edge function, the screens
import subprocess, http.server
build(); srv = serve(); fs = FakeSupa(); SHOT = os.environ.get('SHOTS')
def shot(pg, n):
    if SHOT: pg.wait_for_timeout(250); pg.screenshot(path=f'{SHOT}/{n}.png', full_page=True)
GOT = []
class Ack(http.server.BaseHTTPRequestHandler):
    def do_POST(s): GOT.append(json.loads(s.rfile.read(int(s.headers['Content-Length'])))); s.send_response(204); s.end_headers()
    def log_message(s, *a): pass
threading.Thread(target=http.server.HTTPServer(('127.0.0.1', 8799), Ack).serve_forever, daemon=True).start()
def edge(body, secret=''):
    r = subprocess.run(['node', '--experimental-strip-types', '--no-warnings', ROOT + '/tests/push/edge_run.mjs', json.dumps(body), secret, '/tmp/edge.json'], capture_output=True, text=True, cwd=ROOT + '/tests/push'); return json.load(open('/tmp/edge.json')) if not r.returncode else r.stderr
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A); wait(A, "typeof window.__ev==='function'"); app = lambda P=A: P.inner_text('#app')
    cw, W = device(b, fs); register(W, 'سعيد', '0502222222', 'secret2'); fs.sql("update public.profiles set status='active',role='worker',worker_id='w1' where name='سعيد'")
    fs.sql("insert into docs(path,data) values('meta/staff','{\"depts\":[{\"id\":\"d1\",\"name\":\"القياس\"}],\"workers\":[{\"id\":\"w1\",\"name\":\"سعيد\",\"dept\":\"d1\",\"meas\":true}],\"gone\":[]}') on conflict(path) do update set data=excluded.data")
    fs.sql("insert into docs(path,data) select 'meta/att', jsonb_build_object('days',(select jsonb_object_agg(g::text,'[[0,1440]]'::jsonb) from generate_series(0,6) g)) on conflict(path) do nothing")
    W.reload(); W.wait_for_timeout(2500); fs.sql("update push_cfg set fn_url='http://127.0.0.1:8799/f'"); U = fs.j("select uid from profiles where name='سعيد'")[0][0]['uid']
    if not fs.j(f"select 1 from push_subs where uid='{U}'")[0]: E(W, "ntOn()"); W.wait_for_timeout(1000)
    ok('his phone is known', len(fs.j(f"select 1 from push_subs where uid='{U}'")[0]) >= 1); W.close()
    k = subprocess.run(['node', '-e', "const c=require('crypto'),e=c.createECDH('prime256v1');e.generateKeys();console.log(e.getPublicKey('base64url'),c.randomBytes(16).toString('base64url'))"], capture_output=True, text=True).stdout.split(); fs.sql(f"delete from push_subs where uid<>'{U}'"); fs.sql(f"delete from push_subs where endpoint<>(select min(endpoint) from push_subs)"); fs.sql(f"update push_subs set p256dh='{k[0]}',auth='{k[1]}'"); fs.sql("update push_cfg set vapid_public='',vapid_private=''"); edge({'setup': 1})
    print('— the appointment is sent while his phone is off'); fs.sql(f"insert into docs(path,data) values('orders/o1','{{\"id\":\"o1\",\"no\":7,\"noFinal\":true,\"status\":\"draft\",\"client\":{{\"nick\":\"منصور\"}},\"items\":[]}}')")
    vis = lambda i, t: E(A, "(async()=>{const r=await crRpc('visit_save',{p:{id:'" + i + "',oid:'o1',ono:7,name:'منصور',ph:'0501234567',cid:'',mk:false,ad:'الشارقة',map:'',wk:['صالون'],d:atAdd(atToday(),1),t:'" + t + "',fee:'0',who:'w1',lv:'m'},p_eid:'t'+Math.random()});vsPut(r.visit);vsGo('" + i + "');return 1})()")
    vis('visit001', '10:00'); ok('sent, nothing guessed yet', wait(A, "document.querySelector('.rc')&&document.querySelector('.rc').textContent.includes('أُرسل')", 9000), app()); shot(A, 'r1')
    print('— the edge function and the service worker'); nid = fs.j("select data->>'id' i from docs where col='reach' and data->>'vid'='visit001'")[0][0]['i']; sec = fs.j("select secret s from push_cfg")[0][0]['s']
    r = edge({'path': 'fnotes/' + nid}, sec); ok('sent to his phone', isinstance(r, dict) and r['reply'] == {'sent': 1, 'gone': 0}, r)
    tk = fs.j(f"select public.push_targets((select secret from push_cfg),'fnotes/{nid}')->'subs'->0->'a' a")[0][0]['a']
    cs = b.new_context(permissions=['notifications']); block_cdn(cs); S = cs.new_page(); S.goto(URL); S.evaluate("navigator.serviceWorker.ready.then(()=>1)"); c = cs.new_cdp_session(S); regs = []; c.on('ServiceWorker.workerRegistrationUpdated', lambda e: regs.extend(e['registrations'])); c.send('ServiceWorker.enable'); S.wait_for_timeout(1000)
    c.send('ServiceWorker.deliverPushMessage', {'origin': f'http://127.0.0.1:{PORT}', 'registrationId': regs[0]['registrationId'], 'data': json.dumps({'title': 'موعد قياس جديد لك', 'body': 'x', 'tag': nid, 'a': tk})}); S.wait_for_timeout(1500)
    ok('the phone confirms by itself', len(GOT) == 1 and GOT[0] == {'ack': nid, 't': tk['t'], 'e': tk['e']}, GOT); ok('…and shows the notification', S.evaluate("navigator.serviceWorker.getRegistration().then(r=>r.getNotifications()).then(n=>n.length)") == 1)
    c.send('ServiceWorker.deliverPushMessage', {'origin': f'http://127.0.0.1:{PORT}', 'registrationId': regs[0]['registrationId'], 'data': json.dumps({'title': 'old', 'body': 'x', 'tag': 'z'})}); S.wait_for_timeout(800); ok('without a token: only shown', len(GOT) == 1)
    r = edge({**GOT[0], 't': 'bad'}); ok('a false confirmation changes nothing', r['status'] == 204 and not fs.j(f"select 1 from docs where path='reach/{nid}' and data?'ok'")[0], r)
    r = edge(GOT[0]); ok('confirmed', r['status'] == 204 and len(fs.j(f"select 1 from docs where path='reach/{nid}' and data->>'via'='push'")[0]) == 1, r)
    A.reload(); home(A); wait(A, "typeof window.__ev==='function'"); E(A, "(()=>{vsGo('visit001');return 1})()"); ok('the manager sees «وصل»', wait(A, "document.querySelector('.rc')&&document.querySelector('.rc').textContent.includes('وصل')&&!document.querySelector('.rc').textContent.includes('لم')", 9000), app()); E(A, "(()=>{document.querySelector('.rc').open=true;return 1})()"); shot(A, 'r2')
    print('— no connection'); fs.sql("update docs set data=data||jsonb_build_object('ok',public.fnow()-9*3600000::bigint) where path like 'reach/u-%'"); vis('visit002', '12:00'); A.reload(); home(A); wait(A, "typeof window.__ev==='function'"); E(A, "(()=>{vsGo('visit002');return 1})()"); ok('«لم يصل بعد»', wait(A, "document.querySelector('.rc')&&document.querySelector('.rc').textContent.includes('لم يصل بعد')", 9000), app()); shot(A, 'r3')
    fs.sql("update docs set data=data||jsonb_build_object('at',public.fnow()-2*3600000::bigint) where col='reach' and data->>'vid'='visit002'"); fs.sql("select public.reach_scan()"); A.reload(); home(A); wait(A, "typeof window.__ev==='function'"); E(A, "(()=>{view='notes';render();return 1})()"); ok('told after an hour', wait(A, "document.querySelector('#app').innerText.includes('عامل لم يصله ما أرسلته')", 9000) and 'قد يكون غير متصل' in app()); shot(A, 'r4')
    A.locator('[data-ntopen]', has_text='لم يصله').click(); ok('opens the page of the workers', 'وصول الإشعارات' in app() and 'لم يصله 1' in app(), app()); E(A, "(()=>{document.querySelectorAll('.rc').forEach(x=>x.open=true);return 1})()"); shot(A, 'r5')
    print('— he is back'); W = cw.new_page(); W.errs = []; W.on('pageerror', lambda e: W.errs.append(str(e))); W.goto(URL); W.wait_for_timeout(6000); ok('his app opened: arrived', not fs.j("select 1 from docs where col='reach' and not data?'u' and not data?'ok'")[0])
    ok('…told once, not at each redraw', E(W, "load('asalat-rch',{}).m>0")); A.reload(); home(A); wait(A, "typeof window.__ev==='function'"); E(A, "(()=>{view='notes';render();return 1})()"); ok('the alert says he is back', wait(A, "document.querySelector('#app').innerText.includes('عاد الاتصال')", 9000)); shot(A, 'r6')
    ok('the worker sees none of it', E(W, "REACH.length===0&&rcHtml('vid','visit002')===''"))
    print('— the app deleted'); W.close(); fs.sql("delete from push_subs where endpoint<>(select min(endpoint) from push_subs)"); fs.sql(f"update push_subs set endpoint='https://push.test/gone1',ack_at=now(),p256dh='{k[0]}',auth='{k[1]}',uid='{U}'"); vis('visit003', '15:00'); n3 = fs.j("select data->>'id' i from docs where col='reach' and data->>'vid'='visit003'")[0][0]['i']; r = edge({'path': 'fnotes/' + n3}, sec); ok('the push service says the phone is gone', isinstance(r, dict) and r['reply'] == {'sent': 0, 'gone': 1}, r)
    A.reload(); home(A); wait(A, "typeof window.__ev==='function'"); E(A, "(()=>{view='notes';render();return 1})()"); ok('the manager is told', wait(A, "document.querySelector('#app').innerText.includes('مسح التطبيق أو أوقف الإشعارات')", 9000)); shot(A, 'r7')
    E(A, "(()=>{vsGo('visit003');return 1})()"); ok('…and sees it on the appointment', 'لا إشعارات على هاتفه' in app()); shot(A, 'r8'); E(A, "(()=>{view='staff';STV.tab='w';STV.sel=null;render();return 1})()"); A.click('[data-view="reach"]'); ok('the page from the workers list', 'لا إشعارات على هاتفه' in app())
    ok('nothing wider than the screen', A.evaluate("document.documentElement.scrollWidth<=innerWidth")); ok('no page errors', not (A.errs + W.errs), A.errs + W.errs)
summary()
