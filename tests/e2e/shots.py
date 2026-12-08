from base import *
build(); srv = serve(); fs = FakeSupa()
with sync_playwright() as p:
    b = launch(p)
    ca, A = device(b, fs, w=375, h=760, device_scale_factor=1)
    A.screenshot(path='/tmp/s1-login.png')
    register(A, 'المدير', '0501111111', 'secret1'); home(A)
    E(A, "(async()=>{await AUTH.createWorker({name:'حميد',phone:'0502222222',pw:'temp123'});return 1})()")
    cn, N = device(b, fs, w=375, h=760); register(N, 'عامل جديد', '0503333333', 'abcdef'); N.wait_for_timeout(800); N.screenshot(path='/tmp/s2-pending.png')
    E(A, """(()=>{const it=newSalon();it.shape='L';it.wood=Object.assign(it.wood,{A:'400',B:'300'});ensure(it);const o={...blank(),client:{nick:'الشيخ سالم',name:'',phone:'0509998877',emirate:'دبي'},items:[it]};o.status='saved';persist(o,true);return 1})()""")
    wait(A, "(AUTH.profiles||[]).length>=3", 6000)
    E(A, "(()=>{view='account';render();return 1})()"); A.wait_for_timeout(500)
    el = A.query_selector('h3:has-text("حسابات العمال")'); el.scroll_into_view_if_needed(); A.screenshot(path='/tmp/s3-workers.png')
    cw, W = device(b, fs, w=375, h=760); login(W, '0502222222', 'temp123'); home(W); wait(W, "window.__ev('orders.length===1')"); W.wait_for_timeout(500)
    W.screenshot(path='/tmp/s4-worker-home.png')
    E(W, "(()=>{curOrder=orders[0].id;view='order';render();return 1})()"); W.wait_for_timeout(500); W.screenshot(path='/tmp/s5-worker-order.png')
    b.close()
from PIL import Image
ims=[Image.open(f'/tmp/{n}.png') for n in ['s1-login','s2-pending','s3-workers','s4-worker-home','s5-worker-order']]
W=sum(i.size[0] for i in ims)+40;H=max(i.size[1] for i in ims);c=Image.new('RGB',(W,H),'gray');x=0
for i in ims:c.paste(i,(x,0));x+=i.size[0]+10
c.save('/tmp/shots.png')
