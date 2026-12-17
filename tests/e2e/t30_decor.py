from base import *
build(); srv = serve(); fs = FakeSupa()
NEW = """(()=>{const o=blank();o.client={nick:'زبون الديكور',name:'',phone:'0501231288',emirate:'دبي'};const it=newSalon();it.shape='L';ensure(it);
 Object.assign(it.wood,{A:'400',B:'300'});it.corners[0].type='table';it.corners[0].a='75';it.corners[0].b='75';ensure(it);
 it.etype.As='decor';it.dlen={As:'45'};it.dafter={As:'box'};it.ends.As='30';it.bstyle={As:'closed'};it.etype.Be='decor';it.dlen.Be='40';it.dafter.Be='none';
 o.items.push(it);o.status='saved';o.no=78;o.noFinal=true;orders.push(o);dirty[o.id]=1;curOrder=o.id;backView='home';view='order';render();return o.id})()"""
IT = "order.items[0]"
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    E(A, NEW); A.wait_for_timeout(500)
    print('— decoration space (10/12)')
    r = E(A, "(()=>{const it=orders.find(x=>x.id===curOrder).items[0],c=calc(it);return [woodEff(it,'A'),woodEff(it,'B'),c.A.mat,c.B.mat,eKind(it,'As'),eKind(it,'Be'),eW(it,'Be')].join()})()")
    ok('wood: the front panel (2) comes off a decoration end too', r.split(',')[:2] == ['398', '298'], r)
    ok('foam: − decoration space − the box after it; a space alone takes only its length', r.split(',')[2:4] == ['248', '183'], r)
    ok('the piece after the space: box at A, nothing at B', r.split(',')[4:] == ['box', 'none', '0'], r)
    ok('no missing-item warning when the space has a length', not [x for x in E(A, "issues(orders.find(x=>x.id===curOrder).items[0])") if 'ديكور' in x])
    E(A, "(()=>{orders.find(x=>x.id===curOrder).items[0].dlen.Be='';return 1})()")
    ok('a decoration space without a length is flagged', any('قطعة الديكور' in x for x in E(A, "issues(orders.find(x=>x.id===curOrder).items[0])")))
    E(A, "(()=>{orders.find(x=>x.id===curOrder).items[0].dlen.Be='40';return 1})()")
    ok('stage summary names the space and the box', E(A, "armName(orders.find(x=>x.id===curOrder).items[0],'As')") == 'قطعة ديكور + بوكس')
    r = E(A, "(async()=>{const o=orders.find(x=>x.id===curOrder);const _p=pText,T=[];pText=(P,g,s,...a)=>{T.push(String(s));return _p(P,g,s,...a)};try{await sheetPDF(o,[0],'all',{})}finally{pText=_p}return T.join('|')})()")
    ok('sheet: a piece alone keeps its own card: length × seat width', '40\u200e cm × 75\u200e cm' in r, r[:300])
    ok('sheet (17/12): piece + box = one card, each size on its own named row', 'الديكور|45\u200e cm|بوكس · بدون درج|30\u200e cm' in r and '45 + 30\u200e cm' not in r and '45\u200e cm × 75' not in r, r[-400:])
    ok('no delivery row for the space (it is part of the wood); the box has one', (lambda t: 'ديكور' not in t and 'بوكس' in t)(E(A, "delivRows(orders.find(x=>x.id===curOrder).items[0]).map(r=>r.name).join('|')")))
    ok('no page errors', not A.errs, A.errs)
    b.close()
summary()
