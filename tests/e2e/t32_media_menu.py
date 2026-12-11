from base import *
build(); srv = serve(); fs = FakeSupa()
NEW = """(async()=>{const o=blank();o.client={nick:'اب منصور',name:'',phone:'0501231288',emirate:'دبي'};const it=newSalon();it.shape='L';ensure(it);o.items.push(it);
 const cv=document.createElement('canvas');cv.width=40;cv.height=40;const b=await new Promise(r=>cv.toBlob(r,'image/jpeg'));
 o.media=[{id:'mA',kind:'image',type:'image/jpeg',size:7340032,ts:Date.now(),parts:[],title:'',to:['all'],psz:4194304},{id:'mB',kind:'image',type:'image/jpeg',size:b.size,ts:Date.now(),parts:['x'],title:'',to:['all']}];
 mediaMem.mA=b;mediaMem.mB=b;o.status='saved';o.no=29;o.noFinal=true;orders.push(o);dirty[o.id]=1;curOrder=o.id;backView='home';view='order';render();return o.id})()"""
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    oid = E(A, NEW); A.wait_for_timeout(500)
    A.click('[data-dttab=media]') if A.query_selector('[data-dttab=media]') else None; A.wait_for_timeout(300)
    print('— ⋮ menu on photos/recordings in the order view (11/12)')
    ok('each media card has a ⋮ button for the manager', A.locator('[data-mmenu]').count() == 2)
    A.click('[data-mmenu=mA]'); A.wait_for_timeout(200)
    ok('the menu: تغيير العنوان · لمن · حذف', all(x in A.inner_text('#mmbox') for x in ['تغيير العنوان', 'لمن', 'حذف']))
    A.screenshot(path='/tmp/mm_menu.png')
    A.click('[data-mmt=mA]'); A.fill('#mmin', 'شكل الطرف'); A.click('[data-mmsave=mA]'); A.wait_for_timeout(300)
    ok('title saved on the saved order', E(A, f"orders.find(o=>o.id==='{oid}').media[0].title") == 'شكل الطرف')
    A.click('[data-mmenu=mA]'); A.click('[data-mmdel=mA]'); A.wait_for_timeout(200)
    ok('delete asks first; a photo not yet uploaded says so', 'لم يكتمل رفعها' in A.inner_text('#dlg2'))
    A.screenshot(path='/tmp/mm_confirm.png')
    A.click('#dlg2 [data-dlg2=yes]'); A.wait_for_timeout(300)
    ok('deleted from the saved order; the other photo stays', E(A, f"orders.find(o=>o.id==='{oid}').media.map(m=>m.id).join()") == 'mB')
    ok('nothing left waiting to upload', not E(A, "mediaPending()"))
    E(A, "(()=>{ROLE=()=>'worker';render(true);return 1})()"); A.wait_for_timeout(200)
    ok('a worker has no ⋮ menu', A.locator('[data-mmenu]').count() == 0)
    ok('no page errors', not A.errs, A.errs)
    b.close()
summary()
