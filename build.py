#!/usr/bin/env python3
"""Build the installable web app (PWA) from src/ into docs/ (served by GitHub Pages).
   Edit files in src/, then run:  python3 build.py
   - src/js/app/*.js are joined in name order into one block-scoped script (js/app.js)
   - src/css/*.css are joined into css/app.css"""
import glob, os, re, shutil, time, json, sys
ROOT = os.path.dirname(os.path.abspath(__file__))
SRC, OUT = os.path.join(ROOT, 'src'), os.path.join(ROOT, sys.argv[1] if len(sys.argv) > 1 else 'docs')
SUPA = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js'
build = time.strftime('%Y%m%d%H%M%S')
if os.path.isdir(OUT): shutil.rmtree(OUT)
os.makedirs(OUT + '/js'); os.makedirs(OUT + '/css')
mods = sorted(glob.glob(SRC + '/js/app/*.js'))
app = '/* Asalat Orders — built ' + build + ' from src/js/app (' + str(len(mods)) + ' modules). Do not edit: edit src/ and run build.py */\n{\n' + ''.join(open(m, encoding='utf-8').read() for m in mods) + '}\n'
open(OUT + '/js/app.js', 'w', encoding='utf-8').write(app)
css = sorted(glob.glob(SRC + '/css/*.css'))
open(OUT + '/css/app.css', 'w', encoding='utf-8').write('\n'.join(open(c, encoding='utf-8').read() for c in css))
for f in ['config.js', 'backend.js', 'access.js', 'update.js', 'accpic.js', 'pdf.min.js', 'pdf.worker.min.js']: shutil.copy(SRC + '/js/' + f, OUT + '/js/' + f)
shutil.copytree(SRC + '/icons', OUT + '/icons')
shutil.copytree(SRC + '/t', OUT + '/t')   # the client's tracking page (public, no app)
th = open(SRC + '/t/index.html', encoding='utf-8').read().replace('__BUILD__', build)
open(OUT + '/t/index.html', 'w', encoding='utf-8').write(th)
ts = open(SRC + '/t/sw.js', encoding='utf-8').read().replace('__BUILD__', build); open(OUT + '/t/sw.js', 'w', encoding='utf-8').write(ts)
# the 3D salon for the client's page: the same measuring functions and the same viewer as the app, copied from the modules by name
# (so the two can never differ); the build stops if one of them is renamed
NEED = '''axS smOwn scSz scNm axFit axTex esc num f1 rc SHAPES CORNERS cjoin GDEF isLF sW sF syncR fxSync fxAdd eW LET pN sidesOf cornersOf endsOf eKind eDecor ENDS SIDEC CUSH_MIN CUSH_MAX CUSH_X CUSH_MIN2 backOK hasBack backTk backT
 BACK_OVER BACKC backCut ENDP endCut woodEff triGeom midN midW midNm midParts colIn bkCols calc CD_H CD_HC CD_SA CD_MID CD_FNAME CD_FORD fbHex cdLet cdFN cdToD cdTwo cdUsedIds CD_OLDN CD_SEED cdN cdAll cdGet cdNorm cdParts cdState cdList cdIdOf cdModel cdExtOn cdHasD CD_MAD cdMadOf
 cdMads cdExt cdCF cdCorners cdCoP cdSF tbList tbSh FRONT_H FRONT_GAP ARMSH frames rGeo mkc findRepeat WD_SEED woodAll woodNorm woodFind woodHex SC_Z SC_D SC_M SC_S SC_NM scKind scLookOf scOffOf scMidOf scKeysOf SC_T sdOf sdPos SEW_SEED SEW_K swAll swDef swOf swBl swG swCopy swDesc CD_FCOL CD_NEU'''.split()
def top_level(src):
    out, cur = [], []
    for line in src.split('\n'):
        if re.match(r'(async function |function |const |let |window\.|document\.|addEventListener)', line) and cur: out.append('\n'.join(cur)); cur = []
        cur.append(line)
    return out + ['\n'.join(cur)]
def copy_named(need, skip, what):
    got, parts = set(), []
    for m in mods:
        if m.endswith(skip): continue
        for c in top_level(open(m, encoding='utf-8').read()):
            names = set(re.findall(r'^(?:async )?function (\w+)', c)) if c.startswith(('function', 'async function')) else (set(re.findall(r'(?:^const |^let |,|;const )(\w+)=', c.split('\n')[0])) if c.startswith(('const ', 'let ')) else set())
            hit = {n for n in need if n in names and n not in got}
            if hit: got |= hit; parts.append(c)
    lost = [n for n in need if n not in got]
    if lost: sys.exit(what + ': not found in the app modules: ' + ' '.join(lost))
    return parts
parts = copy_named(NEED, ('26-salon3d.js', '26b-edit3d.js', '26d-odd.js'), 'salon3d')
# 26/12: the paper of the price offer for the client's «تحميل PDF»: the app's own drawing (13g5-paper.js) and PDF writer, copied the same way
PAPER = '''PW PC PFS nf hx0 PCOLOR hx u16 PMIR pdfNew pText pRect pLine pGS b64d PFB ttfParse pfLoad AR LAMALEF isNSM jType bcls MIRR ZW tShape tVis tCache tRun tW tWrap pImg zDeflate pdfBytes XR bGap bPara bCont paginate
 dlN dlR dlF dlD dlWords oqF oqQS oqRows oqVal oqGrp OQC oqMulti oqTb oqPaper n0'''.split()
