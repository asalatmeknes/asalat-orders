# a new order by voice inside the order's own page (24e2-vpage.js): no repeated sentence, the usual sizes once, the field always in sight, «هبط / طلع»
src = open(__import__('os').path.dirname(__import__('os').path.abspath(__file__)) + '/t93_vorder.py', encoding='utf-8').read(); i = src.index("    E(A, '(VPO.page=0,1)')\n    N = lambda: E(A, 'orders.length')"); src = src[:i]
src += r"""
    A.set_viewport_size({'width': 390, 'height': 760})
    ok('page mode is the default', E(A, 'VPO.page') == 1)
    r = tool('new_order', {'client': 'احمد'}); A.wait_for_timeout(400); ok('the page of the order opens', E(A, "view+step") == 'new1' and r['ask'] == 'شنو المنتج؟' and not A.query_selector('#vdraft'), r)
    ok('the client is on it', E(A, "order.clientId") == 'cX'); ok('one bar, with the two buttons', A.is_visible('#vpbar [data-lv=end]') and not A.is_visible('#lvbar'))
    SEEN = []; HID = []
    def look(t):
        A.wait_for_timeout(750); z = E(A, "(()=>{const q=vqNow();if(!q||q.end)return null;const R=[...document.querySelectorAll('.vpq')].map(x=>x.getBoundingClientRect()),[l,h]=vpRoom();if(!R.length)return 'none '+q.id;const a=Math.min(...R.map(x=>x.top)),b=Math.max(...R.map(x=>x.bottom));return b-a>h-l?(a>=l-6&&a<h-60?null:'tall '+q.id+[a,b,l,h]):(a>=l-6&&b<=h+6?null:'hidden '+q.id+[a,b,l,h])})()")
        if z: HID.append(z)
    def say_(v):
        E(A, "(VD&&(VD.qt=0),1)"); r = tool('draft_answer', {'value': v}); SEEN.append(r.get('ask', '')); look(v); return r
    r = tool('draft_answer', {'value': 'صالون'}); ok('no time to answer: refused', 'لم يجب' in r.get('error', ''), r)
    r = say_('صالون'); ok('salon, by its short name', 'شكل' in r['ask'], r); r = say_('U'); ok('no «ندوزو»: straight to the back', r['ask'] == 'فين كاين الظهر؟' and 'ظهر A' in r['choices'] and E(A, 'sstep') == 2, r)
    r = say_('A و B'); ok('the usual sizes together', r['ask'] == 'القياسات العادية، نخليهم؟' and 'سمك' in r['the_usual_sizes'], r); r = say_('إيه نخليهم'); ok('then the corners', 'الزاوية 1' in r['ask'] and E(A, "[order.items[0].back.sides.join(''),order.items[0].back.t].join()") == 'AB,4', r)
    r = tool('press', {'id': 0, 'name': 'هبط'}); y0 = 0; ok('«هبط» is done quietly', r.get('moved') == 'down' and r.get('scheduling') == 'SILENT', r); A.wait_for_timeout(600); y1 = A.evaluate('scrollY'); tool('press', {'id': 0, 'name': 'طلع'}); A.wait_for_timeout(600); ok('down, then up', y1 > A.evaluate('scrollY'), y1)
    E(A, "(VD.qt=0,1)"); r = tool('draft_answer', {'value': 'لتحت'}); ok('also as an answer', r.get('moved') == 'down' and 'الزاوية 1' in E(A, 'vqNow().q'), r)
    say_('مربعة خشبية'); r = say_('إسفنج زاوية'); ok('then the walls', 'شحال الجدار' in r['ask'], r); r = say_('443'); ok('443 refused', '5' in r['error'], r); say_('400'); say_('350'); r = say_('400'); ok('no usual sizes again: the ends', 'شنو كاين في بداية' in r['ask'] and E(A, 'sstep') == 6, r)
    r = tool('fill', {'id': 0, 'name': 'عمق الجلسة', 'value': '80'}); ok('a correction by name, the place kept', E(A, 'order.items[0].depth') == '80' and 'بداية' in r['ask'], r)
    G('G.out.length=0,1'); A.wait_for_timeout(300); A.click('.earm [data-etype$=":arm"]' if False else '[data-etype^="Cs:box"]'); A.wait_for_timeout(300); ok('done by hand: he is told the next question', 'جاوب بيده' in G(T) and 'نوع البوكس' in G(T), G(T))
    A.screenshot(path='/tmp/vp-live1.png'); E(A, "(VD.qt=0,1)"); r = tool('draft_back', {}); ok('«رجع»', 'شنو كاين في بداية C' in r['ask'] and E(A, "order.items===VD.items"), r)
    n = 0
    while n < 40 and not r.get('done') and 'منتج آخر' not in r['ask']:
        r = say_('لا' if 'لا' in r.get('choices', []) else (r['choices'][0] if r.get('choices') else '2')); n += 1
    ok('the whole salon', 'منتج آخر' in r['ask'], r); ok('nothing missing in the app itself', E(A, "issues(order.items[0]).join('|')") == '', E(A, "issues(order.items[0]).join('|')"))
    ok('«ندوزو» and «كملنا» never said', not any('ندوزو' in x or 'كملنا' in x for x in SEEN)); ok('the usual sizes asked once', sum('القياسات العادية' in x for x in SEEN) == 1, SEEN)
    r = say_('نعم'); r = say_('ستارة'); ok('a curtain, by the short name', 'فين' in r['ask'] and E(A, "order.items[1].type") == 'curtain', r); n = 0
    while n < 30 and 'نسجلها' not in r['ask']:
        r = say_('لا' if 'لا' in r.get('choices', []) else (r['choices'][0] if r.get('choices') else '250')); n += 1
    ok('finished: «نسجلها؟»', 'نسجلها' in r['ask'] and E(A, 'step') == 2, r); ok('the field was always in sight', not HID, HID)
    ok('a draft, nothing approved', E(A, "order.status") == 'draft'); A.screenshot(path='/tmp/vp-live2.png'); oid = E(A, 'order.id')
    A.click('#vpbar [data-lv=end]'); A.wait_for_timeout(300); ok('after the talk: microphone and close', A.is_visible('#vpbar [data-vd=mic]') and A.is_visible('#vpbar [data-vd=off]')); A.reload(); home(A); ok('after opening again the draft is there', E(A, f"orders.some(o=>o.id==='{oid}'&&o.items.length===2)"))
    E(A, "(view='home',render(),1)"); A.wait_for_timeout(300); ok('no bar elsewhere', not A.query_selector('#vpbar')); A.click('#vofab'); wait(A, "!!document.querySelector('#lvbar[data-s=hear]')"); ok('elsewhere: not pulled back to the draft', E(A, 'view') == 'home')
    r = tool('new_order', {'client': 'مريم', 'is_new': True, 'emirate': 'دبي'}); A.wait_for_timeout(300); ok('a new client: the draft before stays', E(A, f"order.id!=='{oid}'&&orders.some(o=>o.id==='{oid}')&&clients.some(c=>c.nick==='مريم')"), r)
    r = tool('delete_order', {'no': 0}); A.wait_for_timeout(300); ok('«مسح الطلبية»: the long press', 'اضغط مطوّلاً' in A.inner_text('#vosheet'), r); ok('no errors', not A.errs if hasattr(A, 'errs') else True)
    b.close()
srv.shutdown() if hasattr(srv, 'shutdown') else srv.terminate()
done() if 'done' in globals() else None
"""
exec(src)
