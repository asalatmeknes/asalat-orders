"""27/12: a worker's «الحساب» stays at the top of his account page, golden while open; a second tap leaves it"""
from base import *
build(); srv = serve(); fs = FakeSupa()
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    E(A, "(async()=>{staff={depts:[{id:'d1',name:'النجارة'}],workers:[{id:'w1',name:'عمر',dept:'d1'}]};saveStaff();await AUTH.createWorker({name:'عمر',phone:'0502222222',pw:'temp123'});return 1})()"); fs.sql("update profiles set worker_id='w1' where name='عمر'")
    cw, W = device(b, fs); login(W, '0502222222', 'temp123'); home(W); W.wait_for_timeout(500)
    x0 = W.locator('.hero [aria-label="الحساب"]').bounding_box(); W.click('.hero [aria-label="الحساب"]'); W.wait_for_timeout(400); x1 = W.locator('.hero [aria-label="الحساب"]').bounding_box()
    ok('open: the button is still there, in the same place, golden', E(W, 'view') == 'account' and abs(x0['x'] - x1['x']) < 2 and abs(x0['y'] - x1['y']) < 2 and W.evaluate("getComputedStyle(document.querySelector('.hero [aria-label=الحساب]')).backgroundColor") == 'rgb(209, 175, 130)', (x0, x1))
    if os.environ.get('SHOTS'): W.screenshot(path=os.environ['SHOTS'] + '/ac.png')
    W.click('.hero [aria-label="الحساب"]'); W.wait_for_timeout(300); ok('a second tap leaves', E(W, 'view') == 'home')
    E(A, "(()=>{view='account';render();return 1})()"); A.wait_for_timeout(200); ok('the manager: as before', A.locator('.hero [aria-label="الحساب"]').count() == 0)
    ok('no page errors', not A.errs and not W.errs, (A.errs[:2], W.errs[:2])); b.close()
summary()
