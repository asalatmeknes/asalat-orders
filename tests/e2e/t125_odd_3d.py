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
            if A.locator(f'[data-s3="cam:{c}"]').count(): A.evaluate("s=>document.querySelector(s).click()", f'[data-s3="cam:{c}"]'); W(1800)
            A.screenshot(path=f'{SH}/{nm}_{c}.png')
        print('  ', E(A, "[...new Set(S3D.PK().map(x=>x.t))].join()")); A.click('[data-s3="close"]'); W(300)
    CU = {'1f1': 'cs', '1f4': 'tr'}
    view('his', mk(W7, 180, CU), {'sides': list('ABCDEFG'), 't': '4', 'h': '78'}, 'fst')
    view('noback', mk(W7, 180, CU))
    view('slant', mk([[300, 45], [150, 45], [400, 0]]))
    view('two', mk([[300, 0]], 0, {}, [[[350, 0]]]))
    # the cushion of a step: touched in «تعديل», another size and place, along its wall only; kept in the order and on the sheet
    E(A, "(()=>{const o=orders.find(x=>x.items[0].xs&&x.items[0].xs.length===7&&(x.items[0].back||{}).sides);curOrder=o.id;view='order';render();return 1})()"); wait(A, "document.querySelectorAll('[data-s3d]').length===1"); A.click('[data-s3d]'); W(2500)
    sz = lambda: E(A, "(()=>{const q=S3D.step.now();return q&&[q.g.key,q.g.cs,q.g.a]})()"); tapc = lambda k: E(A, "(()=>{const p=S3D.PK().find(x=>x.t==='cu'&&x.key==='%s');return S3D.at(p,0,.3)})()" % k)
    A.mouse.click(*tapc('C:0')); W(900); ok('its own buttons', A.locator('[data-pt="sw:1"]').count() == 1 and 'مخدة الكسرة' in A.inner_text('#s3d'), sz()); A.screenshot(path=f'{SH}/edit.png')
    for i in range(10): A.click('[data-pt="sw:1"]')
    a = sz(); ok('wider', a[1] == 59, a); A.click('[data-pt="sm:1"]'); A.click('[data-pt="sm:1"]'); ok('moved', abs(sz()[2] - a[2]) == 4, (a, sz()))
    P = tapc('C:0'); A.mouse.move(*P); A.mouse.down(); A.mouse.move(P[0] + 15, P[1] + 6, steps=5); W(300); A.mouse.up(); W(300); ok('dragged along its wall', sz()[2] != a[2], sz()); e = sz()
    A.mouse.click(*tapc('F:1')); W(600); ok('a usual cushion has none of it', A.locator('[data-pt="sw:1"]').count() == 0, E(A, 'JSON.stringify(S3D.sel())')); A.click('[data-pt="save"]'); W(900)
    if A.locator('[data-s3="close"]').count(): A.click('[data-s3="close"]'); W(500)
    g = E(A, "(()=>{const it=orders.find(o=>o.id===curOrder).items[0],g=calc(it).C.segs[0];return[g.cs,g.a,it.cush.C,cdList(it,calc(it)).find(q=>q.key==='C:0').len,issues(it)]})()"); ok('kept in the order', g[0] == 59 and abs(g[1] - e[2]) < .2 and g[3] == 59, g); print('  ', g)
    r = A.evaluate("async()=>await window.__ev(`(async()=>{const o=JSON.parse(JSON.stringify(orders.find(o=>o.id===curOrder)));o.no=5;const _p=pText,T=[];pText=(...a)=>{T.push(String(a[2]));return _p(...a)};try{await sheetPDF(o,[0],'all',{})}finally{pText=_p}return T.join(' | ')})()`)"); ok('the new size on the sheet', '61' in r, r[-900:])
    open(SH+'/it.json','w').write(json.dumps(E(A, "orders.map(o=>o.items[0])")))
    ok('no page errors', not A.errs, A.errs); b.close()
summary()
