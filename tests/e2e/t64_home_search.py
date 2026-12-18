from base import *
build(); srv = serve(); fs = FakeSupa()
MK = """(()=>{const it=newSalon();it.shape='L';it.wood=Object.assign(it.wood,{A:'400',B:'300'});ensure(it);const o={...blank(),client:{nick:'أبو منصور',name:'منصور',phone:'0522565633',emirate:'عجمان'},items:[it]};o.status='saved';persist(o,true);return o.id})()"""
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A); E(A, MK)
    E(A, "(()=>{view='home';render();return 1})()"); A.wait_for_timeout(200)
    ok('search bar hidden on the home page', A.query_selector('.hsearch') is not None and not A.is_visible('.hsearch'))
    ok('magnifier beside the bell, account on the other side', A.query_selector('.hside [data-hsopen]') is not None and A.query_selector('.hside .bell') is not None and A.query_selector('.hside.end [data-view=account]') is not None)
    h0 = A.eval_on_selector('.hero', 'e=>e.getBoundingClientRect().height')
    ok('lower green head', h0 < 90, h0)
    A.click('[data-hsopen]')
    ok('opens on tap, keyboard not forced', A.is_visible('.hsearch') and A.evaluate("document.activeElement&&document.activeElement.matches('[data-hsearch]')") is False)
    A.fill('[data-hsearch]', 'منصور'); A.wait_for_timeout(200)
    ok('search still works', 'أبو منصور' in A.inner_text('#hres') and not A.is_visible('#hmain'))
    A.click('[data-hsopen]'); A.wait_for_timeout(150)
    ok('closing hides the bar and clears the search', not A.is_visible('.hsearch') and A.is_visible('#hmain') and A.inner_text('#hres').strip() == '')
    ok('no page errors', not A.errs, A.errs[:2]); b.close()
summary()
