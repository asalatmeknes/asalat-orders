from base import *
build(); srv = serve(); fs = FakeSupa()
with sync_playwright() as p:
    b = launch(p)
    def dev(name, **kw):
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, **kw)
        block_cdn(ctx)
        from fakesupa import SUPA_JS
        ctx.expose_binding('__sb', lambda s, r: fs.handle(s, r))
        ctx.add_init_script(SUPA_JS)
        pg = ctx.new_page(); pg.errs = []
        pg.on('pageerror', lambda e: pg.errs.append(str(e)))
        pg.goto(URL); pg.wait_for_timeout(1500); return ctx, pg
    print('A: first start')
    ca, A = dev('A')
    ok('login screen shown', wait(A, "!!document.querySelector('[data-aclogin]')"), A.errs)
    A.click('[data-acreg]'); A.fill('#rn', 'المدير'); A.fill('#rp', '0501111111'); A.fill('#rw', 'secret1'); A.click('[data-acregok]')
    ok('manager registered → home', wait(A, "!document.body.classList.contains('gate')&&!!document.querySelector('#tabbar')"), A.errs)
    ok('profile manager active', J(A, "AUTH.profile.role==='manager'&&AUTH.profile.status==='active'"))
    ok('db connected', wait(A, "window.__ev('!!DB&&dbReady')"))
    ok('users doc written', len(fs.j("select path from docs where col='users'")[0]) == 1)
    print('errors A:', A.errs[:5])
    b.close()
summary()
