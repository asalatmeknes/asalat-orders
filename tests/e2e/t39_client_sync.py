from base import *
build(); srv = serve(); fs = FakeSupa()
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    E(A, """(()=>{const c=newClient({nick:'أبو علي',name:'علي',phone:'0501112233',emirate:'دبي'});
     const mk=(id,st)=>{const o=blank();o.id=id;o.clientId=c.id;o.client=snap(c);o.status=st;return o};
     const a=mk('oCS1','saved'),d=mk('oCS2','draft'),t=mk('oCS3','saved');orders.push(a,d,t);store('asalat-orders',orders);trashIt('o','oCS3');
     window.__c=c;return 1})()""")
    A.wait_for_timeout(1500)
    E(A, "(()=>{const c=clients.find(x=>x.id===__c.id)||__c;c.nick='أبو محمد';c.phone='0509998877';syncOrdersFromClient(c);return 1})()")
    A.wait_for_timeout(1800)
    ok('saved order takes the new nick and phone', E(A, "(()=>{const o=orders.find(x=>x.id==='oCS1');return o.client.nick+'|'+o.client.phone})()") == 'أبو محمد|0509998877')
    ok('draft order too', E(A, "orders.find(x=>x.id==='oCS2').client.nick") == 'أبو محمد')
    ok('order in the bin too, and stays in the bin', E(A, "(()=>{const o=trash.o.find(x=>x.id==='oCS3');return !!o&&o.client.nick==='أبو محمد'&&!orders.some(x=>x.id==='oCS3')})()"))
    r = fs.j("select data->'client'->>'nick' n from docs where path='orders/oCS1'")[0]
    ok('saved in the database', r and r[0]['n'] == 'أبو محمد', r)
    ok('no page errors', not A.errs, A.errs)
    b.close()
summary()
