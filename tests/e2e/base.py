import sys, os, json, subprocess, time, threading, http.server, socketserver, functools
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
from fakesupa import FakeSupa, phone
ROOT = os.path.abspath(os.path.dirname(__file__) + '/../..')
OUT = os.environ.get('ASL_OUT', '/tmp/pwa-test')
def build():
    subprocess.run(['python3', ROOT + '/build.py', OUT], check=True, capture_output=True)
    c = open(OUT + '/js/config.js').read().replace("url: ''", "url: 'https://local.test'").replace("key: ''", "key: 'anon-test'")
    open(OUT + '/js/config.js', 'w').write(c)
PORT = int(os.environ.get('ASL_PORT', 8765))
def serve():
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    h = functools.partial(Q, directory=OUT)
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', PORT), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start(); return srv
URL = f'http://127.0.0.1:{PORT}/index.html'
R = {'ok': 0, 'fail': []}
def ok(name, cond, info=''):
    if cond: R['ok'] += 1; print('  ✓', name, flush=True)
    else: R['fail'].append(name); print('  ✗', name, info, flush=True)
def E(p, js): return p.evaluate(f"(async()=>{{return await window.__ev({json.dumps(js)})}})()")
def J(p, js): return p.evaluate(js)
def wait(p, js, t=8000):
    end = time.time() + t / 1000
    while time.time() < end:
        try:
            if p.evaluate(js): return True
        except Exception: pass
        p.wait_for_timeout(150)
    return False
def newphone(b, fs, name, **kw):
    ctx, pg = phone(b, fs, name, URL, **kw)
    return ctx, pg
def launch(p):
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    return b
def block_cdn(ctx):
    ctx.route('https://cdn.jsdelivr.net/npm/@supabase/**', lambda r: r.abort())
    ctx.route('https://fonts.googleapis.com/**', lambda r: r.abort())
def summary():
    print(f"\n{R['ok']} passed, {len(R['fail'])} failed", R['fail'])

from fakesupa import SUPA_JS, PUSH_JS

def device(b, fs, w=390, h=844, push_on=True, **kw):
    kw_push = {'on': push_on}
    ctx = b.new_context(viewport={'width': w, 'height': h}, **kw)
    block_cdn(ctx)
    ctx.expose_binding('__sb', lambda s, r: fs.handle(s, r))
    ctx.add_init_script(SUPA_JS)
    ctx.add_init_script(PUSH_JS % ('true' if kw_push.get('on', True) else 'false'))
    pg = ctx.new_page(); pg.errs = []
    pg.on('pageerror', lambda e: pg.errs.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(1500); return ctx, pg
def login(pg, phone, pw):
    wait(pg, "!!document.querySelector('[data-aclogin]')")
    pg.fill('#aid', phone); pg.fill('#apw', pw); pg.click('[data-aclogin]')
def register(pg, name, phone, pw):
    wait(pg, "!!document.querySelector('[data-acreg]')")
    pg.click('[data-acreg]'); pg.fill('#rn', name); pg.fill('#rp', phone); pg.fill('#rw', pw); pg.click('[data-acregok]')
def home(pg): return wait(pg, "!document.body.classList.contains('gate')&&window.__ev('!!DB&&dbReady')", 10000)

def fe_reach(P, sel, more=False):
    """21/12: the follow-up form is in steps: go forward until `sel` is on the page (and open «حقول إضافية» if asked)"""
    for _ in range(5):
        if more and not P.evaluate('window.__ev("!!(FE&&FE.more)")'): P.evaluate('window.__ev("(FE.more=true,render(true),1)")'); P.wait_for_timeout(150)
        if P.query_selector(sel): return True
        if not P.query_selector('[data-festep="1"]'): return False
        P.click('[data-festep="1"]'); P.wait_for_timeout(150)
    return bool(P.query_selector(sel))

def details(fs, oid, name='منصور علي'):   # 27/12: his details for the contract, already sent and checked (the real way: t114)
    fs.sql("update docs set data=data||jsonb_build_object('inf',jsonb_build_object('st','ok','at',1,'okAt',2,'name','%s','idn','784-1990-1234567-1','phone','0522565677','email','m@x.ae'),'ts',public.fnow()) where path='deals/%s'" % (name, oid)); fs.note('deals/' + oid)
