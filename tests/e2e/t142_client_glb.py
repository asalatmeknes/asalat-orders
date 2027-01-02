# 02/01/2027: a chandelier and a vase from a 3D file, chosen in an order: the client's page draws the shape itself (client_photo → {m}), and the picture when the file cannot be had
from base import *
build(); srv = serve(); fs = FakeSupa(); H = os.path.dirname(os.path.abspath(__file__)) + '/'; SH = os.environ.get('SHOTS', '/tmp')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A); W = A.wait_for_timeout; E(A, "(view='accs',render(),1)"); W(1200)
    for k in ('stand', 'lamp'):
        A.click(f'[data-ax="k:{k}"]'); W(200); A.click('[data-ax=new]'); W(200); A.click('[data-edv="how:g"]'); W(150); A.set_input_files('[data-axgl]', H + 'lib_vase.glb'); wait(A, "!!document.querySelector('#edr_h')", 15000); W(300); A.click('[data-ed=save]'); W(600)
    ids = json.loads(E(A, "JSON.stringify(Object.fromEntries(settings.accs.L.map(x=>[x.k||'stand',x.id])))")); g = json.loads(E(A, "JSON.stringify(settings.accs.L.map(x=>x.g.id))"))
    A.evaluate(open(H + 'shapes3d.js').read() + ';1'); E(A, A.evaluate("k=>MOMK(k)", 'U')); W(2500); cl = lambda q: (A.click(q), W(500))
    cl('#s3d [data-pt=more]'); cl('#s3d [data-pt="mm:acc"]'); cl('#s3d [data-pt="at:lamp"]'); cl(f'#s3d [data-pt="ax:lamp:{ids["lamp"]}"]'); cl('#s3d [data-pt="at:tb"]'); cl(f'#s3d [data-pt="ax:tb:{ids["stand"]}"]'); cl('#s3d [data-pt=save]'); W(1200); E(A, "(S3D&&S3D.kill(),1)")
    wait(A, "window.__ev('!Object.keys(dirty).length&&!s3q.length')", 15000); W(800); oid = E(A, "orders.find(o=>o.items.some(i=>i.uid==='moU')).id"); tok = E(A, "(async()=>(await AUTH.sb.rpc('admin_client_link',{p_order:'%s'})).data.token)()" % oid)
    it = json.loads(fs.sql("select public.client_view('%s')" % tok, role='anon')[0]); ok('the order on his page has both', len([x for i in it['items'] for x in (i.get('g', {}).get('s3acc') or {}).get('x', {}).values() if x.get('g')]) == 2)
    def client(block=False):
        cc = b.new_context(viewport={'width': 390, 'height': 844}); block_cdn(cc); n = {'m': [], 'null': 0}
        def rt(route):
            fn = route.request.url.split('/rpc/')[1]; q = json.loads(route.request.post_data or '{}')
            if fn == 'client_view': return route.fulfill(status=200, content_type='application/json', body=fs.sql("select public.client_view('%s')" % q['p_token'], role='anon')[0])
            if fn == 'client_photo':
                r = 'null' if block else fs.sql("select coalesce(public.client_photo('%s','%s')::text,'null')" % (q['p_token'], q['p_id']), role='anon')[0]
                if r != 'null' and 'm' in json.loads(r): n['m'].append(q['p_id'])
                return route.fulfill(status=200, content_type='application/json', body=r)
            return route.fulfill(status=200, content_type='application/json', body='null')
        cc.route('**/rest/v1/rpc/**', rt); P = cc.new_page(); P.errs = []; P.on('pageerror', lambda e: P.errs.append(str(e))); P.on('console', lambda m: P.errs.append(m.text) if 'glb' in m.text else None)
        P.goto(f'http://127.0.0.1:{PORT}/t/#{tok}'); wait(P, "!!document.querySelector('.v3 img')", 30000); P.wait_for_timeout(1000); first = len(n['m']); P.click('.v3'); P.wait_for_timeout(5000); return P, n, first
    P, n, first = client(); P.screenshot(path=f'{SH}/cg_mesh.png'); a = P.locator('canvas').first.screenshot(); ok('the files are asked for only when the salon is opened', first == 0 and sorted(n['m']) == sorted(g), (first, n['m'], g)); ok('no errors', not P.errs, P.errs[:3]); P.context.close()
    P, n, first = client(True); P.screenshot(path=f'{SH}/cg_pic.png'); c = P.locator('canvas').first.screenshot(); ok('without the files: still shown, by their pictures', not P.errs, P.errs[:3]); ok('the shape is not the picture', a != c); b.close()
summary()
