# the live conversation, with a stand-in for Gemini's side of the line
from base import *
build(); srv = serve(); fs = FakeSupa(); ASK = []; TOK = {'s': 200}
def fn(r):
    q = r.request; H = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*'}
    if q.method == 'OPTIONS': return r.fulfill(status=200, headers=H)
    if q.method == 'GET': return r.fulfill(status=200, headers=H, body='{"ok":true}')
    ASK.append(json.loads(q.post_data)); r.fulfill(status=TOK['s'], headers=H, body=json.dumps({'token': 'auth_tokens/x1', 'model': 'models/m'} if TOK['s'] == 200 else {'error': 'busy'}))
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
    A.click('#vofab'); wait(A, "!!document.querySelector('#lvbar[data-s=hear]')"); ok('the conversation opens', True)
    ok('a ticket is asked, the departments only', set(ASK[-1]) == {'live', 'voice', 'depts'}, ASK[-1]); ok('the ticket is in the address', 'access_token=auth_tokens%2Fx1' in G('G.url'))
    A.wait_for_timeout(700); au = G("G.out.filter(x=>x.realtimeInput&&x.realtimeInput.audio).map(x=>[x.realtimeInput.audio.mimeType,atob(x.realtimeInput.audio.data).length])"); ok('the sound flows, 100 ms at 16 kHz', 4 <= len(au) <= 12 and au[0] == ['audio/pcm;rate=16000', 3200], au[:2] + [len(au)])
    ok('the round button is hidden meanwhile', A.locator('#vofab:visible').count() == 0)
    r = tool('list_orders', {'kind': 'late'}); ok('late orders', r['count'] == 1 and r['orders'][0]['no'] == 25 and r['orders_without_date'] == 1, r)
    r = tool('order_info', {'no': 25}); ok('one order', r['late'] and r['departments_left'] == ['النجارة', 'الخياطة'], r)
    r = tool('find_order', {'name': 'زبون سرى 26'}); ok('by name: found on the phone, only the number goes back', r['count'] == 1 and r['orders'][0]['no'] == 26 and 'سري' not in json.dumps(r, ensure_ascii=False), r)
    ok('unknown number', 'error' in tool('order_info', {'no': 99})); ok('something not offered is refused', 'error' in tool('delete_order', {'no': 25}))
    G("G.say({serverContent:{outputTranscription:{text:'عندك وحدة معطلة، 25'},modelTurn:{parts:[{inlineData:{mimeType:'audio/pcm;rate=24000',data:btoa('\\0'.repeat(96000))}}]}}})"); A.wait_for_timeout(200)
    ok('he speaks, with the words written', E(A, 'LV.q.length') == 1 and 'معطلة' in A.inner_text('#lvbar') and A.get_attribute('#lvbar', 'data-s') == 'say'); A.screenshot(path='/tmp/l1.png')
    G('G.say({serverContent:{interrupted:true}})'); ok('interrupted: silent at once', E(A, 'LV.q.length') == 0 and A.get_attribute('#lvbar', 'data-s') == 'hear')
    r = tool('open_order', {'no': 25}); A.wait_for_timeout(200); ok('opens the order, the talk goes on', r.get('opened') and E(A, "view+curOrder") == 'orderoV25' and A.locator('#lvbar:visible').count() == 1, r)
    r = tool('department_done', {'no': 25, 'department': 'النجارة'}); A.wait_for_timeout(200); ok('a card, nothing saved', r['saved'] is False and 'النجارة' in A.inner_text('#vosheet') and fs.j("select 1 from docs where path='ireps/oV25'")[0] == [], r); A.screenshot(path='/tmp/l2.png')
    ok('the card\'s buttons are above the bar', G("(()=>{const a=document.querySelector('#vosheet [data-vo=ok]').getBoundingClientRect(),b=document.querySelector('#lvbar').getBoundingClientRect();return a.bottom<=b.top&&document.elementFromPoint(a.x+20,a.y+15).closest('[data-vo=ok]')!==null})()"))
    T = "G.out.filter(x=>x.realtimeInput&&x.realtimeInput.text).map(x=>x.realtimeInput.text).join('|')"
    A.click('[data-vo=ok]'); A.wait_for_timeout(1500); ok('«تأكيد»: saved, and he is told', fs.j("select 1 from docs where path='ireps/oV25'")[0] != [] and 'تم الحفظ' in G(T), G(T))
    ok('said twice: refused with the reason', 'من قبل' in tool('department_done', {'no': 25, 'department': 'النجارة'}).get('error', ''))
    r = tool('add_followup', {'no': 26, 'text': 'تغيير المسند'}); A.wait_for_timeout(200); A.click('#vosheet [data-vo=x]'); ok('«إلغاء»: nothing saved, and he is told', E(A, 'follows.length') == 0 and 'لم يُحفظ شيء' in G(T))
    ok('a delivered order is closed', 'error' in tool('department_done', {'no': 27, 'department': 'النجارة'}))
    ok('nothing private was ever sent', not any(x in G('JSON.stringify(G.out)') for x in ('سري', '0522565633', '7777', 'دبي')))
    n = G("G.out.length"); A.click('[data-lv=mute]'); A.wait_for_timeout(500); n = G("G.out.length"); A.wait_for_timeout(500); ok('muted: no sound leaves', G("G.out.length") == n)
    A.click('[data-lv=end]'); A.wait_for_timeout(200); ok('ended: line closed, microphone off, button back', G('G.closed') == 1 and E(A, '!LV.st&&!LV.ws') and A.locator('#vofab:visible').count() == 1 and A.locator('#lvbar').count() == 0)
    A.click('#vofab'); wait(A, "!!document.querySelector('#lvbar[data-s=hear]')"); G("G.drop(1011,'quota exceeded')"); A.wait_for_timeout(300); ok('the free quota ends: told, closed', 'الحصة المجانية' in A.inner_text('#toast') and A.locator('#lvbar').count() == 0)
    TOK['s'] = 502; A.click('#vofab'); wait(A, "!!document.querySelector('[data-vo=stop]')"); ok('not available: the one-sentence way opens', A.locator('#lvbar').count() == 0); A.click('#vosheet [data-vo=x]')
    ok('no page errors', not A.errs, A.errs); b.close()
summary()
