from base import *
import subprocess, base64
build(); srv = serve(); fs = FakeSupa()
ROOT2 = os.path.abspath(os.path.dirname(__file__) + '/../..')
MK = """(()=>{const it=newSalon();it.shape='L';it.wood=Object.assign(it.wood,{A:'400',B:'300'});ensure(it);const c=newCurtain();Object.assign(c,{room:'الصالون',width:'300',height:'260'});
 const o={...blank(),client:{nick:'الشيخ سالم',name:'',phone:'0509998877',emirate:'دبي'},items:[it,c]};o.status='saved';o.stage='new';persist(o,true);linkClient();return o.id})()"""
STAFF = "(()=>{staff={depts:[{id:'d1',name:'الخياطة'},{id:'d2',name:'النجارة'}],workers:[{id:'w1',name:'حميد',dept:'d1'},{id:'w2',name:'سعيد',dept:'d2'}]};saveStaff();return 1})()"
# a phone push service stand-in: subscribe() returns a fixed subscription (the browser here has no push service)
FAKEPUSH = """(()=>{const ep='https://push.example/'+(window.__DEV||'dev');let sub=null;
 const mk=()=>({endpoint:ep,options:{applicationServerKey:null},toJSON(){return{endpoint:ep,keys:{p256dh:window.__P256||'BAA',auth:window.__AUTH||'AA'}}},unsubscribe:async()=>{sub=null;return true}});
 if(window.PushManager){PushManager.prototype.subscribe=async function(){sub=mk();return sub};PushManager.prototype.getSubscription=async function(){return sub}}})()"""
def dev(name, p256='', auth=''):
    ctx = b.new_context(viewport={'width': 390, 'height': 844}); block_cdn(ctx)
    ctx.grant_permissions(['notifications'], origin=f'http://127.0.0.1:{PORT}')
    ctx.expose_binding('__sb', lambda s, r: fs.handle(s, r)); ctx.add_init_script(SUPA_JS)
    ctx.add_init_script(f"window.__DEV={json.dumps(name)};window.__P256={json.dumps(p256)};window.__AUTH={json.dumps(auth)};" + FAKEPUSH)
    pg = ctx.new_page(); pg.errs = []; pg.on('pageerror', lambda e: pg.errs.append(str(e))); pg.goto(URL); pg.wait_for_timeout(1500); return ctx, pg
