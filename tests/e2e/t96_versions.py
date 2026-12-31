# three versions of the salon (24/12): the whole one, wood only, foam only; and foam turned into a whole salon (02b-salon-kind.js)
from base import *
build(); srv = serve(); fs = FakeSupa()
def nxt(pg): pg.click('[data-next]'); pg.wait_for_timeout(200)
def title(pg): return (pg.inner_text('#app h2') or '').strip()
NEW = "(()=>{CONV=null;order=blank();order.client={nick:'%s',name:'',phone:'0501231234',emirate:'دبي'};order.items.push(newSalon());edit=0;step=1;view='new';sstep=0;render();return order.items[0].sv||''})()"
TXT = "(async()=>{const o=JSON.parse(JSON.stringify(order));o.no=9;o.noFinal=true;const _p=pText,T=[];pText=(...a)=>{T.push(String(a[2]));return _p(...a)};let r;try{r=await sheetPDF(o,[0],'all',{},TPLS.all)}finally{pText=_p}return [T.join(' | '),Array.from(r.bytes),coverSVG(coverData(o,[0])).svg]})()"
def sheet(pg, f):
    t, by, cv = E(pg, TXT); open('/tmp/%s.pdf' % f, 'wb').write(bytes(by)); os.system('rm -f /tmp/%s-*.png; pdftoppm -r 45 -png /tmp/%s.pdf /tmp/%s' % (f, f, f)); return t, cv
