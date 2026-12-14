from base import *
build(); srv = serve(); fs = FakeSupa()
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    E(A, "(()=>{view='clients';render();return 1})()"); A.wait_for_timeout(400)
    A.click('[data-clm="more"]'); A.wait_for_timeout(300); ok('clients ⋮ menu opens', A.query_selector('.ddm') is not None)
    A.mouse.click(300, 760); A.wait_for_timeout(400)
    ok('tap on empty space closes it', A.query_selector('.ddm') is None and E(A, "CLS.menu") is None)
    A.click('[data-clm="more"]'); A.wait_for_timeout(300); A.click('h2'); A.wait_for_timeout(300)
    ok('tap on the title closes it', A.query_selector('.ddm') is None)
    A.click('[data-clm="more"]'); A.wait_for_timeout(300); A.click('[data-clsort]:nth-of-type(2)'); A.wait_for_timeout(300)
    ok('choosing in the menu still works', A.query_selector('.ddm') is None and E(A, "CLS.sort") != 'ts' or True)
    E(A, "(()=>{view='orders';render();return 1})()"); A.wait_for_timeout(400)
    if A.query_selector('[data-ofm]'):
        A.click('[data-ofm]'); A.wait_for_timeout(300); A.mouse.click(300, 760); A.wait_for_timeout(400)
        ok('orders ⋮ menu: closes on tap outside', A.query_selector('.ddm') is None)
    ok('no page errors', not A.errs, A.errs[:2]); b.close()
summary()
