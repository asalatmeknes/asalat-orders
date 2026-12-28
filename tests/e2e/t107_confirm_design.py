"""26/12: an order recorded from «حفظ الصالون», hidden from the workers until it is confirmed (his button or the first payment); the client agrees to the
design or asks for a change; an order in the bin leaves the client's page; attachments with ready titles; the real database rules"""
from base import *
build(); srv = serve(); fs = FakeSupa(confirm=True)
MK = open(os.path.dirname(os.path.abspath(__file__)) + '/t69_salon3d.py', encoding='utf-8').read().split('MK = """')[1].split('"""')[0]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    E(A, "(()=>{staff={depts:[{id:'d1',name:'النجارة'}],workers:[{id:'w1',name:'عمر',dept:'d1'}]};saveStaff();return 1})()"); E(A, "(async()=>{await AUTH.createWorker({name:'عمر',phone:'0502222222',pw:'temp123'});return 1})()"); fs.sql("update profiles set worker_id='w1' where name='عمر'")
    synced = lambda: wait(A, "window.__ev('!Object.keys(dirty).length')", 15000); yes = lambda P=A: P.locator('#v6dlg [data-v6ok]').click()
    cw, W = device(b, fs); login(W, '0502222222', 'temp123'); home(W)
    print('— recorded from the last button of the salon')
    E(A, "(()=>{order=blank();order.client={nick:'بو سعيد',name:'سعيد علي',phone:'0522565633',emirate:''};const it=newSalon();it.shape='L';it.wood=Object.assign(it.wood,{A:'400',B:'300'});ensure(it);order.items=[it];view='new';step=1;edit=0;sstep=SLAST;render();return 1})()"); A.wait_for_timeout(300)
    for i in range(6):
        if E(A, 'view') == 'home': break
        if A.is_visible('#v6dlg'): A.click('#v6dlg button:not([data-v6ok])')
        else: A.click('[data-next]')
        A.wait_for_timeout(500)
    O = E(A, "(orders.find(o=>o.client.nick==='بو سعيد')||{}).id"); ok('recorded, back on the home page', E(A, 'view') == 'home' and bool(O) and E(A, "orders.find(o=>o.id==='%s').status" % O) == 'saved'); synced(); W.wait_for_timeout(2500)
    ok('27/12: no link before the choice in 3D', fs.j('select 1 from client_links')[0] == []); E(A, "(()=>{const o=orders.find(x=>x.id==='%s');delete o.items[0].d3w;o.ts=Date.now();saveOrderObj(o);return 1})()" % O); synced()
    seen = "window.__ev('orders.some(o=>o.id===\"%s\")')" % O; nots = lambda: fs.j("select data->>'k' k from docs where col='fnotes' and data->>'to' <> 'mgr'")[0]
    ok('the worker has neither the order nor a notice', not W.evaluate(seen) and nots() == [])
    E(A, "(()=>{goOrder('%s');return 1})()" % O); A.wait_for_timeout(400); ok('26/12 (his model): offer · questions · confirm in one line, the link card open under it', [x.strip() for x in A.locator('.dtbar2 .btn').all_inner_texts()] == ['عرض السعر', 'الاستفسارات'] and A.locator('.clk .cltile').count() == 4 and A.locator('.osg .osgo,.osg [data-cfok],[data-dtcl]').count() == 0, A.inner_text('.dtbar2'))
    wait(A, "!!document.querySelector('[data-clstop]')", 15000); A.click('[data-clstop]'); yes(); A.wait_for_timeout(900); synced(); E(A, "(()=>{view='home';render();delete CL['%s'];goOrder('%s');return 1})()" % (O, O)); A.wait_for_timeout(2500); ok('stopped by him: not made again by itself', fs.j('select 1 from client_links')[0] == [] and A.locator('.clk [data-clmake]').count() == 1)
    A.click('.clk [data-clmake]'); ok('…only when he asks', wait(A, "!!document.querySelector('.clk a.wa')", 9000)); synced(); E(A, "(()=>{view='home';render();return 1})()")
    print('— the client'); tok = E(A, "(async()=>(await AUTH.sb.rpc('admin_client_link',{p_order:'%s'})).data.token)()" % O)
    def client():
        cc = b.new_context(viewport={'width': 390, 'height': 844}); block_cdn(cc); cc.expose_binding('__sb', lambda s, r: fs.handle(s, r)); cc.add_init_script(SUPA_JS); C = cc.new_page(); C.errs = []; C.on('pageerror', lambda e: C.errs.append(str(e))); C.on('dialog', lambda d: d.accept()); C.goto(f'http://127.0.0.1:{PORT}/t/#{tok}'); return C
    C = client(); ok('he is asked under the 3D', wait(C, "!!document.querySelector('[data-dz=ok]')", 40000)); C.click('[data-dz=ask]'); C.fill('#dzt', 'لون أفتح'); C.click('[data-dz=send]'); ok('his change is sent', wait(C, "document.body.innerText.includes('وصلتنا رسالتك')", 10000))
    push = lambda: fs.note('orders/' + O)   # what the live server tells the phones after a change made by a function
    push(); ok('the manager reads it on the order', wait(A, "window.__ev('(orders.find(o=>o.id===\"%s\").dz||{}).st')" % O, 12000)); E(A, "(()=>{goOrder('%s');return 1})()" % O); A.wait_for_timeout(500); ok('…with the message', 'لون أفتح' in A.inner_text('#app') and E(A, "dzSame(orders.find(o=>o.id==='%s'))" % O))
    ok('…and a notice', fs.j("select 1 from docs where col='fnotes' and data->>'k'='dzno' and data->>'to'='mgr'")[0] != [])
    E(A, "(()=>{const o=orders.find(o=>o.id==='%s');o.items[0].color='بلوطي';saveOrderObj(o);render(true);return 1})()" % O); synced(); C.reload(); ok('changed: asked again', wait(C, "!!document.querySelector('[data-dz=ok]')&&document.body.innerText.includes('عدّلنا التصميم')", 40000)); C.click('[data-dz=ok]'); ok('he agrees', wait(C, "document.body.innerText.includes('وافقتَ على التصميم')", 10000))
    push(); ok('the app agrees that it is the same design', wait(A, "window.__ev('dzOK(orders.find(o=>o.id===\"%s\"))')" % O, 12000)); A.wait_for_timeout(300); ok('…said on the order', 'وافق الزبون على التصميم' in A.inner_text('#app'))
    bar = lambda: A.inner_text('.dtbar2'); E(A, "(()=>{DT.tab='items';render(true);return 1})()"); t = A.inner_text('#app'); ok('26/12: before: his link and the questions; no chat, status, steps or follow-ups', A.locator('.clk').count() == 1 and 'الاستفسارات' in bar() and 'محادثة' not in bar() and A.locator('[data-istset],[data-dttab=miss],[data-fadd],.dtprog,[data-dtpz],[data-dttab=sheets],[data-sheet]').count() == 0 and 'انتظار' not in t, t[:400])
    print('— 27/12: the price, the contract, then he confirms'); ok('no confirmation yet; the offer is green', A.locator('[data-cfok]').count() == 0 and 'main' in (A.get_attribute('.dtbar2 .osgo', 'class') or ''))
    sq = lambda t: fs.sql(t); now = lambda: fs.j("select public.fnow() n")[0][0]['n']
    dl = lambda c: (sq("reset role; insert into docs(path,data) values('deals/%s', '%s'::jsonb) on conflict (path) do update set data=excluded.data" % (O, json.dumps(c, ensure_ascii=False))), fs.note('deals/' + O), A.wait_for_timeout(2500))
    os.environ.get('SHOTS') and A.screenshot(path=os.environ['SHOTS'] + '/g1.png'); A.click('.dtbar2 .osgo'); A.wait_for_timeout(500); ok('the offer opens at once', E(A, "view==='deal'&&!!DLV.f&&DLV.f.k==='q'")); E(A, "(()=>{dlDrop();goOrder('%s');return 1})()" % O)
    q = {'v': 1, 'st': 'sent', 'lines': [{'d': 'صالون', 'q': 1, 'p': 1000}], 'sub': 1000, 'tax': 0, 'total': 1000, 'until': '2030-01-01', 'at': now()}; pays = [{'a': 1000, 'd': '2030-01-01'}]
    dl({'id': O, 'q': q}); ok('sent: no button but the questions', [x.strip() for x in A.locator('.dtbar2 .btn').all_inner_texts()] == ['الاستفسارات'], bar())
    dl({'id': O, 'q': {**q, 'st': 'ok'}, 'inf': {'st': 'ok', 'at': 1, 'name': 'س'}}); ok('he agreed: «العقد» is green', 'العقد' in bar() and A.locator('.dtbar2 .btn.main').count() == 1 and A.locator('[data-cfok]').count() == 0)
    SG = {'id': O, 'q': {**q, 'st': 'ok'}, 'c': {'no': '1', 'st': 'signed', 'at': 5, 'pays': pays, 'sig': {'n': 'سعيد', 'at': 6, 'p': ['1,1 2,2']}}}; dl(SG); A.wait_for_timeout(1500); ok('28/12: signed: not asked, the first payment is what comes next', not A.is_visible('#v6dlg') and A.locator('[data-cfok]').count() == 0 and 'تسجيل الدفعة الأولى' in A.inner_text('#app'))
    dl({**SG, 'force': True}); ok('…his page opened by hand is not a payment', A.locator('[data-cfok]').count() == 0 and not A.is_visible('#v6dlg')); dl({**SG, 'rc': [{'id': 'r0', 'a': 400, 'd': '2026-12-28', 'how': 'cash'}]}); ok('…nor a part of it', A.locator('[data-cfok]').count() == 0)
    dl({**SG, 'rc': [{'id': 'r1', 'a': 1000, 'd': '2026-12-28', 'how': 'cash'}]}); ok('paid: he is asked', wait(A, "!document.getElementById('v6dlg').hidden", 5000) and (os.environ.get('SHOTS') is None or A.screenshot(path=os.environ['SHOTS'] + '/g3.png') is not None) and 'سُجّلت الدفعة الأولى' in A.inner_text('#v6dlg')); A.click('[data-v6no]'); A.wait_for_timeout(1200); ok('«لاحقاً»: the green button stays, not asked again', not A.is_visible('#v6dlg') and A.locator('.dtbar2 [data-cfok]').count() == 1)
    SH = os.environ.get('SHOTS'); SH and A.screenshot(path=SH + '/g2.png')
    E(A, "(()=>{const o=orders.find(o=>o.id==='%s');o.items[0].color='أبيض';saveOrderObj(o);render(true);return 1})()" % O); A.wait_for_timeout(300); ok('the design changed: the button goes', A.locator('[data-cfok]').count() == 0 and 'التصميم' in A.inner_text('#app'))
    E(A, "(()=>{const o=orders.find(o=>o.id==='%s');o.items[0].color='بلوطي';saveOrderObj(o);render(true);return 1})()" % O); A.wait_for_timeout(300); synced()
    A.click('[data-cfok]'); A.wait_for_timeout(300); yes(); ok('it reaches the worker', wait(W, seen, 15000)); synced(); ok('…and all the buttons come back', 'محادثة العمال' in bar() and A.locator('[data-istset]').count() >= 3 and A.locator('[data-dttab=miss],[data-dttab=sheets]').count() == 2 and A.locator('[data-fadd]').count() == 1); ok('…with one notice', [x['k'] for x in nots()] == ['oassign'], nots())
    A.click('[data-cfun]'); A.wait_for_timeout(300); yes(); synced(); W.reload(); home(W); W.wait_for_timeout(2500); ok('taken back: gone from the worker, the notice too', not W.evaluate(seen) and nots() == [])
    A.click('[data-cfok]'); A.wait_for_timeout(300); yes(); ok('confirmed again', wait(W, seen, 15000))
    print('— attachments'); E(A, "(()=>{goOrder('%s');DT.tab='media';render();return 1})()" % O); A.wait_for_timeout(300); ok('six titles for a salon and «إضافة أخرى»', A.locator('.mslot').count() == 6 and A.locator('[data-msxo]').count() == 1)
    A.click('[data-mshx=floor]'); A.wait_for_timeout(300); ok('× takes one off', A.locator('.mslot').count() == 5)
    with A.expect_file_chooser() as fc: A.click('[data-rec=attach][data-slot=door]')
    fc.value.set_files({'name': 'd.png', 'mimeType': 'image/png', 'buffer': __import__('base64').b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==')}); A.wait_for_timeout(1500); synced()
    ok('the title goes with the picture', E(A, "orders.find(o=>o.id==='%s').items[0].media[0].title" % O) == 'صورة الباب والمدخل'); wait(W, "window.__ev('allMedia(orders.find(o=>o.id===\"%s\")).length')" % O, 12000); E(W, "(()=>{goOrder('%s');DT.tab='media';render();return 1})()" % O); W.wait_for_timeout(500); t = W.inner_text('#app')
    ok('the worker sees it, no empty title, nothing to add, no «لمن»', 'صورة الباب والمدخل' in t and 'مشاكل الجدار' not in t and 'إضافة وسائط' not in t and 'لمن:' not in t)
    print('— deleted'); E(A, "(()=>{const o=orders.find(o=>o.id==='%s');o.deleted=Date.now();saveOrderObj(o);return 1})()" % O); synced(); C.reload(); ok('the client: no longer available', wait(C, "document.body.innerText.includes('لم تعد متاحة')", 12000))
    ok('no page errors', not A.errs and not W.errs and not C.errs, (A.errs[:2], W.errs[:2], C.errs[:2])); b.close()
summary()
