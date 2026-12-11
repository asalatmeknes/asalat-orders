from base import *
build(); srv = serve(); fs = FakeSupa()
MK = """(()=>{for(const n of ['1','2','3']){const o=blank();o.id='oTR'+n;o.client={nick:'اب منصور',name:'',phone:'050123123'+n,emirate:'دبي'};orders.push(o);trashIt('o',o.id)}
 const c={id:'cTR1',nick:'زبون محذوف',name:'',phone:'0509999999',emirate:'دبي'};clients.push(c);trashIt('c','cTR1');view='trash';render();return 1})()"""
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    print('— trash: «مسح الكل» (11/12)')
    E(A, "(()=>{view='trash';render();return 1})()"); A.wait_for_timeout(300)
    ok('empty trash: no «مسح الكل» button', A.query_selector('[data-trall]') is None)
    E(A, MK); A.wait_for_timeout(500)
    ok('manager sees «مسح الكل» next to the title', A.query_selector('[data-trall]') is not None and 'مسح الكل' in A.inner_text('[data-trall]'))
    ok('4 items in the trash', E(A, "trTotal()") == 4)
    A.click('[data-trall]'); A.wait_for_timeout(300)
    ok('asks first, with the count', '4' in A.inner_text('#v6dlg') and 'لا يمكن استرجاعها' in A.inner_text('#v6dlg'))
    A.click('#v6dlg [data-v6no]'); A.wait_for_timeout(300)
    ok('cancel: nothing deleted', E(A, "trTotal()") == 4)
    A.fill('[data-trq]', 'زبون'); A.wait_for_timeout(300)
    A.click('[data-trall]'); A.wait_for_timeout(300); A.click('#v6dlg [data-v6ok]'); A.wait_for_timeout(800)
    ok('confirm (even while searching): everything deleted', E(A, "trTotal()") == 0 and E(A, "trash.o.length+trash.c.length") == 0)
    ok('the page shows the empty trash, button gone', 'السلة فارغة' in A.inner_text('#trlist') and A.query_selector('[data-trall]') is None)
    ok('deleted from the database', wait(A, "true", 1500) and fs.j("select count(*) n from docs where path like 'orders/oTR%' or path='clients/cTR1'")[0][0]['n'] == 0, fs.j("select path from docs where path like 'orders/oTR%' or path='clients/cTR1'"))
    ok('no page errors', not A.errs, A.errs)
    b.close()
summary()
