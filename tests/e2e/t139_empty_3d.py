# 02/01/2027: a salon without its cushion numbers, saved from the 3D page, keeps its order page; a decoration piece in the middle of a side can be touched, its length changed and saved
from base import *
import s3ui as U3
build(); srv = serve(); fs = FakeSupa()
SRC = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shapes3d.js')).read()
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A); W = A.wait_for_timeout
    for v in ('full', 'wood', 'foam'):
        E(A, f"(settings.salonV='{v}',1)"); o = E(A, "(()=>{const it=newSalon();it.shape='L';Object.assign(it.wood,{A:'400',B:'300'});ensure(it);const o={...blank(),client:{nick:'سالم',name:'',phone:'0509998877',emirate:'دبي'},items:[it],status:'saved'};persist(o,true);return o.id})()"); W(1000)
        E(A, f"(s3dOpen('{o}',0),1)"); W(1500)
        if v == 'foam': U3.menu(A, 'fab', 'fsl:A'); U3.press(A, 'pA:2')
        else: U3.front(A, 2)
        U3.save(A); E(A, "(S3D.kill(),1)"); E(A, f"(goOrder('{o}'),render(true),1)"); W(400); ok(f'{v}: the order page is there after saving', 'سالم' in A.inner_text('#app') and A.locator('.dtc').count() == 1 and not A.errs, A.errs[:2])
    E(A, "(settings.salonV='full',1)"); A.evaluate(SRC + ';1'); E(A, A.evaluate("k=>MOMK(k)", 'U')); W(1500); o = E(A, "orders.find(o=>o.items[0].uid==='moU').id"); E(A, f"(s3dOpen('{o}',0),1)"); W(2000)
    print('— the decoration in the middle'); k = E(A, "(S3D.PK().find(p=>p.t==='ac'&&/^dc:.*m0$/.test(p.key))||{}).key"); U3.pick(A, 'ac', k); ok('touched: its length is there', '60' in A.inner_text('#s3d .pbot') and not A.errs, (k, A.errs[:1], A.inner_text('#s3d .pbot')[:200])); U3.press(A, 'dl:1'); ok('5 more', E(A, "S3D.it.mids.A[0].w") == '65'); U3.save(A); ok('in the order', E(A, f"orders.find(o=>o.id==='{o}').items[0].mids.A[0].w") == '65')
    U3.pick(A, 'ac', k); U3.press(A, 'dl:1'); U3.undo(A); ok('taken back', E(A, "S3D.it.mids.A[0].w") == '65'); ok('no page errors', not A.errs, A.errs[:3]); b.close()
summary()
