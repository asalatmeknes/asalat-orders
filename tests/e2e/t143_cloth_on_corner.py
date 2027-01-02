"""02/01/2027 (chosen on the model): on the foam the flower stands with its head to the wall, the top and the front of a corner
are one piece of cloth, and a whole flower stands in the middle of the front. The test cloth is red above and blue below."""
import io, json
from PIL import Image
from base import *
build(); srv = serve(); fs = FakeSupa()
ok = bad = 0
def ck(n, v):
    global ok, bad
    ok += bool(v); bad += not v; print(('ok  ' if v else 'BAD ') + n)
def runs(im, x):
    """the colours met going up from the lowest blue or red point of a column: [(colour, height)]"""
    R = []
    for y in range(im.height - 1, 110, -1):
        r, g, b = im.getpixel((x, y)); c = 'r' if r > 90 and r > 2 * b else 'b' if b > 90 and b > 2 * r else ''
        if not c:
            if R and R[-1][1] > 3: R.append(['', 0])
            continue
        if R and R[-1][0] == c: R[-1][1] += 1
        else: R.append([c, 1])
    return [q for q in R if q[0] and q[1] > 9]  # the wood gives small red spots
with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH) if 'LAUNCH' in globals() else p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    A.evaluate(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shapes3d.js')).read() + ';1')
    u = A.evaluate("()=>{const c=document.createElement('canvas');c.width=c.height=100;const x=c.getContext('2d');x.fillStyle='#e01010';x.fillRect(0,0,100,50);x.fillStyle='#1010e0';x.fillRect(0,50,100,50);return c.toDataURL()}")
    for ct in ('tri', 'cushion'):
        E(A, "(S3D&&S3D.kill(),1)"); E(A, A.evaluate("k=>MOMK(k)", 'L')); A.wait_for_timeout(1200)
        E(A, """(async()=>{S3IMG.ptu=%s;const it=S3D.it;it.corners[0].type='%s';it.corners[0].a=it.corners[0].b='110';ensure(it);const c=calc(it);it.cdes={all:'',ov:{},lib:{},ext:{},mad:{},cf:{},sf:{}};sidesOf(it).forEach(k=>c[k].segs.forEach(g=>it.cdes.sf[g.key]='A'));
         it.s3f={A:{id:'ptu',c:[0,0,100,100],w:40,mode:'s',rot:0,cen:1}};it.scu={hide:1};it.tables=[];S3D.set({});S3D.load();await sleep(1500);return 1})()""" % (json.dumps(u), ct))
        E(A, "(()=>{const c=S3D.cam;Object.assign(c,{y:-.785,p:.3,d:330,t:[num(S3D.it.wood.A)-60,45,60],own:1});S3D.re();return 1})()"); A.wait_for_timeout(900)
        im = Image.open(io.BytesIO(A.screenshot())).convert('RGB').crop((0, 0, 390, 740)); k = im.width / 390
        for nm, x in (('corner', 195), ('seat', 60)):
            R = runs(im, int(x * k)); print(ct, nm, R[:5])
            ck(f'{ct}: the front of the {nm} has the foot of the flower below and its head above', len(R) > 1 and R[0][0] == 'b' and R[1][0] == 'r')
            ck(f'{ct}: the joint of the two halves is near the middle of the front of the {nm}', len(R) > 1 and 20 < R[0][1] < 62)
    ck('no error on the page', not A.errs); b.close()
print(ok, 'ok', bad, 'bad'); sys.exit(1 if bad else 0)
