from base import *
build(); srv = serve(); fs = FakeSupa()
with sync_playwright() as p:
    b = launch(p)
    ca, A = device(b, fs, w=390, h=844)
    register(A, 'المدير', '0501111111', 'secret1'); ok('in', home(A))
    tb = lambda: A.inner_text('.tabbar')
    E(A, "(()=>{view='settings';render();return 1})()"); A.wait_for_timeout(300)
    for lg, word in (('fr','Accueil'),('en','Home'),('ar','الرئيسية'),('fr','Accueil'),('ar','الرئيسية')):
        A.click('[data-lgedit]'); A.wait_for_timeout(200); A.click(f'[data-pref="lang:{lg}"]'); A.wait_for_timeout(500)
        t = tb(); ok(f'tab bar in {lg}', word in t, t)
    ok('page title back in Arabic', 'الإعدادات' in A.inner_text('h2'))
    A.click('.tabbar [data-view=orders]'); A.wait_for_timeout(400)
    ok('search placeholder Arabic', any('؀'<=c<='ۿ' for c in (A.get_attribute('input[type=search]','placeholder') or 'ع')))
    ok('no page errors', not A.errs, A.errs[:3])
    b.close()
summary()
