/* ======================================================================
   V6 — home page, tab bar, More, trash
   ====================================================================== */
const fmtDay=t=>{if(!t)return'';const d=new Date(t),z=n=>String(n).padStart(2,'0');return `${z(d.getDate())}/${z(d.getMonth()+1)}/${d.getFullYear()}`};
const oCreated=o=>{const m=/^o([0-9a-z]{8})/.exec(o.id||'');const t=m?parseInt(m[1],36):0;return t>1e12&&t<4e12?t:(o.ts||0)};
const prodKinds=o=>{const n=[];(o.items||[]).forEach(it=>{const s=it.type==='salon'?'صالون '+(SHAPES[it.shape]?SHAPES[it.shape].n:'')+svTail(it):it.type==='curtain'?'ستارة'+(cshape(it)!=='I'?' '+CSH[cshape(it)]:''):itemTitle(it);if(!n.includes(s.trim()))n.push(s.trim())});return n.join(' · ')||'بدون منتجات'};
let lastEdit={id:null,t:0};const scrollMem={};let backView='home';
/* mini diagram of the first measurable product (salon plan or curtain) */
/* simple curtain pictogram for cards (no labels or arrows): rail + side panels + centre sheer */
function curtainMini(it){const n=Math.min(3,+it.layers||1);let g='<line x1="6" y1="8" x2="58" y2="8" stroke="#3a3f4a" stroke-width="3" stroke-linecap="round"/>';
 const panel=(x,w,c)=>{let r=`<rect x="${x}" y="10" width="${w}" height="32" fill="${c}" stroke="#8a6a3a" stroke-width=".8"/>`;for(let k=1;k<4;k++)r+=`<line x1="${x+w*k/4}" y1="10" x2="${x+w*k/4}" y2="42" stroke="#8a6a3a" stroke-opacity=".35" stroke-width=".7"/>`;return r};
 if(n>1)g+=panel(20,24,'#e9e2d2');g+=panel(8,13,'#c9a97a')+panel(43,13,'#c9a97a');
 return `<span class="mini" aria-hidden="true"><svg width="64" height="48" viewBox="0 0 64 48">${g}</svg></span>`}
function drawMinis(){document.querySelectorAll('svg[data-mini]').forEach(sv=>{const[id,i]=sv.dataset.mini.split(':');const o=orders.find(x=>x.id===id)||trash.o.find(x=>x.id===id);const it=o&&o.items[+i];if(!it)return;try{drawPlan(sv,JSON.parse(JSON.stringify(it)),null,'mini')}catch(e){}})}
function homeCard(o){const fresh=lastEdit.id===o.id&&Date.now()-lastEdit.t<90000,cx=o.status==='canceled';
 const card=`<div class="item ocard hcard${fresh?' fresh':''}" data-open="${o.id}" role="button" tabindex="0" aria-label="فتح طلبية ${esc(dn(o.client))}"><span class="opw">${orderPics(o)}<span class="ono">${oNo(o)?esc(oNo(o)):'<small>رقم مؤقت</small>'}</span></span>
 <div class="grow"><b>${esc(dn(o.client))}</b><span class="meta pk">${esc(prodKinds(o))}</span>${stChip(o)}${dlvChip(o)}${cqChip(o)}${fOpenOf(o)?`<span class="stc fo"><i data-lucide="list-checks"></i>${fOpenOf(o)} متابعة</span>`:''}${fMgr()&&fMoneyOf(o)?'<span class="stc hot">مبلغ للتحصيل</span>':''}${fresh?'<span class="stc fr">تم التعديل الآن</span>':''}${oArc(o)?'<span class="stc arc">مؤرشفة</span>':''}</div>${arcBtn(o)}</div>`;if(!CANW())return card;/* 27/12: a worker has nothing to swipe: cancelling and deleting are the manager's */
 return `<div class="sw ${cx?'cx':''}${oDeliv(o)?' one':''}" data-sw="${o.id}"><div class="acts">${oDeliv(o)?(arcCan(o)&&!oArc(o)?`<button class="a-can" data-arcask="${o.id}"><i data-lucide="archive"></i>أرشفة</button>`:''):`${cx?`<button class="a-res" data-restore="${o.id}"><i data-lucide="rotate-ccw"></i>استرجاع</button>`:`<button class="a-can" data-cancelo="${o.id}"><i data-lucide="ban"></i>إلغاء</button>`}<button class="a-del" data-askdel="${o.id}"><i data-lucide="trash-2"></i>حذف</button>`}</div>
 ${card}</div>`}
