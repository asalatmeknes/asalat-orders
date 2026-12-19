from base import *
build(); srv = serve(); fs = FakeSupa()
SHOT = os.environ.get('SHOTS')
def launch3(p): return p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
MK = """((shape,wood,x)=>{const it=newSalon();it.shape=shape;ensure(it);Object.assign(it.wood,wood);it.color='بني جوزي';(it.corners||[]).forEach(c=>{c.type=x.ct||'cushion';c.a='100';c.b='100'});if(x.back)it.back={sides:x.back,t:'4',h:'78'};ensure(it);
 const c=calc(it);sidesOf(it).forEach(k=>(c[k].segs||[]).forEach(g=>{const s=cushSug(g)[0];if(s&&!x.nocush)it.cush[g.key]={n:s.n,sd:s.s,at:g.len}}));const s=cdState(it);cdList(it,calc(it)).forEach(q=>{s.ov[q.key]='m4'});cdKeep(it,'m4');
 it.tables=x.tb||[];const o={...blank(),client:{nick:x.n,name:'',phone:'0522565633',emirate:'عجمان'},items:[it]};o.status='saved';persist(o,true);return o.id})"""
with sync_playwright() as p:
    b = launch3(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    mk = lambda sh, w, **x: E(A, MK + f"({json.dumps(sh)},{json.dumps(w)},{json.dumps(x)})")
    U = mk('U', {'A': '494', 'B': '547', 'C': '283'}, n='أبو منصور', tb=[{'type': 'tbig', 'shape': 'octl', 'dims': {'l': '120', 'w': '70', 'h': '45'}, 'qty': 1}])
    L = mk('L', {'A': '420', 'B': '380'}, n='أم خالد', ct='tri', back=['A', 'B'], tb=[{'type': 'tbig', 'shape': 'round', 'dims': {'l': '90', 'w': '90', 'h': '42'}, 'qty': 1}])
    I = mk('I', {'A': '470'}, n='مستقيم'); N = mk('U', {'A': '494', 'B': '547', 'C': '283'}, n='بلا مخدات', nocush=1); G = mk('R', {'A': '400'}, n='دائري'); M = mk('L', {'A': '400', 'B': ''}, n='ناقص')
    wait(A, "window.__ev('!Object.keys(dirty).length')", 15000)
    page = lambda X, o: (E(X, f"(()=>{{goOrder('{o}');return 1}})()"), X.wait_for_timeout(400))
    def shot(X, n):
        if SHOT: X.wait_for_timeout(900); X.screenshot(path=f'{SHOT}/{n}.png')
    def pick(X, t, k):
        """tap the middle of a cushion / foam / corner, found by trying the canvas"""
        bx = X.locator('#s3d canvas').bounding_box()
        for fy in [.2 + i * .035 for i in range(20)]:
            for fx in [.06 + i * .055 for i in range(17)]:
                X.mouse.click(bx['x'] + bx['width'] * fx, bx['y'] + bx['height'] * fy)
                h = X.locator('.s3sheet h3')
                if h.count() and h.is_visible():
                    if t in h.inner_text() and k in h.inner_text(): return True
                    X.click('[data-s3="x"]'); bx = X.locator('#s3d canvas').bounding_box()
        return False
    print('— button on the order page')
    page(A, U); ok('3D button under the sheet button', A.locator('[data-s3d]').count() == 1)
    shot(A, 'd0'); page(A, G); ok('no button for a shape not ready', A.locator('[data-s3d]').count() == 0)
    page(A, M); A.click('[data-s3d]'); A.wait_for_timeout(300); ok('missing wall: says what to fill, does not open', A.locator('#s3d').count() == 0 and 'الجدار B' in A.inner_text('#toast'), A.inner_text('#toast'))
    page(A, N); A.click('[data-s3d]'); A.wait_for_timeout(800); ok('no cushions chosen yet: the salon still opens', E(A, "S3D.PK().filter(x=>x.t==='fo').length") == 3 and not A.errs, A.errs[:2]); A.click('[data-s3="close"]'); A.wait_for_timeout(200)
    print('— the salon follows the order')
    page(A, U); A.click('[data-s3d]'); A.wait_for_timeout(1000)
    ok('full screen over everything', A.evaluate("(()=>{const r=document.getElementById('s3d').getBoundingClientRect();return r.width===innerWidth&&r.height===innerHeight&&!!document.elementFromPoint(innerWidth/2,innerHeight-10).closest('#s3d')})()"))
    ok('as many cushions as the order', E(A, "S3D.PK().filter(x=>x.t==='cu').length===cdList(S3D.it,calc(S3D.it)).length"))
    ok('…at their real length', E(A, "S3D.PK().filter(x=>x.t==='cu').every(x=>Math.abs(x.h[0]*2-x.len)<1)"))
    ok('wood colour from the order', 'true' == A.evaluate("(()=>{document.querySelector('[data-s3=pal]').click();return document.querySelector('[data-s3=\"wood:0\"]').getAttribute('aria-pressed')})()"))
    shot(A, 'd1p'); A.click('[data-s3="x"]'); shot(A, 'd1')
    E(A, "(()=>{window.__h0=JSON.stringify(orders.find(o=>o.id==='%s').items[0]);return 1})()" % U); A.click('[data-s3="cam:s"]'); A.wait_for_timeout(300)
    ok('a tap on a cushion opens its designs', pick(A, 'مخدة', 'A'))
    n0 = E(A, "JSON.stringify(cdPieces(S3D.it,calc(S3D.it)))"); A.click('[data-s3="mo:m1"]'); A.wait_for_timeout(200); A.click('[data-s3="ext"]'); A.wait_for_timeout(200); shot(A, 'd2')
    ok('design and extension change the cut pieces of the copy', n0 != E(A, "JSON.stringify(cdPieces(S3D.it,calc(S3D.it)))") and E(A, 'S3D.dirty'))
    ok('the order itself is not touched yet', E(A, "window.__h0===JSON.stringify(orders.find(o=>o.id==='%s').items[0])" % U))
    A.click('[data-s3="x"]'); ok('a tap on the foam offers the مضمة', pick(A, 'إسفنج', 'B')); A.click('[data-s3="mad:A"]'); A.click('[data-s3="x"]')
    A.click('[data-s3="close"]'); A.wait_for_timeout(200); ok('closing with changes asks first', A.is_visible('#v6dlg') and 'حفظ' in A.inner_text('#v6dlg'))
    top = A.evaluate("!!document.elementFromPoint(innerWidth/2,document.querySelector('#v6dlg .v6box').getBoundingClientRect().top+20).closest('#v6dlg')"); ok('the question is above the 3D view', top)
    A.click('#v6dlg [data-v6ok]'); A.wait_for_timeout(700)
    ok('saved: designs written, view closed', A.locator('#s3d').count() == 0 and E(A, "(()=>{const x=orders.find(o=>o.id==='%s').items[0].cdes;return Object.values(x.ov).filter(v=>v==='m1').length===1&&Object.keys(x.ext).length===1&&x.mad.B==='A'&&!!x.lib.m1})()" % U))
    ok('nothing but the fabric and display colours changed', E(A, "(()=>{const a=JSON.parse(window.__h0),b=JSON.parse(JSON.stringify(orders.find(o=>o.id==='%s').items[0]));delete a.cdes;delete b.cdes;delete b.s3c;return JSON.stringify(a)===JSON.stringify(b)})()" % U))
    wait(A, "window.__ev('!Object.keys(dirty).length')", 10000); ok('saved on the server', '"mad": {"B": "A"}' in json.dumps(fs.j("select json_agg(data) from docs where path='orders/%s'" % U), ensure_ascii=False))
    print('— undo, all, conflict')
    page(A, U); A.click('[data-s3d]'); A.wait_for_timeout(600); A.click('[data-s3="cam:s"]'); pick(A, 'مخدة', 'A'); A.click('[data-s3="mo:m5"]'); A.click('[data-s3="all"]'); A.wait_for_timeout(200)
    ok('«all» puts the design on every cushion', E(A, "new Set(Object.values(S3D.it.cdes.ov)).size===1&&Object.values(S3D.it.cdes.ov)[0]==='m5'"))
    A.click('[data-s3="undo"]'); A.wait_for_timeout(200); ok('undo', not E(A, 'S3D.dirty') and E(A, "Object.values(S3D.it.cdes.ov).includes('m4')"))
    pick(A, 'مخدة', 'A'); A.click('[data-s3="mo:m5"]'); E(A, "(()=>{const o=JSON.parse(JSON.stringify(orders.find(o=>o.id==='%s')));o.items[0].wood.A='500';upsertLocal(o);return 1})()" % U)
    A.click('[data-s3="save"]'); A.wait_for_timeout(300); ok('product changed elsewhere meanwhile: refuses, keeps the newer', 'تغيّرت الطلبية' in A.inner_text('#v6dlg') and E(A, "orders.find(o=>o.id==='%s').items[0].wood.A" % U) == '500')
    A.click('#v6dlg [data-v6ok]'); A.click('[data-s3="close"]'); A.wait_for_timeout(200); A.click('#v6dlg [data-v6no]'); A.wait_for_timeout(300); ok('leave without saving', A.locator('#s3d').count() == 0)
    for o, n in ((L, 'd3'), (I, 'd4')):
        page(A, o); A.click('[data-s3d]'); A.wait_for_timeout(700); shot(A, n); A.click('[data-s3="close"]'); A.wait_for_timeout(200)
    print('— decoration pieces: same order as the plan (19/12)')
    for sh, w, ends in (('U', {'A': '494', 'B': '547', 'C': '283'}, ('Cs', 'Be')), ('I', {'A': '470'}, ('As', 'Ae')), ('L', {'A': '420', 'B': '380'}, ('As', 'Be'))):
        for aft in ('arm', 'box'):
            o = mk(sh, w, n='ديكور ' + sh + aft)
            E(A, "(()=>{const o=JSON.parse(JSON.stringify(orders.find(x=>x.id==='%s'))),it=o.items[0];['etype','dafter','dlen','ends'].forEach(n=>it[n]=it[n]||{});%s.forEach((e,i)=>{it.etype[e]='decor';it.dafter[e]='%s';it.dlen[e]=String(30+i*38);it.ends[e]='8'});saveOrderObj(o);return 1})()" % (o, json.dumps(ends), aft))
            page(A, o); A.click('[data-s3d]'); A.wait_for_timeout(300)
            ok(f'{sh}: foam, then {aft}, then decoration at the very end', E(A, "(()=>{const it=S3D.it,c=calc(it),E=S3D.EP();return E.length===4&&E.every(x=>{const g=c[x.k].segs,w=c[x.k].wood,f=x.p==='s'?g[0].a:g[g.length-1].b,in1=x.p==='s'?x.b:x.a,out=x.p==='s'?x.a:x.b,end=x.p==='s'?0:w;return x.t==='decor'?Math.abs(out-end)<.01&&Math.abs(Math.abs(in1-f)-8)<.01:Math.abs(in1-f)<.01})})()"), E(A, "JSON.stringify(S3D.EP())"))
            A.click('[data-s3="close"]'); A.wait_for_timeout(150)
    for _ in range(18): page(A, I); A.click('[data-s3d]'); A.wait_for_timeout(120); A.click('[data-s3="close"]')
    page(A, I); A.click('[data-s3d]'); A.wait_for_timeout(500); ok('opens again and again (contexts are released)', 'لا يدعم' not in A.inner_text('#s3d')); A.click('[data-s3="close"]')
    ok('no page errors (manager)', not A.errs, A.errs[:3])
    print('— worker: looks only')
    E(A, "(()=>{staff={depts:[{id:'d1',name:'الخياطة',cinfo:{name:true}}],workers:[{id:'w1',name:'حميد',dept:'d1'}]};saveStaff();return 1})()")
    E(A, "(async()=>{await AUTH.createWorker({name:'حميد',phone:'0502222222',pw:'temp123'});return 1})()"); fs.sql("update profiles set worker_id='w1' where name='حميد'")
    cw, W = device(b, fs); login(W, '0502222222', 'temp123'); home(W); wait(W, f"window.__ev('orders.some(o=>o.id===\"{L}\")')", 10000)
    page(W, L); ok('the worker has the 3D button', W.locator('[data-s3d]').count() == 1 and W.is_visible('[data-s3d]'))
    W.click('[data-s3d]'); W.wait_for_timeout(700); W.click('[data-s3="cam:s"]'); W.wait_for_timeout(200)
    ok('it opens for him, read-only: no tap changes anything', W.locator('#s3d').count() == 1 and not pick(W, '', '') and not W.is_visible('.s3save') and not W.is_visible('.s3tag'))
    W.click('[data-s3="close"]'); W.wait_for_timeout(200); ok('closes without a question', W.locator('#s3d').count() == 0 and not W.errs, W.errs[:2])
    b.close()
summary()
