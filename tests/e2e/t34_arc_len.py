from base import *
build(); srv = serve(); fs = FakeSupa()
NEW = """(()=>{const o=blank();o.client={nick:'اب منصور',name:'',phone:'0501231299',emirate:'دبي'};
 const a=newCurtain();Object.assign(a,{room:'',cshape:'R',cs:{A:'500'},height:'320',layers:'2',fabrics:['مخمل','شيفون',''],splits:['2','1','1']});
 o.items.push(a);o.status='saved';o.no=37;o.noFinal=true;orders.push(o);dirty[o.id]=1;curOrder=o.id;backView='home';view='order';render();return o.id})()"""
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    print('— round curtain by arc length only (11/12)')
    oid = E(A, NEW); A.wait_for_timeout(500)
    ok('arc length + height + fabric = nothing missing', E(A, "JSON.stringify(issues(orders.find(o=>o.id===curOrder).items[0]))") == '[]')
    ok('no arc length → «أدخل طول القوس والارتفاع.»', E(A, "(()=>{const it=newCurtain();it.cshape='R';it.cs={};it.height='300';it.fabrics=['x','',''];return issues(it).join('|')})()") == 'أدخل طول القوس والارتفاع.')
    r = E(A, f"(async()=>{{const o=orders.find(x=>x.id==='{oid}');const r=await sheetPDF(o,[0],'all',{{}});return Array.from(r.bytes)}})()")
    open('/tmp/arc_len.pdf','wb').write(bytes(r))
    ok('the sheet is made', len(r) > 1000)
    E(A, "(()=>{editOrder(curOrder);edit=0;render();return 1})()"); A.wait_for_timeout(400)
    ok('the form has no opening width field', A.locator('#cro').count() == 0 and A.locator('#csA').count() == 1)
    A.fill('#csA', ''); A.wait_for_timeout(200)
    A.click('[data-next]'); A.wait_for_timeout(400); ok('26/12: what is missing is said', A.is_visible('#v6dlg')); A.click('#v6dlg button:not([data-v6ok])'); A.wait_for_timeout(500)
    ok('saving with the arc length missing is allowed (kept as missing)', E(A, "edit") is None)
    ok('the top view says «طول القوس», no «الفتحة»', E(A, "(()=>{const it=newCurtain();it.cshape='R';it.cs={A:'500'};const s=cPlanSVG(it,600,300);return s.includes('طول القوس 500')&&!s.includes('الفتحة')})()"))
    ok('no page errors', not A.errs, A.errs)
    b.close()
summary()
