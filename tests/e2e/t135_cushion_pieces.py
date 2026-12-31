# 01/01/2027: a cushion face of one to five pieces, their number chosen in a list (21f-cushion-designs.js)
from base import *
build(); srv = serve(); fs = FakeSupa(); SH = os.environ.get('SHOTS', '/tmp')
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A); W = lambda: A.wait_for_timeout(220)
    E(A, "(()=>{view='sewm';render();return 1})()"); W(); A.click('[data-dft=cush]'); W(); A.click('[data-cdadd]'); W(); A.fill('[data-cdn]', 'خمس قطع')
    ok('a list with five choices', A.locator('#cdtn option').all_inner_texts() == ['قطعة واحدة', '2 قطع', '3 قطع', '4 قطع', '5 قطع'], A.locator('#cdtn option').all_inner_texts())
    for n in (1, 2, 3, 4, 5):
        A.select_option('#cdtn', str(n)); W(); ok(f'{n}: as many fabrics and pieces', A.locator('[data-cdf$=":A"]').count() == n and E(A, "cdParts(cdAll()[9],85).length") == n)
    A.screenshot(path=f'{SH}/cp_5.png', full_page=True); P = lambda L: E(A, f"cdParts(cdAll()[9],{L}).map(p=>[p.f,p.net])"); ok('equal, the design between the plain', P(85) == [['C', 17], ['A', 17], ['C', 17], ['A', 17], ['C', 17]], P(85))
    A.fill('[data-cdw="9:1"]', '10'); A.fill('[data-cdw="9:3"]', '10'); W(); q = [x[1] for x in P(85)]; ok('two written, the others share the rest', abs(sum(q) - 85) < .01 and q[1] == q[3] == 10 and abs(q[0] - 65/3) < .01, q)
    for i in (0, 2, 4): A.fill(f'[data-cdw="9:{i}"]', '15')
    A.click('[data-cdok]'); W(); ok('all written: refused', 'اترك قطعة' in A.inner_text('#cderr')); A.fill('[data-cdw="9:2"]', '')
    for i in (0, 4): A.fill(f'[data-cdw="9:{i}"]', '')
    A.screenshot(path=f'{SH}/cp_w.png', full_page=True); A.click('[data-cdok]'); W(); ok('in the list', '5 قطع' in A.inner_text('.cdrow >> nth=9')); A.click('[data-hsave]'); A.wait_for_timeout(1200); ok('kept', E(A, "settings.cdes[9].t") == 5 and not E(A, 'setDirty()'))
    oid = E(A, """(()=>{const it=newSalon();it.shape='L';order=blank();order.client.nick='أ';Object.assign(it.wood,{A:'400',B:'300'});ensure(it);it.etype={As:'arm',Be:'arm'};it.eshape={As:'curve',Be:'curve'};const c=calc(it);Object.keys(c).forEach(k=>(c[k].segs||[]).forEach(g=>{const o=cushOpts(g)[0];if(o)it.cush[g.key]=cushPut(g,o.n,o.s,o.e)}));const id=cdAll()[9].id;cdState(it).all=id;cdKeep(it,id);order.items.push(it);order.status='saved';persist(order,true);return order.id})()"""); IT = f"orders.find(o=>o.id==='{oid}').items[0]"
    pc = E(A, f"cdPieces({IT},calc({IT})).filter(p=>/وجه (طرف|داخلي)/.test(p.name)).length"); n = E(A, f"cdList({IT},calc({IT})).length"); ok('the cutting list: five pieces a cushion', n > 0 and pc == n * 5, (pc, n)); cut = E(A, f"cdPieces({IT},calc({IT})).filter(p=>p.name==='وجه داخلي'&&p.f==='A').map(p=>p.cut)"); ok('10 net = 12 cut', set(cut) == {12}, cut)
    svg = E(A, f"(()=>{{const it={IT},g=cdGroups(it,calc(it))[0];return cdSizeSVG(g.d,g.sizes[0][0],g.sizes[0][1])}})()"); A.evaluate("s=>{const d=document.createElement('div');d.id='zz';d.style.cssText='position:fixed;inset:0;z-index:999;background:#fff;padding:20px';d.innerHTML=s;document.body.append(d)}", svg); A.locator('#zz svg').screenshot(path=f'{SH}/cp_sheet.png'); A.evaluate("document.getElementById('zz').remove()")
    r = A.evaluate('c=>__ev(c)', f"(async()=>{{const r=await makeSheet(orders.find(o=>o.id==='{oid}'),null,'all');return r.bytes.length}})()"); ok('the technical sheet is made', r > 1000); ok('no page errors', not A.errs, A.errs)
summary()
