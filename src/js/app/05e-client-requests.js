/* =====================================================================
   21/12 — requests sent by the client from his tracking page (src/t/index.html):
   «خدمة ما بعد البيع» (إصلاح أو صيانة، تعديل، إضافة قطع) and «استفسار».
   The manager receives them in «المتابعات», tab «واردة من الزبائن» (model ب), with a filter
   «خدمة ما بعد البيع / استفسارات». He answers once: a reply, and for the service an optional fee.
   With a fee the client must accept it before the work starts (status fee → work); without, it starts.
   Data: creqs/<id>, read by the manager only, changed only by the functions of supabase/client_requests.sql.
   From a request the manager can make a normal follow-up (the follow-up keeps creq = the request id).
   ===================================================================== */
let CREQ=load('asalat-creqs',[]);
const CRV={tab:'i',sub:'all',cur:null,err:'',busy:false,menu:false};
const CRK={repair:['إصلاح أو صيانة','wrench'],edit:['تعديل','pencil-ruler'],add:['إضافة قطع','circle-plus'],ask:['استفسار','message-circle-question']};
const CRS={new:['جديد','late'],fee:['بانتظار موافقة الزبون','hot'],feeno:['رفض الرسوم','hot'],work:['قيد المعالجة','fs'],done:['تم','ok'],no:['ملغى','cx'],ans:['تم الرد','ok']};
const CRF={repair:'repair',edit:'modify',add:'addon'};
const crOpen=r=>['new','fee','feeno','work'].includes(r.status);
/* 22/12: the reason of a refused fee (price | noneed | self | other + note); a second, last offer after «السعر مرتفع»; a cancel has a reason */
const CRW={price:'السعر مرتفع',noneed:'لم يعد بحاجة للخدمة',self:'سيصلحها بنفسه',other:'سبب آخر'};
const crWhy=(w,n)=>[CRW[w]||'',n||''].filter(Boolean).join(' · ');
function crCxLine(r){if(r.status!=='no')return'';if(r.cx==='mgr')return `ألغيتَه أنت · ${r.cxWhy||''}`;if(r.cx==='fee')return `${(r.offers||[]).length>1?'أُغلق تلقائياً بعد رفض العرض الثاني':'ألغاه الزبون برفض الرسوم'}${r.why?' · '+crWhy(r.why,r.note):''}`;return''}
/* 21/12: a request swiped away goes to «سلة المحذوفات» (deleted = time); the lists show only the others */
const crLive=()=>CREQ.filter(r=>!r.deleted),crTrash=()=>CREQ.filter(r=>r.deleted).sort((a,b)=>b.deleted-a.deleted);
/* 25/12: the questions are in the order (05e2-questions.js); this list has «خدمة ما بعد البيع» only */
const crSvc=()=>crLive().filter(r=>r.kind!=='ask');
const crNew=()=>crSvc().filter(r=>r.status==='new').length;
const crNo=r=>'ز-'+String(r.no||'').padStart(3,'0');
const crOrder=r=>orders.find(o=>o.id===r.order)||null;
const crClient=r=>{const o=crOrder(r);return dn(o?o.client:(r.oclient||{}))};
const crONo=r=>{const o=crOrder(r);return(o&&oNo(o))||(r.ono!=null?'#'+String(r.ono).padStart(3,'0'):'')};
const crFollow=r=>follows.find(f=>f.creq===r.id)||null;
const crMedia=()=>CREQ.flatMap(r=>r.media||[]);
/* 21/12: «إبلاغ الزبون عبر واتساب» — the client is not notified by the app: after a reply (or the work done) the manager
   opens WhatsApp with a ready message and the link of the client's page, and the time is kept («✓ أُبلغ الزبون») */
