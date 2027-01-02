# 02/01/2027: what was added in the library, chosen in the 3D of an order: chandelier, vase from a 3D file, rug, small cushion, front with the colour of its photo
import json
from base import *
build(); srv=serve(); fs=FakeSupa()
H = os.path.dirname(os.path.abspath(__file__)) + '/'; SH = os.environ.get('SHOTS', '/tmp')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ca,A=device(b,fs); A.on('console',lambda m:print('   [con]',m.text[:300]) if m.type in('warning','error') and 'GL Driver' not in m.text and 'ERR_' not in m.text else None)
    register(A,'المدير','0501111111','secret1'); home(A); W=A.wait_for_timeout
    home(A); W=A.wait_for_timeout; sh=lambda n:(W(1800),A.screenshot(path=f'{SH}/v_{n}.png')); SRC=open(H+'shapes3d.js').read()
    E(A,"(view='accs',render(),1)"); W(1500)
    A.click('[data-ax=new]'); W(200); A.locator('[data-axim]').nth(1).set_input_files(H + 'lib_rug.jpg'); wait(A,"!!document.querySelector('#phc canvas')",8000); W(300); A.click('[data-ed=save]'); W(500)
    A.click('[data-ax="k:lamp"]'); A.click('[data-ax=new]'); W(200); A.locator('[data-axim]').nth(1).set_input_files(H + 'lib_lamp.jpg'); wait(A,"!!document.querySelector('#edr_tol')",15000); sh('lampphoto'); A.click('[data-ed=save]'); W(400)
    A.click('[data-ax="k:stand"]'); A.click('[data-ax=new]'); W(200); A.click('[data-edv="how:g"]'); W(100); A.set_input_files('[data-axgl]',H + 'lib_vase.glb'); wait(A,"!!document.querySelector('#edr_h')",15000); sh('standglb'); A.click('[data-ed=save]'); W(400)
    ids=json.loads(E(A,"JSON.stringify(Object.fromEntries(settings.accs.L.map(x=>[x.k||'stand',x.id])))")); print(ids)
    E(A,"(settings.smalls=[{id:'q1',n:'مخمل كحلي',p:'m',s:'v',f:'B',b:'z3',w:78,h:40}],saveCompany(),1)")
    E(A,"(view='models',render(),1)"); W(200); A.click('[data-dft=fronts]'); W(300); A.click('[data-lb=new]'); W(200); A.set_input_files('[data-lbph]',H + 'lib_front.jpg'); wait(A,"!!document.querySelector('#phc canvas')",8000); E(A,"(EDX.d.q=[[.383,.345],[.617,.345],[.617,.655],[.383,.655]],EDX.live('q'),EDX.d.w=34,EDX.live('w'),EDX.d.n='خاصة',render(true),1)"); W(200); A.click('[data-ed=save]'); W(500)
    A.evaluate(SRC+';1'); E(A,A.evaluate("k=>MOMK(k)",'U')); W(2500); cl=lambda q:(A.click(q),W(500))
    print('— in the 3D of an order'); cl('#s3d [data-pt=more]'); cl('#s3d [data-pt="mm:acc"]'); cl('#s3d [data-pt="at:lamp"]'); cl(f'#s3d [data-pt="ax:lamp:{ids["lamp"]}"]'); W(1000); sh('o_lamp'); ok('his chandelier', E(A,"S3D.it.s3acc.lamp")==ids['lamp'])
    cl('#s3d [data-pt="at:tb"]'); cl(f'#s3d [data-pt="ax:tb:{ids["stand"]}"]'); W(900); sh('o_vase')
    cl('#s3d [data-pt="mm:rug"]'); cl(f'#s3d [data-pt="ax:rug:{ids["rug"]}"]'); W(900); sh('o_rug'); ok('his rug, its size', E(A,"!!S3D.it.s3f.R&&S3D.RG.w")==200)
    E(A,"(S3D.pick('sc',S3D.small().find(k=>k[0]==='m')),1)"); W(700); sh('o_sc'); cl('#s3d [data-pt="sl:q1"]'); W(600); ok('a small cushion of his', E(A,"Object.values(S3D.it.scu.o)[0].n")=='مخمل كحلي')
    E(A,"(S3D.sec('wood'),1)"); W(300); cl('#s3d [data-pt="wt:f"]'); fr=A.locator('#s3d [data-pt^="fr:"]').count(); cl(f'#s3d [data-pt="fr:{fr-1}"]'); W(900); ok('the wood takes the colour of the photo', E(A,"S3D.it.wcol.im")==1 and 'لون الصورة' in A.inner_text('#s3d .pbot'), E(A,"JSON.stringify(S3D.it.wcol)")); sh('o_front'); cl('#s3d [data-pt="wt:c"]'); ok('first in the colours', A.locator('#s3d [data-pt^="wd:"]').first.get_attribute('data-pt')=='wd:im'); sh('o_col'); cl('#s3d [data-pt="wd:w4"]'); W(500); ok('then another from the list', E(A,"S3D.it.color")=='ماهوجني'); sh('o_col2'); cl('#s3d [data-pt="wt:c"]'); cl('#s3d [data-pt="wd:im"]')
    E(A,"(async()=>{const b=document.querySelector('#s3d [data-pt=save]');return b?b.click():0})()"); W(900); print(A.evaluate("[...document.querySelectorAll('#s3d .pvar,#s3d .s3top button,#s3d [data-pt=ok]')].map(x=>x.outerHTML.slice(0,90)).join('|')"))
    it = json.loads(E(A, "JSON.stringify(orders.find(o=>o.items.some(i=>i.uid==='moU')).items[0])")); ok('saved in the order: its own copies, the rug, the front, the colour', len(it['s3acc']['x']) == 2 and {'R', 'W'} <= set(it['s3f']) and it['wcol'].get('im') == 1 and it['color'] == 'لون صورة الواجهة', str(it.get('wcol')))
    ok('no errors', not A.errs, A.errs[:3]); b.close()
summary()
