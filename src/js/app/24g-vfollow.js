/* =====================================================================
   24/12 (his remark): a follow-up by voice goes through the page's own steps, in their order — not one sentence saved as it is:
   whose is it (an order, or a client without one) → the kind → the department → the worker → pictures and recordings (by his hand) → the note → «حفظ المتابعة» (by his hand).
   It works on the real page (05b-follow.js, 05c-fab-pick.js): he sees each answer land and can touch it himself. One question at a time, like the new order (24e-vorder.js).
   ===================================================================== */
let FV=null;
const fqOn=()=>!!FV&&(view==='fpick'||(view==='fedit'&&!!FE&&FE.isNew));
const fqKeep=()=>{FV.h.push(JSON.stringify({v:view,w:FV.w,a:FV.a,e:FE?{...FE,files:[]}:null}));if(FV.h.length>15)FV.h.shift()};
/* the question of now, read from the page itself: what he did by hand counts as answered */
function fqNow(all){if(!fqOn())return null;const A=FV.a,ch=(id,q,o,set,x)=>({id,q,t:'opt',o,set,n:'',...x});
 if(view==='fpick'){if(!FV.w)return ch('w','لطلبية موجودة، ولا لزبون بدون طلبية؟',[['طلبية موجودة','o'],['زبون بدون طلبية','c']],v=>{FV.w=v;FP={t:v,q:''};render(true)},{ns:1});
  return {id:'who',q:FV.w==='o'?'شنو رقم الطلبية ولا اسم الزبون؟':'شنو اسم الزبون؟',t:'txt',o:[],ns:1,set:()=>{},pick:s=>{const d=(s.match(/\d+/)||[])[0];
    if(FV.w==='o'){const q=lvNorm(s),L=fabOrders(),H=d?L.filter(o=>+o.no===+d):L.filter(o=>q.length>1&&lvNorm((o.client||{}).nick+' '+(o.client||{}).name).includes(q));if(H.length!==1)return {error:H.length?'أكثر من طلبية. اسأله أي رقم':'لا توجد طلبية بهذا الاسم أو الرقم',orders:H.slice(0,8).map(o=>({no:+o.no,client:dn(o.client),products:prodKinds(o)}))};fabGo(H[0].id);return {t:oNo(H[0])}}
    const q=lvNorm(s),G=fabGroups('').filter(g=>lvNorm(g.name).includes(q)&&q.length>1),E=G.filter(g=>lvNorm(g.name)===q),g=E.length===1?E[0]:G.length===1?G[0]:null;if(!g)return {error:G.length?'أكثر من زبون بهذا الاسم':'لا يوجد زبون بهذا الاسم',clients:G.slice(0,8).map(x=>x.name)};fNewNoOrder(g);return {t:g.name}}}}
 const f=FE.f;if(!f.type)return all?[]:ch('type','شنو نوع المتابعة؟',FT.map(t=>[t[1],t[0]]),v=>{const b=document.querySelector('[data-fet="'+v+'"]');if(b)b.click()},{ns:1});
 const G=feGroups(f,true),at=k=>G.findIndex(g=>g.includes(k)),W=d=>staff.workers.filter(w=>w.name&&(!d||w.dept===d)),Q=[];
 G.flat().forEach(k=>{const s={st:at(k)};
  if(k==='title')Q.push({id:'title',q:'شنو العمل المطلوب؟',t:'txt',o:[],ns:1,has:!!String(f.title||'').trim(),set:v=>{f.title=v},...s});
  if(k==='dept'){Q.push(ch('dept','شنو القسم المسؤول؟',staff.depts.filter(d=>d.name).map(d=>[d.name,d.id]),v=>{f.dept=v;const w=staff.workers.find(x=>x.id===f.worker);if(w&&w.dept!==v)f.worker=''},{has:!!f.dept,...s}));const L=W(f.dept);if(L.length)Q.push(ch('worker','شكون العامل المسؤول؟',L.map(w=>[w.name,w.id]),v=>{f.worker=v;if(!f.dept)f.dept=(staff.workers.find(w=>w.id===v)||{}).dept||''},{has:!!f.worker,...s}))}
  if(k==='media')Q.push(ch('media','اضغط زر الصور، ومن بعد قول التالي.',[['التالي','']],()=>{},{go:1,light:'[data-fefiles]',...s}));
  if(k==='note')Q.push({id:'note',q:f.desc?'الملاحظة: '+f.desc+'. مزيانة؟':'شنو الملاحظة؟',t:'txt',o:[[f.desc?'نعم':'بدون','']],set:v=>fqNote(v),...s});
  if(k==='fee')Q.push({id:'fee',q:'شحال المبلغ؟',t:'num',o:[],min:1,max:1e7,ns:1,has:+FE.fin.amount>0,set:v=>{FE.fin.amount=v},...s});
  if(k==='collector')Q.push(ch('worker','شكون اللي غادي يحصّل المبلغ؟',staff.workers.filter(w=>w.collect&&w.name).map(w=>[w.name,w.id]),v=>{f.worker=v},{ns:1,has:!!f.worker,...s}));
  if(k==='pstat')Q.push(ch('pstat','شنو حالة الدفع؟',FPAY.map(([k,n])=>[n,k]),v=>{FE.fin.pstat=v},s))});
 if(all)return Q;return Q.find(q=>!A[q.id]&&!q.has)||{id:'end',end:1,st:G.length-1}}
