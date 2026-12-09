from base import *
from fixtures import SETUP
build(); srv = serve(); fs = FakeSupa()
with sync_playwright() as p:
    b = launch(p)
    ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    E(A, SETUP); A.wait_for_timeout(300)
    E(A, r"""(()=>{const it=newSalon();it.shape='U';it.wood=Object.assign(it.wood,{A:'500',B:'300',C:'300'});ensure(it);
     const mk=(no,st)=>({...blank(),client:{nick:'اب منصور',name:'',phone:'0501112233',emirate:'دبي'},items:[JSON.parse(JSON.stringify(it))],no,noFinal:true,status:'saved',stage:st});
     orders.push(mk(5,'new'),mk(6,'new'),mk(7,'ready'));orders.forEach(o=>dirty[o.id]=1);view='home';render();return 1})()"""); A.wait_for_timeout(600)
    ok('four summary cards', len(A.query_selector_all('.hsum [data-hsum]')) == 4)
    ok('waiting count', A.inner_text('[data-hsum=new] b').strip() == '2', A.inner_text('[data-hsum=new] b'))
    ok('ready count', A.inner_text('[data-hsum=ready] b').strip() == '1')
    bx = E(A, "(()=>{const m=document.querySelector('.hcard .mini'),s=m.querySelector('svg'),a=m.getBoundingClientRect(),c=s.getBoundingClientRect();return [a.width,a.height,c.width,c.height,Math.round(c.left-a.left),s.innerHTML.length]})()")
    ok('mini drawing fills its box', bx[0] >= 76 and abs(bx[2]-bx[0]) < 2 and abs(bx[3]-bx[1]) < 2 and bx[5] > 50, bx)
    A.screenshot(path='/tmp/home.png')
    A.click('[data-hsum=new]'); A.wait_for_timeout(300)
    ok('waiting card opens filtered orders', E(A, "view==='orders'&&ofilt==='new'"))
    E(A, "(()=>{view='home';render();return 1})()"); A.wait_for_timeout(200)
    A.click('[data-hsum=late]'); A.wait_for_timeout(300)
    ok('late card opens late follow-ups', E(A, "view==='follows'&&FF.chip==='late'"))
    E(A, "(()=>{view='home';render();return 1})()"); A.wait_for_timeout(200)
    A.click('[data-hsum=money]'); A.wait_for_timeout(300)
    ok('money card opens money follow-ups', E(A, "view==='follows'&&FF.chip==='money'"))
    ok('no errors', not A.errs, A.errs)
    b.close()
summary()
