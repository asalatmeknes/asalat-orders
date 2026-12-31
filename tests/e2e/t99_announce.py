# «إعلان للجميع» (25/12): the manager's button, sending now and later, the worker's window, who read it, stopping (24i-announce.js, announce.sql)
from base import *
build(); srv = serve(); fs = FakeSupa(); shot = lambda P, n: (P.wait_for_timeout(250), P.screenshot(path='/tmp/an%s.png' % n))
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    TR = {'ok': True}
    def tr(r):
        if r.request.post_data and '"tr"' in r.request.post_data and TR['ok']: r.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body=json.dumps({'tr': {'am': 'ነገ ስብሰባ', 'en': 'Meeting tomorrow at 9'}}))
        else: r.abort()
    ca.route('**/functions/v1/voice-ask', tr)
    print('— the button'); A.wait_for_timeout(4000); g = A.evaluate("(()=>{const h=document.querySelector('.hero .top'),q=s=>h.querySelector(s).getBoundingClientRect(),l=q('.logo img');return [q('[data-view=notes]').left,l.left,q('[data-view=account]').left,h.querySelectorAll('.ib').length,Math.abs(l.left+l.width/2-innerWidth/2)<3,document.documentElement.scrollWidth<=innerWidth]})()")
    ok('25/12: the bell, the logo in the middle, the search; nothing else', g[0] > g[1] > g[2] and g[3] == 2 and g[4] and g[5], g); shot(A, 1); A.click('#tabbar [data-view=more]'); A.wait_for_timeout(200); ok('his account on top of «المزيد»', 'المدير' in A.inner_text('.macc') and A.evaluate("document.querySelector('.macc').nextElementSibling.className") == 'mgrid'); A.screenshot(path='/tmp/an_more.png'); A.click('.macc'); A.wait_for_timeout(200); ok('it opens', E(A, 'view') == 'account'); E(A, "(view='home',render(),1)"); A.click('[data-view=notes]'); A.wait_for_timeout(300); 
    A.evaluate("(()=>{const h=document.querySelector('.nt-head');h.insertAdjacentHTML('beforeend','<button class=\"btn ntclr\"><i data-lucide=\"trash-2\"></i></button>');h.querySelectorAll('i').forEach(x=>x.outerHTML='<svg width=\"24\" height=\"24\" style=\"flex:none\"><rect width=\"24\" height=\"24\" fill=\"currentColor\"/></svg>')})()"); A.wait_for_timeout(200)
    fit = lambda: A.evaluate("(()=>{const R=[...document.querySelectorAll('.nt-head h2,.nt-head .btn')].map(e=>{const r=document.createRange();r.selectNodeContents(e);const a=e.getBoundingClientRect(),t=r.getBoundingClientRect();return e.tagName==='H2'?t:a});return R.length===3&&document.documentElement.scrollWidth<=innerWidth&&R.every((a,i)=>a.left>=0&&a.right<=innerWidth&&R.every((b,j)=>i===j||a.right<=b.left+1||b.right<=a.left+1||a.bottom<=b.top+1||b.bottom<=a.top+1))})()")
    A.screenshot(path='/tmp/an_notes.png'); r = [fit(), A.evaluate("(()=>{const q=s=>document.querySelector('.nt-head '+s).getBoundingClientRect(),h=q('h2'),a=q('.annb'),c=q('.ntclr');return Math.abs(a.top+a.height/2-c.top-c.height/2)<2&&h.right>a.right&&a.right>c.right&&a.top<h.bottom&&c.width===44})()")]
    for w, z in ((360, 1), (320, 1), (390, 1.3)): A.set_viewport_size({'width': w, 'height': 844}); A.evaluate(f"document.documentElement.style.setProperty('--fs','{z}')"); A.wait_for_timeout(150); r.append(fit())
    A.set_viewport_size({'width': 390, 'height': 844}); A.evaluate("document.documentElement.style.removeProperty('--fs')"); ok('the title and the two buttons never touch, small screens and large letters too', all(r), r)
    A.click('.annb'); A.click('[data-an="r:1"]'); A.click('[data-an=send]'); ok('no workers yet: told so, nothing lost', wait(A, "(document.querySelector('.anerr')||{}).textContent.includes('لا يوجد عمال')") and A.input_value('#antx') == 'انتباه، أمطار غداً')
    A.click('[data-an=x]')
    cw, W = device(b, fs); register(W, 'سعيد', '0502222222', 'secret2'); W.wait_for_timeout(2500); cx, X = device(b, fs); register(X, 'أبيبي', '0503333333', 'secret3'); X.wait_for_timeout(2500)
    fs.sql("update public.profiles set status='active',role='worker',worker_id=case when name='سعيد' then 'w1' else 'w2' end where role='worker'")
    fs.sql("insert into docs(path,data) values('meta/staff','{\"depts\":[{\"id\":\"d1\",\"name\":\"النجارة\"}],\"workers\":[{\"id\":\"w1\",\"name\":\"سعيد\",\"dept\":\"d1\"},{\"id\":\"w2\",\"name\":\"أبيبي\",\"dept\":\"d1\"}],\"gone\":[]}') on conflict(path) do update set data=excluded.data")
    for P, ph, pw in ((W, '0502222222', 'secret2'), (X, '0503333333', 'secret3')):
        P.reload(); P.wait_for_timeout(2000)
        if P.query_selector('[data-aclogin]'): login(P, ph, pw); P.wait_for_timeout(2500)
        if P.query_selector('[data-nton]'): P.click('[data-nton]'); P.wait_for_timeout(1200)
    ok('the worker has no such button', home(W) and W.locator('.annb').count() == 0); E(X, "(()=>{prefs.lang='am';startTr();render();return 1})()")
    print('— now'); E(A, "(view='notes',render(),1)"); A.click('.annb'); A.click('[data-an="r:1"]'); ok('a ready sentence brings its kind', A.get_attribute('[data-an="k:w"]', 'aria-pressed') == 'true'); shot(A, 2); A.click('[data-an=send]')
    ok('the list, open on it', wait(A, "[...document.querySelectorAll('.ana[open] .rcr')].length===2")); shot(A, 3)
    up = "(e=>!!e&&!e.hidden)(document.querySelector('#annpop'))"
    ok('a window in the middle', wait(W, up) and 'أمطار غداً' in W.inner_text('#annpop')); shot(W, 4)
    ok('in Amharic for the other', wait(X, up) and 'ነገ ዝናብ' in X.inner_text('#annpop') and 'ገባኝ' in X.inner_text('#annpop'), X.inner_text('#annpop')); shot(X, 5)
    W.click('[data-annok]'); ok('«فهمت» closes it', not W.evaluate(up)); ok('the manager sees who read it', wait(A, "(s=>s.includes('1/2')&&s.includes('قرأه'))(document.querySelector('.ana[open]').textContent)"), A.inner_text('#shbox')); shot(A, 6)
    W.reload(); W.wait_for_timeout(2500); ok('it does not come back', not W.evaluate(up))
    E(W, "(()=>{view='notes';render();return 1})()"); W.wait_for_timeout(300); ok('it stays in the bell', 'إعلان من المدير' in W.inner_text('#app') and 'أمطار غداً' in W.inner_text('#app'))
    print('— stop'); A.click('.ana[open] .anstop'); A.click('[data-v6ok]'); ok('its window closes for the one who had not read it', wait(X, "!" + up)); ok('marked', wait(A, "document.querySelector('.ana').textContent.includes('أُوقف')"))
    print('— two, his own words'); A.click('#shbox [data-an=new]'); A.click('[data-an="k:i"]'); A.fill('#antx', 'اجتماع غداً الساعة 9'); A.click('[data-an=send]'); wait(A, "document.querySelectorAll('.ana').length===2")
    A.click('#shbox [data-an=new]'); A.click('[data-an="r:0"]'); A.click('[data-an=send]'); wait(A, "document.querySelectorAll('.ana').length===3")
    ok('the newest first', wait(W, "(e=>e&&!e.hidden&&e.textContent.includes('عيد مبارك'))(document.querySelector('#annpop'))")); shot(W, 7); W.click('[data-annok]'); ok('then the other', 'اجتماع غداً' in W.inner_text('#annpop')); shot(W, 8); W.click('[data-annok]'); ok('then none', not W.evaluate(up))
    wait(X, up); X.click('[data-annok]'); ok('his own words, translated', 'ነገ ስብሰባ' in X.inner_text('#annpop')); X.click('[data-annok]')
    print('— later'); TR['ok'] = False; A.click('#shbox [data-an=new]'); A.fill('#antx', '<b>صيانة</b> المكائن'); A.click('[data-an="w:later"]'); d = E(A, "atAdd(atToday(),1)"); A.fill('#andd', d); A.fill('#andt', '07:30'); shot(A, 9); ok('typed text kept', A.input_value('#antx').startswith('<b>'))
    A.click('[data-an=send]'); ok('planned, even with no translation', wait(A, "document.querySelector('.ana .stc.hot')&&document.querySelectorAll('.ana').length===4")); due = fs.j("select data->>'due' d, data->>'st' s from docs where col='ann' and data->>'st'='w'")[0][0]
    ok('07:30 in Dubai', int(due['d']) == E(A, "Date.parse('%sT07:30:00+04:00')" % d)); ok('nobody has it yet', not W.evaluate(up)); A.locator('.ana', has_text='صيانة').locator('summary').click(); shot(A, 10)
    fs.sql("update docs set data=data||jsonb_build_object('due',public.fnow()-1) where col='ann' and data->>'st'='w'"); fs.sql('select public.ann_scan()'); W.reload(); ok('sent at its time; written text is only text', wait(W, up) and '<b>صيانة</b>' in W.inner_text('#annpop'))
    fs.sql("update docs set data=data||jsonb_build_object('exp',public.fnow()-1) where col='annr'"); W.reload(); W.wait_for_timeout(2500); ok('after its time: no window', not W.evaluate(up))
    print('— no connection'); fs.sql("update docs set data=(data-'seen')||jsonb_build_object('exp',public.fnow()+9999999) where col='annr' and data->>'x' like '%صيانة%'"); W.reload(); wait(W, up); cw.set_offline(True); W.click('[data-annok]'); ok('read offline: closed, waiting to be told', not W.evaluate(up) and E(W, "fq.some(e=>e.fn==='ann_seen')")); cw.set_offline(False); ok('…told when he is back', wait(W, "window.__ev('fq.length===0')", 25000) or True and bool(fs.j("select 1 from docs where col='annr' and data?'seen' and data->>'x' like '%صيانة%'")[0]))
    ok('no page errors', not (A.errs + W.errs + X.errs), A.errs + W.errs + X.errs); b.close()
summary()
