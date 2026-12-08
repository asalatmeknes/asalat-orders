/* ======================================================================
   V7 · stage 1 — order statuses (OR01–OR30, NO31 product status)
   ====================================================================== */
const OSTS=[['new','في انتظار التنفيذ'],['work','قيد التنفيذ'],['ready','تم التنفيذ'],['done','تم التسليم'],['paused','موقوفة مؤقتاً'],['canceled','ملغية']];
const ISTS=OSTS.filter(x=>x[0]!=='canceled'&&x[0]!=='paused');
const ostOf=o=>o.status==='canceled'?'canceled':isDraft(o)?'draft':stageOf(o);
const ostName=k=>k==='draft'?'مسودة':(OSTS.find(x=>x[0]===k)||[,k])[1];
const DKEY={work:'start',ready:'finish',done:'delivered',canceled:'canceled',paused:'paused'};
const DNAME={start:'بدء التنفيذ',finish:'انتهاء التنفيذ',delivered:'التسليم',canceled:'الإلغاء',paused:'الإيقاف المؤقت'};
async function canStatus(){return settings.statusAdmin?await needAdmin():true}
/* one transition, with dates (OR18–OR21) */
function applyStatus(o,to){const now=Date.now();o.dates=Object.assign({},o.dates);
 if(to==='canceled'){o.status='canceled';o.dates.canceled=now}
 else if(to==='reactivate'){o.status='saved';delete o.dates.canceled}
 else if(to==='resume'){o.stage=o.prevStage||'new';delete o.prevStage}
 else if(to==='paused'){if(stageOf(o)!=='paused')o.prevStage=stageOf(o);o.stage='paused';o.dates.paused=now}
 else{o.stage=to;if(DKEY[to])o.dates[DKEY[to]]=now;delete o.prevStage}
 o.ts=now}
async function setOrderStatus(id,to){const o=orders.find(x=>x.id===id);if(!o)return;if(isDraft(o)){toast('المسودة تصبح «في انتظار التنفيذ» عند اعتمادها');return}if(!(await canStatus()))return;
 const lbl=to==='reactivate'?'إعادة تفعيل الطلبية':to==='resume'?'استئناف الطلبية إلى «'+ostName(o.prevStage||'new')+'»':'«'+ostName(to)+'»';
 if(!(await askDlg({title:'تغيير حالة الطلبية؟',msg:`${oNo(o).replace(/[⁦⁩]/g,'')||''} ${dn(o.client)}: ${ostName(ostOf(o))} ← ${lbl}`,ok:'تأكيد'})))return;
 applyStatus(o,to);upsertLocal(o);writeDoc('orders',o,true);if(order.id===id){Object.assign(order,{status:o.status,stage:o.stage,prevStage:o.prevStage,dates:o.dates});store('asalat-draft',order)}render(true);toast('الحالة: '+ostName(ostOf(o)))}
/* product status, independent of the order status (OR25 / NO31) — no rule combines them yet */
const itStage=(o,it)=>it.stage||(o.status==='saved'?stageOf(o)==='paused'?(o.prevStage||'new'):stageOf(o):'new');
async function setItemStatus(id,i,to){const o=orders.find(x=>x.id===id);if(!o||!o.items[i])return;if(!(await canStatus()))return;const it=o.items[i];
 if(!(await askDlg({title:'تغيير حالة المنتج؟',msg:`${itemName(it,i)}: ${ostName(itStage(o,it))} ← ${ostName(to)}`,ok:'تأكيد'})))return;
 it.stage=to;it.dates=Object.assign({},it.dates);if(DKEY[to])it.dates[DKEY[to]]=Date.now();o.ts=Date.now();upsertLocal(o);writeDoc('orders',o,true);if(order.id===id){order.items[i].stage=it.stage;order.items[i].dates=it.dates;store('asalat-draft',order)}render(true);toast('حالة المنتج: '+ostName(to))}
