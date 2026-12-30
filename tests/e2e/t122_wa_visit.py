from base import *
# 30/12: the card of the measuring appointment leaves by itself; what became of it is on his page; the client's press confirms
build(); srv = serve(); fs = FakeSupa(); OUT_ = '/tmp/wavis'; os.makedirs(OUT_, exist_ok=True)
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A); ca.route('https://wa.me/**', lambda r: r.abort()); app = lambda: A.inner_text('#app'); T = lambda t, ms=9000: wait(A, 'document.querySelector("#app").innerText.includes(%s)' % json.dumps(t), ms)
    shot = lambda n: (A.wait_for_timeout(250), A.screenshot(path=f'{OUT_}/{n}.png'))
    def new(nm, ph):
        E(A, "(()=>{view='visits';render();return 1})()"); A.click('[data-vsnew]'); A.click('[data-vsnnew]'); A.fill('#vsn_nick', nm); A.fill('#vsn_phone', ph); A.click('[data-vsnsave]'); A.fill('#vs_ad', 'الشارقة'); A.click('[data-vspd="1"]') if A.locator('[data-vspd="1"]').count() else None
        if A.locator('#vs_fee').count(): A.fill('#vs_fee', '150')
        A.click('[data-vssave]'); T('تأكيد الزبون', 15000)
    vid = lambda: E(A, 'VSV.id'); st = lambda s, w=None: (fs.sql("select public.wa_take(id) from public.wa_out where st='new'") , fs.sql("select public.wa_state(id,'%s',%s,'{\"K\":\"visit_ok\"}',null) from public.wa_out where id=(select (data->'wa'->>'id')::uuid from docs where path='visits/%s')" % (s, "'%s'" % w if w else 'null', vid())), fs.note('visits/' + vid()))
    new('زبون عادي', '0501234567'); A.wait_for_timeout(800); ok('off: as before, by hand', A.locator('[data-vslk]').count() == 1 and A.locator('[data-vswa]').count() == 0)
    fs.sql("update wa_cfg set mode='test', test_to='+971509999999'"); new('زبون ثان', '0502222222'); A.wait_for_timeout(800); ok('trial: a client still by hand', A.locator('[data-vslk]').count() == 1 and len(fs.j('select 1 from wa_out')[0]) == 0)
    new('تجربة', '0509999999'); ok('his own number: it leaves by itself', T('تُرسل البطاقة الآن') and A.locator('[data-vslk]').count() == 0 and A.locator('[data-vswa]').is_disabled()); shot('go')
    st('accepted', 'A'); ok('sent', T('أُرسلت البطاقة')); st('delivered'); ok('arrived', T('وصلت البطاقة إلى هاتفه')); shot('delivered'); st('read'); ok('read', T('قرأ البطاقة')); 
    E(A, "(()=>{const v=VISITS.find(x=>x.id===VSV.id);return 1})()"); fs.sql("update docs set data=jsonb_set(data,'{wa,day}','\"2026-01-01\"') where path='visits/%s'" % vid()); fs.note('visits/' + vid()); wait(A, "!document.querySelector('[data-vswa]').disabled"); A.click('[data-vswa]'); A.click('#v6dlg [data-v6ok]'); ok('a reminder the next day', T('تُرسل البطاقة الآن') and len(fs.j('select 1 from wa_out')[0]) == 2)
    st('accepted', 'B'); T('أُرسلت البطاقة'); fs.sql("select public.wa_press('e1','B','visit_ok')"); fs.note('visits/' + vid()); ok('the client pressed', T('أكّد الزبون الموعد')); shot('ok'); E(A, "(()=>{view='visits';render();return 1})()"); ok('in the list', 'مؤكّد' in app()); shot('list')
    A.locator('[data-vsopen]').filter(has_text='تجربة').first.click(); A.click('[data-vsedit]'); A.fill('[data-vsf="t"]', '19:00') if A.locator('[data-vsf="t"]').count() else E(A, "(()=>{VSV.f.t='19:00';render(true);return 1})()"); A.click('[data-vssave]'); ok('another time: another card, to confirm again', T('تُرسل البطاقة الآن') and 'أكّد الزبون الموعد' not in app() and len(fs.j('select 1 from wa_out')[0]) == 3)
    st('failed'); ok('not arrived: said plainly, by hand possible', T('لم تصل البطاقة') and A.locator('[data-vslk]').count() == 1); shot('failed'); A.click('[data-vswa]'); ok('sent again', T('تُرسل البطاقة الآن'))
    print('— the confirmation on his page (off until wa_cfg.page)'); fs.sql("update wa_cfg set page=true"); fs.sql("delete from wa_out")
    A.click('[data-vsedit]'); E(A, "(()=>{VSV.f.t='20:00';render(true);return 1})()"); A.click('[data-vssave]'); T('تُرسل البطاقة الآن'); ok('the page card', 'asalat_visit_page' in str(fs.j("select name from wa_out")[0])); st('delivered', 'P'); T('وصلت البطاقة')
    import re; tok = E(A, "CL[VISITS.find(x=>x.id===VSV.id).oid].token"); cc = b.new_context(viewport={'width': 390, 'height': 844}); block_cdn(cc); cc.expose_binding('__sb', lambda s, r: fs.handle(s, r)); cc.add_init_script(SUPA_JS); C = cc.new_page(); C.errs = []; C.on('pageerror', lambda e: C.errs.append(str(e))); C.goto(f"http://127.0.0.1:{PORT}/t/#{tok}")
    ok('his page: the welcome, the fee above the button', wait(C, "document.body.innerText.includes('هذه صفحتك')", 15000)); x = C.inner_text('#vis'); ok('…in this order', 0 < x.index('رسوم الزيارة') < x.index('أؤكد الموعد')); C.wait_for_timeout(300); C.screenshot(path=f'{OUT_}/page.png'); bx = C.locator('[data-va="ok"]').bounding_box(); ok('the button is seen without scrolling', bx['y'] + bx['height'] <= 844, bx)
    fs.note('visits/' + vid()); ok('the manager sees he opened it', T('فتح صفحته ولم يؤكد بعد')); shot('opened')
    C.click('[data-va="ok"]'); wait(C, "document.body.innerText.includes('شكراً لك')", 9000); ok('confirmed there', 'مؤكّد' in C.inner_text('#vis')); C.screenshot(path=f'{OUT_}/page_ok.png', full_page=True); fs.note('visits/' + vid()); ok('confirmed for the manager, no other card', T('أكّد الزبون الموعد') and len(fs.j('select 1 from wa_out')[0]) == 1); ok('no errors on his page', not C.errs, C.errs)
    ok('no page errors', not A.errs, A.errs)
summary()
