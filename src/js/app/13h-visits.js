/* =====================================================================
   23/12 (agreed step by step) — the appointments for the measurements, and the client's choices.
   · «مواعيد القياس»: the manager writes the client, the address, the day, the fee (never given back, taken off the price) and who goes:
     himself, or a worker with «يأخذ المقاسات», for this visit «المقاسات فقط» or «المقاسات والاختيارات». A draft order is made with it.
   · the worker measures with the app's own screens (only the measuring steps when he takes the measurements only). His work is kept on
     his phone (VSL) until he sends it; the manager approves: it goes into the draft order, and the client leaves the worker's phone.
   · the choices (order.ch): محدد / تقريبي / بدون. The offer is sent once every choice has one of the three; the contract once none is «تقريبي».
   Data: visits/<id> (supabase/visits.sql). The worker never sees a price, only the visit's fee.
   ===================================================================== */
let VISITS=load('asalat-visits',[]),VSL=load('asalat-vsl',{});
const VSV={id:'',f:null,err:'',busy:false};
const VS_FEE={agent:'مع المندوب نقداً',mgr:'استلمتها أنت',bank:'حُوّلت إلى الحساب',no:'لم تُدفع'};
const CHK=[['wood','شكل الخشب','نموذج 7'],['fab','نوع القماش','بيج 214'],['corn','شكل الزوايا','زاوية خشبية'],['arm','المساند لكل جهة','A مسند، B بدون'],['cur','قماش الستائر','مخمل أخضر 88']];
const CHS={e:['محدد','ok'],x:['تقريبي','hot'],n:['بدون','cx']};
function subVisits(){if(!DB||subVisits.on||!window.AUTH||!AUTH.active())return;subVisits.on=1;
 try{DB.collection('visits').onSnapshot(s=>{VISITS=s.docs.map(d=>d.data()).filter(x=>x&&x.id);store('asalat-visits',VISITS);
  if(!CANW()){let c=0;Object.keys(VSL).forEach(k=>{const v=VISITS.find(x=>x.id===k);if(!v||!['new','sent'].includes(v.st)){delete VSL[k];c=1}});if(c){store('asalat-vsl',VSL);if(order.visit_&&!VSL[order.visit_]){order=blank();store('asalat-draft',order);if(view==='new'){edit=null;step=0;view='visits';toast('أُغلقت هذه الزيارة')}}}}
  if(['visits','visit','home','order'].includes(view)&&!(view==='visit'&&document.activeElement&&document.activeElement.matches('input,textarea,select')))render(true)},()=>{})}catch(e){}}
if(window.AUTH&&AUTH.ready)AUTH.ready.then(()=>{let n=0;const go=()=>{if(DB&&AUTH.active())subVisits();else if(++n<120)setTimeout(go,700)};go()});
function vsPut(v){if(!v||!v.id)return;const i=VISITS.findIndex(x=>x.id===v.id);if(i>=0)VISITS[i]=v;else VISITS.unshift(v);store('asalat-visits',VISITS)}
const vsLive=v=>v.st==='new'||v.st==='sent',vsMine=()=>VISITS.filter(v=>vsLive(v)&&(CANW()||v.who===fMe())).sort((a,b)=>(a.d+a.t).localeCompare(b.d+b.t));
const vsDay=d=>{const n=atDiff(d,atToday());return `${n===0?'اليوم':n===1?'غداً':n===-1?'أمس':AT_WD[atDow(d)]} <bdi>${atDM(d)}</bdi>`};
const vsWho=v=>v.who==='mgr'?'أنت':esc(wName(v.who)||'مندوب محذوف'),vsPaid=v=>['agent','mgr','bank'].includes(v.feeAt);
const vsMeas=()=>staff.workers.filter(w=>w.meas&&w.name);
const vsName=v=>v.name||(()=>{const o=orders.find(x=>x.id===v.oid);return o?dn(o.client):'زبون'})();
/* ---------- the worker's copy: opened in the app's own screens ---------- */
function vsOn(){return !!(order&&order.visit_)}
function vsM(){return vsOn()&&order.lv_==='m'}
function vsIs(oid){return !CANW()&&!!VSL[String(oid||'').replace(/^v~/,'')]&&String(oid).startsWith('v~')}
function vsLocal(v){if(!VSL[v.id]){VSL[v.id]={id:'v~'+v.id,visit_:v.id,lv_:v.lv,status:'draft',clientId:null,client:{nick:'',name:v.name||'',phone:'',emirate:''},items:JSON.parse(JSON.stringify(v.items||[])),ch:{...(v.ch||{})},note:v.note||'',feeAt:v.feeAt||'',updated:''};store('asalat-vsl',VSL)}VSL[v.id].lv_=v.lv;return VSL[v.id]}
function vsKeep(o){const k=o&&o.visit_;if(!k||!VSL[k])return;VSL[k]={...VSL[k],items:JSON.parse(JSON.stringify(o.items||[])),ts:Date.now(),chg:1};store('asalat-vsl',VSL)}
function vsMedia(oid,m){const L=VSL[String(oid).slice(2)];const f=o=>{const x=o&&allMedia(o).find(y=>y.id===m.id);if(x){x.parts=(m.parts||[]).slice();if(m.psz)x.psz=m.psz;if(m.fail)x.fail=m.fail;else delete x.fail}};f(L);if(order.id===oid){f(order);store('asalat-draft',order)}store('asalat-vsl',VSL);const el=document.querySelector(`[data-mst="${m.id}"]`);if(el)el.textContent=mstate(m)}
/* the editor is left (a tab, back): the copy is kept and the editor emptied */
function vsLeave(){if(!vsOn()||view==='new')return;vsKeep(order);order=blank();edit=null;step=0;store('asalat-draft',order)}
function vsEdit(v,i){const L=vsLocal(v);order=JSON.parse(JSON.stringify(L));step=1;edit=i==null?null:i;sstep=i!=null&&order.items[i].shape?SLAST:0;tab='wood';view='new';store('asalat-draft',order);render()}

