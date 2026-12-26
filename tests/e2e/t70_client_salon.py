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
        C = cc.new_page(); C.errs = []; C.reqs = []; C.on('pageerror', lambda e: C.errs.append(str(e))); C.on('request', lambda r: C.reqs.append(r.url)); C.goto(f'http://127.0.0.1:{PORT}/t/#{tok}'); wait(C, "!!document.querySelector('.stp')", 10000); C.wait_for_timeout(2500); return C
    cv = lambda o: fs.sql("select public.client_view('%s')" % toks[o], role='anon')[0]
    print('— 21/12: shown always, no switch')
    ok('21/12: the salon is in the link from the start (no switch)', '"g"' in cv(U))
    page(U); ok('…no 3D switch in the link card', A.locator('[data-cl3d]').count() == 0 and A.locator('.clk .cltile').count() in (3, 4))
    if SHOT: A.screenshot(path=f'{SHOT}/c0.png')
    toks[M] = E(A, "(async()=>(await AUTH.sb.rpc('admin_client_link',{p_order:'%s'})).data.token)()" % M); C = client(toks[M]); ok('missing wall: left out of the client page, no errors', C.locator('.v3').count() == 0 and not C.errs, C.errs[:2]); C.context.close()
    print('— the manager picks the colours, then shows it')
    page(U); n0 = len(fs.j("select data from docs where col='fnotes'")[0] or [])
    E(A, "(()=>{window.__nt=0;const f=ntOrder;window.__calls=[];return 1})()")
    A.click('[data-s3d]'); A.wait_for_timeout(700); A.click('[data-s3="pal"]'); A.click('[data-s3="pA:2"]'); A.click('[data-s3="pC:3"]'); A.wait_for_timeout(200)
    ok('a colour can be undone or saved', A.is_visible('.s3save')); A.click('[data-s3="undo"]'); ok('undo brings the first colours back', E(A, 'S3D.dirty') is False)
    A.click('[data-s3="pal"]'); A.click('[data-s3="pA:2"]'); A.click('[data-s3="pC:3"]'); A.click('[data-s3="x"]'); sg = E(A, "ntItemSig(orders.find(o=>o.id==='%s').items[0])" % U); A.click('[data-s3="save"]'); A.wait_for_timeout(300); A.click('[data-s3="close"]'); A.wait_for_timeout(200)
    ok('colours kept with the product', json.loads(E(A, "JSON.stringify(orders.find(o=>o.id==='%s').items[0].s3c)" % U)) == {'pA': 2, 'pB': 0, 'pC': 3, 'fr': 0, 'rug': {'on': 1, 'd': 3, 'c': 5, 's': 0, 'w': 0, 'l': 0}} and A.locator('#s3d').count() == 0)
    ok('display colours alone do not notify the workers', E(A, "ntItemSig(orders.find(o=>o.id==='%s').items[0])" % U) == sg)
    A.click('[data-s3d]'); A.wait_for_timeout(400); A.click('[data-s3="pal"]'); ok('opened again: the saved colours', A.get_attribute('[data-s3="pA:2"]', 'aria-pressed') == 'true'); A.click('[data-s3="x"]'); A.click('[data-s3="close"]'); A.wait_for_timeout(200)
    synced()
    synced()
    PX = E(A, "(()=>{const c=document.createElement('canvas');c.width=c.height=60;const g=c.getContext('2d');g.fillStyle='#ff0000';g.fillRect(0,0,60,60);return c.toDataURL('image/jpeg')})()")
    E(A, "(()=>{const o=JSON.parse(JSON.stringify(orders.find(x=>x.id==='%s')));o.items[0].s3f={A:{id:'ptest1',c:[0,0,60,60],w:20,mode:'s',rot:0,cen:1},W:{id:'missing',c:[0,0,9,9],w:9,mode:'s',rot:0,cen:1},Z:{id:'ptest1'}};s3put('ptest1',o.id,%s);upsertLocal(o);writeDoc('orders',o,true);return 1})()" % (U, json.dumps(PX))); wait(A, "window.__ev('!s3q.length')", 10000); A.wait_for_timeout(300); synced()
    ok('the wood colour of the order reaches his page', json.loads(cv(U))['items'][0]['g']['color'] == 'بني جوزي')
    print('— what the server gives')
    f = json.loads(cv(U))['items'][0]['g']['s3f']; ok('the fabric photo: its settings only, the photo itself asked for apart (21/12)', list(f) == ['A'] and set(f['A']) == {'id','c','w','mode','rot','cen'}, str(f)[:200])
    ph = lambda o, i: fs.sql("select public.client_photo('%s','%s')" % (toks[o], i), role='anon')[0]
    ok('client_photo gives that photo, its light copy with the size of the photo', (lambda r: r['u'].startswith('data:image/jpeg') and r.get('w') == 60)(json.loads(ph(U, f['A']['id']))))
    ok('…and no other one', ph(U, 'zz') in ('', None, 'null') and ph(U, '../x') in ('', None, 'null'))
    v = cv(U); ok('the fields to draw the salon', '"g"' in v and '"s3c"' in v and '"front"' in v and '"fgap"' in v and '"eshape": {"Be": "slant", "Cs": "curve"}' in v); ok('no notes, media, fabric numbers, table or back notes, names', not any(x in v for x in ('SECRET', 'منصور', '0522', 'tsmall', '"uid"', '"note"', '"media"')), v[:600])
    print('— the client')
    C = client(toks[U]); ok('25/12: no offer yet: measured, at the design, not confirmed', C.locator('.stp li').count() == 7 and C.locator('.stp .on').count() == 1 and C.inner_text('.stp .cur').endswith('التصميم') and C.inner_text('.stp + .stl') == 'اطّلع على التصميم ووافق عليه' and 'سنتواصل معك عندما تجهز' not in C.inner_text('main') and C.locator('.it .chip').count() == 0, C.inner_text('main')[:300]); ok('the app\'s large logo, no name under it', C.evaluate("(()=>{const i=document.querySelector('img.lg');return i.naturalWidth===480&&i.height===84&&!document.querySelector('.top b')})()") and C.evaluate('document.documentElement.scrollWidth<=innerWidth')); C.screenshot(path='/tmp/cl1.png'); ok('card with a picture of his salon', C.locator('.v3 img').count() == 1 and C.evaluate("document.querySelector('.v3 img').naturalWidth") > 300 and 'اضغط لمشاهدته 3D' in C.inner_text('.v3') and 'للتوضيح' in C.inner_text('main'), C.errs)
    red = C.evaluate("(()=>{const i=document.querySelector('.v3 img'),c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;const g=c.getContext('2d');g.drawImage(i,0,0);const d=g.getImageData(0,0,c.width,c.height).data;let n=0;for(let k=0;k<d.length;k+=4)if(d[k]>120&&d[k+1]<60&&d[k+2]<60)n++;return n})()")
    ok('his picture is drawn with the fabric photo', red > 800, red)
    if SHOT: C.screenshot(path=f'{SHOT}/c1.png')
    ok('25/12: «اضغط لمشاهدته 3D» on the picture, a frame only', C.evaluate("(()=>{const x=document.querySelector('.v3 span'),c=getComputedStyle(x),r=x.getBoundingClientRect(),i=document.querySelector('.v3 img').getBoundingClientRect();return x.innerText==='اضغط لمشاهدته 3D'&&c.backgroundColor==='rgb(255, 255, 255)'&&c.color===c.borderTopColor&&r.bottom<i.bottom&&r.left>i.left&&r.height<50})()")); C.locator('.v3').scroll_into_view_if_needed(); C.screenshot(path='/tmp/salon-button.png')
    ok('25/12: no title over the picture, no products card', 'المنتجات' not in C.inner_text('main') and C.locator('#v3 h2').count() == 0 and 'المجلس' not in C.inner_text('main') and C.locator('#v3 h2').count() == 0)
    C.evaluate("(()=>{const f=SALON3D.open;SALON3D.open=(g,im)=>window.S3D=f(g,im)})()")
    C.click('.v3'); C.wait_for_timeout(900)
    ok('opens full screen, no colours button, no save, no sizes', C.locator('#s3d').count() == 1 and C.locator('[data-s3="pal"]').count() == 0 and not C.is_visible('.s3save') and not any(x.is_visible() for x in C.query_selector_all('.s3lb')) and not C.is_visible('.s3tag'))
    if SHOT: C.screenshot(path=f'{SHOT}/c2.png')
    ok('25/12: HD always, without its button', C.evaluate('S3D.hd()') == 1 and C.locator('[data-s3="rq"]').count() == 0 and C.locator('.s3rq button').count() == 2 and C.evaluate("localStorage.getItem('asalat-s3rq')") is None); C.screenshot(path='/tmp/hd1.png')
    ok('realistic picture button on the client page (21/12)', C.locator('[data-s3="shot"]').count() == 1 and not C.is_visible('#s3d .s3shot'))
    C.click('[data-s3="shot"]'); C.wait_for_timeout(5000); ok('…makes the picture, shown over the salon', C.is_visible('#s3d .s3shot img') and C.evaluate("document.querySelector('#s3d .s3shot img').naturalWidth") > 600)
    C.click('[data-s3="shx"]'); C.wait_for_timeout(200); ok('…and closes', not C.is_visible('#s3d .s3shot'))
    bx = C.locator('#s3d canvas').bounding_box()
    for fx, fy in ((.3, .4), (.5, .45), (.6, .5), (.7, .55), (.2, .5)): C.mouse.click(bx['x'] + bx['width'] * fx, bx['y'] + bx['height'] * fy)
    ok('touching changes nothing', not C.is_visible('.s3sheet')); C.keyboard.press('Escape'); C.wait_for_timeout(200); ok('closes', C.locator('#s3d').count() == 0)
    ck = "window.__raf=window.__raf||requestAnimationFrame;window.__t=5e3;window.requestAnimationFrame=f=>__raf(()=>f(window.__t+=%d));1"
    def turn(ms):
        C.evaluate('window.__s3weak=0;' + ck % ms); C.click('.v3'); C.wait_for_timeout(400); h0 = C.evaluate('S3D.hd()')
        C.evaluate("(()=>{window.__iv=0;const f=()=>{if(window.S3D||1){const c=document.querySelector('#s3d canvas');if(!c)return;if(++__iv<60){c.dispatchEvent(new WheelEvent('wheel',{deltaY:__iv%2?3:-3,cancelable:true}));__raf(f)}}};__raf(f)})()"); wait(C, 'window.__iv>=60', 60000); h1 = C.evaluate('S3D.hd()'); C.wait_for_timeout(300); C.screenshot(path='/tmp/hd_%d.png' % ms); C.keyboard.press('Escape'); C.wait_for_timeout(200); return h0, h1
    r1 = turn(16); ok('a good phone stays on HD', r1 == (1, 1), r1); r2 = turn(33); ok('…also one that saves its battery (30 pictures a second)', r2 == (1, 1), r2)
    r3 = turn(110); ok('a weak phone goes to the plain view by itself, nothing said', r3 == (1, 0) and not C.errs, (r3, C.errs[:2])); C.click('.v3'); C.wait_for_timeout(300); ok('…and opens plain next time on this page', C.evaluate('S3D.hd()') == 0); C.keyboard.press('Escape'); C.wait_for_timeout(200)
    same = "(()=>{const it=%s;const n=it=>JSON.stringify([cdList(it,calc(it)),cdExt(it,calc(it)),cdMads(it,calc(it)),cdCorners(it)]);return n(it)})()"
    P6 = mk('P', {k: '250' for k in 'ABCDE'}, n='مضلع', pn=6); GL = mk('O', {'A': '520', 'B': '480', 'C': '360', 'D': '480'}, n='صالة', cj='D', ct='tri')
    synced()
    for o in (P6, GL): toks[o] = E(A, "(async()=>(await AUTH.sb.rpc('admin_client_link',{p_order:'%s'})).data.token)()" % o)
    E(A, "(()=>{abSeed();const m=settings.tmodels.find(m=>m.id==='slant');m.h='61';saveCompany();return 1})()"); A.wait_for_timeout(800); synced()
    ok('the heights of the models come too', json.loads(cv(U))['items'][0]['g']['mh'].get('slant') == '61', cv(U)[:100])
    for o, nm in ((U, 'U'), (L, 'L'), (I, 'straight'), (P6, 'polygon'), (GL, 'G')):
        g = json.loads(cv(o))['items'][0]['g']; D = client(toks[o]) if o != U else C
        ok(f'{nm}: same cushions and fabric pieces as in the app', D.evaluate("g=>JSON.stringify(SALON3D._pieces(g))", g) == E(A, same % f"JSON.parse(JSON.stringify(orders.find(o=>o.id==='{o}').items[0]))"))
        if SHOT and o != U: D.click('.v3'); D.wait_for_timeout(700); D.screenshot(path=f'{SHOT}/cl-{nm}.png'); D.keyboard.press('Escape')
        ok(f'{nm}: drawn, no page errors', D.locator('.v3 img').count() == 1 and not D.errs, D.errs[:2])
    print('— the real page, without the test stand-in (21/12): direct calls, tries again, then a button')
    def plain(tok, fail=0):
        cc = b.new_context(viewport={'width': 390, 'height': 844}); block_cdn(cc); n = {'c': 0, 'p': 0}
        def rt(route):
            fn = route.request.url.split('/rpc/')[1]; body = json.loads(route.request.post_data or '{}')
            if fn == 'client_view':
                n['c'] += 1
                if n['c'] <= fail: return route.abort()
                return route.fulfill(status=200, content_type='application/json', body=fs.sql("select public.client_view('%s')" % body['p_token'], role='anon')[0])
            n['p'] += 1; return route.fulfill(status=200, content_type='application/json', body=fs.sql("select coalesce(public.client_photo('%s','%s')::text,'null')" % (body['p_token'], body['p_id']), role='anon')[0])
        cc.route('**/rest/v1/rpc/**', rt); P = cc.new_page(); P.errs = []; P.on('pageerror', lambda e: P.errs.append(str(e))); P.goto(f'http://127.0.0.1:{PORT}/t/#{tok}'); return P, n
    P, n = plain(toks[U], fail=1); wait(P, "!!document.querySelector('.v3 img')", 25000)
    ok('one failed call: tried again, page and salon shown, photo asked for apart', n['c'] == 2 and n['p'] >= 1 and not P.errs, (n, P.errs[:2])); P.context.close()
    P, n = plain(toks[U], fail=9); wait(P, "!!document.querySelector('.retry')", 60000)
    ok('no connection: a button to try again', n['c'] == 3 and P.is_visible('.retry')); P.context.close()
    fs.sql("delete from docs where path='s3ph/ptest1.s'"); E(A, "(async()=>{localStorage.removeItem('asalat-s3lite');await s3lite();return 1})()"); A.wait_for_timeout(500)
    ok('older photos get their light copy on the manager phone, once', fs.sql("select (data->>'w')||'x'||(data->>'h') from docs where path='s3ph/ptest1.s'")[0] == '60x60' and 'ptest1' in E(A, "localStorage.getItem('asalat-s3lite')"))
    ok('no page errors (manager)', not A.errs, A.errs[:2]); b.close()
summary()
