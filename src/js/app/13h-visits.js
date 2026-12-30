/* =====================================================================
   23/12 (agreed step by step) — the appointments for the measurements, and the client's choices.
   · «مواعيد القياس»: the manager writes the client, the address, the day, the fee (never given back, taken off the price) and who goes:
     himself, or a worker with «يأخذ المقاسات», for this visit «المقاسات فقط» or «المقاسات والاختيارات». A draft order is made with it.
   · the worker measures with the app's own screens (only the measuring steps when he takes the measurements only). His work is kept on
     his phone (VSL) until he sends it; the manager approves: it goes into the draft order, and the client leaves the worker's phone.
   · the choices (order.ch): محدد / تقريبي / بدون. The offer is sent once every choice has one of the three; the contract once none is «تقريبي».
   Data: visits/<id> (supabase/visits.sql). The worker never sees a price, only the visit's fee.
   23/12 (evening, his 7 remarks): the client is chosen or added as in a new order; an order not archived is taken by itself; the client can be
   corrected or changed from the appointment; a cancellation asks why (put off = another day); a paid fee is never lost; closed appointments are
   swiped away; the fee is in the list; leaving an edit asks to save it; «اليوم» first, then the newest.
   ===================================================================== */
let VISITS=load('asalat-visits',[]),VSL=load('asalat-vsl',{}),VSN=load('asalat-vsn',{});
const VSV={id:'',f:null,err:'',busy:false,orig:'',map:{},re:'',sw:0},VS_PEND=new Map(),VS_GONE=new Set();
const VS_FEE={agent:'مع المندوب نقداً',mgr:'استلمتها أنت',bank:'حُوّلت إلى الحساب',no:'لم تُدفع'};
const CHK=[['wood','شكل الخشب','نموذج 7'],['fab','نوع القماش','بيج 214'],['corn','شكل الزوايا','زاوية خشبية'],['arm','المساند لكل جهة','A مسند، B بدون'],['cur','قماش الستائر','مخمل أخضر 88']];
const CHS={e:['محدد','ok'],x:['تقريبي','hot'],n:['بدون','cx']};
function subVisits(){if(!DB||subVisits.on||!window.AUTH||!AUTH.active())return;subVisits.on=1;
 try{DB.collection('visits').onSnapshot(s=>{VISITS=s.docs.map(d=>d.data()).filter(x=>x&&x.id);store('asalat-visits',VISITS);setTimeout(vsAdr,400);
  if(!CANW()){let c=0;Object.keys(VSL).forEach(k=>{const v=VISITS.find(x=>x.id===k);if(!v||!['new','sent'].includes(v.st)){delete VSL[k];c=1}});if(c){store('asalat-vsl',VSL);if(order.visit_&&!VSL[order.visit_]){order=blank();store('asalat-draft',order);if(view==='new'){edit=null;step=0;view='visits';toast('أُغلقت هذه الزيارة')}}}}
  if(['visits','visit','home','order'].includes(view)&&!(view==='visit'&&document.activeElement&&document.activeElement.matches('input,textarea,select')))render(true)},()=>{});
 if(CANW())DB.collection('visitn').onSnapshot(s=>{VSN={};s.docs.forEach(d=>{const x=d.data();if(x&&x.id)VSN[x.id]=x});store('asalat-vsn',VSN);if(view==='visits')render(true)},()=>{})}catch(e){}}
if(window.AUTH&&AUTH.ready)AUTH.ready.then(()=>{let n=0;const go=()=>{if(DB&&AUTH.active())subVisits();else if(++n<120)setTimeout(go,700)};go()});
function vsPut(v){if(!v||!v.id)return;const i=VISITS.findIndex(x=>x.id===v.id);if(i>=0)VISITS[i]=v;else VISITS.unshift(v);store('asalat-visits',VISITS)}
const vsLive=v=>v.st==='new'||v.st==='sent',vsMine=()=>VISITS.filter(v=>vsLive(v)&&(CANW()||v.who===fMe())).sort((a,b)=>(a.d+a.t).localeCompare(b.d+b.t));
const vsDay=d=>{const n=atDiff(d,atToday());return `${n===0?'اليوم':n===1?'غداً':n===-1?'أمس':AT_WD[atDow(d)]} <bdi>${atDM(d)}</bdi>`};
const vsWho=v=>v.who==='mgr'?'أنت':esc(wName(v.who)||'مندوب محذوف'),vsPaid=v=>['agent','mgr','bank'].includes(v.feeAt);
const vsMeas=()=>staff.workers.filter(w=>w.meas&&w.name);
const vsName=v=>v.name||(VSN[v.id]||{}).name||(()=>{const o=orders.find(x=>x.id===v.oid);return o?dn(o.client):'زبون'})();
const vsCid=v=>(VSN[v.id]||{}).cid||(orders.find(x=>x.id===v.oid)||{}).clientId||'';
/* the client's orders an appointment may join: not archived, not cancelled, not delivered */
const vsOrds=cid=>orders.filter(o=>o.clientId===cid&&!oArc(o)&&!oWait(o)&&o.status!=='canceled'&&!(o.status==='saved'&&stageOf(o)==='done'));
const vsEmpty=o=>!!o&&isDraft(o)&&!(o.items||[]).length&&!DEALS[o.id];
/* the fee of a cancelled appointment, paid and not used yet: it follows the client to his next order */
const vsCred=(cid,oid)=>cid?VISITS.filter(v=>v.st==='x'&&+v.fee&&vsPaid(v)&&v.oid!==oid&&vsCid(v)===cid&&!DEALS[v.oid]&&!(orders.find(o=>o.id===v.oid)||{items:[]}).items.length):[];
async function vsClaim(o){const L=o&&CANW()&&navigator.onLine?vsCred(o.clientId,o.id):[];if(!L.length)return;try{await flushWrites()}catch(e){}let n=0;for(const v of L)if(await vsRpc('visit_act',{p_id:v.id,p_act:'move',p:{to:o.id}}))n+=+v.fee;if(n)toast(`رسوم زيارة سابقة مدفوعة (${dlDh(n).replace(/<[^>]*>/g,'')}) تُخصم من هذه الطلبية`)}
/* a question with several answers; null = back */
function vsAsk({title,msg,opts}){return new Promise(res=>{const el=$('#v6dlg');el.innerHTML=`<div class="v6box" role="alertdialog" aria-modal="true" aria-labelledby="v6t"><h3 id="v6t">${esc(title)}</h3>${msg?`<p style="white-space:pre-line">${esc(msg)}</p>`:''}${opts.map(([k,t,c])=>`<button class="btn dlwide${c?' '+c:''}" data-vsan="${k}">${esc(t)}</button>`).join('')}<button class="btn dlwide" data-vsan="">رجوع</button></div>`;
 el.hidden=false;setTimeout(()=>{const b=el.querySelector('[data-vsan]');b&&b.focus()},30);const done=v=>{el.hidden=true;el.onclick=null;el.onkeydown=null;res(v||null)};
 el.onclick=e=>{const b=e.target.closest('[data-vsan]');if(b)done(b.dataset.vsan);else if(e.target===el)done(null)};el.onkeydown=e=>{if(e.key==='Escape')done(null)}})}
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
function chNeed(o){const S=(o.items||[]).filter(it=>it.type==='salon'),aW=S.length>0&&S.every(sW),aF=S.length>0&&S.every(sF),C=(o.items||[]).some(it=>it.type==='curtain');return CHK.filter(([k])=>k==='cur'?C:!S.length||(aW&&k==='fab')||(aF&&(k==='wood'||k==='arm'))?false:k==='corn'?S.some(it=>(cornersOf(it)||[]).length):true)}
/* 26/12: what the measures already say counts as asked: it is read each time, so it follows a change; what he wrote himself stays */
const choOf=(o,k)=>{const c=(o.ch||{})[k];if(c&&c.s)return c;const v=chAuto(o,k);return v?{s:'e',v,a:1}:{s:'',v:''}};
const choMiss=o=>chNeed(o).filter(([k])=>{const c=choOf(o,k);return !c.s||(c.s!=='n'&&!String(c.v||'').trim())});
const chApx=o=>chNeed(o).filter(([k])=>choOf(o,k).s==='x');
/* what the order already says; '' while a part of it is missing */
function chAuto(o,k){const S=(o.items||[]).filter(it=>it.type==='salon'),all=a=>a.length&&a.every(x=>String(x||'').trim())?[...new Set(a.map(x=>String(x).trim()))].join('، '):'';try{
 if(k==='wood')return all(S.filter(it=>!sF(it)).map(it=>wfN(it)?(((it.s3f||{}).W?'':'نقش ')+wfN(it)+(String(it.color||'').trim()?'، لون '+String(it.color).trim():'')):''));
 if(k==='fab')return all(S.filter(it=>!sW(it)).map(fbAllTxt));
 if(k==='corn')return all(S.flatMap(it=>(cornersOf(it)||[]).map((_,i)=>((CTYPE[((it.corners||[])[i]||{}).type])||{}).n)));
 if(k==='arm'){const W=S.filter(it=>!sF(it));return W.some(it=>armMissing(it).length)?'':all(W.flatMap(it=>(endsOf(it)||[]).map(([a,p])=>{const t=eKind(it,a+p);return a+': '+(t==='none'?'بدون':t==='box'?'بوكس':'مسند')})))}
 if(k==='cur')return all((o.items||[]).filter(it=>it.type==='curtain').flatMap(it=>Array.from({length:Math.min(3,+it.layers||1)},(_,j)=>(it.fabrics||[])[j])))}catch(e){}return''}
function chForm(o,lk){const N=chNeed(o);if(!N.length)return'<p class="note">لا توجد اختيارات مطلوبة لهذه المنتجات.</p>';
 return `${N.map(([k,t,ex])=>{const c=choOf(o,k);return `<div class="chi"><div class="chh"><b>${t}</b>${c.s?`<span class="stc ${CHS[c.s][1]}">${CHS[c.s][0]}</span>`:'<span class="stc late">لم يُسأل عنه</span>'}</div>
 ${lk?`<p translate="no">${esc(c.v||'')}</p>`:`<div class="segc" role="group" aria-label="${t}">${Object.entries(CHS).map(([s,[n]])=>`<button data-chs="${k}:${s}" aria-pressed="${c.s===s}">${n}</button>`).join('')}</div>${c.s==='e'||c.s==='x'?`<input data-ffree data-chv="${k}" aria-label="${t}" maxlength="200" value="${esc(c.v||'')}" placeholder="${esc(chAuto(o,k)||'مثلاً: '+ex)}">`:''}`}</div>`}).join('')}`}