/* ---------- the choices ---------- */
function chNeed(o){const S=(o.items||[]).filter(it=>it.type==='salon'),C=(o.items||[]).some(it=>it.type==='curtain');return CHK.filter(([k])=>k==='cur'?C:!S.length?false:k==='corn'?S.some(it=>(cornersOf(it)||[]).length):true)}
const choOf=(o,k)=>((o.ch||{})[k])||{s:'',v:''};
const choMiss=o=>chNeed(o).filter(([k])=>{const c=choOf(o,k);return !c.s||(c.s!=='n'&&!String(c.v||'').trim())});
const chApx=o=>chNeed(o).filter(([k])=>choOf(o,k).s==='x');
/* what the order already says, proposed as the text */
function chAuto(o,k){const S=(o.items||[]).filter(it=>it.type==='salon'),u=a=>[...new Set(a.filter(Boolean))].join('، ');try{
 if(k==='wood')return u(S.map(it=>it.color?'لون '+it.color:''));
 if(k==='corn')return u(S.flatMap(it=>(cornersOf(it)||[]).map((_,i)=>((CTYPE[((it.corners||[])[i]||{}).type])||{}).n)));
 if(k==='arm')return u(S.flatMap(it=>(endsOf(it)||[]).map(([a,p])=>{const t=eKind(it,a+p);return a+': '+(t==='none'?'بدون':t==='box'?'بوكس':'مسند')})));
 if(k==='cur')return u((o.items||[]).filter(it=>it.type==='curtain').flatMap(it=>it.fabrics||[]))}catch(e){}return''}
function chForm(o,lk){const N=chNeed(o);if(!N.length)return'<p class="note">لا توجد اختيارات مطلوبة لهذه المنتجات.</p>';const au=N.filter(([k])=>!choOf(o,k).s&&chAuto(o,k));
 return `${au.length&&!lk?`<button class="btn dlwide" style="margin-top:0" data-chauto>أخذ المسجّل في المقاسات (${au.length})</button>`:''}${N.map(([k,t,ex])=>{const c=choOf(o,k);return `<div class="chi"><div class="chh"><b>${t}</b>${c.s?`<span class="stc ${CHS[c.s][1]}">${CHS[c.s][0]}</span>`:'<span class="stc late">لم يُسأل عنه</span>'}</div>
 ${lk?`<p translate="no">${esc(c.v||'')}</p>`:`<div class="segc" role="group" aria-label="${t}">${Object.entries(CHS).map(([s,[n]])=>`<button data-chs="${k}:${s}" aria-pressed="${c.s===s}">${n}</button>`).join('')}</div>${c.s==='e'||c.s==='x'?`<input data-ffree data-chv="${k}" aria-label="${t}" maxlength="200" value="${esc(c.v||'')}" placeholder="${esc(chAuto(o,k)||'مثلاً: '+ex)}">`:''}`}</div>`}).join('')}`}
const chRows=o=>chNeed(o).map(([k,t])=>{const c=choOf(o,k);return{t,v:c.s==='n'?'بدون':String(c.v||'').trim(),s:c.s||''}});
/* the order whose choices are on the screen: the worker's copy in his visit, the order itself for the manager */
function chHost(){if(view==='visit'&&!CANW())return VSL[VSV.id]||null;if(view==='deal')return orders.find(x=>x.id===DLV.oid)||null;return null}
function chSet(k,p){const o=chHost();if(!o)return;const ch={...(o.ch||{}),[k]:{...choOf(o,k),...p}};if(o.visit_){o.ch=ch;o.chg=1;store('asalat-vsl',VSL);return}
 const c=JSON.parse(JSON.stringify(o));c.ch=ch;saveOrderObj(c)}
