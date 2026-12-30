/* ======================================================================
   V7 · stage 1 — order statuses (OR01–OR30, NO31 product status)
   ====================================================================== */
const OSTS=[['new','في انتظار التنفيذ'],['work','قيد التنفيذ'],['ready','تم التنفيذ'],['done','تم التسليم'],['paused','موقوفة مؤقتاً'],['canceled','ملغية']];
const ISTS=OSTS.filter(x=>x[0]!=='canceled'&&x[0]!=='paused');
const ostOf=o=>o.status==='canceled'?'canceled':isDraft(o)?'draft':stageOf(o);
const ostName=k=>k==='draft'?'مسودة':(OSTS.find(x=>x[0]===k)||[,k])[1];
const itName=k=>k==='canceled'?'ملغى':ostName(k);
const DKEY={work:'start',ready:'finish',done:'delivered',canceled:'canceled',paused:'paused'};
const DNAME={start:'بدء التنفيذ',finish:'انتهاء التنفيذ',delivered:'التسليم',canceled:'الإلغاء',paused:'الإيقاف المؤقت'};
async function canStatus(){return settings.statusAdmin?await needAdmin():true}
/* one transition, with dates (OR18–OR21) */
function applyStatus(o,to){const now=Date.now();o.dates=Object.assign({},o.dates);o.stAt=now;
 if(to==='canceled'){o.status='canceled';o.dates.canceled=now}
 else if(to==='reactivate'){o.status='saved';delete o.dates.canceled}
 else if(to==='resume'){o.stage=o.prevStage||'new';delete o.prevStage}
 else if(to==='paused'){if(stageOf(o)!=='paused')o.prevStage=stageOf(o);o.stage='paused';o.dates.paused=now}
 else{o.stage=to;if(DKEY[to])o.dates[DKEY[to]]=now;delete o.prevStage}
 o.ts=now}
async function setOrderStatus(id,to){const o=orders.find(x=>x.id===id);if(!o)return;if(oLocked(o))return lkSay();if(isDraft(o)){toast('سجّل المسودة أولاً لتغيير حالتها');return}if(!(await canStatus()))return;if(!(await cfFirst(o,to)))return;
 {const mf=to==='done'&&fMgr()&&fMoneyOf(o);if(mf){if(await askDlg({title:'المبلغ لم يُحصَّل بعد',msg:`لا يمكن تسليم الطلبية قبل تحصيل المبلغ أو موافقتك على التسليم دون دفع (${fNo(mf)}).`,ok:'فتح المتابعة'})){curFollow=mf.id;view='follow';render()}return}}
 const lbl=to==='reactivate'?'إعادة تفعيل الطلبية':to==='resume'?'استئناف الطلبية إلى «'+ostName(o.prevStage||'new')+'»':'«'+ostName(to)+'»';
 {const its=o.items.filter(x=>itStage(o,x)!=='canceled');const r0=its.some(x=>stBad(o,x,to));
 if(r0){if(!(await stCheck(o,its,to)))return}else if(!(await askDlg({title:'تغيير حالة الطلبية؟',msg:`${oNo(o).replace(/[⁦⁩]/g,'')||''} ${dn(o.client)}: ${ostName(ostOf(o))} ← ${lbl}`,ok:'تأكيد'})))return}
 applyStatus(o,to);upsertLocal(o);writeDoc('orders',o,true);{const k={paused:'pause',resume:'resume',reactivate:'resume',canceled:'cancel'}[to];if(k)ntOrder(k,o.id,null,null)}if(order.id===id){Object.assign(order,{status:o.status,stage:o.stage,prevStage:o.prevStage,dates:o.dates});store('asalat-draft',order)}render(true);toast('الحالة: '+ostName(ostOf(o)))}
