from base import *
def swipe(P, sel, dist):
    bx = P.locator(sel).first.bounding_box(); x = bx['x'] + bx['width'] * .7; y = bx['y'] + bx['height'] / 2
    P.mouse.move(x, y); P.mouse.down()
    for k in range(1, 11): P.mouse.move(x - dist * k / 10, y); P.wait_for_timeout(15)
    P.mouse.up(); P.wait_for_timeout(400)
build(); srv = serve(); fs = FakeSupa()
MK = """(()=>{const it=newSalon();it.shape='L';it.room='الصالة';it.wood=Object.assign(it.wood,{A:'400',B:'300'});ensure(it);const o={...blank(),client:{nick:'ابراهيم ابوظبي',name:'',phone:'0522565633'},items:[it]};o.status='saved';persist(o,true);return o.id})()"""
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    oid = E(A, MK); wait(A, "window.__ev('!Object.keys(dirty).length')", 10000)
    uid = fs.j("select uid from profiles limit 1")[0][0]['uid']; u = uid.replace('-', '')
    for path, o, no, frm in [(f'fnotes/c{u}_{oid}', oid, 1, 'احمد'), (f'fnotes/c{u}_gone1', 'gone1', 64, 'عمر')]:
        fs.sql(f"insert into docs(path,col,data) values('{path}','', jsonb_build_object('k','chat','to','{uid}','oid','{o}','ono',{no},'cnt',2,'at',public.fnow(),'from','{frm}'))")
    E(A, "(async()=>{await DB.refresh?.();return 1})()"); A.wait_for_timeout(800)
    E(A, "(()=>{view='notes';render();return 1})()"); A.wait_for_timeout(400)
    ok('«المتابعات» tab: no number for chat messages', A.query_selector('.tabbar [data-view=follows] em') is None and E(A, "ntUnread()") == 0)
    E(A, "(()=>{view='home';render();return 1})()")   # 23/12: on the bell's page it would be read at once
    fs.sql(f"insert into docs(path,col,data) values('fnotes/nf1','', jsonb_build_object('k','reply','to','{uid}','at',public.fnow(),'title','x'))")
    E(A, "(async()=>{await DB.refresh?.();render();return 1})()"); A.wait_for_timeout(800)
    ok('…but a follow-up notification counts there', (A.inner_text('.tabbar [data-view=follows] em') if A.query_selector('.tabbar [data-view=follows] em') else '') == '1')
    E(A, "(()=>{view='notes';render();return 1})()"); A.wait_for_timeout(400)
    fs.sql("delete from docs where path='fnotes/nf1'"); E(A, "(async()=>{await DB.refresh?.();render();return 1})()"); A.wait_for_timeout(500)
    ok('two chat rows, swipeable like the others', len(A.query_selector_all('.ntsw .cnrow')) == 2, len(A.query_selector_all('.cnrow')))
    rows = A.inner_text('.ntsec + .ntsw, .ntsw'); allt = A.inner_text('#app')
    ok('missing order marked «لم تعد موجودة»', 'طلبية #064 · لم تعد موجودة' in allt)
    A.click('[data-cnopen="gone1"]'); A.wait_for_timeout(800)
    ok('tap on it: removed, not left forever', not A.query_selector('[data-cnopen="gone1"]') and fs.j("select count(*) n from docs where path like 'fnotes/c%gone1'")[0][0]['n'] == 0)
    swipe(A, '.ntsw .cnrow', 300)
    ok('swipe: «مُسح الإشعار · تراجع»', A.query_selector('.ntghost') is not None)
    A.click('[data-ntundo]'); A.wait_for_timeout(300); ok('تراجع brings it back', len(A.query_selector_all('.cnrow')) == 1)
    swipe(A, '.ntsw .cnrow', 300); A.wait_for_timeout(4600)
    ok('…after 4 s deleted on the server', fs.j("select count(*) n from docs where data->>'k'='chat'")[0][0]['n'] == 0 and not A.query_selector('.cnrow'))
    ok('bell counter back to 0', E(A, "ntUnread()") == 0, E(A, "JSON.stringify(fnotes.map(n=>n.k))"))
    ok('no page errors', not A.errs, A.errs[:2]); b.close()
summary()
