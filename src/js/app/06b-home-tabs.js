
/* =====================================================================
   24/12 (asked; chosen on the model «الصفحة الرئيسية الجديدة»): the manager's home page. The four statistics cards give way to four buttons in one row —
   مواعيد القياس · الحضور · الطلبيات · المتابعات — and what is under them follows the one pressed, as does the name of the + button.
   No numbers, no filters; «عرض الكل» opens the full page. It opens on the orders. In the bottom bar the statistics stand where the follow-ups were,
   and «المزيد» no longer lists what moved. In a worker's bar «ساعاتي» stands where the clients were.
   ===================================================================== */
let HT='o';
/* 24/12: the order he asked for: orders, follow-ups, appointments, attendance */
const HTABS=[['o','clipboard-list','الطلبيات','طلبية جديدة'],['f','list-checks','المتابعات','إضافة متابعة'],['v','ruler','مواعيد القياس','موعد جديد'],['a','calendar-clock','الحضور','حضور أو غياب']];
/* 26/12 (asked): the worker's home page is made like the manager's: orders, follow-ups and his own attendance; the four statistics cards are gone for him.
   Under «الحضور» and «المتابعات» he has the + ; an order is made by the manager only, so there is no + under «الطلبيات» */
const htMine=()=>{try{return !!fMe()}catch(e){return false}};
const htTabs=()=>CANW()?HTABS:HTABS.filter(([k])=>k==='o'||k==='f'||(k==='a'&&htMine()));
const htK=()=>htTabs().some(x=>x[0]===HT)?HT:'o';
function htWorkerAtt(){const A=attAll().sort(atSort),me=A.filter(x=>atMine(x)&&x.status!=='x'),m=atToday().slice(0,7),L=A.filter(x=>x.status!=='x'&&!atMine(x)).slice(0,HT_N);
 return `${me.length?`<h3 class="ath">ينتظر ردك</h3>${me.map(x=>atCard(x,A,{act:1})).join('')}`:''}${atSumHtml(atSum(A,m))}${L.map(x=>atCard(x,A)).join('')||(me.length?'':htEmpty('لا يوجد شيء مسجل بعد. اضغط «حضور أو غياب» للتسجيل.'))}`}
const HT_N=6,htEmpty=t=>`<div class="empty">${t}</div>`;
const HT_BODY={
 v:()=>{const T=atToday(),L=vsMine(),now=L.filter(v=>vsWait(v)||v.d<=T).sort((a,b)=>vsWait(b)-vsWait(a)||(a.d+a.t).localeCompare(b.d+b.t)),nx=L.filter(v=>!now.includes(v));return ['المواعيد القادمة','data-view="visits"',[...now,...nx].slice(0,HT_N).map(vsRow).join('')||htEmpty('لا توجد مواعيد قادمة.')]},
 a:()=>!CANW()?['ساعاتي هذا الشهر','data-htall="a"',htWorkerAtt()]:['طلبات العمال','data-htall="a"',atBoard(attAll()),'الأرشيف'],
 o:()=>['آخر الطلبيات','data-allorders',(()=>{/* 25/12: an order whose client waits for an answer is first, and never cut */const L=orders.map(o=>[o,cqNew(o.id)?1:0]).filter(([o,q])=>q||!oArc(o)).sort((a,b)=>b[1]-a[1]||(b[0].ts||0)-(a[0].ts||0));return L.slice(0,Math.max(5,L.filter(x=>x[1]).length)).map(x=>x[0])})().map(homeCard).join('')||htEmpty(CANW()?'لا توجد طلبيات بعد. اضغط «طلبية جديدة» لتسجيل أول طلبية.':'لا توجد طلبيات بعد.')],
 f:()=>{const C=crSort(crSvc().filter(r=>r.status==='new')),L=follows.filter(f=>!f.deleted&&!f.proposed&&FOPEN(f.status)).sort((a,b)=>fLate(b)-fLate(a)||!!b.urgent-!!a.urgent||(b.no||0)-(a.no||0));return ['المتابعات المفتوحة','data-htall="f"',[...C.map(crCard),...L.map(f=>fCard(f))].slice(0,HT_N).join('')||htEmpty('لا توجد متابعات مفتوحة.')]}};
function hTabs(){const K=htK(),[t,all,h,al]=HT_BODY[K]();/* the first drawing of the app comes before 24b is read */try{Object.assign(ATV,{hm:0,dep:null,tab:'w'})}catch(e){}return `<div class="ht4" style="--n:${htTabs().length}" role="tablist" aria-label="أقسام الرئيسية">${htTabs().map(([k,ic,n])=>`<button role="tab" data-ht="${k}" aria-selected="${K===k}"><i data-lucide="${ic}"></i><span>${n}</span></button>`).join('')}</div>
 <div class="sechead"><h3>${t}</h3><button class="btn" ${all}>${al||'عرض الكل'}<i data-lucide="chevron-left"></i></button></div>${h}`}