const chRows=o=>chNeed(o).map(([k,t])=>{const c=choOf(o,k);return{t,v:c.s==='n'?'بدون':String(c.v||'').trim(),s:c.s||''}});
/* the order whose choices are on the screen: the worker's copy in his visit, the order itself for the manager */
function chHost(){if(view==='visit'&&!CANW())return VSL[VSV.id]||null;if(view==='deal')return orders.find(x=>x.id===DLV.oid)||null;return null}
function chSet(k,p){const o=chHost();if(!o)return;const ch={...(o.ch||{}),[k]:(({a,...c})=>c)({...choOf(o,k),...p})};if(o.visit_){o.ch=ch;o.chg=1;store('asalat-vsl',VSL);return}
 const c=JSON.parse(JSON.stringify(o));c.ch=ch;saveOrderObj(c)}
/* the card in the page of the offer */
/* 26/12: one line, opened when needed; before the contract it opens by itself if something is still missing or approximate */
let CHO={};
document.addEventListener('toggle',e=>{const k=e.target.dataset&&e.target.dataset.cho;if(k&&view==='deal')CHO[k]=e.target.open},true);
function chCard(o){const N=chNeed(o);if(!N.length)return'';if(CHO.id!==o.id)CHO={id:o.id};const op=choMiss(o),ax=chApx(o),L=[...op,...ax],c=dtClient(o),ph=waNum((c&&c.phone)||o.client.phone||''),ct=((dealOf(o.id)||{}).q||{}).st==='ok',opn=k=>CHO[k]==null?k==='a'&&ct&&L.length>0:CHO[k];
 const S=(o.items||[]).map((it,i)=>[it,i]).filter(([it])=>it.type==='salon'),cl=[...new Set(S.filter(([it])=>!sF(it)&&String(it.color||'').trim()).map(([it])=>String(it.color).trim()))].join('، ');
 return `<details class="card dlc chc" data-cho="a"${opn('a')?' open':''}><summary><b>اختيارات الزبون</b>${op.length?`<span class="stc hot">يُحدد لاحقاً: ${op.length}</span>`:ax.length?`<span class="stc hot">${ax.length} تقريبي</span>`:'<span class="stc ok">كاملة ✓</span>'}</summary>
 ${N.map(([k,t])=>{const x=choOf(o,k),m=op.some(y=>y[0]===k);return `<div class="chl"><span>${t}</span><b translate="no"${m?' class="m"':''}>${m?(k==='wood'&&cl?'اللون '+esc(cl)+'، النقش ':'')+'يُحدد لاحقاً':x.s==='n'?'بدون':esc(x.v)+(x.s==='x'?' (تقريبي)':'')}</b></div>`}).join('')}
 ${oLocked(o)?'':S.map(([it,i])=>{const n=S.length>1?' · '+esc(itemName(it,i)):'';return (sskip(it).includes(10)?'':`<button class="btn dlwide" data-chst="${i}">فتح مرحلة «${sstN(it,10)}»${n}</button>`)+(s3dOk(it)?`<button class="btn dlwide" data-s3d="${esc(o.id)}:${i}"><i data-lucide="box"></i>${sF(it)?'اختيار القماش من 3D':sW(it)?'اختيار الخشب من 3D':'اختيار الخشب والقماش من 3D'}${n}</button>`:'')}).join('')}
 ${L.length&&ph.length>7?`<a class="btn wa dlwide" target="_blank" rel="noopener" href="https://wa.me/${ph}?text=${encodeURIComponent(`السلام عليكم ${clName(o)}، نحتاج اختيارك النهائي في:\n${L.map(x=>'- '+x[1]).join('\n')}`)}"><i data-lucide="send"></i>اسأله عبر واتساب عن الناقص</a>`:''}
 <details class="chh2" data-cho="b"${opn('b')?' open':''}><summary>تعديل باليد: محدد، تقريبي، بدون</summary>${chForm(o)}</details></details>`}

/* ---------- pages ---------- */
function vsHome(){const L=vsMine();if(!L.length)return'';const w=CANW()?L.filter(vsWait).length:0,v=L[0];
 return `<button class="dcard atthome${w?' on':''}" data-view="visits"><span class="ic"><i data-lucide="ruler"></i></span><span class="grow"><b>مواعيد القياس</b><small>${w?`<span class="cnt">${w}</span> بانتظارك`:`${vsDay(v.d)} <bdi>${v.t}</bdi> · <span translate="no">${esc(vsName(v))}</span>`}</small></span><i data-lucide="chevron-left"></i></button>`}
/* the client's answer on his link (23/12, client_visit.sql) */
const vsCf=v=>v.cf==='ok'?['ok',CANW()?(v.here?'موجود اليوم':'مؤكّد'):'أكّد الزبون']:CANW()&&!v.cf&&v.wa&&v.wa.s==='failed'?['late','لم تصل البطاقة']:CANW()&&!v.cf&&v.op&&v.wa?['hot','فتح ولم يؤكد']:!CANW()?['hot','لم يؤكد بعد']:v.cf==='ask'?['hot','يريد وقتاً آخر']:v.cf==='xr'?['late','يطلب الإلغاء']:v.lk===v.d+' '+v.t?['','بانتظار تأكيده']:null;
const vsWait=v=>v.st==='sent'||(v.st==='new'&&(v.cf==='ask'||v.cf==='xr'));
const vsChip=v=>v.st==='new'&&v.d>=atToday()&&vsCf(v)?`<span class="stc ${vsCf(v)[0]}">${vsCf(v)[1]}</span>`:v.st==='sent'?`<span class="stc hot">${CANW()?'راجعها':'أُرسلت'}</span>`:v.st==='ok'?'<span class="stc ok">تمت</span>':v.st==='x'?'<span class="stc cx">ملغاة</span>':v.d<atToday()?'<span class="stc late">فات موعدها</span>':'';
const vsFeeT=v=>+v.fee?`${dlDh(v.fee)} · ${!CANW()&&v.feeAt==='agent'?'استلمتها نقداً':v.feeAt==='agent'&&v.who==='mgr'?VS_FEE.mgr:VS_FEE[v.feeAt||'no']}`:'';
function vsRow(v){return `<button class="item vsr" data-vsopen="${esc(v.id)}"><span class="ic"><i data-lucide="ruler"></i></span><span class="grow"><b translate="no">${esc(vsName(v))}</b><small>${vsDay(v.d)} · <bdi>${v.t}</bdi>${CANW()?` · ${vsWho(v)}`:''}${v.ad?`<br><span translate="no">${esc(v.ad)}</span>`:v.st==='new'&&v.cf==='ok'&&v.wa&&v.wa.pg?'<br><span class="vsna">ينقص العنوان</span>':''}</small>${+v.fee?`<small class="vsfe${vsPaid(v)?'':' no'}">${vsFeeT(v)}</small>`:''}</span>${vsChip(v)}</button>`}
const vsOldRow=v=>VS_PEND.has(v.id)?`<div class="ntghost" role="status"><span>حُذف الموعد</span><button class="btn" data-vsundo="${esc(v.id)}">تراجع</button></div>`
 :`<div class="ntsw vssw" data-vssw="${esc(v.id)}"><div class="ntswbg" aria-hidden="true"><i data-lucide="trash-2"></i>حذف</div>${vsRow(v)}</div>`;
function vVisits(){const M=CANW(),L=vsMine(),T=atToday(),old=M?VISITS.filter(v=>!vsLive(v)&&!v.hid&&!VS_GONE.has(v.id)&&(v.why!=='swap'||vsPaid(v))).sort((a,b)=>(b.okAt||0)-(a.okAt||0)).slice(0,40):[],hold=M?VISITS.filter(v=>v.feeAt==='agent'&&v.who!=='mgr'):[];
 const now=M?L.filter(v=>vsWait(v)||v.d<=T).sort((a,b)=>vsWait(b)-vsWait(a)||(a.d+a.t).localeCompare(b.d+b.t)):[],nx=M?L.filter(v=>!now.includes(v)).sort((a,b)=>(b.at||0)-(a.at||0)):L;
 return `${back('home','الرئيسية')}<h2 style="margin-top:10px">مواعيد القياس</h2>${M?`<button class="btn main dlwide" data-vsnew><i data-lucide="circle-plus"></i>موعد جديد</button>`:''}
 ${hold.length?`<div class="warn" style="margin-top:12px">رسوم عند المندوب: ${dlDh(hold.reduce((t,v)=>t+(+v.fee||0),0))}</div>`:''}
 ${now.length?`<h3 class="ath">اليوم</h3>${now.map(vsRow).join('')}`:''}${M&&nx.length?`<h3 class="ath">القادمة</h3>`:''}<div${M&&nx.length?'':' style="margin-top:12px"'}>${nx.map(vsRow).join('')||(now.length?'':'<div class="empty">لا توجد مواعيد قادمة.</div>')}</div>
 ${old.length?`<h3 class="ath">السابقة</h3><p class="note vshelp">اسحب الموعد لليسار لحذفه. الموعد الملغى يُحذف وحده بعد 30 يوماً، إلا إذا دُفعت رسومه.</p>${old.map(vsOldRow).join('')}`:''}`}
