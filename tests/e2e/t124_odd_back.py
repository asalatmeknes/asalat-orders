# 31/12: the back (الظهر) wall by wall in a salon of a special shape (26d-odd.js): the lengths, the seat, the plans, the sheet, the offer; and it stays when the shape is changed
from base import *
build(); srv = serve(); fs = FakeSupa(); SH = os.environ.get('ASL_SHOTS', '/tmp/oddb'); os.makedirs(SH, exist_ok=True)
W7 = [[300, 90], [120, -90], [49, 90], [51, -90], [51, 90], [492, 90], [345, 0]]
MK = """((W,a0)=>{order=blank();order.client={nick:'زبون الظهر',name:'',phone:'0501231299',emirate:'دبي'};const it=newSalon();it.shape='X';it.depth='75';it.xs=W.map((_,i)=>String.fromCharCode(65+i));it.wood={};W.forEach((w,i)=>it.wood[it.xs[i]]=String(w[0]));
 it.xe=[['A','s'],[it.xs.at(-1),'e']];it.etype={As:'none',[it.xs.at(-1)+'e']:'none'};it.ends={};it.corners=[];it.back={};it.odd={v:1,all:[{W:W.map(w=>({l:w[0],t:w[1]})),a0,br:{},cuts:{},sz:{},mg:{},am:1,off:[0,0]}]};order.items.push(it);ensure(it);edit=0;step=1;view='new';sstep=2;render();return 1})(%s,180)"""
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); ok('in', home(A), A.errs); A.set_viewport_size({'width': 390, 'height': 844}); W = A.wait_for_timeout
    it = lambda s='': E(A, 'order.items[0]' + s); shot = lambda k: A.screenshot(path=f'{SH}/{k}.png'); T = lambda s: A.inner_text(s)
    pc = lambda: E(A, "backPieces(order.items[0]).map(x=>[x.place,x.len,x.t])"); eff = lambda: E(A, "order.items[0].xs.map(k=>+woodEff(order.items[0],k).toFixed(1))"); foam = lambda: E(A, "ODX.pcs(order.items[0]).map(p=>[p.k,p.a,p.b])")
    E(A, MK % json.dumps(W7)); W(200); E(A, "(sstep=4,render(),1)"); W(150); A.click('[data-oddgo]'); W(300); print('  ', [e.get_attribute('data-cq') for e in A.query_selector_all('#oddpg [data-cq]')]); q = A.query_selector_all('#oddpg [data-cq$=":tr"]'); q[-1].click(); W(200); A.query_selector_all('#oddpg [data-cq$=":cs"]')[0].click(); W(200); A.click('#od_ok'); W(200); E(A, "(sstep=2,render(),1)"); W(200); f0 = foam(); print('  ', f0)
    ok('each wall can be chosen', A.locator('.srow [data-bside]').count() == 7 and 'غير متاح' not in T('#app'), T('#app')[:300]); shot('empty')
    A.click('.srow [data-bside="B"]'); W(200); ok('one back: its own wall, and only what meets it is shorter', pc() == [['B', 120, 4]] and eff() == [296, 120, 53, 51, 51, 492, 345], (pc(), eff()))
    for k in 'ACDEFG': A.click(f'.srow [data-bside="{k}"]'); W(120)
    print('  ', pc(), eff(), foam()); shot('all')
    tr = E(A, "ODX.cor(order.items[0]).map(z=>z.type)"); print('   corners', tr)
    ok('all walls: small steps too', [x[0] for x in pc()][:6] == ['A-1', 'A-2', 'B', 'C', 'D', 'E'] and [x[1] for x in pc()][:6] == [150, 150, 120, 45, 55, 47], pc())
    ok('the seat after the back', eff() == [296, 120, 49, 51, 51, 484, 341], eff()); ok('the foam keeps its width', all(x[2] == 75 or x[2] > 75 for x in foam() if x[0] == 'f') and E(A, "ODX.ok(order.items[0])"), foam())
    ok('a tap on the plan', A.locator('[data-plan=back] [data-bside]').count() == 7); A.locator('[data-plan=back] [data-bside="E"]').click(); W(200); ok('takes it off', 'E' not in it('.back.sides'), it('.back')); A.click('.srow [data-bside="E"]'); W(150)
    A.click('[data-bkdiff]'); W(200); A.fill('#bktsF', '8'); W(200); ok('a thickness of its own', eff()[6] == 337 and [x[2] for x in pc() if x[0].startswith('F')][0] == 8, (eff(), pc())); shot('diff')
    A.evaluate("window.scrollTo(0,0)"); shot('diff_top'); A.click('[data-bkdiff]'); W(200); A.click('[data-bpadd]'); W(200); A.fill('[data-bpx="0:len"]', '90')
    ok('the offer counts it', abs(E(A, "oqPcs(order.items[0]).find(x=>x.k==='back').q") - (E(A, "Object.values(backPanels(order.items[0])).reduce((t,x)=>t+x.len,0)") + 90) / 100) < .06, E(A, "oqPcs(order.items[0])"))
    for i, k in enumerate((4, 6, 7, 10)): E(A, f"(sstep={k},render(),window.scrollTo(0,0),1)"); W(250); shot(f's{k}')
    # the shape opened again: the same number of walls keeps everything
    E(A, "(sstep=4,render(),1)"); W(150); A.click('[data-oddgo]'); W(300); shot('editor'); ok('the editor shows the walls as they were measured', E(A, "ODX.S.W.map(w=>+w.l)") == [w[0] for w in W7], E(A, "ODX.S.W")); A.click('#od_ok'); W(300)
    ok('kept after changing the shape', len(it('.back.sides')) == 7 and it('.back.extra')[0]['len'] == '90' and it('.wood.A') == '300', it('.back'))
    import base64
    for d in ('all', 'dp:carp', 'dp:sew'):
        r = A.evaluate("async d=>await window.__ev(`(async()=>{const o=JSON.parse(JSON.stringify(order));o.no=5;const _p=pText,T=[];pText=(...a)=>{T.push(String(a[2]));return _p(...a)};let r;try{r=await sheetPDF(o,[0],'${d}',{})}finally{pText=_p}const u=r instanceof Blob?new Uint8Array(await r.arrayBuffer()):r&&r.bytes||r;let s='';for(const c of u)s+=String.fromCharCode(c);return[T.join(' | '),btoa(s)]})()`)", d)
        open(f"{SH}/sheet_{d.replace(':', '_')}.pdf", 'wb').write(base64.b64decode(r[1])); ok('sheet ' + d, len(r[1]) > 5000 and ('قطع الظهر' in r[0]) , r[0][:200])
    ok('labels and delivery', sum(1 for x in E(A, "lblPieces(order.items[0])") if x['g'] == 'b') == len(pc()) + 1, E(A, "lblPieces(order.items[0]).map(x=>x.name)")); E(A, "(async()=>{const r=await labelsPDF({...order,no:5},[0]);return 1})()")
    # slanted walls, and a thick back
    E(A, MK % json.dumps([[300, 45], [150, 45], [400, 0]])); W(200); E(A, "(order.items[0].back={sides:['A','B','C'],t:'10',h:'78'},render(),1)"); W(200); shot('slant'); print('  ', pc(), eff()); ok('slanted walls', len(pc()) >= 3 and E(A, "ODX.ok(order.items[0])") and all(0 < x[1] <= 244 for x in pc()), pc())
    # the usual shapes are as before
    r = E(A, "['I','L','U'].map(s=>{const it=newSalon();it.shape=s;it.wood={A:'400',B:'350',C:'300'};ensure(it);it.back={sides:sidesOf(it),t:'4',h:'78'};return[s,backPieces(it).map(x=>x.place+x.len).join(),sidesOf(it).map(k=>woodEff(it,k)).join()]})"); print('  ', r); ok('no page errors', not A.errs, A.errs); b.close()
summary()