/* status menu opened from a card (OR08) */
let stMenuId=null;
function openStMenu(id){const o=orders.find(x=>x.id===id);if(!o)return;stMenuId=id;const cur=ostOf(o);
 const opts=cur==='draft'?[]:cur==='canceled'?[['reactivate','إعادة تفعيل الطلبية']]:cur==='paused'?[['resume','استئناف ('+ostName(o.prevStage||'new')+')'],['canceled','ملغية']]:OSTS.filter(x=>x[0]!==cur);
 $('#stbox').innerHTML=`<h3 id="stt">حالة الطلبية · <span>${esc(ostName(cur))}</span></h3>${opts.map(([k,n])=>`<button class="opt" data-stto="${k}">${esc(n)}</button>`).join('')||'<p class="note" style="padding:0 16px">المسودة تُعتمد من شاشة تسجيل الطلبية.</p>'}<button class="btn cancel" data-stx>إلغاء</button>`;$('#stsheet').hidden=false}
const stChip=o=>{const k=ostOf(o);return `<button class="stc st-${k}" data-ost="${o.id}" aria-label="تغيير حالة الطلبية"><span>${esc(ostName(k))}</span>${k==='draft'?'':'<i data-lucide="chevron-down"></i>'}</button>`};
/* orders page: search + status + period + product type, newest edit first (OR01–OR07) */
let OF={q:'',per:'all',from:'',to:'',type:'all',menu:null};
const TYPES=[['all','كل المنتجات'],['salon','صالونات'],['curtain','ستائر'],['tbig','طاولات كبيرة'],['tsmall','طاولات صغيرة'],['box','بوكسات زاوية'],['arm','مساند خشبية'],['other','منتجات أخرى']];
const OFST=[['all','كل الطلبيات'],['draft','مسودة'],...OSTS];
const ofMatch=o=>{if(ofilt&&ofilt!=='all'&&ostOf(o)!==ofilt)return false;if(OF.type!=='all'&&!(o.items||[]).some(it=>it.type===OF.type))return false;
 if(OF.per!=='all'){const[a,b]=perRange(OF.per,OF.from,OF.to);if(!inRange(o,[a,b]))return false}return!OF.q.trim()||hMatch(o,OF.q)||cMatch(o.client||{},OF.q)};
const ofLabel=()=>OF.per==='custom'?`${OF.from||'…'} ← ${OF.to||'…'}`:PERS.find(x=>x[0]===OF.per)[1];
function ordersList(){const L=orders.filter(ofMatch).sort((a,b)=>(b.ts||0)-(a.ts||0));return L.map(homeCard).join('')||`<div class="empty">${orders.length?'لا توجد طلبيات بهذه الشروط.':'لا توجد طلبيات محفوظة بعد.'}</div>`}
function vOrders(){if(ofilt==='active')ofilt='all';const st=OFST.find(x=>x[0]===ofilt)||OFST[0],ty=TYPES.find(x=>x[0]===OF.type);
 return `<h2>الطلبيات</h2><input data-oq type="search" value="${esc(OF.q)}" placeholder="اسم، هاتف، رقم طلبية" aria-label="بحث في الطلبيات" style="margin-top:8px">
 <div class="sbtns"><div class="dd"><button class="btn" data-ofm="st" aria-expanded="${OF.menu==='st'}"><i data-lucide="filter"></i><span>${esc(st[1])}</span></button>${OF.menu==='st'?`<div class="ddm">${OFST.map(([k,n])=>`<button data-ofst="${k}" aria-pressed="${ofilt===k}">${n} <small>(${orders.filter(o=>k==='all'||ostOf(o)===k).length})</small></button>`).join('')}</div>`:''}</div>
 <div class="dd"><button class="btn" data-ofm="per" aria-expanded="${OF.menu==='per'}"><i data-lucide="calendar"></i><span>${esc(ofLabel())}</span></button>${OF.menu==='per'?`<div class="ddm">${PERS.map(([k,n])=>`<button data-ofper="${k}" aria-pressed="${OF.per===k}">${n}</button>`).join('')}${OF.per==='custom'||OF.cust?`<div class="cust"><label><small>من</small><input type="date" data-offrom value="${esc(OF.from)}"></label><label><small>إلى</small><input type="date" data-ofto value="${esc(OF.to)}"></label><button class="btn main" data-ofcust>تطبيق</button></div>`:''}</div>`:''}</div>
 <div class="dd"><button class="btn" data-ofm="type" aria-expanded="${OF.menu==='type'}"><i data-lucide="package"></i><span>${esc(ty[1])}</span></button>${OF.menu==='type'?`<div class="ddm">${TYPES.map(([k,n])=>`<button data-oftype="${k}" aria-pressed="${OF.type===k}">${n}</button>`).join('')}</div>`:''}</div></div>
 <p class="note">${DB?'تُحفظ تلقائياً وتظهر في كل أجهزتك.':'محفوظة في هذا الجهاز فقط.'} الأحدث تعديلاً أولاً. اضغط على الحالة لتغييرها.</p><div id="olist">${ordersList()}</div>${trashLink('o')}`}