function vsGo(id){if(VSV.id!==id)VSV.map={};VSV.id=id;VSV.f=null;VSV.err='';view='visit';render();window.scrollTo(0,0)}
function vsFormNew(){const s=load('asalat-vsf',null);return s&&!s.name?s:{id:'v'+Date.now().toString(36)+rid(8),cid:'',ph:'',oc:'',ad:'',one:'',nm:'',em:'',hs:'',map:'',wk:[],d:atAdd(atToday(),1),t:'17:00',paid:false,fee:'',who:'mgr',lv:'m'}}
/* the client: the same way as in a new order (search, last clients, «زبون جديد») */
const VSQ={q:'',n:null};
const vsFound=q=>{q=q.trim();if(!q)return'';const qd=digits(q);return clients.filter(c=>!c.mergedInto&&(cMatch(c,q)||(qd&&c.cno&&String(c.cno)===String(+qd)))).slice(0,8).map(c=>cliRow(c,`data-vspk="${esc(c.id)}"`)).join('')||'<p class="note">لا يوجد زبون بهذا البحث.</p>'};
const vsIn=(k,l,v,a='')=>`<label class="lbl" for="vsn_${k}">${l}</label><input id="vsn_${k}" data-vsn="${k}" value="${esc(v||'')}" autocomplete="off" ${a}>`,VS_TEL='inputmode="tel" lang="en" dir="ltr"';
/* 30/12 (his words): no map link, no kind of work; the address only when he knows it, and in its parts: the client completes what is missing on his page */
const vsAdL=x=>[x.em&&!String(x.area||'').includes(x.em)?x.em:'',x.area,x.house].filter(Boolean).join('، ');
function vsAdF(f,c,ad){const x=c.adx&&vsAdL(c.adx)===ad?c.adx:null;f.nm=c.name||'';f.em=(x&&x.em)||c.emirate||'';f.ad=x?x.area:ad||'';f.hs=x?x.house||'':'';f.one=x&&!x.one?'':f.ad}
const vsAdx=f=>({name:String(f.nm||'').trim(),em:f.em||'',area:f.ad.trim(),house:String(f.hs||'').trim(),...(f.one&&f.ad.trim()===f.one&&!String(f.hs||'').trim()?{one:true}:{})});
function vsAdH(f,inp,pg){const h=`${inp('nm','الاسم الكامل (اختياري)')}<label class="lbl" for="vs_em">الإمارة</label>${emSelect('data-vsf="em" id="vs_em"',f.em)}${pg&&!f.ad?'':inp('ad',pg?'العنوان المسجّل':'المنطقة والشارع')}${inp('hs','رقم البيت أو الشقة')}`;
 if(!pg)return h+inp('map','رابط الموقع من واتساب أو Google Maps (اختياري)','dir="ltr" inputmode="url" autocomplete="off" placeholder="https://"');
 const k=[(f.ad||f.hs)&&'العنوان',f.map&&'الموقع'].filter(Boolean).join(' و');return `<details class="vsad" data-vsad${f.op?' open':''}><summary>${k?'تعديل العنوان':'إضافة العنوان بنفسي (اختياري)'}</summary><p class="note">اكتب ما تعرفه فقط. يجده الزبون مكتوباً في صفحته، ويكمل الناقص.</p>${h}</details>${k?`<p class="note">${k} عندنا: <span translate="no">${esc(f.ad||f.hs?vsAdL({em:f.em,area:f.ad,house:f.hs}):'على الخريطة')}</span></p>`:''}`}
document.addEventListener('toggle',e=>{if(e.target.dataset&&e.target.dataset.vsad!=null&&VSV.f)VSV.f.op=e.target.open?1:0},true);
function vsCliPick(){const n=VSQ.n;return `<h3>الزبون</h3><label class="lbl" for="vscs">ابحث عن زبون (الاسم، الهاتف، رقم الزبون)</label><input id="vscs" data-vscs placeholder="ابحث…" autocomplete="off" value="${esc(VSQ.q)}"><div id="vscp">${vsFound(VSQ.q)}</div>
 ${n?`<div class="side" style="margin-top:12px"><h3>زبون جديد</h3>${vsIn('nick','اللقب',n.nick)}${vsIn('phone','الهاتف (واتساب)',n.phone,VS_TEL)}<p class="crerr" aria-live="polite">${esc(VSV.err)}</p><div class="row"><button class="btn main" data-vsnsave>إضافة واختيار</button><button class="btn" data-vsnx>إلغاء</button></div></div>`
 :`<div class="row"><button class="btn" data-vsnnew><i data-lucide="user-plus"></i>زبون جديد</button></div>`}
 ${recentClients().length?`<span class="lbl">آخر الزبائن</span>${recentClients().map(x=>cliRow(x,`data-vspk="${esc(x.id)}"`)).join('')}`:''}`}
/* before any measurement the appointment may go to another client */
const vsFree=v=>!!v&&v.st==='new'&&!((orders.find(o=>o.id===v.oid)||{items:[]}).items||[]).length&&!DEALS[v.oid];
function vsCliCard(){const f=VSV.f,c=clients.find(x=>x.id===f.cid),v=f.edit&&VISITS.find(x=>x.id===f.id),x=f.fix;
 return `<div class="item vscl"><span class="ic"><i data-lucide="user-check"></i></span><div class="grow"><b>${c&&c.cno?`<span class="cno">${esc(cnoTxt(c))}</span> `:''}<span translate="no">${esc(c?dn(c):f.name)}</span></b><small>${(c?c.phone:f.ph)?`<span dir="ltr">${esc(c?c.phone:f.ph)}</span>`:'بدون هاتف'}${c&&c.emirate?' · '+esc(c.emirate):''}</small></div>${f.edit?'':'<button class="btn" data-vsunc>تغيير</button>'}</div>
 ${f.edit&&!x?`<div class="vsb vsol"><button class="btn" data-vsfix><i data-lucide="pencil"></i>تصحيح البيانات</button>${vsFree(v)?'<button class="btn" data-vsunc><i data-lucide="users"></i>تغيير الزبون</button>':''}</div>`:''}
 ${x?`<div class="side" style="margin-top:12px"><h3>تصحيح بيانات الزبون</h3>${c?vsIn('nick','اللقب',x.nick):''}${vsIn('name','الاسم الكامل',x.name)}${vsIn('phone','الهاتف (واتساب)',x.phone,VS_TEL)}<p class="note">يُحفظ التصحيح مع الموعد في ملف الزبون وطلبياته، ويظهر للمندوب.</p><button class="btn" data-vsfixx>إلغاء التصحيح</button></div>`:c&&!digits(c.phone)?`<label class="lbl" for="vs_ph">الهاتف (واتساب)</label><input id="vs_ph" data-vsf="ph" value="${esc(f.ph)}" ${VS_TEL} autocomplete="off">`:''}`}
/* the order it joins: his open one; the choice only when he has several */
function vsOrdPick(){const f=VSV.f;if(f.edit&&!f.moved)return'';const L=vsOrds(f.cid);if(!L.length)return'';const o=f.oc==='new'?null:L.find(x=>x.id===f.oc)||(!f.oc&&L.length===1?L[0]:null),nm=x=>`${oNo(x)||'مسودة'} · ${esc(prodKinds(x)||'بدون منتجات')}`,busy=o&&VISITS.some(v=>vsLive(v)&&v.oid===o.id&&v.id!==f.id);
 return (`<span class="lbl">الموعد لأي طلبية؟</span><div class="vsol" role="group">${L.map(x=>`<button class="btn" data-vsoc="${esc(x.id)}" aria-pressed="${!!o&&o.id===x.id}">${nm(x)}</button>`).join('')}<button class="btn" data-vsoc="new" aria-pressed="${f.oc==='new'}">طلب جديد</button></div>`)
 +(busy?'<p class="note">لهذه الطلبية موعد آخر لم ينتهِ.</p>':'')+(o&&o.status==='saved'?'<p class="note">هذه الطلبية معتمدة. المقاسات الجديدة لا تستبدل القديمة إلا بقرارك.</p>':'')}
/* 30/12: for a phone that gets the page card the address may stay empty: the client writes it himself (client_addr) */
const VSPG={},vsPgPh=f=>{const c=clients.find(x=>x.id===f.cid);return String(f.fix?f.fix.phone:(c&&c.phone)||f.ph||'')};
function vsPg(f){const p=vsPgPh(f),k=digits(p);if(k.length<8)return false;if(VSPG[k]===undefined||(VSPG[k]===false&&Date.now()-(VSPG['t'+k]||0)>60000)){VSPG[k]=false;VSPG['t'+k]=Date.now();crRpc('wa_page',{p_ph:p}).then(r=>{if(r===true){VSPG[k]=true;if(view==='visit'&&VSV.f){const el=document.activeElement;if(!el||!el.matches('input,textarea,select'))render(true)}}}).catch(()=>{delete VSPG[k]})}return VSPG[k]}
/* what the client wrote goes into his file and his orders, once */
function vsAdr(){if(!CANW()||!cliReady||!dbReady)return;for(const v of VISITS){if(!v.adx||v.adBy!=='client'||!v.adAt)continue;const id=vsCid(v),c=clients.find(x=>x.id===id);if(!c||(+c.adAt||0)>=+v.adAt||conflicts['clients/'+c.id])continue;const n=JSON.parse(JSON.stringify(c));n.name=v.adx.name||n.name;n.emirate=v.adx.em||n.emirate;n.address=v.ad||n.address;if(v.ad)n.adx={name:v.adx.name,em:v.adx.em,area:v.adx.area,house:v.adx.house,...(v.adx.one?{one:true}:{})};if(v.map)n.map=v.map;n.adAt=v.adAt;persistClient(n,true);syncOrdersFromClient(n)}}
function vsForm(){const f=VSV.f,M=vsMeas(),ed=!!f.edit,pd=ed&&vsPaid(VISITS.find(x=>x.id===f.id)||{});const inp=(k,l,a='')=>`<label class="lbl" for="vs_${k}">${l}</label><input id="vs_${k}" data-vsf="${k}" value="${esc(f[k])}" ${a||'autocomplete="off"'}>`;
 const head=`<div class="srow"><button class="nav prev" data-vsback><i data-lucide="chevron-right"></i>${ed?'الموعد':'المواعيد'}</button></div><h2 class="dlh">${f.later?'تأجيل الموعد':ed?'تعديل الموعد':'موعد جديد'}</h2><section class="card dlc">`;
 if(f.pick||(!ed&&!f.cid))return head+vsCliPick()+`<button class="btn dlwide" data-vscx>إلغاء</button></section>`;
 return head+`${vsCliCard()}${vsOrdPick()}
 ${vsPg(f)?'':vsAdH(f,inp,false)}
 <div class="grid2"><div>${inp('d','اليوم',`type="date" min="${atToday()}"`)}</div><div>${inp('t','الساعة','type="time"')}</div></div>
 <span class="lbl">رسوم الزيارة</span>${pd?`<p class="note">${dlDh(f.fee)} مدفوعة. لا يتغير مبلغها.</p>`:`<div class="segc" role="group"><button data-vspd="0" aria-pressed="${!f.paid}">مجانية</button><button data-vspd="1" aria-pressed="${!!f.paid}">برسوم</button></div>${f.paid?inp('fee','المبلغ (درهم)',DL_NUM)+'<p class="note">لا تُرد إذا لم يتم الاتفاق، وتُخصم من ثمن الطلبية.</p>':''}`}
 <span class="lbl">من يذهب؟</span><div class="segc vsw" role="group"><button data-vswho="mgr" aria-pressed="${f.who==='mgr'}">أنا</button>${M.map(w=>`<button data-vswho="${esc(w.id)}" aria-pressed="${f.who===w.id}" translate="no">${esc(w.name)}</button>`).join('')}</div>${M.length?'':'<p class="note">لتفويض عامل: المزيد ← العمال والصلاحيات ← العامل ← «يأخذ المقاسات».</p>'}
 ${f.who!=='mgr'?`<span class="lbl">التفويض لهذه الزيارة</span><div class="segc" role="group"><button data-vslv="m" aria-pressed="${f.lv==='m'}">المقاسات فقط</button><button data-vslv="f" aria-pressed="${f.lv==='f'}">المقاسات والاختيارات</button></div>`:''}
 ${vsPg(f)?vsAdH(f,inp,true):''}<p class="crerr" aria-live="polite">${esc(VSV.err)}</p><button class="btn main dlwide" data-vssave ${VSV.busy?'disabled':''}><i data-lucide="check"></i>حفظ الموعد</button><button class="btn dlwide" data-vscx>إلغاء</button></section>`}
