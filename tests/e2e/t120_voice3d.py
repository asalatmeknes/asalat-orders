# recording an order by voice, then its 3D page question by question (26c-voice3d.js); other names for the same thing (24e3-words.js)
src = open(__import__('os').path.dirname(__import__('os').path.abspath(__file__)) + '/t93_vorder.py', encoding='utf-8').read(); i = src.index("    E(A, '(VPO.page=0,1)')\n    N = "); src = src[:i].replace("'--no-sandbox',", "'--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader',")
src += r"""
    A.set_viewport_size({'width': 390, 'height': 760}); A.on('pageerror', lambda e: PE.append(str(e)[:200])); PE = []
    def T_(n, a):
        E(A, "(VD&&(VD.qt=0),V3&&(V3.qt=0),1)"); A.evaluate("([n,a])=>{window.__n=G.n;G.tool(n,a)}", [n, a])
        for _ in range(160):
            r = A.evaluate("(()=>{const m=G.out.filter(x=>x.toolResponse).map(x=>x.toolResponse.functionResponses[0]).find(x=>x.id==='c'+(window.__n+1));return m?m.response:null})()")
            if r is not None: return {'ask': '', **r}
            A.wait_for_timeout(100)
        return {'ask': 'NO ANSWER'}
    s = lambda v: T_('draft_answer', {'value': v}); st = lambda x: E(A, x)
    r = T_('new_order', {'client': 'احمد'}); r = s('سداري'); ok('another name: سداري', 'شكل' in r['ask'], r); r = s('يو'); r = s('الحيط A'); r = s('واخا نخليهم'); r = s('بوكس'); ok('بوكس = مربعة خشبية', st("order.items[0].corners[0].type") == 'table', st("JSON.stringify(order.items[0].corners)")); r = s('زاوية مثلثة'); ok('زاوية مثلثة', st("order.items[0].corners[1].type") == 'tri', st("JSON.stringify(order.items[0].corners)"))
    r = s('سجلها'); ok('«سجلها» early: what is missing, then the question', 'ناقص' in r['ask'] and 'نسجلها' in r['ask'], r); r = T_('draft_back', {}); r = s('لا'); oid = st('order.id'); ok('no: it stays a draft', st('order.status') == 'draft', r)
    r = T_('new_order', {'client': 'احمد'}); r = s('صالون'); r = s('U'); r = s('بدون ظهر'); n = 0
    while n < 40 and 'نسجلها' not in r['ask']:
        c = r.get('choices', []); r = s('400' if 'شحال الجدار' in r['ask'] else 'لا' if 'منتج آخر' in r['ask'] or 'ملاحظة' in r['ask'] or 'وسط' in r['ask'] else 'نعم' if 'نعم' in c else next((x for x in c if '+ 28' in x), c[0] if c else '3')); n += 1
    oid = st('order.id'); N0 = st("orders.filter(o=>o.status==='saved').length"); r = s('إيه سجلها'); ok('recorded with one yes', st(f"(orders.find(o=>o.id==='{oid}')||{{}}).status") == 'saved' and 'ندخلو' in r['ask'], r); ok('no window asked again', not A.is_visible('#v6dlg')); ok('the workers do not see it yet', st(f"!orders.find(o=>o.id==='{oid}').conf"))
    r = s('نعم'); ok('3D: the first question', r.get('where') == 'صفحة 3D' and st('!!S3D'), r); w = 0
    while 'الخشب' not in r['ask'] and w < 5: r = T_('draft_skip', {}); w += 1
    r = s('بني فاتح'); ok('the wood', st("S3D.it.color") == 'بني فاتح' and 'بحال بحال' in r['ask'], r); r = s('كل وحدة بوحدها'); ok('one by one', 'المخدة 1' in r['ask'], r)
    r = s('B نصف يمين'); ok('fabric and shape at once', 'المخدة 2' in r['ask'] and st("v3Cu(S3D.cuId(S3D.cuL()[0].key))") == 'B نصف يمين', r); r = s('A'); ok('the shape is asked', 'الشكل' in r['ask'], r); r = s('كامل'); r = s('الباقي كامل بحالها'); ok('the rest alike', st("new Set(S3D.cuL().slice(1).map(q=>S3D.cuId(q.key))).size") == 1 and 'الامتداد' in r['ask'], r)
    r = s('المخدة 1 فـ A ديرها أوني'); ok('a correction, the place kept', 'الامتداد' in r['ask'] and 'تبدلات' in r['note'] and st("S3D.cuF(S3D.cuId(S3D.cuL().find(q=>q.side==='A'&&!q.i).key))") == 'C', r)
    r = s('لا'); ok('then the bands', 'المضمة' in r['ask'], r); r = s('مضمة A'); r = s('نفسها للباقي'); ok('the same band', st("Object.values(S3D.it.cdes.mad).join('')") == 'AAA', r); n = 0
    while 'المساحة 28' not in r['ask'] and n < 5: r = T_('draft_skip', {}); n += 1
    r = s('جوج صغار'); ok('the 28: two small ones, the front in A', st("sdOf(S3D.it,'').k") == 's' and st("scLookOf(S3D.it,'n:CS:f').b") == 'A', r); r = T_('press', {'id': 0, 'name': 'لون الخشب'}); ok('a place by its name', 'لون الخشب' in r['ask'], r); r = s('كحل'); r = T_('press', {'id': 0, 'name': 'حفظ'}); ok('«نحفظ التصميم؟»', 'نحفظ' in r['ask'], r); A.screenshot(path='/tmp/v3d1.png')
    r = s('نعم'); A.wait_for_timeout(400); O = f"orders.find(o=>o.id==='{oid}').items[0]"; ok('saved', r.get('done') and st(f"{O}.color") == 'أسود' and st(f"Object.keys({O}.cdes.mad).length") == 3 and st(f"{O}.s3acc.s28.d.k") == 's', r); ok('the page is closed, nothing left open', st('!S3D&&!V3') and not A.query_selector('#vpbar'))
    r = T_('open_page', {'page': 'orders'}); ok('free for something else', r.get('opened'), r)
    E(A, f"(goOrder('{oid}'),1)"); A.wait_for_timeout(400); E(A, f"(s3dOpen('{oid}',0),1)"); A.wait_for_timeout(1500); r = T_('press', {'id': 0, 'name': 'لون الخشب'}); ok('3D opened by hand: he goes on from there', 'لون الخشب' in r.get('ask', ''), r); E(A, "(V3=null,S3D.kill(),1)")
    # recorded by hand during the talk
    T_('new_order', {'client': 'احمد'}); s('طاولة صغيرة'); s('2'); s('لا'); r = s('لا'); A.click('.wnav [data-next]'); A.wait_for_timeout(400); A.click('#v6dlg [data-v6ok]'); A.wait_for_timeout(900); ok('by hand: recorded, the bar is gone', not A.query_selector('#vpbar') or 'مسجلة' in A.inner_text('#vpbar') or 'تسجلات' in A.inner_text('#vpbar'), A.inner_text('#vpbar') if A.query_selector('#vpbar') else '')
    ok('no page errors', not PE, PE); b.close()
"""
exec(src)