/* product status, independent of the order status (OR25 / NO31) — no rule combines them yet */
const itManual=(o,it)=>it.stage||(o.status==='saved'?((o.stage||'new')==='paused'?(o.prevStage||'new'):(o.stage||'new')):'new');
/* product status: the manual one, or the one the steps give when they changed after it (13c-steps.js, model ب) */
const itStage=(o,it)=>{const m=itManual(o,it);if(o.status!=='saved'||m==='canceled'||m==='done'||o.stage==='paused'||!stFresh(o,it))return m;return stRaw(o,it)||m};
async function setItemStatus(id,i,to){const o=orders.find(x=>x.id===id);if(!o||!o.items[i])return;if(itLocked(o,o.items[i]))return lkSay();if(!(await canStatus()))return;if(!(await cfFirst(o,to)))return;const it=o.items[i];
 {if(stBad(o,it,to)){if(!(await stCheck(o,[it],to)))return}
 else if(!(await askDlg({title:'تغيير حالة المنتج؟',msg:`${itemName(it,i)}: ${itName(itStage(o,it))} ← ${itName(to)}`,ok:to==='canceled'?'إلغاء المنتج':'تأكيد',danger:to==='canceled'?1:0})))return}
 o.items.forEach(x=>{if(!x.stage)x.stage=itStage(o,x)});it.stage=to;it.stAt=Date.now();it.dates=Object.assign({},it.dates);if(DKEY[to])it.dates[DKEY[to]]=Date.now();
 const msg=reStage(o);
 o.ts=Date.now();upsertLocal(o);writeDoc('orders',o,true);if(order.id===id){order.items=JSON.parse(JSON.stringify(o.items));Object.assign(order,{status:o.status,stage:o.stage,prevStage:o.prevStage,dates:o.dates});store('asalat-draft',order)}render(true);toast('حالة المنتج: '+itName(to)+(msg?' · '+msg:''))}
function reStage(o){const was=stageOf(o);let msg='';if(o.status==='canceled'||was==='paused'||!o.items.length)return'';const auto=autoStage(o);if(auto===was)return'';let a=auto;if(a==='done'&&fMgr()&&fMoneyOf(o)){a='ready';msg=' · الطلبية لم تُسلَّم: مبلغ لم يُحصَّل'}if(a!==was){applyStatus(o,a);msg='حالة الطلبية: '+ostName(a)+msg}return msg}
/* the order status follows its products: all delivered → delivered, all done → done, any started → in progress */
function autoStage(o){const R={new:0,work:1,ready:2,done:3},v=o.items.filter(x=>itStage(o,x)!=='canceled').map(x=>R[itStage(o,x)]??0);if(!v.length)return stageOf(o);const mn=Math.min(...v),mx=Math.max(...v);return mn===3?'done':mn>=2?'ready':mx>=1?'work':'new'}
/* status menu opened from a card (OR08) */
let stMenuId=null;
function openStMenu(id){const o=orders.find(x=>x.id===id);if(!o)return;stMenuId=id;const cur=ostOf(o);
 const opts=cur==='draft'?[]:cur==='canceled'?[['reactivate','إعادة تفعيل الطلبية']]:cur==='paused'?[['resume','استئناف ('+ostName(o.prevStage||'new')+')'],['canceled','ملغية']]:OSTS.filter(x=>x[0]!==cur);
 $('#stbox').innerHTML=`<h3 id="stt">حالة الطلبية · <span>${esc(ostName(cur))}</span></h3>${opts.map(([k,n])=>`<button class="opt" data-stto="${k}">${esc(n)}</button>`).join('')||'<p class="note" style="padding:0 16px">سجّل المسودة أولاً لتغيير حالتها</p>'}<button class="btn cancel" data-stx>إلغاء</button>`;$('#stsheet').hidden=false}
/* 21/12 (asked): only shows the status, it is not a button (the status is changed from the order's ⋮ menu) */
const stChip=o=>{const k=ostOf(o);if(k==='new'&&CANW()&&cfNeed(o))return '<span class="stc st-nc"><span>غير مؤكدة</span></span>';return `<span class="stc st-${k}"><span>${esc(ostName(k))}</span></span>`};
/* orders page: search + status + period + product type, newest edit first (OR01–OR07) */
let OF={grp:'all',q:'',per:'all',from:'',to:'',type:'all',menu:null};
const TYPES=[['all','كل المنتجات'],['salon','صالونات'],['curtain','ستائر'],['tbig','طاولات كبيرة'],['tsmall','طاولات صغيرة'],['box','بوكسات زاوية'],['arm','مساند خشبية'],['other','منتجات أخرى']];
const OFST=[['all','كل الطلبيات'],['draft','مسودة'],...OSTS];
const OGRP=[['all','الكل',null],['open','مفتوحة',['draft','new','work','paused']],['end','منتهية',['ready','done']],['cx','ملغية',['canceled']],['arc','الأرشيف',null]];
const ofGrp=()=>{if(ofilt&&ofilt!=='all'){const g=OGRP.find(x=>x[2]&&x[2].includes(ofilt));if(g)return g[0]}return OF.grp||'all'};
const ofMatch=o=>{/* 21/12: archived orders only under «الأرشيف» */if(oWait(o))return false;if((ofGrp()==='arc')!==oArc(o))return false;if(ofilt&&ofilt!=='all'){if(ostOf(o)!==ofilt)return false}else{const g=OGRP.find(x=>x[0]===ofGrp());if(g&&g[2]&&!g[2].includes(ostOf(o)))return false}if(OF.type!=='all'&&!(o.items||[]).some(it=>it.type===OF.type))return false;
 if(OF.per!=='all'){const[a,b]=perRange(OF.per,OF.from,OF.to);if(!inRange(o,[a,b]))return false}return!OF.q.trim()||hMatch(o,OF.q)||cMatch(o.client||{},OF.q)};