/* what the worker measured, next to what the order already has: the manager says, product by product, what becomes of it */
const vsOldOf=(o,it)=>(o.items||[]).map((x,i)=>[x,i]).filter(([x])=>x.type===it.type&&itStage(o,x)!=='canceled');
const vsTo=(o,it)=>VSV.map[it.uid]||(o.status!=='saved'&&!vsOldOf(o,it).length?'add':'');
function vsMapHtml(v,o){if(!o||!(o.items||[]).length)return'';return `<div class="side" style="margin-top:12px"><h3>في الطلبية الآن</h3>${vsItems(o)}<h4>ماذا تفعل بالمقاسات الجديدة؟</h4>${v.items.map((it,i)=>`<label class="lbl" for="vsm${i}">${i+1}. ${esc(itemTitle(it))}</label><select id="vsm${i}" data-vsmap="${esc(it.uid)}"><option value="">اختر</option>${vsOldOf(o,it).map(([x,n])=>`<option value="${esc(x.uid||'#'+n)}"${vsTo(o,it)===(x.uid||'#'+n)?' selected':''}>تعديل مقاسات: ${n+1}. ${esc(itemTitle(x))}</option>`).join('')}<option value="add"${vsTo(o,it)==='add'?' selected':''}>إضافته منتجاً جديداً</option><option value="skip"${vsTo(o,it)==='skip'?' selected':''}>إبقاء القديمة وتجاهل الجديدة</option></select>`).join('')}</div>`}
/* the fields he really wrote: different from an empty product of the same shape */
function vsKeys(v,it,old){let b={};try{if(it.type==='salon'){b=newSalon();b.shape=it.shape;ensure(b)}else if(it.type==='curtain')b=newCurtain()}catch(e){}
 const S=['corners','ends','etype','mids'],no=v.lv==='m'?[...S,'cush','back','color','fabrics','sew','cdreq','hw','hwOther','splits','layers']:[];
 return Object.keys(it).filter(k=>!no.includes(k)&&JSON.stringify(it[k])!==JSON.stringify(b[k])).concat(it.type==='salon'&&old.shape!==it.shape?['shape',...S.filter(k=>k in it)]:[])}
function vsMap(v,o){const m={};for(const it of v.items){const t=vsTo(o,it);if(!t)return null;if(t==='add')continue;const old=(o.items||[]).find((x,n)=>(x.uid||'#'+n)===t);m[it.uid]=t==='skip'?{to:t}:{to:t,k:vsKeys(v,it,old||{})}}return m}
const vsWaMsg=(v,u)=>`السلام عليكم ${v.name}، ${v.cf==='ok'?'تأكّد موعد أخذ المقاسات':v.no?'نعتذر، الوقت الآخر غير متاح لنا. موعد أخذ المقاسات':'حُدّد موعد أخذ المقاسات'} يوم ${AT_WD[atDow(v.d)]} ${atDM(v.d)} الساعة ${v.t}.`+(+v.fee?`\nرسوم الزيارة ${dlF(v.fee)} درهم، تُخصم من ثمن الطلبية، ولا تُرد إذا لم يتم الاتفاق.`:'')+(u?`\n${v.cf==='ok'?'تابع كل مراحل طلبك من هذا الرابط:':'أكّد الموعد، وتابع كل مراحل طلبك من هذا الرابط:'}\n${u}`:'');
/* his link is ready when the appointment is opened: the same one until the delivery */
async function vsLink(oid){if(CL[oid]===undefined){clLoad(oid);if(!vsLink.t)vsLink.t=setTimeout(()=>{vsLink.t=0;if(view==='visit')render(true)},900);return}if(CL[oid]||vsLink.b||!navigator.onLine||!window.AUTH||!AUTH.sb)return;vsLink.b=1;
 try{for(let i=0;i<5;i++){const r=await AUTH.sb.rpc('admin_client_link',{p_order:oid});if(!r.error&&r.data&&r.data.token){CL[oid]={token:r.data.token,opens:r.data.opens||0,last_open:r.data.last_open||null};break}if(!/not_found|not_approved/.test(String((r.error||{}).message||'')))break;await new Promise(z=>setTimeout(z,1500))}}catch(e){}finally{vsLink.b=0}if(view==='visit')render(true)}
const vsAuto=v=>{const r=ctSub(v.oid)&&(v.no?CT.filter(x=>x.oid===v.oid&&x.k==='vno').sort((a,b)=>b.at-a.at)[0]:ctRow(v.oid,'v|'+v.d+' '+v.t));return r?`<p class="note ctl">${ctLine(r)}</p>`:''};
/* 30/12: the card leaves by itself when the appointment is saved (wa_visit.sql); here only what became of it. Without v.wa everything is as before. */
const vsWa=v=>v.wa&&v.wa.k&&v.wa.k.startsWith(v.d+' '+v.t+' ')?v.wa:null,VSWA={go:'تُرسل البطاقة الآن…',sent:'أُرسلت البطاقة.',delivered:'وصلت البطاقة إلى هاتفه.',read:'قرأ البطاقة ولم يؤكد بعد.',failed:'لم تصل البطاقة. قد لا يكون في هذا الرقم واتساب: اتصل به، أو صحّح الرقم من «تعديل الموعد».'};
function vsWaBox(v,man){const w=vsWa(v),bad=w.s==='failed',day=w.day===atToday();return `<p class="note vswa${bad?' bad':''}" role="status" style="margin-top:0">${!bad&&v.op?'فتح صفحته ولم يؤكد بعد.':VSWA[w.s]||VSWA.sent}</p>${bad?'<button class="btn dlwide" data-vswa><i data-lucide="refresh-cw"></i>إرسال البطاقة مرة أخرى</button>'+man:`<button class="btn dlwide" data-vswa ${day||w.s==='go'?'disabled':''}><i data-lucide="bell"></i>تذكير</button>${day?'<p class="note">يمكنك إرسال تذكير واحد في اليوم.</p>':''}`}`}
async function vsWaAgain(v){const bad=vsWa(v)&&vsWa(v).s==='failed';if(!bad&&!(await askDlg({title:'إرسال تذكير؟',msg:'تصله بطاقة الموعد مرة أخرى. كل بطاقة لها ثمن.',ok:'إرسال'})))return;
 try{const r=await crRpc('wa_again',{p_id:v.id});if(r&&r.visit)vsPut(r.visit);toast('تُرسل البطاقة إلى الزبون')}catch(e){const m=(e&&e.message)||'';toast(/today/.test(m)?'أُرسلت بطاقة اليوم. حاول غداً':/step/.test(m)?'تغيّر الموعد. افتحه من جديد':/off/.test(m)?'الإرسال التلقائي متوقف لهذا الرقم':'تعذّر الإرسال. تحقق من الإنترنت')}render(true)}
function vsClient(v){const ph=waNum(v.ph||'');if(v.st!=='new'||v.d<atToday())return'';if(!CL[v.oid])setTimeout(()=>vsLink(v.oid),0);const L=CL[v.oid],a=t=>ph.length>7?`<a class="btn wa dlwide" data-vslk target="_blank" rel="noopener" href="https://wa.me/${ph}?text=${encodeURIComponent(vsWaMsg(v,L&&clUrl(L.token)))}"><i data-lucide="send"></i>${t}</a>`:'',sent=v.lk===v.d+' '+v.t,pv=L?`<a class="btn dlwide" target="_blank" rel="noopener" href="${esc(clUrl(L.token))}&pv"><i data-lucide="eye"></i>معاينة صفحته</a>`:'';
 return `<section class="card dlc"><h3>تأكيد الزبون</h3>${v.cf==='ask'?`<div class="warn">يقترح: <b>${vsDay(v.ask.d)} · <bdi>${esc(v.ask.t)}</bdi></b></div>${v.ask.d>=atToday()?'<button class="btn main dlwide" data-vscf="cfyes"><i data-lucide="check"></i>موافق على الوقت الجديد</button>':''}<button class="btn dlwide" data-vscf="cfno">إبقاء الموعد الأول</button>`
  :v.cf==='xr'?`<div class="warn">الزبون يطلب إلغاء الموعد.</div><button class="btn dlwide vsx" data-vscancel><i data-lucide="ban"></i>إلغاء الموعد</button><button class="btn dlwide" data-vscf="cfno">إبقاء الموعد</button>`
  :v.cf==='ok'?`<p style="margin:0">${v.cfBy==='mgr'?'سجّلت أنت تأكيده.':vsWa(v)?'أكّد الزبون الموعد.':'أكّد الموعد من صفحته.'} ${v.cfAt?`<bdi>${dlAt(v.cfAt)}</bdi>`:''}</p>${v.here?'<b>أكّد اليوم أنه موجود.</b>':''}${vsWa(v)?(vsWa(v).s==='failed'?vsWaBox(v,a('إخباره بالموعد')):''):sent?'':vsAuto(v)||a('إخباره بالموعد الجديد')}${pv}`
  :vsWa(v)?`${vsWaBox(v,a('إرسال الرابط بنفسك'))}<button class="btn dlwide" data-vscf="cfok"><i data-lucide="phone"></i>أكّد لي بالهاتف</button>${pv}`
  :`<p class="note" style="margin-top:0">${sent?'أُرسل له الرابط، ولم يؤكد بعد.':v.no?'أخبره أن الوقت الآخر غير متاح.':'يؤكد الموعد من صفحته، ويتابع عليها كل المراحل.'}</p>${vsAuto(v)||a(sent?'إرسال الرابط مرة أخرى':'إرسال رابط التأكيد')}<button class="btn dlwide" data-vscf="cfok"><i data-lucide="phone"></i>أكّد لي بالهاتف</button>${pv}`}</section>`}