window.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.ost){e.stopPropagation();openStMenu(d.ost);return}
 if(d.stto){$('#stsheet').hidden=true;setOrderStatus(stMenuId,d.stto);return}if(d.stx!=null){$('#stsheet').hidden=true;return}
 if(d.istset){const[id,i,to]=d.istset.split(':');setItemStatus(id,+i,to);return}
 if(d.ofm){OF.menu=OF.menu===d.ofm?null:d.ofm;render(true);return}
 if(d.ofst){ofilt=d.ofst;OF.menu=null;render(true);return}
 if(d.ofper){if(d.ofper==='custom'){OF.cust=1;render(true);return}OF.per=d.ofper;OF.cust=0;OF.menu=null;render(true);return}
 if(d.ofcust!=null){OF.per='custom';OF.cust=0;OF.menu=null;render(true);return}
 if(d.oftype){OF.type=d.oftype;OF.menu=null;render(true);return}},true);
document.addEventListener('click',e=>{if(view==='orders'&&OF.menu&&!e.target.closest('.dd')){OF.menu=null;render(true)}if(e.target.id==='stsheet')$('#stsheet').hidden=true},true);
document.addEventListener('input',e=>{const t=e.target,d=t.dataset||{};if(d.oq!=null){OF.q=t.value;const l=$('#olist');if(l){l.innerHTML=ordersList();icons();drawMinis()}return}if(d.offrom!=null){OF.from=t.value;return}if(d.ofto!=null){OF.to=t.value}});

function odates(o){const d=o.dates||{},L=Object.entries(DNAME).filter(([k])=>d[k]).map(([k,n])=>`<span><small>${n}</small> <b>${fmtDay(d[k])}</b></span>`);return L.length?`<div class="odates">${L.join('')}</div>`:''}
function itemOk(o,it,st){if(!['exec','wait','work','ready','done'].includes(st))return true;const s=itStage(o,it);return st==='exec'?(s==='ready'||s==='done'):st==='wait'?s==='new':s===st}
function repMatch(o,st){if(['exec','wait','work','ready','done'].includes(st))return!o.deleted&&o.status==='saved'&&stageOf(o)!=='paused'&&o.items.some(it=>itemOk(o,it,st));return stMatch(o,st)}
function itemStatuses(o){if(o.status!=='saved'||!o.items.length)return'';const done=o.items.filter(it=>['ready','done'].includes(itStage(o,it))).length;
 return `<div class="side" style="margin-top:10px"><h3>حالة المنتجات</h3><div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="${o.items.length}" aria-valuenow="${done}"><i style="inline-size:${Math.round(done/o.items.length*100)}%"></i></div><p class="note"><b>${done}</b> <span>من</span> <b>${o.items.length}</b> <span>منتجات تم تنفيذها أو تسليمها</span></p>
 ${o.items.map((it,i)=>{const s=itStage(o,it);return `<div class="istrow"><b>${esc(itemName(it,i))}</b><div class="segc">${ISTS.map(([k,n])=>`<button data-istset="${o.id}:${i}:${k}" aria-pressed="${s===k}" ${s===k?'disabled':''}>${n}</button>`).join('')}</div></div>`}).join('')}</div>`}

/* V7 stage 2 */
