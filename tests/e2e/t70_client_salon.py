from base import *
build(); srv = serve(); fs = FakeSupa()
SHOT = os.environ.get('SHOTS')
MK = open(os.path.dirname(os.path.abspath(__file__)) + '/t69_salon3d.py', encoding='utf-8').read().split('MK = """')[1].split('"""')[0]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    mk = lambda sh, w, **x: E(A, MK + f"({json.dumps(sh)},{json.dumps(w)},{json.dumps(x)})")
    tb = lambda sh: [{'type': 'tbig', 'shape': sh, 'dims': {'l': '110', 'w': '70', 'h': '45'}, 'qty': 1, 'note': 'SECRETTB'}, {'type': 'tsmall', 'dims': {}, 'qty': 4}]
    U = mk('U', {'A': '494', 'B': '547', 'C': '283'}, n='أبو منصور', tb=tb('octl')); L = mk('L', {'A': '420', 'B': '380'}, n='أم خالد', ct='tri', back=['A'], tb=tb('round')); I = mk('I', {'A': '470'}, n='مستقيم'); M = mk('L', {'A': '400', 'B': ''}, n='ناقص')
    E(A, """(()=>{const o=JSON.parse(JSON.stringify(orders.find(x=>x.id==='%s')));Object.assign(o.items[0],{note:'SECRETNOTE',cfab:{A:'SECRETFAB'},media:[{id:'SECRETMEDIA',kind:'image'}],room:'المجلس'});o.items[0].eshape={Cs:'curve',Be:'slant'};o.items[0].back={sides:[],extra:[{note:'SECRETBACK'}]};const s=cdState(o.items[0]);s.ext['A:0']=1;s.mad.B='A';saveOrderObj(o);return 1})()""" % U)
    synced = lambda: wait(A, "window.__ev('!Object.keys(dirty).length')", 15000)
    synced(); page = lambda o: (E(A, f"(()=>{{goOrder('{o}');return 1}})()"), A.wait_for_timeout(300), A.query_selector('.clk') or A.click('[data-dtcl]'), A.wait_for_timeout(700))
    toks = {}
    for o in (U, L, I): toks[o] = E(A, "(async()=>(await AUTH.sb.rpc('admin_client_link',{p_order:'%s'})).data.token)()" % o)
    def client(tok):
        cc = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2); block_cdn(cc); cc.expose_binding('__sb', lambda s, r: fs.handle(s, r)); cc.add_init_script(SUPA_JS)
        C = cc.new_page(); C.errs = []; C.reqs = []; C.on('pageerror', lambda e: C.errs.append(str(e))); C.on('request', lambda r: C.reqs.append(r.url)); C.goto(f'http://127.0.0.1:{PORT}/t/#{tok}'); wait(C, "!!document.querySelector('.tl')", 10000); C.wait_for_timeout(2500); return C
    cv = lambda o: fs.sql("select public.client_view('%s')" % toks[o], role='anon')[0]
    print('— off until the manager switches it on')
    C = client(toks[U]); ok('client page as before, no salon, no drawing code loaded', C.locator('.v3').count() == 0 and not any('salon3d.js' in r for r in C.reqs) and '"g"' not in cv(U) and not C.errs, C.errs); C.context.close()
    page(U); ok('switch in the client link card, off', A.get_attribute('[data-cl3d]', 'aria-checked') == 'false' and 'مخفي' in A.inner_text('.cl3d'))
    if SHOT: A.screenshot(path=f'{SHOT}/c0.png')
    page(M); A.click('[data-cl3d]'); A.wait_for_timeout(200); ok('missing wall: refuses to show it', A.get_attribute('[data-cl3d]', 'aria-checked') == 'false' and 'أكمل' in A.inner_text('#toast'))
    print('— the manager picks the colours, then shows it')
    page(U); n0 = len(fs.j("select data from docs where col='fnotes'")[0] or [])
    E(A, "(()=>{window.__nt=0;const f=ntOrder;window.__calls=[];return 1})()")
    A.click('[data-s3d]'); A.wait_for_timeout(700); A.click('[data-s3="pal"]'); A.click('[data-s3="pA:2"]'); A.click('[data-s3="pC:3"]'); A.wait_for_timeout(200)
    ok('a colour can be undone or saved', A.is_visible('.s3save')); A.click('[data-s3="undo"]'); ok('undo brings the first colours back', E(A, 'S3D.dirty') is False)
    A.click('[data-s3="pal"]'); A.click('[data-s3="pA:2"]'); A.click('[data-s3="pC:3"]'); A.click('[data-s3="x"]'); sg = E(A, "ntItemSig(orders.find(o=>o.id==='%s').items[0])" % U); A.click('[data-s3="save"]'); A.wait_for_timeout(300); A.click('[data-s3="close"]'); A.wait_for_timeout(200)
    ok('colours kept with the product', E(A, "JSON.stringify(orders.find(o=>o.id==='%s').items[0].s3c)" % U) == '{"pA":2,"pB":0,"pC":3,"wood":0}' and A.locator('#s3d').count() == 0)
    ok('display colours alone do not notify the workers', E(A, "ntItemSig(orders.find(o=>o.id==='%s').items[0])" % U) == sg)
    A.click('[data-s3d]'); A.wait_for_timeout(400); A.click('[data-s3="pal"]'); ok('opened again: the saved colours', A.get_attribute('[data-s3="pA:2"]', 'aria-pressed') == 'true'); A.click('[data-s3="x"]'); A.click('[data-s3="close"]'); A.wait_for_timeout(200)
    page(U); A.click('[data-cl3d]'); A.wait_for_timeout(300); ok('switched on', A.get_attribute('[data-cl3d]', 'aria-checked') == 'true' and 'يراه الزبون' in A.inner_text('.cl3d')); synced()
    for o in (L, I): page(o); A.click('[data-cl3d]'); A.wait_for_timeout(200)
    synced()
    print('— what the server gives')
    v = cv(U); ok('the fields to draw the salon', '"g"' in v and '"s3c"' in v and '"front"' in v and '"fgap"' in v and '"eshape": {"Be": "slant", "Cs": "curve"}' in v); ok('no notes, media, fabric numbers, table or back notes, names', not any(x in v for x in ('SECRET', 'منصور', '0522', 'tsmall', '"uid"', '"note"', '"media"')), v[:600])
    print('— the client')
    C = client(toks[U]); ok('card with a picture of his salon', C.locator('.v3 img').count() == 1 and C.evaluate("document.querySelector('.v3 img').naturalWidth") > 300 and 'شاهد صالونك 3D' in C.inner_text('.v3') and 'للتوضيح' in C.inner_text('main'), C.errs)
    if SHOT: C.screenshot(path=f'{SHOT}/c1.png')
    C.click('.v3'); C.wait_for_timeout(900)
    ok('opens full screen, no colours button, no save, no sizes', C.locator('#s3d').count() == 1 and C.locator('[data-s3="pal"]').count() == 0 and not C.is_visible('.s3save') and not any(x.is_visible() for x in C.query_selector_all('.s3lb')) and not C.is_visible('.s3tag'))
    if SHOT: C.screenshot(path=f'{SHOT}/c2.png')
    bx = C.locator('#s3d canvas').bounding_box()
    for fx, fy in ((.3, .4), (.5, .45), (.6, .5), (.7, .55), (.2, .5)): C.mouse.click(bx['x'] + bx['width'] * fx, bx['y'] + bx['height'] * fy)
    ok('touching changes nothing', not C.is_visible('.s3sheet')); C.keyboard.press('Escape'); C.wait_for_timeout(200); ok('closes', C.locator('#s3d').count() == 0)
    same = "(()=>{const it=%s;const n=it=>JSON.stringify([cdList(it,calc(it)),cdExt(it,calc(it)),cdMads(it,calc(it)),cdCorners(it)]);return n(it)})()"
    for o, nm in ((U, 'U'), (L, 'L'), (I, 'straight')):
        g = json.loads(cv(o))['items'][0]['g']; D = client(toks[o]) if o != U else C
        ok(f'{nm}: same cushions and fabric pieces as in the app', D.evaluate("g=>JSON.stringify(SALON3D._pieces(g))", g) == E(A, same % f"JSON.parse(JSON.stringify(orders.find(o=>o.id==='{o}').items[0]))"))
        if SHOT and o == L: D.screenshot(path=f'{SHOT}/c3.png')
        ok(f'{nm}: drawn, no page errors', D.locator('.v3 img').count() == 1 and not D.errs, D.errs[:2])
    page(U); A.click('[data-cl3d]'); synced(); ok('switched off: gone from the link', '"g"' not in cv(U))
    ok('no page errors (manager)', not A.errs, A.errs[:2]); b.close()
summary()