const VS_WHY={client:'الزبون ألغى',noans:'الزبون لا يرد',other:'سبب آخر',swap:'تغيّر من يذهب'};
const vsInfo=(v,o)=>`<section class="card dlc"><div class="dlhd"><h3 translate="no">${esc(vsName(v))}</h3>${vsChip(v)}</div><div class="frow"><span>الموعد</span><b>${vsDay(v.d)} · <bdi>${v.t}</bdi></b></div>${v.ad?`<div class="frow"><span>العنوان</span><b translate="no">${esc(v.ad)}</b></div>`:v.st==='new'&&v.wa&&v.wa.pg?`<div class="frow"><span>العنوان</span><b class="vsna">${v.cf==='ok'?'ينقص العنوان':'يكتبه الزبون من صفحته'}</b></div>`:''}${v.adx&&v.adx.note?`<div class="frow"><span>ملاحظة الزبون</span><b translate="no">${esc(v.adx.note)}</b></div>`:''}${v.adOld&&CANW()?`<p class="note">غيّر الزبون عنوانه. كان: <bdi translate="no">${esc(v.adOld)}</bdi></p>`:''}${v.map&&CANW()&&v.st==='new'?`<a class="btn dlwide" target="_blank" rel="noopener" href="${esc(v.map)}"><i data-lucide="map-pin"></i>فتح الموقع في الخريطة</a>`:''}${(v.wk||[]).length?`<div class="frow"><span>العمل</span><b>${v.wk.map(esc).join('، ')}</b></div>`:''}<div class="frow"><span>الرسوم</span><b>${!+v.fee?'مجانية':v.st==='x'?vsFeeT(v):dlDh(v.fee)}</b></div>${v.st==='x'&&vsPaid(v)?'<p class="note">تُخصم الرسوم إذا رجع الزبون واتفقتم.</p>':''}${v.st==='x'&&CANW()?`<div class="frow"><span>سبب الإلغاء</span><b>${VS_WHY[v.why]||'سبب آخر'}${(VSN[v.id]||{}).why?`: <span translate="no">${esc(VSN[v.id].why)}</span>`:''}</b></div>`:''}${o||''}</section>`;
function vsFee(v){if(!+v.fee)return'';const M=CANW(),cur=!M&&VSL[v.id]?VSL[v.id].feeAt:v.feeAt,opt=M?(v.who==='mgr'?['mgr','bank','no']:['agent','mgr','bank','no']):['agent','bank','no'];
 if(!M&&v.feeAt==='mgr')return'';
 return `<section class="card dlc"><h3>رسوم الزيارة: ${dlDh(v.fee)}</h3>${M&&v.feeAt==='agent'&&v.who!=='mgr'?`<p class="note">المبلغ نقداً عند <b translate="no">${vsWho(v)}</b>.</p><button class="btn main dlwide" data-vsfee="mgr"><i data-lucide="hand-coins"></i>سلّمها لي</button>`:`<div class="segc vsw" role="group">${opt.map(k=>`<button data-vsfee="${k}" aria-pressed="${cur===k}">${!M&&k==='agent'?'استلمتها نقداً':VS_FEE[k]}</button>`).join('')}</div>`}</section>`}
function vsItems(o,open){return (o.items||[]).map((it,i)=>`<div class="item icard"><span class="ic${PIMG[it.type]?' pic':''}">${pPic(it.type)||'<i data-lucide="package"></i>'}</span><div class="grow"><b>${i+1}. ${esc(itemTitle(it))}</b><small>${line(it)}</small>${(it.media||[]).length?`<small>${it.media.length} صور وتسجيلات${it.media.some(m=>!mDone(m))?' · جارٍ الرفع':''}</small>`:''}</div>${open?`<button class="btn" data-vsit="${i}"><i data-lucide="pencil"></i>فتح</button>`:''}</div>`).join('')}
/* a cancelled appointment (23/12, point 10): only what is still useful */
const vsBtns=v=>`${clients.some(c=>c.id===vsCid(v))?'<button class="btn dlwide" data-vsagain><i data-lucide="calendar-plus"></i>موعد جديد لنفس الزبون</button>':''}<button class="btn dlwide vsx" data-vsdel><i data-lucide="trash-2"></i>حذف من القائمة</button>`;
function vsClosed(v,o){const x=v.who!=='mgr'&&v.d>=atToday()?REACH.filter(r=>!r.u&&r.vid===v.id&&r.k==='vsx').sort((a,b)=>b.at-a.at)[0]:null;
 return vsInfo(v,`${v.who!=='mgr'?`<div class="frow"><span>كان مع</span><b translate="no">${vsWho(v)}</b></div>`:''}${x?`<div class="frow"><span>إشعار الإلغاء</span>${rcChip(x)}</div>`:''}`)
  +(v.feeAt==='agent'&&v.who!=='mgr'?vsFee(v):'')+(o&&!oWait(o)&&!(vsEmpty(o)&&oArc(o))?`<button class="btn dlwide" data-vsord="${esc(o.id)}"><i data-lucide="clipboard-list"></i>فتح الطلبية</button>`:'')+vsBtns(v)}
function vVisit(){if(VSV.f)return vsForm();const v=VISITS.find(x=>x.id===VSV.id),M=CANW(),head=`<div class="srow"><button class="nav prev" data-vsback><i data-lucide="chevron-right"></i>المواعيد</button></div>`;
 if(!v||(!M&&!vsLive(v)))return head+'<div class="empty">أُغلقت هذه الزيارة.</div>';const o=orders.find(x=>x.id===v.oid),live=vsLive(v);
 if(M){if(v.st==='x')return head+vsClosed(v,o);return head+vsInfo(v,`<div class="frow"><span>من يذهب</span><b><span translate="no">${vsWho(v)}</span>${v.who!=='mgr'?` · ${v.lv==='m'?'المقاسات فقط':'المقاسات والاختيارات'}`:''}</b></div>`)
  +(v.who!=='mgr'?rcHtml('vid',v.id):'')+(VSV.re===v.id&&live&&!vsWa(v)?'<div class="warn" style="margin-top:12px">تغيّر رقم الزبون. أرسل له الرابط من جديد.</div>':'')
  +(live?vsClient(v)+'<button class="btn dlwide" style="margin-top:12px" data-vsedit><i data-lucide="pencil"></i>تعديل الموعد</button>':'')
  +(live&&v.who==='mgr'?`<section class="card dlc"><h3>المقاسات</h3><button class="btn main dlwide" data-vsmy ${o?'':'disabled'}><i data-lucide="ruler"></i>${o&&o.items.length?'متابعة المقاسات':'بدء المقاسات'}</button>${o&&o.items.length?`<button class="btn dlwide" data-vsok><i data-lucide="check"></i>انتهت الزيارة</button>`:''}</section>`:'')
  +(v.st==='new'&&v.who!=='mgr'?'<p class="note" style="margin-top:12px">يصلك إشعار عندما يرسل المقاسات.</p>':'')
  +(v.st==='sent'?`<section class="card dlc"><h3>ما أرسله <span translate="no">${vsWho(v)}</span></h3><p class="note">${dlAt(v.sentAt)}</p>${vsItems(v)}${v.note?`<p class="atwhy"><span>ملاحظة: </span><b translate="no">${esc(v.note)}</b></p>`:''}${mediaView(v)||''}${v.lv==='f'?`<h4>اختيارات الزبون</h4>${chForm(v,1)}`:''}${vsMapHtml(v,o)}<p class="crerr" aria-live="polite">${esc(VSV.err)}</p><p class="note">بعد الاعتماد تُقفل المقاسات عنده، ويختفي الزبون من حسابه. يمكنك أنت تعديلها في الطلبية.</p><button class="btn main dlwide" data-vsok ${VSV.busy?'disabled':''}><i data-lucide="check"></i>اعتماد المقاسات</button></section>`:'')
  +vsFee(v)+(o&&!oWait(o)?`<button class="btn dlwide" data-vsord="${esc(o.id)}"><i data-lucide="clipboard-list"></i>فتح الطلبية${v.st==='ok'?' وإكمال التفاصيل':''}</button>`:'')+(live?v.cf==='xr'&&v.st==='new'?'':'<button class="btn dlwide vsx" data-vscancel><i data-lucide="ban"></i>إلغاء الموعد</button>':vsBtns(v))}
 const L=vsLocal(v),up=allMedia(L).filter(m=>!mDone(m)).length,ph=String(v.ph||'').replace(/[^\d+]/g,'');
 return head+vsInfo(v)+`<div class="grid2 vsb"><a class="btn" href="tel:${esc(ph)}"><i data-lucide="phone"></i>اتصال</a><a class="btn" target="_blank" rel="noopener" href="${esc(v.map||'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(v.ad||''))}"><i data-lucide="map-pin"></i>الطريق</a></div>
 <div class="atwarn" style="margin-top:12px"><i data-lucide="message-circle"></i><span>إذا سألك الزبون عن السعر: المدير سيتواصل معك.</span></div>
 <section class="card dlc"><h3>المقاسات</h3>${vsItems(L,1)}<button class="btn${L.items.length?'':' main'} dlwide" data-vsadd><i data-lucide="circle-plus"></i>${L.items.length?'إضافة منتج':'بدء المقاسات'}</button></section>
 ${v.lv==='f'?`<section class="card dlc"><h3>اختيارات الزبون</h3>${L.items.length?chForm(L):'<p class="note">سجّل المقاسات أولاً.</p>'}</section>`:''}${vsFee(v)}
 <section class="card dlc"><label class="lbl" for="vsnote" style="margin-top:0">ملاحظة للمدير (اختياري)</label><textarea id="vsnote" data-ffree data-vsnote rows="2" maxlength="2000">${esc(L.note||'')}</textarea>${v.st==='sent'?`<p class="note">أُرسلت ${dlAt(v.sentAt)}. يمكنك التعديل والإرسال مرة أخرى حتى يعتمدها المدير.</p>`:''}
 ${up?`<p class="note">بقي رفع ${up} من الصور والتسجيلات.</p>`:''}<p class="crerr" aria-live="polite">${esc(VSV.err)}</p><button class="btn main dlwide" data-vssend><i data-lucide="send"></i>${v.st==='sent'?'إرسال التعديل':'إرسال إلى المدير'}</button></section>`}

