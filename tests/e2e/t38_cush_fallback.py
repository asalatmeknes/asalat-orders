from base import *
build(); srv = serve(); fs = FakeSupa()
MK = """(()=>{order=blank();const it=newSalon();it.shape='U';ensure(it);Object.assign(it.wood,{A:'500',B:'300',C:'270'});ensure(it);
 it.corners.forEach(c=>{c.type='pass';c.over='A'});it.mids={A:[{w:'40',pos:'',style:'closed'}]};it.etype={Ce:'none',Be:'arm'};it.ends={Ce:'',Be:'10'};it.eshape={Be:'curve'};ensure(it);
 order.items.push(it);edit=0;step=1;sstep=7;view='new';render();return 1})()"""
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    E(A, MK); A.wait_for_timeout(500)
    S = E(A, "JSON.stringify(Object.fromEntries(sidesOf(order.items[0]).flatMap(k=>calc(order.items[0])[k].segs.map(g=>[g.name,cushSug(g).map(x=>x.n+'x'+Math.round(x.w)+(x.s?'+s':''))]))))")
    ok('12/12: 230 with no count in 78–90 → nearest in 75–100 (3 × 77)', '"A1":["3x77"]' in S, S)
    ok('183 → 2 × 92 and 2 × 78 with the side cushion', '"C":["2x78+s","2x92"]' in S, S)
    ok('the fallback options carry the «75–100» badge', A.locator('#csegA1 .csd').count() >= 1 and '75–100' in A.inner_text('#csegA1'))
    A.fill('#cnA1', '2'); A.press('#cnA1', 'Tab'); A.wait_for_timeout(400)
    ok('18/12: a typed count giving 115 cm (over 100) is a missing item', E(A, "issues(order.items[0]).filter(x=>/الإسفنج A1/.test(x)&&/75–100/.test(x)).length") == 1)
    ok('… and the card is red with the reason (115 cm)', A.query_selector('#csegA1.bad') is not None and 'أكبر من الحد الأقصى 100' in A.inner_text('#csegA1'), repr(A.inner_text('#csegA1'))+' | '+str(E(A,'JSON.stringify(order.items[0].cush)'))+' | '+str(E(A,'document.querySelector("#csegA1").innerHTML.slice(0,600)')))
    E(A, "(()=>{const it=order.items[0];it.cush={C:{n:'2'},A1:{n:'3'},A2:{n:'3'},B:{n:'2'}};render();return 1})()"); A.wait_for_timeout(400)
    ok('cushions are drawn after all the foam (last shapes of the plan)', E(A, "(()=>{const p=[...document.querySelectorAll('#plan polygon, .plan polygon, svg polygon')];const f=p.map(x=>x.getAttribute('fill'));const lastFoam=f.lastIndexOf('#5a6fd6'),firstCush=f.indexOf('#ffffff');return firstCush>lastFoam})()"))
    ok('no page errors', not A.errs, A.errs)
    b.close()
summary()
