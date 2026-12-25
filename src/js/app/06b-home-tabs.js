
/* =====================================================================
   24/12 (asked; chosen on the model «الصفحة الرئيسية الجديدة»): the manager's home page. The four statistics cards give way to four buttons in one row —
   مواعيد القياس · الحضور · الطلبيات · المتابعات — and what is under them follows the one pressed, as does the name of the + button.
   No numbers, no filters; «عرض الكل» opens the full page. It opens on the orders. In the bottom bar the statistics stand where the follow-ups were,
   and «المزيد» no longer lists what moved. The worker's home page and bar stay as they are.
   ===================================================================== */
let HT='o';
/* 24/12: the order he asked for: orders, follow-ups, appointments, attendance */
const HTABS=[['o','clipboard-list','الطلبيات','طلبية جديدة'],['f','list-checks','المتابعات','إضافة متابعة'],['v','ruler','مواعيد القياس','موعد جديد'],['a','calendar-clock','الحضور','حضور أو غياب']];
const HT_N=6,htEmpty=t=>`<div class="empty">${t}</div>`;
const HT_BODY={
 v:()=>{const T=atToday(),L=vsMine(),now=L.filter(v=>vsWait(v)||v.d<=T).sort((a,b)=>vsWait(b)-vsWait(a)||(a.d+a.t).localeCompare(b.d+b.t)),nx=L.filter(v=>!now.includes(v));return ['المواعيد القادمة','data-view="visits"',[...now,...nx].slice(0,HT_N).map(vsRow).join('')||htEmpty('لا توجد مواعيد قادمة.')]},
 a:()=>['طلبات العمال','data-htall="a"',atBoard(attAll()),'الأرشيف'],
 o:()=>['آخر الطلبيات','data-allorders',(()=>{/* 25/12: an order whose client waits for an answer is first, and never cut */const L=orders.map(o=>[o,cqNew(o.id)?1:0]).filter(([o,q])=>q||!oArc(o)).sort((a,b)=>b[1]-a[1]||(b[0].ts||0)-(a[0].ts||0));return L.slice(0,Math.max(5,L.filter(x=>x[1]).length)).map(x=>x[0])})().map(homeCard).join('')||htEmpty('لا توجد طلبيات بعد. اضغط «طلبية جديدة» لتسجيل أول طلبية.')],
 f:()=>{const C=crSort(crSvc().filter(r=>r.status==='new')),L=follows.filter(f=>!f.deleted&&!f.proposed&&FOPEN(f.status)).sort((a,b)=>fLate(b)-fLate(a)||!!b.urgent-!!a.urgent||(b.no||0)-(a.no||0));return ['المتابعات المفتوحة','data-htall="f"',[...C.map(crCard),...L.map(f=>fCard(f))].slice(0,HT_N).join('')||htEmpty('لا توجد متابعات مفتوحة.')]}};
function hTabs(){const [t,all,h,al]=HT_BODY[HT]();/* the first drawing of the app comes before 24b is read */try{Object.assign(ATV,{hm:0,dep:null,tab:'w'})}catch(e){}return `<div class="ht4" role="tablist" aria-label="أقسام الرئيسية">${HTABS.map(([k,ic,n])=>`<button role="tab" data-ht="${k}" aria-selected="${HT===k}"><i data-lucide="${ic}"></i><span>${n}</span></button>`).join('')}</div>
 <div class="sechead"><h3>${t}</h3><button class="btn" ${all}>${al||'عرض الكل'}<i data-lucide="chevron-left"></i></button></div>${h}`}
/* what the + makes on the page of now */
const fabCtx=()=>CANW()?view==='home'?HT:view==='visits'?'v':view==='att'?'a':view==='follows'?'f':'o':view==='follows'&&fabCanFollow()?'f':'o';
const fabName=()=>{const k=fabCtx();return !CANW()&&k==='f'?'متابعة جديدة':HTABS.find(x=>x[0]===k)[3]};
function vsNewOpen(){VSV.f=vsFormNew();VSV.err='';VSQ.q='';VSQ.n=null;view='visit';render();window.scrollTo(0,0)}
/* 24/12: «حضور» itself is not kept in the app yet (who has no absence was there); it joins this list once he says what it records */
const htAttSheet=()=>cncSheet(`<h3 id="shtt">حضور أو غياب</h3><div class="shb htat">${[['abs','user-x','تسجيل غياب'],['ot','alarm-clock-plus','ساعات إضافية'],['leave','calendar-off','إجازة']].map(([k,i,n])=>`<button class="btn" data-hat="${k}"><i data-lucide="${i}"></i>${n}</button>`).join('')}</div><button class="btn cancel" data-cncx>إغلاق</button>`);
function fabGoCtx(k){if(k==='v')vsNewOpen();else if(k==='a')htAttSheet();else fabClients()}
/* the bottom bar: the statistics for the manager, the follow-ups for a worker */
function htBar(){const b=document.querySelector('#tabbar [data-view=follows],#tabbar [data-view=stats]'),w=CANW()?'stats':'follows';if(!b)return;/* 25/12 (his order): the manager's bar is home, clients, +, statistics, more; the worker's stays home, follow-ups, +, clients, more */{const T=b.parentNode,c=T.querySelector('[data-view=clients]'),f=T.querySelector('.fab'),m=CANW()?[c,b]:[b,c];if(c&&f&&f.previousElementSibling!==m[0]){T.insertBefore(m[0],f);f.after(m[1])}}if(b.dataset.view===w)return;b.dataset.view=w;b.innerHTML=w==='stats'?'<i data-lucide="chart-column"></i>الإحصائيات':'<i data-lucide="list-checks"></i>المتابعات'}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ht],[data-htall],[data-hat],#hmain [data-atopen],#hmain [data-atdo],#hmain [data-atdep]');if(!b)return;const d=b.dataset;
 if(d.ht){HT=d.ht;render(true);return}
 if(d.hat){$('#shsheet').hidden=true;ATV.w='';atNew(d.hat,1);ATV.hm=1;window.scrollTo(0,0);return}
 if(d.htall){if(d.htall==='a'){Object.assign(ATV,{p:'',tab:'a',dep:null,hm:0,w:'',f:null,act:null});view='att'}else{CRV.tab='i';view='follows'}render();window.scrollTo(0,0);return}
 if(view!=='home')return;
 if(d.atdo){const i=d.atdo.indexOf(':');atDo(d.atdo.slice(0,i),d.atdo.slice(i+1)).then(()=>{if(view==='home')render(true)});return}
 if(d.atdep!=null){Object.assign(ATV,{p:'',tab:'w',dep:d.atdep,hm:1,w:'',f:null,act:null});view='att';render();window.scrollTo(0,0);return}
 if(d.atopen){Object.assign(ATV,{tab:'w',w:'',dep:null});attGo(d.atopen);ATV.hm=1;window.scrollTo(0,0)}});