/* ---------- saving ---------- */
const vsErr=e=>{const m=(e&&e.message)||'';return /^offline$|fetch|network/i.test(m)?'يحتاج اتصالاً بالإنترنت':/who/.test(m)?'هذا العامل غير مفوّض بأخذ المقاسات':/dates/.test(m)?'اليوم أو الساعة غير صحيح':/fields/.test(m)?'اكتب الاسم والهاتف والعنوان':/paid/.test(m)?'الرسوم مدفوعة، ولا يتغير مبلغها':/not_found/.test(m)?'لم تصل الطلبية إلى الخادم بعد. حاول بعد لحظات':/held/.test(m)?'سجّل أولاً أن المندوب سلّمك الرسوم':/closed|step/.test(m)?'أُغلقت هذه الزيارة':/chars|items/.test(m)?'المقاسات غير مكتملة أو فيها رمز غير مقبول':'تعذّر الحفظ. حاول مرة أخرى'};
async function vsRpc(fn,a){if(VSV.busy)return null;VSV.busy=true;VSV.err='';const k=fn+JSON.stringify(a);if(vsRpc.k!==k){vsRpc.k=k;vsRpc.e='v'+Date.now().toString(36)+rid(10)}
 try{const r=await crRpc(fn,{...a,p_eid:vsRpc.e});vsRpc.k=null;if(r.visit)vsPut(r.visit);if(r.order&&CANW()){const c=r.order;if(!isDirty('orders',c.id))setTimeout(()=>{mergeCol('orders',[c],true);render(true);if(!c.noFinal)setTimeout(assignNos,600)},0)}return r}catch(e){console.warn(e);VSV.err=vsErr(e);toast(VSV.err);return null}finally{VSV.busy=false}}
const vsNew=()=>'v'+Date.now().toString(36)+rid(8);
async function vsSave(){const f=VSV.f,was=f.edit&&VISITS.find(x=>x.id===f.id),pd=was&&vsPaid(was),fee=pd?+was.fee:f.paid?dlN(f.fee):0,x=f.fix;let c=clients.find(y=>y.id===f.cid);const L=!f.edit||f.moved?vsOrds(f.cid):[];
 const nm=x?String(x.name||x.nick||'').trim():c?String(f.nm||c.name||c.nick||'').trim():f.name,ph=x?x.phone:(c&&c.phone)||f.ph;
 const e=!nm?'اكتب لقب الزبون أو اسمه':digits(ph).length<8?'رقم الهاتف غير صحيح':L.length>1&&!f.oc?'اختر الطلبية':!f.ad.trim()&&!vsPg(f)?'اكتب المنطقة والشارع':!f.d||(f.d<atToday()&&!(was&&was.d===f.d&&!f.later))?'اليوم غير صحيح':f.later&&was&&was.d===f.d&&was.t===f.t?'اختر اليوم الجديد':!f.t?'اكتب الساعة':f.paid&&!(fee>0)?'اكتب مبلغ الرسوم':f.map.trim()&&!/^https:\/\//.test(f.map.trim())?'رابط الموقع يبدأ بـ https://':'';
 if(e){VSV.err=e;render(true);toast(e);return}if(!navigator.onLine){VSV.err='يحتاج اتصالاً بالإنترنت';render(true);return}
 if(x){const pd8=digits(x.phone),o2=pd8!==digits(c?c.phone:f.ph)&&clients.find(y=>y.id!==f.cid&&!y.mergedInto&&digits(y.phone)===pd8);
  if(o2){const fr=vsFree(was),a=await vsAsk({title:'الرقم مسجّل لزبون آخر',msg:`${dn(o2)} مسجّل بهذا الرقم. هل تقصده؟`,opts:[...(fr?[['use','نعم، الموعد له','main']]:[]),['keep','لا، الرقم مشترك بينهما']]});if(!a)return;if(a==='use'){f.fix=null;f.cid=o2.id;f.moved=1;f.oc='';VSV.err='';render(true);toast('تغيّر الزبون. راجع الموعد ثم احفظه');return}}}
 if(x)f.nm=String(x.name||'').trim();if(vsSave.on)return;vsSave.on=1;
 try{if(c){const n=JSON.parse(JSON.stringify(c));let ch=0;if(x){n.nick=String(x.nick||'').trim();n.name=String(x.name||'').trim();n.phone=x.phone.trim();ch=1}else if(!digits(n.phone)){n.phone=f.ph.trim();ch=1}
   const ax=vsAdx(f),al=vsAdL(ax);if(!x&&ax.name&&ax.name!==n.name){n.name=ax.name;ch=1}if(ax.em&&ax.em!==n.emirate){n.emirate=ax.em;ch=1}if((ax.area||ax.house)&&al!==n.address){n.address=al;if(ax.house)n.adx=ax;else delete n.adx;ch=1}if(!n.map&&f.map.trim()){n.map=f.map.trim();ch=1}
   if(ch){persistClient(n,true);if(JSON.stringify(snap(n))!==JSON.stringify(snap(c))){syncOrdersFromClient(n);orders.filter(o=>o.clientId===n.id).forEach(o=>writeDoc('orders',o,true))}c=n}}
  /* the order: the one of the appointment, his open one, or a new draft */
  const o0=was&&orders.find(y=>y.id===was.oid);let o=was&&!f.moved?o0:f.oc&&f.oc!=='new'?orders.find(y=>y.id===f.oc):f.oc!=='new'&&L.length===1?L[0]:null,mk=was&&!f.moved?!!(VSN[was.id]||{}).mk:!!f.mk;
  if(!o&&was&&!f.moved)o={id:was.oid,no:was.ono};
  if(!o){if(was&&vsEmpty(o0)&&(VSN[was.id]||{}).mk){o=JSON.parse(JSON.stringify(o0));o.clientId=c.id;o.client=snap(c);o.ts=Date.now()}else{o={...blank(),clientId:c.id,client:snap(c),vw:1};o.ts=Date.now()}persist(o,true);mk=true;f.oc=o.id;f.mk=true;if(!f.edit)store('asalat-vsf',f)}
  let id=f.id,fe=fee;const phCh=was&&digits(was.ph)!==digits(ph);
  if(was&&was.who!==f.who){/* another person = another appointment; a fee already paid stays with the first one, and still counts */
   if(vsLive(was)&&!(await vsRpc('visit_act',{p_id:was.id,p_act:'x',p:{why:'swap'}}))){render(true);return}
   if(pd){fe=0;if(was.oid!==o.id){try{await flushWrites()}catch(_){}await vsRpc('visit_act',{p_id:was.id,p_act:'move',p:{to:o.id}})}}id=f.nid=f.nid||vsNew()}
  const p={id,oid:o.id,ono:o.no||null,name:nm,ph:String(ph).trim(),cid:c?c.id:'',mk,ad:f.ad.trim()||String(f.hs||'').trim()?vsAdL(vsAdx(f)):'',adx:vsAdx(f),map:f.map.trim(),wk:f.wk,d:f.d,t:f.t,fee:String(fe),who:f.who,lv:f.who==='mgr'?'f':f.lv};
  const pr=vsRpc('visit_save',{p});render(true);const r=await pr;if(!r){render(true);return}
  if(was&&f.moved&&o0&&o0.id!==o.id&&vsEmpty(o0)&&(VSN[was.id]||{}).mk)arcSet(o0.id,true);
  VSN[p.id]={...(VSN[p.id]||{}),id:p.id,name:p.name,ph:p.ph,ad:p.ad,map:p.map,wk:p.wk,cid:p.cid,mk};store('asalat-vsn',VSN);
  if(!f.edit)localStorage.removeItem('asalat-vsf');VSV.f=null;VSV.id=p.id;VSV.re=phCh?p.id:'';view='visit';render();window.scrollTo(0,0);toast(p.who==='mgr'?'حُفظ الموعد':'حُفظ الموعد، ووصل إشعار إلى '+wName(p.who));if(c&&(!was||f.moved))await vsClaim(orders.find(y=>y.id===o.id))}finally{vsSave.on=0}}
/* leaving an edit that was not saved; go() is the way out */
const vsDirty=()=>view==='visit'&&!!VSV.f&&!!VSV.f.edit&&JSON.stringify({...VSV.f,op:undefined})!==VSV.orig;
async function vsOut(go){const a=await vsAsk({title:'لم تحفظ التعديل',msg:'هل تحفظه قبل الخروج؟',opts:[['save','حفظ التعديل','main'],['drop','خروج دون حفظ']]});if(!a)return;if(a==='save'){await vsSave();if(VSV.f)return}VSV.f=null;VSV.err='';go()}
window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-view]');if(!b||!vsDirty())return;e.stopImmediatePropagation();e.preventDefault();const w=b.dataset.view;vsOut(()=>{const x=document.querySelector(`#tabbar [data-view="${w}"]`);if(x)x.click();else{view=w;render()}})},true);
function vsEditForm(v,later){const c=clients.find(x=>x.id===vsCid(v));VSV.f={edit:1,id:v.id,cid:c?c.id:'',name:vsName(v),ph:v.ph||'',oc:'',ad:v.ad||'',one:'',nm:'',em:'',hs:'',map:v.map||'',wk:v.wk||[],d:v.d,t:v.t,paid:+v.fee>0,fee:+v.fee?String(v.fee):'',who:v.who,lv:v.who==='mgr'?'m':v.lv};{const f=VSV.f,x=v.adx;vsAdF(f,c||{name:f.name},f.ad);if(x){f.nm=x.name||f.nm;f.em=x.em||f.em;f.ad=x.area||'';f.hs=x.house||'';f.one=x.one?f.ad:''}}VSV.orig=JSON.stringify(VSV.f);if(later)VSV.f.later=1;VSV.err='';VSQ.q='';VSQ.n=null;view='visit';render();window.scrollTo(0,0);if(later){const x=$('#vs_d');if(x)x.scrollIntoView({block:'center'});toast('اختر اليوم الجديد ثم احفظ')}}
async function vsCancel(v){const o=orders.find(x=>x.id===v.oid),fr=n=>dlDh(n).replace(/<[^>]*>/g,'');
 const a=await vsAsk({title:'لماذا تلغي الموعد؟',msg:[v.st==='sent'?'المقاسات التي أرسلها المندوب لم تُعتمد بعد، وتُحذف مع الإلغاء.':'',vsPaid(v)?`الرسوم المدفوعة (${fr(v.fee)}) تبقى مسجّلة، وتُخصم إذا رجع الزبون.`:''].filter(Boolean).join('\n'),opts:[['later','الزبون أجّل: اختيار يوم آخر','main'],['client','الزبون ألغى'],['noans','الزبون لا يرد'],['other','سبب آخر']]});
 if(!a)return;if(a==='later'){vsEditForm(v,1);return}let txt='';if(a==='other'){txt=await askDlg({title:'سبب الإلغاء',input:'text',ok:'إلغاء الموعد',cancel:'رجوع',danger:true});if(txt==null)return}
 if(!(await vsCancelGo(v,a,txt)))return;
 if((VSN[v.id]||{}).mk&&vsEmpty(o)&&!oArc(o)&&!VISITS.some(x=>vsLive(x)&&x.oid===o.id)){const w=oWait(o);arcSet(o.id,true);toast(w?'أُلغي الموعد':'أُلغي الموعد، وأُرشفت طلبيته الفارغة')}else toast('أُلغي الموعد');render(true)}