/* the card in the page of the offer */
function chCard(o){const N=chNeed(o);if(!N.length)return'';const op=choMiss(o),ax=chApx(o),L=[...op,...ax],c=dtClient(o),ph=waNum((c&&c.phone)||o.client.phone||'');
 return `<details class="card dlc chc"${op.length||(ax.length&&(dealOf(o.id)||{}).q&&dealOf(o.id).q.st==='ok')?' open':''}><summary><b>اختيارات الزبون</b>${op.length?`<span class="stc late">ينقص ${op.length}</span>`:ax.length?`<span class="stc hot">${ax.length} تقريبي</span>`:'<span class="stc ok">محددة</span>'}</summary>${chForm(o)}
 ${L.length&&ph.length>7?`<a class="btn wa dlwide" target="_blank" rel="noopener" href="https://wa.me/${ph}?text=${encodeURIComponent(`السلام عليكم ${clName(o)}، نحتاج اختيارك النهائي في:\n${L.map(x=>'- '+x[1]).join('\n')}`)}"><i data-lucide="send"></i>اسأله عبر واتساب عن الناقص</a>`:''}</details>`}

/* ---------- pages ---------- */
function vsHome(){const L=vsMine();if(!L.length)return'';const w=CANW()?L.filter(v=>v.st==='sent').length:0,v=L[0];
 return `<button class="dcard atthome${w?' on':''}" data-view="visits"><span class="ic"><i data-lucide="ruler"></i></span><span class="grow"><b>مواعيد القياس</b><small>${w?`<span class="cnt">${w}</span> بانتظار اعتمادك`:`${vsDay(v.d)} <bdi>${v.t}</bdi> · <span translate="no">${esc(vsName(v))}</span>`}</small></span><i data-lucide="chevron-left"></i></button>`}
const vsChip=v=>v.st==='sent'?`<span class="stc hot">${CANW()?'راجعها':'أُرسلت'}</span>`:v.st==='ok'?'<span class="stc ok">تمت</span>':v.st==='x'?'<span class="stc cx">ملغاة</span>':v.d<atToday()?'<span class="stc late">فات موعدها</span>':'';
function vsRow(v){return `<button class="item vsr" data-vsopen="${esc(v.id)}"><span class="ic"><i data-lucide="ruler"></i></span><span class="grow"><b translate="no">${esc(vsName(v))}</b><small>${vsDay(v.d)} · <bdi>${v.t}</bdi>${CANW()?` · ${vsWho(v)}`:''}${v.ad?`<br><span translate="no">${esc(v.ad)}</span>`:''}</small></span>${vsChip(v)}</button>`}
function vVisits(){const M=CANW(),L=vsMine(),old=M?VISITS.filter(v=>!vsLive(v)).sort((a,b)=>(b.okAt||0)-(a.okAt||0)).slice(0,20):[],hold=M?VISITS.filter(v=>v.feeAt==='agent'&&v.st!=='x'):[];
 return `${back(M?'more':'home',M?'المزيد':'الرئيسية')}<h2 style="margin-top:10px">مواعيد القياس</h2>${M?`<button class="btn main dlwide" data-vsnew><i data-lucide="circle-plus"></i>موعد جديد</button>`:''}
 ${hold.length?`<div class="warn" style="margin-top:12px">رسوم عند المندوب: ${dlDh(hold.reduce((t,v)=>t+(+v.fee||0),0))}</div>`:''}
 <div style="margin-top:12px">${L.map(vsRow).join('')||'<div class="empty">لا توجد مواعيد قادمة.</div>'}</div>${old.length?`<h3 class="ath">السابقة</h3>${old.map(vsRow).join('')}`:''}`}