const CRTOLD=['fee','work','ans','done'];
function crMsg(r,url){const k=(CRK[r.kind]||CRK.repair)[0];
 return r.status==='done'?`السلام عليكم، تم إنجاز طلبك (${k}). شكراً لثقتك.\nيمكنك رؤية التفاصيل من هنا:\n${url}`
  :r.kind==='ask'?`السلام عليكم، تم الرد على استفسارك.\nيمكنك رؤية الرد من هنا:\n${url}`
  :r.status==='fee'?`السلام عليكم، تم الرد على طلبك (${k}).\nالرسوم: ${crDh(r.fee)}، بانتظار موافقتك.\nيمكنك رؤية الرد والموافقة من هنا:\n${url}`
  :`السلام عليكم، تم الرد على طلبك (${k}).\nيمكنك رؤية الرد من هنا:\n${url}`}
function crTellHtml(r){if(!CRTOLD.includes(r.status))return'';const o=crOrder(r);if(!o)return'';const L=CL[o.id];if(L===undefined)clLoad(o.id);
 const c=dtClient(o),ph=waNum((c&&c.phone)||(o.client&&o.client.phone)||''),t=(r.told||{})[r.status];
 if(L===undefined)return'<div class="card"><p class="note">…</p></div>';
 if(!L||!L.token)return'<div class="card"><p class="note">لا يوجد رابط متابعة لهذه الطلبية الآن. أنشئه من صفحة الطلبية ثم أبلغ الزبون.</p></div>';
 if(ph.length<8)return'<div class="card"><p class="note">لا يوجد رقم هاتف للزبون في الطلبية.</p></div>';
 const au=ctSub(o.id)&&ctRow(o.id,'a|'+r.id+'|'+r.status);if(au&&!au.wa&&au.ok&&!t)return`<div class="card"><p class="note crtold" style="margin:0">✓ ${ctLine(au)}</p></div>`;
 return `<div class="card">${au&&!au.wa?`<p class="note" style="margin-top:0">${ctLine(au)}</p>`:''}<a class="btn wa crtell" data-crtold href="https://wa.me/${esc(ph)}?text=${encodeURIComponent(crMsg(r,clUrl(L.token)))}" target="_blank" rel="noopener"><i data-lucide="message-circle"></i>${t?'إبلاغ الزبون مرة أخرى':'إبلاغ الزبون عبر واتساب'}</a>
  ${t?`<p class="note crtold">✓ أُبلغ الزبون ${new Date(t).toDateString()===new Date().toDateString()?'اليوم':fmtDay(t)} ${new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}</p>`:''}</div>`}
const crDh=v=>`${(+v).toLocaleString('en-US',{maximumFractionDigits:2})} درهم`;
function crSort(L){return [...L].sort((a,b)=>(crOpen(b)-crOpen(a))||((a.status==='new'?0:1)-(b.status==='new'?0:1))||(b.created||0)-(a.created||0))}
function subCreqs(){if(!DB||subCreqs.on||!window.AUTH||!AUTH.active()||!fMgr())return;subCreqs.on=1;
 try{DB.collection('creqs').onSnapshot(s=>{CREQ=s.docs.map(d=>d.data()).filter(r=>r&&r.id);store('asalat-creqs',CREQ);if(cqIsOpen()&&!CQ.busy){const a=document.activeElement,k=a&&a.matches&&a.matches('[data-cqt]')&&a.id,p=k&&a.selectionStart;cqDraw();if(k){const f=document.getElementById(k);if(f){f.focus();try{f.setSelectionRange(p,p)}catch(e){}}}}if(['follows','creq','home','trash','order','orders','client'].includes(view)&&!(view!=='home'&&view!=='follows'&&view!=='trash'&&document.activeElement&&document.activeElement.matches('textarea,input')))render(true)},()=>{})}catch(e){}}
if(window.AUTH&&AUTH.ready)AUTH.ready.then(()=>{let t=0;const go=()=>{if(DB&&AUTH.active()&&fMgr())subCreqs();else if(++t<120)setTimeout(go,700)};go()});