/* the cancelling itself: sent measurements and the fee are asked about first; true when it is done */
async function vsCancelGo(v,a,txt){const fr=n=>dlDh(n).replace(/<[^>]*>/g,'');
 if(v.st==='sent'&&!(await askDlg({title:'حذف المقاسات المرسلة؟',msg:'أرسل المندوب مقاسات لم تعتمدها. الإلغاء يحذفها نهائياً.',ok:'حذف وإلغاء الموعد',cancel:'رجوع',danger:true})))return false;
 if(+v.fee&&!vsPaid(v)&&v.feeAt!=='no'){const y=await vsAsk({title:'هل دفع الزبون الرسوم؟',msg:`رسوم الزيارة ${fr(v.fee)}، ولم تُسجَّل بعد.`,opts:[['no','لا، لم تُدفع','main'],['mgr','استلمتها أنا'],...(v.who!=='mgr'?[['agent','مع المندوب نقداً']]:[]),['bank','حُوّلت إلى الحساب']]});if(!y)return false;if(!(await vsRpc('visit_act',{p_id:v.id,p_act:'fee',p:{to:y}}))){render(true);return false}}
 if(!(await vsRpc('visit_act',{p_id:v.id,p_act:'x',p:{why:a,txt}}))){render(true);return false}
 if(txt)VSN[v.id]={...(VSN[v.id]||{id:v.id}),why:txt};return true}
/* 30/12: an order whose appointment is still to come is deleted only together with it; true = the order may go */
const vsOf=oid=>CANW()?VISITS.filter(v=>vsLive(v)&&v.oid===oid):[];
async function vsDelGate(oid){for(const v of vsOf(oid)){const pd=vsPaid(v);
  if(!(await vsAsk({title:'لهذه الطلبية موعد قياس',msg:`${vsName(v)} · ${vsDay(v.d).replace(/<[^>]*>/g,'')} · ${v.t}\nهل تلغيه أيضاً؟${pd?`\nالرسوم المدفوعة (${dlDh(v.fee).replace(/<[^>]*>/g,'')}) تبقى مسجّلة.`:''}`,opts:[['y','إلغاء الموعد وحذف الطلبية','main']]})))return false;
  if(!navigator.onLine){toast('يحتاج اتصالاً بالإنترنت');return false}if(!(await vsCancelGo(v,'other','')))return false}return true}
async function vsDelGo2(oid){if(!(await vsDelGate(oid)))return;trashIt('o',oid);if(view==='order'&&curOrder===oid)view='orders';render(true);toast('نُقلت الطلبية إلى سلة المحذوفات')}
/* out of the list: 4 seconds to change one's mind; a paid fee stays counted in the order */
async function vsDel(id){const v=VISITS.find(x=>x.id===id);if(!v||vsLive(v)||VS_PEND.has(id))return;
 if(v.feeAt==='agent'&&v.who!=='mgr'){if(await askDlg({title:'الرسوم ما زالت عند المندوب',msg:'سجّل أولاً أنه سلّمها لك، ثم احذف الموعد.',ok:'فتح الموعد',cancel:'رجوع'}))vsGo(id);else render(true);return}
 if(vsPaid(v)&&!(await askDlg({title:'لهذا الموعد رسوم مدفوعة',msg:'يُحذف من القائمة فقط. المبلغ يبقى مسجّلاً ويُخصم من ثمن الطلبية.',ok:'حذف من القائمة',danger:true}))){render(true);return}
 VS_PEND.set(id,setTimeout(()=>vsDelGo(id),4000));if(view==='visit'){view='visits';render()}else render(true)}
async function vsDelGo(id){clearTimeout(VS_PEND.get(id));VS_PEND.delete(id);VS_GONE.add(id);if(view==='visits')render(true);try{await crRpc('visit_act',{p_id:id,p_act:'del',p:{},p_eid:'v'+Date.now().toString(36)+rid(10)});VISITS=VISITS.filter(x=>x.id!==id||vsPaid(x)).map(x=>x.id===id?{...x,hid:true}:x);store('asalat-visits',VISITS)}catch(e){toast(vsErr(e))}VS_GONE.delete(id);if(view==='visits')render(true)}
window.addEventListener('pagehide',()=>[...VS_PEND.keys()].forEach(vsDelGo));
(()=>{let row=null,id='',x0=0,y0=0,dx=0,on=false;
 document.addEventListener('pointerdown',e=>{const w=e.target.closest&&e.target.closest('.vssw');if(!w||!CANW())return;row=w.querySelector('.vsr');id=w.dataset.vssw;x0=e.clientX;y0=e.clientY;dx=0;on=false;row.style.transition='none'});
 document.addEventListener('pointermove',e=>{if(!row)return;const mx=e.clientX-x0,my=e.clientY-y0;if(!on){if(Math.abs(mx)<8)return;if(Math.abs(my)>Math.abs(mx)){row=null;return}on=true;try{row.setPointerCapture(e.pointerId)}catch(_){}}dx=Math.min(0,mx);row.style.transform=`translateX(${dx}px)`});
 const end=()=>{if(!row)return;const r=row,w=r.offsetWidth,k=id;row=null;r.style.transition='transform .2s';if(on)VSV.sw=Date.now();if(on&&-dx>w*.35){r.style.transform=`translateX(${-w-20}px)`;setTimeout(()=>vsDel(k),180)}else r.style.transform=''};
 document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end)})();