/* 18/12: the search bar no longer takes a line of the home page — a magnifier beside the bell opens it (and closes it,
   clearing the search); the keyboard does not come up by itself. The green head is lower (medium). */
let HSO=false;
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-hsopen]');if(!b)return;HSO=!HSO;const l=document.querySelector('.hsearch'),i=document.querySelector('[data-hsearch]');b.setAttribute('aria-expanded',HSO?'true':'false');if(l)l.hidden=!HSO;if(!HSO&&i){i.value='';homeSearch('')}});
/* 27/12 (his choice): a worker's account button stays in its place on the account page, golden; pressed again it goes back */
const acIb=on=>`<button class="ib" data-view="${on?'home':'account'}" aria-label="الحساب" aria-pressed="${!!on}"><i data-lucide="user-round"></i></button>`;
const acHead=()=>`<div class="hero hmid"><div class="top"><div class="hside">${bellBtn()}</div><div class="logo"><img src="${logoHero()}" alt="${esc(settings.company||'أصالة مكناس')}"></div><div class="hside end">${acIb(1)}</div></div></div>`;
function vHome(){
 /* 25/12 (his choices on the model): the manager's head has the bell on one side and the search on the other; his account is in «المزيد», the announcement on the alerts page. A worker's «المزيد» has no account line, so his head stays */
 /* 31/12 (asked): the search has its own button in the bar below (vFind); the manager's account is back in the head, in its place */
 const sb=`<button class="ib" data-hsopen aria-label="بحث" aria-expanded="${HSO?'true':'false'}"><i data-lucide="search"></i></button>`;
 return `<div class="hero hmid"><div class="top"><div class="hside">${bellBtn()}${CANW()?'':sb}</div><div class="logo"><img src="${logoHero()}" alt="${esc(settings.company||'أصالة مكناس')}"></div><div class="hside end">${acIb(0)}</div></div>
 <label class="hsearch" ${HSO?'':'hidden'}><span class="sr" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">بحث سريع</span><i data-lucide="search"></i><input data-hsearch type="search" placeholder="اسم، هاتف، رقم طلبية" aria-label="بحث بالاسم أو الهاتف أو رقم الطلبية" autocomplete="off" enterkeyhint="search"><button class="hclear" data-hclear aria-label="مسح البحث" hidden><i data-lucide="x"></i></button></label></div>
 <div id="ualert">${unsyncAlert()}</div><div id="hres"></div>
 <div id="hmain">
 ${CANW()?'':vsHome()}${hTabs()}</div>`}
