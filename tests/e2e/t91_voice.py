from base import *
import base64
build(); srv = serve(); fs = FakeSupa(); REP = {}; SENT = []; READY = {'v': False}
def fn(r):
    q = r.request
    H = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*'}
    if q.method == 'OPTIONS': return r.fulfill(status=200, headers=H)
    if not READY['v']: return r.fulfill(status=404, headers=H, body='{}')
    if q.method == 'GET': return r.fulfill(status=200, headers=H, body='{"ok":true}')
    SENT.append(json.loads(q.post_data)); r.fulfill(status=REP.get('_s', 200), headers=H, body=json.dumps({k: v for k, v in REP.items() if k != '_s'}))
def rep(**k): REP.clear(); REP.update({'heard': 'جملة', 'action': 'unclear', 'no': 0, 'dept': '', 'status': '', 'text': '', 'person': False}); REP.update(k)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
    ca, A = device(b, fs, permissions=['microphone']); ca.route('**/functions/v1/voice-ask', fn)
    register(A, 'المدير', '0501111111', 'secret1'); home(A); A.wait_for_timeout(1500)
    ok('the function is not there yet: no button, the app as before', A.locator('#vofab:visible').count() == 0)
    READY['v'] = True; E(A, "voProbe().then(()=>1)"); A.wait_for_timeout(300)
    ok('ready: the floating button', A.locator('#vofab:visible').count() == 1)
    E(A, """(async()=>{staff.depts=[{id:'d1',name:'النجارة',steps:{salon:[['تقطيع'],['تجميع']],curtain:[],other:[]}},{id:'d2',name:'الخياطة',steps:{salon:[['تفصيل']],curtain:[['كي']],other:[]}}];await DB.doc('meta/staff').set(JSON.parse(JSON.stringify(staff)));
     const mk=(n,x)=>{const o=blank();o.id='oV'+n;o.client={nick:'زبون سري '+n,name:'',phone:'0522565633',emirate:'دبي'};o.status='saved';o.no=n;o.noFinal=true;o.ts=Date.now();const s=newSalon();s.shape='L';o.items.push(s);Object.assign(o,x||{});return o};
     for(const o of [mk(25),mk(26),mk(27,{stage:'done'}),mk(28)]){orders.push(o);await DB.doc('orders/'+o.id).set(JSON.parse(JSON.stringify(o)))}store('asalat-orders',orders);
     const day=k=>new Date(Date.now()+k*864e5).toISOString().slice(0,10);DEALS={oV25:{id:'oV25',c:{st:'signed',date:day(-40),days:'10',pays:[]},q:{total:0}},oV26:{id:'oV26',c:{st:'signed',date:day(-3),days:'5',pays:[]},q:{total:0}},oV27:{id:'oV27',c:{st:'signed',date:day(-40),days:'10',pays:[]},q:{total:0}}};view='home';render();return 1})()""")
    A.wait_for_timeout(600)
    def say(**k):
        rep(**k); A.evaluate("document.querySelector('#vofab').click()"); wait(A, "!!document.querySelector('[data-vo=stop]')"); A.wait_for_timeout(700)
        if A.locator('[data-vo=stop]').count(): A.click('[data-vo=stop]')
        wait(A, "!document.querySelector('[data-vo=stop]')&&!document.querySelector('.vowait')"); A.wait_for_timeout(350)
    T = lambda: A.inner_text('#vosheet')
    say(action='late_orders', heard='ما الطلبيات المتأخرة؟')
    w = base64.b64decode(SENT[-1]['audio']); ok('WAV 16 kHz mono sent', w[:4] == b'RIFF' and int.from_bytes(w[24:28], 'little') == 16000 and len(w) > 8000, len(w))
    ok('only the sound and the departments are sent', set(SENT[-1]) == {'audio', 'depts'} and SENT[-1]['depts'] == ['النجارة', 'الخياطة'], list(SENT[-1]))
    ok('late: 25 only (not the delivered 27)', 'المتأخرة: طلبية واحدة' in T() and '025' in T() and '027' not in T(), T())
    ok('orders without a contract are told', 'بدون موعد' in T(), T()); A.screenshot(path='/tmp/v1.png')
    say(action='week_orders'); ok('this week: 26', '026' in T() and '025' not in T(), T())
    say(action='open_order', no=25); ok('opens order 25', E(A, "view+curOrder") == 'orderoV25' and A.locator('#vosheet:visible').count() == 0)
    say(action='open_order', no=99); ok('unknown number', 'لا توجد طلبية برقم 99' in T())
    say(action='open_order', no=25, person=True); ok('a name was said: nothing done', 'بدل الاسم' in T())
    say(action='manual', no=26); ok('deletion / price: by hand', 'لا يتم بالصوت' in T())
    say(action='add_follow', no=26, text='تغيير المسند'); ok('follow-up waits for «تأكيد»', 'هل أحفظ' in T() and E(A, 'follows.length') == 0); A.screenshot(path='/tmp/v2.png')
    A.click('[data-vo=ok]'); A.wait_for_timeout(900); ok('saved on order 26', E(A, "follows.map(f=>f.order+f.title+f.status).join()") == 'oV26تغيير المسندwait', E(A, "follows.map(f=>f.order+f.title+f.status).join()"))
    ok('and on the server', fs.j("select 1 from docs where path like 'follows/%' and data->>'title'='تغيير المسند'")[0] != [])
    A.evaluate("document.querySelector('#toast [data-vo=undo]').click()"); A.wait_for_timeout(900); ok('undo', E(A, 'follows.length') == 0)
    say(action='dept_done', no=25, dept='النجارة', heard='الطلبية 25 انتهت من النجارة'); ok('the department and its steps are shown', 'النجارة: انتهى العمل' in T() and 'تقطيع' in T(), T()); A.screenshot(path='/tmp/v3.png')
    ok('nothing saved before «تأكيد»', fs.j("select 1 from docs where path='ireps/oV25'")[0] == [])
    A.click('[data-vo=ok]'); A.wait_for_timeout(1500)
    S = "(()=>{const o=orders.find(x=>x.id==='oV25'),i=o.items[0];return stepState(o,i,'d1').done+'|'+stepState(o,i,'d2').done+'|'+itStage(o,i)})()"
    ok('carpentry finished, sewing not, the product in progress', E(A, S) == 'true|false|work', E(A, S))
    A.evaluate("document.querySelector('#toast [data-vo=undo]').click()"); A.wait_for_timeout(1500); ok('undo: as before', E(A, S) == 'false|false|new', E(A, S))
    say(action='dept_done', no=27, dept='النجارة'); ok('a delivered order is closed', 'مقفلة' in T(), T())
    say(action='order_status', no=25, status='work'); A.wait_for_timeout(300); ok('status: the app\'s own question', 'تغيير حالة الطلبية' in A.inner_text('#v6dlg')); A.click('#v6dlg button:has-text("تأكيد")'); A.wait_for_timeout(500); ok('status changed', E(A, "ostOf(orders.find(x=>x.id==='oV25'))") == 'work')
    say(action='open_sheet', no=25); A.wait_for_timeout(600); ok('the sheet is asked for (missing information first)', E(A, "!!PV||!document.querySelector('#v6dlg').hidden"))
    E(A, "(()=>{const b=document.querySelector('#v6dlg:not([hidden]) button:last-child');b&&b.click();if(PV)pvClose();view='home';render();return 1})()"); A.wait_for_timeout(300)
    say(_s=429, error='quota'); ok('free quota reached: told plainly', 'حد الباقة المجانية' in T())
    A.click('#vosheet [data-vo=x]'); A.screenshot(path='/tmp/v0.png')
    E(A, "(()=>{view='new';render();return 1})()"); ok('hidden while an order is being written', A.locator('#vofab:visible').count() == 0)
    ok('no page errors', not A.errs, A.errs)
    ctx, W = device(b, fs, permissions=['microphone']); ctx.route('**/functions/v1/voice-ask', fn); register(W, 'عمر', '0502222222', 'secret2'); W.wait_for_timeout(500)
    uid = fs.j("select uid from profiles where role<>'manager'")[0][0]['uid']; E(A, f"AUTH.sb.rpc('admin_set_profile',{{p_uid:'{uid}',p_status:'active',p_role:'worker',p_name:'عمر',p_worker:'w1'}}).then(r=>JSON.stringify(r))"); W.reload(); W.wait_for_timeout(3000)
    ok('a worker never sees the button', W.locator('#vofab:visible').count() == 0)
    # the first render may come before the module: the app must open all the same
    src = open(OUT + '/js/app.js', encoding='utf-8').read()
    ok('render() asks for the module first', 'fabLabel();if(window.VO_READY)voSync();' in src and src.count('voSync()') >= 3)
    bad = 0
    for i in range(6): A.errs.clear(); A.reload(); bad += (not home(A)) or bool(A.errs)
    ok('opened again six times, no error', not bad, A.errs)
    wait(A, "!!document.querySelector('#vofab:not([hidden])')"); ok('the button is there at once', A.locator('#vofab:visible').count() == 1)
    b.close()
summary()
