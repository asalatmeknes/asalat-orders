/* ======================================================================
   V7 · stage 2 — order recording: client step, products, review & approval
   (NO01–NO34, NO54–NO72). Geometry engines untouched; NO35–NO53 deferred.
   ====================================================================== */
const SIMPLE={tbig:['طاولة كبيرة','table'],tsmall:['طاولة صغيرة','table'],box:['بوكس زاوية','box'],arm:['مسند خشبي','armchair'],other:['منتج آخر','package']};
const isSimple=it=>!!SIMPLE[it.type];
const newSimple=t=>({type:t,label:'',name:'',qty:1,note:'',media:[],uid:'i'+rid(10)});
const qtyOf=it=>Math.max(1,parseInt(it.qty)||1);
function itemTitle(it){return it.label||(it.type==='salon'?'صالون '+(SHAPES[it.shape]?SHAPES[it.shape].n:'')+svTail(it):it.type==='curtain'?'ستارة'+(it.room?' '+it.room:''):it.type==='other'?(it.name||'منتج آخر'):SIMPLE[it.type]?SIMPLE[it.type][0]:'منتج')}
/* issues of simple products; salon/curtain keep their own checks */
function issuesSimple(it){const o=[];if(it.type==='other'&&!String(it.name||'').trim())o.push('اسم المنتج ناقص.');if(!(parseInt(it.qty)>=1))o.push('الكمية ناقصة.');return o}
function orderMissing(o){return(o.items||[]).flatMap((it,i)=>issues(it).map(t=>({i,uid:itemUid(it),t})))}
/* ---------- step 0: client (NO01–NO12; client data edited only in Clients — NO07 rejected) ---------- */
let newCli=null;
function recentClients(){const last=new Map();orders.forEach(o=>{if(o.clientId){const t=Math.max(last.get(o.clientId)||0,o.ts||0);last.set(o.clientId,t)}});return clients.slice().sort((a,b)=>(last.get(b.id)||b.ts||0)-(last.get(a.id)||a.ts||0)).slice(0,5)}
/* 01/01/2027 (asked): the name only, as in the page of the clients, without the code; the phone only when two clients have the same name */
const cliTwin=c=>clients.some(x=>x.id!==c.id&&!x.mergedInto&&dn(x)===dn(c)),cliRow=(c,attr)=>`<button class="item clcard clpk" ${attr}><span class="clmain"><b translate="no">${esc(dn(c))}</b></span>${cliTwin(c)&&c.phone?`<small dir="ltr">${esc(c.phone)}</small>`:''}</button>`;
function pickList(q){q=(q||'').trim();if(!q)return'';const qd=digits(q),m=clients.filter(c=>cMatch(c,q)||(qd&&c.cno&&String(c.cno)===String(+qd))).sort(cByName).slice(0,8);return m.map(c=>cliRow(c,`data-pick="${c.id}"`)).join('')||'<p class="note">لا يوجد زبون بهذا البحث.</p>'}
function vClient(){const linked=order.clientId&&clients.find(x=>x.id===order.clientId),c=order.client||{};
 const has=linked||c.nick||c.name||c.phone;return stageBar(MAIN,0,[],'التالي',true)+`${/* 02/01/2027 (asked): «زبون جديد» on top, on the left, over the search */''}<div class="clhd"><h2>الزبون</h2>${has||newCli?'':'<button class="btn main" data-ncnew><i data-lucide="user-plus"></i>زبون جديد</button>'}</div>
 ${has?`<div class="item"><span class="ic"><i data-lucide="user-check"></i></span><div class="grow"><b>${esc(dn(c))}</b><small>${c.phone?`<span dir="ltr">${esc(c.phone)}</span>`:'بدون هاتف'}${c.emirate?' · '+esc(c.emirate):''}</small></div><button class="btn" data-unlink>تغيير</button></div><p class="note">تعديل بيانات الزبون يتم من قسم الزبائن. تغيير الزبون لا يمس المنتجات والمقاسات.</p>`
 :`${newCli?`<div class="side" style="margin-top:12px"><h3>زبون جديد</h3><label class="lbl" for="ncn">اللقب</label><input id="ncn" data-nc="nick" value="${esc(newCli.nick)}"><label class="lbl" for="ncf">الاسم</label><input id="ncf" data-nc="name" value="${esc(newCli.name)}"><label class="lbl" for="ncp">الهاتف (واتساب)</label><input id="ncp" data-nc="phone" value="${esc(newCli.phone)}" inputmode="tel" lang="en" dir="ltr"><label class="lbl" for="nce">الإمارة</label>${emSelect('data-nc="emirate" id="nce"',newCli.emirate)}<p class="note">الاسم والهاتف اختياريان.</p><div id="ncdup"></div><div class="row"><button class="btn main" data-ncsave>إضافة واختيار</button><button class="btn" data-ncx>إلغاء</button></div></div>`
 :`<label class="lbl" for="cs">ابحث عن زبون (الاسم أو الهاتف)</label><input id="cs" data-csearch placeholder="ابحث…" autocomplete="off"><div id="cpick"></div>
 ${recentClients().length?`<span class="lbl">آخر الزبائن</span>${recentClients().map(x=>cliRow(x,`data-pick="${x.id}"`)).join('')}`:''}`}
 <p class="note" style="margin-top:12px">يمكن المتابعة بدون زبون وربطها به لاحقاً.</p>`}`}
