# 30/12: a salon of a special shape (26d-odd.js): drawn by finger or read from a photo, then the stages, the plans, the sheet, foam, labels, delivery
from base import *
build(); srv = serve(); fs = FakeSupa(); SH = os.environ.get('ASL_SHOTS', '/tmp/odd'); os.makedirs(SH, exist_ok=True); n = [0]
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); ok('in', home(A), A.errs); A.set_viewport_size({'width': 390, 'height': 760}); PE = []; A.on('pageerror', lambda e: PE.append(str(e)[:300])); W = A.wait_for_timeout
    def shot(k): A.screenshot(path=f'{SH}/{k}.png')
    def new(): E(A, "(()=>{order=blank();order.client={nick:'زبون الشكل الخاص',name:'',phone:'0501231299',emirate:'دبي'};order.items.push(newSalon());edit=0;step=1;view='new';sstep=0;render();return 1})()"); W(200)
    c = lambda s: (A.click(s), W(120)); T = lambda s: A.inner_text(s); it = lambda s='': E(A, 'order.items[0]' + s); m = A.mouse
    def draw(P):
        for a, z in zip(P, P[1:]): m.move(*a); m.down(); m.move(*z, steps=4); W(40); m.up(); W(40)
    off = 58
    SK = [(230, 55), (110, 55), (110, 100), (87, 100), (87, 290), (270, 290)]; SK = [(x, y + off) for x, y in SK]
    new(); ok('the tile is there', A.query_selector('[data-oddgo]') is not None and 'شكل خاص' in T('#app')); shot('tile'); c('[data-oddgo]'); shot('open')
    ok('opens empty: nothing to save', A.is_disabled('#od_ok') and it('.shape') == '')
    c('#oddpg [data-m=draw]'); draw(SK); c('#oddpg [data-a=dok]'); ok('drawn: 5 walls with letters', 'الضلع A' in T('#oddpg') and E(A, "ODX.S.W.length") == 5, T('#od_b'))
    for v in (270, 90, 40, 460, 450): A.fill('#oddpg .wl.on input', str(v)); c('#oddpg [data-a=qn]')
    ok('then the ends and the corner', 'المسند في الأطراف' in T('#od_b') and 'الزاوية بين الضلع D والضلع E' in T('#od_b'), T('#od_b')); shot('measured')
    c('#oddpg [data-arm="0"]'); c('#oddpg [data-arm="1"]'); A.click('#oddpg [data-cq$=":tr"]'); W(150); A.click('#od_b [data-t=fr]'); W(200); shot('front'); ok('straight front, what is left beside the step', '35 سم عند الكسرة' in T('#od_b'), T('#od_b'))
    c('#oddpg #od_tb [data-t=cut]'); shot('cut'); c('#od_v3'); W(200); shot('3d'); c('#od_v3'); c('#od_ok'); ok('back in the order', A.is_hidden('#oddpg') and it('.shape') == 'X' and it('.wood') == {'A': '270', 'B': '90', 'C': '40', 'D': '460', 'E': '450'}, it())
    ok('ends', it('.xe') == [['A', 's'], ['E', 'e']] and E(A, "eKind(order.items[0],'As')+eKind(order.items[0],'Ee')") == 'armarm'); shot('stage1')
    P = E(A, "ODX.pcs(order.items[0]).map(p=>[p.k,p.nm,p.rect,p.a,p.b])"); ok('foam: 4 pieces, 75 wide, and the triangle', [x[0] for x in P].count('f') == 4 and P[0][3:] == [258, 75] and P[2][3:] == [100, 100] and any(x[0] == 'b' for x in P), P)
    seen = []
    for k in range(14):
        h = T('#app h2').split('\n')[0]; seen.append(h); shot(f's{k}')
        if E(A, 'sstep') == 6:
            for e in A.query_selector_all('.earm .armpic'): pass
            for i in range(2): [(A.locator('.abe button').nth(i).click(), W(150)) for _ in range(2) if not A.locator('#abdlg').count()]; A.click('#abdlg .armpic'); W(150)
        if E(A, 'sstep') == 7:
            for cid in [e.get_attribute('id') for e in A.query_selector_all('.cseg')]:
                q = A.query_selector('#%s .cops button' % cid)
                if q and not A.query_selector('#%s .cops [aria-pressed=true]' % cid): q.click(); W(120)
            shot('cush')
        if E(A, 'sstep') == 8:
            A.query_selector_all('[data-cdcu]')[0].click(); W(150); A.click('[data-cdfb="A"]'); W(150); A.click('[data-cdrest]') if A.query_selector('[data-cdrest]') else None; W(150); A.click('.tbsheet [data-cdx].btn'); W(150); shot('designs')
        if E(A, 'sstep') == 12: break
        A.click('.wnav [data-next]'); W(250)
        if not A.is_hidden('#v6dlg') and A.query_selector('#v6dlg [data-v6no]'): shot(f'ask{k}'); print('    asked:', T('#v6dlg')[:120]); A.click('#v6dlg [data-v6ok]'); W(250)
    print('   ', seen); IS = E(A, 'issues(order.items[0])'); ok('nothing about the shape is missing', not [x for x in IS if 'لون' not in x and 'قماش' not in x], IS)
    ok('cushions: one on a short stretch', E(A, "calc(order.items[0]).C.segs.map(g=>[g.len,g.cn])") == [[40, 1]], E(A, "Object.entries(calc(order.items[0])).map(([k,o])=>[k,o.segs.map(g=>[g.key,g.a,g.b,g.cn,g.cs])])"))
    ok('its corner has one slanted cushion', E(A, "cdCorners(order.items[0]).map(z=>[z.type,z.cush.length])") == [['tri', 1]], E(A, "cdCorners(order.items[0])")); A.evaluate("window.scrollTo(0,0)"); shot('review')
    for d in ('all', 'dp:carp', 'dp:sew', 'dp:paint'):
        r = A.evaluate("async d=>{const o=await window.__ev(`(async()=>{const o=JSON.parse(JSON.stringify(order));o.no=5;const _p=pText,T=[];pText=(...a)=>{T.push(String(a[2]));return _p(...a)};let r;try{r=await sheetPDF(o,[0],'${d}',{})}finally{pText=_p}const u=r instanceof Blob?new Uint8Array(await r.arrayBuffer()):r&&r.bytes||r;let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return [T.join(' | '),btoa(s)]})()`);return o}", d)
        import base64; open(f"{SH}/sheet_{d.replace(':', '_')}.pdf", 'wb').write(base64.b64decode(r[1])); ok('sheet ' + d, len(r[1]) > 5000, r[0][:300]); print('   ', r[0][:700]) if d == 'all' else None
    ok('labels', E(A, "lblPieces(order.items[0]).filter(x=>x.g==='s').length") == 4 and E(A, "lblPieces(order.items[0]).filter(x=>x.g==='w').length") >= 5, E(A, "lblPieces(order.items[0]).map(x=>x.name+' '+x.sub)"))
    ok('delivery and finishing lists', all('خشب' in json.dumps(E(A, q), ensure_ascii=False) for q in ("finRows(order.items[0],'carp')",)) and 'إسفنج 1' in json.dumps(E(A, "finRows(order.items[0],'sew')"), ensure_ascii=False), E(A, "finRows(order.items[0],'sew')"))
    ok('the salon length counts in the statistics', E(A, "seatLen(order.items[0])") > 900); ok('line', 'شكل خاص' in E(A, 'line(order.items[0])'), E(A, 'line(order.items[0])'))
    # change it again: the armrest kinds and the cushions of unchanged walls stay
    E(A, "(()=>{order.items[0].etype.As='box';order.items[0].ends.As='40';sstep=4;render();return 1})()"); W(200); shot('walls'); c('[data-oddgo]'); shot('again'); ok('opened with what was there', E(A, "ODX.S.arm[0]") == 42 and not A.is_disabled('#od_ok')); c('#od_ok'); ok('the box stays', it('.etype.As') == 'box' and it('.ends.As') == '40')
    c('[data-oddgo]'); c('#od_cx'); ok('leaving without a change asks nothing', A.is_hidden('#oddpg') and A.is_hidden('#v6dlg'))
    # two sofas apart
    new(); c('[data-oddgo]'); c('#oddpg [data-m=draw]'); draw([(90, 128), (90, 328)]); c('#oddpg [data-a=dok]'); A.fill('#oddpg .wl.on input', '300'); c('#oddpg [data-a=qn]'); c('#oddpg [data-a=padd]'); draw([(280, 138), (280, 308)]); c('#oddpg [data-a=dok]'); A.fill('#oddpg .wl.on input', '350'); c('#oddpg [data-a=qn]'); A.fill('#oddpg [data-sp1]', '200'); W(100); shot('two'); c('#od_ok')
    ok('two sofas facing each other', it('.wood') == {'A': '300', 'B': '350'} and len(it('.xe')) == 4 and E(A, "Math.round(frames(order.items[0]).W)") == 350, (it('.wood'), E(A, "frames(order.items[0]).W"))); shot('two_plan')
    # the photo
    AN = {'plan': {'found': True, 'wall': [{'x': 533, 'y': 283}, {'x': 204, 'y': 292}, {'x': 210, 'y': 395}, {'x': 114, 'y': 404}, {'x': 165, 'y': 824}, {'x': 694, 'y': 786}], 'front': [{'x': 516, 'y': 351}, {'x': 268, 'y': 355}, {'x': 265, 'y': 699}, {'x': 331, 'y': 739}, {'x': 694, 'y': 713}], 'lengths': [0, 0, 0, 0, 0], 'depth': 0, 'corners': [{'i': 4, 'type': 'triangle'}], 'arm_start': True, 'arm_end': True}}; bad = [0]
    def h(rt): rt.fulfill(status=429 if bad[0] else 200, body=json.dumps({'error': 'quota'} if bad[0] else AN), content_type='application/json', headers={'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*'})
    A.route('**/functions/v1/plan-read', h)
    from PIL import Image; Image.new('RGB', (900, 1200), '#ddd').save('/tmp/odd_ph.jpg')
    new(); c('[data-oddgo]'); bad[0] = 1; A.set_input_files('#od_fi', '/tmp/odd_ph.jpg'); W(500); c('#oddpg [data-a=read]'); W(500); ok('refused: said plainly', 'انتهى الحد' in T('#od_b'), T('#od_b')); bad[0] = 0; c('#oddpg [data-a=read]'); W(700); shot('photo')
    ok('read: walls, front, triangle, armrests', E(A, "[ODX.S.W.length,ODX.S.arm.filter(Boolean).length,ODX.G.C.filter(c=>c.o==='tr').length,ODX.G.br[0].k]") == [5, 2, 1, 3], E(A, "[ODX.S.W,ODX.S.arm,ODX.G.C.map(c=>c.o)]"))
    c('#od_cx'); W(200); ok('leaving a shape not saved asks', not A.is_hidden('#v6dlg')); A.click('#v6dlg [data-v6ok]'); W(300); ok('nothing kept', A.is_hidden('#oddpg') and it('.shape') == '')
    # a usual shape is as before
    c('[data-shape=L]'); ok('back to a usual shape', it('.shape') == 'L' and E(A, "sidesOf(order.items[0]).join('')") == 'AB'); ok('no page errors', not PE, PE); b.close()
print(R['ok'], 'passed', len(R['fail']), 'failed', R['fail'])
