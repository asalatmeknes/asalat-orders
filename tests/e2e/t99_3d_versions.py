# 3D of the versions (24/12): wood only = the wood and the armrests; foam only = the foam on the floor, its cushions and fabrics; the client's page the same
from base import *
import s3ui as U3
build(); srv = serve(); fs = FakeSupa()
MK = """((n,sv,shape,x={})=>{const it=newSalon();if(sv)it.sv=sv;it.shape=shape;if(x.cj)it.cjoin=x.cj;ensure(it);Object.assign(it.wood,{A:'440',B:'300',C:'300',D:'300',E:'300',gap:'150'});it.color='بني جوزي';it.corners.forEach(c=>{c.type=x.ct||'cushion';c.a=c.b='100'});it.tables=[];const c=calc(it);if(sv!=='w')sidesOf(it).forEach(k=>c[k].segs.forEach(g=>{it.cush[g.key]={n:String(Math.max(1,Math.round(g.len/90)))}}));const o={...blank(),client:{nick:n,name:'',phone:'0522565633',emirate:'دبي'},items:[it]};o.status='saved';persist(o,true);return o.id})"""
K = "(()=>{const t={};S3D.PK().forEach(p=>t[p.t]=(t[p.t]||0)+1);return t})()"
TABS = "[...document.querySelectorAll('#s3d [data-s3^=\"tab:\"]')].map(b=>b.dataset.s3.slice(4)).join()"
G = "(id=>{const g=JSON.parse(JSON.stringify(orders.find(o=>o.id===id).items[0])),r={};['type','shape','pn','cjoin','bstyle','depth','height','front','fgap','wood','corners','ends','etype','eshape','dafter','dlen','mids','cush','color','wcol','s3c','cdes','back'].forEach(k=>{if(g[k]!=null)r[k]=g[k]});return r})"
def close(A): U3.shut(A)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); ok('in', home(A), A.errs); ids = {}
    for sv, nm in (('', 'كامل'), ('w', 'خشب'), ('f', 'إسفنج')):
        o = ids[sv] = E(A, MK + "('%s','%s','U')" % (nm, sv)); E(A, "(curOrder='%s',view='order',DT.id='%s',DT.tab='items',render(),1)" % (o, o)); A.wait_for_timeout(500)
        ok(nm + ': the 3D button in the order', A.locator('.dtc [data-s3d]').count() == 1, A.locator('[data-s3d]').count()); ok(nm + ': the fabrics line only with foam', sv != 'w' or A.locator('.fbline').count() == 0)
        A.click('.dtc [data-s3d]'); A.wait_for_timeout(1500); k = E(A, K); h = E(A, 'S3D.H()'); A.screenshot(path='/tmp/x%s.png' % (sv or 'c'))
        if sv == 'w': ok('wood only: armrests and front, no foam, no cushion', k.get('ar') == 2 and k.get('fr') and not any(k.get(x) for x in ('fo', 'cu', 'sc', 'co')), k)
        if sv == 'f': ok('foam only: foam, corners, cushions, no wood and no armrest, on the floor', k.get('fo') and k.get('cu') and k.get('co') and not k.get('ar') and not k.get('fr') and h['wood'] == 0 and h['seat'] == 27, [k, h])
        if not sv: ok('the whole one as before', k.get('fo') and k.get('cu') and k.get('ar') == 2 and h['wood'] > 0, [k, h])
        U3.press(A, 'more'); t = A.evaluate("[...document.querySelectorAll('#s3d .mo button')].map(b=>(b.dataset.pt||b.dataset.s3).replace('mm:','')).sort().join()"); ok(nm + ': its choices in «تخصيص»', t == {'': 'acc,arm,dim,fab,hgt,lay,rug,sew,stg,wal', 'w': 'arm,dim,hgt,wal', 'f': 'dim,fab,sew,stg,wal'}[sv], t); ok(nm + ': the fabric, the wood', (U3.q(A, 'sec:fab').count(), U3.q(A, 'sec:wood').count()) == {'': (1, 1), 'w': (0, 1), 'f': (1, 0)}[sv]); U3.press(A, 'more')
        if sv: E(A, "(document.querySelector('[data-s3=\"cam:t\"]').click(),1)"); A.wait_for_timeout(300)
        close(A)
    print('— every shape')
    for sv in 'wf':
        for sh, x in (('L', {}), ('I', {}), ('P', {}), ('O', {'cj': 'LF'}), ('O', {'cj': 'B', 'ct': 'tri'}), ('U', {'ct': 'pass'})):
            o = E(A, MK + "('x','%s','%s',%s)" % (sv, sh, json.dumps(x))); E(A, "(s3dOpen('%s',0),1)" % o); A.wait_for_timeout(500); up = A.locator('#s3d').count() == 1; k = E(A, K) if up else A.inner_text('body')[-200:]
            if not up: ok(f'{sv} {sh} {x}', False, k); continue
            ok(f'{sv} {sh} {x}', (not k.get('fo') and k.get('fr')) if sv == 'w' else (k.get('fo') and not k.get('fr') and not k.get('ar')), k); A.screenshot(path='/tmp/y_%s_%s%s.png' % (sv, sh, x.get('cj', ''))); close(A)
    print('— the fabrics of a foam order'); E(A, "(s3dOpen('%s',0),1)" % ids['f']); A.wait_for_timeout(700); U3.menu(A, 'fab', 'fsl:A'); U3.press(A, 'pA:2'); U3.save(A); ok('a colour is saved, still foam only', E(A, "(()=>{const i=orders.find(o=>o.id==='%s').items[0];return [i.sv,i.s3c.pA].join()})()" % ids['f']) == 'f,2'); close(A)
    print('— the client: only the fields the server gives'); E(A, "(async()=>{const r=await fetch('js/salon3d.js');(0,eval)(await r.text());return 1})()")
    for sv, nm in (('w', 'wood'), ('f', 'foam')):
        g = E(A, "(()=>{window.__g=%s('%s');return [__g.sv||'',__g.etype.sv]})()" % (G, ids[sv])); ok(nm + ': the version is in what he receives', g == ['', sv], g); ok(nm + ': not left out', E(A, 'SALON3D.miss(__g)') == 0)
        n = E(A, "SALON3D.shot(__g,480,360,{}).length"); ok(nm + ': his picture', n > 5000, n); E(A, "(window.__v=SALON3D.open(__g,{}),1)"); A.wait_for_timeout(1200)
        k = E(A, "(()=>{const t={};__v.PK().forEach(p=>t[p.t]=(t[p.t]||0)+1);return [t,__v.H().wood]})()"); ok(nm + ': drawn as in the app', (not k[0].get('fo') and k[0].get('ar') == 2) if sv == 'w' else (k[0].get('fo') and not k[0].get('ar') and k[1] == 0), k); A.screenshot(path='/tmp/z%s.png' % sv); A.click('[data-s3="close"]'); A.wait_for_timeout(200)
    ok('no page errors', not A.errs, A.errs[:3]); b.close()
summary()
