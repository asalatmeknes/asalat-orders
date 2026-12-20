from base import *
build(); srv = serve(); fs = FakeSupa()
SH = lambda i: """(async()=>{const o=JSON.parse(JSON.stringify(orders.find(x=>x.id==='%s')));const _p=pText,T=[];pText=(...a)=>{T.push(String(a[2]));return _p(...a)};try{await sheetPDF(o,[0],'all',{},TPLS.all)}finally{pText=_p}return T.join(' | ')})()""" % i
MK = """(()=>{const o=blank();o.client={nick:'زبون',name:'',phone:'0501231234',emirate:'دبي'};const it=newSalon();it.shape='%s';ensure(it);const W='%s'.split(','),T='%s'.split(',');sidesOf(it).forEach((k,i)=>it.wood[k]=W[i]);it.corners.forEach((c,i)=>{c.type=T[i]||T[0];c.a='100';c.b='100'});ensure(it);const c=calc(it);sidesOf(it).forEach(q=>c[q].segs.forEach(g=>{const z=cushSug(g)[0];if(z)it.cush[g.key]={n:String(z.n),sd:z.s}}));const s=cdState(it);cdList(it,calc(it)).forEach((q,i)=>{s.ov[q.key]=['m5','m1'][i%%2];cdKeep(it,s.ov[q.key])});o.items=[it];o.status='saved';saveOrderObj(o);return orders[0].id})()"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    op = lambda P, i: (E(P, "(()=>{s3dOpen('%s',0);return 1})()" % i), P.wait_for_timeout(900))
    def close(P): P.click('[data-s3="close"]'); P.wait_for_timeout(250)
    def go(P, h): P.click(h); P.wait_for_timeout(250)
    print('— settings')
    ok('two sets to start, the plain one by default', E(A, "JSON.stringify([swAll().map(s=>s.n),swDef().k])") == '[["العادية","البليزة / الشنطة"],"n"]')
    ok('a salon made now stays plain', E(A, "!newSalon().sew") is True)

    E(A, "(()=>{settings.sews=swAll().map(s=>({...s}));settings.sewDef='w2';return 1})()"); ok('default بليزة: a new salon gets a copy', E(A, "JSON.stringify(newSalon().sew)") == '{"id":"w2","n":"البليزة / الشنطة","k":"bl","g":6,"cord":1}')
    E(A, "(()=>{settings.sewDef='w1';return 1})()")
    h = E(A, "swEditor('')"); ok('settings page lists them, default marked', 'البليزة / الشنطة' in h and 'افتراضية' in h and 'data-swadd' in h)
    h = E(A, "(()=>{SWED={n:'',k:'bl',g:6,cord:1};const r=swEditor('')+swCheck(SWED);SWED=null;return r})()"); ok('editor: gusset and cord fields, name asked', 'data-swg' in h and 'data-swc' in h and h.endswith('اكتب اسم المجموعة'))
    print('— 3D')
    O = E(A, MK % ('L', '400,400', 'tri')); op(A, O); A.screenshot(path='/tmp/bz0.png')
    go(A, '[data-s3="pal"]'); ok('the choice under the fabrics', A.locator('[data-s3^="sw:"]').count() == 2 and 'الخياطة' in A.inner_text('#s3d .s3sheet'))
    go(A, '[data-s3="sw:w2"]'); ok('chosen, not saved yet', E(A, "S3D.it.sew.k+S3D.dirty") == 'bltrue')
    go(A, '[data-s3="x"]'); A.wait_for_timeout(300); A.screenshot(path='/tmp/bz1.png');
    for j,(y,pp,d) in enumerate([(0,.15,200),(1.57,.15,200),(-1.57,.15,200)]):
        E(A, "(()=>{const c=S3D.cam;c.own=1;c.d=%d;c.y=%s;c.p=%s;c.t=[c.t[0],c.t[1]+40,c.t[2]];S3D.set({});return 1})()" % (d,y,pp)); A.wait_for_timeout(600); A.screenshot(path='/tmp/bzc%d.png' % j)
    ok('no page errors', not A.errs, A.errs[:3])
    go(A, '[data-s3="save"]'); ok('saved in the order', E(A, "orders.find(o=>o.id==='%s').items[0].sew.k" % O) == 'bl')
    go(A, '[data-s3="pal"]'); go(A, '[data-s3="sw:w1"]'); go(A, '[data-s3="undo"]'); ok('undo', E(A, "S3D.it.sew.k") == 'bl' and not E(A, "S3D.dirty")); close(A)
    print('— sheet')
    t = E(A, SH(O)); ok('sheet: the sewing line', 'الخياطة: البليزة / الشنطة' in t and 'جنب 6 سم سادة' in t, t[:600])
    ok('sheet: gussets 8 × 60 in sample', all(x in t for x in ('جنب', '8 × 60')), t[-1500:])
    n = E(A, "(()=>{const o=orders.find(x=>x.id==='%s');const it=o.items[0];return cdPieces(it,calc(it)).filter(p=>p.name==='جنب').length})()" % O)
    ok('two gussets per large cushion (6 + 1 corner = 14)', n == 14, n)
    P0 = E(A, "(()=>{const o=orders.find(x=>x.id==='%s');const it=JSON.parse(JSON.stringify(o.items[0]));delete it.sew;return cdPieces(it,calc(it)).filter(p=>p.name==='جنب').length})()" % O); ok('plain: none', P0 == 0)
    sm = E(A, "(()=>{const it=JSON.parse(JSON.stringify(orders.find(x=>x.id==='%s').items[0]));it.scu={k:{m:{s:'p',b:'z2'}}};return JSON.stringify(scPieces(it,calc(it)).filter(p=>p.name.startsWith('جنب')).map(p=>p.f+':'+p.cut+'x'+p.h))})()" % O)
    ok('small oblong: gussets in its own plain, squares none', json.loads(sm) == ['z2:8x32'] * 8, sm)


    b.close()
summary()
