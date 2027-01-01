"""22/12: a notification reaches each user in the language of his own interface; names, numbers and written text are not translated."""
import subprocess, re
from base import *
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives import serialization
import base64
ROOT2 = ROOT
DEC = r"""import json,base64,struct,sys
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from cryptography.hazmat.primitives import hashes
ub=lambda s:base64.urlsafe_b64decode(s+'='*(-len(s)%4))
kp=json.loads(sys.argv[1]);body=base64.b64decode(sys.argv[2])
salt=body[:16];idl=body[20];kid=body[21:21+idl];ct=body[21+idl:]
priv=ec.derive_private_key(kp['d'],ec.SECP256R1());sh=priv.exchange(ec.ECDH(),ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(),kid))
ikm=HKDF(hashes.SHA256(),32,ub(kp['auth']),b'WebPush: info\x00'+ub(kp['p256dh'])+kid).derive(sh)
cek=HKDF(hashes.SHA256(),16,salt,b'Content-Encoding: aes128gcm\x00').derive(ikm);n=HKDF(hashes.SHA256(),12,salt,b'Content-Encoding: nonce\x00').derive(ikm)
print(AESGCM(cek).decrypt(n,ct,None)[:-1].decode())"""
def b64u(b): return base64.urlsafe_b64encode(b).decode().rstrip('=')
def key():
    k = ec.generate_private_key(ec.SECP256R1()); return {'d': k.private_numbers().private_value, 'p256dh': b64u(k.public_key().public_bytes(serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint)), 'auth': b64u(os.urandom(16))}
def edge(body, sec, out): return subprocess.run(['node', '--experimental-strip-types', ROOT2 + '/tests/push/edge_run.mjs', json.dumps(body), sec, out], capture_output=True, text=True)
build(); srv = serve(); fs = FakeSupa(); K = {}
fs.sql("update push_cfg set secret='s3cret', vapid_public='', vapid_private='' where id=1"); edge({'setup': 1}, '', '/tmp/l0.json')
def push(note):
    """writes a notification and gives {who: decrypted message}"""
    fs.sql(f"insert into docs(path,col,data) values('fnotes/zz','fnotes',{lit(note)}::jsonb) on conflict(path) do update set data=excluded.data")
    x = edge({'path': 'fnotes/zz'}, 's3cret', '/tmp/l1.json'); r = json.load(open('/tmp/l1.json')); out = {}
    for s in r['sent']:
        w = s['url'].split('/')[-1]; d = subprocess.run(['python3', '-c', DEC, json.dumps(K[w]), s['body']], capture_output=True, text=True); out[w] = json.loads(d.stdout or '{"err":%s}' % json.dumps(d.stderr[-200:]))
    return out
