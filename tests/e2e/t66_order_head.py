from base import *
build(); srv = serve(); fs = FakeSupa()
MK = """(()=>{const it=newSalon();it.shape='L';it.wood=Object.assign(it.wood,{A:'400',B:'300'});ensure(it);const o={...blank(),client:{nick:'أبو منصور',name:'منصور',phone:'0522565633',emirate:'عجمان'},items:[it]};o.status='saved';persist(o,true);return o.id})()"""
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    oid = E(A, MK); wait(A, "window.__ev('!Object.keys(dirty).length')", 10000)
    E(A, f"(()=>{{goOrder('{oid}');return 1}})()"); A.wait_for_timeout(300)
    ok('saved order: no status badge under the client name', A.query_selector('.dthead .dtst [data-ost]') is None and A.query_selector('.dthead .dtst .stc') is None)
    ok('the product keeps its status beside its name', A.query_selector('.dtc .dtnm .stc') is not None)
    ok('chat and client link in a line under the name', A.query_selector('.dtbar2 [data-chat]') is not None and A.query_selector('.dtbar2 [data-dtcl]') is not None)
    ok('product buttons: the sheet as the main one, then edit / follow-up / delete with their names', A.query_selector('.dtacts2 .btn.main[data-sheet]') is not None and [x.inner_text().strip() for x in A.query_selector_all('.dtrow1 .btn')] in (['الورقة', '3D', 'تعديل', 'متابعة'], ['الورقة', 'تعديل', 'متابعة']))
    ok('«إضافة منتج» above the products', A.evaluate("(()=>{const a=document.querySelector('.dtpane [data-dtadd]'),c=document.querySelector('.dtpane .dtc');return !!a&&!!c&&!!(a.compareDocumentPosition(c)&Node.DOCUMENT_POSITION_FOLLOWING)&&document.querySelectorAll('.dtpane [data-dtadd]').length===1})()"))
    A.click('[data-dtmenu]'); A.wait_for_timeout(150)
    ok('21/12: ⋮ menu: no order status (changed only with the product status buttons)', A.query_selector('.ddm [data-ost]') is None and 'حالة الطلبية' not in A.inner_text('.ddm'))
    A.click('[data-dtmenu]'); A.wait_for_timeout(150)
    E(A, f"(()=>{{const o=orders.find(x=>x.id==='{oid}');o.status='canceled';saveOrderObj(JSON.parse(JSON.stringify(o)));render(true);return 1}})()"); A.wait_for_timeout(1500)
    ok('a cancelled order still says so', A.query_selector('.dthead .dtst .stc') is not None)
    ok('no page errors', not A.errs, A.errs[:2]); b.close()
summary()