/* ---------- the two tabs of «المتابعات» (manager only) ---------- */
function crTabs(){if(!fMgr())return'';const n=crNew();
 return `<div class="tabs crtabs" role="tablist" aria-label="مصدر المتابعات"><button role="tab" data-crtab="i" aria-selected="${CRV.tab!=='c'}">متابعاتي</button><button role="tab" data-crtab="c" aria-selected="${CRV.tab==='c'}">واردة من الزبائن${n?` <span class="cnt">${n}</span>`:''}</button></div>`}
function crCard(r){const c=crCardIn(r);return `<div class="sw one" data-sw="r${esc(r.id)}"><div class="acts"><button class="a-del" data-crswd="${esc(r.id)}"><i data-lucide="trash-2"></i>حذف</button></div>${c}</div>`}
function crCardIn(r){const k=CRK[r.kind]||CRK.repair,s=CRS[r.status]||CRS.new,t1=String(r.text||'').split('\n')[0].trim(),mi=(r.media||[]).filter(m=>m.kind==='image').length,mv=(r.media||[]).filter(m=>m.kind==='video').length,fu=crFollow(r);
 return `<div class="item fcard crcard${r.status==='new'?' crnew':''}" data-cropen="${esc(r.id)}" role="button" tabindex="0"><span class="ic"><i data-lucide="${k[1]}"></i></span><div class="grow">
 <span class="ono">${esc(crNo(r))} · ${esc(crONo(r))} ${esc(crClient(r))}</span><b>${k[0]}</b>
 ${t1?`<span class="meta">${esc(t1.length>70?t1.slice(0,70)+'…':t1)}</span>`:''}${r.status==='feeno'?`<span class="meta crwhy">رفض ${crDh(r.fee)}: ${esc(crWhy(r.why,r.note))}</span>`:crCxLine(r)?`<span class="meta crwhy">${esc(crCxLine(r))}</span>`:''}
 <span class="ftags"><span class="stc ${s[1]}">${s[0]}</span>${mi?`<span class="stc cx"><i data-lucide="image"></i>${mi}</span>`:''}${mv?`<span class="stc cx"><i data-lucide="video"></i>${mv}</span>`:''}${r.fee&&r.status!=='new'?`<span class="stc cx">${crDh(r.fee)}</span>`:''}${fu?`<span class="stc cx"><i data-lucide="list-checks"></i>${esc(fNo(fu))}</span>`:''}<span class="stc cx">${fmtDay(r.created)}</span></span>
 </div></div>`}
function crList(){const L=crSort(crSvc());
 return `<h2 style="margin-top:10px">المتابعات</h2>${crTabs()}
 <p class="note" style="margin-top:8px">${L.length} <span>طلب</span> · <span>طلبات خدمة ما بعد البيع، يرسلها الزبون من صفحته</span>${L.length?' · <span>اسحب الطلب لليسار لحذفه</span>':''}</p>
 ${L.map(crCard).join('')||'<div class="empty">لم يصل أي طلب من الزبائن بعد.</div>'}`}