/* search: instant, one mixed list (no grouping by type), clients without orders included */
/* 31/12 (asked): the manager's search, a page of the bar below; what was written stays when he comes back from an order */
let FQ='';
function vFind(){return `<h2>بحث</h2><label class="hsearch find"><span class="sr" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">بحث سريع</span><i data-lucide="search"></i><input data-hsearch type="text" value="${esc(FQ)}" placeholder="اسم، هاتف، رقم طلبية" aria-label="بحث بالاسم أو الهاتف أو رقم الطلبية" autocomplete="off" enterkeyhint="search"><button class="hclear" data-hclear aria-label="مسح البحث" hidden><i data-lucide="x"></i></button></label><div id="hres"></div><div id="hmain"></div>`}
const fndGo=()=>{if(view!=='find')return;const i=document.querySelector('[data-hsearch]');if(i){i.focus({preventScroll:true});i.select&&i.value&&i.select()}};
function homeSearch(q){if(view==='find')FQ=q;const box=$('#hres'),main=$('#hmain'),cl=document.querySelector('[data-hclear]');if(cl)cl.hidden=!q;if(!box)return;if(!q.trim()){box.innerHTML='';main.hidden=false;return}main.hidden=true;
 const r=[...orders.filter(o=>!oWait(o)&&hMatch(o,q)).map(o=>({t:o.ts||0,h:homeCard(o)})),...clients.filter(c=>cMatch(c,q)).map(c=>({t:c.ts||0,h:`<button class="item rclient" data-cprof="${c.id}" style="width:100%;text-align:start;cursor:pointer"><span class="ic"><i data-lucide="user-round"></i></span><span class="grow"><b>${esc(dn(c))}</b><small>${c.phone?`<span dir="ltr">${esc(c.phone)}</span>`:'بدون هاتف'}${c.emirate?' · '+esc(c.emirate):''} · ${ordersOf(c.id).length} طلبية</small></span><span class="tag">زبون</span></button>`}))].sort((a,b)=>b.t-a.t);
 box.innerHTML=r.map(x=>x.h).join('')||'<div class="empty">لا توجد نتائج.</div>';icons();drawMinis()}
/* simplified sync indicator + clear alert when data is not synced */
function unsyncAlert(){const[k]=syncState(),pend=Object.keys(dirty).length||mediaPending();if(!(settings.notif||{}).unsynced&&settings.notif)return'';
 if(k==='bad'||(k==='wait'&&pend))return `<button class="warn ualert" data-syncnow role="alert"><i data-lucide="cloud-alert"></i><span><b>بيانات غير متزامنة</b><small>${k==='wait'?'محفوظة على هذا الهاتف، وستُرسل عند عودة الإنترنت.':'اضغط لإعادة المزامنة الآن.'}</small></span></button>`;return''}
/* tab bar: right→left Home · Orders · New · Clients · More (visual order fixed in every language) */
const MOREVIEWS=['more','staff','follows','follow','creq','fedit','trash','backup','settings','xport','stats','cnc','att','wtm','visits','visit','reach','wx','srv','sup','dsg'];
function tabOf(v){return v==='chats'||(v==='chat'&&CH.from==='chats')?'chats':v==='visits'||v==='visit'||(CANW()&&v==='att')||['follows','follow','creq','fedit','fpick'].includes(v)?'home':!CANW()&&v==='att'?'att':v==='client'?'clients':v==='order'||v==='deal'||v==='orders'||v==='chat'?'home':MOREVIEWS.includes(v)||v==='account'?'more':v}
/* More */
/* 22/12: order chosen by the manager on the model */
const DSG=[['lib','swatch-book','مكتبة الأقمشة','MO18'],['woods','palette','ألوان الخشب','MO23'],['models','armchair','موديلات الخشب','MO19'],['sewm','scissors','موديلات الخياطة والمخدات','MO20'],['accs','lamp','الأكسسوارات','MO21']],
 MORE=[['dsg','shapes','عناصر التصميم','MO22'],['visits','ruler','مواعيد القياس','MO13'],['follows','list-checks','المتابعات','MO09'],['cnc','file-cog','ملفات CNC','MO11'],['srv','truck','أرقام الخدمات','MO15'],['sup','package','الموردين','MO16'],['wx','cloud-sun','طقس الغد','MO14'],['att','calendar-clock','الحضور','MO12'],['wtm','clock','أوقات العمل','MO17'],['staff','users','العمال والصلاحيات','MO10'],['stats','chart-column','الإحصائيات','MO08'],['settings','settings','الإعدادات','MO06'],['backup','archive-restore','النسخ الاحتياطي','MO05'],['xport','arrow-down-up','نقل البيانات','MO07'],['trash','trash-2','سلة المحذوفات','MO04']];