function vsGo(id){VSV.id=id;VSV.f=null;VSV.err='';view='visit';render();window.scrollTo(0,0)}
function vsFormNew(){const s=load('asalat-vsf',null);return s||{id:'v'+Date.now().toString(36)+rid(8),cid:'',name:'',ph:'',ad:'',map:'',wk:['صالون'],d:atAdd(atToday(),1),t:'17:00',paid:false,fee:'',who:'mgr',lv:'m'}}
function vsForm(){const f=VSV.f,M=vsMeas(),ed=!!f.edit;const inp=(k,l,a='')=>`<label class="lbl" for="vs_${k}">${l}</label><input id="vs_${k}" data-vsf="${k}" value="${esc(f[k])}" ${a||'autocomplete="off"'}>`;
 return `<div class="srow"><button class="nav prev" data-vsback><i data-lucide="chevron-right"></i>المواعيد</button></div><h2 class="dlh">${ed?'تعديل الموعد':'موعد جديد'}</h2><section class="card dlc">
 ${ed?'':`${inp('name','اسم الزبون الكامل')}<div id="vspick">${vsPick()}</div>${inp('ph','الهاتف (واتساب)','dir="ltr" lang="en" inputmode="tel" autocomplete="off"')}`}
 ${inp('ad','العنوان')}${inp('map','رابط الموقع من واتساب أو Google Maps (اختياري)','dir="ltr" inputmode="url" autocomplete="off" placeholder="https://"')}
 <span class="lbl">نوع العمل</span><div class="segc" role="group">${['صالون','ستائر','غير ذلك'].map(w=>`<button data-vswk="${w}" aria-pressed="${f.wk.includes(w)}">${w}</button>`).join('')}</div>
 <div class="grid2"><div>${inp('d','اليوم',`type="date" min="${atToday()}"`)}</div><div>${inp('t','الساعة','type="time"')}</div></div>
 <span class="lbl">رسوم الزيارة</span><div class="segc" role="group"><button data-vspd="0" aria-pressed="${!f.paid}">مجانية</button><button data-vspd="1" aria-pressed="${!!f.paid}">برسوم</button></div>${f.paid?inp('fee','المبلغ (درهم)',DL_NUM)+'<p class="note">لا تُرد إذا لم يتم الاتفاق، وتُخصم من ثمن الطلبية.</p>':''}
 <span class="lbl">من يذهب؟</span><div class="segc vsw" role="group"><button data-vswho="mgr" aria-pressed="${f.who==='mgr'}">أنا</button>${M.map(w=>`<button data-vswho="${esc(w.id)}" aria-pressed="${f.who===w.id}" translate="no">${esc(w.name)}</button>`).join('')}</div>${M.length?'':'<p class="note">لتفويض عامل: المزيد ← العمال والصلاحيات ← العامل ← «يأخذ المقاسات».</p>'}
 ${f.who!=='mgr'?`<span class="lbl">التفويض لهذه الزيارة</span><div class="segc" role="group"><button data-vslv="m" aria-pressed="${f.lv==='m'}">المقاسات فقط</button><button data-vslv="f" aria-pressed="${f.lv==='f'}">المقاسات والاختيارات</button></div>`:''}
 <p class="crerr" aria-live="polite">${esc(VSV.err)}</p><button class="btn main dlwide" data-vssave ${VSV.busy?'disabled':''}><i data-lucide="check"></i>حفظ الموعد</button><button class="btn dlwide" data-vscx>إلغاء</button></section>`}
function vsPick(){const f=VSV.f;if(!f)return'';if(f.cid){const c=clients.find(x=>x.id===f.cid);return c?`<p class="note">زبون مسجّل: <b>${esc(dn(c))}</b> <button class="btn" style="min-height:40px" data-vsunc>تغيير</button></p>`:''}
 const q=f.name.trim();if(q.length<2)return'';const L=clients.filter(c=>!c.archived&&cMatch(c,q)).slice(0,3);return L.map(c=>`<button class="item vsr" data-vspk="${esc(c.id)}"><span class="ic"><i data-lucide="user"></i></span><span class="grow"><b>${esc(dn(c))}</b><small>${c.phone?`<bdi dir="ltr">${esc(c.phone)}</bdi>`:'بدون هاتف'} · زبون مسجّل</small></span></button>`).join('')}
const vsWaMsg=v=>`السلام عليكم ${v.name}، موعد أخذ المقاسات يوم ${AT_WD[atDow(v.d)]} ${atDM(v.d)} الساعة ${v.t}.`+(+v.fee?`\nرسوم الزيارة ${dlF(v.fee)} درهم، تُخصم من ثمن الطلبية، ولا تُرد إذا لم يتم الاتفاق.`:'');
const vsInfo=(v,o)=>`<section class="card dlc"><div class="dlhd"><h3 translate="no">${esc(vsName(v))}</h3>${vsChip(v)}</div><div class="frow"><span>الموعد</span><b>${vsDay(v.d)} · <bdi>${v.t}</bdi></b></div>${v.ad?`<div class="frow"><span>العنوان</span><b translate="no">${esc(v.ad)}</b></div>`:''}${(v.wk||[]).length?`<div class="frow"><span>العمل</span><b>${v.wk.map(esc).join('، ')}</b></div>`:''}<div class="frow"><span>الرسوم</span><b>${+v.fee?dlDh(v.fee):'مجانية'}</b></div>${o||''}</section>`;
function vsFee(v){if(!+v.fee)return'';const M=CANW(),cur=!M&&VSL[v.id]?VSL[v.id].feeAt:v.feeAt,opt=M?(v.who==='mgr'?['mgr','bank','no']:['agent','mgr','bank','no']):['agent','bank','no'];
 if(!M&&v.feeAt==='mgr')return'';
 return `<section class="card dlc"><h3>رسوم الزيارة: ${dlDh(v.fee)}</h3>${M&&v.feeAt==='agent'&&v.who!=='mgr'?`<p class="note">المبلغ نقداً عند <b translate="no">${vsWho(v)}</b>.</p><button class="btn main dlwide" data-vsfee="mgr"><i data-lucide="hand-coins"></i>سلّمها لي</button>`:`<div class="segc vsw" role="group">${opt.map(k=>`<button data-vsfee="${k}" aria-pressed="${cur===k}">${!M&&k==='agent'?'استلمتها نقداً':VS_FEE[k]}</button>`).join('')}</div>`}</section>`}
