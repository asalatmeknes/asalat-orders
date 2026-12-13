from base import *
build(); srv = serve(); fs = FakeSupa()
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    E(A, "(async()=>{await ntOn();await ntDevice();return 1})()"); A.wait_for_timeout(800)
    n = lambda: fs.j("select count(*) n from push_subs")[0][0]['n']
    ok('manager device registered', n() == 1 and E(A, "NT.dev") == 'on')
    fs.sql("delete from push_subs")
    ok('server dropped it (device still thinks «on»)', n() == 0 and E(A, "NT.dev") == 'on')
    E(A, "(async()=>{await ntCheckMgr();return 1})()"); A.wait_for_timeout(800)
    ok('the manager app registers it again by itself', n() == 1)
    E(A, "(async()=>{await ntCheckMgr();return 1})()"); A.wait_for_timeout(500)
    ok('no duplicate when it is already there', n() == 1)
    ok('no notifications screen for the manager', A.query_selector('.ntgate') is None)
    ok('no page errors', not A.errs, A.errs[:3]); b.close()
summary()