/* ---------- one request ---------- */
function vCreq(){const r=CREQ.find(x=>x.id===CRV.cur);
 const top=`<div class="srow" style="justify-content:space-between"><button class="nav prev" data-crback><i data-lucide="chevron-right"></i>واردة من الزبائن</button>${r?`<span class="dd"><button class="kebab" data-crmenu aria-label="خيارات الطلب" aria-expanded="${CRV.menu}"><i data-lucide="more-vertical"></i></button>${CRV.menu&&!r.deleted?`<div class="ddm">${crOpen(r)&&!r.deleted?'<button data-crcancel><i data-lucide="ban"></i>إلغاء الطلب</button>':''}<button data-crdel><i data-lucide="trash-2"></i>حذف</button></div>`:''}</span>`:''}</div>`;
 if(!r)return top+'<div class="empty">الطلب غير موجود.</div>';
 const k=CRK[r.kind]||CRK.repair,s=CRS[r.status]||CRS.new,o=crOrder(r),ph=o&&o.client&&o.client.phone?waNum(o.client.phone):'',ask=r.kind==='ask',fu=crFollow(r);
 if(r.deleted)return `${top}<div class="card"><p class="note"><i data-lucide="trash-2"></i> <span>هذا الطلب في سلة المحذوفات منذ</span> ${fmtDay(r.deleted)}، <span>ولا يراه الزبون.</span></p><button class="btn" style="width:100%;margin-top:8px" data-crrestore="${esc(r.id)}"><i data-lucide="rotate-ccw"></i>استرجاع</button></div><div class="card crdet"><span class="ono">${esc(crNo(r))} · ${esc(crONo(r))} ${esc(crClient(r))}</span><h2>${(CRK[r.kind]||CRK.repair)[0]}</h2>${r.text?`<p class="crtxt">${esc(r.text)}</p>`:''}${fMediaHtml(r.media)}</div>`;
 return `${top}<div class="card crdet">
 <span class="ono">${esc(crNo(r))} · ${esc(crONo(r))} ${esc(crClient(r))}</span>
 <div class="crh"><h2><i data-lucide="${k[1]}"></i>${k[0]}</h2><span class="stc ${s[1]}">${s[0]}</span></div>
 <small class="note">${ask?'استفسار':'خدمة ما بعد البيع'} · <span>من الزبون</span> · ${fmtDay(r.created)} ${new Date(r.created||0).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}</small>
 ${r.text?`<p class="crtxt">${esc(r.text)}</p>`:''}${fMediaHtml(r.media)}
 <div class="srow" style="margin-top:10px">${o?`<button class="btn" data-crorder="${esc(r.order)}"><i data-lucide="file-text"></i>فتح الطلبية</button>`:''}${ph.length>=8?`<a class="btn wa" href="https://wa.me/${esc(ph)}" target="_blank" rel="noopener"><i data-lucide="message-circle"></i>واتساب</a>`:''}</div></div>
 ${r.reply?`<div class="card"><small class="note">ردك${r.replyAt?' · '+fmtDay(r.replyAt):''}</small><p class="crtxt">${esc(r.reply)}</p>${(r.offers||[]).map((x,k)=>`<div class="frow crold"><span>العرض ${k+1}: <s>${crDh(x.fee)}</s></span><b>رفضه${x.why?' · '+esc(crWhy(x.why,x.note)):''}</b></div>`).join('')}${r.fee&&!['no','feeno'].includes(r.status)?`<div class="frow"><span>الرسوم${(r.offer||1)>1?' (العرض الثاني)':''}</span><b>${crDh(r.fee)}</b></div><div class="frow"><span>موافقة الزبون</span><b>${r.feeOk===true?'وافق':r.feeOk===false?'لم يوافق':'لم يرد بعد'}</b></div>`:''}${crCxLine(r)?`<p class="note crcx">${esc(crCxLine(r))}</p>`:''}</div>`:crCxLine(r)?`<div class="card"><p class="note crcx">${esc(crCxLine(r))}</p></div>`:''}
 ${r.status==='new'?`<div class="card"><label class="lbl" for="crrep">${ask?'الرد على الاستفسار':'الرد على الزبون'}</label><textarea id="crrep" rows="4" maxlength="2000" placeholder="${ask?'اكتب جوابك':'مثلاً: سيزوركم الفني يوم الخميس'}"></textarea>
  ${ask?'<p class="note">يُغلق الاستفسار بعد ردك.</p>':`<label class="lbl" for="crfee" style="margin-top:10px">الرسوم (اتركها فارغة إن كانت الخدمة مجانية)</label><div class="srow" style="flex-wrap:nowrap"><input id="crfee" type="number" inputmode="decimal" min="0" step="1" style="flex:1"><span>درهم</span></div><p class="note">مع الرسوم لا تبدأ الخدمة حتى يوافق الزبون عليها من صفحته.</p>`}
  <p class="crerr" aria-live="polite" aria-atomic="true">${esc(CRV.err)}</p><button class="btn main" style="width:100%" data-crsend${CRV.busy?' disabled':''}><i data-lucide="send"></i>${CRV.busy?'جارٍ الإرسال…':'إرسال الرد'}</button></div>`:''}
 ${crTellHtml(r)}${r.status==='fee'?`<p class="note">ينتظر الطلب موافقة الزبون على الرسوم قبل البدء${(r.offer||1)>1?' · هذا العرض الثاني والأخير':''}.</p>`:''}
 ${r.status==='feeno'?`<div class="card"><label class="lbl" for="crofr">العرض الثاني والأخير (درهم)</label><div class="srow" style="flex-wrap:nowrap"><input id="crofr" type="number" inputmode="decimal" min="1" step="1" style="flex:1"><span>درهم</span></div><p class="note">إن رفضه الزبون يُغلق الطلب تلقائياً.</p><p class="crerr" aria-live="polite" aria-atomic="true">${esc(CRV.err)}</p><button class="btn main" style="width:100%" data-croffer><i data-lucide="send"></i>إرسال العرض</button><button class="btn" style="width:100%;margin-top:8px" data-crcancel><i data-lucide="ban"></i>إلغاء الطلب</button></div>`:''}
 ${r.status==='work'||(r.status==='fee'&&fu)?`<div class="card">${fu?`<button class="btn" style="width:100%" data-fopen="${esc(fu.id)}"><i data-lucide="list-checks"></i>فتح المتابعة ${esc(fNo(fu))}</button>`:o?`<button class="btn" style="width:100%" data-crfollow><i data-lucide="list-plus"></i>إنشاء متابعة للعمال من هذا الطلب</button>`:''}
  ${r.status==='work'?`<button class="btn main" style="width:100%;margin-top:8px" data-crdone><i data-lucide="circle-check"></i>تم إنجاز الخدمة</button>`:''}<p class="crerr" aria-live="polite" aria-atomic="true">${esc(CRV.err)}</p></div>`:''}`}