function vsItems(o,open){return (o.items||[]).map((it,i)=>`<div class="item icard"><span class="ic${PIMG[it.type]?' pic':''}">${pPic(it.type)||'<i data-lucide="package"></i>'}</span><div class="grow"><b>${i+1}. ${esc(itemTitle(it))}</b><small>${line(it)}</small>${(it.media||[]).length?`<small>${it.media.length} صور وتسجيلات${it.media.some(m=>!mDone(m))?' · جارٍ الرفع':''}</small>`:''}</div>${open?`<button class="btn" data-vsit="${i}"><i data-lucide="pencil"></i>فتح</button>`:''}</div>`).join('')}
function vVisit(){if(VSV.f)return vsForm();const v=VISITS.find(x=>x.id===VSV.id),M=CANW(),head=`<div class="srow"><button class="nav prev" data-vsback><i data-lucide="chevron-right"></i>المواعيد</button></div>`;
 if(!v||(!M&&!vsLive(v)))return head+'<div class="empty">أُغلقت هذه الزيارة.</div>';const o=orders.find(x=>x.id===v.oid),live=vsLive(v);
 if(M){const ph=waNum(v.ph||'');return head+vsInfo(v,`<div class="frow"><span>من يذهب</span><b><span translate="no">${vsWho(v)}</span>${v.who!=='mgr'?` · ${v.lv==='m'?'المقاسات فقط':'المقاسات والاختيارات'}`:''}</b></div>`)
  +(live?`<div class="grid2 vsb">${ph.length>7?`<a class="btn wa" target="_blank" rel="noopener" href="https://wa.me/${ph}?text=${encodeURIComponent(vsWaMsg(v))}"><i data-lucide="send"></i>تأكيد الموعد</a>`:''}<button class="btn" data-vsedit><i data-lucide="pencil"></i>تعديل الموعد</button></div>`:'')
  +(live&&v.who==='mgr'?`<section class="card dlc"><h3>المقاسات</h3><button class="btn main dlwide" data-vsmy ${o?'':'disabled'}><i data-lucide="ruler"></i>${o&&o.items.length?'متابعة المقاسات':'بدء المقاسات'}</button>${o&&o.items.length?`<button class="btn dlwide" data-vsok><i data-lucide="check"></i>انتهت الزيارة</button>`:''}</section>`:'')
  +(v.st==='new'&&v.who!=='mgr'?'<p class="note" style="margin-top:12px">يصلك إشعار عندما يرسل المقاسات.</p>':'')
  +(v.st==='sent'?`<section class="card dlc"><h3>ما أرسله <span translate="no">${vsWho(v)}</span></h3><p class="note">${dlAt(v.sentAt)}</p>${vsItems(v)}${v.note?`<p class="atwhy"><span>ملاحظة: </span><b translate="no">${esc(v.note)}</b></p>`:''}${mediaView(v)||''}${v.lv==='f'?`<h4>اختيارات الزبون</h4>${chForm(v,1)}`:''}<p class="note">بعد الاعتماد تُقفل المقاسات عنده، ويختفي الزبون من حسابه. يمكنك أنت تعديلها في الطلبية.</p><button class="btn main dlwide" data-vsok ${VSV.busy?'disabled':''}><i data-lucide="check"></i>اعتماد المقاسات</button></section>`:'')
  +vsFee(v)+(o?`<button class="btn dlwide" data-vsord="${esc(o.id)}"><i data-lucide="clipboard-list"></i>فتح الطلبية${v.st==='ok'?' وإكمال التفاصيل':''}</button>`:'')+(live?'<button class="btn dlwide vsx" data-vscancel><i data-lucide="ban"></i>إلغاء الموعد</button>':'')}
 const L=vsLocal(v),up=allMedia(L).filter(m=>!mDone(m)).length,ph=String(v.ph||'').replace(/[^\d+]/g,'');
 return head+vsInfo(v)+`<div class="grid2 vsb"><a class="btn" href="tel:${esc(ph)}"><i data-lucide="phone"></i>اتصال</a><a class="btn" target="_blank" rel="noopener" href="${esc(v.map||'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(v.ad||''))}"><i data-lucide="map-pin"></i>الطريق</a></div>
 <div class="atwarn" style="margin-top:12px"><i data-lucide="message-circle"></i><span>إذا سألك الزبون عن السعر: المدير سيتواصل معك.</span></div>
 <section class="card dlc"><h3>المقاسات</h3>${vsItems(L,1)}<button class="btn${L.items.length?'':' main'} dlwide" data-vsadd><i data-lucide="circle-plus"></i>${L.items.length?'إضافة منتج':'بدء المقاسات'}</button></section>
 ${v.lv==='f'?`<section class="card dlc"><h3>اختيارات الزبون</h3>${L.items.length?chForm(L):'<p class="note">سجّل المقاسات أولاً.</p>'}</section>`:''}${vsFee(v)}
 <section class="card dlc"><label class="lbl" for="vsnote" style="margin-top:0">ملاحظة للمدير (اختياري)</label><textarea id="vsnote" data-ffree data-vsnote rows="2" maxlength="2000">${esc(L.note||'')}</textarea>${v.st==='sent'?`<p class="note">أُرسلت ${dlAt(v.sentAt)}. يمكنك التعديل والإرسال مرة أخرى حتى يعتمدها المدير.</p>`:''}
 ${up?`<p class="note">بقي رفع ${up} من الصور والتسجيلات.</p>`:''}<p class="crerr" aria-live="polite">${esc(VSV.err)}</p><button class="btn main dlwide" data-vssend><i data-lucide="send"></i>${v.st==='sent'?'إرسال التعديل':'إرسال إلى المدير'}</button></section>`}