/* the note already there: «نعم» keeps it, «زيد …» adds to it, anything else is the corrected note (his remark of 24/12) */
function fqNote(v){const f=FE.f,n=lvNorm(v);if(!v||(f.desc&&VQ_YES.includes(n)))return;const m=/^(زيد|أضف|اضف|زيدها|ضيف)(\s+عليها)?\s*[:،]?\s+(.+)$/.exec(v.trim());if(m&&f.desc)f.desc=f.desc+'، '+m[3];else f.desc=(f.desc?v.trim().replace(/^لا\s*[،,:]?\s+/,''):v.trim())}
/* correct an answer given before, at any moment before «حفظ» */
const FQ_NM={note:/ملاحظ|وصف/,title:/عمل|عنوان/,dept:/قسم/,worker:/عامل|مسوول|مسؤول/,fee:/مبلغ/,pstat:/دفع/};
function fqFix(a){const n=lvNorm(a.name),v=String(a.value??'').trim();if(FE&&!v){const id=/نوع/.test(n)?'type':['dept','worker','pstat'].find(k=>FQ_NM[k].test(n));if(id)return fqRe(id)}if(/نوع/.test(n)&&FE){const r=vqVal({t:'opt',o:FT.map(t=>[t[1],t[0]])},v,-1);if(r.error)return r;fqKeep();FE.f.type=r.v;FE.step=0;render(true);return {corrected:'نوع المتابعة',value:r.t,...fqTell()}}
 if(!FE)return null;feRead();const q=fqNow(1).find(x=>FQ_NM[x.id]&&FQ_NM[x.id].test(n));if(!q)return null;fqKeep();const f=FE.f;let t=v;if(q.id==='note')f.desc=v;else if(q.id==='title'){if(!v)return {error:'هذه الخانة ضرورية'};f.title=v}else{const r=vqVal(q,v,-1);if(r.error){FV.h.pop();const w=q.id==='worker'&&staff.workers.find(w=>w.name&&lvNorm(w.name)===lvNorm(v)),d=w&&staff.depts.find(d=>d.id===w.dept);if(d)return {error:w.name+' في قسم '+d.name+'. اسأله: نبدلو القسم حتى هو؟ إذا وافق: fill القسم ثم fill العامل',choices:q.o.map(x=>x[0])};return {error:r.error,choices:q.o.map(x=>x[0])}}q.set(r.v);t=r.t}FV.a[q.id]=1;if(!f.worker&&['dept','type'].includes(q.id))delete FV.a.worker;render(true);return {corrected:a.name,value:t,...fqTell()}}
/* «change the department», without saying which: its question again, and what hangs on it */
function fqRe(id){feRead();const f=FE.f;if(id!=='type'&&!fqNow(1).some(q=>q.id===id))return null;fqKeep();if(id==='type'){f.type='';FE.step=0}else if(id==='pstat')FE.fin.pstat='';else{f.worker='';delete FV.a.worker;if(id==='dept')f.dept=''}delete FV.a[id];render(true);return {reopened:true,...fqTell()}}
/* 24/12 (his remark: the wrong department chosen, its workers asked, and no way to change it): while one question is open he may speak of another one — its name («no, the department»), or one of its choices («upholstery») */
function fqMove(s,strict){if(!FE)return null;feRead();const n=lvNorm(s).replace(/[^\u0621-\u064aa-z0-9 ]/g,' ').replace(/\s+/g,' ').trim(),f=FE.f,now=fqNow().id,T={type:FT.map(t=>t[1])};if(!f.type)return null;fqNow(1).forEach(q=>{if(q.t==='opt'&&q.o.length&&q.id!==now&&!q.go)T[q.id]=q.o.map(x=>x[0])});
 const nm={type:'النوع',dept:'القسم',worker:'العامل',pstat:'الدفع'},said=Object.keys(T).filter(k=>nm[k]&&(k==='type'?/نوع/:FQ_NM[k]).test(n)),has=k=>T[k].filter(o=>(' '+n+' ').replace(/ (ل|ب|و|لل|ال)(?=\S)/g,' ').includes(' '+lvNorm(o).replace(/^ال/,'')+' ')||(n.length>3&&lvNorm(o)===n));
 for(const k of said.length?said:strict?[]:Object.keys(T).filter(k=>nm[k])){const H=has(k);if(H.length===1)return fqFix({name:nm[k],value:H[0]})}
 return said.length===1&&(/بدل|غير|غلط|صحح|رجع|لا|خطا|ماشي/.test(n)||n.split(' ').length<3)?fqRe(said[0]):null}
