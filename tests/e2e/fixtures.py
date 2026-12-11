import sys,json,base64,os;sys.path.insert(0,'/tmp/t');from shared import Backend,phone
from playwright.sync_api import sync_playwright
def E(pg,c):return pg.evaluate('c=>__ev(c)',c)
SETUP=r"""(()=>{
staff={depts:[{id:'carp',name:'النجارة'},{id:'sew',name:'الخياطة'},{id:'dye',name:'الصبغ'},{id:'qc',name:'معاينة الجودة'},{id:'del',name:'التوصيل والتركيب'}],workers:[{id:'w1',name:'حميد',dept:'carp'}]};
const S=(shape,wood,extra)=>{const it=newSalon();it.shape=shape;Object.assign(it,extra||{});it.wood=Object.assign(it.wood,wood);ensure(it);return it};
const a=S('L',{A:'400',B:'300'});a.note='لون الخشب: بني جوزي. القماش: مخمل أخضر زيتي مع تطريز ذهبي على المخدات.';
const short={...blank(),client:{nick:'ابو زعطوط',name:'محمد علي',phone:'0501112233',emirate:'دبي'},items:[a],no:7,noFinal:true,status:'saved'};
const g=S('O',{A:'520',B:'360',C:'300',D:'260'},{cjoin:'B'});ensure(g);g.corners.forEach((c,i)=>{c.type=i===0?'tri':i===1?'cushion':'table';c.a='90';c.b='90'});ensure(g);g.note='الزاوية الأولى بوكس مثلث. ارتفاع القاعدة حسب الطلب. يرجى ترك فتحة للتهوية في القاعدة الخلفية بعرض 10 سم.\nالتطريز يدوي.';
const u=S('U',{A:'600',B:'350',C:'350'});u.corners.forEach(c=>{c.type='table';c.a='75';c.b='75'});u.note='صالون الضيوف';
const p=S('P',{},{pn:'6'});ensure(p);sidesOf(p).forEach(k=>p.wood[k]='240');ensure(p);
const r=S('R',{},{ra:'900',ro:'160'});syncR(r);
const c1=newCurtain();Object.assign(c1,{room:'الصالون الكبير',width:'420',height:'280',layers:'3',fabrics:['مخمل ذهبي','شيفون عاجي','بلاك آوت'],mount:'rod',note:'تثبيت العمود على السقف'});
const c2=newCurtain();Object.assign(c2,{room:'غرفة النوم',height:'260',layers:'2',fabrics:['كتان','شيفون'],cshape:'U',cs:{A:'120',B:'300',C:'120'}});
const long={...blank(),client:{nick:'الشيخ سالم',name:'سالم بن راشد',phone:'0559876543',emirate:'الشارقة'},items:[g,u,p,r,c1,c2],no:42,noFinal:true,status:'saved'};
const M=(id,kind,title,dur,to)=>({id,kind,title,dur,to,type:kind==='audio'?'audio/mp4':'video/mp4',size:120000,asset:'as-'+id,parts:[]});
const ra=S('L',{A:'380',B:'280'});ra.media=[M('m1','audio','قياس الخشب للنجار',42,['d:carp']),M('m2','video','شرح القماش',75.4,['d:sew']),M('m3','audio','تعليمات خاصة لحميد',18,['w:w1']),M('m4','video','طريقة تركيب المساند',63,['d:carp','d:del'])];ra.note='القماش مخمل.';
const rec={...blank(),client:{nick:'أم خالد',name:'فاطمة',phone:'0567778899',emirate:'عجمان'},items:[ra],media:[M('g1','audio','ملاحظة عامة: موعد التسليم',25,['all'])],no:15,noFinal:true,status:'saved'};
const tall=S('U',{A:'700',B:'400',C:'400'});tall.note=Array.from({length:14},(_,i)=>`سطر ملاحظة رقم ${i+1}: تفاصيل إضافية للورشة حول التشطيب والقماش والتطريز والتركيب في الموقع.`).join('\n');
const many={...blank(),client:{nick:'فندق الواحة',name:'',phone:'',emirate:'أبوظبي'},items:[tall],media:Array.from({length:16},(_,i)=>M('x'+i,i%2?'video':'audio','تسجيل رقم '+(i+1),30+i,['all'])),no:99,noFinal:true,status:'saved'};
window.__S={short,long,rec,many};return 1})()"""
async_gen=r"""(async()=>{const [o,only,aud,secs]=%s;const O=JSON.parse(JSON.stringify(__S[o]));const r=await makeSheet(O,only,aud,secs?{secs}:{});return [b64e(r.bytes),r.pages,r.filename]})()"""
def gen(pg,name,o,only=None,aud='all',secs=None):
    b,n,fn=pg.evaluate('c=>__ev(c)',async_gen%json.dumps([o,only,aud,secs]))
    open(f'/tmp/t/o5/{name}.pdf','wb').write(base64.b64decode(b));print(name,n,'pages',fn);return n
if __name__=='__main__':
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    be=Backend();ctx,A=phone(b,be,'A');E(A,SETUP)
    gen(A,'short','short');gen(A,'long','long')
    for d in ['carp','sew','dye','qc','del']:gen(A,'dept-'+d,'long',None,'d:'+d)
    gen(A,'rec-all','rec');gen(A,'rec-carp','rec',None,'d:carp');gen(A,'rec-w1','rec',None,'w:w1');gen(A,'many','many')
    print('errs',A.errs)