async function addClientInOrder(){const n=newCli;const ph=digits(n.phone);const dup=ph.length>=8&&clients.find(c=>digits(c.phone)===ph);
 if(dup){const use=await askDlg({title:'زبون موجود بنفس الهاتف',msg:`${dn(dup)} مسجّل بالرقم نفسه. استعماله بدل إنشاء زبون مكرر؟`,ok:'استعمال الزبون الموجود',cancel:'إلغاء'});if(!use)return;pickClient(dup);return}
 const c=newClient(n);assignCno(c);persistClient(c,true);pickClient(c)}
function pickClient(c){order.clientId=c.id;order.client=snap(c);newCli=null;save();render(true)}
/* ---------- step 1: products (NO13–NO34) ---------- */
function vItems(){const tot={};order.items.forEach(it=>{const k=itemTitle(it).split(' ')[0]==='صالون'?'صالون':it.type==='curtain'?'ستارة':SIMPLE[it.type]?(it.type==='other'?(it.name||'منتج آخر'):SIMPLE[it.type][0]):'منتج';tot[k]=(tot[k]||0)+qtyOf(it)});
 const list=order.items.map((it,i)=>{const n=vsOn()?0:issues(it).length;return `<div class="item icard"><span class="ic${PIMG[it.type]?' pic':''}">${pPic(it.type)||(ICON[it.type]?ICON[it.type].replace('viewBox','width="32" height="25" viewBox'):`<i data-lucide="${(SIMPLE[it.type]||[,'package'])[1]}"></i>`)}</span><div class="grow"><b>${i+1}. ${esc(itemTitle(it))}${qtyOf(it)>1?` <span class="qty">× ${qtyOf(it)}</span>`:''}</b>${n?`<small><span style="color:var(--bad)">${n} <span>نقص</span></span></small>`:''}</div>
  <span class="iact"><button class="kebab" data-mv="${i}:-1" aria-label="تحريك للأعلى" ${i?'':'disabled'}><i data-lucide="arrow-up"></i></button><button class="kebab" data-mv="${i}:1" aria-label="تحريك للأسفل" ${i<order.items.length-1?'':'disabled'}><i data-lucide="arrow-down"></i></button><button class="btn" data-edit="${i}"><i data-lucide="pencil"></i>تعديل</button><button class="kebab" data-idel="${i}" aria-label="حذف المنتج"><i data-lucide="trash-2"></i></button></span></div>`}).join('')||`<div class="empty">لا توجد منتجات بعد. اختر منتجاً لإضافته.</div>`;
 /* decision of 11/12: with no product yet, the button is grey with a dashed border and says «أضف منتجاً أولاً» (it looked pressed) */
 /* decision of 11/12 (2): tapping a product only selects it (✓); «التالي: <product>» opens its stages; with nothing selected «التالي» goes to the review */
 if(pickT&&!pickName(pickT))pickT=null;
 /* 19/12 (asked): «إضافة منتج» opens a screen with the product kinds only (the products already added stay on the list); a list card shows the name only, plus what is missing */
 if(adding&&order.items.length)return stageBar(MAIN,1,[],pickT?'التالي: '+pickName(pickT):'اختر منتجاً',!!pickT,!pickT)+`<h2 style="margin-bottom:12px">اختر منتجاً</h2>${addTiles(1)}`;
 if(order.items.length)pickT=null;
 return stageBar(MAIN,1,[],pickT?'التالي: '+pickName(pickT):order.items.length?vsOn()?'تم':'التالي':'أضف منتجاً أولاً',!!pickT||order.items.length>0,!pickT&&!order.items.length)+`<h2>${vsOn()?'المقاسات':'منتجات الطلبية'}</h2>${list}
 ${order.items.length?`<div class="side psum"><b>ملخص المنتجات</b> ${Object.entries(tot).map(([k,v])=>`<span>${esc(k)}: <b>${v}</b></span>`).join(' · ')}</div>`:''}
 ${order.items.length?'<div class="row"><button class="btn" style="width:100%" data-additem><i data-lucide="circle-plus"></i>إضافة منتج</button></div>':`<span class="lbl">اختر منتجاً</span>${addTiles(1)}`}`}