const ofLabel=()=>OF.per==='custom'?`${OF.from||'…'} ← ${OF.to||'…'}`:PERS.find(x=>x[0]===OF.per)[1];
function ordersList(){const L=orders.filter(ofMatch).sort((a,b)=>(b.ts||0)-(a.ts||0));return L.map(homeCard).join('')||`<div class="empty">${ofGrp()==='arc'&&DB&&!ARC_OK?'جارٍ تحميل الأرشيف…':orders.length?'لا توجد طلبيات بهذه الشروط.':'لا توجد طلبيات محفوظة بعد.'}</div>`}
function vOrders(){if(ofilt==='active')ofilt='all';const st=OFST.find(x=>x[0]===ofilt)||OFST[0],ty=TYPES.find(x=>x[0]===OF.type);
 const fOn=OF.per!=='all'||OF.type!=='all',gr=ofGrp(),G=OGRP.find(x=>x[0]===gr),ocnt=k=>orders.filter(o=>!oWait(o)&&ostOf(o)===k).length,sum=[OF.per!=='all'?ofLabel():'',OF.type!=='all'?ty[1]:''].filter(Boolean).map(esc).join(' · ');
 return `${back('home','الرئيسية')}<h2 style="margin-top:10px">الطلبيات</h2><div class="row" style="margin-top:8px;gap:8px;align-items:center;flex-wrap:nowrap"><input data-oq type="search" value="${esc(OF.q)}" placeholder="اسم، هاتف، رقم طلبية" aria-label="بحث في الطلبيات" style="flex:1;min-width:0;margin:0">
 <div class="dd"><button class="btn" style="width:52px;padding:0;position:relative" data-ofm="more" aria-label="التصفية" aria-haspopup="true" aria-expanded="${OF.menu==='more'}"><i data-lucide="ellipsis-vertical"></i>${fOn?'<span style="position:absolute;top:8px;inset-inline-end:8px;width:9px;height:9px;border-radius:50%;background:#D1AF82"></span>':''}</button>
 ${OF.menu==='more'?`<div class="ddm" style="inset-inline-start:auto;inset-inline-end:0;max-height:70vh;overflow:auto;min-width:250px">
  <span class="lbl" style="margin:6px 10px 2px">الفترة</span>${PERS.map(([k,n])=>`<button data-ofper="${k}" aria-pressed="${OF.per===k}">${n}</button>`).join('')}${OF.per==='custom'||OF.cust?`<div class="cust"><label><small>من</small><input type="date" data-offrom value="${esc(OF.from)}"></label><label><small>إلى</small><input type="date" data-ofto value="${esc(OF.to)}"></label><button class="btn main" data-ofcust>تطبيق</button></div>`:''}
  <span class="lbl" style="margin:10px 10px 2px">المنتجات</span>${TYPES.map(([k,n])=>`<button data-oftype="${k}" aria-pressed="${OF.type===k}">${n}</button>`).join('')}
  ${fOn?`<button data-ofreset style="color:var(--bad)">إلغاء كل التصفية</button>`:''}</div>`:''}</div></div>
 <div class="tabs" role="tablist" style="grid-template-columns:repeat(${OGRP.length},minmax(0,1fr));margin-top:10px">${OGRP.map(([k,n])=>`<button role="tab" data-ogrp="${k}" aria-selected="${gr===k}">${n}${k==='arc'&&orders.some(o=>oArc(o)&&!oWait(o))?` <small>(${orders.filter(o=>oArc(o)&&!oWait(o)).length})</small>`:''}</button>`).join('')}</div>
 ${G&&G[2]&&G[2].length>1?`<div class="filt" style="margin-top:8px">${G[2].map(k=>`<button class="pill${ofilt===k?' on':''}" data-ofst="${ofilt===k?'all':k}">${esc(k==='draft'?'مسودة':ostName(k))} <small>(${ocnt(k)})</small></button>`).join('')}</div>`:''}
 ${fOn?`<p class="note" style="margin-top:6px">${sum}</p>`:''}
 <p class="note">${DB?'تُحفظ تلقائياً وتظهر في كل أجهزتك.':'محفوظة في هذا الجهاز فقط.'} الأحدث تعديلاً أولاً. اضغط على الحالة لتغييرها.</p><div id="olist">${ordersList()}</div>${trashLink('o')}`}
