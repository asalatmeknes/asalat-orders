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
    ok('last page lists wood, corner, arms, foam and back pieces with counts, grouped by kind (10/12)', all(x in r['last'] for x in ['الخشب', 'A-1', 'بوكس مثلث 1', 'إسفنج فرماجة 1', 'مسند', 'الإسفنج', 'الظهر', 'العدد']), r['last'][:400])
    ok('corners (11/12): wood under «الخشب», foam under «الإسفنج», no «الزوايا» heading', 'الزوايا' not in r['last'] and r['last'].index('بوكس مثلث 1') < r['last'].index('الإسفنج') < r['last'].index('إسفنج فرماجة 1'), r['last'][:500])
    r2 = E(A, """(()=>{const f=t=>{const it=newSalon();it.shape='U';ensure(it);Object.assign(it.wood,{A:'400',B:'300',C:'300'});it.corners.forEach(c=>{c.type=t;c.a='100';c.b='100'});ensure(it);return delivRows(it).filter(r=>/^c[wf]/.test(r.key.split(':').pop())).map(r=>r.kind+':'+r.name).join('|')};
      const P=newSalon();P.shape='P';ensure(P);sidesOf(P).forEach(k=>P.wood[k]='300');ensure(P);
      return [f('cushion'),f('table'),f('pass'),delivRows(P).filter(r=>/زاوية|بوكس مثلث|بوكس مربع/.test(r.name)).length].join(' # ')})()""")
    ok('إسفنج زاوية → خشب الزاوية + إسفنج الزاوية; مربعة → بوكس مربع; تداخل → nothing; polygon → no corner rows', r2.startswith('الخشب:خشب الزاوية 1 (C-A)|الخشب:خشب الزاوية 2 (A-B)|الإسفنج:إسفنج الزاوية 1 (C-A)|الإسفنج:إسفنج الزاوية 2 (A-B) # الخشب:بوكس مربع 1 (C-A)|الخشب:بوكس مربع 2 (A-B) #  # 0'), r2)
    r3 = E(A, """(()=>{const c=newCurtain();c.room='غرفة النوم';c.width='420';c.height='280';c.layers='2';c.fabrics=['مخمل زيتي','شيفون أبيض','' ];c.splits=['2','1','1'];
      const a=delivRows(c).map(r=>r.kind+':'+r.name+(r.noN?'':':'+r.n)).join('|');c.hw='wave';const b=delivRows(c).map(r=>r.name).join('|');return a+' # '+b+' # '+delivSub(Object.assign(c,{hw:'hook'}))})()""")
    ok('curtain (11/12): fabric per layer, rail per layer, hook brackets every 10 cm × layers, tie-backs by panels, screws without count', r3.split(' # ')[0] == 'القماش:قماش الطبقة 1 (الأمامية) · مخمل زيتي:1|القماش:قماش الطبقة 2 · شيفون أبيض:1|الحديد والتركيب:سكة هوك · الطبقة 1 · 420 cm:1|الحديد والتركيب:سكة هوك · الطبقة 2 · 420 cm:1|الحديد والتركيب:حمالات (براكيت):84|الحديد والتركيب:براغي والإكسسوارات|الحديد والتركيب:مرابط الستارة ومعلقها:2', r3)
    ok('wave: no brackets, no tie-backs', 'حمالات' not in r3.split(' # ')[1] and 'مرابط' not in r3.split(' # ')[1], r3)
    ok('details under the name: place · shape · size · mount · panels · layers', r3.split(' # ')[2] == 'غرفة النوم · مستقيمة · 420 × 280 cm · سكة هوك · الأمامية قطعتان · ط2 قطعة واحدة · طبقتان', r3)
    r4 = E(A, """(()=>{const c=newCurtain();c.width='300';c.height='250';c.layers='2';c.splits=['1','2','1'];const a=delivRows(c).find(r=>/مرابط/.test(r.name)).n;c.splits=['2','1','1'];const b=delivRows(c).find(r=>/مرابط/.test(r.name)).n;
      const o={type:'curtain',width:'300',height:'250',layers:'1',hw:'hook',split:'2',fabrics:['','','']};ensureC(o);return [a,b,o.splits[0]].join()})()""")
    ok('tie-backs follow the front layer only; an older «split» becomes the front layer', r4 == '1,2,2', r4)
    ok('signatures at the end', 'المحمِّل' in r['last'] and 'المستلم' in r['last'])
    print('— in the app: the manager ticks the pieces')
    E(A, "(()=>{const o=orders.find(x=>x.id===curOrder);o.status='saved';o.conf={at:1,by:'hand'};saveOrderObj(o);render(true);return 1})()"); A.click('[data-dttab=sheets]'); A.wait_for_timeout(300)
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