/* in the order's page: its visit */
function vsOrd(o){if(!CANW())return'';const v=VISITS.find(x=>x.oid===o.id&&vsLive(x));return v?`<button class="dlbtn" data-vsopen="${esc(v.id)}"><i data-lucide="ruler"></i><span class="grow"><b>موعد القياس</b><small>${vsDay(v.d)} · <bdi>${v.t}</bdi> · ${vsWho(v)}</small></span>${vsChip(v)}<i data-lucide="chevron-left"></i></button>`:''}

/* ---------- saving ---------- */
const vsErr=e=>{const m=(e&&e.message)||'';return /^offline$|fetch|network/i.test(m)?'يحتاج اتصالاً بالإنترنت':/who/.test(m)?'هذا العامل غير مفوّض بأخذ المقاسات':/dates/.test(m)?'اليوم أو الساعة غير صحيح':/fields/.test(m)?'اكتب الاسم والهاتف والعنوان':/paid/.test(m)?'الرسوم مدفوعة، ولا يتغير مبلغها':/not_found/.test(m)?'لم تصل الطلبية إلى الخادم بعد. حاول بعد لحظات':/closed|step/.test(m)?'أُغلقت هذه الزيارة':/chars|items/.test(m)?'المقاسات غير مكتملة أو فيها رمز غير مقبول':'تعذّر الحفظ. حاول مرة أخرى'};
async function vsRpc(fn,a){if(VSV.busy)return null;VSV.busy=true;VSV.err='';const k=fn+JSON.stringify(a);if(vsRpc.k!==k){vsRpc.k=k;vsRpc.e='v'+Date.now().toString(36)+rid(10)}
 try{const r=await crRpc(fn,{...a,p_eid:vsRpc.e});vsRpc.k=null;if(r.visit)vsPut(r.visit);if(r.order&&CANW()){const c=r.order;if(!isDirty('orders',c.id))setTimeout(()=>{mergeCol('orders',[c],true);render(true)},0)}return r}catch(e){console.warn(e);VSV.err=vsErr(e);toast(VSV.err);return null}finally{VSV.busy=false}}