/* letters that the server refuses in a worker's text are replaced */
const vsClean=x=>typeof x==='string'?x.replace(/"/g,'″').replace(/`/g,"'").replace(/</g,'‹').replace(/>/g,'›'):Array.isArray(x)?x.map(vsClean):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[k,vsClean(v)])):x;
async function vsSend(v){const L=VSL[v.id];if(!L)return;const S=L.items.filter(it=>it.type==='salon'),C=L.items.filter(it=>it.type==='curtain'),up=allMedia(L).filter(m=>!mDone(m)&&m.fail!=='big');
 const e=!L.items.length?'سجّل المقاسات أولاً':S.some(it=>!it.shape||sidesOf(it).some(k=>!num((it.wood||{})[k])))?'قياس أحد جدران الصالون ناقص':C.some(it=>!cTotal(it)||!num(it.height))?'عرض الستارة أو ارتفاعها ناقص':v.lv==='f'&&choMiss(L).length?'اختر محدد أو تقريبي أو بدون لـ: '+choMiss(L).map(x=>x[1]).join('، '):+v.fee&&!L.feeAt&&!v.feeAt?'سجّل كيف دُفعت رسوم الزيارة':up.length?'انتظر اكتمال رفع الصور والتسجيلات':'';
 if(e){VSV.err=e;render(true);toast(e);if(up.length)retryMedia();return}
 if(L.feeAt&&L.feeAt!==v.feeAt)if(!(await vsRpc('visit_act',{p_id:v.id,p_act:'fee',p:{to:L.feeAt}}))){render(true);return}
 const items=vsClean(JSON.parse(JSON.stringify(L.items))).map(it=>{itemUid(it);(it.media||[]).forEach(m=>{delete m.busy;delete m.local});return it});
 const pr=vsRpc('visit_send',{p_id:v.id,p:{items,ch:vsClean(L.ch||{}),note:vsClean(L.note||'')}});render(true);if(await pr){delete L.chg;store('asalat-vsl',VSL);toast('أُرسلت إلى المدير')}render(true)}

window.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-vsnew],[data-vsopen],[data-vsback],[data-vssave],[data-vscx],[data-vswk],[data-vspd],[data-vswho],[data-vslv],[data-vspk],[data-vsunc],[data-vsedit],[data-vsmy],[data-vsok],[data-vsfee],[data-vsord],[data-vscancel],[data-vscf],[data-vswa],[data-vsnnew],[data-vsnx],[data-vsnsave],[data-vsfix],[data-vsfixx],[data-vsoc],[data-vsagain],[data-vsdel],[data-vsundo],[data-vsadd],[data-vsit],[data-vssend],[data-chs],[data-chst]');
 if(!b||!b.closest('#app'))return;const d=b.dataset;e.stopPropagation();e.preventDefault();const f=VSV.f,v=VISITS.find(x=>x.id===VSV.id),keep=()=>{if(!f.edit)store('asalat-vsf',f);VSV.err='';render(true)};
 if(d.chs){const[k,s]=d.chs.split(':'),o=chHost();if(!o)return;const c=choOf(o,k),au=chAuto(o,k);chSet(k,s==='e'&&au&&(!c.v||c.v===au)?{s:'',v:''}:{s,v:s==='n'?'':c.v||''});VSV.err='';render(true);return}
 if(d.chst!=null){const o=chHost();if(o)dtEditItem(o.id,+d.chst,10);return}
 if(d.vsopen){if(Date.now()-VSV.sw<500)return;vsGo(d.vsopen);return}
 if(d.vsback!=null||d.vscx!=null){const go=()=>{VSV.f=null;VSV.err='';view=f&&f.edit?'visit':'visits';render()};if(f&&f.pick){f.pick=0;f.cid=f.cid0;VSV.err='';render(true);return}if(vsDirty()){vsOut(go);return}if(d.vscx!=null&&!(f&&f.edit))localStorage.removeItem('asalat-vsf');go();return}
 if(d.vsnew!=null){if(!CANW())return;VSV.f=vsFormNew();VSV.err='';VSQ.q='';VSQ.n=null;view='visit';render();window.scrollTo(0,0);return}
 if(d.vsadd!=null){vsEdit(v,null);return}if(d.vsit!=null){vsEdit(v,+d.vsit);return}if(d.vssend!=null){vsSend(v);return}
 if(d.vsfee){if(!CANW()){VSL[v.id].feeAt=d.vsfee;store('asalat-vsl',VSL);VSV.err='';render(true);return}await vsRpc('visit_act',{p_id:v.id,p_act:'fee',p:{to:d.vsfee}});render(true);return}
 if(!CANW())return;
 if(d.vswk){f.wk=f.wk.includes(d.vswk)?f.wk.filter(x=>x!==d.vswk):[...f.wk,d.vswk];keep();return}
 if(d.vspd!=null){f.paid=d.vspd==='1';keep();return}if(d.vswho){f.who=d.vswho;keep();return}if(d.vslv){f.lv=d.vslv;keep();return}
 const take=c=>{const old=clients.find(x=>x.id===(f.cid||f.cid0))||{};const l0=vsAdL({em:f.em,area:f.ad,house:f.hs});if(!f.ad||f.ad===old.address||l0===old.address||c.address)vsAdF(f,c,c.address||(f.edit?f.ad:''));else{f.nm=c.name||'';f.em=f.em||c.emirate||''}if(!f.map||f.map===old.map)f.map=c.map||(f.edit&&!c.address?f.map:'');if(f.edit&&c.id!==f.cid0)f.moved=1;f.cid=c.id;f.pick=0;f.oc='';f.mk=false;f.fix=null;f.ph='';VSQ.q='';VSQ.n=null;keep();window.scrollTo(0,0)};
 if(d.vspk){const c=clients.find(x=>x.id===d.vspk);if(c)take(c);return}
 if(d.vsunc!=null){f.cid0=f.cid0||f.cid;if(f.edit){f.pick=1;f.fix=null}else f.cid='';VSQ.q='';VSQ.n=null;keep();window.scrollTo(0,0);return}
 if(d.vsnnew!=null){VSQ.n={nick:'',name:'',phone:'',emirate:''};VSV.err='';render(true);const x=$('#vsn_nick');if(x)x.focus();return}if(d.vsnx!=null){VSQ.n=null;VSV.err='';render(true);return}
 if(d.vsnsave!=null){const n=VSQ.n,ph=digits(n.phone);VSV.err=!(n.nick.trim()||n.name.trim())?'اكتب اللقب':ph.length<8?'رقم الهاتف غير صحيح':'';if(VSV.err){render(true);toast(VSV.err);return}
  const dup=clients.find(c=>!c.mergedInto&&digits(c.phone)===ph);if(dup){if(await askDlg({title:'زبون موجود بنفس الهاتف',msg:`${dn(dup)} مسجّل بالرقم نفسه. استعماله بدل إنشاء زبون مكرر؟`,ok:'استعمال الزبون الموجود',cancel:'إلغاء'}))take(dup);return}
  const c=newClient({nick:n.nick.trim(),name:n.name.trim(),phone:n.phone.trim(),emirate:n.emirate});assignCno(c);persistClient(c,true);take(c);return}
 if(d.vsfix!=null){const c=clients.find(x=>x.id===f.cid);f.fix=c?{nick:c.nick||'',name:c.name||'',phone:c.phone||''}:{nick:'',name:f.name,phone:f.ph};render(true);return}if(d.vsfixx!=null){delete f.fix;VSV.err='';render(true);return}
 if(d.vsoc){f.oc=d.vsoc;keep();return}
 if(d.vsagain!=null){const c=clients.find(x=>x.id===vsCid(v)),n=VSN[v.id]||{};localStorage.removeItem('asalat-vsf');VSV.f={...vsFormNew(),cid:c.id,map:n.map||c.map||''};vsAdF(VSV.f,c,n.ad||c.address||'');VSV.err='';render();window.scrollTo(0,0);return}
 if(d.vsdel!=null){vsDel(v.id);return}
 if(d.vsundo){clearTimeout(VS_PEND.get(d.vsundo));VS_PEND.delete(d.vsundo);render(true);return}
 if(d.vssave!=null){vsSave();return}
 if(d.vsedit!=null){vsEditForm(v);return}
 if(d.vsmy!=null){editOrder(v.oid);return}
 if(d.vsord){goOrder(d.vsord);return}
 if(d.vsok!=null){const o=orders.find(x=>x.id===v.oid),mp=v.who!=='mgr'&&o&&(o.items||[]).length?vsMap(v,o):{};if(!mp){VSV.err='اختر ماذا تفعل بكل منتج مقيس';render(true);toast(VSV.err);return}if(v.who!=='mgr'&&!(await askDlg({title:'اعتماد المقاسات؟',msg:'تنتقل إلى الطلبية، وتُقفل عند المندوب.',ok:'اعتماد'})))return;const pr=vsRpc('visit_act',{p_id:v.id,p_act:'ok',p:{map:mp}});render(true);if(await pr)toast('اعتُمدت المقاسات. أكمل الاختيارات وعرض السعر من الطلبية');render(true);return}
 if(d.vswa!=null){vsWaAgain(v);return}
 if(d.vscf){const r=await vsRpc('visit_act',{p_id:v.id,p_act:d.vscf,p:{}});if(r)toast(d.vscf==='cfno'?(vsWa(r.visit||{})?'تصله بطاقة بالموعد الأول':'أخبر الزبون عبر واتساب'):v.who!=='mgr'&&d.vscf==='cfyes'?'تغيّر الموعد، ووصل إشعار إلى '+wName(v.who):'سُجّل التأكيد');render(true);return}
 if(d.vscancel!=null)vsCancel(v)},true);
/* the message with the link was opened: from now on his answer is awaited */
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-vslk]');if(!a)return;const v=VISITS.find(x=>x.id===VSV.id);if(!v||v.lk===v.d+' '+v.t)return;setTimeout(async()=>{if(await vsRpc('visit_act',{p_id:v.id,p_act:'lk',p:{}}))render(true)},300)});
document.addEventListener('input',e=>{const t=e.target,d=t.dataset||{};if(d.chv){chSet.t&&clearTimeout(chSet.t);const k=d.chv,val=t.value;if(!CANW()){chSet(k,{v:val});return}chSet.p=()=>{chSet.p=null;chSet(k,{v:val})};chSet.t=setTimeout(()=>chSet.p&&chSet.p(),500);return}
 if(d.vsnote!=null&&VSL[VSV.id]){VSL[VSV.id].note=t.value;store('asalat-vsl',VSL);return}
 if(d.vscs!=null){VSQ.q=t.value;const x=$('#vscp');if(x){x.innerHTML=vsFound(t.value);icons()}return}if(d.vsn){const x=VSQ.n||(VSV.f&&VSV.f.fix);if(x)x[d.vsn]=t.value;return}
 if(d.vsf&&VSV.f){VSV.f[d.vsf]=t.value;if(!VSV.f.edit)store('asalat-vsf',VSV.f)}});
document.addEventListener('change',e=>{const t=e.target,d=t.dataset||{};if(d.vsmap)VSV.map[d.vsmap]=t.value;else if(d.vsn){const x=VSQ.n||(VSV.f&&VSV.f.fix);if(x)x[d.vsn]=t.value}});
/* a text still waiting is saved before the next press is handled */
document.addEventListener('focusout',e=>{if(e.target.dataset&&e.target.dataset.chv&&chSet.p){clearTimeout(chSet.t);chSet.p();if(view==='deal')setTimeout(()=>{if(!(document.activeElement&&document.activeElement.matches('input,textarea,select')))render(true)},250)}});
/* ---------- 30/12: the key of Google's map (the client picks his house on it). Kept by the server, never shown again here ---------- */
const MAPK={has:null,err:'',busy:false};
async function mapkLoad(){if(MAPK.on)return;MAPK.on=1;try{MAPK.has=!!(await crRpc('map_key_has',{}))}catch(e){MAPK.err=/offline/.test(String(e.message))?'يحتاج اتصالاً بالإنترنت':'غير متاح الآن'}if(view==='settings')render(true)}
function mapSetHtml(){if(MAPK.has==null&&!MAPK.err)setTimeout(mapkLoad,0);
 return `<p class="note">بها يحدد الزبون بيته على الخريطة عند تأكيد موعد القياس. بدون مفتاح يرسل موقعه أو رابطاً.</p><div class="item"><span class="grow"><b>المفتاح</b><small>${MAPK.has==null?MAPK.err||'…':MAPK.has?'<span class="okc">محفوظ ✓</span>':'غير مضاف'}</small></span>${MAPK.has?'<button class="btn" data-mapk="del">حذف</button>':''}</div>
 <label class="lbl" for="mapk">${MAPK.has?'مفتاح جديد':'ألصق المفتاح هنا'}</label><input id="mapk" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" data-ffree><button class="btn main dlwide" data-mapk="save"><i data-lucide="check"></i>حفظ المفتاح</button>`}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-mapk]');if(!b||MAPK.busy)return;const del=b.dataset.mapk==='del',k=del?'':(($('#mapk')||{}).value||'').trim();if(!del&&!/^[A-Za-z0-9_-]{20,100}$/.test(k)){toast('المفتاح غير صحيح. انسخه كاملاً من Google');return}
 if(del&&!(await askDlg({title:'حذف مفتاح الخريطة؟',msg:'لن تفتح الخريطة عند الزبائن حتى تضيف مفتاحاً آخر.',ok:'حذف',danger:true})))return;MAPK.busy=true;try{MAPK.has=!!(await crRpc('map_key_set',{p_key:k}));MAPK.err='';toast(del?'حُذف المفتاح':'حُفظ المفتاح')}catch(x){toast(/offline/.test(String(x.message))?'يحتاج اتصالاً بالإنترنت':'تعذّر الحفظ. حاول مرة أخرى')}MAPK.busy=false;render(true)});
