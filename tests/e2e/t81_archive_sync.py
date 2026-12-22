"""22/12: orders in two steps — the active ones first, the archive in the background from the phone's own copy (IndexedDB);
only changed archived orders are downloaded; what needs the whole list waits for it."""
from base import *
build(); srv = serve(); fs = FakeSupa()
def seed(n, act=3):
    v = []
    for i in range(n):
        o = {'id': f'sa{i:03d}', 'no': i + 1, 'noFinal': True, 'rev': 1, 'ts': 1760000000000 + i * 1000, 'status': 'saved', 'stage': 'done' if i < n - act else 'work',
             'clientId': f'c{i:03d}', 'client': {'nick': f'زبون {i}', 'name': '', 'phone': f'05010{i:05d}', 'emirate': 'دبي'}, 'items': [], 'dates': {}}
        if i < n - act: o['arc'] = o['ts'] + 5
        v.append(f"('orders/{o['id']}','orders',{lit(o)}::jsonb)")
        v.append(f"('clients/c{i:03d}','clients',{lit({'id': f'c{i:03d}', 'cno': i + 1, 'rev': 1, 'ts': o['ts'], **o['client']})}::jsonb)")   # with his client file, as real orders: otherwise the app makes the files and writes every order again
    _, e = fs.sql('insert into docs(path,col,data) values ' + ','.join(v)); assert not e, e