async function vsSave(){const f=VSV.f,fee=f.paid?dlN(f.fee):0;const e=!f.edit&&!f.name.trim()?'اكتب اسم الزبون':!f.edit&&digits(f.ph).length<8?'رقم الهاتف غير صحيح':!f.ad.trim()?'اكتب العنوان':!f.wk.length?'اختر نوع العمل':!f.d||f.d<atToday()?'اليوم غير صحيح':!f.t?'اكتب الساعة':f.paid&&!(fee>0)?'اكتب مبلغ الرسوم':f.map.trim()&&!/^https:\/\//.test(f.map.trim())?'رابط الموقع يبدأ بـ https://':'';
 if(e){VSV.err=e;render(true);toast(e);return}if(!navigator.onLine){VSV.err='يحتاج اتصالاً بالإنترنت';render(true);return}
 let o=f.oid&&orders.find(x=>x.id===f.oid);
 if(!o){let c=(f.cid&&clients.find(x=>x.id===f.cid))||findClient({phone:f.ph,name:f.name});if(!c){c=newClient({name:f.name.trim(),phone:f.ph.trim()});c.address=f.ad.trim();c.map=f.map.trim();persistClient(c,true)}else if(!c.address||(!c.map&&f.map.trim())){c.address=c.address||f.ad.trim();c.map=c.map||f.map.trim();persistClient(c,true)}
  o={...blank(),clientId:c.id,client:snap(c)};if(!o.client.name)o.client.name=f.name.trim();o.ts=Date.now();persist(o,true);f.oid=o.id;store('asalat-vsf',f)}
 const same=f.edit&&f.was===f.who;if(f.edit&&!same){if(!(await vsRpc('visit_act',{p_id:f.id,p_act:'x',p:{}}))){render(true);return}f.id='v'+Date.now().toString(36)+rid(8);f.was=f.who}
 const p={id:f.id,oid:o.id,ono:o.no||null,name:f.name.trim()||dn(o.client),ph:f.ph.trim(),ad:f.ad.trim(),map:f.map.trim(),wk:f.wk,d:f.d,t:f.t,fee:String(fee),who:f.who,lv:f.who==='mgr'?'f':f.lv};
 const pr=vsRpc('visit_save',{p});render(true);const r=await pr;if(!r){render(true);return}localStorage.removeItem('asalat-vsf');VSV.f=null;VSV.id=p.id;view='visit';render();window.scrollTo(0,0);toast(p.who==='mgr'?'حُفظ الموعد':'حُفظ الموعد، ووصل إشعار إلى '+wName(p.who))}
