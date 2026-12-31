"""31/12: the 3D page as he uses it: corner cushions apart, a foam piece, the rug in every shape, accessories, undo, comparison, saving, the sheet, the other versions"""
import json, random
from base import *
build(); srv = serve(); fs = FakeSupa(); F = []; n = [0]; SRC = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shapes3d.js')).read()
def ok(l, c, x=''):
    n[0] += 1; print(('  ✓ ' if c else '  ✗ ') + l, '' if c else x); c or F.append(l)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A); W = A.wait_for_timeout; A.evaluate(SRC + ';1')
    J = lambda c: json.loads(E(A, f"JSON.stringify({c})") or 'null')
    def mk(k): E(A, A.evaluate("k=>MOMK(k)", k)); W(1500); E(A, "(window.oid=orders.find(o=>o.items[0].uid==='mo%s').id,1)" % k)
    IT = "orders.find(o=>o.id===window.oid).items[0]"; pt = lambda s: (A.click(f'#s3d [data-pt="{s}"]'), W(250)); s3 = lambda s: (A.click(f'#s3d [data-s3="{s}"]'), W(250)); has = lambda s: A.locator('#s3d ' + s).count() > 0
    pick = lambda t, k: (E(A, f"(S3D.pick('{t}',{json.dumps(k)}),1)"), W(500)); reopen = lambda: (E(A, "(S3D&&S3D.kill(),s3dOpen(window.oid,0),1)"), W(1500))
    print('— corner cushions'); mk('U')
    P0 = J(f"cdPieces({IT},calc({IT}))"); pick('cu', 'k@0:0'); A.locator('#s3d [data-pt^="mf:"]').nth(1).click(); W(200); pt('mf:A'); A.locator('#s3d [data-pt^="mo:"]').nth(1).click(); W(200); d1 = J("S3D.it.cdes.ov")
    ok('one cushion only', list(d1) == ['k@0:0'], d1); pick('co', 0); s3('cf:B'); x = J("S3D.it.cdes"); ok('the foam changes, its cushion stays', x['cf']['0'] == 'B' and x['ov']['k@0:0'] == d1['k@0:0'], x)
    pick('co', 1); s3('cf:A'); x = J("S3D.it.cdes"); ok('untouched cushions keep the fabric they had', all(k in x['ov'] for k in ('k@1:0', 'k@1:1')) and x['cf']['1'] == 'A', x)
    pt('cfa'); x = J("S3D.it.cdes"); ok('«نفس الثوب للمخدات»', not any(k.startswith('k@1') for k in x['ov']), x)
    pick('cu', 'k@1:1'); pt('one:0'); pt('mf:B'); x = J("S3D.it.cdes"); ok('all the corner cushions, not the others', sorted(k for k in x['ov']) == ['k@0:0', 'k@1:0', 'k@1:1'], x)
    print('— a foam piece'); pick('fo', 'C'); s3('mad:B'); pt('fob:B'); x = J("S3D.it.cdes"); ok('no مضمة of the same fabric', x['sf'] == {'C': 'B'} and not x['mad'], x); s3('mad:A'); pt('fob:A'); x = J("S3D.it.cdes"); ok('…nor after a change', x['sf'] == {'C': 'A'} and not x['mad'], x); s3('mad:B')
    print('— the rug, the heights, the armrest, the accessories'); E(A, "(S3D.pick(),1)"); W(600); pt('more'); pt('mm:rug'); pt('rgw:1'); pt('rgl:1'); pt('mm:hgt'); pt('fh:1'); pt('mm:arm'); pt('aw:1'); pt('mm:acc'); pt('at:co'); W(500); pt('ax:co:fes'); pt('at:tb'); W(500); pt('ax:tb:tea'); pt('at:lamp'); pt('ax:lamp:3'); W(300); s = J("[S3D.it.front,S3D.it.ends,S3D.it.s3acc,S3D.RG.w,S3D.RG.l]"); ok('all taken', s[0] == '18' and '11' in s[1].values() and s[2]['cb'] == 'fes' and s[2]['lamp'] == 3 and s[3] > 0, s)
    BX = J("S3D.PK().filter(p=>p.t==='ac'&&p.key.startsWith('co:')).map(p=>p.key)"); ok('the triangular box and the box at the end', len(BX) == 2, BX); E(A, "(S3D.pick('ac','%s'),1)" % BX[-1]); W(500); ok('one box alone', has(f'[data-pt="ax:{BX[-1]}:flw"]'), BX); pt(f'ax:{BX[-1]}:flw'); ok('kept for that box', J("S3D.it.s3acc")['o'] == {BX[-1]: 'flw'}, J("S3D.it.s3acc"))
    E(A, "(S3D.pick(),1)"); W(500); full = J("S3D.it"); pt('undo'); W(600)
    if A.is_visible('#v6dlg'): A.click('#v6dlg [data-v6ok]'); W(600)
    x = J("S3D?S3D.it:null"); ok('undo takes everything back', x and not x['cdes'].get('sf') and not x['cdes']['ov'] and x['front'] != '18' and not (x.get('s3acc') or {}).get('cb') and J("[S3D.RG.w,S3D.RG.l]") == [0, 0], x and [x['cdes'], x['front'], x.get('s3acc'), J("[S3D.RG.w,S3D.RG.l]")])
    print('— comparison'); reopen(); pt('keep'); W(700); pick('fo', 'C'); pt('fob:A'); pick('cu', 'k@0:0'); pt('mf:B'); E(A, "(S3D.pick(),1)"); W(400); pt('more'); pt('mm:rug'); pt('rgw:1'); pt('mm:acc'); pt('at:co'); W(400); pt('ax:co:fes'); pt('more'); pt('keep'); W(700); two = J("[S3D.it.cdes.sf,S3D.it.cdes.ov,S3D.RG.w,S3D.it.s3acc]"); pt('v:0'); W(500); one = J("[S3D.it.cdes.sf||null,S3D.it.cdes.ov,S3D.RG.w,(S3D.it.s3acc||{}).cb||'']"); ok('the first one is back as it was', one == [None, {}, 0, ''], one); pt('v:1'); W(500); ok('and the second', J("[S3D.it.cdes.sf,S3D.it.cdes.ov,S3D.RG.w,S3D.it.s3acc]") == two, (two, J("[S3D.it.cdes.sf,S3D.it.cdes.ov,S3D.RG.w,S3D.it.s3acc]")))
    pt('save'); W(1500); s = J(IT); ok('saved with both', len(s.get('looks', [])) == 2 and s['cdes'].get('sf') == {'C': 'A'} and s['s3acc'].get('cb') == 'fes' and s['s3c']['rug']['w'] == two[2], [s.get('cdes'), s.get('s3acc'), s.get('s3c')]); reopen(); ok('the same when it is opened again, nothing to save', J("[S3D.it.cdes.sf,S3D.it.cdes.ov,S3D.RG.w,S3D.it.s3acc]") == two and not has('[data-pt=undo]'))
    print('— the sheet'); P1 = J(f"cdPieces({IT},calc({IT}))"); face = lambda P: sorted((q['f'], q['cut']) for q in P if q['name'] == 'وجه مخدة زاوية'); ok('the corner cushion is cut as it is seen', face(P0) != face(P1) and any(f == 'B' for f, _ in face(P1)), (face(P0), face(P1))); ok('as many backs as before', sum(q['name'] == 'ظهر' for q in P0) == sum(q['name'] == 'ظهر' for q in P1))
    q = lambda P, nm: [(x['f'], x['cut'], x['h']) for x in P if x['name'] == nm]; g = J(f"calc({IT}).C.segs.find(g=>g.key==='C')"); L_ = g.get('len') or g['b'] - g['a']
    ok('a whole foam piece: 120 wide, its length and the seam', ('A', L_ + 2, 120) in q(P1, 'إسفنج الجلسة') and all(x[0] == 'C' for x in q(P0, 'إسفنج الجلسة')), (q(P1, 'إسفنج الجلسة'), L_))
    ns = J(f"(()=>{{const it={IT},c=calc(it);return sidesOf(it).flatMap(k=>c[k]&&c[k].wood?c[k].segs:[]).map(g=>g.len||g.b-g.a)}})()"); ok('every foam piece has a plain back and two plain ends', sorted(q(P1, 'ظهر السداري')) == sorted(('C', x + 2, 29) for x in ns) and q(P1, 'جنب السداري') == [('C', 77, 29)] * 2 * len(ns), (q(P1, 'ظهر السداري'), ns))
    P2 = J(f"(()=>{{const it=JSON.parse(JSON.stringify({IT}));it.cdes.mad={{C:'B'}};return cdPieces(it,calc(it))}})()"); a = [x for x in q(P2, 'إسفنج الجلسة') if x[0] == 'A']; m = q(P2, 'مضمة'); ok('a مضمة is sewn between the two parts of the piece', len(a) == 2 and m == [('B', 122, 120)] and abs(sum(x[1] - 2 for x in a) + 120 - (g['b'] - g['a'])) < .01, (a, m))
    P3 = J(f"(()=>{{const it=JSON.parse(JSON.stringify({IT})),c=calc(it);it.cdes.sf={{}};it.cdes.mad={{A:'B'}};cdList(it,c).forEach((q,i)=>{{it.cdes.ov[q.key]='m4';it.cdes.ext=it.cdes.ext||{{}};it.cdes.ext[q.key]=1}});return cdPieces(it,c)}})()")
    tot = sum(x[1] - 2 for nm in ('إسفنج الجلسة', 'مضمة', 'امتداد على الإسفنج') for x in q(P3, nm)); ok('extensions, مضمة and plain parts fill the foam exactly', len(q(P3, 'امتداد على الإسفنج')) > 1 and abs(tot - sum(ns)) < .1, (tot, sum(ns)))
    ln = J("(()=>{const p=cdLanes([{cut:232,h:120,name:'إسفنج الجلسة',f:'C'},{cut:42,h:120,name:'إسفنج الجلسة',f:'C'}],140),q=cdLanes([{cut:122,h:120,name:'مضمة',f:'A'},{cut:240,h:120,name:'إسفنج الجلسة',f:'A'}],140);return[p.placed.map(r=>[r.a,r.b]).sort((a,b)=>b[0]-a[0]),p.warn,q.placed.map(r=>[r.a,r.b]).sort((a,b)=>b[0]-a[0]),q.warn]})()"); ok('plain along the roll; a design keeps its head like the cushion, while the width allows it', ln == [[[232, 120], [42, 120]], 0, [[240, 120], [120, 122]], 0], ln)
    cards = J(f"(()=>{{const it={IT},c=calc(it),K=cdSeatCards(it,c);return[K.reduce((t,x)=>t+x.n,0),cdSeat(it,c).length,K.map(x=>cdSeatSVG(it,x,false)).join('')]}})()"); ok('a picture for every seat', cards[0] == cards[1] > 0 and 'NaN' not in cards[2], cards[:2])
    cc = J("(()=>{const B=[],near=[];for(const t of[true,false])for(const a of[80,90,100,110,125])for(const D of[70,75])for(const W of[140,150]){const p=ccPlan(t,a,D,27,W),P=[...p.put.map(q=>q.P),...p.T];if(P.some((x,i)=>P.some((y,j)=>j>i&&ccHit(x,y)))||P.some(q=>q.some(z=>z[1]<-.1||z[1]>W+.1||z[0]>p.len+.1))||(p.ov&&p.T.length!==2)||(t&&Math.abs(p.L-120)>.01)||/NaN/.test(ccSVG({},{p,f:'A',n:1},false)))B.push([t,a,D,W]);if(a===100&&D===75&&W===140)near.push(Math.ceil(p.len-.01),p.l,p.put.every(q=>q.P.every(z=>z[0]>p.wy)))}return[B,near]})()")
    ok('the corner: its pieces never lie on each other, 120 with the front and the extra', not cc[0], cc[0][:3]); ok('ج and د out of the waste beside ب, the cloth not longer, the large triangles left whole', cc[1] == [120, 63, True, 170, 63, True], cc[1])
    cp = J(f"cdPieces({IT},calc({IT}))"); nc = J(f"ccList({IT},calc({IT})).length"); ok('the corners are on the sheet: one block on the cloth, أ + ب, the plain back', nc > 0 and sum(bool(x.get('set')) for x in cp) == nc and len(q(cp, 'زاوية أ + ب')) == nc and all(x[0] == 'C' and x[2] == 29 for x in q(cp, 'ظهر الزاوية')) and len(q(cp, 'ظهر الزاوية')) == nc, (nc, q(cp, 'ظهر الزاوية')))
    svg = E(A, f"cdPlanSVG({IT},calc({IT}),true)"); ok('the plan of the sheet is drawn', svg.startswith('<svg') and 'NaN' not in svg)
    print('— the rug in every shape'); random.seed(5)
    for k in ['U', 'L', 'I', 'B', 'M', 'LF', 'P', 'R', 'X']:
        mk(k); bad = []
        for i in range(26):
            w, l = (0, 0) if i == 0 else (random.randrange(80, 900, 10), random.randrange(80, 900, 10)); s_ = random.choice([0, 1] + ([2] if k in 'PR' else [])) if i else J('S3D.RG.s'); l = w if s_ else l
            q = J(f"(S3D.RG.s={s_},S3D.RG.w={w},S3D.RG.l={l},S3D.re(),[S3D.rugI(),S3D.rug()])"); g, r = q
            if any(v is None for v in list(g.values()) + r) or g['u'] < -.01 or g['u'] > 75.6 or g['o'] < -.01 or r[2] <= 0 or r[3] <= 0: bad.append((w, l, s_, g, r))
            elif i and not g.get('max') and not (k in 'PRX' and not s_) and (r[2] < min(w, g['wal'][0]) - 1 or (not s_ and r[3] < min(l, g['wal'][1]) - 1)): bad.append(('smaller than asked', w, l, s_, g, r))
        ok(f'{k}: 26 sizes', not bad, bad[:2])
    print('— the buttons of «تخصيص» in every version'); mk('U')
    for v, want in (('', 10), ('w', 4), ('f', 5)):
        E(A, "(()=>{const o=JSON.parse(JSON.stringify(orders.find(o=>o.id===window.oid)));%s;S3D.kill();S3D=s3dRun(o,0,false);return 1})()" % (f"o.items[0].sv='{v}'" if v else '0')); W(900); pt('more'); K = A.evaluate("[...document.querySelectorAll('#s3d .mo button')].map(b=>b.dataset.pt?'[data-pt=\"'+b.dataset.pt+'\"]':'[data-s3=\"'+b.dataset.s3+'\"]')"); lost = []
        for q in K:
            A.click('#s3d .mo ' + q); W(250); lost += [] if has('.mo') and len(A.errs) == 0 else [q]
        ok(f'{v or "كامل"}: {len(K)} buttons, the row stays', len(K) == want and not lost, (K, lost, A.errs[:2]))
    print('— the keyboard keys and the size of the screen'); E(A, "(S3D.kill(),s3dOpen(window.oid,0),1)"); W(1200); pt('more'); pt('mm:rug'); A.keyboard.press('Escape'); W(400); ok('Esc closes the list first', has('.s3top') and not has('.mo')); 
    for w, h in ((320, 568), (360, 640), (768, 1024), (1280, 720)):
        A.set_viewport_size({'width': w, 'height': h}); W(700); r = A.evaluate("(()=>{const R=s=>[...document.querySelectorAll('#s3d '+s)].filter(b=>b.offsetParent).map(b=>b.getBoundingClientRect()),L=R('.pcol .pc'),C=R('.s3cams button'),f=R('.s3fsc button')[0],t=document.querySelector('#s3d .s3top');return{same:L.length===C.length&&L.every((a,i)=>Math.abs(a.y-C[i].y)<1&&Math.abs(a.width-C[i].width)<1),in:[...L,...C,f].every(a=>a.x>=0&&a.right<=innerWidth&&a.y>=0&&a.bottom<=innerHeight),mid:Math.abs(f.x+f.width/2-innerWidth/2)<2,over:C[C.length-1].bottom<f.y,top:t.scrollWidth<=t.clientWidth}})()"); ok(f'{w}×{h}', all(r.values()), r)
    A.set_viewport_size({'width': 390, 'height': 844}); ok('no page errors', not A.errs, A.errs[:3]); b.close()
print(n[0] - len(F), 'passed,', len(F), 'failed', F)
