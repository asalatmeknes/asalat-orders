# 25/12: the whole way in the order's page, one button for what comes next
from base import *
build(); srv = serve(); fs = FakeSupa()
MK = open(os.path.join(os.path.dirname(__file__), 't73_small_cushions.py'), encoding='utf-8').read().split('MK = """', 1)[1].split('"""', 1)[0].replace('%%', '%')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    O = E(A, MK.replace('%s', 'L', 1).replace('%s', '400,400', 1).replace('%s', 'tri', 1)); wait(A, "window.__ev('!Object.keys(dirty).length')", 15000); app = lambda: A.inner_text('#app')
    E(A, "(async()=>{await AUTH.sb.rpc('admin_client_link',{p_order:'%s'});goOrder('%s');await clLoad('%s');return 1})()" % (O, O, O)); A.wait_for_timeout(700); n = 0
    def st(deal, stage='new', ct='[]'):
        global n
        E(A, "(()=>{const o=orders.find(x=>x.id==='%s');o.stage='%s';const T=atToday();DEALS={};const D=%s;if(D)DEALS[o.id]=Object.assign({id:o.id},D);CT=%s;view='order';curOrder=o.id;DT.menu=false;render();return 1})()" % (O, stage, deal, ct)); A.wait_for_timeout(150); n += 1
        A.add_style_tag(content='.tabbar,.fab{display:none!important}'); A.locator('.dthead').screenshot(path='/tmp/b%d.png' % n)
        g = lambda s: A.inner_text(s) if A.locator(s).count() else ''
        return dict(cur=g('.osr .cur').split('\n')[-1] if A.locator('.osr .cur').count() else '', ok=A.locator('.osr .ok').count(), a=g('.osgo').strip(), w=g('.oswait'), l=g('.oslate'), ctc=A.locator('.ctc').count())
    Q = lambda s, x='': "q:{v:1,st:'%s',at:Date.now(),until:'2099-01-01',total:15000,sub:15000,tax:0,lines:[{d:'x',q:1,p:15000}]%s}" % (s, x); P = "pays:[{a:8000,d:%s},{a:7000,d:%s}]"
    r = st('null'); ok('no offer: «التصميم», one button', r['cur'] == 'التصميم' and r['ok'] == 1 and r['a'] == 'إعداد عرض السعر' and not r['w'], r); A.click('.osgo'); A.wait_for_timeout(500); ok('…it opens the form at once', E(A, "view==='deal'&&DLV.f&&DLV.f.k==='q'")); E(A, '(dlDrop(),1)')
    r = st('{%s}' % Q('sent')); ok('sent, not told: «إخباره», one card only', 'في انتظار موافقة الزبون على السعر' in r['w'] and 'إخباره' in r['w'] and r['ctc'] == 0 and r['cur'] == 'عرض السعر' and not r['a'], r)
    r = st('{%s}' % Q('sent'), ct="[{oid:'%s',k:'offer',s:'q|1',at:Date.now(),wa:true}]" % O); h = A.get_attribute('.oswait a', 'href'); tk = E(A, "CL['%s'].token" % O); ok('told: «تذكير», its own words, the link of his page', 'تذكير' in r['w'] and '%D9%87%D9%84%20%D8%A7%D8%B7%D9%84%D8%B9%D8%AA' in h and tk in h, h)
    r = st('{%s}' % Q('no', ",why:'أقل'")); ok('he wants a change: said, one button', 'يريد تعديل' in r['l'] and 'تعديل العرض' in r['a'], r)
    r = st('{%s}' % Q('ok')); ok('27/12: agreed: his details are awaited', 'معلومات الزبون' in r['w'] and not r['a'], r)
    r = st("{%s,inf:{st:'sent',at:5,name:'x'}}" % Q('ok')); ok('sent: to check, one button', r['a'] == 'مراجعة معلومات الزبون', r)
    r = st("{%s,inf:{st:'ok',at:5,name:'x',okAt:6}}" % Q('ok')); ok('agreed: the contract', r['a'] == 'تحضير العقد', r); A.click('.osgo'); A.wait_for_timeout(500); ok('…its form', E(A, "view==='deal'&&DLV.f&&DLV.f.k==='c'")); E(A, '(dlDrop(),1)')
    r = st("{%s,c:{st:'sent',at:Date.now(),%s}}" % (Q('ok'), P % ('T', "'2099-01-01'"))); ok('the contract is with him', 'توقيع الزبون' in r['w'], r)
    r = st("{%s,c:{st:'signed',at:1,sig:{p:[],n:'x',at:1},%s}}" % (Q('ok'), P % ('T', "'2099-01-01'"))); ok('signed: the first payment', r['a'] == 'تسجيل الدفعة الأولى' and r['ctc'] == 0 and 'اليوم موعد' in r['l'] and r['cur'] == 'عرض السعر', r); A.click('.osgo'); A.wait_for_timeout(500); ok('…its form, the amount ready', E(A, "view==='deal'&&DLV.f&&DLV.f.k==='p'&&DLV.f.a==='8000'")); E(A, '(dlDrop(),1)')
    G = "c:{st:'signed',at:1,sig:{p:[],n:'x',at:1},%s},rc:[{id:'r',a:8000,d:'2026-01-01',how:'cash'}]"
    r = st("{%s,%s}" % (Q('ok'), G % (P % ("'2026-01-01'", "'2099-01-01'")))); ok('confirmed: no button', r['cur'] == 'مؤكدة' and not r['a'] and not r['w'], r)
    A.click('[data-dtmenu]'); A.wait_for_timeout(200); ok('…they are in ⋮', '8,000 من 15,000' in A.inner_text('.ddm') and 'العرض والعقد والدفعات' in A.inner_text('.ddm')); A.click('.ddm [data-dlopen]'); A.wait_for_timeout(200); ok('…it opens the page', E(A, "view==='deal'&&!DT.menu"))
    r = st("{%s,%s}" % (Q('ok'), G % (P % ("'2026-01-01'", "'2026-02-01'"))), 'work'); ok('a late payment shows', 'الثانية' in r['l'] and r['a'] == 'تسجيل الدفعة الثانية' and r['ctc'] == 0 and 'إخباره' in r['l'] and r['cur'] == 'قيد التنفيذ', r)
    r = st('null', 'work'); ok('work begun without an offer: no button', not r['a'] and r['cur'] == 'قيد التنفيذ', r); r = st('null', 'ready'); ok('ready', r['cur'] == 'جاهزة', r); r = st('null', 'done'); ok('delivered: all done', r['ok'] == 7, r)
    r = st('null'); w = E(A, "[...document.querySelectorAll('.osr li')].every(x=>x.scrollWidth<=x.clientWidth+1)"); ok('no name of a step is cut', w)
    ok('no page errors, nothing wider than the screen', not A.errs and A.evaluate('document.documentElement.scrollWidth<=innerWidth'), A.errs[:3]); b.close()
summary()
