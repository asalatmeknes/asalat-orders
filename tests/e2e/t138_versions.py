# 01/01/2027: each version shows only what it works with; the turn around the salon is in the three; the carpenter sees which side goes on to the wall
from base import *
build(); srv = serve(); fs = FakeSupa(); SH = os.environ.get('SHOTS', '/tmp')
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A); W = A.wait_for_timeout
    NM = {'full': 'مكتبة الأقمشة والخشب والألوان', 'wood': 'مكتبة الخشب والألوان', 'foam': 'مكتبة الأقمشة'}
    for v in ('full', 'wood', 'foam'):
        print('—', v); E(A, f"(SET_SEC=null,SET_HOLD=null,settings.salonV='{v}',saveCompany(),1)"); W(1500); E(A, "(order=blank(),order.client={nick:'سالم',name:'',phone:'0509998877',emirate:'دبي'},edit=null,step=1,view='new',adding=true,render(),1)"); W(300)
        ok('curtains, not for the carpenter', (A.locator('#app .tile', has_text='ستائر').count() == 0) == (v == 'wood') and A.locator('#app .tile', has_text='صالون مغربي').count() == 1, A.inner_text('#app')[:300])
        E(A, "(view='more',render(),1)"); W(200); m = A.evaluate("[...document.querySelectorAll('.mtile')].map(e=>e.dataset.view)"); ok('sewing, not for the carpenter', ('sewm' in m) == (v != 'wood'), m); ok('the name of the library', A.inner_text('.mtile[data-view=lib]').strip() == NM[v], A.inner_text('.mtile[data-view=lib]'))
        A.click('.mtile[data-view=lib]'); W(300); t = A.evaluate("[...document.querySelectorAll('[data-lb^=\"tab:\"]')].map(e=>e.dataset.lb.slice(4)).join('')"); ok('its parts', t == {'full': 'cfw', 'wood': 'fw', 'foam': ''}[v] and NM[v] in A.inner_text('#app') and ('كتالوج جديد' in A.inner_text('#app')) == (v != 'wood'), (t, A.inner_text('#app')[:200]))
        E(A, "(()=>{order=blank();order.client={nick:'سالم',name:'',phone:'0509998877',emirate:'دبي'};const it=newSalon();it.shape='U';it.wood=Object.assign(it.wood,{A:'400',B:'300',C:'300'});ensure(it);it.corners[0].type='pass';it.corners[0].over='A';it.corners[1].type='pass';it.corners[1].over='A';ensure(it);order.items.push(it);edit=0;step=1;view='new';sstep=5;tab='corners';render();return 1})()"); W(400)
        R = lambda: A.evaluate("[...document.querySelectorAll('svg[data-plan] polygon,svg[data-plan] path,svg[data-plan] rect')].map(e=>e.outerHTML).join('')")
        a = R(); ok('the text of the page', ('اختر الخشب الذي' in A.inner_text('#app')) == (v == 'wood'))
        if v == 'wood':
            ok('each piece of wood has its edge', a.count('stroke="#4a3520"') == 3, a[:400]); A.screenshot(path=f'{SH}/vr_pass.png'); A.locator('#app [data-over="0:C"]').last.click(); W(300); ok('the other side goes on: the drawing changes', R() != a); A.screenshot(path=f'{SH}/vr_pass2.png')
        E(A, "(order.status='saved',save(),persist(order,true),1)"); W(1200); E(A, "(s3dOpen(order.id,0),1)"); W(2000); ok('only looked at: «إغلاق», nothing to take back', A.locator('#s3d .s3top [data-s3=close]').count() == 1 and A.locator('#s3d .s3top [data-pt=undo]').count() == 0); ok('360 in 3D', A.locator('#s3d [data-pt=tour]').is_visible()); A.click('#s3d [data-pt=tour]'); W(700); ok('it turns', A.get_attribute('#s3d [data-pt=tour]', 'aria-pressed') == 'true'); A.click('#s3d [data-pt=tour]'); W(200); A.screenshot(path=f'{SH}/vr_{v}.png'); E(A, "(S3D.kill(),1)")
    ok('no page errors', not A.errs, A.errs[:3]); b.close()
summary()
