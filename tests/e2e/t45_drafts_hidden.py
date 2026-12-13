from base import *
build(); srv = serve(); fs = FakeSupa()
MK = """(()=>{const it=newSalon();it.shape='I';it.wood.A='300';ensure(it);const o={...blank(),client:{nick:'زبون مسودة',name:'',phone:'0501231234',emirate:'دبي'},items:[it]};persist(o,true);return o.id})()"""
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    E(A, "(()=>{staff={depts:[{id:'d1',name:'النجارة'}],workers:[{id:'w1',name:'عمر',dept:'d1'}]};saveStaff();return 1})()")
    E(A, "(async()=>{await AUTH.createWorker({name:'عمر',phone:'0502222222',pw:'temp123'});return 1})()")
    fs.sql("update profiles set worker_id='w1' where name='عمر'")
    oid = E(A, MK); wait(A, "window.__ev('!Object.keys(dirty).length')", 10000)
    ok('manager: the draft is saved on the server', fs.j(f"select count(*) n from docs where path='orders/{oid}'")[0][0]['n'] == 1)
    cw, W = device(b, fs); login(W, '0502222222', 'temp123'); home(W); W.wait_for_timeout(1500)
    ok('worker: the draft does not reach his device', E(W, f"!orders.some(o=>o.id==='{oid}')") and 'زبون مسودة' not in W.inner_text('#app'))
    E(A, f"(()=>{{const o=orders.find(x=>x.id==='{oid}');o.status='saved';o.stage='new';upsertLocal(o);writeDoc('orders',o,true);return 1}})()")
    ok('after approval it reaches the worker', wait(W, f"window.__ev('orders.some(o=>o.id===\"{oid}\")')", 15000))
    ok('as «waiting»', E(W, f"ostOf(orders.find(o=>o.id==='{oid}'))") == 'new')
    ok('no page errors', not A.errs and not W.errs, (A.errs[:2], W.errs[:2])); b.close()
summary()
