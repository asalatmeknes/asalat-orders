from base import *
build(); srv = serve(); fs = FakeSupa()
MK = """(()=>{const it=newSalon();it.shape='L';it.wood=Object.assign(it.wood,{A:'400',B:'300'});ensure(it);const o={...blank(),client:{nick:'أبو منصور',name:'منصور',phone:'0522565633',emirate:'عجمان'},items:[it]};o.status='saved';persist(o,true);return o.id})()"""
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A); E(A, MK)
    E(A, "(()=>{view='home';render();return 1})()"); A.wait_for_timeout(200)
    ok('31/12: the bell on one side, the account on the other', A.query_selector('.hside.end [data-view=account]') is not None and A.query_selector('.hside .bell') is not None and A.query_selector('.hero [data-hsopen]') is None)
    h0 = A.eval_on_selector('.hero', 'e=>e.getBoundingClientRect().height'); ok('lower green head', h0 < 90, h0)
    A.click('.hero [data-view=account]'); A.wait_for_timeout(200); ok('the account opens, back to the home page', 'الرئيسية' in A.inner_text('#app .nav.prev')); A.click('#app .nav.prev'); A.wait_for_timeout(200)
    bar = [x.strip() for x in A.locator('#tabbar button').all_inner_texts()]; ok('the bar', bar == ['الرئيسية', 'بحث', 'طلبية جديدة', 'الزبائن', 'المزيد'], bar)
    A.click('#tabbar [data-view=find]'); ok('ready to write at once', A.evaluate("document.activeElement&&document.activeElement.matches('[data-hsearch]')") and A.get_attribute('#tabbar [data-view=find]', 'aria-current') == 'page')
    A.keyboard.type('منصور'); A.wait_for_timeout(200); ok('it finds the order', 'أبو منصور' in A.inner_text('#hres')); A.screenshot(path='/tmp/w/find.png'); A.locator('#hres .ocard').first.click(); A.wait_for_timeout(300); ok('the way back is named', 'البحث' in A.inner_text('[data-oback]')); A.click('[data-oback]'); A.wait_for_timeout(200)
    ok('what was written is still there', A.input_value('[data-hsearch]') == 'منصور' and 'أبو منصور' in A.inner_text('#hres')); A.click('[data-hclear]'); ok('cleared', A.inner_text('#hres').strip() == '')
    A.click('#tabbar [data-view=clients]'); ok('the clients', E(A, 'view') == 'clients'); A.click('#tabbar [data-view=more]'); A.wait_for_timeout(150); A.screenshot(path='/tmp/w/more.png'); A.click('.mtile[data-view=stats]'); A.wait_for_timeout(300); ok('the statistics in «المزيد»', A.get_attribute('#tabbar [data-view=more]', 'aria-current') == 'page' and 'المزيد' in A.inner_text('#app .nav.prev')); E(A, "(()=>{view='home';render();return 1})()"); A.wait_for_timeout(200); A.screenshot(path='/tmp/w/home.png')
    ok('no page errors', not A.errs, A.errs[:2]); b.close()
summary()
