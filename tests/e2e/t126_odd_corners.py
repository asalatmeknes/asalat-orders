# 31/12: the stage «الزوايا» of a special shape (26d-odd.js)
from base import *
build(); srv = serve(); fs = FakeSupa(); SH = os.environ.get('ASL_SHOTS', '/tmp/oddc'); os.makedirs(SH, exist_ok=True)
W7 = [[300, 90], [120, -90], [49, 90], [51, -90], [51, 90], [492, 90], [345, 0]]
MK = """((W,a0)=>{order=blank();order.client={nick:'زبون الزوايا',name:'',phone:'0501231299',emirate:'دبي'};const it=newSalon();it.shape='X';it.depth='75';it.xs=W.map((_,i)=>String.fromCharCode(65+i));it.wood={};W.forEach((w,i)=>it.wood[it.xs[i]]=String(w[0]));
 it.xe=[['A','s'],[it.xs.at(-1),'e']];it.etype={As:'arm',[it.xs.at(-1)+'e']:'arm'};it.ends={As:'8',[it.xs.at(-1)+'e']:'8'};it.corners=[];it.back={sides:['F'],t:'4',h:'78'};it.odd={v:1,all:[{W:W.map(w=>({l:w[0],t:w[1]})),a0,br:{},cuts:{},sz:{},mg:{},am:1,off:[0,0]}]};order.items.push(it);ensure(it);Object.values(calc(it)).forEach(x=>x.segs.forEach(g=>it.cush[g.key]={n:Math.max(1,Math.round(g.len/86)),at:g.len,sd:0}));edit=0;step=1;view='new';sstep=2;render();return 1})(%s,180)""" % json.dumps(W7)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); ok('in', home(A), A.errs); A.set_viewport_size({'width': 390, 'height': 844}); W = A.wait_for_timeout
    shot = lambda k: A.screenshot(path=f'{SH}/{k}.png'); C = lambda: E(A, "ODX.corners(order.items[0]).map(c=>[c.p+c.n,c.o,Math.round(c.S)])"); c = lambda k: (A.click(f'.occ [data-ocs="{k}"]'), W(200))
    E(A, MK); W(300); A.click('.wnav [data-next]'); W(300); ok('after the back comes the stage of the corners', E(A, 'sstep') == 3 and A.locator('.occ').count() == 3, (E(A, 'sstep'), C())); shot('1'); print('  ', C())
    n0 = E(A, "Object.keys(order.items[0].cush).length"); c('o:cs'); ok('corner foam', C()[0] == ['AB', 'cs', 100], C()); c('z:-5'); ok('its size', C()[0][2] == 95, C()); [c('z:5') for _ in range(8)]; ok('never over its limit', C()[0][2] == 120, C())
    ok('the cushions of what changed are asked again', E(A, "(()=>{const k=calc(order.items[0]);return !k.A.segs[0].cn&&k.F.segs.length>0&&k.C.segs[0].cn===1})()"), E(A, "order.items[0].cush"))
    c('i:2'); c('o:tr'); ok('triangle', C()[2][1] == 'tr', C()); shot('2'); c('o:tb'); ok('square box', C()[2][1] == 'tb', C()); c('o:pa'); a = C()[2][1]; c('t:pa'); ok('the wall that passes', C()[2][1] == 'pa', (a, C())); c('t:pb'); ok('the other one', C()[2][1] == 'pb', C())
    A.locator('#ocv g[data-ocs="i:1"]').click(); W(200); ok('a tap on the plan', E(A, "document.querySelectorAll('.occ')[1].classList.contains('on')")); n = [x for x in ('x', 'n')]
    for o in n: c('o:' + o); ok('the step: ' + o, C()[1][1] == o, C())
    c('o:pa'); ok('the step: overlap', C()[1][1] in ('pa', 'pb'), C()); shot('3')
    A.evaluate('window.scrollTo(0,400)'); W(200); s = A.evaluate("(()=>{const r=document.querySelector('#ocv').getBoundingClientRect(),q=document.querySelector('.stage').getBoundingClientRect();return[r.top,q.bottom,scrollY]})()"); ok('the plan stays in sight', abs(s[0] - s[1]) < 3, s); shot('4')
    A.click('#ocv [data-ocs="m:d"]'); W(2500); ok('3D in its place', A.locator('#ocv #s3d canvas').count() == 1 and not A.evaluate("document.body.classList.contains('s3open')"), A.errs); shot('5'); c('i:2'); c('o:tr'); W(2000); ok('it follows the choice', A.locator('#s3d').count() == 1 and C()[2][1] == 'tr'); shot('6')
    A.click('.wnav [data-next]'); W(400); ok('then the walls, and the 3D is let go', E(A, 'sstep') == 4 and A.locator('#s3d').count() == 0); A.click('.wnav [data-prev]'); W(300); ok('back to it', E(A, 'sstep') == 3)
    A.click('#ocv [data-ocs="m:p"]'); W(200); E(A, "(sstep=4,render(),1)"); W(200); A.click('[data-oddgo]'); W(300); ok('the drawing page has the same corners', E(A, "ODX.S.cuts")[E(A, "ODX.corners(order.items[0])[2].k")] == 'tr'); A.click('#od_ok'); W(300); ok('kept', C()[0] == ['AB', 'cs', 120] and C()[2][1] == 'tr', C())
    E(A, "(()=>{order.items=[newSalon()];const it=order.items[0];it.shape='L';ensure(it);sstep=3;render();return 1})()"); W(200); ok('an L keeps its own stage', A.locator('[data-ctype]').count() >= 4 and A.locator('.occ').count() == 0 and 5 not in E(A, "sskip(order.items[0])"))
    ok('no page errors', not A.errs, A.errs); b.close()
summary()