let pickT=null,adding=false;
const pickName=k=>k==='salon'?'صالون مغربي':k==='curtain'?'ستائر':SIMPLE[k]?SIMPLE[k][0]:'';
function addTiles(pick){const at=k=>pick?`data-ptile="${k}" aria-pressed="${pickT===k}"`:`data-add="${k}"`,sel=k=>pick&&pickT===k?' sel':'';return `<div class="tiles t3"><button class="tile${sel('salon')}" ${at('salon')}>${pPic('salon')}صالون مغربي</button>${addNo('curtain')?'':`<button class="tile${sel('curtain')}" ${at('curtain')}>${pPic('curtain')}ستائر</button>`}${Object.entries(SIMPLE).map(([k,[n,ic]])=>`<button class="tile${sel(k)}" ${at(k)}>${pPic(k)||ICON[k]||`<i data-lucide="${ic}" class="tic"></i>`}${n}</button>`).join('')}</div>`}
function vSimple(it){return stageBar(['المنتج'],0,[],'حفظ والعودة',true)+`<h2>${esc(SIMPLE[it.type][0])}</h2>
 ${it.type==='other'?`<label class="lbl" for="sn">اسم المنتج</label><input id="sn" data-sf="name" value="${esc(it.name)}" placeholder="مثال: خزانة">`:''}
 <label class="lbl" for="sl">تسمية المنتج (اختياري)</label><input id="sl" data-sf="label" value="${esc(it.label)}" placeholder="مثال: طاولة الصالون الكبير">
 <label class="lbl" for="sq">الكمية</label><input id="sq" data-sf="qty" value="${esc(it.qty)}" inputmode="numeric" lang="en" dir="ltr">
 <label class="lbl" for="snt">ملاحظات</label><textarea id="snt" data-sf="note" rows="2">${esc(it.note)}</textarea>
 <span class="lbl">صور وتسجيلات لهذا المنتج</span>${mediaBlock(edit)}
 <div class="row"><button class="btn" data-delitem><i data-lucide="trash-2"></i>حذف هذا المنتج</button></div>`}
