# 27/12: the Android back button goes back inside the app; on the home page it leaves it; the iPhone has nothing of this
from base import *
build(); srv = serve(); fs = FakeSupa()
MK = """(()=>{const it=newSalon();it.shape='L';it.wood=Object.assign(it.wood,{A:'400',B:'300'});ensure(it);const o={...blank(),client:{nick:'أبو منصور',name:'منصور علي',phone:'0522565633',emirate:'دبي'},items:[it]};o.status='saved';o.stage='new';persist(o,true);return o.id})()"""
UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36'
with sync_playwright() as p:
    b = launch(p)
    def dev(ua, reg):
        ca, A = device(b, fs)
        if ua: A.add_init_script("Object.defineProperty(navigator,'userAgent',{get:()=>%r})" % ua); A.reload()
        (register if reg else login)(A, *(['المدير'] if reg else []), '0501111111', 'secret1'); home(A); return A
    A = dev(UA, True); V = lambda: E(A, 'view'); S = lambda: E(A, 'JSON.stringify(ASL_BACK())'); BK = lambda: (A.evaluate('history.back()'), A.wait_for_timeout(500))
    oid = E(A, MK); wait(A, "window.__ev('!Object.keys(dirty).length')", 10000); A.click('#tabbar [data-view=home]'); A.wait_for_timeout(300)
    n0 = A.evaluate('history.length'); ok('home: nothing added', E(A, 'ASL_BACK().n') == 0, S())
    A.click('#tabbar [data-view=more]'); A.wait_for_timeout(250); A.click('.mtile[data-view=settings]'); A.wait_for_timeout(250); ok('two pages in: two steps', V() == 'settings' and E(A, 'ASL_BACK().n') == 2, S())
    BK(); ok('back: «المزيد»', V() == 'more', S()); BK(); ok('back: home, nothing left over', V() == 'home' and E(A, 'ASL_BACK().n') == 0, S())
    A.click('[data-open]'); A.wait_for_timeout(400); ok('an order', V() == 'order'); A.click('[data-dtmenu]'); A.wait_for_timeout(200); A.click('[data-dtdel]'); A.wait_for_timeout(400); had = A.locator('#v6dlg').is_visible(); ok('a question is open', had, S())
    BK(); ok('back closes the question only', V() == 'order' and A.locator('#v6dlg').is_hidden() and E(A, "orders.some(o=>o.id===%r&&!o.deleted)" % oid), S()); BK(); ok('then the order', V() == 'home', S())
    A.click('#tabbar [data-view=clients]'); A.wait_for_timeout(250); A.click('#tabbar [data-view=more]'); A.wait_for_timeout(250); A.click('#tabbar [data-view=home]'); A.wait_for_timeout(500); ok('home by the tab: the steps are removed', E(A, 'ASL_BACK().n') == 0, S())
    A.click('#tabbar [data-view=clients]'); A.wait_for_timeout(250); BK(); ok('from a tab: home', V() == 'home', S())
    E(A, "(view='settings',SET_SEC='company',render(),1)"); A.click('body'); A.wait_for_timeout(250); BK(); ok('a settings page: back to the settings', V() == 'settings' and not E(A, 'SET_SEC'), S())
    B = dev(None, False); B.click('#tabbar [data-view=more]'); B.wait_for_timeout(250); ok('not Android: nothing is added', E(B, 'ASL_BACK().n') == 0)
    ok('no page errors', not A.errs and not B.errs, A.errs + B.errs)
    b.close()
summary()