/* 01/01/2027 (asked): the manager's own page is opened from the home page only, no longer from here */
function vMore(){const bk=bkIndex(),fail=bk.lastErr&&(!bk.lastOk||bk.lastErr.at>bk.lastOk);
 return `<h2>المزيد</h2><div class="mgrid">${MORE.filter(([v])=>CANW()?!['follows','visits','att','wx'/* 01/01/2027 (asked): in the settings */].includes(v)&&(v!=='dsg'||isAdmin()):v==='wx'||v==='wtm'||v==='srv'||v==='cnc'&&cncSee()/* 26/12: a worker's follow-ups and his hours are in the bar below */).map(([v,ic,n])=>`<button class="mtile" data-view="${v}"><i data-lucide="${ic}"></i><span>${v==='att'&&!CANW()?'ساعاتي':n}</span>${v==='att'&&attWait()?`<em class="mbad">${attWait()}</em>`:''}${v==='backup'&&fail?'<em class="mbad">فشل آخر نسخ</em>':''}${v==='trash'&&(trash.o.length+itTrashAll().length)?`<em>${trash.o.length+itTrashAll().length}</em>`:''}${v==='sup'&&FM.wait()?`<em>${FM.wait()}</em>`:''}${v==='cnc'&&cncUnseen()?`<em class="mbad">${cncUnseen()}</em>`:''}${v==='follows'&&(fUnseen()||follows.some(fLate))?`<em class="${follows.some(fLate)?'mbad':''}">${fUnseen()||follows.filter(fLate).length}</em>`:''}</button>`).join('')}</div>`}
/* 02/01/2027 (asked): «عناصر التصميم»: the library, the wood, the sewing and the accessories together on a page of their own, no longer each in «المزيد». The fabrics and the colours of the wood are two pages; the fronts are with «موديلات الخشب» */
function vDesign(){if(!CANW()||!isAdmin())return lockView('عناصر التصميم');return `${back('more','المزيد')}<h2 style="margin-top:10px">عناصر التصميم</h2><div class="mgrid">${DSG.filter(x=>!moreNo(x[0])).map(([v,ic,n])=>`<button class="mtile" data-view="${v}"><i data-lucide="${ic}"></i><span>${n}</span></button>`).join('')}</div>`}
function itTrashHtml(q){const L=itTrashAll().filter(({o,x})=>!q||hMatch(o,q)||itemTitle(x).includes(q));if(!L.length)return'';
 return `<h3 style="margin-top:16px">المنتجات</h3>${L.map(({o,x})=>`<div class="item"><span class="ic pic1">${pAny(pKind(x))}</span><div class="grow"><b>${esc(itemTitle(x))}</b><small>${oNo(o)?esc(oNo(o))+' · ':''}${esc(dn(o.client))} · <span>حُذف في</span> ${fmtDay(x.deleted)}${(x.fids||[]).length?` · ${x.fids.length} متابعة`:''}</small></div><button class="btn" data-iuntrash="${o.id}:${x.uid}"><i data-lucide="rotate-ccw"></i>استرجاع</button><button class="btn" data-ipurge="${o.id}:${x.uid}" aria-label="حذف نهائي" style="color:#d04545"><i data-lucide="x"></i></button></div>`).join('')}`}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-iuntrash],[data-ipurge]');if(!b||!CANW())return;const[oid,u]=(b.dataset.iuntrash||b.dataset.ipurge).split(':');
 if(b.dataset.iuntrash){itRestore(oid,u);render(true);toast('تم استرجاع المنتج ومتابعاته');return}
 if(!(await needAdmin()))return;if(!(await askDlg({title:'حذف نهائي؟',msg:'يُحذف المنتج مع قياساته وتسجيلاته نهائياً ولا يمكن استرجاعه.',ok:'حذف نهائي',danger:1})))return;itPurge(oid,u);render(true);toast('حُذف المنتج نهائياً')});