window.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.ost){e.stopPropagation();openStMenu(d.ost);return}
 if(d.stto){$('#stsheet').hidden=true;setOrderStatus(stMenuId,d.stto);return}if(d.stx!=null){$('#stsheet').hidden=true;return}
 if(d.istset){const[id,i,to]=d.istset.split(':');setItemStatus(id,+i,to);return}
 if(d.ofm){OF.menu=OF.menu===d.ofm?null:d.ofm;render(true);return}
 if(d.ogrp){OF.grp=d.ogrp;ofilt='all';OF.menu=null;render(true);return}
 if(d.ofst){if(d.ofst==='all')OF.grp=ofGrp();ofilt=d.ofst;OF.menu=null;render(true);return}
 if(d.ofper){if(d.ofper==='custom'){OF.cust=1;render(true);return}OF.per=d.ofper;OF.cust=0;OF.menu=null;render(true);return}
 if(d.ofcust!=null){OF.per='custom';OF.cust=0;OF.menu=null;render(true);return}
 if(d.oftype){OF.type=d.oftype;OF.menu=null;render(true);return}
 if(d.ofreset!=null){OF.per='all';OF.type='all';OF.cust=0;OF.menu=null;render(true);return}},true);
document.addEventListener('click',e=>{if(view==='orders'&&OF.menu&&!e.target.closest('.dd')){OF.menu=null;render(true)}if(e.target.id==='stsheet')$('#stsheet').hidden=true},true);
document.addEventListener('input',e=>{const t=e.target,d=t.dataset||{};if(d.oq!=null){OF.q=t.value;const l=$('#olist');if(l){l.innerHTML=ordersList();icons();drawMinis()}return}if(d.offrom!=null){OF.from=t.value;return}if(d.ofto!=null){OF.to=t.value}});

function odates(o){const d=o.dates||{},L=Object.entries(DNAME).filter(([k])=>d[k]).map(([k,n])=>`<span><small>${n}</small> <b>${fmtDay(d[k])}</b></span>`);return L.length?`<div class="odates">${L.join('')}</div>`:''}
function itemOk(o,it,st){if(!['exec','wait','work','ready','done'].includes(st))return true;const s=itStage(o,it);return st==='exec'?(s==='ready'||s==='done'):st==='wait'?s==='new':s===st}
function repMatch(o,st){if(['exec','wait','work','ready','done'].includes(st))return!o.deleted&&o.status==='saved'&&stageOf(o)!=='paused'&&o.items.some(it=>itemOk(o,it,st));return stMatch(o,st)}
function itemStatuses(o){if(o.status!=='saved'||!o.items.length)return'';const done=o.items.filter(it=>['ready','done'].includes(itStage(o,it))).length;
 return `<div class="side" style="margin-top:10px"><h3>حالة المنتجات</h3><div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="${o.items.length}" aria-valuenow="${done}"><i style="inline-size:${Math.round(done/o.items.length*100)}%"></i></div><p class="note"><b>${done}</b> <span>من</span> <b>${o.items.length}</b> <span>منتجات تم تنفيذها أو تسليمها</span></p>
 ${o.items.map((it,i)=>{const s=itStage(o,it);return `<div class="istrow"><b>${esc(itemName(it,i))}</b><div class="segc">${ISTS.map(([k,n])=>`<button data-istset="${o.id}:${i}:${k}" aria-pressed="${s===k}" ${s===k?'disabled':''}>${n}</button>`).join('')}</div></div>`}).join('')}</div>`}

/* V7 stage 2 */