def notes(uid): return [r['data'] for r in fs.j(f"select data from docs where col='fnotes' and data->>'to'='{uid}' order by updated_at")[0]]
def flushed(pg): return wait(pg, "window.__ev('!fq.length')", 12000)
# a real device key pair, to check that what the server sends can be decrypted
KP = json.loads(subprocess.run(['python3', '-c', """
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives import serialization
import base64,os,json
b=lambda x:base64.urlsafe_b64encode(x).rstrip(b'=').decode()
k=ec.generate_private_key(ec.SECP256R1());pub=k.public_key().public_bytes(serialization.Encoding.X962,serialization.PublicFormat.UncompressedPoint)
print(json.dumps({'d':k.private_numbers().private_value,'p256dh':b(pub),'auth':b(os.urandom(16))}))"""], capture_output=True, text=True).stdout)
with sync_playwright() as p:
    b = launch(p)
    ca, A = dev('mgr'); register(A, 'المدير', '0501111111', 'secret1'); ok('manager in', home(A), A.errs)
    E(A, STAFF)
    for nm, ph in (('حميد', '0502222222'), ('سعيد', '0503333333')):
        E(A, f"(async()=>{{await AUTH.createWorker({{name:'{nm}',phone:'{ph}',pw:'temp123'}});return 1}})()")
    fs.sql("update profiles set worker_id='w1' where name='حميد'"); fs.sql("update profiles set worker_id='w2' where name='سعيد'")
    w1 = fs.j("select uid from profiles where name='حميد'")[0][0]['uid']; w2 = fs.j("select uid from profiles where name='سعيد'")[0][0]['uid']
    mg = fs.j("select uid from profiles where role='manager'")[0][0]['uid']
    oid = E(A, MK); wait(A, "window.__ev('orders.length===1&&orders[0].noFinal&&!Object.keys(dirty).length')", 12000)
    print('— server set-up: keys made once by the function, function address + secret')
    fs.sql("update push_cfg set fn_url='https://p.supabase.co/functions/v1/push-send', secret='s3cret', vapid_public='', vapid_private=''")
    subprocess.run(['node', '--experimental-strip-types', ROOT2 + '/tests/push/edge_run.mjs', '{"setup":1}', '', '/tmp/e0.json'], capture_output=True)
    ok('first call of the function makes the VAPID keys', fs.j("select vapid_public<>'' and vapid_private<>'' k from push_cfg")[0][0]['k'] is True)
    ok('keys not readable by any account', 'denied' in json.dumps(fs.j("select * from push_cfg", w1, 'authenticated')[1] or {}) or fs.j("select * from push_cfg", w1, 'authenticated')[1] is not None)
    print('— worker turns notifications on (device)')
    cw, W = dev('w1-phone', KP['p256dh'], KP['auth']); login(W, '0502222222', 'temp123')
    ok('worker stopped at the notifications screen (decision of 10/12)', wait(W, "!!document.querySelector('.ntgate [data-nton]')", 12000), W.errs)
    W.click('[data-nton]'); ok('worker in', home(W), W.errs)
    E(W, "(()=>{view='account';render();return 1})()"); W.wait_for_timeout(800)
    ok('device registered, no stop button for a worker', wait(W, "!!document.querySelector('[data-nttest]')&&!document.querySelector('[data-ntoff]')", 8000) and len(fs.j(f"select 1 from push_subs where uid='{w1}'")[0]) == 1, W.inner_text('#app')[-400:])
    ok('worker only turns notifications on/off (no kinds list)', W.query_selector('[data-ntpref]') is None)
    cw2, W2 = dev('w1-pc', KP['p256dh'], KP['auth']); login(W2, '0502222222', 'temp123'); wait(W2, "!!document.querySelector('.ntgate [data-nton]')", 12000); W2.click('[data-nton]'); home(W2); W2.wait_for_timeout(1500)
    ok('same account, second device', len(fs.j(f"select 1 from push_subs where uid='{w1}'")[0]) == 2)
    print('— order events from the manager')
    E(A, f"(()=>{{openSheet0(orders.find(o=>o.id==='{oid}'),null);return 1}})()")
    ok('manager: sheet opens at once, nobody notified yet', notes(w1) == [] and wait(A, "!!document.querySelector('#pdfv [data-pvsend]')", 20000))
    E(A, "(async()=>{const w=()=>new Promise(r=>setTimeout(r,200));for(let i=0;i<100&&!document.querySelector('[data-pvsend]:not([disabled])')&&!(PV&&PV.bytes);i++)await w();pvSendWorkers();await w();document.querySelector('#pvaud').value='d:d1';document.querySelector('#v6dlg [data-v6ok]').click();await w();return 1})()"); flushed(A); A.wait_for_timeout(500)
    n1 = notes(w1); ok('sheet to the sewing dept → w1: new order assigned', [x['k'] for x in n1] == ['oassign'], n1)
    ok('w2 (other dept) gets nothing', notes(w2) == [])
    A.wait_for_timeout(1000)
    E(A, f"(()=>{{pvClose();openSheet0(orders.find(o=>o.id==='{oid}'),null);return 1}})()"); E(A, "(async()=>{const w=()=>new Promise(r=>setTimeout(r,200));for(let i=0;i<100&&!document.querySelector('[data-pvsend]:not([disabled])')&&!(PV&&PV.bytes);i++)await w();pvSendWorkers();await w();document.querySelector('#pvaud').value='d:d1';document.querySelector('#v6dlg [data-v6ok]').click();await w();return 1})()"); flushed(A); A.wait_for_timeout(500)
    E(A, "(()=>{pvClose();return 1})()")
    ok('second sheet → sheet updated', [x['k'] for x in notes(w1)][-1] == 'osheet')
    E(A, f"(()=>{{editOrder('{oid}');order.items[0].note='قماش مخمل';order.items[1].height='270';linkClient();order.status='saved';save();persist(order,true);ntEdited(order);return 1}})()"); flushed(A)
    ok('approved edit of 2 products = ONE notification', [x['k'] for x in notes(w1)].count('oedit') == 1)
    E(A, f"(()=>{{editOrder('{oid}');linkClient();order.status='saved';save();persist(order,true);ntEdited(order);return 1}})()"); flushed(A)
    ok('saving without changes sends nothing', [x['k'] for x in notes(w1)].count('oedit') == 1)
    for to, k in (('paused', 'opause'), ('resume', 'oresume'), ('canceled', 'ocancel')):
        A.evaluate(f"window.__ev(\"(setOrderStatus('{oid}','{to}'),1)\")"); A.wait_for_timeout(300); A.click('#v6dlg [data-v6ok]'); flushed(A)
        ok(f'order {to} → {k}', [x['k'] for x in notes(w1)][-1] == k)
    A.evaluate(f"window.__ev(\"(setOrderStatus('{oid}','reactivate'),1)\")"); A.wait_for_timeout(300); A.click('#v6dlg [data-v6ok]'); flushed(A)
    E(A, f"(async()=>{{const b=new Blob([new Uint8Array(4000)],{{type:'audio/mp4'}});await addMedia('audio',b,'v.m4a','S:{oid}:o');return 1}})()"); flushed(A)
    ok('recording for everyone on the order → w1', [x['k'] for x in notes(w1)][-1] == 'orec')
    ok('ordinary saves and syncs send nothing extra', len(notes(w1)) == 8, [x['k'] for x in notes(w1)])
    E(A, "(()=>{fCall('notify_me',{p_kind:'backup',p_text:'تعذّر رفع النسخة',p_eid:null},null,null);return 1})()"); flushed(A)
    ok('backup failure → manager devices', [x['k'] for x in notes(mg)] == ['backup'])
    print('— follow-ups')
    fid = E(A, f"(()=>{{fNew('{oid}',null);FE.f.type='repair';FE.f.title='إصلاح مسند';FE.f.worker='w1';FE.f.dept='d1';FE.f.make=true;FE.f.deliverNeed=false;render();feSave();return curFollow}})()"); flushed(A)
    E(A, f"(()=>{{fCall('follow_act',{{p_id:'{fid}',p_act:'note',p_to:null,p_note:'استعمل القماش الأخضر',p_media:null}},'{fid}');return 1}})()"); flushed(A)
    ok('follow-up assigned and manager reply → w1', [x['k'] for x in notes(w1)][-2:] == ['assign', 'reply'])
    print('— the bell')
    E(W, "(()=>{view='home';render();return 1})()"); W.wait_for_timeout(300)
    ok('worker bell shows unread count', wait(W, "(document.querySelector('[data-bellcnt]')||{}).textContent==='9+'||+((document.querySelector('[data-bellcnt]')||{}).textContent)>=9", 12000))
    W.click('.bell'); W.wait_for_timeout(300)
    ok('notifications list', len(W.query_selector_all('.ntrow')) == 10 and len(W.query_selector_all('.ntrow.unread')) == 10)
    W.click('.ntrow >> nth=0'); W.wait_for_timeout(500)
    ok('tapping opens the follow-up', E(W, "view") == 'follow' and E(W, "curFollow") == fid)
    ok('…and marks it read (server)', len(fs.j("select 1 from docs where col='fnotes' and (data->>'read')::bool")[0]) >= 1)
    E(W, "(()=>{view='notes';render();return 1})()"); W.wait_for_timeout(1000)
    ok('23/12: opening the page marks all read (kept in history), no button, new ones keep their mark', len(fs.j(f"select 1 from docs where col='fnotes' and data->>'to'='{w1}' and not coalesce((data->>'read')::bool,false)")[0]) == 0 and len(W.query_selector_all('.ntrow')) == 10 and W.locator('.ntrow.unread').count() >= 9 and W.locator('[data-ntall],[data-ntclear]').count() == 0 and E(W, 'ntUnread()') == 0)
    ok('…read on the other device too', wait(W2, "window.__ev('fnotes.length===10&&!fnotes.some(n=>!n.read)')", 10000))
    print('— what reaches the phone')
    calls = fs.j("select count(*) n from net.calls")[0][0]['n']; total = fs.j("select count(*) n from docs where col='fnotes'")[0][0]['n']
    ok('one call to the function per notification', calls == total, (calls, total))
    path = fs.j(f"select path from docs where col='fnotes' and data->>'to'='{w1}' and data->>'k'='oassign'")[0][0]['path']
    subprocess.run(['node', '--experimental-strip-types', ROOT2 + '/tests/push/edge_run.mjs', json.dumps({'path': path}), 's3cret', '/tmp/e1.json'], capture_output=True)
    r = json.load(open('/tmp/e1.json'))
    ok('function sends to both devices of w1', r['reply'].get('sent') == 2 and len(r['sent']) == 2, r.get('reply'))
    s = [x for x in r['sent'] if 'w1-phone' in x['url']][0]
    dec = subprocess.run(['python3', '-c', """
import json,base64,struct,sys
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from cryptography.hazmat.primitives import hashes
ub=lambda s:base64.urlsafe_b64decode(s+'='*(-len(s)%4))
kp=json.loads(sys.argv[1]);body=base64.b64decode(sys.argv[2])
salt=body[:16];idl=body[20];kid=body[21:21+idl];ct=body[21+idl:]
priv=ec.derive_private_key(kp['d'],ec.SECP256R1());sh=priv.exchange(ec.ECDH(),ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(),kid))
ikm=HKDF(hashes.SHA256(),32,ub(kp['auth']),b'WebPush: info\\x00'+ub(kp['p256dh'])+kid).derive(sh)
cek=HKDF(hashes.SHA256(),16,salt,b'Content-Encoding: aes128gcm\\x00').derive(ikm);n=HKDF(hashes.SHA256(),12,salt,b'Content-Encoding: nonce\\x00').derive(ikm)
print(AESGCM(cek).decrypt(n,ct,None)[:-1].decode())""", json.dumps(KP), s['body']], capture_output=True, text=True)
    msg = json.loads(dec.stdout or '{}')
    ok('the phone can decrypt it (standard encryption)', msg.get('title') == 'طلبية جديدة مسندة إليك', dec.stderr[-300:])
    ok('lock screen: order number only, no client name, no money', msg.get('body', '').startswith('طلبية #') and 'الشيخ' not in json.dumps(msg, ensure_ascii=False))
    ok('tap opens the order', msg.get('url') == '#o-' + oid)
    ok('signed with the server key (VAPID)', s['headers']['Authorization'].startswith('vapid t=') and s['headers']['Content-Encoding'] == 'aes128gcm')
    subprocess.run(['node', '--experimental-strip-types', ROOT2 + '/tests/push/edge_run.mjs', json.dumps({'path': path}), 'wrong', '/tmp/e2.json'], capture_output=True)
    ok('function refuses a call without the secret', json.load(open('/tmp/e2.json'))['status'] == 403)
    fs.sql("update push_subs set endpoint='https://push.example/gone-1' where endpoint like '%w1-pc%'")
    subprocess.run(['node', '--experimental-strip-types', ROOT2 + '/tests/push/edge_run.mjs', json.dumps({'path': path}), 's3cret', '/tmp/e3.json'], capture_output=True)
    ok('expired device removed automatically', len(fs.j("select 1 from push_subs where endpoint like '%gone%'")[0]) == 0)
    W.click('.tabbar [data-view=home]'); W.wait_for_timeout(200)
    W.uncheck if False else None
    E(A, "(()=>{view='staff';STV={tab:'w',sel:['w',staff.workers[0].id],orig:JSON.stringify(staff.workers[0])};render();return 1})()"); A.wait_for_timeout(400)
    ok('manager: notification kinds for this worker', A.query_selector('[data-stsw="nt:osheet"]') is not None and A.query_selector('[data-stsw="nt:backup"]') is None)
    A.click('[data-stsw="nt:osheet"]'); A.click('[data-stsave2]'); A.wait_for_timeout(1500)
    ok('kinds switched off for the worker saved for the server', 'osheet' in json.dumps(fs.j("select data from docs where path='meta/staff'")[0]))
    E(W, "(()=>{view='account';render();return 1})()"); W.wait_for_timeout(400); W.click('[data-nttest]'); W.wait_for_timeout(1000)
    ok('test button → a notification to my devices', [x['k'] for x in notes(w1)][-1] == 'test')
    print('— deep links and sign-out')
    cd, D = dev('w1-tab'); D.goto(URL + '#o-' + oid); login(D, '0502222222', 'temp123'); wait(D, "!!document.querySelector('.ntgate [data-nton]')", 12000); D.click('[data-nton]'); home(D)
    D.goto(URL + '#o-' + oid); D.wait_for_timeout(3000)
    ok('link from a notification opens the order', E(D, "view") == 'order' and E(D, "curOrder") == oid, E(D, "view"))
    D.goto(URL + '#f-' + fid); D.wait_for_timeout(3000)
    ok('…and the follow-up', E(D, "view") == 'follow' and E(D, "curFollow") == fid)
    E(W, "(()=>{view='account';render();return 1})()"); W.wait_for_timeout(300)
    W.evaluate("document.querySelector('[data-aclogout]').click()"); W.wait_for_timeout(400); W.click('#v6dlg [data-v6ok]'); W.wait_for_timeout(1500)
    ok('sign-out removes this device', len(fs.j("select 1 from push_subs where endpoint like '%w1-phone%'")[0]) == 0)
    for n_, pg in (('manager', A), ('worker', W2), ('tab', D)):
        ok(f'no page errors ({n_})', not pg.errs, pg.errs[:3])
    E(A, "(()=>{view='home';render();return 1})()"); A.wait_for_timeout(300); A.screenshot(path='/tmp/n_home.png')
    E(W2, "(()=>{view='notes';render();return 1})()"); W2.wait_for_timeout(300); W2.screenshot(path='/tmp/n_list.png', full_page=True)
    E(W2, "(()=>{view='account';render();return 1})()"); W2.wait_for_timeout(600); W2.screenshot(path='/tmp/n_account.png', full_page=True)
    b.close()
summary()
