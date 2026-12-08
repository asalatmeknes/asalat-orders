"""Sample manufacturing sheets (PDF) from the built app, signed in as manager. Usage: gen_pdfs.py OUTDIR [lang]"""
from base import *
from fixtures import SETUP
import base64, sys
out = sys.argv[1]; lang = sys.argv[2] if len(sys.argv) > 2 else 'ar'; os.makedirs(out, exist_ok=True)
build(); srv = serve(); fs = FakeSupa()
with sync_playwright() as p:
    b = launch(p)
    ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    E(A, SETUP); A.wait_for_timeout(300)
    E(A, r"""(()=>{const S=(shape,wood,extra)=>{const it=newSalon();it.shape=shape;Object.assign(it,extra||{});it.wood=Object.assign(it.wood,wood);ensure(it);return it};
     const i1=S('I',{A:'480'});i1.note='صالون مستقيم في المدخل.';const l1=S('L',{A:'420',B:'330'});l1.note='لون الخشب بني جوزي.';
     const u1=S('U',{A:'600',B:'380',C:'380'});u1.corners.forEach(c=>{c.type='table';c.a='80';c.b='80'});ensure(u1);
     const L=__S.long.items;const mk=(nick,it,no)=>({...blank(),client:{nick,name:'',phone:'0501112233',emirate:'دبي'},items:[it],no,noFinal:true,status:'saved',stage:'new'});
     window.__P={I:mk('أبو زعطوط',i1,101),L:mk('أبو زعطوط',l1,102),U:mk('الشيخ سالم بن راشد',u1,103),G:mk('الشيخ سالم بن راشد',L[0],104),U2:mk('فندق الواحة',L[1],105),P:mk('فندق الواحة',L[2],106),R:mk('فندق الواحة',L[3],107)};return 1})()""")
    if lang != 'ar': E(A, f"(()=>{{prefs.lang='{lang}';applyLang();return 1}})()")
    for k in (sys.argv[3].split(',') if len(sys.argv) > 3 else ['I', 'L', 'U', 'G', 'U2', 'P', 'R']):
        r = A.evaluate('c=>__ev(c)', f"(async()=>{{const r=await makeSheet(__P['{k}'],0,'all');return [b64e(r.bytes),r.pages,(r.dbg||[]).map(d=>[d.pg,Math.round(d.top),Math.round(d.bot)])]}})()")
        open(f'{out}/{lang}-{k}.pdf', 'wb').write(base64.b64decode(r[0])); print(lang, k, 'pages', r[1], 'diagrams (page,top,bottom)', r[2])
    print('errs', A.errs)
    b.close()