/* what the + makes on the page of now */
const fabCtx=()=>CANW()?view==='home'?HT:view==='visits'?'v':view==='att'?'a':view==='follows'?'f':'o':view==='home'?htK():view==='att'&&htMine()?'a':view==='follows'&&fabCanFollow()?'f':'o';
/* the worker's + : on his home page (follow-ups, attendance) and on his attendance page */
const fabOnW=()=>{if(CANW()||!window.AUTH||!AUTH.active())return false;const k=fabCtx();return (view==='home'||(view==='att'&&!ATV.p))&&(k==='a'||(k==='f'&&fabCanFollow()))};
const fabName=()=>{const k=fabCtx();return !CANW()&&k==='f'?'متابعة جديدة':HTABS.find(x=>x[0]===k)[3]};
function vsNewOpen(){VSV.f=vsFormNew();VSV.err='';VSQ.q='';VSQ.n=null;view='visit';render();window.scrollTo(0,0)}
/* 24/12: «حضور» itself is not kept in the app yet (who has no absence was there); it joins this list once he says what it records */
const htAttSheet=()=>cncSheet(`<h3 id="shtt">حضور أو غياب</h3><div class="shb htat">${[['abs','user-x','تسجيل غياب'],['ot','alarm-clock-plus','ساعات إضافية'],['leave','calendar-off',CANW()?'إجازة':'طلب إجازة']].map(([k,i,n])=>`<button class="btn" data-hat="${k}"><i data-lucide="${i}"></i>${n}</button>`).join('')}</div><button class="btn cancel" data-cncx>إغلاق</button>`);
function fabGoCtx(k){if(k==='v')vsNewOpen();else if(k==='a')htAttSheet();else fabClients()}
/* the bottom bar: the statistics for the manager, the follow-ups for a worker */
/* 26/12 (asked): a worker has «ساعاتي» where the clients were */
function htBarMe(){const c=document.querySelector('#tabbar [data-view=clients],#tabbar [data-view=att]'),w=CANW()?'clients':'att';if(!c||c.dataset.view===w)return;c.dataset.view=w;c.innerHTML=w==='att'?'<i data-lucide="calendar-clock"></i>ساعاتي':'<i data-lucide="users"></i>الزبائن'}
function htBar(){htBarMe();const b=document.querySelector('#tabbar [data-view=follows],#tabbar [data-view=stats]'),w=CANW()?'stats':'follows';if(!b)return;/* 25/12 (his order): the manager's bar is home, clients, +, statistics, more; the worker's stays home, follow-ups, +, clients, more */{const T=b.parentNode,c=T.querySelector('[data-view=clients],[data-view=att]'),f=T.querySelector('.fab'),m=CANW()?[c,b]:[b,c];if(c&&f&&f.previousElementSibling!==m[0]){T.insertBefore(m[0],f);f.after(m[1])}}if(b.dataset.view===w)return;b.dataset.view=w;b.innerHTML=w==='stats'?'<i data-lucide="chart-column"></i>الإحصائيات':'<i data-lucide="list-checks"></i>المتابعات'}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ht],[data-htall],[data-hat],#hmain [data-atact],#hmain [data-atopen],#hmain [data-atdo],#hmain [data-atdep]');if(!b)return;const d=b.dataset;
 if(d.ht){HT=d.ht;render(true);return}
 if(d.hat){$('#shsheet').hidden=true;const fromHome=view==='home'||CANW();ATV.w='';atNew(d.hat,1);ATV.hm=fromHome?1:0;window.scrollTo(0,0);return}
 if(d.htall){if(d.htall==='a'){Object.assign(ATV,{p:'',tab:'a',dep:null,hm:0,w:'',f:null,act:null});view='att'}else{CRV.tab='i';view='follows'}render();window.scrollTo(0,0);return}
 if(view!=='home')return;
 if(d.atact){const i=d.atact.indexOf(':'),k=d.atact.slice(0,i),id=d.atact.slice(i+1),x=attAll().find(y=>y.id===id);if(!x)return;attGo(id);ATV.hm=1;ATV.act={k,id,h:x.h||x.h0||60,why:'',no:null};render(true);const c=document.querySelector('.atact');if(c)c.scrollIntoView({block:'center'});return}
 if(d.atdo){const i=d.atdo.indexOf(':');atDo(d.atdo.slice(0,i),d.atdo.slice(i+1)).then(()=>{if(view==='home')render(true)});return}
 if(d.atdep!=null){Object.assign(ATV,{p:'',tab:'w',dep:d.atdep,hm:1,w:'',f:null,act:null});view='att';render();window.scrollTo(0,0);return}
 if(d.atopen){Object.assign(ATV,{tab:'w',w:'',dep:null});attGo(d.atopen);ATV.hm=1;window.scrollTo(0,0)}});