open(OUT + '/js/offerpdf.js', 'w', encoding='utf-8').write('/* Asalat Orders — the paper of the price offer for the client page, built ' + build + ' by build.py from src/js/app. Do not edit. */\n(()=>{\nconst prefs={lang:"ar"},pdfLang=()=>"ar",isRTL=()=>true,trText=s=>s,unitText=s=>s,esc=s=>s;\n'
    + '\n'.join(copy_named(PAPER, ('26-salon3d.js', '26b-edit3d.js'), 'offerpdf')) + '\nwindow.OFFERPDF={make:oqPaper};\n})();\n')
# 31/12: a special shape: its whole module (its editor stays closed there)
parts.append(open(SRC + '/js/app/26d-odd.js', encoding='utf-8').read())
# 02/01/2027: the 3D file of a chandelier or a vase is drawn there too: only its reading and drawing, not the import
g = open(SRC + '/js/app/21l-glb.js', encoding='utf-8').read()
parts.append("const gbU8=s=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a};\n" + g[g.index('/* its own small way of drawing'):g.index('/* its picture, from the front')])
v = ''.join(open(SRC + '/js/app/' + f, encoding='utf-8').read() for f in ('26-salon3d.js', '26b-edit3d.js'))
v = v[v.index('/* opt (the client'):v.index('\nlet S3D=null;')]
open(OUT + '/js/salon3d.js', 'w', encoding='utf-8').write('/* Asalat Orders — the 3D salon for the client page, built ' + build + ' by build.py from src/js/app. Do not edit. */\n(()=>{\nconst settings={},load=(k,d)=>d,store=()=>{},itemUid=()=>"",itemTitle=()=>"",askDlg=async()=>false;let S3D=null;const SV=g=>{if(!g.sv&&(g.etype||{}).sv)g.sv=g.etype.sv;return g};let GBL=null;const GBC={},s3get=async id=>/^gp/.test(id)&&GBL?GBC[id]||(GBC[id]=GBL(id).catch(()=>{delete GBC[id];return""})):"",s3put=()=>{};\n'
    + '\n'.join(parts) + '\n' + v + '\nwindow.SALON3D={mesh:f=>{GBL=f},miss:g=>{try{SV(g);if(g.shape==="X"){if(!g.odd||!ODX.ok(g))return 1;const c=calc(g);return sidesOf(g).some(k=>c[k].mat>0)?0:1}if(sidesOf(g).some(k=>!(num((g.wood||{})[k])>60)))return 1;const c=calc(g);return sidesOf(g).some(k=>c[k].mat<=0)?1:0}catch(e){console.warn(e);return 0}},open:(g,im,x)=>S3D||(S3D=s3dRun({id:"",items:[g]},0,true,{client:1,im:im||{},...(x||{})})),close:()=>{if(S3D)S3D.kill();S3D=null},shot:(g,w,h,im)=>s3dRun({id:"",items:[g]},0,true,{client:1,shot:[w,h],im:im||{}}),photos:async(g,get)=>{const o={};for(const k in g.s3f||{})try{let u=g.s3f[k].u,w=0,h=0;if(!u&&get){const r=await get(g.s3f[k].id);if(r){u=r.u;w=+r.w||0;h=+r.h||0}}if(!u)continue;const i=new Image();i.src=u;await i.decode();if(w&&h&&(i.naturalWidth!==w||i.naturalHeight!==h)){const c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d").drawImage(i,0,0,w,h);o[k]=c}else o[k]=i}catch(e){}return o},_calc:calc,_pieces:it=>[cdList(it,calc(it)),cdExt(it,calc(it)),cdMads(it,calc(it)),cdCorners(it)]}\n})();\n')
shutil.copy(SRC + '/css/9l-salon3d.css', OUT + '/css/salon3d.css')
shutil.copy(SRC + '/manifest.webmanifest', OUT)
open(OUT + '/sw.js', 'w').write(open(SRC + '/sw.js').read().replace('__BUILD__', build))
h = open(SRC + '/index.template.html', encoding='utf-8').read()
head = ('<meta name="theme-color" content="#0A4040">\n<link rel="manifest" href="manifest.webmanifest">\n'
        '<link rel="icon" href="icons/favicon-32.png">\n<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">\n'
        '<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n'
        '<meta name="apple-mobile-web-app-status-bar-style" content="default">\n<meta name="apple-mobile-web-app-title" content="أصالة">\n'
        f'<link rel="stylesheet" href="css/app.css?v={build}">\n')
h = re.sub(r'<!--CSS\d-->\n?', '', h)
h = h.replace('<title>تسجيل طلبية</title>', '<title>أصالة مكناس — الطلبيات</title>\n' + head)
h = h.replace('initial-scale=1">', 'initial-scale=1, viewport-fit=cover">')
h = h.replace('<!--APPJS-->', f'<script src="{SUPA}"></script>\n<script src="js/config.js?v={build}"></script>\n<script src="js/backend.js?v={build}"></script>\n'
              f'<script src="js/access.js?v={build}"></script>\n<script src="js/app.js?v={build}"></script>\n'
              f'<script>window.ASALAT_BUILD="{build}"</script>\n<script src="js/update.js?v={build}"></script>\n'
              "<script>if('serviceWorker' in navigator&&isSecureContext)addEventListener('load',()=>navigator.serviceWorker.register('sw.js'))</script>")
open(OUT + '/index.html', 'w', encoding='utf-8').write(h)
open(OUT + '/.nojekyll', 'w').write('')
open(OUT + '/version.json', 'w').write(json.dumps({'build': build}))
print('built', OUT, build, len(mods), 'modules')