function fqShow(){const q=fqNow();FV.last=q&&q.id;FV.qt=Date.now();if(q&&q.st!=null&&FE&&FE.step!==q.st){FE.step=q.st;render(true)}if(q&&q.id==='media')hvPick(()=>{const b=document.querySelector('[data-fefiles]');if(b)b.click()},'إضافة صور أو تسجيلات',1);else hvPickOff();const s=q&&(q.end?'[data-fesave]':q.light),b=s&&document.querySelector(s);if(b)hvLight(b);return q}
function fqTell(){const q=fqShow();return !q?{done:true}:q.end?{done:true,ask:'أكّد: حفظ المتابعة',next:'زر الحفظ مضاء. يضغطه بيده.'}:{ask:q.q,...(q.o.length?{choices:q.o.map(x=>x[0])}:{})}}
function fqStart(o,a){if(fqOn())return {error:'هناك متابعة مفتوحة لم تُحفظ. أكملها معه، أو يلغيها من الشاشة',...fqTell()};if(!lvFree())return {error:'هناك صفحة مفتوحة للتعديل. اطلب منه أن يحفظها أو يغلقها أولاً.'};if(+a.no&&!o)return {error:'لا توجد طلبية بهذا الرقم'};
 voClose();FV={a:{},h:[],w:'',qt:0,last:''};if(o)fabGo(o.id);else fabClients();const t=String(a.text||'').trim().slice(0,500);if(t)FV.t=t;fqText();return fqTell()}
/* the words he said at first are his note, never the whole follow-up */
function fqText(){if(FV&&FV.t&&FE&&view==='fedit'&&!FE.f.desc){FE.f.desc=FV.t;FV.t='';render(true)}}
function fqTool(n,a){const q=fqNow();if(n==='draft_back'){const s=FV.h.pop();if(!s)return {error:'هذا أول سؤال',...fqTell()};const x=JSON.parse(s),F=FE&&FE.files;view=x.v;FV.w=x.w;FV.a=x.a;FE=x.e;if(FE)FE.files=F||[];render(true);return fqTell()}
 if(q&&q.end&&n==='draft_answer'&&FE){const m=fqMove(a.value);if(m)return m}
 if(!q||q.end)return {...(n==='draft_answer'?{error:'انتهت الأسئلة. إذا كان يصحح جواباً، استعمل fill باسم الخانة والنص الصحيح كاملاً'}:{}),...fqTell()};if(FE)feRead();if(Date.now()-FV.qt<2000)return {error:'لم يجب بعد. اسأله هذا السؤال وانتظر جوابه',ask:q.q,choices:q.o.map(x=>x[0])};
 if(n==='draft_skip'){if(q.ns)return {error:'هذا السؤال لا يمكن تركه',ask:q.q};fqKeep();FV.a[q.id]=1;return fqTell()}if(n!=='draft_answer')return {error:'اسأله هذا السؤال',ask:q.q};
 if(n==='draft_answer'&&FE){const m=(q.t!=='txt'||/^(لا )?(بدل|غير|صحح)/.test(lvNorm(a.value)))&&!q.go&&fqMove(a.value,1);if(m)return m}
 if(q.pick){fqKeep();const r=q.pick(String(a.value||''));if(r.error){FV.h.pop();FV.qt=Date.now();return {...r,ask:q.q}}fqText();return fqTell()}
 const r=vqVal(q,a.value,-1);if(r.error){const m=n==='draft_answer'&&fqMove(a.value);if(m)return m;FV.qt=Date.now();return {error:r.error,ask:q.q,...(q.o.length?{choices:q.o.map(x=>x[0])}:{})}}fqKeep();FV.a[q.id]=1;q.set(r.v);render(true);return fqTell()}
/* he touched the page himself: the voice is told where he is now */
['click','change'].forEach(ev=>window.addEventListener(ev,e=>{if(!FV||!e.isTrusted||(e.target.closest&&e.target.closest('#lvbar,#vosheet,#lvpick')))return;setTimeout(()=>{if(!FV)return;if(!fqOn()){const ok=view==='follow';if(view==='fedit'||view==='fpick')return;FV=null;hvPickOff();if(window.LV_ON)lvTell(ok?'ضغط حفظ المتابعة، وحُفظت.':'أغلق المتابعة دون حفظ.');return}fqText();const q=fqNow();if(q&&q.id!==FV.last){fqShow();if(window.LV_ON)lvTell('اختار بيده على الشاشة. '+(q.end?'انتهت الأسئلة، يضغط حفظ المتابعة':'السؤال الآن: '+q.q))}},250)},true));
