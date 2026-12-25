from base import *
build(); srv = serve(); fs = FakeSupa()
NEW = """(()=>{order=blank();order.client={nick:'حدود المخدات',name:'',phone:'0501231288',emirate:'دبي'};const it=newSalon();it.shape='L';order.items.push(it);edit=0;step=1;view='new';
 it.wood.A='400';it.wood.B='300';sstep=7;tab='mat';render();return 1})()"""
SEG = "Object.values(calc(order.items[0])).flatMap(o=>o.segs||[])"
with sync_playwright() as p:
    b = launch(p)
    ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); ok('in', home(A), A.errs)
    E(A, NEW); A.wait_for_timeout(400)
    k = E(A, SEG + "[0].key"); L = E(A, SEG + "[0].len")
    print('  seg', k, L)
    A.fill('#cn%s' % k, '9'); A.wait_for_timeout(300)
    ok('manual count too small → red card at once', 'bad' in A.get_attribute('#cseg%s' % k, 'class') and A.query_selector('#cseg%s .cbad' % k) is not None)
    ok('seg marked bad in calc', E(A, SEG + "[0].bad") is True)
    ok('listed in the missing items', any('خارج الحد 75–100' in x for x in E(A, "issues(order.items[0])")))
    ok('count recorded with its length', abs(E(A, "num(order.items[0].cush['%s'].at)" % k) - L) < .01)
    E(A, "render(true)"); A.wait_for_timeout(200)
    ok('red after render, one message only', len(A.query_selector_all('#cseg%s .cbad' % k)) == 1)
    for k2 in E(A, SEG + ".filter(g=>!g.cn).map(g=>g.key)"):
        A.click('#cseg%s .cops button >> nth=0' % k2); A.wait_for_timeout(200)
    A.click('[data-next]'); A.wait_for_timeout(300)
    ok('next → asked', 'مقاس مخدات غير مقبول' in A.inner_text('#v6dlg'), A.inner_text('#v6dlg') if A.query_selector('#v6dlg') else 'no dlg')
    A.click('#v6dlg [data-v6ok]'); A.wait_for_timeout(300)
    ok('«صحّح الآن» stays on the stage', E(A, "sstep") == 7)
    A.click('#cseg%s .cops button >> nth=0' % k); A.wait_for_timeout(300)
    ok('suggestion → no longer red', 'bad' not in A.get_attribute('#cseg%s' % k, 'class') and not E(A, SEG + "[0].bad"))
    n0 = E(A, SEG + "[0].cn")
    ok('suggestion recorded with its length', n0 > 0 and abs(E(A, "num(order.items[0].cush['%s'].at)" % k) - L) < .01)
    E(A, "(()=>{const it=order.items[0];it.wood.A=String(num(it.wood.A)-40);render(true);return 1})()"); A.wait_for_timeout(300)
    L2 = E(A, "cushLenOf(order.items[0],'%s')" % k)
    if abs(L2 - L) > .01:
        ok('length changed → count dropped', E(A, SEG + "[0].cn") == 0 and E(A, SEG + "[0].chg") == L)
        ok('amber notice on the card', A.query_selector('#cseg%s .cchg' % k) is not None)
        ok('missing item says the length changed', any('تغيّر الطول' in x for x in E(A, "issues(order.items[0])")))
        A.click('#cseg%s .cops button >> nth=0' % k); A.wait_for_timeout(300)
        ok('new choice → notice gone', A.query_selector('#cseg%s .cchg' % k) is None and E(A, SEG + "[0].cn") > 0)
    else:
        ok('length of the first foam changed', False, (L, L2))
    E(A, "(()=>{const it=order.items[0];it.cush['%s']={n:'9'};render(true);return 1})()" % k); A.wait_for_timeout(200)
    ok('old order (no «at»): count kept, still red', E(A, SEG + "[0].cn") == 9 and E(A, SEG + "[0].bad") is True)
    ok('no page errors', not A.errs, A.errs)
    b.close()
summary()
