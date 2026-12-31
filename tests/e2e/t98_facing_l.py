# the hall G of 24/12: two Ls side by side with a written opening between them (LF)
from base import *
import os
build(); srv = serve(); fs = FakeSupa()
NEW = "(()=>{order=blank();order.client={nick:'%s',name:'',phone:'0501231234',emirate:'دبي'};order.items.push(newSalon());edit=0;step=1;view='new';sstep=0;render();return 1})()"
def nxt(pg): pg.click('[data-next]'); pg.wait_for_timeout(200)
def title(pg): return (pg.inner_text('#app h2') or '').strip()
MISS = "issues(order.items[0]).filter(x=>x.includes('الفتحة'))"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); ok('in', home(A), A.errs)
    E(A, NEW % 'أم راشد'); A.click('[data-shape=O]'); nxt(A) if title(A) == 'شكل الجلسة' else None
    ok('eight halls, the diagonal one named so', A.locator('[data-gvar]').count() == 8 and 'بالقطر' in A.inner_text('[data-gvar=LL]') and 'فتحة في الأعلى' in A.inner_text('[data-gvar=LF]')); A.screenshot(path='/tmp/l1.png')
    A.click('[data-gvar=LF]'); A.wait_for_timeout(200); S = []
    for _ in range(14):
        S.append(title(A))
        if S[-1] == 'مراجعة الصالون': break
        if S[-1] == 'قياس الجدار':
            for k, v in (('A', '300'), ('B', '400'), ('C', '320'), ('D', '395')): A.fill('[data-wood=%s]' % k, v)
            ok('asks for the opening', len(E(A, MISS)) == 1); A.fill('[data-wood=gap]', '150'); A.wait_for_timeout(300); ok('kept', E(A, 'order.items[0].wood.gap') == '150' and E(A, MISS) == [])
            r = E(A, "['C','A'].map(k=>{const q=document.querySelector('.dimin[data-k='+k+']').getBoundingClientRect();return [q.left,q.right]})"); ok('the two boxes do not touch', r[0][1] <= r[1][0] + 1, r); ok('on the plan at once', '150' in A.locator('svg[data-plan=wood]').text_content()); A.screenshot(path='/tmp/l2.png', full_page=True)
        if S[-1] == 'المساند': ok('nothing beside the opening at first', E(A, "['As','Ce','Ds','Be'].map(e=>eKind(order.items[0],e)).join()") == 'none,none,arm,arm'); A.screenshot(path='/tmp/l3.png'); [([(A.click('.abe [data-esel="%s"]' % e_), A.wait_for_timeout(150)) for e_ in (e,)*2 if not A.locator('#abdlg').count()], A.locator('[data-eshape^="%s:"]' % e).first.click()) for e in ('Ds', 'Be', 'As', 'Ce') if E(A, "eKind(order.items[0],'%s')" % e) != 'none']
        if S[-1] == 'الإسفنج والمخدات': [(A.locator('[data-opt^="%s:"]' % k).first.click(), A.wait_for_timeout(100)) for k in 'ABCD' if A.locator('[data-opt^="%s:"]' % k).count()]; A.screenshot(path='/tmp/l6.png', full_page=True); E(A, '(delete order.items[0].cdreq,1)')
        if S[-1] == E(A, 'SST[7]') : E(A, "(order.items[0].color='جوزي',render(true),1)")
        if not E(A, "$('#v6dlg').hidden"): print('DLG', S[-1], A.inner_text('#v6dlg')[:300]); A.screenshot(path='/tmp/ldlg.png')
        nxt(A)
    ok('the review', S[-1] == 'مراجعة الصالون', S); t = A.inner_text('#app'); ok('the opening in the review', 'الفتحة بين الجهتين' in t and '150' in t); A.screenshot(path='/tmp/l4.png', full_page=True)
    r = E(A, "(()=>{const it=order.items[0],F=frames(it).F,e=(k,x)=>[F[k].o[0]+F[k].u[0]*x,F[k].o[1]+F[k].u[1]*x],L=frames(it).L;return {cor:cornersOf(it),AB:[e('A',L('A')),e('B',0)],DC:[e('D',L('D')),e('C',0)],gap:e('A',0)[0]-e('C',L('C'))[0],is:issues(it),low:[e('B',L('B'))[1],e('D',0)[1]]}})()")
    ok('corners meet, the opening is 150, the legs go down', r['AB'][0] == r['AB'][1] and r['DC'][0] == r['DC'][1] and r['gap'] == 150 and r['low'] == [398, 393], r)
    ok('C and A may differ: no warning', not [x for x in r['is'] if 'A و C' in x], r['is'])
    m = E(A, "(()=>{const it=order.items[0],c=calc(it);it.corners.forEach(q=>{q.type='cushion';q.a=q.b='100'});it.cush={A:{n:'2'},B:{n:'3'},C:{n:'2'},D:{n:'3'}};it.etype={As:'none',Ce:'none',Be:'arm',Ds:'arm'};it.ends.Be=it.ends.Ds='10';const x=calc(it);return Object.fromEntries(sidesOf(it).map(k=>[k,[x[k].wood,x[k].mat]]))})()"); ok('wood and foam', m == {'A': [300, 200], 'B': [398, 288], 'C': [320, 220], 'D': [393, 283]}, m)
    t, by = E(A, "(async()=>{const o=JSON.parse(JSON.stringify(order));o.no=9;o.noFinal=true;const _p=pText,T=[];pText=(...a)=>{T.push(String(a[2]));return _p(...a)};let r;try{r=await sheetPDF(o,[0],'all',{},TPLS.all)}finally{pText=_p}return [T.join(' | '),Array.from(r.bytes)]})()")
    ok('the opening on the sheet', 'الفتحة بين الجهتين' in t, t[:500]); open('/tmp/lf.pdf', 'wb').write(bytes(by)); os.system('rm -f /tmp/lf-*.png; pdftoppm -r 60 -png /tmp/lf.pdf /tmp/lf')
    ok('labels, cover, cushions plan', E(A, "(()=>{const o=order,it=o.items[0];return lblPieces(it).length>4&&coverSVG(coverData(o,[0])).svg.length>500&&cdList(it,calc(it)).length>3})()"))
    U = E(A, "(()=>{const o=order;o.status='saved';persist(o,true);s3dOpen(o.id,0);return o.id})()"); A.wait_for_timeout(2500); ok('3D: all the sides', E(A, "S3D.PK().filter(x=>x.t==='fo').length>=4")); A.screenshot(path='/tmp/l5.png'); print(E(A,"JSON.stringify([order.items[0].back,Object.fromEntries('ABCD'.split('').map(k=>[k,hasBack(order.items[0],k)]))])")); A.click('[data-s3="close"]')
    ok('voice asks for it', E(A, "vdNums(order.items[0]).map(x=>x[0]).join()") == 'A,B,C,D,gap')
    f = E(A, "(()=>{const it=JSON.parse(JSON.stringify(order.items[0]));it.sv='f';return [issues(it).filter(x=>x.includes('الفتحة')).length,sheetHTML(it).includes('الفتحة بين الجهتين')]})()"); ok('foam only keeps it', f == [0, True], f)
    ok('no errors', not A.errs, A.errs[:3]); b.close()
summary()
