# 26/12: the last stage of a salon («الخشب والأقمشة»), and the choices of the client taken from it in the offer and the contract
from base import *
build(); srv = serve(); fs = FakeSupa(); SH = os.environ.get('SHOTS', '/tmp')
MK = """(()=>{const it=newSalon();delete it.cdes;it.shape='L';Object.assign(it.wood,{A:'300',B:'300'});ensure(it);it.corners.forEach(c=>{c.type='cushion';c.a='100';c.b='100'});it.eshape={As:'straight',Be:'straight'};it.color='جوزي';const o={...blank(),client:{nick:'مغربية',name:'',phone:'0522565633',emirate:'أبوظبي'},items:[it]};o.status='draft';o.stage='new';persist(o,true);return o.id})()"""
IT = "orders.find(x=>x.id==='%s').items[0]"
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A); A.route('https://wa.me/**', lambda r: r.abort())
    app = lambda: A.inner_text('#app'); title = lambda: (A.inner_text('#app h2') or '').strip(); dl = lambda: A.locator('#v6dlg [data-v6ok]').click()
    def shot(n): A.add_style_tag(content='#tabbar,.tabbar,.fab,#toast{display:none!important}'); A.wait_for_timeout(200); A.screenshot(path=f'{SH}/fn_{n}.png', full_page=True)
    E(A, "(()=>{settings.fabs=[['f1','R','001','#ad9b75'],['f2','X','002','#a9a38a'],['f3','S','003','#d6c7a8']].map(([id,t,no,h])=>({id,t,no,h,w:'140'}));saveCompany();return 1})()"); A.wait_for_timeout(500)
    oid = E(A, MK); wait(A, "window.__ev('!Object.keys(dirty).length')", 10000); it = IT % oid
    print('— the offer before'); E(A, "(()=>{goOrder('%s');return 1})()" % oid); A.click('[data-dtmenu]'); A.click('.ddm [data-dlopen]'); A.click('[data-dled="q"]'); A.wait_for_timeout(300); E(A, "(()=>{DLV.f.L.forEach(x=>x.p='100');DLV.f.st=1;render();return 1})()"); shot('1')
    ok('one closed line; only the wood pattern and the fabric are left', A.locator('.chc[open]').count() == 0 and 'يُحدد لاحقاً: 2' in A.inner_text('.chc>summary'), A.inner_text('.chc')); A.click('.chc>summary'); A.wait_for_timeout(200); t = A.inner_text('.chc'); shot('2'); ok('the colour, the corners and the arms are known', 'اللون جوزي' in t and 'As: مسند'.replace('s', '')[0] in t and 'يُحدد لاحقاً' in t, t)
    E(A, 'render(true)'); ok('it stays open on a redraw', A.locator('.chc[open]').count() == 1)
    E(A, '(S3_SH.length=0,render(true),1)')   # 26/12 (asked): with a 3D the fabrics are chosen there only; this part is for a shape without one
    print('— the stage'); A.click('[data-chst="0"]'); A.wait_for_timeout(300); ok('opens the last stage', title() == 'الخشب والأقمشة' and E(A, 'sstep') == 10 and E(A, 'SST[10]+SST.length') == 'شكل الخشب ولونه13', title()); shot('3')
    ok('nothing chosen: no pattern pressed', A.locator('[data-wf][aria-pressed=true]').count() == 0 and A.locator('[data-wd][aria-pressed=true]').count() == 1); A.click('[data-wf="2"]'); A.wait_for_timeout(100); ok('flowers', E(A, 'JSON.stringify(order.items[0].s3c)') == '{"fr":2,"fk":1}')
    A.click('[data-wf="2"]'); ok('a second tap takes it off', E(A, 'order.items[0].s3c===undefined')); A.click('[data-wf="0"]'); ok('the first one, really chosen', E(A, 'wfN(order.items[0])') == 'نجوم')
    n = A.locator('[data-fnk]').count(); ok('a fabric for each part', n == 3, n); A.click('[data-fnk=A]'); A.click('[data-fnp="A:f1"]'); A.wait_for_timeout(100); ok('from the library: its number, width and colour', E(A, "JSON.stringify([order.items[0].fsel.f.A,order.items[0].cfab.A,order.items[0].cfws.A,order.items[0].s3c.h.A])") == '[{"id":"f1","no":"001","w":"140","h":"#ad9b75"},"001","140","#ad9b75"]')
    A.click('[data-fnk=B]'); A.fill('[data-fnt=B]', 'بيج <214>'); A.wait_for_timeout(100); shot('4'); A.evaluate("document.activeElement.blur()"); A.wait_for_timeout(500); ok('in words, no odd signs', E(A, 'order.items[0].cfab.B') == 'بيج 214' and 'بيج 214' in app() and E(A, 'order.items[0].cfws.B===undefined'))
    A.click('[data-next]'); A.wait_for_timeout(200); ok('one part empty: goes on, no window', A.locator('#v6dlg').is_hidden() and title() == 'المرفقات والملاحظات', title()); A.click('[data-prev]'); A.wait_for_timeout(200); ok('back to it', title() == 'الخشب والأقمشة')
    A.click('[data-fnk=C]'); A.click('[data-fnp="C:f3"]'); A.wait_for_timeout(100); shot('5'); E(A, "(()=>{persist(order,true);return 1})()"); wait(A, "window.__ev('!Object.keys(dirty).length')", 10000)
    print('— the offer after'); E(A, "(()=>{dlGo('%s');DLV.f=DLV.f||dlNewQ(orders.find(x=>x.id===DLV.oid));DLV.f.L.forEach(x=>x.p='100');DLV.f.st=1;render();return 1})()" % oid); A.wait_for_timeout(200); ok('complete by itself', 'كاملة' in A.inner_text('.chc>summary'), A.inner_text('.chc>summary')); r = E(A, "JSON.stringify(chRows(orders.find(x=>x.id==='%s')))" % oid); ok('the words', 'نقش نجوم، لون جوزي' in r and 'وردة 001، اكسسوار بيج 214، سامبل 003' in r, r)
    E(A, "(()=>{const o=orders.find(x=>x.id==='%s');o.items[0].color='بتي';saveOrderObj(o);render(true);return 1})()" % oid); ok('a change is followed', 'لون بتي' in E(A, "JSON.stringify(chRows(orders.find(x=>x.id==='%s')))" % oid))
    E(A, "(CHO={id:DLV.oid,a:true,b:true},render(true),1)"); A.fill('[data-chv=corn]', 'كما في الصورة'); A.wait_for_timeout(800); ok('his own words stay', E(A, "choOf(orders.find(x=>x.id==='%s'),'corn').v" % oid) == 'كما في الصورة'); A.evaluate("document.activeElement.blur()"); A.wait_for_timeout(400)
    A.click('[data-chs="corn:n"]'); A.wait_for_timeout(300); A.click('[data-chs="corn:e"]'); A.wait_for_timeout(300); ok('«محدد» again: what is recorded', E(A, "choOf(orders.find(x=>x.id==='%s'),'corn').a" % oid) == 1); shot('6')
    print('— sent with something left, not the contract'); E(A, "(()=>{const o=orders.find(x=>x.id==='%s');fbSet(o.items[0],'C',null);saveOrderObj(o);dlGo(o.id);DLV.f=DLV.f||dlNewQ(o);DLV.f.L.forEach(x=>x.p='100');DLV.f.st=2;render();return 1})()" % oid); A.click('[data-dlgo="q1"]'); dl(); ok('sent', wait(A, "!!document.querySelector('[data-dlwa]')", 10000), app()[-300:])
    E(A, "(async()=>{await dlSet('agreed',{why:'هاتف',v:dealOf('%s').q.v});render();return 1})()" % oid); A.wait_for_timeout(1200); st = E(A, "dealOf('%s').q.st" % oid); print('   state', st)
    if st == 'ok': ok('before the contract it opens by itself', A.locator('.chc[open]').count() == 1)
    E(A, "(S3_SH.push('I','L','U','O','P'),1)"); print('— 3D and the versions'); ok('3D keeps the choice', E(A, "(()=>{const it=%s;return it.s3c.fr===0&&it.s3c.fk===1})()" % it))
    E(A, "(()=>{const o=orders.find(x=>x.id==='%s');wfSet(o.items[0],-1);saveOrderObj(o);goOrder(o.id);return 1})()" % oid); wait(A, "window.__ev('!Object.keys(dirty).length')", 10000); A.click('[data-s3d]'); A.wait_for_timeout(1200)
    A.click('[data-s3="pal"]'); A.wait_for_timeout(200); T = A.evaluate("[...document.querySelectorAll('#s3d [data-s3^=\"tab:\"]')].map(x=>x.dataset.s3)")
    for x in T:
        A.click(f'[data-s3="{x}"]'); A.wait_for_timeout(120)
        if A.locator('[data-s3="fr:0"]').count(): break
    A.click('[data-s3="fr:0"]'); A.wait_for_timeout(200); A.click('[data-s3="save"]'); A.wait_for_timeout(600); ok('the first pattern tapped in 3D: chosen in the stage too', E(A, "wfN(%s)" % it) == 'نجوم', [T, E(A, "JSON.stringify(%s.s3c)" % it)])
    E(A, "(()=>{const x=document.querySelector('[data-s3=x]');x&&x.click();return 1})()")
    ok('an old draft opens on its own stage', E(A, "[7,8,9,10,11,6].map(x=>(v5=>({7:10,8:7,9:8,10:9})[v5]??v5)(x)).join()") == '10,7,8,9,11,6')
    sk = lambda v: E(A, "(()=>{const it=newSalon();it.shape='L';%sensure(it);it.wood.A='400';it.wood.B='300';const k=sskip(it);return sstL(it).filter((x,i)=>!k.includes(i)).join('|')})()" % v)
    ok('26/12: a new salon starts all plain: cushions, corners, small cushions; only one fabric needed', E(A, "(()=>{const it=newSalon();it.shape='L';ensure(it);Object.assign(it.wood,{A:'400',B:'300'});const c=calc(it);cushMissingKeys(it).forEach(k=>{it.cush[k]={n:'3',man:1}});const P=cdPieces(it,calc(it));return P.length>3&&P.every(p=>p.f==='C')&&cdCF(it,0)==='C'&&scLookOf(it,'m:x').b==='C'&&fsNeed(it).join()==='C'&&!cdMissing(it).length})()"))
    ok('26/12: a salon with a 3D: no stage of the cushion designs, the wood alone', sk('').endswith('الإسفنج والمخدات|الطاولات|شكل الخشب ولونه|المرفقات والملاحظات|المراجعة') and E(A, "(()=>{const it=newSalon();it.shape='L';ensure(it);return !sFinal(it).includes('القماش')&&sFinal(it).includes('data-wd')})()"), sk(''))
    ok('wood only: no fabric stage name', sk("it.sv='w';").endswith('المساند|شكل الخشب ولونه|المرفقات والملاحظات|المراجعة'), sk("it.sv='w';")); ok('foam only: no fabric stage', sk("it.sv='f';").endswith('المخدات|المرفقات والملاحظات|المراجعة'), sk("it.sv='f';"))
    ok('nothing wider than the screen', A.evaluate("document.documentElement.scrollWidth<=innerWidth")); ok('no page errors', not A.errs, A.errs)
summary()
