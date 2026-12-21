import base64
from base import *
build(); srv = serve(); fs = FakeSupa()
OUT = sys.argv[1] if len(sys.argv) > 1 else ''
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    E(A, """(()=>{const c=newClient({nick:'ابو منصور المنهالي',name:'',phone:'0522565633',emirate:'عجمان'});if(!clients.includes(c))clients.push(c);
     const o=blank();o.id='oFS1';o.clientId=c.id;o.client=snap(c);o.status='saved';o.no=57;o.noFinal=true;o.ts=Date.now();const it=newSalon();it.shape='L';ensure(it);Object.assign(it.wood,{A:'400',B:'300'});it.corners[0].type='tri';it.corners[0].a='100';it.corners[0].b='100';ensure(it);o.items.push(it);orders.push(o);dirty['orders/'+o.id]=1;
     const t=blank();t.id='oFS2';t.clientId=c.id;t.client=snap(c);t.status='saved';t.no=31;t.noFinal=true;t.ts=Date.now()-1e9;t.items.push(newSalon());orders.push(t);dirty['orders/'+t.id]=1;store('asalat-orders',orders);
     view='follows';render();return 1})()""")
    wait(A, "window.__ev('!Object.keys(dirty).length')", 12000); A.wait_for_timeout(1500)
    E(A, "(()=>{trashIt('o','oFS2');view='follows';render();return 1})()"); A.wait_for_timeout(1500)
    A.click('[data-fabadd]'); A.wait_for_timeout(300)
    A.fill('#fpq', 'منصور'); A.wait_for_timeout(200)
    ok('orders of the client: the open one and the one in the bin (marked); the client alone under «زبون بدون طلبية»', A.locator('[data-fabo]').count() == 1 and A.locator('[data-fabt]').count() == 1)
    A.click('[data-fabo=oFS1]'); A.wait_for_timeout(400)
    A.click('[data-fet=missing]'); A.wait_for_timeout(300); 
    fe_reach(A, '[data-fesave]')
    ok('21/12: «قطعة ناقصة» without «أين القطعة؟» (no plan, no list)', A.locator('.fepl').count() == 0 and A.locator('[data-fepc]').count() == 0)
    fe_reach(A, '#fe_desc', more=True); A.fill('#fe_desc', 'تغيير الخشبة المكسورة، نفس اللون.'); E(A, "(()=>{document.querySelector('[data-fe=urgent]').checked=true;return 1})()")
    A.click('[data-fesave]'); A.wait_for_timeout(800)
    fid = E(A, "curFollow")
    wait(A, "window.__ev('follows.some(f=>f.id===curFollow)')", 8000)
    ok('saved', E(A, f"(()=>{{const f=follows.find(x=>x.id==='{fid}');return !!f&&f.title==='قطعة ناقصة'}})()"))
    for mode in ['phone', 'a4']:
        r = E(A, f"(async()=>{{const f=follows.find(x=>x.id==='{fid}');const r=await fSheet(f,'{mode}');const t=new TextDecoder('latin1').decode(r.bytes);return [b64e(r.bytes),r.pages,(t.match(/MediaBox \\[0 0 ([\\d.]+) ([\\d.]+)\\]/)||[]).slice(1)]}})()")
        if OUT: open(f'{OUT}/follow-{mode}.pdf', 'wb').write(base64.b64decode(r[0]))
        ok(f'sheet ({mode}) is built', r[1] >= 1, r[1:])
        if mode == 'phone': ok('phone sheet: one page, 105 mm wide', r[1] == 1 and abs(float(r[2][0]) - 297.6) < 1, r[2])
    print('— no order in the app')
    E(A, "(()=>{view='follows';render();return 1})()"); A.wait_for_timeout(300)
    A.click('[data-fabadd]'); A.wait_for_timeout(300); A.click('[data-fpt="c"]'); A.wait_for_timeout(200); A.fill('#fpq', 'منصور'); A.wait_for_timeout(200)
    A.click('[data-fpc="0"]'); A.wait_for_timeout(400)
    ok('form on the client only, with «القطعة أو المنتج»', E(A, "view") == 'fedit' and E(A, "FE.f.order") == '' and 'بدون طلبية' in A.inner_text('main, #app'))
    A.click('[data-fet=repair]'); A.wait_for_timeout(300); fe_reach(A, '[data-fesave]'); A.click('[data-fesave]'); A.wait_for_timeout(1200)
    fid2 = E(A, "curFollow")
    wait(A, "window.__ev('follows.some(f=>f.id===curFollow&&f.no)')", 8000)
    ok('saved on the server with the client', fs.j(f"select data->'oclient'->>'nick' n from docs where path='follows/{fid2}'")[0][0]['n'] == 'ابو منصور المنهالي')
    print('— an order in the bin')
    E(A, "(()=>{view='follows';render();return 1})()"); A.wait_for_timeout(300)
    A.click('[data-fabadd]'); A.wait_for_timeout(300); A.fill('#fpq', 'منصور'); A.wait_for_timeout(200)
    A.click('[data-fabt=oFS2]'); A.wait_for_timeout(300); A.click('#v6dlg [data-v6ok]'); A.wait_for_timeout(400)
    ok('picking it restores it and opens the form', E(A, "orders.some(o=>o.id==='oFS2')&&view==='fedit'&&FE.f.order==='oFS2'"))
    ok('no page errors', not A.errs, A.errs)
    b.close()
summary()