/* ---------- step 2: review & approval (NO54–NO72) ---------- */
let approving=false;
function vSummary(){const miss=orderMissing(order),ok=order.items.filter(it=>!issues(it).length).length,pct=order.items.length?Math.round(ok/order.items.length*100):0;
 return stageBar(MAIN,2,[],'تسجيل الطلبية',order.items.length>0)+`<h2>مراجعة الطلبية</h2><p class="note">${esc(dn(order.client))} · ${order.items.length} <span>منتج</span></p>
 ${order.items.length?`<div class="side"><b>اكتمال المعلومات</b> <b>${pct}%</b><div class="prog"><i style="inline-size:${pct}%"></i></div>${miss.length?`<p class="note">${miss.length} <span>معلومات ناقصة. يمكن تسجيل الطلبية واستكمالها لاحقاً.</span></p>`:''}</div>`:'<div class="warn">لا يمكن تسجيل طلبية بلا منتجات، لكن يمكن حفظها كمسودة.</div>'}
 ${order.items.map((it,i)=>{const is=issues(it),ph=(it.media||[]).filter(m=>m.kind==='image').length,rec=(it.media||[]).filter(m=>m.kind!=='image').length;return `<div class="side rcard"><div class="rch"><b>${i+1}. ${esc(itemTitle(it))}${qtyOf(it)>1?` × ${qtyOf(it)}`:''}</b><span><button class="btn" data-edit="${i}"><i data-lucide="pencil"></i>تعديل</button><button class="kebab" data-idel="${i}" aria-label="حذف المنتج"><i data-lucide="trash-2"></i></button></span></div>
  <small>${line(it)}</small><small>${rec} <span>تسجيل</span> · ${ph} <span>صورة</span></small>${is.length?`<ul class="miss">${is.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'<small class="okc">مكتمل ✓</small>'}</div>`}).join('')}
 <span class="lbl">أضف منتجاً</span>${addTiles()}
 <h3 style="margin-top:18px">ملاحظات عامة للطلبية</h3><textarea id="onote" data-on="note" rows="3" placeholder="ملاحظات الطلبية…">${esc(order.note||'')}</textarea>${mediaBlock('o')}
 <div class="row"><button class="btn" data-savedraft><i data-lucide="save"></i>حفظ كمسودة</button><button class="btn main" data-approve ${order.items.length?'':'disabled'}><i data-lucide="clipboard-check"></i>تسجيل الطلبية</button>${oConf(order)?'':'<p class="note" style="margin:8px 0 0;text-align:center">تُسجَّل عندك فقط. لا يراها العمال حتى تتأكد.</p>'}</div>
 ${orders.some(x=>x.id===order.id)?`<div class="row"><button class="btn" data-delorder="${order.id}"><i data-lucide="trash-2"></i>حذف الطلبية</button></div>`:''}`}
async function approveOrder(){if(approving)return;if(!order.items.length){toast('أضف منتجاً واحداً على الأقل، أو احفظ الطلبية كمسودة');return}
 const miss=orderMissing(order);approving=true;
 try{const okk=await askDlg({/* 26/12 (asked): «تسجيل», not «اعتماد»: recording an order does not send it to the workers; confirming it does (11b-confirm.js) */title:'تسجيل الطلبية؟',msg:(miss.length?`تحتوي الطلبية على ${miss.length} معلومات ناقصة. ستُحفظ مع الطلبية لاستكمالها لاحقاً.`:`${order.items.length} منتجات.`)+(oConf(order)?' الطلبية مؤكدة، وستظهر للعمال.':' لا يراها العمال حتى تُسجَّل الدفعة الأولى وتؤكدها.'),ok:'تسجيل'});if(!okk)return;
  recordOrder(miss)}
 finally{setTimeout(()=>{approving=false},600)}}
/* the order is recorded (the workers do not see it before it is confirmed), then the home page */
function recordOrder(miss){const was=order.status==='saved';
  linkClient();order.status='saved';if(!order.stage)order.stage='new';order.missing=miss;order.dates=Object.assign({},order.dates,{approved:order.dates&&order.dates.approved||Date.now()});save();persist(order,true);if(was)ntEdited(order);
  clEnsure(order.id);const id0=order.id;order=blank();step=0;edit=null;store('asalat-draft',order);toast(was?'حُفظ التعديل':'سُجّلت الطلبية');/* 26/12 (asked): back to the home page, on the orders, the new one first */HT='o';view='home';render();window.scrollTo(0,0);vpRecd(id0)}
/* 26/12 (asked): «حفظ الصالون» finishes: the order is recorded with what is missing and he is back on the home page. Not in a measuring visit; a draft already
   confirmed by a payment would reach the workers at once, so it is asked first */
function salonSaved(){/* every product since 26/12 */if(vsOn())return false;if(isDraft(order)&&oConf(order)){step=2;render();approveOrder();return true}recordOrder(orderMissing(order));return true}
function saveDraftLeave(){if(!hasContent(order)){toast('لا يوجد ما يُحفظ');return}save();persist(order,true);order=blank();step=0;edit=null;store('asalat-draft',order);view='home';render();toast('حُفظت المسودة')}
/* keep the missing-info list of saved orders up to date */
function refreshMissing(o){if(o&&o.status==='saved')o.missing=orderMissing(o)}
window.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||!b.closest('#app'))return;const d=b.dataset;
 if(d.ncnew!=null){newCli={nick:'',name:'',phone:'',emirate:''};render(true);return}if(d.ncx!=null){newCli=null;render(true);return}if(d.ncsave!=null){e.stopPropagation();addClientInOrder();return}
 if(d.mv){e.stopPropagation();const[i,dl]=d.mv.split(':').map(Number),j=i+dl;if(j<0||j>=order.items.length)return;const t=order.items[i];order.items[i]=order.items[j];order.items[j]=t;save();render(true);return}
 if(d.idel){e.stopPropagation();const i=+d.idel,it=order.items[i];if(!(await askDlg({title:'حذف المنتج؟',msg:`${i+1}. ${itemTitle(it)} مع مقاساته وتسجيلاته. بقية المنتجات لا تتأثر.`,ok:'حذف',danger:1})))return;(it.media||[]).forEach(m=>dropMedia(m));order.items.splice(i,1);save();render(true);toast('تم حذف المنتج');return}
 if(d.approve!=null){e.stopPropagation();approveOrder();return}if(d.savedraft!=null){e.stopPropagation();saveDraftLeave();return}},true);
document.addEventListener('input',e=>{const t=e.target,d=t.dataset||{};if(d.csearch!=null){const el=$('#cpick');if(el){el.innerHTML=pickList(t.value);icons()}return}if(d.nc&&newCli){newCli[d.nc]=t.value;if(d.nc==='phone'){const ph=digits(t.value),x=ph.length>=8&&clients.find(c=>digits(c.phone)===ph),el=$('#ncdup');if(el)el.innerHTML=x?`<div class="warn">الرقم مسجّل للزبون ${esc(dn(x))}.</div>`:''}return}
 if(d.sf&&edit!=null&&order.items[edit]){order.items[edit][d.sf]=d.sf==='qty'?t.value.replace(/[^\d]/g,''):t.value;save();return}
 if(d.ilabel&&edit!=null&&order.items[edit]){order.items[edit].label=t.value;save()}});
document.addEventListener('change',e=>{const t=e.target,d=t.dataset||{};if(d.nc&&newCli)newCli[d.nc]=t.value});

const cnoTxt=c=>c&&c.cno?'C-'+String(c.cno).padStart(3,'0'):'';
function assignCno(c){if(!c||c.cno)return;c.cno=Math.max(0,...[...clients,...trash.c].map(x=>+x.cno||0))+1}

/* V7 stage 3 */
