"""3D page (31/12): no front view, no «تعديل»; views on the right, choices on the left, «حفظ تشكيلة» always there"""
from base import *
build(); srv = serve(); fs = FakeSupa(); F = []; n = [0]
IT = '{"type":"salon","d3w":1,"color":"جوزي","wcol":{"n":"جوزي","h":"#6a4328"},"s3c":{"fr":0,"fk":1},"shape":"U","depth":"75","height":"27","front":"17","fgap":"3","wood":{"A":"660","B":"420","C":"420","D":""},"corners":[{"type":"cushion","a":"100","b":"100","over":"A"},{"type":"cushion","a":"100","b":"100","over":"A"}],"ends":{"Cs":"10","Be":"10"},"cush":{"B2":{"n":"1","sd":1,"sde":1,"at":112},"C":{"n":"3","sd":1,"at":304},"A1":{"n":"2","sd":1,"at":210},"A2":{"n":"2","sd":1,"at":210},"B1":{"n":"1","sd":1,"at":112}},"cdes":{"all":"m3","u":1},"cdreq":1,"note":"","uid":"intjywu6cyn","etype":{"Cs":"arm","Be":"arm"},"mids":{"A":[{"t":"col","pos":"","w":"40","out":"20","h":"45","style":"drawer"}],"B":[{"t":"dec","pos":"","w":"60","sd":"b","ar":"arm","style":"curve","aw":"10"}]},"back":{"t":"4","h":"78","sides":["A"]},"eshape":{"Cs":"curve","Be":"curve"}}'
def ok(l, c, x=''):
    n[0] += 1; print(('  ✓ ' if c else '  ✗ ') + l, '' if c else x); c or F.append(l)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    E(A, "(()=>{const it=" + IT + ";delete it.d3w;const o={...blank(),client:{nick:'أبو منصور',name:'منصور',phone:'0522565633',emirate:'دبي'},items:[it],status:'saved',stage:'new'};window.oo=o.id=o.id||'x1';persist(o,true);return 1})()"); A.wait_for_timeout(500)
    op = lambda: (E(A, "s3dOpen(window.oo,0)"), A.wait_for_timeout(5000))
    B = lambda s: A.evaluate("s=>[...document.querySelectorAll('#s3d '+s)].filter(b=>b.offsetParent).map(b=>b.dataset.pt||b.dataset.s3)", s)
    rec = lambda: E(A, "JSON.stringify(orders.find(o=>o.id===window.oo).items[0])")
    op(); ok('the right side, in order', B('.s3cams button') == ['cam:f', 'tour'], B('.s3cams button')); ok('the left side', B('.pcol button') == ['sec:fab', 'sec:wood', 'shot'], B('.pcol button'))
    x = lambda s: A.locator('#s3d ' + s).first.bounding_box()['x']; ok('right is right, left is left', x('.s3cams button') > 300 and x('.pcol button') < 40)
    ok('nothing changed: close, keep, more', B('.s3top button') == ['close', 'keep', 'more'], B('.s3top button')); r0 = rec()
    A.click('#s3d [data-pt=keep]'); A.wait_for_timeout(1500); ok('the first design is kept before any change', A.locator('#s3d .pvar .vx').count() == 1 and 'save' in B('.s3top button'))
    A.click('#s3d [data-pt=undo]'); A.wait_for_timeout(1500)
    if A.is_visible('#v6dlg'): A.click('#v6dlg [data-v6ok]'); A.wait_for_timeout(1200)
    ok('undo: nothing written', rec() == r0, B('.s3top button'))
    if not A.locator('#s3d').count(): op()
    A.click('#s3d [data-pt="sec:wood"]'); A.wait_for_timeout(500); A.locator('#s3d .pbot button').last.click(); A.wait_for_timeout(400); A.locator('#s3d .pbot [data-pt^="wd:"][aria-pressed=false], #s3d .pbot [data-pt^="wd:"]').nth(2).click(); A.wait_for_timeout(1200)
    ok('changed: undo and save', B('.s3top button') == ['undo', 'keep', 'more', 'save'], B('.s3top button')); A.click('#s3d [data-pt=save]'); A.wait_for_timeout(2500); ok('saved, calm again', rec() != r0 and B('.s3top button') == ['close', 'keep', 'more'], B('.s3top button'))
    A.click('#s3d [data-s3=full]'); A.wait_for_timeout(500); ok('full screen: the choices hide', B('.pcol button') == [] and B('.s3fsc button') == ['full']); A.click('#s3d [data-s3=full]'); A.wait_for_timeout(400); ok('and come back', len(B('.pcol button')) == 3); A.click('#s3d [data-s3="cam:f"]'); A.wait_for_timeout(200); ok('a press opens the three views', B('.s3vw button') == ['cam:f', 'cam:t', 'cam:s'], B('.s3vw button')); A.click('#s3d [data-s3="cam:s"]'); A.wait_for_timeout(300); ok('a choice closes them', B('.s3vw button') == ['cam:s'], B('.s3vw button')); A.click('#s3d [data-pt=more]'); A.wait_for_timeout(300); ok('a list hides the full screen', B('.s3fsc button') == []); A.click('#s3d [data-pt=more]'); A.wait_for_timeout(300); ok('and it is back', B('.s3fsc button') == ['full'])
    A.click('#s3d [data-s3=close]'); A.wait_for_timeout(700); ok('closed', A.locator('#s3d').count() == 0); ok('no errors', not A.errs, A.errs)
    b.close()
print(n[0] - len(F), 'passed,', len(F), 'failed', F); srv.shutdown() if hasattr(srv, 'shutdown') else None
