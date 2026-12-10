from base import *
build(); srv = serve(); fs = FakeSupa()
NEW = """(()=>{const o=blank();o.client={nick:'زبون التوصيل',name:'',phone:'0501231299',emirate:'دبي'};const it=newSalon();it.shape='L';ensure(it);
 Object.assign(it.wood,{A:'400',B:'300'});it.corners[0].type='tri';it.corners[0].a='100';it.corners[0].b='100';it.back={sides:['A'],t:'4',h:'78'};ensure(it);
 o.items.push(it);o.status='saved';o.no=77;o.noFinal=true;orders.push(o);dirty[o.id]=1;curOrder=o.id;backView='home';view='order';render();return o.id})()"""
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    oid = E(A, NEW); A.wait_for_timeout(800)
    print('— the delivery page is the last page of the manufacturing sheet')
    r = E(A, "(async()=>{const o=orders.find(x=>x.id===curOrder);const _p=pText,T=[];let pg=0;pText=(P,g,s,...a)=>{T.push([P.pages.indexOf(g),String(s)]);return _p(P,g,s,...a)};let r;try{r=await sheetPDF(o,[0],'all',{})}finally{pText=_p}const last=Math.max(...T.map(x=>x[0]));return {n:r.pages,last:T.filter(x=>x[0]===last).map(x=>x[1]).join('|'),before:T.filter(x=>x[0]<last).map(x=>x[1]).join('|')}})()")
    ok('last page: «ورقة التوصيل #77»', 'ورقة التوصيل' in r['last'] and 'ورقة التوصيل' not in r['before'], r['last'][:200])
    ok('last page lists wood, corner, arms, foam and back pieces with counts, grouped by kind (10/12)', all(x in r['last'] for x in ['الخشب', 'A-1', 'زاوية 1', 'مسند', 'الإسفنج', 'الظهر', 'العدد']), r['last'][:400])
    ok('signatures at the end', 'المحمِّل' in r['last'] and 'المستلم' in r['last'])
    print('— in the app: the manager ticks the pieces')
    A.click('[data-dttab=sheets]'); A.wait_for_timeout(300)
    tot = A.locator('.dlvr').count()
    ok('loading list in the sheets tab', tot > 5 and 'التحميل للتوصيل' in A.inner_text('.dlv'))
    A.locator('.dlvr').nth(0).click(); A.wait_for_timeout(300)
    ok('a tap ticks the piece and is saved in the order', A.locator('.dlvr.on').count() == 1 and E(A, "Object.keys(orders.find(x=>x.id===curOrder).loaded||{}).length") == 1)
    A.locator('.dlvr').nth(0).click(); A.wait_for_timeout(300)
    ok('a second tap clears it', A.locator('.dlvr.on').count() == 0)
    for i in range(tot): A.locator('.dlvr').nth(i).click(); A.wait_for_timeout(60)
    A.wait_for_timeout(300)
    ok('all ticked: «تم تحميل جميع القطع»', 'تم تحميل جميع القطع' in A.inner_text('.dlv'))
    ok('no page errors', not A.errs, A.errs)
    b.close()
summary()
