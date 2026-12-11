from base import *
build(); srv = serve(); fs = FakeSupa()
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    print('— salon shape: tap selects, «التالي» moves on (11/12)')
    for sh, nxt in [('L', 2), ('O', 1), ('I', 2)]:
        E(A,"(()=>{order=blank();order.client={nick:'ز',name:'',phone:'0501231234',emirate:'دبي'};order.items.push(newSalon());step=1;edit=0;sstep=0;view='new';render();return 1})()"); A.wait_for_timeout(300)
        A.click(f'[data-shape="{sh}"]'); A.wait_for_timeout(300)
        ok(f'{sh}: tapping keeps the shape page, shape marked', E(A,"sstep")==0 and E(A,"order.items[0].shape")==sh and A.get_attribute(f'[data-shape="{sh}"]','aria-pressed')=='true')
        A.click('[data-next]'); A.wait_for_timeout(300)
        ok(f'{sh}: «التالي» → stage {nxt}', E(A,"sstep")==nxt, E(A,"sstep"))
    ok('no page errors', not A.errs, A.errs)
    b.close()
summary()