from fakesupa import lit
ETH = re.compile('[\u1200-\u137f]'); ARB = re.compile('[\u0621-\u064a]')
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    for nm, ph in (('أبيبي', '0502222222'), ('حميد', '0503333333')): E(A, f"(async()=>{{await AUTH.createWorker({{name:'{nm}',phone:'{ph}',pw:'temp123'}});return 1}})()")
    U = {x['name']: x['uid'] for x in fs.j('select uid,name from profiles')[0]}
    fs.sql('delete from push_subs')
    for w, nm in (('m', 'المدير'), ('am', 'أبيبي'), ('ma', 'حميد')):
        K[w] = key(); _, e = fs.sql(f"insert into push_subs(endpoint,uid,p256dh,auth) values('https://push.example/{w}','{U[nm]}','{K[w]['p256dh']}','{K[w]['auth']}')"); assert not e, e
    def pick(P, lg):
        E(P, "(()=>{view='account';render();return 1})()"); P.wait_for_timeout(300)
        if P.query_selector('[data-lgedit]'): P.click('[data-lgedit]'); P.wait_for_timeout(200)
        P.click(f'[data-pref="lang:{lg}"]'); P.wait_for_timeout(1500)
    N = lambda to, **k: {'to': U.get(to, to), 'at': 1, 'from': 'محمد', 'oid': 'o1', 'ono': 12, 'title': '', **k}
    m = push(N('أبيبي', k='oassign'))['am']; ok('no language chosen: Arabic as before', m['title'] == 'طلبية جديدة مسندة إليك' and m['body'] == 'طلبية #012' and m['dir'] == 'rtl', m)
    ca2, W = device(b, fs); login(W, '0502222222', 'temp123'); home(W); pick(W, 'am')
    ca3, H = device(b, fs); login(H, '0503333333', 'temp123'); home(H); pick(H, 'ar-MA')
    ok('the choice is saved in his account', fs.j(f"select data->'prefs'->>'lang' l from docs where path='users/{U['أبيبي']}'")[0] == [{'l': 'am'}])
    m = push(N('أبيبي', k='oassign'))['am']; ok('Amharic interface: Amharic notification, left to right', m['title'] == 'አዲስ ትዕዛዝ ተሰጥቶሃል' and m['body'] == 'ትዕዛዝ #012' and m['dir'] == 'ltr' and m['lang'] == 'am' and m['url'] == '#o-o1', m)
    m = push(N('حميد', k='oassign'))['ma']; ok('Darija', m['title'] == 'عندك طلبية جديدة' and m['dir'] == 'rtl', m)
    m = push(N('أبيبي', k='chat', cnt=3))['am']; ok('chat: sender name as it is, the line in Amharic, never the text', m['title'] == 'محمد' and m['body'] == 'አዲስ መልእክት · #012 (3)' and m['tag'] == 'chat-o1', m)
    m = push(N('أبيبي', k='reply', fid='f1', no=5, title='إصلاح مسند'))['am']; ok('follow-up: what the manager wrote is kept', m['body'] == 'ክትትል 005 · إصلاح مسند' and m['url'] == '#f-f1', m)
    an = lambda to, **k: push({'to': U[to], 'k': 'ann', 'at': 1, 'title': 'انتباه', **k}); m = an('أبيبي', tr={'am': 'ተጠንቀቁ'})['am']; ok('announcement: his words, translated for him', m['title'] == 'ከሥራ አስኪያጁ የተላከ ማስታወቂያ' and m['body'] == 'ተጠንቀቁ' and m['url'] == '#n', m); ok('…as written without a translation, and in Darija', an('أبيبي')['am']['body'] == 'انتباه' and an('حميد', tr={'am': 'x'})['ma']['body'] == 'انتباه')
    pick(A, 'en'); m = push(N('mgr', k='newacc', oid=None))['m']; ok('the manager too, in his own language', m['title'] == 'New worker waiting for approval' and m['body'] == 'Open the app for details', m); pick(A, 'ar')
    src = open(ROOT + '/supabase/functions/push-send/titles.js', encoding='utf-8').read(); kinds = re.findall(r"(\w+): '", src[src.index('const TITLE'):src.index('};', src.index('const TITLE'))])
    ntr = open(ROOT + '/src/js/app/05f-notify-langs.js', encoding='utf-8').read()
    ok('lock screen and app use the same texts', all(re.search(r'\b' + k + r': ?(\[.*?\])', ntr).group(1) == re.search(r'  ' + k + r': (\[.*?\])', src).group(1) for k in kinds))
    bad = [k for k in kinds if ARB.search(push(N('أبيبي', k=k))['am'].get('title', 'ا'))]; ok(f'all {len(kinds)} kinds have an Amharic title', not bad, bad)
    pick(W, 'en'); bad = [k for k in kinds if ARB.search(push(N('أبيبي', k=k))['am'].get('title', 'ا'))]; ok('…and an English one', not bad, bad)
    pick(W, 'ar'); ok('back to Arabic', push(N('أبيبي', k='oassign'))['am']['title'] == 'طلبية جديدة مسندة إليك')
    # the page «الإشعارات» inside the app
    miss = {L: E(A, f"Object.keys(NK).filter(k=>/[\u0621-\u064a]/.test(trText(NK[k],'{L}')))") for L in ('am', 'en')}
    ok('page «الإشعارات»: every name translated in Amharic and English', not miss['am'] and not miss['en'], miss)
    ok('the server has a text for every kind the app knows', not set(E(A, 'Object.keys(NK)')) - set(kinds) - {'chat', 'brs', 'bre'}, set(E(A, 'Object.keys(NK)')) - set(kinds))
    errs = [e for P in (A, W, H) for e in P.errs]; ok('no page errors', not errs, errs[:3]); b.close()
summary()