const crErr=e=>{const m=(e&&e.message)||'';return /bad_step/.test(m)?'تغيّرت حالة الطلب، أعد فتحه':/empty/.test(m)?'اكتب الرد أولاً':/bad_amount/.test(m)?'المبلغ غير صحيح':/forbidden/.test(m)?'لا تملك صلاحية هذا الإجراء':/bad_amount/.test(m)?'المبلغ غير صحيح':/not_found/.test(m)?'الطلب غير موجود':/deleted/.test(m)?'الطلب في سلة المحذوفات':'تعذّر الحفظ على الخادم. تحقّق من الاتصال.'};
function crPut(d){if(!d||!d.id)return;const i=CREQ.findIndex(x=>x.id===d.id);if(i>=0)CREQ[i]=d;else CREQ.unshift(d);store('asalat-creqs',CREQ)}
async function crRpc(fn,args){if(!navigator.onLine||!window.AUTH||!AUTH.sb)throw new Error('offline');const r=await AUTH.sb.rpc(fn,args);if(r.error)throw r.error;return r.data}
function crGo(id){const q=CREQ.find(x=>x.id===id);if(q&&q.kind==='ask'&&!q.deleted&&cqGo(q))return;CRV.cur=id;CRV.err='';CRV.menu=false;view='creq';render()}
window.addEventListener('click',async e=>{const b=e.target.closest('[data-croffer],[data-crtab],[data-crsub],[data-cropen],[data-crback],[data-crsend],[data-crdone],[data-crfollow],[data-crorder],[data-crmenu],[data-crcancel],[data-crdel]');
 if(!b||!b.closest('#app'))return;const d=b.dataset;e.stopPropagation();
 if(d.crtab){CRV.tab=d.crtab;render(true);return}
 if(d.crsub){CRV.sub=d.crsub;render(true);return}
 if(d.cropen){crGo(d.cropen);return}
 if(d.crback!=null){CRV.tab='c';view='follows';render();return}
 if(d.crorder){goOrder(d.crorder);return}
 if(d.crmenu!=null){CRV.menu=!CRV.menu;render(true);return}
 const r=CREQ.find(x=>x.id===CRV.cur);if(!r)return;
 if(d.crsend!=null){if(CRV.busy)return;const t=(document.getElementById('crrep')||{}).value||'',fe=document.getElementById('crfee'),fee=fe&&fe.value!==''?+fe.value:0;
  if(!t.trim()){CRV.err='اكتب الرد أولاً';render(true);return}
  if(!(fee>=0)||!isFinite(fee)){CRV.err='المبلغ غير صحيح';render(true);return}
  if(fee>0&&!await askDlg({title:'إرسال الرد مع الرسوم؟',msg:`سيرى الزبون الرسوم (${crDh(fee)}) ولن تبدأ الخدمة حتى يوافق عليها.`,ok:'إرسال'}))return;
  CRV.busy=true;CRV.err='';render(true);
  try{const x=await crRpc('creq_answer',{p_id:r.id,p_reply:t.trim(),p_fee:fee});crPut(x.data);toast(r.kind==='ask'?'تم إرسال الرد':fee>0?'تم الرد، بانتظار موافقة الزبون':'تم الرد')}catch(er){CRV.err=crErr(er);const ta=document.getElementById('crrep');CRV.keep=ta?ta.value:''}
  CRV.busy=false;render(true);if(CRV.keep){const ta=document.getElementById('crrep');if(ta)ta.value=CRV.keep;CRV.keep=''}return}
 if(d.croffer!=null){const v=(document.getElementById('crofr')||{}).value||'',fee=+v;if(!(fee>0)||!isFinite(fee)){CRV.err='اكتب مبلغاً صحيحاً';render(true);return}
  if(!await askDlg({title:'إرسال العرض الثاني؟',msg:`${crDh(fee)} · هذا آخر عرض؛ إن رفضه الزبون يُغلق الطلب.`,ok:'إرسال'}))return;
  try{const x=await crRpc('creq_offer',{p_id:r.id,p_fee:fee});crPut(x.data);CRV.err='';toast('أُرسل العرض الثاني')}catch(er){CRV.err=crErr(er)}render(true);return}
 if(d.crdone!=null){if(!await askDlg({title:'تسجيل الخدمة كمنجزة؟',msg:'سيرى الزبون حالة «تم».',ok:'تم'}))return;try{const x=await crRpc('creq_set',{p_id:r.id,p_act:'done'});crPut(x.data);CRV.err='';toast('تم تسجيل الخدمة كمنجزة')}catch(er){CRV.err=crErr(er)}render(true);return}
 if(d.crcancel!=null){CRV.menu=false;let why='',msg='سيرى الزبون حالة «ملغى» مع هذا السبب.';for(;;){why=await askDlg({title:'إلغاء هذا الطلب؟',msg,input:'text',value:why,ok:'إلغاء الطلب',danger:1});if(why==null){render(true);return}why=why.trim();if(why)break;msg='اكتب سبب الإلغاء أولاً، يظهر للزبون.'}try{const x=await crRpc('creq_set',{p_id:r.id,p_act:'cancel',p_note:why});crPut(x.data);toast('أُلغي الطلب')}catch(er){toast(crErr(er))}render(true);return}
 if(d.crdel!=null){CRV.menu=false;if(await crTrashIt(r)){CRV.tab='c';view='follows'}render();return}
 if(d.crfollow!=null){const o=crOrder(r);if(!o){toast('الطلبية غير موجودة');return}fNew(o.id);if(!FE)return;
  Object.assign(FE.f,{type:CRF[r.kind]||'other',desc:r.text||'',creq:r.id});if(r.fee&&r.feeOk)FE.fin={paid:true,amount:String(r.fee)};FD.from='creq';render();return}
});
/* the WhatsApp link opens by itself (a plain link, no pop-up blocker); the time is kept on the server */
window.addEventListener('click',e=>{const a=e.target.closest('[data-crtold]');if(!a||!a.closest('#app'))return;const r=CREQ.find(x=>x.id===CRV.cur);if(!r)return;
 r.told={...(r.told||{}),[r.status]:Date.now()};store('asalat-creqs',CREQ);setTimeout(()=>render(true),300);
 crRpc('creq_set',{p_id:r.id,p_act:'told'}).then(x=>crPut(x.data)).catch(()=>{})});