W = lambda pg: E(pg, "(()=>{const it=order.items[0],c=calc(it);return sidesOf(it).map(k=>[k,num(it.wood[k]),c[k].wood,c[k].mat])})()")
import os
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); ok('in', home(A), A.errs)
    print('— the setting'); ok('nothing chosen: the whole salon', E(A, NEW % 'كامل') == '')
    E(A, "(view='settings',SET_SEC=null,render(),1)"); ok('no longer in the settings', A.locator('.stg-row').count() == 13 and A.locator('[data-setsec=salonv]').count() == 0); E(A, "(view='account',render(),1)"); t = A.inner_text('.svacc'); ok('one line on the account page, under the name', 'نسخة عمل التطبيق' in t and 'صانع الأثاث' in t and A.locator('.svacc svg.x, .svacc img').count() == 0 and A.locator('.svcard').count() == 0 and E(A, "document.querySelector('.acard').nextElementSibling.className") == 'side svacc', t); A.wait_for_timeout(4000); A.screenshot(path='/tmp/a0.png'); A.click('[data-svopen]'); A.wait_for_timeout(300); ok('three cards', A.locator('.svcard').count() == 3 and A.get_attribute('[data-svset=full]', 'aria-pressed') == 'true'); A.screenshot(path='/tmp/v0.png')
    A.click('[data-svset=wood]'); A.wait_for_timeout(1200); v = fs.j("select data->>'salonV' v from docs where path='meta/settings'"); ok('kept in the database', 'wood' in json.dumps(v), v); ok('closed again, with the new choice', not A.locator('.svcard:visible').count() and A.inner_text('.svacc .svone').strip() == 'النجار')
    print('— wood only'); ok('a new salon is wood only', E(A, NEW % 'النجار') == 'w'); A.click('[data-shape=U]'); S = []
    while True:
        S.append(title(A))
        if S[-1] == 'مراجعة الصالون': break
        if S[-1] == 'قياس الجدار': [A.fill('[data-wood=%s]' % k, v) for k, v in (('A', '440'), ('B', '300'), ('C', '300'))]; ok('no foam height here', A.locator('#ht').count() == 0 and A.locator('#fh').count() == 1); A.wait_for_timeout(200); A.screenshot(path='/tmp/v1.png')
        if S[-1] == 'المساند': [([(A.click('.abe [data-esel="%s"]' % e_), A.wait_for_timeout(150)) for e_ in (e,)*2 if not A.locator('#abdlg').count()], A.locator('[data-eshape^="%s:"]' % e).first.click()) for e in ('Cs', 'Be')]
        if S[-1] == 'شكل الخشب ولونه': E(A, "(order.items[0].color='جوزي',render(true),1)")
        nxt(A)
    ok('its stages', S == ['شكل الجلسة', 'الظهر', 'نوع كل زاوية', 'قياس الجدار', 'مقاسات الزوايا', 'المساند', 'شكل الخشب ولونه', 'المرفقات والملاحظات', 'مراجعة الصالون'], S)
    ok('nothing missing', E(A, 'issues(order.items[0])') == [], E(A, 'issues(order.items[0])')); t = A.inner_text('#app'); ok('the review: wood pieces, no cushions', 'قطع الخشب' in t and 'الإسفنج والمخدات' not in t, t); A.screenshot(path='/tmp/v2.png', full_page=True)
    ok('its name', E(A, 'itemTitle(order.items[0])') == 'صالون شكل U · خشب فقط'); t, cv = sheet(A, 'sw'); ok('the sheet: wood, no foam nor cushions', 'مقاسات تفصيل الخشب' in t and 'قياسات الإسفنج' not in t and 'تفصيل المخدات' not in t, t[:600]); ok('the cover', 'لون الخشب' in cv and 'الديزاين' not in cv and 'طاولات' not in cv)
    r = E(A, "[lblPieces(order.items[0]).map(x=>x.g),delivRows(order.items[0]).map(x=>x.kind)]"); ok('labels and delivery', set(r[0]) == {'w', 'c', 'e'} and 'الإسفنج' not in r[1] and 'الخشب' in r[1], [set(r[0]), set(r[1])])
    print('— foam only'); E(A, "(view='account',render(),1)"); A.click('[data-svopen]'); A.click('[data-svset=foam]'); A.wait_for_timeout(1200); ok('a new salon is foam only', E(A, NEW % 'الإسفنج') == 'f'); A.click('[data-shape=U]'); S = []
    while True:
        S.append(title(A))
        if S[-1] == 'مراجعة الصالون': break
        if S[-1] == 'نوع كل زاوية': ok('no wooden box corner', A.locator('[data-ctype$=":table"]').count() == 0 and A.locator('[data-ctype]').count() == 6); A.click('[data-ctype="0:tri"]')
        if S[-1] == 'قياس الإسفنج': [A.fill('[data-wood=%s]' % k, v) for k, v in (('A', '440'), ('B', '300'), ('C', '300'))]; ok('foam: depth and height, no wood front', A.locator('#ht').count() == 1 and A.locator('#fh').count() == 0); A.wait_for_timeout(200); A.screenshot(path='/tmp/v3.png', full_page=True)
        if S[-1] == 'المخدات':
            for k in 'CAB': A.locator('[data-opt^="%s:"]' % k).first.click(); A.wait_for_timeout(100)
        if S[-1] == 'تصاميم المخدات': E(A, "(()=>{const it=order.items[0],m=cdAll()[0].id;cdState(it).all=m;cdKeep(it,m);render(true);return 1})()"); A.wait_for_timeout(100)
        nxt(A)
    ok('its stages', S == ['شكل الجلسة', 'نوع كل زاوية', 'قياس الإسفنج', 'مقاسات الزوايا', 'المخدات', 'المرفقات والملاحظات', 'مراجعة الصالون'], S)
    ok('the foam is what was typed, less the corners', W(A) == [['C', 300, 300, 200], ['A', 440, 440, 260], ['B', 300, 300, 220]], W(A)); ok('nothing missing', E(A, 'issues(order.items[0])') == [], E(A, 'issues(order.items[0])')); A.screenshot(path='/tmp/v4.png', full_page=True)
    t, cv = sheet(A, 'sf'); ok('the sheet: foam and cushions, no wood', 'قياسات الإسفنج' in t and 'تفصيل الخشب' not in t and 'قياسات الصالة' not in t and 'لون الخشب' not in t, t[:600]); ok('the cover', 'لون الخشب' not in cv and 'الديزاين' in cv)
    r = E(A, "[lblPieces(order.items[0]).map(x=>x.g),delivRows(order.items[0]).map(x=>x.kind)]"); ok('labels and delivery', not set(r[0]) & {'w', 'e', 'b'} and 'الخشب' not in r[1] and 'الإسفنج' in r[1], [set(r[0]), set(r[1])])
    ok('the client is asked nothing about the wood', E(A, "chNeed(order).map(x=>x[0]).join()") == 'fab,corn', E(A, "chNeed(order).map(x=>x[0]).join()"))
    print('— foam to the whole salon'); cu = E(A, "JSON.stringify([order.items[0].cush,order.items[0].cdes])"); A.click('[data-cvgo]'); A.wait_for_timeout(300)
    ok('armrests by default: the foam stays, the wood grows', W(A) == [['C', 312, 310, 200], ['A', 440, 440, 260], ['B', 312, 310, 220]], W(A)); A.click('[data-etype="Be:box"]'); A.click('[data-bside=A]') ; A.wait_for_timeout(200)
    ok('a box and a back', W(A) == [['C', 316, 310, 200], ['A', 440, 440, 260], ['B', 346, 340, 220]], W(A)); A.screenshot(path='/tmp/v5.png', full_page=True)
    A.click('[data-cvc="1:tri"]'); A.wait_for_timeout(150); ok('a corner box: the foam stays', [x[3] for x in W(A)] == [200, 260, 220], W(A)); A.click('[data-cvx]'); A.wait_for_timeout(200); ok('cancelled: foam only again', E(A, "order.items[0].sv+'|'+(order.items[0].fx||'')") == 'f|' and W(A)[0] == ['C', 300, 300, 200])
    A.click('[data-cvgo]'); A.wait_for_timeout(200); A.click('[data-etype="Be:none"]'); A.click('[data-cvok]'); A.wait_for_timeout(300); ok('confirmed: on to the armrests', title(A) == 'المساند', title(A)); ok('the cushions are kept', E(A, "JSON.stringify([order.items[0].cush,order.items[0].cdes])") == cu)
    [(A.click('.abe [data-esel="%s"]' % e_), A.wait_for_timeout(150)) for e_ in ('Cs',)*2 if not A.locator('#abdlg').count()]; A.locator('[data-eshape^="Cs:"]').first.click(); A.wait_for_timeout(200); w = [E(A, "num(order.items[0].ends.Cs)")]; ok('the shape changes the width: the foam stays', W(A)[0] == ['C', 302+w[0], 300+w[0], 200], [W(A), w]); nxt(A); ok('then the cushions', title(A) == 'الإسفنج والمخدات')
    E(A, "(order.items[0].color='بيج',sstep=4,render(),1)"); A.wait_for_timeout(200); A.fill('[data-wood=A]', '460'); A.wait_for_timeout(200); ok('a wall typed by hand: the foam follows', W(A)[1] == ['A', 460, 460, 280], W(A))
    E(A, "(sstep=SLAST,render(),1)"); ok('a whole salon: its name and its 3D', E(A, "itemTitle(order.items[0])") == 'صالون شكل U' and E(A, 's3dOk(order.items[0])')); t, cv = sheet(A, 'sc'); ok('the whole sheet', 'مقاسات تفصيل الخشب' in t and 'قياسات الإسفنج' in t)
    C = lambda: E(A, "(async()=>{if(!window.SALON3D){const r=await fetch('js/salon3d.js');(0,eval)(await r.text())}return SALON3D.miss(JSON.parse(JSON.stringify(order.items[0])))})()"); ok('the client sees the 3D of the whole salon', C() == 0, C())
    E(A, NEW % 'x'); E(A, "(()=>{const s=order.items[0];s.shape='L';ensure(s);s.wood.A='400';s.wood.B='300';return 1})()"); ok('and of foam alone too (24/12)', C() == 0, C())
    print('— from the order page'); E(A, "(()=>{order=blank();order.client={nick:'محفوظ',name:'',phone:'0501231234',emirate:'دبي'};const s=newSalon();s.shape='L';ensure(s);s.wood.A='300';s.wood.B='250';order.items.push(s);order.status='saved';order.no=5;order.noFinal=true;persist(order,true);curOrder=order.id;view='order';edit=null;render();return 1})()"); A.wait_for_timeout(400)
    ok('the button on the order page', A.locator('[data-cvord]').count() == 1); A.screenshot(path='/tmp/v6.png'); A.click('[data-cvord]'); A.wait_for_timeout(400); ok('opens the change', 'التحويل' in title(A) and A.locator('[data-cvok]').count() == 1, title(A)); A.click('[data-cvx]')
    print('— the round salon'); E(A, NEW % 'دائري'); E(A, "(()=>{const s=order.items[0];s.shape='R';ensure(s);s.ra='900';s.ro='120';render(true);cvStart(s);return 1})()"); ok('the arc grows, the foam stays', W(A)[0][3] == 900 and W(A)[0][1] == 924, W(A)); A.click('[data-cvx]')
    print('— by voice'); vq = "(k=>{settings.salonV=k;const s=newSalon();s.shape='L';ensure(s);s.wood.A='400';s.wood.B='300';VD={a:{},h:[],items:[s]};const r=[...new Set(vqList(s).map(x=>x.s))];VD=null;return r})"
    r = [E(A, vq + "('%s')" % k) for k in ('full', 'wood', 'foam')]; ok('the questions follow the version', 'قياس الجدار' in r[1] and not set(r[1]) & {'الإسفنج والمخدات', 'المخدات', 'الطاولات'} and 'قياس الإسفنج' in r[2] and not set(r[2]) & {'الظهر', 'المساند', 'شكل الخشب ولونه', 'الطاولات'} and len(r[0]) > len(r[1]), r)
    ok('orders from before: as they were', E(A, "(()=>{const s={...newSalon(),shape:'L'};delete s.sv;ensure(s);s.wood.A='400';s.wood.B='300';const c=calc(s);return [c.A.wood,c.A.mat,sskip(s).join()].join('|')})()"), E(A, "(()=>{const s={...newSalon(),shape:'L'};delete s.sv;ensure(s);s.wood.A='400';s.wood.B='300';const c=calc(s);return [c.A.wood,c.A.mat,sskip(s).join()].join('|')})()"))
    ok('no page errors', not A.errs, A.errs); b.close()
summary()
