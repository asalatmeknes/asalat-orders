# 31/12: decoration in the middle of a side, the column of a wall with its box, and the choice of the 28 between two armrests
from base import *
build(); srv = serve(); fs = FakeSupa()
SH = os.environ.get('SHOT')
MK = """(()=>{const it=newSalon();it.shape='U';ensure(it);Object.assign(it.wood,{A:'660',B:'420',C:'420'});it.corners.forEach(c=>Object.assign(c,{type:'cushion',a:'100',b:'100'}));it.back={t:'4',h:'78',sides:['A']};
 endsOf(it).forEach(([a,b])=>{it.etype[a+b]='arm';it.ends[a+b]='10';(it.eshape=it.eshape||{})[a+b]='curve'});const o={...blank(),client:{nick:'أبو منصور',name:'منصور',phone:'0522565633',emirate:'دبي'},items:[it]};
 order=o;edit=0;view='new';step=1;sstep=%d;render();return 1})()"""
IT = "order.items[0]"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    def shot(n):
        if SH: A.screenshot(path=f'{SH}/{n}.png', full_page=True)
    def go(s): E(A, f'(sstep={s},render(),1)'); A.wait_for_timeout(350)
    E(A, MK % 4); A.wait_for_timeout(500)
    print('  steps', E(A, 'JSON.stringify([SST,SSTAB])'))
    ok('the question of the column stands beside the lengths', A.locator('[data-midcol]').count() == 3)
    go(6); ok('no box of a column in the menu without a column', 'السارية' not in A.inner_text('#app'), A.inner_text('#app')[:200]); shot('arms0')
    go(4); A.click('[data-midcol=A]'); A.wait_for_timeout(300); shot('wood'); go(6)
    ok('column in A: its box shows', 'بوكس السارية' in A.inner_text('#app') and E(A, f"midItems({IT}).filter(z=>z.k==='col').length") == 1)
    ok('depth 75 + 4 − 20 = 59', E(A, f"colD({IT},'A',{IT}.mids.A[0])") == 59); ok('the note says it', '59' in A.inner_text('#midnA0') and '40 × 16' in A.inner_text('#midnA0'), A.inner_text('#midnA0'))
    ok('type of its box is asked', any('السارية' in x['txt'] for x in E(A, f'armMissing({IT})')))
    A.fill('#miA0out', '2'); A.wait_for_timeout(200); ok('thin column: the box goes back to it', E(A, f"colD({IT},'A',{IT}.mids.A[0])") == 77 and 'زيادة' in A.inner_text('#midnA0'), A.inner_text('#midnA0')); A.fill('#miA0out', '20')
    bs = E(A, "abPicks('box','')[0].id"); A.click('[data-abp="m:A:0"]'); A.click(f'[data-mbs="A:0:{bs}"]'); A.wait_for_timeout(300); ok('the column keeps its width', E(A, f'{IT}.mids.A[0].w') == '40' and E(A, f'{IT}.mids.A[0].style') == bs)
    A.click('[data-adddec=B]'); A.wait_for_timeout(300); ok('decoration in B with two armrests of the shape of the end', E(A, f"JSON.stringify(midItems({IT}).filter(z=>z.side==='B').map(z=>z.k+(z.b-z.a)))") == '["arm10","dec60","arm10"]' and E(A, f'{IT}.mids.B[0].style') == 'curve')
    A.click('[data-mset="B:0:sd:e"]'); A.wait_for_timeout(250); ok('only on the right', E(A, f"midItems({IT}).filter(z=>z.side==='B').map(z=>z.k).join()") == 'dec,arm'); A.click('[data-mset="B:0:sd:b"]'); A.wait_for_timeout(250)
    A.click('[data-mset="B:0:ar:box"]'); A.wait_for_timeout(250); ok('boxes instead: type asked, 40 wide', E(A, f"midItems({IT}).filter(z=>z.side==='B').map(z=>z.b-z.a).join()") == '40,60,40' and any('ديكور' in x['txt'] for x in E(A, f'armMissing({IT})')))
    A.click('[data-mset="B:0:ar:arm"]'); A.wait_for_timeout(250); shot('arms1'); ok('nothing missing', E(A, f'armMissing({IT}).length') == 0, E(A, f'armMissing({IT})'))
    ok('back pieces stop at the column', E(A, f"backPieces({IT}).filter(q=>!q.corner).map(q=>q.len).join()") == '210,210', E(A, f"JSON.stringify(backPieces({IT}))"))
    go(7); g = E(A, f"JSON.stringify(calc({IT}).B.segs.map(g=>[g.key,g.len,g.ns]))"); print('  ', g); shot('cush0')
    o1 = E(A, "[...document.querySelectorAll('[data-opt^=\"B1:\"]')].map(x=>x.dataset.opt)"); o2 = E(A, "[...document.querySelectorAll('[data-opt^=\"B2:\"]')].map(x=>x.dataset.opt)")
    ok('between two armrests: right, left, or one large', o2 == ['B2:1:1:1', 'B2:1:1', 'B2:1:0'], o2); ok('elsewhere as before', o1 == ['B1:1:1'], o1)
    A.click('[data-opt="B2:1:1:1"]'); A.wait_for_timeout(250); ok('28 on the right', E(A, f"(g=>[g.sdS,g.sdE,g.cs].join())(calc({IT}).B.segs[1])") == '0,1,84', E(A, f"JSON.stringify(calc({IT}).B.segs[1])")); ok('one is marked', A.locator('[data-opt^="B2:"][aria-pressed=true]').count() == 1); shot('cush1')
    A.click('[data-opt="B2:1:1"]'); A.wait_for_timeout(250); ok('28 on the left', E(A, f"(g=>[g.sdS,g.sdE].join())(calc({IT}).B.segs[1])") == '1,0')
    A.click('[data-opt="B2:1:0"]'); A.wait_for_timeout(250); ok('one large, not refused', E(A, f"(g=>[g.sd,g.cs,g.bad].join())(calc({IT}).B.segs[1])") == '0,112,false')
    A.click('[data-opt="B2:1:0"]'); A.wait_for_timeout(200); ok('a second tap takes it off', E(A, f"calc({IT}).B.segs[1].cn") == 0); A.click('[data-opt="B2:1:1:1"]')
    E(A, f"(c=>{{sidesOf({IT}).forEach(k=>c[k].segs.forEach(g=>{{const y=cushSug(g)[0];if(!g.cn&&y){IT}.cush[g.key]=cushPut(g,y.n,y.s,0)}}));{IT}.color='جوزي';return 1}})(calc({IT}))"); go(9)
    iss = E(A, f'issues({IT})'); ok('no issue of the pieces', not any('وسط' in x or 'السارية' in x or 'المخدات من' in x for x in iss), iss); shot('review')
    E(A, f"({IT}.mids.B[0].pos='20',1)"); ok('off the foam: said', any('تخرج' in x for x in E(A, f'issues({IT})'))); E(A, f"({IT}.mids.B[0].pos='',1)")
    q = E(A, f"JSON.stringify(oqPcs({IT}).map(x=>[x.k,x.q]))"); print('  ', q); ok('price: 4 armrests, one middle box, the back without the column', '["arm",4]' in q and '["mid",1]' in q and '["back",6.2]' in q, q)
    print('  ', E(A, f"JSON.stringify(midItems({IT}).map(z=>z.n+' '+z.pl))"))
    dl = E(A, "Object.getOwnPropertyNames(window).length"); ok('no page errors', not A.errs, A.errs)
    if SH:
        E(A, "(orders.push(order),1)"); E(A, "(order.status='saved',order.stage='new',persist(order,true),1)"); A.wait_for_timeout(800)
        open(SH + '/item.json', 'w').write(E(A, f'JSON.stringify({IT})'))
    b.close()
summary()