window.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('[data-cropen]')&&e.target.closest('#app')){e.preventDefault();crGo(e.target.dataset.cropen)}});
/* 21/12 (model أ): swipe a request to the left, press «حذف», confirm: it goes to «سلة المحذوفات» (manager only, like the other follow-ups);
   the client no longer sees it; from the trash: «استرجاع» or a permanent delete with its photos and videos */
async function crTrashIt(r){if(!fMgr())return false;
 if(!await askDlg({title:'حذف الطلب؟',msg:`${crNo(r)} · ${crClient(r)}\nينتقل إلى سلة المحذوفات ويمكن استرجاعه. لن يراه الزبون بعد ذلك.`,ok:'حذف',danger:1}))return false;
 try{const x=await crRpc('creq_set',{p_id:r.id,p_act:'delete'});crPut(x.data);toast('نُقل الطلب إلى سلة المحذوفات');return true}catch(er){toast(crErr(er));return false}}
function crTrashHtml(){const L=fMgr()?crTrash():[];if(!L.length)return'';
 return `<h3 style="margin-top:16px">طلبات الزبائن</h3>${L.map(r=>`<div class="item"><span class="ic"><i data-lucide="${(CRK[r.kind]||CRK.repair)[1]}"></i></span><div class="grow"><b>${esc(crNo(r))} · ${(CRK[r.kind]||CRK.repair)[0]}</b><small>${esc(crONo(r))} ${esc(crClient(r))} · <span>حُذف في</span> ${fmtDay(r.deleted)}</small><div class="srow" style="margin-top:6px;flex-wrap:nowrap"><button class="btn" data-crrestore="${esc(r.id)}" style="flex:1;white-space:nowrap"><i data-lucide="rotate-ccw"></i>استرجاع</button><button class="btn" data-crpurge="${esc(r.id)}" style="flex:1;white-space:nowrap;color:#d04545"><i data-lucide="x"></i>حذف نهائي</button></div></div></div>`).join('')}`}
