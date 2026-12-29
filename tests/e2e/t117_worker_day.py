from base import *
# 29/12: a worker's own follow-up waits for the manager in his list; his hours page: breaks, Ramadan «soon»; the alert of a break
build(); srv = serve(); fs = FakeSupa()
MK = """(()=>{const it=newSalon();it.shape='L';it.wood=Object.assign(it.wood,{A:'400',B:'300'});ensure(it);const o={...blank(),client:{nick:'اب منصور',name:'',phone:'0522565633',emirate:'دبي'},items:[it]};o.status='saved';o.stage='work';persist(o,true);return o.id})()"""
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    E(A, "(()=>{staff={depts:[{id:'d1',name:'النجارة'}],workers:[{id:'w1',name:'عمر',dept:'d1'}]};saveStaff();return 1})()")
    E(A, "(async()=>{await AUTH.createWorker({name:'عمر',phone:'0502222222',pw:'temp123'});return 1})()"); fs.sql("update profiles set worker_id='w1' where name='عمر'")
    oid = E(A, MK); wait(A, "window.__ev('!Object.keys(dirty).length')", 10000)
    cw, W = device(b, fs); login(W, '0502222222', 'temp123'); home(W); wait(W, f"window.__ev('orders.some(o=>o.id===\"{oid}\")')", 10000)
    E(W, f"(goOrder('{oid}'),1)"); W.wait_for_timeout(300); ok('no chat button and no empty line in the order', W.locator('#app [data-chat]').count() == 0 and W.locator('.dtbar2').count() == 0)
    E(A, f"(goOrder('{oid}'),1)"); A.wait_for_timeout(300); ok('the manager keeps «محادثة العمال»', 'محادثة العمال' in A.inner_text('.dtbar2'))
    E(W, f"(fCall('follow_propose',{{p_id:'fw1',p_data:{{order:'{oid}',type:'other',title:'مقبض ناقص',desc:'x',status:'new',qty:1}}}},'fw1',{{id:'fw1',order:'{oid}',type:'other',title:'مقبض ناقص',desc:'x',proposed:true,updated:Date.now(),worker:fMe(),by:AUTH.user.id,status:'new'}}),1)")
    ok('sent', wait(W, "window.__ev('follows.some(f=>f.id===\"fw1\"&&!f._pend&&f.no)')", 10000)); E(W, "(view='follows',render(),1)"); W.wait_for_timeout(300)
    ok('in his list, waiting for the manager', 'مقبض ناقص' in W.inner_text('#app') and 'في انتظار موافقة المدير' in W.inner_text('#app'))
    E(W, "(view='home',render(),1)"); W.click('[data-ht=f]'); W.wait_for_timeout(300); ok('on his home page too', 'في انتظار موافقة المدير' in W.inner_text('#app'))
    wait(A, "window.__ev('follows.some(f=>f.id===\"fw1\")')", 10000); E(A, "(view='follows',render(),1)"); ok('the manager: it waits for him', 'تنتظر موافقتك' in A.inner_text('#app'))
    E(A, "(fApprove(follows.find(f=>f.id==='fw1')),1)"); ok('approved: the mark goes', wait(W, "window.__ev('follows.some(f=>f.id===\"fw1\"&&!f.proposed)')", 10000) and (W.wait_for_timeout(300) or 'في انتظار موافقة' not in W.inner_text('#app')))
    E(W, "(view='wtm',render(),1)"); t = W.inner_text('#app'); ok('his hours: two breaks, Ramadan soon, no holidays, no notes', all(x in t for x in ['10:00 – 10:15', '16:00 – 16:15', 'أوقات العمل في رمضان', 'قريباً']) and 'العطل' not in t and 'إضافية' not in t, t)
    E(A, "(SET_SEC='att',view='settings',render(),1)"); A.wait_for_timeout(300); ok('settings: the breaks and the holidays', A.locator('[data-atbr]').count() == 4 and 'أيام العطل والأعياد' in A.inner_text('#app'))
    A.select_option('[data-atbr="0:t"]', '630'); A.wait_for_timeout(150); A.select_option('[data-atbr="0:m"]', '20'); A.wait_for_timeout(150); A.click('[data-atss]'); ok('saved, on his phone', wait(W, "window.__ev('ATC&&ATC.br&&ATC.br[0].t===630')", 10000)); W.wait_for_timeout(300); ok('the new hour', '10:30 – 10:50' in W.inner_text('#app'))
    A.click('[data-atba]'); A.wait_for_timeout(150); A.click('[data-atss]'); A.wait_for_timeout(200); ok('two at the same time are refused', 'استراحتان في نفس الوقت' in A.inner_text('#toast'))
    # the server tells him: the day and the minute are those of now
    fs.sql("update docs set data=data||jsonb_build_object('hol','[]'::jsonb,'days',(select jsonb_object_agg(g::text,'[[0,1440]]'::jsonb) from generate_series(0,6) g),'br',jsonb_build_array(jsonb_build_object('t',extract(hour from now() at time zone 'Asia/Dubai')::int*60+extract(minute from now() at time zone 'Asia/Dubai')::int+1,'m',5))) where path='meta/att'; select break_scan();")
    W.reload(); home(W)
    ok('the alert is in his bell', wait(W, "window.__ev('fnotes.some(n=>n.k===\"brs\")')", 10000)); E(W, "(view='notes',render(),1)"); W.wait_for_timeout(300); ok('with its words', 'الاستراحة تبدأ بعد دقيقة' in W.inner_text('#app')); ok('not to the manager', E(A, "fnotes.filter(n=>n.k==='brs').length") == 0)
    W.click('[data-ntopen]'); W.wait_for_timeout(300); ok('it opens his hours', E(W, 'view') == 'wtm')
    ok('no page errors', not A.errs and not W.errs, [A.errs[:2], W.errs[:2]]); b.close()
summary()
