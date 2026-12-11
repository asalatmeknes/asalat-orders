from base import *
build(); srv = serve(); fs = FakeSupa()
NEW = """(()=>{const o=blank();o.client={nick:'اب منصور',name:'',phone:'0501231288',emirate:'دبي'};const c=newCurtain();c.room='غرفة';o.items.push(c);o.status='saved';o.no=34;o.noFinal=true;o.missing=orderMissing(o);orders.push(o);dirty[o.id]=1;curOrder=o.id;backView='home';view='order';render();return o.id})()"""
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    oid = E(A, NEW); A.wait_for_timeout(500)
    print('— «استكمال الآن» opens only the page with the missing information (11/12)')
    A.click('[data-dtmiss]'); A.wait_for_timeout(300)
    A.click('#v6dlg [data-ok], .dlg [data-ok], button:has-text("استكمال الآن")'); A.wait_for_timeout(400)
    ok('the bar is «إلغاء · حفظ», no «التالي»', A.locator('[data-fixsave]').count() == 1 and A.locator('[data-next]').count() == 0)
    A.fill('#cw', '300'); A.fill('#ch', '280'); A.fill('#fb0', 'مخمل'); A.wait_for_timeout(200)
    A.click('[data-fixsave]'); A.wait_for_timeout(400)
    ok('«حفظ» saves the order and returns to it', E(A, "view") == 'order' and E(A, f"orders.find(o=>o.id==='{oid}').items[0].width") == '300')
    r=E(A, f"JSON.stringify(orderMissing(orders.find(o=>o.id==='{oid}')))"); ok('nothing missing any more', r == '[]', r)
    E(A, "(()=>{order=blank();order.client={nick:'جديد',name:'',phone:'0501231299',emirate:'دبي'};order.items.push(newCurtain());edit=0;step=1;view='new';render();return 1})()"); A.wait_for_timeout(300)
    ok('a new order has its normal bar again', A.locator('[data-next]').count() == 1 and A.locator('[data-fixsave]').count() == 0)
    ok('no page errors', not A.errs, A.errs)
    b.close()
summary()
