"""22/12: the work steps page — kinds in one row, cards with arrows; the workers' marks follow their steps"""
from base import *
build(); srv = serve(); fs = FakeSupa()
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs, device_scale_factor=2); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    E(A, "(()=>{const q=[['الصنفرة والتحضير'],['المعجون و الطبقة الأساسية'],['الصباغة النهائية'],['جفّت وجاهزة']];staff={depts:[{id:'d0',name:'الصباغة',steps:{salon:q,curtain:[],other:JSON.parse(JSON.stringify(q))}},{id:'d1',name:'النجارة'},{id:'d2',name:'الخياطة'},{id:'d3',name:'مساعد'}],workers:[]};saveStaff();return 1})()")
    wait(A, "window.__ev('staff.depts.every(d=>d.steps)')", 10000)
    E(A, """(()=>{const it=newSalon();it.shape='L';it.wood=Object.assign(it.wood,{A:'400',B:'300'});ensure(it);const o={...blank(),client:{nick:'تجربة',name:'',phone:'0522565633',emirate:'دبي'},items:[it],no:4,noFinal:true,status:'saved'};orders.push(o);dirty[o.id]=1;persist(o,true);window.__o=[o.id,itemUid(it)];return 1})()""")
    A.wait_for_timeout(2500); oid, uid = E(A, "window.__o")
    ok('order on the server', fs.j(f"select 1 x from docs where path='orders/{oid}'")[0] != [])
    m = lambda n: {'n': n, 'by': 'w1', 'name': 'عمر', 'at': 1}
    rep = {'id': oid, 'items': {uid: {'_t': 1, 'd0': {'s': {'0': m('الصنفرة والتحضير'), '1': m('المعجون و الطبقة الأساسية')}}}}}
    _, e = fs.sql(f"select public.fput('ireps/{oid}', {json.dumps(json.dumps(rep, ensure_ascii=False), ensure_ascii=False)[0:0]}$q${json.dumps(rep, ensure_ascii=False)}$q$::jsonb)"); ok('two steps marked', not e, e)
    marks = lambda: {k: v['n'] for k, v in (fs.j(f"select data#>'{{items,{uid},d0,s}}' s from docs where path='ireps/{oid}'")[0][0]['s'] or {}).items()}
    A.wait_for_timeout(1500)
    E(A, "(()=>{spOpen('d0');return 1})()"); A.wait_for_timeout(3500)
    A.screenshot(path='/tmp/t/steps_new.png', full_page=True)
    r = A.evaluate("[...document.querySelectorAll('.spk')].map(e=>{const r=e.getBoundingClientRect();return [Math.round(r.top),Math.round(r.height)]})")
    ok('three kinds in one row, compact', len(r) == 3 and len({x[0] for x in r}) == 1 and r[0][1] < 84, r)
    ok('long name fits', A.evaluate("(()=>{const i=document.querySelectorAll('[data-sstep]')[1];return i.scrollWidth<=i.clientWidth})()"))
    A.click('[data-ssup="salon:2:0"]'); A.wait_for_timeout(200)
    ok('arrow: the third step is second', E(A, "stCur().steps.salon.flat().join('|')") == 'الصنفرة والتحضير|الصباغة النهائية|المعجون و الطبقة الأساسية|جفّت وجاهزة')
    A.click('[data-stsave2]'); A.wait_for_timeout(1800)
    ok('saved on the server, marks moved with the steps', marks() == {'0': 'الصنفرة والتحضير', '2': 'المعجون و الطبقة الأساسية'} and fs.j("select data#>>'{depts,0,steps,salon,1,0}' x from docs where path='meta/staff'")[0][0]['x'] == 'الصباغة النهائية', marks())
    ok('nothing left to save', A.is_disabled('[data-stsave2]'))
    A.click('[data-ssx="salon:0:0"]'); A.wait_for_timeout(200); ok('delete offers «تراجع»', A.locator('#toast [data-ssundo]').count() == 1 and len(A.query_selector_all('[data-sstep]')) == 3)
    A.click('#toast [data-ssundo]'); A.wait_for_timeout(300); ok('undo: back, nothing to save', len(A.query_selector_all('[data-sstep]')) == 4 and A.is_disabled('[data-stsave2]'))
    A.click('[data-sson=salon]'); A.wait_for_timeout(200); ok('off: no steps', len(A.query_selector_all('[data-sstep]')) == 0)
    A.click('[data-sson=salon]'); A.wait_for_timeout(200); ok('on again: the same steps', len(A.query_selector_all('[data-sstep]')) == 4 and A.is_disabled('[data-stsave2]'))
    # move, leave without saving, come back, rename only: nothing may move
    A.click('[data-ssdn="salon:0:0"]'); A.wait_for_timeout(150); A.click('[data-spdep=d1]'); A.wait_for_timeout(300); A.click('#v6dlg button:has-text("عدم الحفظ")'); A.wait_for_timeout(400)
    ok('asked, not saved', E(A, "STV.sel[1]") == 'd1'); A.click('[data-spdep=d0]'); A.wait_for_timeout(300)
    A.fill('[data-sstep="salon:0:0"]', 'الصنفرة'); A.wait_for_timeout(100); ok('rename: no number moves', E(A, "ssMap(stCur())") is None)
    A.click('[data-stsave2]'); A.wait_for_timeout(1200); ok('rename saved, marks in place', sorted(marks()) == ['0', '2'], marks())
    # the server has no such function yet: refused, the edit stays
    fs.sql("alter function public.dept_steps_save(text,jsonb,jsonb,jsonb) rename to dept_steps_save_x")
    A.click('[data-ssup="salon:3:0"]'); A.wait_for_timeout(150); A.click('[data-stsave2]'); A.wait_for_timeout(1200)
    ok('not saved when the server refuses; the edit stays', sorted(marks()) == ['0', '2'] and not A.is_disabled('[data-stsave2]') and E(A, "stCur().steps.salon[2][0]") == 'جفّت وجاهزة' and fs.j("select data#>>'{depts,0,steps,salon,2,0}' x from docs where path='meta/staff'")[0][0]['x'] != 'جفّت وجاهزة')
    fs.sql("alter function public.dept_steps_save_x(text,jsonb,jsonb,jsonb) rename to dept_steps_save")
    A.click('[data-spdep=d1]'); A.wait_for_timeout(300); A.click('#v6dlg [data-v6ok]'); A.wait_for_timeout(1500)
    ok('saved when leaving, then the other department opens', E(A, "STV.sel[1]") == 'd1' and sorted(marks()) == ['0', '3'], marks())
    A.set_viewport_size({'width': 320, 'height': 800}); A.wait_for_timeout(200); ok('320px: no sideways scroll', A.evaluate("document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.spk,.sscard')].every(e=>e.scrollWidth<=e.clientWidth)"))
    ok('no page errors', not A.errs, A.errs[:3]); b.close()
summary()