/* trash: no automatic deletion (TR06 rejected), search, deletion date, single restore / admin-only hard delete */
let trQuery='';
function vTrash(){const q=trQuery.trim(),m=(k,x)=>!q||(k==='o'?hMatch(x,q):cMatch(x,q));
 const row=(k,x)=>`<div class="item"><span class="ic"><i data-lucide="${k==='o'?'clipboard-list':'user'}"></i></span><div class="grow"><b>${k==='o'&&oNo(x)?esc(oNo(x))+' · ':''}${esc(dn(k==='o'?x.client:x))}</b><small>${k==='o'?esc(prodKinds(x))+' · ':''}<span>حُذفت في</span> ${fmtDay(x.deleted)}</small></div><button class="btn" data-untrash="${k}:${x.id}"><i data-lucide="rotate-ccw"></i>استرجاع</button><button class="btn" data-purge="${k}:${x.id}" aria-label="حذف نهائي" style="color:#d04545"><i data-lucide="x"></i></button></div>`;
 const o=trash.o.filter(x=>m('o',x)),c=trash.c.filter(x=>m('c',x));
 return `<div class="srow"><button class="nav prev" data-view="more"><i data-lucide="chevron-right"></i>المزيد</button></div><div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:10px"><h2 style="margin:0">سلة المحذوفات</h2>${isAdmin()&&trTotal()?`<button class="btn" data-trall style="color:#d04545;flex:none"><i data-lucide="trash-2"></i>مسح الكل</button>`:''}</div><p class="note">تبقى المحذوفات هنا دون مدة محددة. الحذف النهائي من صلاحيات المدير، ويحذف معها تسجيلاتها.</p>
 <input data-trq type="search" value="${esc(trQuery)}" placeholder="بحث في المحذوفات" aria-label="بحث في سلة المحذوفات" style="margin-top:8px">
 <div id="trlist">${o.length?`<h3 style="margin-top:16px">الطلبيات</h3>${o.map(x=>row('o',x)).join('')}`:''}${c.length?`<h3 style="margin-top:16px">الزبائن</h3>${c.map(x=>row('c',x)).join('')}`:''}${o.length||c.length||itTrashAll().length||(fMgr()&&(ftrash.length||crTrash().length)&&!q)?'':`<div class="empty">${q?'لا توجد نتائج.':'السلة فارغة.'}</div>`}${itTrashHtml(q)}${q?'':fTrashHtml()+crTrashHtml()}</div>`}

/* decision of 11/12: «مسح الكل» — manager only; permanently deletes everything in the trash (orders, clients, products, follow-ups) with their recordings, whatever the search */
const trTotal=()=>trash.o.length+trash.c.length+itTrashAll().length+(fMgr()?ftrash.length+crTrash().length:0);
document.addEventListener('click',async e=>{const b=e.target.closest('[data-trall]');if(!b||!CANW())return;e.stopPropagation();
 if(!(await needAdmin()))return;const n=trTotal();if(!n)return;
 if(!(await askDlg({title:'حذف نهائي لكل المحذوفات؟',msg:`سيُحذف ${n} ${n===1?'عنصر':n===2?'عنصران':n<=10?'عناصر':'عنصراً'} مع تسجيلاتها وصورها، ولا يمكن استرجاعها بعد ذلك.`,ok:'نعم، احذف الكل',danger:1})))return;
 hardDelMany('o',trash.o.map(x=>x.id));hardDelMany('c',trash.c.map(x=>x.id));
 itTrashAll().map(({o,x})=>[o.id,x.uid]).forEach(([oid,u])=>itPurge(oid,u));
 if(fMgr()){ftrash.map(f=>f.id).forEach(id=>fCall('follow_purge',{p_id:id},id));crTrash().forEach(r=>crPurge(r.id,false))}
 trQuery='';render(true);toast('أُفرغت سلة المحذوفات')},true);

/* decision of 11/12: the products catalogue was removed (it was linked to nothing); its local copy is cleared */
try{localStorage.removeItem('asalat-products');localStorage.removeItem('asalat-proddirty')}catch(e){}

