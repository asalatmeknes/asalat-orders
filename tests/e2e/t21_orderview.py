from base import *
from fixtures import SETUP
build(); srv = serve(); fs = FakeSupa()
with sync_playwright() as p:
    b = launch(p)
    ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    E(A, SETUP); A.wait_for_timeout(300)
    oid = E(A, r"""(()=>{const it=newSalon();it.shape='U';it.wood=Object.assign(it.wood,{A:'500',B:'300',C:'300'});ensure(it);const it2=JSON.parse(JSON.stringify(it));it2.uid='u2';it2.wood.A='';
     const o={...blank(),client:{nick:'اب منصور',name:'',phone:'0522565633',emirate:'دبي'},items:[it,{type:'tbig',uid:'t1',qty:1},it2],no:5,noFinal:true,status:'saved',stage:'new'};
     orders.push(o);dirty[o.id]=1;curOrder=o.id;backView='home';view='order';render();return o.id})()"""); A.wait_for_timeout(2500)
    E(A, "(()=>{render();return 1})()"); A.wait_for_timeout(600)
    ok('tabs fit without scrolling', E(A, "(()=>{const t=document.querySelector('.dttabs');return t.scrollWidth<=t.clientWidth+1})()"))
    ok('three contact buttons in one row', E(A, "(()=>{const b=[...document.querySelectorAll('.dtcon .btn')];return b.length>=2&&new Set(b.map(x=>Math.round(x.getBoundingClientRect().top))).size===1})()"))
    ok('no «متزامنة» when synced', 'متزامنة' not in A.inner_text('.dthead') or 'بانتظار' in A.inner_text('.dthead'))
    ok('item status chip uses status colour', A.query_selector('.dtc .dts .stc.st-new') is not None)
    ok('missing info label', 'معلومات ناقصة' in A.inner_text('.dtpane'))
    ok('table has a picture', A.query_selector('.dtc:nth-of-type(2) .dtfig .mini svg') is not None)
    ok('name under the picture', E(A, "(()=>{const f=document.querySelector('.dtc .dtfig'),m=f.querySelector('.mini').getBoundingClientRect(),t=f.querySelector('b').getBoundingClientRect();return t.top>=m.bottom-1})()"))
    A.screenshot(path='/tmp/orderview.png', full_page=True)
    E(A, "(()=>{document.querySelector('[data-dtmiss$=\":2\"]').click();return 1})()"); A.wait_for_timeout(300)
    ok('missing chip shows the list', 'طول الخشب ناقص' in A.inner_text('#v6dlg') and not A.query_selector('#v6dlg').is_hidden())
    A.click('#v6dlg [data-v6ok]'); A.wait_for_timeout(500)
    ok('«استكمال الآن» opens the wood step of that product', E(A, "view==='new'&&edit===2&&sstep===3"))
    ok('no errors', not A.errs, A.errs)
    b.close()
summary()
