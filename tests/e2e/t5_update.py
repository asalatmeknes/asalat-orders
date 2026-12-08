from base import *
import json as J2
build(); srv = serve(); fs = FakeSupa()
with sync_playwright() as p:
    b = launch(p)
    ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); ok('in', home(A))
    A.wait_for_timeout(5000)
    ok('no notice when up to date', A.evaluate("!document.getElementById('updbar')"))
    open(OUT + '/version.json', 'w').write(J2.dumps({'build': '99999999999999'}))
    A.wait_for_timeout(16000)
    A.evaluate("Object.defineProperty(document,'hidden',{value:false,configurable:true});document.dispatchEvent(new Event('visibilitychange'))")
    ok('notice appears when a new version is published', wait(A, "!!document.getElementById('updbar')", 8000))
    A.screenshot(path='/tmp/upd.png')
    A.click('[data-upd]'); A.wait_for_timeout(2500)
    ok('after reload still signed in', home(A))
    b.close()
summary()
