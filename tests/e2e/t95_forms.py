# any form of the app, asked in the order of its page (24h-vform.js)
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
    A.click('#vofab'); wait(A, "!!document.querySelector('#lvbar[data-s=hear]')"); T = "G.out.filter(x=>x.realtimeInput&&x.realtimeInput.text).map(x=>x.realtimeInput.text).join('|')"
    def atool(n, a):
        A.evaluate("([n,a])=>{const id='c'+(++G.n);window.PID=id;G.say({toolCall:{functionCalls:[{id,name:n,args:a}]}})}", [n, a]); wait(A, "!!G.out.find(x=>x.toolResponse&&x.toolResponse.functionResponses[0].id===PID)"); return A.evaluate("G.out.find(x=>x.toolResponse&&x.toolResponse.functionResponses[0].id===PID).toolResponse.functionResponses[0].response")
    def say(v): E(A, "(GF&&(GF.qt=0),1)"); return tool('draft_answer', {'value': v})
    def skip(): E(A, "(GF&&(GF.qt=0),1)"); return tool('draft_skip', {})
    clean = lambda: E(A, "(GF=null,FV=null,ATV.p='',ATV.f=null,VSV.f=null,DLV.f=null,cedit=false,cdraft=null,cdirty=false,view='home',render(),1)")
    cnt = lambda p: fs.j("select count(*) c from docs where path like '%s/%%'" % p)[0][0]['c']
    print('— a new client'); r = atool('start_form', {'kind': 'client'}); ok('the name first', r['ask'] == 'شنو اللقب؟', r); ok('no time to answer: refused', 'لم يجب' in tool('draft_answer', {'value': 'x'}).get('error', ''))
    r = say('سالم'); r = say('سالم الحربي'); ok('then the phone', 'الهاتف' in r['ask'], r); r = say('0501112222'); r = skip(); ok('then the emirate, with the choices', 'الإمارة' in r['ask'] and 'الشارقة' in r['choices'], r); r = say('الشارقة'); ok('written', E(A, "cdraft.nick+cdraft.phone+cdraft.emirate") == 'سالم0501112222الشارقة', E(A, 'JSON.stringify(cdraft)'))
    r = tool('fill', {'id': 0, 'name': 'الاسم الكامل', 'value': 'سالم بن علي'}); ok('a field corrected, then on from there', E(A, 'cdraft.name') == 'سالم بن علي' and r.get('ask'), r); r = tool('fill', {'id': 0, 'name': 'الإمارة', 'value': 'دبي'}); ok('a choice corrected', E(A, 'cdraft.emirate') == 'دبي', r); tool('fill', {'id': 0, 'name': 'الإمارة', 'value': 'الشارقة'})
    for _ in range(3): r = skip()
    r = say('لا'); ok('the end: «حفظ» lit up, not pressed', r.get('done') and A.locator('.hvhl').count() == 1 and E(A, "clients.some(c=>c.nick==='سالم')") is False, r); A.screenshot(path='/tmp/g1.png'); A.click('.hvhl'); A.wait_for_timeout(1200); ok('saved by his hand', E(A, "clients.some(c=>c.nick==='سالم'&&c.emirate==='الشارقة')"))
    print('— an appointment'); clean(); r = atool('start_form', {'kind': 'appointment'}); ok('whose?', 'الزبون' in r['ask'], r); r = say('غير موجود'); ok('unknown client', 'لا يوجد' in r.get('error', ''), r); r = say('أحمد'); q = []
    A.screenshot(path='/tmp/g2.png')
    while not r.get('done') and len(q) < 20: q.append(r['ask']); r = say({'اليوم': 'غدا', 'الساعة': '5 العصر'}.get(r['ask'].split(':')[0], 'العين' if 'العنوان' in r['ask'] and 'نخليه' not in r['ask'] else 'برسوم' if 'رسوم' in r['ask'] else '150' if 'المبلغ' in r['ask'] else 'نعم' if 'نخليه' in r['ask'] else 'لا'))
    ok('in the order of the page', [k for k in ('الاسم الكامل', 'الإمارة', 'المنطقة', 'رقم البيت', 'رابط الموقع', 'اليوم', 'الساعة', 'رسوم الزيارة', 'المبلغ') if any(k in x for x in q)] == ['الاسم الكامل', 'الإمارة', 'المنطقة', 'رقم البيت', 'رابط الموقع', 'اليوم', 'الساعة', 'رسوم الزيارة', 'المبلغ'] and [i for i in [next(n for n, x in enumerate(q) if k in x) for k in ('الاسم الكامل', 'الإمارة', 'المنطقة', 'رقم البيت', 'رابط الموقع', 'اليوم', 'الساعة', 'رسوم الزيارة', 'المبلغ')]] == sorted([next(n for n, x in enumerate(q) if k in x) for k in ('الاسم الكامل', 'الإمارة', 'المنطقة', 'رقم البيت', 'رابط الموقع', 'اليوم', 'الساعة', 'رسوم الزيارة', 'المبلغ')]), q)
    ok('and written', E(A, "VSV.f.t+VSV.f.fee+VSV.f.paid") == '17:00150true' and cnt('visits') == 0, E(A, 'JSON.stringify(VSV.f)'))
    print('— hours and absences'); clean(); y = A.evaluate("new Date(Date.now()-864e5*(new Date(Date.now()-864e5).getDay()===1?2:1)).toLocaleDateString('en-CA',{timeZone:'Asia/Dubai'})")
    r = tool('record_overtime', {'worker': 'عمر', 'date': y, 'hours': 2}); ok('what he said is not asked again: the order is', r.get('from') == '18:00' and 'الطلبية' in r['ask'], r); r = say('26'); ok('the order chosen', E(A, 'ATV.f.oid') == 'oV26' and 'ملاحظة' in r['ask'], r); r = say('لا'); ok('then «حفظ»', r.get('done') and 'حفظ' in r['ask'], r)
    A.click('[data-atsave]'); A.wait_for_timeout(1200); ok('saved', E(A, "attAll().some(x=>x.kind==='ot'&&x.oid==='oV26'&&x.f===1080&&x.t===1200)")); clean()
    r = atool('start_form', {'kind': 'absence'}); r = say('سعيد'); ok('the kind', 'النوع' in r['ask'] and 'مرض' in r['choices'], r); r = say('مرض'); r = say(y); ok('the day written', E(A, "ATV.f.type+ATV.f.d") == 'sick' + y, r); clean()
    print('— the price'); r = atool('start_form', {'kind': 'offer', 'no': 27}); ok('the price form: what is missing, one by one', 'الكمية' in r['ask'], r); r = say('4'); ok('then its price', 'سعر متر' in r['ask'], r); r = say('3 200 درهم'); ok('written', E(A, 'DLV.f.L[0].p') == '3200', r)
    A.click('[data-dlcancel]'); A.wait_for_timeout(700); ok('he closes it: the voice is told', E(A, 'GF===null') and 'أغلق' in G(T)[-90:], G(T)[-80:]); clean()
    r = atool('start_form', {'kind': 'offer'}); ok('which order?', 'رقم الطلبية' in r['error'], r); r = atool('start_form', {'kind': 'worker'}); r = say('كريم'); r = say('الخياطة'); ok('a worker: name, department, phone; the password is his', 'الهاتف' in r['ask'] and say('0509998888').get('done') and E(A, 'STV.nw.dept') == 'd2', r)
    ok('no page errors', not A.errs, A.errs); b.close()
summary()
