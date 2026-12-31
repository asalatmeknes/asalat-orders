from base import *
# 29/12: iPhone Duo keeps one side for the camera and the clock: the green strip, there only
UA='Mozilla/5.0 (iPhone; CPU iPhone OS 27_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1'
AND='Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36'
build(); srv = serve(); fs = FakeSupa()
def area(ctx,pg,w,h,t=0,r=0,bt=0,l=0):
    pg.set_viewport_size({'width':w,'height':h}); c=ctx.new_cdp_session(pg); c.send('Emulation.setSafeAreaInsetsOverride',{'insets':{'top':t,'right':r,'bottom':bt,'left':l,'topMax':t,'rightMax':r,'bottomMax':bt,'leftMax':l}}); pg.wait_for_timeout(150); J(pg,"window.dispatchEvent(new Event('resize'))"); pg.wait_for_timeout(250)
side=lambda P:J(P,"document.documentElement.classList.contains('duo')")
# the visible, pressable things (outside the strip) that reach under the taken side
OVER="(()=>{const L=innerWidth-84,b=[];document.querySelectorAll('button,a,input,select,textarea,.card,.tabbar,.btn,h2,h3').forEach(e=>{if(e.closest('#duobar')||!e.checkVisibility({checkVisibilityCSS:true}))return;const r=e.getBoundingClientRect();if(r.width&&r.height&&r.right>L+1&&r.left<innerWidth&&r.bottom>0&&r.top<innerHeight&&!e.closest('[class*=scroll],.schips'))b.push(e.tagName+'.'+e.className+' '+Math.round(r.left)+'-'+Math.round(r.right))});return b.slice(0,5)})()"
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs, w=466, h=678, user_agent=UA)
    area(ca,A,466,678,0,84,34); ok('login page: strip without buttons', side(A) and J(A,"getComputedStyle(document.querySelector('#duobar button')).display")=='none')
    register(A, 'المدير', '0501111111', 'secret1'); ok('in', home(A)); A.wait_for_timeout(500)
    ok('the strip has three buttons', J(A,"[...document.querySelectorAll('#duobar button')].filter(b=>b.checkVisibility()).length")==3)
    ok('under the clock', J(A,"document.querySelector('#duobar button').getBoundingClientRect().top")>=160)
    ok('the head keeps the logo only', J(A,"[...document.querySelectorAll('.hero .hside')].every(e=>!e.checkVisibility())") and J(A,"document.querySelector('.hero .logo img').checkVisibility()"))
    A.screenshot(path=OUT+'/duo-home.png')
    for v in ['home','orders','clients','stats','more','notes','account','follows','new','settings','att','staff']:
        E(A,f"(view='{v}',SET_SEC=null,render(),1)"); A.wait_for_timeout(250); o=J(A,OVER); ok('nothing under the side: '+v, not o, o)
        if v in('new','more'): A.screenshot(path=OUT+f'/duo-{v}.png')
    E(A,"(view='orders',render(),1)"); A.click('#duobar [data-sd=notes]'); A.wait_for_timeout(300); ok('alerts', E(A,'view')=='notes' and J(A,"document.querySelector('[data-sd=notes]').getAttribute('aria-pressed')")=='true')
    A.click('#duobar [data-sd=account]'); A.wait_for_timeout(300); ok('account', E(A,'view')=='account'); A.click('#duobar [data-sd=account]'); A.wait_for_timeout(300); ok('pressed again: home', E(A,'view')=='home')
    E(A,"(view='orders',render(),1)"); A.click('#duobar [data-sd=find]'); A.wait_for_timeout(400); ok('search from another page', E(A,'view')=='find' and J(A,"document.querySelector('.hsearch').checkVisibility()&&document.activeElement.matches('[data-hsearch]')"))
    A.click('#duobar [data-sd=find]'); A.wait_for_timeout(300); ok('search closes', not J(A,"document.querySelector('.hsearch').checkVisibility()"))
    E(A,"(askDlg({title:'سؤال',msg:'تجربة',ok:'نعم',cancel:'لا'}),1)"); A.wait_for_timeout(300); o=J(A,OVER); ok('a question stays clear', not o, o); A.screenshot(path=OUT+'/duo-dlg.png'); A.click('#v6dlg [data-v6no]')
    E(A,"(toast('تم الحفظ'),1)"); ok('the message too', J(A,"document.querySelector('#toast').getBoundingClientRect().right")<=382)
    area(ca,A,951,669,0,84,34); ok('open, wide: strip', side(A)); o=J(A,OVER); ok('open, wide: clear', not o, o); A.screenshot(path=OUT+'/duo-wide.png')
    area(ca,A,669,951,82,0,34); ok('open, upright: as before', not side(A) and J(A,"document.querySelector('.hero .hside').checkVisibility()")); A.screenshot(path=OUT+'/duo-up.png')
    area(ca,A,466,678,0,0,34,84); ok('the side on the left', side(A) and J(A,"document.querySelector('#duobar').getBoundingClientRect().left")==0 and J(A,"document.querySelector('#tabbar').getBoundingClientRect().left")==84)
    for n,a in {'iPhone upright':(390,844,59,0,34,0),'iPhone lying down':(844,390,0,59,21,59),'iPhone in Safari':(390,700,0,0,0,0)}.items():
        area(ca,A,*a); ok('not on '+n, not side(A) and J(A,"getComputedStyle(document.body).paddingRight")=='0px' and J(A,"getComputedStyle(document.querySelector('#duobar')).display")=='none')
    ok('no page errors', not A.errs, A.errs[:3])
    cb,B = device(b, fs, w=844, h=390, user_agent=AND); area(cb,B,844,390,0,84,0,0); ok('not on Android, even with one side taken', not side(B)); b.close()
summary()