/* letters that the server refuses in a worker's text are replaced */
const vsClean=x=>typeof x==='string'?x.replace(/"/g,'″').replace(/`/g,"'").replace(/</g,'‹').replace(/>/g,'›'):Array.isArray(x)?x.map(vsClean):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[k,vsClean(v)])):x;
async function vsSend(v){const L=VSL[v.id];if(!L)return;const S=L.items.filter(it=>it.type==='salon'),C=L.items.filter(it=>it.type==='curtain'),up=allMedia(L).filter(m=>!mDone(m)&&m.fail!=='big');
 const e=!L.items.length?'سجّل المقاسات أولاً':S.some(it=>!it.shape||sidesOf(it).some(k=>!num((it.wood||{})[k])))?'قياس أحد جدران الصالون ناقص':C.some(it=>!cTotal(it)||!num(it.height))?'عرض الستارة أو ارتفاعها ناقص':v.lv==='f'&&choMiss(L).length?'اختر محدد أو تقريبي أو بدون لـ: '+choMiss(L).map(x=>x[1]).join('، '):+v.fee&&!L.feeAt&&!v.feeAt?'سجّل كيف دُفعت رسوم الزيارة':up.length?'انتظر اكتمال رفع الصور والتسجيلات':'';
 if(e){VSV.err=e;render(true);toast(e);if(up.length)retryMedia();return}
 if(L.feeAt&&L.feeAt!==v.feeAt)if(!(await vsRpc('visit_act',{p_id:v.id,p_act:'fee',p:{to:L.feeAt}}))){render(true);return}
 const items=vsClean(JSON.parse(JSON.stringify(L.items))).map(it=>{itemUid(it);(it.media||[]).forEach(m=>{delete m.busy;delete m.local});return it});
 const pr=vsRpc('visit_send',{p_id:v.id,p:{items,ch:vsClean(L.ch||{}),note:vsClean(L.note||'')}});render(true);if(await pr){delete L.chg;store('asalat-vsl',VSL);toast('أُرسلت إلى المدير')}render(true)}

window.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-vsnew],[data-vsopen],[data-vsback],[data-vssave],[data-vscx],[data-vswk],[data-vspd],[data-vswho],[data-vslv],[data-vspk],[data-vsunc],[data-vsedit],[data-vsmy],[data-vsok],[data-vsfee],[data-vsord],[data-vscancel],[data-vsadd],[data-vsit],[data-vssend],[data-chs],[data-chauto]');
 if(!b||!b.closest('#app'))return;const d=b.dataset;e.stopPropagation();e.preventDefault();const f=VSV.f,v=VISITS.find(x=>x.id===VSV.id),keep=()=>{store('asalat-vsf',f);VSV.err='';render(true)};
 if(d.chs){const[k,s]=d.chs.split(':'),o=chHost();if(!o)return;const c=choOf(o,k);chSet(k,{s,v:s==='n'?'':c.v||(s==='e'?chAuto(o,k):'')});VSV.err='';render(true);return}
 if(d.chauto!=null){const o=chHost();if(!o)return;chNeed(o).forEach(([k])=>{const h=chHost();if(!choOf(h,k).s&&chAuto(h,k))chSet(k,{s:'e',v:chAuto(h,k)})});render(true);return}
 if(d.vsopen){vsGo(d.vsopen);return}
 if(d.vsback!=null){VSV.f=null;VSV.err='';view='visits';render();return}
 if(d.vsnew!=null){if(!CANW())return;VSV.f=vsFormNew();VSV.err='';view='visit';render();window.scrollTo(0,0);return}
 if(d.vsadd!=null){vsEdit(v,null);return}if(d.vsit!=null){vsEdit(v,+d.vsit);return}if(d.vssend!=null){vsSend(v);return}
 if(d.vsfee){if(!CANW()){VSL[v.id].feeAt=d.vsfee;store('asalat-vsl',VSL);VSV.err='';render(true);return}await vsRpc('visit_act',{p_id:v.id,p_act:'fee',p:{to:d.vsfee}});render(true);return}
 if(!CANW())return;
 if(d.vscx!=null){localStorage.removeItem('asalat-vsf');VSV.f=null;VSV.err='';view=f.edit?'visit':'visits';render();return}
 if(d.vswk){f.wk=f.wk.includes(d.vswk)?f.wk.filter(x=>x!==d.vswk):[...f.wk,d.vswk];keep();return}
 if(d.vspd!=null){f.paid=d.vspd==='1';keep();return}if(d.vswho){f.who=d.vswho;keep();return}if(d.vslv){f.lv=d.vslv;keep();return}
 if(d.vspk){const c=clients.find(x=>x.id===d.vspk);if(c)Object.assign(f,{cid:c.id,name:String(c.name||c.nick||''),ph:c.phone||'',ad:f.ad||c.address||'',map:f.map||c.map||''});keep();return}
 if(d.vsunc!=null){f.cid='';keep();return}
 if(d.vssave!=null){vsSave();return}
 if(d.vsedit!=null){VSV.f={edit:1,id:v.id,oid:v.oid,name:v.name||'',ph:v.ph||'',ad:v.ad||'',map:v.map||'',wk:v.wk||[],d:v.d,t:v.t,paid:+v.fee>0,fee:+v.fee?String(v.fee):'',who:v.who,was:v.who,lv:v.lv,cid:''};render();window.scrollTo(0,0);return}
 if(d.vsmy!=null){editOrder(v.oid);return}
 if(d.vsord){goOrder(d.vsord);return}
 if(d.vsok!=null){if(v.who!=='mgr'&&!(await askDlg({title:'اعتماد المقاسات؟',msg:'تنتقل إلى الطلبية، وتُقفل عند المندوب.',ok:'اعتماد'})))return;const pr=vsRpc('visit_act',{p_id:v.id,p_act:'ok',p:{}});render(true);if(await pr)toast('اعتُمدت المقاسات. أكمل الاختيارات وعرض السعر من الطلبية');render(true);return}
 if(d.vscancel!=null){if(!(await askDlg({title:'إلغاء الموعد؟',msg:'يختفي من حساب المندوب. الطلبية المسودة تبقى عندك.',ok:'إلغاء الموعد',cancel:'رجوع',danger:true})))return;if(await vsRpc('visit_act',{p_id:v.id,p_act:'x',p:{}}))toast('أُلغي الموعد');render(true)}},true);
document.addEventListener('input',e=>{const t=e.target,d=t.dataset||{};if(d.chv){chSet.t&&clearTimeout(chSet.t);const k=d.chv,val=t.value;if(!CANW()){chSet(k,{v:val});return}chSet.p=()=>{chSet.p=null;chSet(k,{v:val})};chSet.t=setTimeout(()=>chSet.p&&chSet.p(),500);return}
 if(d.vsnote!=null&&VSL[VSV.id]){VSL[VSV.id].note=t.value;store('asalat-vsl',VSL);return}
 if(d.vsf&&VSV.f){VSV.f[d.vsf]=t.value;if(!VSV.f.edit)store('asalat-vsf',VSV.f);if(d.vsf==='name'){const x=$('#vspick');if(x&&!VSV.f.cid){x.innerHTML=vsPick();icons()}}}});
/* a text still waiting is saved before the next press is handled */
document.addEventListener('focusout',e=>{if(e.target.dataset&&e.target.dataset.chv&&chSet.p){clearTimeout(chSet.t);chSet.p();if(view==='deal')setTimeout(()=>{if(!(document.activeElement&&document.activeElement.matches('input,textarea,select')))render(true)},250)}});
