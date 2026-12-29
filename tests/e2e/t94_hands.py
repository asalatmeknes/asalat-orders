# the voice sees the open page, fills it and presses its buttons (24f-hands.js); what saves or sends stays for his hand
from base import *
build(); srv = serve(); fs = FakeSupa(); ASK = []; TOK = {'s': 200}
def fn(r):
    q = r.request; H = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*'}
    if q.method == 'OPTIONS': return r.fulfill(status=200, headers=H)
    if q.method == 'GET': return r.fulfill(status=200, headers=H, body='{"ok":true}')
    ASK.append(json.loads(q.post_data)); r.fulfill(status=TOK['s'], headers=H, body=json.dumps({'token': 'auth_tokens/x1', 'model': 'models/m', 'paid': TOK.get('paid', False), 'spent': TOK.get('spent', 0), 'cap': 1} if TOK['s'] == 200 else {'error': TOK.get('e', 'busy')}))
WS = """(()=>{const R=window.WebSocket;window.G={out:[],n:0};window.WebSocket=function(u,p){if(!String(u).includes('generativelanguage'))return new R(u,p);const s={readyState:0,url:u,send(x){G.out.push(JSON.parse(x));if(JSON.parse(x).setup)setTimeout(()=>G.say({setupComplete:{}}),30)},close(){this.readyState=3;G.closed=1}};G.url=u;G.closed=0;
 G.say=m=>s.onmessage({data:new TextEncoder().encode(JSON.stringify(m)).buffer});G.drop=(c,r)=>s.onclose({code:c,reason:r});G.tool=(name,args)=>{const id='c'+(++G.n);G.say({toolCall:{functionCalls:[{id,name,args}]}});const m=G.out.filter(x=>x.toolResponse).map(x=>x.toolResponse.functionResponses[0]).find(x=>x.id===id);return m&&m.response};setTimeout(()=>{s.readyState=1;s.onopen()},20);return s};window.WebSocket.prototype=R.prototype;Object.assign(window.WebSocket,{CONNECTING:0,OPEN:1,CLOSING:2,CLOSED:3})})()"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'])
    ca, A = device(b, fs, permissions=['microphone']); ca.add_init_script(WS); ca.route('**/functions/v1/voice-ask*', fn)
    register(A, 'المدير', '0501111111', 'secret1'); home(A); A.reload(); home(A); wait(A, "!!document.querySelector('#vofab:not([hidden])')")
    E(A, """(async()=>{staff.depts=[{id:'d1',name:'النجارة',steps:{salon:[['تقطيع'],['تجميع']],curtain:[],other:[]}},{id:'d2',name:'الخياطة',steps:{salon:[['تفصيل']],curtain:[],other:[]}}];await DB.doc('meta/staff').set(JSON.parse(JSON.stringify(staff)));
     const mk=(n,x)=>{const o=blank();o.id='oV'+n;o.client={nick:'زبون سري '+n,name:'اسم سري',phone:'0522565633',emirate:'دبي'};o.status='saved';o.no=n;o.noFinal=true;o.ts=Date.now();const s=newSalon();s.shape='L';o.items.push(s);Object.assign(o,x||{});return o};
     for(const o of [mk(25),mk(26),mk(27,{stage:'done'})]){orders.push(o);await DB.doc('orders/'+o.id).set(JSON.parse(JSON.stringify(o)))}store('asalat-orders',orders);
     const day=k=>new Date(Date.now()+k*864e5).toISOString().slice(0,10);DEALS={oV25:{id:'oV25',c:{st:'signed',date:day(-40),days:'10',pays:[]},q:{total:7777}}};view='home';render();return 1})()"""); A.wait_for_timeout(500)
    tool = lambda n, a: A.evaluate('([n,a])=>G.tool(n,a)', [n, a]); G = lambda x: A.evaluate(x)
    TOK['paid'] = True
    E(A, "(async()=>{staff.workers=[{id:'w1',name:'عمر',dept:'d1'},{id:'w2',name:'سعيد',dept:'d2'}];await DB.doc('meta/staff').set(JSON.parse(JSON.stringify(staff)));const c={id:'cX',cno:7,nick:'أحمد',name:'أحمد العلي',phone:'0501234567',emirate:'دبي',address:'جميرا'};clients.push(c);await DB.doc('clients/cX').set(c);DEALS.oV25.c={st:'signed',date:'2026-01-01',days:'10',pays:[{a:3000,d:'2026-02-01'},{a:4777,d:'2030-01-01'}]};DEALS.oV25.rc=[{a:1000}];DEALS.oV25.q={total:7777,st:'ok',lines:[]};view='home';render();return 1})()"); A.wait_for_timeout(400)
    x = fs.sql("insert into docs(path,data) select 'deals/oV25', '" + E(A, "JSON.stringify(DEALS.oV25)").replace("'", "''") + "'::jsonb on conflict (path) do update set data=excluded.data"); assert not x[1], x
    A.click('#vofab'); wait(A, "!!document.querySelector('#lvbar[data-s=hear]')"); T = "G.out.filter(x=>x.realtimeInput&&x.realtimeInput.text).map(x=>x.realtimeInput.text).join('|')"
    N = lambda: E(A, 'orders.length'); n0 = N(); say = lambda: A.inner_text('#vosheet')
    import time as tm
    def press(a):
        A.evaluate("a=>{const id='c'+(++G.n);window.PID=id;G.say({toolCall:{functionCalls:[{id,name:'press',args:a}]}})}", a); wait(A, "!!G.out.find(x=>x.toolResponse&&x.toolResponse.functionResponses[0].id===PID)"); return A.evaluate("G.out.find(x=>x.toolResponse&&x.toolResponse.functionResponses[0].id===PID).toolResponse.functionResponses[0].response")
    find = lambda r, n: next((c for c in r['controls'] if n in (c.get('button') or c.get('field') or '')), None)
    fill = lambda r, n, v: (lambda c: tool('fill', {'id': c['id'], 'name': c.get('field') or c.get('button'), 'value': v}))(find(r, n))
    go = lambda r, n: (lambda c: press({'id': c['id'], 'name': c.get('button') or c.get('field')}))(find(r, n))
    print('— every page is seen, with its rules')
    E(A, "(orders.find(x=>x.id==='oV26').status='saved',DEALS.oV25.c.idn='784-1990-1234567-1',1)")
    for v in ['home', 'orders', 'order', 'clients', 'client', 'follows', 'att', 'visits', 'deal', 'chat', 'staff', 'stats', 'settings', 'cnc', 'trash', 'backup', 'xport', 'more']:
        E(A, "(curOrder='oV25',DLV.oid='oV27',DLV.f=null,curChat='oV25',curClient='cX',view='%s',render(),1)" % v); A.wait_for_timeout(250); r = tool('see_page', {}); free = [c.get('button') for c in r['controls'] if c.get('button') and not c.get('his_touch')]
        ok('sees ' + v, r['page'] and r['how'] and r['controls'] and '784-1990' not in json.dumps(r, ensure_ascii=False) and len(json.dumps(r, ensure_ascii=False)) < 12000, [r.get('page'), r.get('how'), len(json.dumps(r, ensure_ascii=False))]); print('     free:', ' | '.join(x[:30] for x in dict.fromkeys(free))[:700]); print('     HIS :', ' | '.join(x['button'][:26] for x in r['controls'] if x.get('his_touch'))[:400])
    print('— by hand, in the pages')
    r = tool('edit_order', {'no': 26, 'stage': 'walls'}); ok('the walls: rules and fields', 'مضاعفات 5' in r['how'] and find(r, 'الجدار A') is not None, r)
    ok('443 refused', 'مضاعفات' in fill(r, 'الجدار A', '443')['error']); r2 = fill(r, 'الجدار A', '450'); ok('the wall is written', r2.get('filled') and E(A, 'order.items[0].wood.A') == '450', r2)
    c_ = find(r, 'الجدار A'); r3 = tool('fill', {'id': c_['id'], 'name': c_['field'], 'value': '450', 'done': True}); ok('a number is said back, never silent', r3.get('value') == '450' and 'scheduling' not in r3, r3)
    r = go(r, 'التالي'); ok('«التالي»: the next stage, its own rules', 'مقاسات الزوايا' in r['how'], r['how']); r = go(r, 'التالي'); r = go(r, 'بوكس'); ok('a choice is made', E(A, "Object.values(order.items[0].etype).includes('box')"), r.get('pressed'))
    E(A, "(sstep=SLAST,render(),1)"); r = tool('see_page', {}); r = go(r, 'حفظ الصالون'); ok('saving: lit up for his hand', r.get('pressed') is False and A.locator('.hvhl').count() == 1 and E(A, 'view+edit') == 'new0', r); A.screenshot(path='/tmp/h1.png')
    r = press({'id': 999, 'name': 'زر لا وجود له'}); ok('a button that is not there: the page again', 'error' in r and r['controls'])
    E(A, "(edit=null,view='clients',render(),1)"); r = tool('see_page', {}); r2 = fill(r, 'بحث', 'أحمد'); ok('searches', r2.get('filled'), [r2, [c.get('field') for c in r['controls']]])
    E(A, "(view='order',curOrder='oV26',render(),1)"); r = tool('see_page', {}); n = fs.j("select count(*) c from docs")[0][0]['c']; ok('nothing on an order is changed without him', all(c.get('his_touch') for c in r['controls'] if (c.get('button') or '') in ('قيد التنفيذ', 'تم التنفيذ', 'تم التسليم', 'إيقاف الطلبية مؤقتاً')))
    E(A, "(view='settings',render(),1)"); r = tool('see_page', {}); ok('the reset of the settings is his', find(r, 'استعادة').get('his_touch'))
    E(A, "(view='home',render(),1)"); r = tool('open_page', {'page': 'quote', 'no': 27}); r = go(r, 'إنشاء عرض السعر'); ok('the price form opens: the pieces', 'التالي: التفاصيل' in str(r['controls']), r); r = go(r, 'الجلسة اكتب'); r = tool('see_page', {}); r2 = fill(r, 'الكمية', '4'); r = tool('see_page', {}); r2 = fill(r, 'السعر', '3200'); ok('the price is written in the window of the piece', r2.get('filled') and A.input_value('#oq_p') == '3200', r2)
    A.click('[data-oqs=ok]'); E(A, "(()=>{DLV.f.L.forEach(x=>{x.q=x.q||'1';x.p=x.p||'1'});DLV.f.st=2;render();return 1})()"); r = tool('see_page', {}); r = go(r, 'إرسال'); ok('sending the offer: his hand', r.get('pressed') is False and fs.j("select 1 from docs where path='deals/oV27'")[0] == [], r)
    E(A, "(DLV.f=null,view='home',render(),1)"); r = tool('open_page', {'page': 'attendance'}); r = go(r, 'غياب'); ok('25/12: first the department', 'اختر القسم' in str(r.get('page')), r.get('page')); E(A, "(ATV.f.pick=0,render(),1)"); r = tool('see_page', {}); ok('the absence form, seen', any('field' in c for c in r['controls']), r.get('page')); E(A, "(ATV.p='',ATV.f=null,view='home',render(),1)")
    print('— moving between the places')
    E(A, "(CNF={list:['المساند','الديكور','البوكسات','واجهة الصالون']},CNC=[{id:'j1',name:'نقش',cat:'واجهة الصالون',files:[]}],settings.mcats=[],view='home',render(),1)")
    def to(n, w, page=None):
        r = press({'id': 0, 'name': n}); A.wait_for_timeout(100); ok('«%s» → %s' % (n, w), r.get('where') == w == E(A, 'hvWhere()'), [r.get('error'), r.get('places'), r.get('where'), E(A, 'hvWhere()')]); return r
    r = to('التكايات في الإعدادات', E(A, "'الإعدادات › المقاسات والقيم الافتراضية › '+mcAll().find(c=>c.id==='arm').name")); A.screenshot(path='/tmp/n1.png')
    to('ملفات CNC البوكسات', 'ملفات CNC › البوكسات'); r = to('واجهة الصالون', 'ملفات CNC › واجهة الصالون'); ok('nothing is told of what is inside, until he asks', 'text' not in r and 'نقش' in tool('see_page', {})['text'], r); A.screenshot(path='/tmp/n2.png')
    to('مجلد البوكسات', 'ملفات CNC › البوكسات'); to('رجوع', 'ملفات CNC'); to('المتابعات', 'المتابعات'); to('السي ان سي', 'ملفات CNC'); to('مراحل العمل', 'العمال والصلاحيات › مراحل العمل'); to('العمال', 'العمال والصلاحيات › الأقسام'); to('سعيد', 'العمال والصلاحيات › سعيد'); to('الصفحة الرئيسية', 'الرئيسية'); to('الدوام', 'الإعدادات › أوقات العمل'); to('الزبائن', 'الزبائن'); to('ألوان الخشب', 'الإعدادات › المقاسات والقيم الافتراضية › ألوان الخشب'); to('رجوع', 'الإعدادات'); to('الحضور', 'الحضور')
    r = press({'id': 0, 'name': 'المساند'}); ok('two places with one name: asked which', len(r.get('places') or []) == 2 and r['where'] == 'الحضور', [r.get('error'), r.get('places'), r.get('where')])
    r = press({'id': 0, 'name': 'مجلد الشبابيك'}); ok('no such place: said, nothing moved', 'لا يوجد' in r['error'] and r['where'] == 'الحضور', r)
    press({'id': 0, 'name': 'ملفات CNC المساند'}); r = tool('open_page', {'page': 'files'}); ok('the files page opens at its start', r['where'] == 'ملفات CNC', r['where']); r = tool('lookup', {'what': 'files'}); ok('every answer says where he is', r['screen_now'] == 'ملفات CNC', r)
    E(A, "(cncNew(),1)"); r = press({'id': 0, 'name': 'المتابعات'}); ok('an open file is not lost', 'error' in r and E(A, '!!CNX.edit'), r); E(A, "(CNX.edit=null,view='home',render(),1)")
    print('— the app in English')
    E(A, "(prefs.lang='en',applyLang(),startTr(),view='settings',render(),1)"); A.wait_for_timeout(300); r = tool('see_page', {}); ok('read in Arabic, shown in English', find(r, 'أوقات العمل') is not None and E(A, "document.querySelector('#app h2').textContent!=='الإعدادات'&&prefs.lang==='en'"), [c.get('button') for c in r['controls']][:6])
    to('البوكسات في الإعدادات', 'الإعدادات › المقاسات والقيم الافتراضية › البوكسات'); E(A, "(view='client',curClient='cX',SET_SEC=null,SET_HOLD=null,render(),1)"); E(A, "(view='deal',DLV.oid='oV27',DLV.f=null,render(),1)"); A.wait_for_timeout(200); r = tool('see_page', {}); r = go(r, 'إنشاء عرض السعر'); E(A, "(()=>{DLV.f.L.forEach(x=>{x.q=x.q||'1';x.p=x.p||'1'});DLV.f.st=2;render();return 1})()"); r = tool('see_page', {}); r2 = go(r, 'إرسال'); ok('what is sent stays his touch', r2.get('pressed') is False, r2)
    E(A, "(DLV.f=null,prefs.lang='ar',applyLang(),startTr(),view='home',render(),1)"); A.wait_for_timeout(200)
    print('— pictures')
    E(A, "(view='orders',render(),document.querySelector('#app').insertAdjacentHTML('beforeend','<button id=tpk>صور تجربة</button><label id=tlb>صورة القماش<input type=file accept=image/* style=display:none></label>'),document.querySelector('#tpk').onclick=()=>setTimeout(()=>pickClientFiles('cX'),200),1)")
    r = press({'id': 0, 'name': 'صور تجربة'}); ok('a picture button pressed by voice: one big button waits', r.get('big_button') and A.locator('#lvpick').count() == 1, r)
    with A.expect_file_chooser() as fc: A.click('#lvpick')
    ok('his touch opens the pictures, the button goes', fc.value.is_multiple() and A.locator('#lvpick').count() == 0)
    r = press({'id': 0, 'name': 'صورة القماش'}); ok('the same for a picture field', r.get('big_button'), r)
    E(A, "(view='home',render(),1)")
    TOK['paid'] = False; A.click('[data-lv=end]'); A.wait_for_timeout(300); A.click('#vofab'); wait(A, "!!document.querySelector('#lvbar[data-s=hear]')"); ok('ended: the big button goes', A.locator('#lvpick').count() == 0); ok('free plan: closed', 'error' in tool('see_page', {}))
    ok('no page errors', not A.errs, A.errs); b.close()
summary()
