# 31/12: the 3D page of a salon of a special shape (26d-odd.js d3x, 26-salon3d.js framesX / oddX)
from base import *
build(); srv = serve(); fs = FakeSupa(); SH = os.environ.get('ASL_SHOTS', '/tmp/odd3'); os.makedirs(SH, exist_ok=True)
MK = """((W,a0,cuts,more)=>{const o=blank();o.client={nick:'زبون',name:'',phone:'0501231299',emirate:'دبي'};const it=newSalon();it.shape='X';it.depth='75';const all=[W].concat(more||[]).map((W,i)=>({W:W.map(w=>({l:w[0],t:w[1]})),a0:i?180:a0,br:{},cuts:i?{}:cuts,sz:{},mg:{},am:1,off:i?[0,-380]:[0,0]}));
 it.xs=[];it.xe=[];it.wood={};it.etype={};it.ends={};it.eshape={};it.bstyle={};all.forEach((p,j)=>{p.W.forEach((w,i)=>{const k=String.fromCharCode(65+it.xs.length);it.xs.push(k);it.wood[k]=String(w.l);if(!i)it.xe.push([k,'s']);if(i===p.W.length-1)it.xe.push([k,'e'])})});it.xe.forEach(([k,p],i)=>{const e=k+p;it.etype[e]=i===2?'box':'arm';it.ends[e]=i===2?'40':'8';it.eshape[e]='curve'});
 it.corners=[];it.back={};it.odd={v:1,all};ensure(it);Object.values(calc(it)).forEach(x=>x.segs.forEach(g=>{const m=g.ns&&g.len>200?1:0,n=Math.max(1,Math.round((g.len-28*m)/84));it.cush[g.key]={n,at:g.len,sd:m}}));o.items=[it];o.status='saved';o.stage='new';persist(o,true);curOrder=o.id;view='order';render();return o.id})(%s,%s,%s,%s)"""
def mk(W, a0=180, cuts={}, more=None): return MK % tuple(json.dumps(x) for x in (W, a0, cuts, more))
W7 = [[300, 90], [120, -90], [49, 90], [51, -90], [51, 90], [492, 90], [345, 0]]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); ok('in', home(A), A.errs); A.set_viewport_size({'width': 390, 'height': 844}); W = A.wait_for_timeout
    def view(nm, js, back=None, cams='ft'):
        E(A, js); W(300)
        if back: E(A, "(()=>{const o=orders.find(x=>x.id===curOrder);o.items[0].back=%s;Object.values(calc(o.items[0])).forEach(x=>x.segs.forEach(g=>{const u=o.items[0].cush[g.key];if(u)u.at=g.len}));persist(o,true);render();return 1})()" % json.dumps(back)); W(200)
        n = len(A.errs); wait(A, "document.querySelectorAll('[data-s3d]').length===1"); ok(nm + ': the button is there', A.locator('[data-s3d]').count() == 1)
        A.click('[data-s3d]'); W(2500); ok(nm + ': opens', A.locator('#s3d canvas').count() == 1 and len(A.errs) == n, A.errs[n:n + 2])
        if not A.locator('#s3d canvas').count(): return
        for c in cams:
            if A.locator(f'[data-s3="cam:{c}"]').count(): A.click(f'[data-s3="cam:{c}"]'); W(1800)
            A.screenshot(path=f'{SH}/{nm}_{c}.png')
        print('  ', E(A, "[...new Set(S3D.PK().map(x=>x.t))].join()")); A.click('[data-s3="close"]'); W(300)
    CU = {'1f1': 'cs', '1f4': 'tr'}
    view('his', mk(W7, 180, CU), {'sides': list('ABCDEFG'), 't': '4', 'h': '78'}, 'fst')
    view('noback', mk(W7, 180, CU))
    view('slant', mk([[300, 45], [150, 45], [400, 0]]))
    view('two', mk([[300, 0]], 0, {}, [[[350, 0]]]))
    open(SH+'/it.json','w').write(json.dumps(E(A, "orders.map(o=>o.items[0])")))
    ok('no page errors', not A.errs, A.errs); b.close()
summary()