async function crPurge(id,ask=true){if(ask&&!await askDlg({title:'حذف نهائي؟',msg:'يُحذف الطلب مع صوره وفيديوهاته نهائياً، ولا يمكن استرجاعه.',ok:'حذف نهائي',danger:1}))return;
 try{const x=await crRpc('creq_set',{p_id:id,p_act:'purge'});const ps=(x.media||[]).map(m=>m.asset).filter(Boolean);if(ps.length)AUTH.sb.storage.from('media').remove(ps).catch(()=>{});CREQ=CREQ.filter(y=>y.id!==id);store('asalat-creqs',CREQ);if(ask)toast('تم الحذف نهائياً')}catch(er){toast(crErr(er))}render(true)}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-crswd],[data-crrestore],[data-crpurge]');if(!b||!b.closest('#app'))return;e.stopPropagation();const d=b.dataset;
 if(d.crswd){const r=CREQ.find(x=>x.id===d.crswd);if(r&&await crTrashIt(r))render(true);else render(true);return}
 if(d.crrestore){try{const x=await crRpc('creq_set',{p_id:d.crrestore,p_act:'restore'});crPut(x.data);toast('تم استرجاع الطلب')}catch(er){toast(crErr(er))}render(true);return}
 if(d.crpurge)crPurge(d.crpurge)},true);