from fakesupa import lit
EV = lambda P, js: E(P, js)
def full(P, n, ms=20000): return wait(P, f"window.__ev('ARC_OK&&orders.length==={n}')", ms)
SLOW = "()=>{const f=window.__sb;window.__rows=[];window.__sb=async r=>{const q=JSON.parse(r);const x=await f(r);if(q.op==='query'&&q.table==='docs')window.__rows.push([JSON.stringify(q.filters),q.cols||'',(JSON.parse(x).data||[]).length]);if(window.__holdArc&&JSON.stringify(q.filters||'').includes('\"not\"')){while(window.__holdArc)await new Promise(z=>setTimeout(z,50))}return x}}"
COUNT = "f=>window.__rows.filter(x=>String(x[1]).includes('data')&&(x[0].includes('\"in\"')||x[0].includes('data->>arc'))).reduce((t,x)=>t+x[2],0)"
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A); ca.close()
    seed(153)
    ca, A = device(b, fs); login(A, '0501111111', 'secret1')
    ok('first time on a phone: all 153 orders arrive', full(A, 153), E(A, "orders.length+':'+ARC_OK"))
    ok('localStorage keeps the 3 active orders only', len(json.loads(A.evaluate("()=>localStorage['asalat-orders']"))) == 3, len(json.loads(A.evaluate("()=>localStorage['asalat-orders']"))))
    ca.add_init_script('(' + SLOW + ')();try{window.__holdArc=sessionStorage.hold==="1"}catch(e){}')
    A.reload(); ok('opened again: the whole list', full(A, 153))
    ok('…and only the 3 active orders were downloaded', A.evaluate(COUNT) == 3, A.evaluate("()=>window.__rows.map(x=>x.join('|')).join('\\n')"))
    A.evaluate("()=>{window.__m=0;new MutationObserver(l=>{window.__m+=l.filter(x=>x.addedNodes.length).length}).observe(document.querySelector('#app'),{childList:true})}")
    ok('nothing written by just opening', E(A, "Object.keys(dirty).length") == 0)
    E(A, "(async()=>{await DB.syncOrders();return 1})()"); A.wait_for_timeout(400)
    ok('archive unchanged: the page is drawn once, not twice', A.evaluate('()=>window.__m') == 1, A.evaluate('()=>window.__m'))
    print('— the archive is late')
    A.evaluate("()=>sessionStorage.hold='1'"); A.reload(); ok('active orders are usable before the archive is checked', wait(A, "window.__ev('dbReady&&!ARC_OK&&orders.length===153')", 10000), E(A, "dbReady+':'+ARC_OK+':'+orders.length"))
    E(A, "(()=>{window.__bk='wait';appSnapshot0=appSnapshot;arcWait().then(()=>window.__bk='go');return 1})()"); A.wait_for_timeout(700)
    ok('backup / export wait for the archive', A.evaluate("()=>window.__bk") == 'wait')
    A.evaluate("()=>{sessionStorage.hold='';window.__holdArc=false}"); ok('…then go on', wait(A, "window.__bk==='go'", 8000) and E(A, "appSnapshot(true).orders.length") == 153)
    print('— changes from another device')
    cb, B = device(b, fs); login(B, '0501111111', 'secret1'); full(B, 153)
    A.goto('about:blank')
    E(B, "(()=>{arcSet('sa152',true);arcSet('sa000',false);const o=JSON.parse(JSON.stringify(orders.find(x=>x.id==='sa001')));o.note='تغيّرت';saveOrderObj(o);trashIt('o','sa002');return 1})()")
    ok('sent', wait(B, "window.__ev('!Object.keys(dirty).length')", 15000)); E(B, "(()=>{hardDel('o','sa002');return 1})()"); B.wait_for_timeout(1500)
    A.goto(URL); wait(A, "window.__ev('ARC_OK')", 15000); A.wait_for_timeout(300)
    ok('archived / unarchived / edited / deleted elsewhere: all seen', E(A, "[!!orders.find(o=>o.id==='sa152').arc,!orders.find(o=>o.id==='sa000').arc,orders.find(o=>o.id==='sa001').note,orders.some(o=>o.id==='sa002')||trash.o.some(o=>o.id==='sa002'),orders.length].join()") == 'true,true,تغيّرت,false,152', E(A, "orders.length"))
    n = A.evaluate(COUNT); ok('…downloading only what changed (3 active + 2 archived)', n <= 6, n)
    print('— archive an order, then no connection')
    E(A, "(()=>{arcSet('sa151',true);return 1})()"); wait(A, "window.__ev('!Object.keys(dirty).length')", 10000); A.wait_for_timeout(500)
    ca.add_init_script("if((()=>{try{return sessionStorage.off}catch(e){}})()==='1'){Object.defineProperty(navigator,'onLine',{get:()=>false});const f=window.__sb;window.__sb=async()=>JSON.stringify({error:{message:'TypeError: Failed to fetch'}})}")
    A.evaluate("()=>sessionStorage.off='1'"); A.reload(); wait(A, "window.__ev('orders.length===152')", 10000)
    ok('offline: active and archived orders all there', E(A, "orders.length+':'+orders.filter(oArc).length") == '152:150', E(A, "orders.length+':'+orders.filter(oArc).length"))
    E(A, "(()=>{const o=JSON.parse(JSON.stringify(orders.find(x=>x.id==='sa010')));o.note='بدون إنترنت';saveOrderObj(o);return 1})()"); A.wait_for_timeout(300)
    A.reload(); A.wait_for_timeout(2500)
    ok('an archived order edited offline survives closing the app', E(A, "orders.find(o=>o.id==='sa010').note") == 'بدون إنترنت', E(A, "orders.find(o=>o.id==='sa010').note"))
    A.evaluate("()=>sessionStorage.off=''"); A.reload()
    ok('…and reaches the server', wait(A, "window.__ev('dbReady&&!Object.keys(dirty).length')", 20000) and fs.j("select data->>'note' n from docs where path='orders/sa010'")[0][0]['n'] == 'بدون إنترنت')
    print('— pages')
    full(A, 152); E(A, "(()=>{view='orders';OF.grp='arc';render();return 1})()"); A.wait_for_timeout(300)
    ok('«الأرشيف» shows them', A.locator('#olist [data-open]').count() == 150, A.locator('#olist [data-open]').count())
    E(A, "(()=>{OF.grp='all';render();return 1})()"); ok('…«الكل» does not', A.locator('#olist [data-open]').count() == 2, A.locator('#olist [data-open]').count())
    E(A, "(async()=>{await doRefresh();return 1})()"); ok('pull to refresh keeps the archive', E(A, 'orders.length') == 152)
    print('— backup and restore')
    A.reload(); wait(A, "window.__ev('dbReady&&!!ASSETS')", 10000)
    n = E(A, "(async()=>{const e=await bkMake('manual','تجربة');return e.counts.orders+':'+!!e.verified})()"); ok('a backup made right after opening has the archive', n == '152:true', n)
    E(A, "(async()=>{const o=orders.find(x=>x.id==='sa020');trashIt('o','sa020');await flushWrites();hardDel('o','sa020');return 1})()"); A.wait_for_timeout(1200); ok('one archived order lost', E(A, 'orders.length') == 151)
    E(A, "(()=>{bkRestore(bkIdx.list.find(x=>x.reason==='تجربة').id);return 1})()"); A.wait_for_timeout(500); A.click('#v6dlg [data-v6ok]'); wait(A, "window.__ev('!bkBusy&&orders.length===152')", 60000)
    A.reload(); full(A, 152); ok('restored, archive included', E(A, "orders.length+':'+!!(orders.find(o=>o.id==='sa020')||{}).arc") == '152:true' and fs.j("select count(*) n from docs where col='orders'")[0][0]['n'] == 152, E(A, 'orders.length'))
    print('— another account on the same phone')
    E(A, "(async()=>{await AUTH.createWorker({name:'عمر',phone:'0502222222',pw:'temp123'});return 1})()")
    E(A, "(()=>{staff={depts:[{id:'d1',name:'النجارة',cinfo:{phone:false,name:false}}],workers:[{id:'w1',name:'عمر',dept:'d1'}]};saveStaff();return 1})()"); A.wait_for_timeout(800); fs.sql("update profiles set worker_id='w1' where name='عمر'")
    cw, W = device(b, fs); login(W, '0502222222', 'temp123'); ok('worker: the whole list too', full(W, 152)); W.reload(); full(W, 152)
    ok('worker: client details hidden in active and archived orders', E(W, "orders.every(o=>o.client.nick==='زبون'&&!o.client.phone)"), E(W, "JSON.stringify(orders.filter(o=>o.client.phone).slice(0,2).map(o=>[o.id,o.client]))"))
    E(W, "(async()=>{await AUTH.sb.auth.signOut();return 1})()"); W.reload(); login(W, '0501111111', 'secret1'); full(W, 152)
    ok('the manager then signs in on that phone: full details', E(W, "orders.every(o=>o.client.nick!=='زبون')"), E(W, "orders.filter(o=>o.client.nick==='زبون').length"))
    errs = [e for P in (A, B, W) for e in P.errs]; ok('no page errors', not errs, errs[:3]); b.close()
summary()
