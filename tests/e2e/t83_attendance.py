"""23/12: «الحضور» — overtime, leaves, absences: worker and manager on two phones, the real SQL behind."""
from base import *
build(); srv = serve(); fs = FakeSupa(); D = '/tmp/att/'
def T(P, s):
    if s.startswith('[data-atnew') and not P.locator(s).count(): P.click('#tabbar .fab'); P.wait_for_timeout(300); s = s.replace('data-atnew', 'data-hat')   # 26/12: a worker's three actions are in the + only
    P.click(s)
def txt(P): return P.inner_text('#app')
def day(n): return fs.j(f"select ((now() at time zone 'Asia/Dubai')::date - {n})::text d")[0][0]['d']
def row(w='true'): r, _ = fs.j(f"select data from docs where col='att' and {w} order by (data->>'at')::bigint desc limit 1"); return r[0]['data'] if r else {}
PG = []
def until(f, t=10):   # the pages must go on running while we wait (they talk to the database through this process)
    e = time.time() + t
    while time.time() < e:
        if f(): return True
        PG[0].wait_for_timeout(200)
    return False
def go(P, v='att'): E(P, f"(()=>{{ATV.p='';ATV.w='';ATV.act=null;ATV.m='';ATV.pick=0;ATV.tab='w';view='{v}';render();return 1}})()"); P.wait_for_timeout(250)
def sel(P, k, v): P.select_option(f'[data-atf="{k}"]', str(v)); P.wait_for_timeout(120)
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); PG.append(A); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    E(A, "(()=>{staff={depts:[{id:'d1',name:'النجارة'}],workers:[{id:'w1',name:'عمر',dept:'d1'},{id:'w2',name:'أبيبي',dept:'d1'}]};saveStaff();return 1})()")
    for nm, ph in (('عمر', '0502222222'), ('أبيبي', '0503333333')): E(A, f"(async()=>{{await AUTH.createWorker({{name:'{nm}',phone:'{ph}',pw:'temp123'}});return 1}})()")
    fs.sql("update profiles set worker_id='w1' where name='عمر'"); fs.sql("update profiles set worker_id='w2' where name='أبيبي'")
    E(A, "(()=>{const o={id:'o1',no:7,ts:Date.now(),status:'saved',client:{nick:'أبو منصور',name:'أبو منصور'},items:[],dates:{}};orders.unshift(o);writeDoc('orders',o,true);return 1})()"); wait(A, "window.__ev('!Object.keys(dirty).length')", 10000)
    # every day the same hours, so that the test does not depend on the day it runs
    std = '[[480,780],[840,1080]]'; fs.sql("insert into docs(path,data) values('meta/att','{\"days\":{" + ','.join(f'\"{i}\":{std}' for i in range(7)) + "},\"periods\":[]}') on conflict(path) do update set data=excluded.data"); fs.note('meta/att')
    cw, W = device(b, fs); login(W, '0502222222', 'temp123'); home(W); wait(W, "window.__ev('!!subAtt.on&&!!ATC')", 10000)
    c2, X = device(b, fs); login(X, '0503333333', 'temp123'); home(X)
    print('— worker records'); ok('26/12: button «ساعاتي» in his bar', 'ساعاتي' in W.inner_text('#tabbar [data-view=att]')); W.screenshot(path=D + '01-worker-home.png')
    T(W, '#tabbar [data-view=att]'); W.wait_for_timeout(300); ok('his page opens, the three actions in + only (26/12)', 'ساعاتي' in txt(W) and W.locator('#app [data-atnew]').count() == 0); T(W, '[data-atnew=ot]'); W.wait_for_timeout(200)
    T(W, f'[data-atd="{day(1)}"]'); sel(W, 'f', 1080); sel(W, 't', 1260); ok('18:00 to 21:00 = 3 hours', '3 ساعات' in W.inner_text('#atres'), W.inner_text('#atres'))
    T(W, '[data-atsave]'); W.wait_for_timeout(200); ok('the order must be chosen (or «عمل عام»)', W.query_selector('#atres') is not None)
    sel(W, 'oid', 'o1'); W.fill('#atfy', 'تسليم مستعجل'); W.screenshot(path=D + '02-worker-form.png', full_page=True); T(W, '[data-atsave]')
    ok('recorded once on the server, waiting', until(lambda: row().get('status') == 'w') and row()['h'] == 180 and row()['oid'] == 'o1', row()); a1 = row()['id']
    print('— duplicates'); go(W); T(W, '[data-atnew=ot]'); T(W, f'[data-atd="{day(1)}"]'); sel(W, 'f', 1080); sel(W, 't', 1260); ok('the same hours: the earlier record is shown', 'هذا مسجل من قبل' in txt(W) and not W.query_selector('[data-atpart]'))
    sel(W, 'f', 1200); sel(W, 't', 1320); ok('a part: only the new part is proposed', '21:00 – 22:00' in W.inner_text('#atres'), W.inner_text('#atres')); W.screenshot(path=D + '03-worker-duplicate.png', full_page=True)
    T(W, '[data-atpart]'); W.wait_for_timeout(200); sel(W, 'oid', ''); T(W, '[data-atsave]'); ok('the new part is recorded', until(lambda: row().get('f') == 1260)); a2 = row()['id']
    T(W, '[data-atnew=ot]') if E(W, 'view') == 'att' and not W.query_selector('#atres') else None; W.wait_for_timeout(200); T(W, f'[data-atd="{day(1)}"]'); sel(W, 'f', 600); sel(W, 't', 660); ok('inside the working hours: not counted', 'داخل الدوام' in W.inner_text('#atres'))
    sel(W, 'f', 1380); sel(W, 't', 60); ok('past midnight', 'اليوم التالي' in txt(W) and '2 ساعة' in W.inner_text('#atres'), W.inner_text('#atres'))
    print('— weak network'); go(W); T(W, '[data-atnew=ot]'); T(W, f'[data-atd="{day(2)}"]'); sel(W, 'f', 1080); sel(W, 't', 1140); sel(W, 'oid', ''); cw.set_offline(True); W.evaluate("window.dispatchEvent(new Event('offline'))"); T(W, '[data-atsave]'); W.wait_for_timeout(300)
    ok('without internet: kept, marked «لم تُرسل بعد»', 'لم تُرسل بعد' in txt(W)); cw.set_offline(False); W.evaluate("window.dispatchEvent(new Event('online'))"); ok('his page is on the month of that day', E(W, 'atM()') == day(2)[:7]); ok('sent when the connection is back', until(lambda: row().get('f') == 1080 and row().get('t') == 1140)); a3 = row()['id']; W.wait_for_timeout(500)
    ok('three records, none twice', fs.j("select count(*) c from docs where col='att'")[0][0]['c'] == 3)
    ok('another worker sees nothing', E(X, 'ATT.length') == 0)
    print('— manager'); wait(A, "window.__ev('ATT.length===3')"); go(A, 'home'); T(A, '[data-ht=a]'); ok('on the home page: the three requests', A.locator('#hmain .att3 .att1').count() == 3); go(A); A.wait_for_timeout(300)
    ok('warning on the square', A.locator('.attw').count() >= 1); E(A, f"attGo('{a1}')"); A.wait_for_timeout(200); w1_ = txt(A); E(A, f"attGo('{a2}')"); A.wait_for_timeout(200); ok('warning over 2 hours in a day', 'أكثر من ساعتين في هذا اليوم' in w1_ + txt(A)); go(A); A.screenshot(path=D + '04-manager-list.png', full_page=True)
    T(A, f'[data-atdo="y:{a3}"]'); ok('approved with one tap', until(lambda: row(f"path='att/{a3}'")['status'] == 'y'))
    T(A, f'.attd [data-atopen="{a2}"]'); A.wait_for_timeout(200); T(A, f'[data-atact="n:{a2}"]'); A.wait_for_timeout(200); T(A, '[data-atsend]'); A.wait_for_timeout(200); ok('a refusal needs a reason', row(f"path='att/{a2}'")['status'] == 'w'); T(A, '[data-atno="1"]'); A.screenshot(path=D + '05-manager-refuse.png', full_page=True); T(A, '[data-atsend]'); ok('refused', until(lambda: row(f"path='att/{a2}'")['status'] == 'n'))
    go(A); T(A, f'.attd [data-atopen="{a1}"]'); A.wait_for_timeout(200); T(A, f'[data-atact="e:{a1}"]'); A.wait_for_timeout(150); [T(A, '[data-ath="-15"]') for _ in range(4)]; A.fill('#atwhy', 'انتهى العمل 20:00'); A.screenshot(path=D + '06-manager-correct.png', full_page=True); T(A, '[data-atsend]'); ok('corrected: 3 h to 2 h', until(lambda: row(f"path='att/{a1}'")['h'] == 120))
    print('— the answer'); wait(W, "window.__ev('attWait()===2')"); go(W, 'home'); ok('26/12: 2 awaiting his answer, counted on «ساعاتي» in the bar', W.inner_text('#tabbar [data-view=att] em') == '2'); go(W); ok('both buttons, with the reason', 'موافق' in txt(W) and 'اعتراض' in txt(W) and 'انتهى العمل 20:00' in txt(W)); W.screenshot(path=D + '07-worker-answer.png', full_page=True)
    T(W, f'[data-atdo="agree:{a2}"]'); ok('he agrees', until(lambda: row(f"path='att/{a2}'")['ack'] == 'ok'))
    T(W, f'[data-atact="obj:{a1}"]'); W.wait_for_timeout(200); T(W, '[data-atsend]'); W.wait_for_timeout(200); ok('an objection needs a reason', row(f"path='att/{a1}'")['ack'] == 'ask')
    W.fill('#atwhy', 'بقيت حتى 21:00'); png = '/tmp/att/p.png'; W.screenshot(path=png)
    with W.expect_file_chooser() as fc: T(W, '[data-atpic]')
    fc.value.set_files(png); ok('a photo is attached, the text stays', wait(W, "!!document.querySelector('.atact .fimg')") and W.input_value('#atwhy') == 'بقيت حتى 21:00'); W.screenshot(path=D + '08-worker-object.png', full_page=True); T(W, '[data-atsend]')
    ok('the objection arrives with its photo', until(lambda: row(f"path='att/{a1}'")['ack'] == 'obj') and len(row(f"path='att/{a1}'")['hist'][-1]['media']) == 1)
    print('— the manager settles it')
    at = fs.j(f"select (extract(epoch from (date '{day(1)}' + time '20:40') at time zone 'Asia/Dubai')*1000)::bigint x")[0][0]['x']
    fs.sql("insert into docs(path,data) values('ireps/o1','" + json.dumps({'id': 'o1', 'items': {'i1': {'d1': {'s': {'0': {'n': 'تجميع', 'by': 'w1', 'name': 'عمر', 'at': at}}}}}}, ensure_ascii=False) + "')"); fs.note('ireps/o1'); wait(A, "window.__ev('!!IREP.o1')")
    wait(A, f"window.__ev('ATT.some(x=>x.ack===\"obj\")')"); go(A); ok('the objection is first', a1 in A.eval_on_selector('.att3 [data-atopen]', 'e=>e.dataset.atopen')); T(A, f'.att3 [data-atopen="{a1}"]'); A.wait_for_timeout(500); t = txt(A)
    ok('three choices + the steps he marked that day', 'اعتماد ساعات العامل' in t and 'عدد آخر' in t and 'إبقاء قراري' in t and 'تجميع' in t and '20:40' in t, t); A.screenshot(path=D + '09-manager-objection.png', full_page=True)
    ok('the photo opens for the manager', wait(A, "(()=>{const i=document.querySelector('.athist img');return !!i&&i.naturalWidth>0})()"))
    go(A); T(A, '[data-attab=m]'); A.wait_for_timeout(200)
    if day(1)[:7] != day(0)[:7]: T(A, '[data-atm="-1"]'); A.wait_for_timeout(200)   # the first of a month: yesterday is in the month before
    ok('month: the provisional number is marked', '*' in A.inner_text('[data-atw=w1]') and (('3 ساعات' in A.inner_text('[data-atw=w1]')) if day(1)[:7] == day(2)[:7] else 'إضافية' in A.inner_text('[data-atw=w1]')), A.inner_text('[data-atw=w1]'))   # 2 h (provisional) + 1 h
    E(A, f"attGo('{a1}')"); A.wait_for_timeout(200); T(A, f'[data-atdo="ok:{a1}"]'); ok('the worker is right: 3 h', until(lambda: row(f"path='att/{a1}'")['h'] == 180 and row(f"path='att/{a1}'")['ack'] == 'fin'))
    print('— leave and absence'); go(W); T(W, '[data-atnew=leave]'); W.wait_for_timeout(150)
    W.fill('#atfd2', day(-3)); W.dispatch_event('#atfd2', 'change'); W.wait_for_timeout(150); ok('3 days', '3 أيام' in W.inner_text('#atres'), W.inner_text('#atres')); T(W, '[data-atsave]'); W.wait_for_timeout(200); ok('a leave needs a reason', W.query_selector('[data-atsave]') is not None); W.fill('#atfy', 'سفر عائلي'); W.screenshot(path=D + '10-worker-leave.png', full_page=True); T(W, '[data-atsave]')
    ok('leave asked', until(lambda: row().get('kind') == 'leave')); lv = row()['id']
    E(A, f"(()=>{{fRemote.push({{id:'f9',no:4,status:'wait',worker:'w1',deliver:'',due:'{day(-2)}',type:'',title:'x',hist:[],rev:1}});fRebuild();return 1}})()"); wait(A, f"window.__ev('ATT.some(x=>x.id===\"{lv}\")')"); go(A); E(A, f"attGo('{lv}')"); A.wait_for_timeout(200); ok('the manager sees that he has work in these days', 'عنده عمل أو توصيل' in txt(A)); T(A, f'[data-atdo="y:{lv}"]'); ok('leave approved', until(lambda: row(f"path='att/{lv}'")['status'] == 'y'))
    go(A); ok('24/12: three buttons in one row, none twice', A.evaluate("(()=>{const b=[...document.querySelectorAll('[data-atnew]')];return b.map(x=>x.dataset.atnew).join()==='abs,ot,leave'&&new Set(b.map(x=>x.offsetTop)).size===1&&document.documentElement.scrollWidth<=innerWidth})()")); A.screenshot(path='/tmp/att.png')
    A.evaluate("document.documentElement.style.setProperty('--fs','1.3')"); A.wait_for_timeout(100); A.screenshot(path='/tmp/att2.png'); A.evaluate("document.documentElement.style.removeProperty('--fs')")
    T(A, '[data-atnew=abs]'); A.wait_for_timeout(150); (A.click('[data-atfdep]'), A.wait_for_timeout(100), A.click('[data-atfw=w1]')); A.wait_for_timeout(120); ok('form: the number of the time', 'المرة رقم 1' in A.inner_text('.atwn')); T(A, '[data-attype=unexcused]'); A.wait_for_timeout(120); A.screenshot(path=D + '11-manager-absence.png', full_page=True); T(A, '[data-atsave]'); ok('absence recorded', until(lambda: row().get('kind') == 'abs' and row()['days'] == 1)); ab = row()['id']
    go(A); T(A, '[data-atnew=abs]'); (A.click('[data-atfdep]'), A.wait_for_timeout(100), A.click('[data-atfw=w1]')); A.wait_for_timeout(120); ok('form: a repetition is shown, no deduction', 'تكرار' in A.inner_text('.atwn') and 'خصم' not in A.inner_text('.atwn'), A.inner_text('.atwn')); T(A, '[data-attype=late]'); A.wait_for_timeout(120); T(A, '[data-ath="-15"]'); A.wait_for_timeout(100); T(A, '[data-atsave]'); ok('lateness: 45 minutes', until(lambda: row().get('type') == 'late' and row()['h'] == 45 and row()['pn'] == 2 and 'ded' not in row()), row()); lt = row()['id']; wait(A, f"window.__ev('ATT.some(x=>x.id===\"{lt}\")')"); E(A, f"attGo('{lt}')"); A.wait_for_timeout(200); T(A, f'[data-atact="ded:{lt}"]'); A.wait_for_timeout(150); A.fill('#atwhy', 'تكرار'); T(A, '[data-atsend]'); ok('a deduction only by hand', until(lambda: row(f"path='att/{lt}'").get('ded') is True)); A.wait_for_timeout(300); T(A, f'[data-atdo="unded:{lt}"]'); ok('and cancelled by hand', until(lambda: 'ded' not in row(f"path='att/{lt}'")))
    wait(W, f"window.__ev('ATT.some(x=>x.id===\"{ab}\")')"); go(W); ok('the worker sees it and can answer', 'غياب بدون عذر' in txt(W) and '45 دقيقة' in txt(W)); W.screenshot(path=D + '12-worker-month.png', full_page=True)
    ok('the bell opens the record', E(W, "(()=>{const n=fnotes.find(x=>x.k==='atwrn');return !!n&&ntOpen('a-'+n.aid)&&view==='att'&&ATV.p==='one'})()"))
    print('— the worker records his own absence'); go(X); T(X, '[data-atnew=abs]'); X.wait_for_timeout(150); ok('he cannot choose «بدون عذر»', not X.query_selector('[data-attype=unexcused]') and X.query_selector('[data-attype=late]')); T(X, '[data-attype=late]'); X.wait_for_timeout(150); T(X, '[data-ath="15"]'); X.wait_for_timeout(100); X.fill('#atfy', 'موعد في البنك'); X.screenshot(path=D + '17-worker-absence.png', full_page=True); T(X, '[data-atsave]'); ok('hours absent sent', until(lambda: row().get('type') == 'late' and row()['worker'] == 'w2' and row()['status'] == 'w' and row()['h'] == 75))
    go(X); T(X, '[data-atnew=abs]'); X.wait_for_timeout(150); T(X, '[data-attype=excused]'); X.wait_for_timeout(120); X.fill('#atfy', 'ظرف عائلي'); T(X, '[data-atsave]'); ok('a day of absence sent', until(lambda: row().get('type') == 'excused' and row()['worker'] == 'w2')); xs = row()['id']
    wait(A, f"window.__ev('ATT.some(x=>x.id===\"{xs}\")')"); go(A); A.screenshot(path=D + '18-manager-absence-req.png', full_page=True); T(A, f'.attd [data-atopen="{xs}"]'); A.wait_for_timeout(200); T(A, f'[data-atact="u:{xs}"]'); A.wait_for_timeout(150); A.fill('#atwhy', 'لم يخبرني'); T(A, '[data-atsend]'); ok('the manager: without excuse', until(lambda: row(f"path='att/{xs}'")['type'] == 'unexcused')); wait(X, "window.__ev('attWait()===1')"); go(X); ok('the worker sees it and can object', 'غياب بدون عذر' in txt(X) and 'اعتراض' in txt(X))
    print('— reasons of a refusal, by kind')
    go(X); T(X, '[data-atnew=leave]'); X.wait_for_timeout(150); X.fill('#atfy', 'سفر'); T(X, '[data-atsave]'); ok('leave asked', until(lambda: row().get('kind') == 'leave' and row()['worker'] == 'w2')); rl = row()['id']; wait(A, f"window.__ev('ATT.some(x=>x.id===\"{rl}\")')")
    go(A); E(A, f"attGo('{rl}')"); A.wait_for_timeout(200); T(A, f'[data-atact="n:{rl}"]'); A.wait_for_timeout(200); t = A.inner_text('.atact'); ok('leave: its own reasons, none of the overtime', 'يوجد توصيل' in t and 'عامل آخر في إجازة' in t and 'لم أطلب' not in t and 'الوقت غير' not in t, t); A.screenshot(path=D + '19-refuse-leave.png'); T(A, '[data-atno="1"]'); T(A, '[data-atsend]'); ok('refused with that reason', until(lambda: row(f"path='att/{rl}'")['status'] == 'n' and row(f"path='att/{rl}'")['hist'][-1]['why'] == 'يوجد توصيل'))
    go(X); T(X, '[data-atnew=abs]'); X.wait_for_timeout(150); T(X, '[data-attype=sick]'); X.wait_for_timeout(120); X.fill('#atfd', day(1)); X.dispatch_event('#atfd', 'change'); X.fill('#atfd2', day(1)); X.dispatch_event('#atfd2', 'change'); X.wait_for_timeout(150); T(X, '[data-atsave]'); ok('sick day sent', until(lambda: row().get('type') == 'sick')); sk = row()['id']; wait(A, f"window.__ev('ATT.some(x=>x.id===\"{sk}\")')"); go(A); E(A, f"attGo('{sk}')"); A.wait_for_timeout(200); T(A, f'[data-atact="n:{sk}"]'); A.wait_for_timeout(200); t = A.inner_text('.atact'); ok('absence: its own reasons', 'كان حاضراً' in t and 'التاريخ غير صحيح' in t and 'لم أطلب' not in t, t); T(A, '[data-atcx]')
    wait(X, f"window.__ev('(ATT.find(x=>x.id===\"{rl}\")||{{}}).status===\"n\"')"); E(X, "(()=>{prefs.lang='am';startTr();return 1})()"); go(X); X.wait_for_timeout(400); ok('the worker reads the reason in his language', 'ማድረስ አለ' in txt(X), txt(X)[:300]); E(X, "(()=>{prefs.lang='ar';startTr();return 1})()"); go(X)
    print('— month, PDF, Excel'); go(A); T(A, '[data-attab=m]'); A.wait_for_timeout(200); A.screenshot(path=D + '13-manager-month.png', full_page=True)
    E(A, "(()=>{DL={save:async f=>{window.__sv={n:f.filename,s:f.data.length};return 1}};return 1})()"); T(A, '[data-atx=xls]'); ok('Excel', wait(A, "window.__sv&&window.__sv.s>1000")); T(A, '[data-atx=pdf]'); ok('PDF opens inside the app', wait(A, "!document.querySelector('#pdfv').hidden", 15000))
    pdf = E(A, "(()=>{let s='';PV.bytes.forEach(c=>s+=String.fromCharCode(c));return btoa(s)})()"); import base64; open(D + 'month.pdf', 'wb').write(base64.b64decode(pdf)); T(A, '[data-pvx]'); A.wait_for_timeout(300); T(A, '[data-atw=w1]'); A.wait_for_timeout(200); A.screenshot(path=D + '14-manager-worker.png', full_page=True)
    print('— settings'); E(A, "(()=>{view='settings';SET_SEC='att';render();return 1})()"); A.wait_for_timeout(200); T(A, '[data-atso="-1:5"]'); A.wait_for_timeout(100); A.select_option('[data-atst="-1:5:0:1"]', '720'); A.wait_for_timeout(100); A.screenshot(path=D + '15-settings.png', full_page=True)
    T(A, '[data-atspn]'); A.wait_for_timeout(100); T(A, '[data-atss]'); ok('saved', until(lambda: (fs.j("select data from docs where path='meta/att'")[0][0]['data']['days']['5'][0][1]) == 720)); m = fs.j("select data from docs where path='meta/att'")[0][0]['data']; ok('the temporary schedule has its dates', len(m['periods']) == 1 and m['periods'][0]['from'] == day(0), m['periods']); ok('it reaches the worker', wait(W, "window.__ev('ATC&&ATC.days[5][0][1]===720')"))
    ok('phone and server count the same', all(E(A, f"(()=>{{const r=atMins('{d}',{f},{t});return r.n+'/'+r.rest}})()") == (lambda r: f"{r['n']}/{r['rest']}")(fs.j(f"select att_mins('{d}',{f},{t}) r")[0][0]['r']) for d in (day(0), day(1), day(2), day(3), '2027-02-10') for f, t in ((0, 1440), (700, 900), (1300, 1500), (1000, 1100))))
    print('— closed and opened again')
    for P, n in ((W, 'worker'), (A, 'manager')):
        P.reload(); ok('opens again: ' + n, home(P) and wait(P, "window.__ev('ATT.length>0&&!!subAtt.on')", 10000)); go(P); ok('the section too: ' + n, ('ساعاتي' if P is W else 'الحضور') in txt(P))
    ok('his button is there again', E(W, "(()=>{view='home';render();return !!document.querySelector('#tabbar [data-view=att]')})()"))
    print('— language'); E(X, "(()=>{view='account';render();return 1})()"); X.wait_for_timeout(300); X.click('[data-lgedit]'); X.wait_for_timeout(200); X.click('[data-pref="lang:am"]'); X.wait_for_timeout(700)
    AR = "[...document.querySelectorAll('#app *')].flatMap(e=>[...e.childNodes]).filter(n=>n.nodeType===3&&/[\\u0621-\\u064a]/.test(n.nodeValue)&&!n.parentNode.closest('[translate=no]')).map(n=>n.nodeValue.trim())"
    left = set()
    for lg in ('am', 'en'):
        E(X, f"(()=>{{prefs.lang='{lg}';startTr();return 1}})()")
        for v in ("ATV.p='';render()", "atNew('ot')", "atNew('leave')", "atNew('abs')"):
            E(X, f"(()=>{{view='att';{v};return 1}})()"); X.wait_for_timeout(300); left |= {(lg, x) for x in X.evaluate(AR)}
            if lg == 'am' and 'ot' in v: X.screenshot(path=D + '16-amharic.png', full_page=True)
    for lg in ('am', 'en'):
        E(W, f"(()=>{{prefs.lang='{lg}';startTr();return 1}})()"); go(W); W.wait_for_timeout(300); left |= {(lg, x) for x in W.evaluate(AR)}
        for i in (a1, a2, ab, lv): E(W, f"attGo('{i}')"); W.wait_for_timeout(250); left |= {(lg, x) for x in W.evaluate(AR)}
        E(W, f"(()=>{{ATV.act={{k:'obj',id:'{ab}',h:0,why:''}};ATV.cur='{ab}';ATV.p='one';render(true);return 1}})()"); W.wait_for_timeout(250); left |= {(lg, x) for x in W.evaluate(AR)}
    ok('no Arabic left in the worker pages (Amharic, English)', not left, sorted(left))
    for P, n in ((A, 'manager'), (W, 'worker'), (X, 'worker 2')): ok('no page errors: ' + n, not P.errs, P.errs[:3]); ok('nothing wider than the screen: ' + n, P.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    b.close()
summary()
