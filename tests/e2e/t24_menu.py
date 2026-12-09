from base import *
build(); srv = serve(); fs = FakeSupa()
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    oid = E(A, """(()=>{const it=newSalon();it.shape='L';it.wood=Object.assign(it.wood,{A:'400',B:'300'});ensure(it);const o={...blank(),client:{nick:'اب منصور',name:'',phone:'0522565633',emirate:'دبي'},items:[it]};o.status='saved';persist(o,true);return o.id})()""")
    E(A, f"(()=>{{goOrder('{oid}');return 1}})()"); A.wait_for_timeout(300); A.click('[data-dtmenu]'); A.wait_for_timeout(300)
    r = E(A, "(()=>{const m=document.querySelector('.ddm').getBoundingClientRect();return [Math.round(m.left),Math.round(m.right),innerWidth,document.documentElement.scrollWidth]})()")
    ok('menu inside the screen, no sideways scroll', r[0] >= 0 and r[1] <= r[2] and r[3] <= r[2], r)
    A.screenshot(path='/tmp/ddm.png'); b.close()
summary()
