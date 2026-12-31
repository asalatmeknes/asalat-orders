/* ======================================================================
   V7 · stage 3 — order details (DT01–DT30): view only, tabs, edit only via the edit button
   ====================================================================== */
let DT={id:null,tab:'items',menu:false,sig:''};
const dtSig=o=>o?[o.ts||0,o.rev||0,o.status,o.stage,(o.items||[]).length,allMedia(o).length].join('|'):'';
function dtDay(t){if(!t)return'';const d=new Date(t),z=n=>String(n).padStart(2,'0');return `${z(d.getDate())}/${z(d.getMonth()+1)}/${d.getFullYear()}`}
function dtClient(o){return o.clientId&&clients.find(c=>c.id===o.clientId)||null}
function dtContacts(o){const c=dtClient(o),ph=(c&&c.phone)||o.client.phone,map=c&&c.map;const b=[];
 if(ph)b.push(`<a class="btn" href="tel:${esc(digits(ph))}"><i data-lucide="phone"></i>اتصال</a>`,`<a class="btn" href="https://wa.me/${esc(waNum(ph))}" target="_blank" rel="noopener"><i data-lucide="message-circle"></i>واتساب</a>`);
 if(map)b.push(`<a class="btn" href="${esc(map)}" target="_blank" rel="noopener"><i data-lucide="map-pin"></i>الموقع</a>`);
 return b.length?`<div class="row dtcon">${b.join('')}</div>`:''}
function dtSync(o){const p=dirty[keyOf('orders',o.id)]||allMedia(o).some(m=>!mDone(m)&&m.fail!=='big');if(!p)return'';return `<span class="dtsync ${p?'wait':'ok'}"><i data-lucide="${p?'cloud-upload':'cloud-check'}"></i>${p?'بانتظار المزامنة':'متزامنة'}</span>`}
function vOrderView(){const o=orders.find(x=>x.id===curOrder);if(!o)return `<div class="empty">الطلبية غير موجودة.</div><div class="row"><button class="btn" data-view="orders">رجوع</button></div>`;
 if(DT.id!==o.id){DT={id:o.id,tab:'items',menu:false,sig:''}}DT.sig=dtSig(o);if(clCan(o)){if(CL[o.id]===undefined)clLoad(o.id);else if(CL[o.id]===null)setTimeout(clEnsure,0,o.id)}
 cfPop(o);
 const miss=orderMissing(o),act=o.items.filter(it=>itStage(o,it)!=='canceled'),done=act.filter(it=>['ready','done'].includes(itStage(o,it))).length,saved=o.status==='saved',nc=cfNeed(o),top=saved&&cfTop(o);
  /* 26/12 (asked): before the order is confirmed there is no work yet: no chat with the workers, no status, no steps, no follow-ups (one that already exists stays reachable); the client's link and his questions stay */
  const noF=(nc||o.status==='draft')&&!follows.some(f=>f.order===o.id);if(noF&&DT.tab==='miss')DT.tab='items';
  /* 26/12 (asked): the sheets and the labels come with the confirmation */
  const noS=nc||o.status==='draft';if(noS&&DT.tab==='sheets')DT.tab='items';
  /* 25/12 (his choices on the models): the products come sooner — the appointment is in «مواعيد القياس» only; the pause and «وصول الإشعارات» are in ⋮ (a paused order says so on its page);
     «إخبار الزبون» only when he has to tell the client himself, otherwise with the client's link; the questions beside the chat */
  const pzOk=saved&&!nc&&(o.stage!=='done'||o.stage==='paused')&&CANW(),rc=rcHtml('oid',o.id),rcN=(rc.match(/\d+ من \d+/)||[''])[0];
  const tabs=[['items','المنتجات',o.items.length],['miss','المتابعات',fOpenOf(o)||''],['media','الوسائط',allMedia(o).length],['sheets','الأوراق','']].filter(t=>!(noF&&t[0]==='miss')&&!(noS&&t[0]==='sheets'));
 return `<div class="srow" style="justify-content:space-between"><button class="nav prev" data-oback style="margin-inline-end:auto"><i data-lucide="chevron-right"></i>${({home:'الرئيسية',stats:'الإحصائيات',client:'الزبون',find:'البحث'})[backView]||'الطلبيات'}</button>
 <span class="dd"><button class="kebab" data-dtmenu aria-haspopup="true" aria-expanded="${DT.menu}" aria-label="خيارات الطلبية"><i data-lucide="more-vertical"></i></button>${DT.menu?`<div class="ddm">${CANW()&&(dealOf(o.id)||o.status!=='canceled')?`<button data-dlopen="${o.id}"><i data-lucide="file-text"></i>العرض والعقد والدفعات${dlPaid(o)?` <small>${dlPaid(o)}</small>`:''}</button>`:''}${CANW()&&dealOf(o.id)?`<button data-dosopen="${o.id}"><i data-lucide="folder-archive"></i>ملف التوثيق</button>`:''}${pzOk&&o.stage!=='paused'?`<button data-dtpz="${o.id}"><i data-lucide="pause"></i>إيقاف الطلبية مؤقتاً</button>`:''}${rcN?`<button data-dtrc aria-expanded="${!!DT.rc}"><i data-lucide="bell-ring"></i>وصول الإشعارات <small>${rcN}</small></button>`:''}${oLocked(o)?`<button data-lkopen="${o.id}"><i data-lucide="lock-open"></i>فتح للتعديل</button>`:`<button data-editorder="${o.id}"><i data-lucide="pencil"></i>تعديل</button><button data-dtdel="${o.id}"><i data-lucide="trash-2"></i>حذف</button>`}</div>`:''}</span></div>
 <div class="dthead"><h2>${oNo(o)?`<span class="dtno">${oNo(o)}</span> `:''}${dtClient(o)&&cCan('file')?`<button class="dtcli" data-oclient="${o.id}">${esc(dn(o.client))}<i data-lucide="contact-round"></i></button>`:esc(dn(o.client))}</h2>${o.client.phone?`<small><bdi dir="ltr">${esc(o.client.phone)}</bdi></small>`:''}
 <div class="dtst">${o.status==='canceled'?stChip(o):saved?'':`<span class="stc dr">مسودة</span>`}${dtSync(o)}</div>
 ${/* 29/12 (his remark): no chat button for a worker here, «المحادثة» is in his bar below with the count */CANW()&&(saved||o.status==='canceled')?`<div class="dtbar2${top?' nc':''}">${top?dlTop(o):''}${nc&&!chUnread(o.id)?'':`<button class="btn chatb" data-chat="${o.id}"><i data-lucide="users-round"></i><span>محادثة العمال</span>${chUnread(o.id)?`<span class="ccnt">${chUnread(o.id)}</span>`:''}</button>`}${cqBtn(o)}${top?'':typeof clCard==='function'&&CANW()&&saved?`<button class="btn" data-dtcl aria-expanded="${!!DT.cl}"><i data-lucide="link"></i><span>${o.clx&&!CL[o.id]?'إنشاء رابط الزبون':'رابط الزبون'}</span></button>`:''}</div>`:''}
 ${pzOk&&o.stage==='paused'?`<div class="dtpzon"><span><b>الطلبية موقوفة مؤقتاً</b><small>عند التشغيل ترجع إلى «${esc(ostName(o.prevStage||'new'))}»</small></span><button class="btn" data-dtpz="${o.id}"><i data-lucide="play"></i>تشغيل</button></div>`:''}
 ${DT.rc?rc.replace('<details class="rc">','<details class="rc" open>'):''}${top?clCard(o):''}${dlBar(o)}${ctNeed(o)&&!dlTells(o)?ctCard(o):''}
 ${DT.cl&&!top&&typeof clCard==='function'?clCard(o)+(ctNeed(o)?'':ctCard(o)):''}
 ${dlFold(o)}${window.WX_READY?dldRow(o):''}${typeof arcBar==='function'?arcBar(o):''}${lkBar(o)}${lkLinks(o)}${FM.line(o)}
 ${saved&&!nc&&act.length?`<small class="dtprog" role="progressbar" aria-valuemin="0" aria-valuemax="${act.length}" aria-valuenow="${done}"><b>${done}</b> <span>من</span> <b>${act.length}</b> <span>منتجات تم تنفيذها أو تسليمها</span></small>`:''}
</div>
 <div class="dttabs" role="tablist">${tabs.map(([k,n,c])=>`<button role="tab" data-dttab="${k}" aria-selected="${DT.tab===k}">${n}${c!==''?` <span class="cnt">${c}</span>`:''}</button>`).join('')}</div>
 <div class="dtpane">${DT.tab==='items'?dtItems(o)+lkLogHtml(o):DT.tab==='miss'?fTab(o,miss):DT.tab==='media'?dtMedia(o):dtSheets(o,miss)}</div>`}
/* the buttons, the status and the steps of one product */
function dtItBody(o,it,i){const s=itStage(o,it),lk=itLocked(o,it),nc=cfNeed(o);return `${(()=>{const fo=o.status==='saved'?follows.reduce((n,f)=>n+(f.order===o.id&&f.item===itemUid(it)&&FOPEN(f.status)?1:0),0):0;
   /* 25/12 (his choices on the models): every button in one row, the icon over its name; «حذف» in the ⋮ of the product */
   const B=(at,ic,t,al,c='')=>`<button class="btn ${c}" ${at}${al?` aria-label="${al}"`:''}><i data-lucide="${ic}"></i><span>${t}</span></button>`,k=o.id+':'+i;
   return `<div class="dtacts2"><div class="dtrow1">${nc||o.status==='draft'?'':B(`data-sheet="${k}"`,'file-text','الورقة','ورقة التصنيع','main dtsheet')}${s3dOk(it)?B(`data-s3d="${k}"`,'box','3D','عرض 3D','s3dbtn'):''}${lk?'':B(`data-dtedit="${k}"`,'pencil','تعديل')}${o.status==='saved'&&(!nc||fo)?`<button class="btn" data-fadd="${o.id}:${itemUid(it)}"><i data-lucide="list-plus"></i><span>متابعة</span>${fo?`<span class="cnt">${fo}</span>`:''}</button>`:''}</div>${s3dOk(it)&&!sW(it)?fsLine(it):''}${sF(it)&&!lk&&CANW()?`<button class="btn cvgo" data-cvord="${k}"><i data-lucide="sofa"></i>تحويل إلى صالون كامل</button>`:''}</div>`})()}
  ${o.status==='saved'&&!nc&&CANW()?`<div class="istwrap${lk?' dtlk':''}"><span class="lbl">حالة المنتج${lk?' · للعرض فقط':''}</span><div class="segc iseg">${ISTS.map(([k,nm])=>`<button ${lk?'':`data-istset="${o.id}:${i}:${k}"`} aria-pressed="${s===k}" ${s===k||lk?'disabled':''} title="${nm}">${k==='new'?'انتظار':nm}</button>`).join('')}</div></div>`:''}
  ${o.status==='saved'&&!nc?dtSteps(o,it):''}${it.note&&!isSimple(it)?`<p class="note">${esc(it.note)}</p>`:''}`}
/* 25/12 (his choices on the models): with two products or more the manager has ONE set of buttons, for the product chosen in the list: the first one when the
   order is opened, a thick green frame on it (no ✓), its name again over the buttons. The sheet of the whole order is in «الأوراق», its follow-ups in «المتابعات». DT.sel = the chosen product */
function dtMulti(o,add){const L=o.items,k=Math.max(0,L.findIndex(x=>itemUid(x)===DT.sel)),it=L[k],sv=o.status==='saved';
 const row=(x,i)=>{const s=itStage(o,x),n=issues(x).length,cx=s==='canceled',sw=sv&&!itLocked(o,x),b=`<div class="dtpk${k===i?' on':''}${cx?' icx':''}"><button class="dtpb" data-dtsel="${itemUid(x)}" aria-pressed="${k===i}"><span class="dtfig">${itemMini(o,i)}</span><span class="dtnm"><b>${i+1}. ${esc(itemTitle(x))}${qtyOf(x)>1?` <span class="qty">× ${qtyOf(x)}</span>`:''}</b>${sv&&(cx||!cfNeed(o))?`<span class="stc st-${s}">${esc(itName(s))}</span>`:''}</span></button>${n?`<button class="stc cx miss dtpm" data-dtmiss="${o.id}:${i}" aria-label="${n} معلومات ناقصة"><span>${n}</span> <span>ناقصة</span></button>`:''}</div>`;
  return sw?`<div class="sw dtsw${cx?' cx':''}" data-sw="${o.id}:${i}"><div class="acts">${cx?`<button class="a-res" data-icx="${o.id}:${i}:new"><i data-lucide="rotate-ccw"></i>استرجاع</button>`:`<button class="a-can" data-icx="${o.id}:${i}:canceled"><i data-lucide="ban"></i>إلغاء</button>`}<button class="a-del" data-dtidel="${o.id}:${i}"><i data-lucide="trash-2"></i>حذف</button></div><div class="item dtwrap">${b}</div></div>`:b};
 const lk=itLocked(o,it);
 return `${add}<div class="dtc dtall"><div class="dtpks" role="group" aria-label="اختيار المنتج">${L.map(row).join('')}</div>
 <div class="dtsh"><b>${k+1}. ${esc(itemTitle(it))}</b>${lk?'':`<span class="dd dtkb"><button class="kebab" data-dtim="${k}" aria-haspopup="true" aria-expanded="${DT.im===k}" aria-label="خيارات المنتج"><i data-lucide="more-vertical"></i></button>${DT.im===k?`<div class="ddm"><button class="dtdel" data-dtidel="${o.id}:${k}"><i data-lucide="trash-2"></i>حذف المنتج</button></div>`:''}</span>`}</div>${dtItBody(o,it,k)}</div>`}
function dtItems(o){const add=oLocked(o)?lkExtraBtn(o):`<div class="row dtaddrow"><button class="btn" data-dtadd="${o.id}"><i data-lucide="circle-plus"></i>إضافة منتج</button></div>`;if(!o.items.length)return add+'<div class="empty">لا توجد منتجات في هذه الطلبية.</div>';
 if(CANW()&&o.items.length>1)return dtMulti(o,add);
 return add+o.items.map((it,i)=>{const s=itStage(o,it),n=issues(it).length,cx=s==='canceled',lk=itLocked(o,it),sw=CANW()&&o.status==='saved'&&!lk;return `${sw?`<div class="sw dtsw${cx?' cx':''}" data-sw="${o.id}:${i}"><div class="acts">${cx?`<button class="a-res" data-icx="${o.id}:${i}:new"><i data-lucide="rotate-ccw"></i>استرجاع</button>`:`<button class="a-can" data-icx="${o.id}:${i}:canceled"><i data-lucide="ban"></i>إلغاء</button>`}<button class="a-del" data-dtidel="${o.id}:${i}"><i data-lucide="trash-2"></i>حذف</button></div><div class="item dtwrap">`:''}<details class="dtc${cx?' icx':''}"${cx?'':' open'}><summary class="dtsm2"><span class="dtfig">${itemMini(o,i)}</span><span class="dtnm"><b>${i+1}. ${esc(itemTitle(it))}${qtyOf(it)>1?` <span class="qty">× ${qtyOf(it)}</span>`:''}</b><span class="dts">${o.status==='saved'&&(cx||!cfNeed(o))?`<span class="stc st-${s}">${esc(itName(s))}</span>`:''}</span><span class="dts dtms">${n?`<button class="stc cx miss" data-dtmiss="${o.id}:${i}"><span>${n}</span> <span>معلومات ناقصة</span></button>`:''}</span></span>${lk?'':`<span class="dd dtkb"><button class="kebab" data-dtim="${i}" aria-haspopup="true" aria-expanded="${DT.im===i}" aria-label="خيارات المنتج"><i data-lucide="more-vertical"></i></button>${DT.im===i?`<div class="ddm"><button class="dtdel" data-dtidel="${o.id}:${i}"><i data-lucide="trash-2"></i>حذف المنتج</button></div>`:''}</span>`}</summary>${dtItBody(o,it,i)}</details>${sw?'</div></div>':''}`}).join('')}
/* 19/12 (asked): the order page is rearranged — chat and client link are two buttons (icon over its name) in a line under the client's name — the link card opens under them; a product's status sits beside its name,
   the progress is one small line, no dates, «إضافة منتج» stays a full button under the products, a product card is open; in a product: «ورقة التصنيع» as the main button with تعديل / متابعة (open count) / حذف under it, the
   four status buttons, then the steps. The line of sizes is not shown on this page (asked 19/12). */
window.addEventListener('click',e=>{const m=e.target.closest&&e.target.closest('[data-dtsel]');if(!m||!m.closest('#app')||m.closest('.sw.open'))return;e.stopPropagation();DT.sel=m.dataset.dtsel;DT.im=null;render(true)});
window.addEventListener('click',e=>{const m=e.target.closest&&e.target.closest('[data-dtim]');if(!m||!m.closest('#app'))return;/* inside a summary: it must not fold the card */e.preventDefault();e.stopPropagation();const i=+m.dataset.dtim;DT.im=DT.im===i?null:i;render(true)},true);
document.addEventListener('click',e=>{const n=e.target.closest&&e.target.closest('[data-dtrc]');if(n){DT.menu=false;DT.rc=!DT.rc;render(true)}},true);
document.addEventListener('click',e=>{const c=e.target.closest&&e.target.closest('[data-dtcl]');if(c){DT.cl=!DT.cl;render(true);if(DT.cl&&typeof clAuto==='function')clAuto(curOrder);return}},true);
/* departments' work steps: 13c-steps.js (isteps.sql) */
function dtMiss(o,miss){const by={};miss.forEach(m=>{(by[m.i]=by[m.i]||[]).push(m.t)});
 return `<p class="note">المعلومات الناقصة محفوظة مع الطلبية، وتختفي تلقائياً عند استكمالها.</p>${Object.entries(by).map(([i,ts])=>`<div class="side rcard"><div class="rch"><b>${+i+1}. ${esc(itemTitle(o.items[i]))}</b><button class="btn main" data-dtfix="${o.id}:${i}"><i data-lucide="pencil"></i>استكمال</button></div><ul class="miss">${ts.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></div>`).join('')}`}
function dtMedia(o){const tg=DT.mt||(o.items.length?'0':'o'),t='S:'+o.id+':'+tg,on=rec&&rec.tgt===t;
 return `${mediaView(o)||'<div class="empty">لا توجد وسائط بعد.</div>'}
 ${CANW()?`<div class="side" style="margin-top:12px"><h3>إضافة وسائط</h3><label class="lbl" for="dtmt">إلى</label><select id="dtmt" data-dtmt><option value="o"${tg==='o'?' selected':''}>الطلبية (عامة)</option>${o.items.map((it,i)=>`<option value="${i}"${String(i)===tg?' selected':''}>${i+1}. ${esc(itemTitle(it))}</option>`).join('')}</select>
 ${mslOf(t)?mslHtml(t):`<div class="grid2" style="margin-top:10px"><button class="btn" data-rec="audio" data-tgt="${t}"><i data-lucide="${on?'square':'mic'}"></i>${on?'إيقاف التسجيل':'تسجيل صوت'}</button><button class="btn" data-rec="video" data-tgt="${t}"><i data-lucide="video"></i>تسجيل فيديو</button></div>
 <button class="btn" data-rec="attach" data-tgt="${t}" style="width:100%;margin-top:8px"><i data-lucide="paperclip"></i>إرفاق صورة أو تسجيل من الهاتف</button>${on?`<div class="recbar" role="status"><span class="dot"></span>جارٍ التسجيل <span id="rect">0:00</span></div>`:''}`}</div>`:''}`}
function dtSheets(o,miss){const pages=pdfPages(null,o);
 return `${miss.length?`<div class="warn">ورقة التصنيع ستتضمن ${miss.length} معلومات ناقصة. يظهر تنبيه قبل إنشائها.</div>`:''}
 <div class="side"><h3>ورقة التصنيع والإرسال</h3>${o.items.map((it,i)=>`<button class="btn" style="width:100%;margin-top:8px" data-sheet="${o.id}:${i}"><i data-lucide="send"></i>${esc(itemName(it,i))}</button>`).join('')}${o.items.length>1?`<button class="btn" style="width:100%;margin-top:8px" data-sheet="${o.id}:"><i data-lucide="files"></i>كل منتجات الطلبية</button>`:''}<button class="btn" style="width:100%;margin-top:8px" data-labels="${o.id}"><i data-lucide="tag"></i>ملصقات القطع</button>${DL?`<button class="btn" style="width:100%;margin-top:8px" data-exporder="${o.id}"><i data-lucide="package-open"></i>تصدير الطلبية</button>`:''}
 ${(o.shares||[]).length?`<b style="display:block;margin-top:12px">روابط التسجيلات للعمال</b>${o.shares.map(sh=>{const i=o.items.findIndex(it=>it.uid===sh.item);return `<div class="item" style="margin-top:8px"><span class="grow"><b>${esc(i>=0?itemName(o.items[i],i):'منتج محذوف')} · ${esc(audName(sh.aud))}</b><small>${sh.active?`الرمز <span dir="ltr">${esc(sh.code)}</span> · فعّال`:'موقوف'}</small></span>${sh.active?`<button class="btn" data-shrev="${o.id}:${sh.sid}">إيقاف</button><button class="btn" data-shnew="${o.id}:${sh.sid}">رابط جديد</button>`:''}</div>`}).join('')}`:''}</div>
 ${dtDeliv(o)}${pages.length?pages.map(p=>`<div class="pv"><div class="pg">${p}</div></div>`).join(''):'<div class="empty">لا توجد مقاسات مسجّلة في هذه الطلبية بعد.</div>'}`}
/* edit one product / complete missing info: opens the wizard on that product and focuses the first empty field */
const dtFix1=t=>/^تصميم المخدات/.test(t)?8:/^(شكل المسند|نوع البوكس)/.test(t)?6:/^الظهر/.test(t)?2:/^لون الخشب/.test(t)?10:/^(الإسفنج|بوكس)/.test(t)?7:/^الضلع/.test(t)?4:/شكل الجلسة/.test(t)?0:null,dtFixStep=ts=>{const v=[].concat(ts).map(dtFix1).filter(x=>x!=null);return v.length?Math.min(...v):null};
let CLBACK=null;
/* products trash (kept inside the order: o.itrash), with the follow-ups of the product */
function itSync(o){refreshMissing(o);o.ts=Date.now();upsertLocal(o);writeDoc('orders',o,true);if(order.id===o.id){order=JSON.parse(JSON.stringify(o));store('asalat-draft',order)}}
function itTrash(o,i){const it=o.items[i];if(!it)return;const u=itemUid(it),fs=follows.filter(f=>f.order===o.id&&f.item===u&&!f.deleted);fs.forEach(f=>fCall('follow_delete',{p_id:f.id},f.id));
 o.itrash=[...(o.itrash||[]),{...JSON.parse(JSON.stringify(it)),deleted:Date.now(),idx:i,fids:fs.map(f=>f.id)}];o.items.splice(i,1);reStage(o);itSync(o);if(o.status==='saved')ntOrder('edit',o.id,null,[u])}
function itRestore(oid,u){const o=orders.find(x=>x.id===oid);if(!o)return;const k=(o.itrash||[]).findIndex(x=>x.uid===u);if(k<0)return;const x=o.itrash[k],it={...x};['deleted','idx','fids'].forEach(p=>delete it[p]);
 o.itrash.splice(k,1);o.items.splice(Math.min(x.idx??o.items.length,o.items.length),0,it);(x.fids||[]).forEach(fid=>{if(ftrash.some(f=>f.id===fid))fCall('follow_restore',{p_id:fid},fid)});reStage(o);itSync(o);if(o.status==='saved')ntOrder('edit',o.id,null,[u])}
function itPurge(oid,u){const o=orders.find(x=>x.id===oid);if(!o)return;const k=(o.itrash||[]).findIndex(x=>x.uid===u);if(k<0)return;(o.itrash[k].media||[]).forEach(m=>dropMedia(m));o.itrash.splice(k,1);itSync(o)}
const itTrashAll=()=>orders.flatMap(o=>(o.itrash||[]).map(x=>({o,x})));
function dtEditItem(id,i,st){{const o0=orders.find(x=>x.id===id);if(o0&&itLocked(o0,o0.items[i]))return lkSay()}editOrder(id);if(!order.items[i])return;const it=order.items[i];edit=i;tab='wood';sstep=it.type==='salon'?(it.shape?4:0):0;if(it.type==='salon'&&st!=null){sstep=st;tab=SSTAB[st]||'wood'}render();if(st===10){window.scrollTo(0,0);return}
 setTimeout(()=>{const f=[...document.querySelectorAll('#app input:not([type=hidden]),#app textarea')].find(x=>!x.value&&x.offsetParent);if(f){f.focus();f.scrollIntoView({block:'center'})}},80)}
/* media added after approval go straight to the saved order (DT18) */
const fixSt=(it,t)=>it.type!=='salon'?null:/^طول قطعة الديكور/.test(t)?6:dtFix1(t);
const fixSort=(it,ts)=>ts.map((t,n)=>({t,n,st:fixSt(it,t),sal:it.type==='salon'})).sort((a,b)=>(a.st??99)-(b.st??99)||a.n-b.n);
function fixGo(id,i){const o=orders.find(x=>x.id===id),it=o&&o.items[i];if(!it)return;const ts=issues(it);if(!ts.length)return;
 FIX={id,i,list:fixSort(it,ts),cur:0};dtEditItem(id,i,FIX.list[0].st);fixShow()}
function fixSel(it,t){if(/(العرض|طول القوس) والارتفاع/.test(t)){if(cshape(it)==='I')return num(it.width)?'#ch':'#cw';const k=cSegs(it).find(k=>!num((it.cs||{})[k]));return k?'#cs'+k:'#ch'}
 if(/^قماش/.test(t)){const j=[0,1,2].find(j=>!it.fabrics[j]);return `[data-fab="${j??0}"]`}
 if(/^الظهر: السمك/.test(t))return '[data-bk="t"]';if(/^الظهر: الارتفاع/.test(t))return '[data-bk="h"]';
 if(/^لون الخشب/.test(t))return '#wclr';if(/\((بداية|نهاية) /.test(t))return '.side.earm';return null}
function fixShow(){const c=FIX.list[FIX.cur],it=order.items[FIX.i];
 if(it&&it.type==='salon'&&c.st!=null){sstep=c.st;tab=SSTAB[c.st]||tab;const m=/\((بداية|نهاية) ([^)]+)\)/.exec(c.t);if(m&&c.st===6)selE=m[2]+(m[1]==='بداية'?'s':'e')}
 render();setTimeout(fixMark,160)}
function fixMark(q){if(!FIX)return;document.querySelectorAll('.fixcur').forEach(x=>x.classList.remove('fixcur'));const it=order.items[FIX.i],s=it&&fixSel(it,FIX.list[FIX.cur].t),el=s&&document.querySelector('#app '+s);if(!el)return;
 const box=el.matches('input,textarea')?(el.closest('label,.fld,.side')||el):el;box.classList.add('fixcur');if(q)return;box.scrollIntoView({block:'center',behavior:'smooth'});if(el.matches('input,textarea'))el.focus({preventScroll:true})}
function fixNext(skip){const it=order.items[FIX.i],c=FIX.list[FIX.cur],now=issues(it);
 if(!skip&&now.includes(c.t)){const b=document.querySelector('.fixcur')||document.querySelector('.fixmsg');if(b&&b.animate)b.animate([{transform:'translateX(0)'},{transform:'translateX(6px)'},{transform:'translateX(-6px)'},{transform:'translateX(0)'}],{duration:260});return}
 if(skip)c.skip=1;const seen=FIX.list.slice(0,FIX.cur+1),rest=fixSort(it,now.filter(t=>!seen.some(m=>m.t===t)));
 FIX.list=seen.concat(rest);if(rest.length){FIX.cur++;fixShow()}else fixEnd(true)}
function fixEnd(sv){const id=FIX&&FIX.id;FIX=null;if(sv&&id&&order.id===id){order.missing=orderMissing(order);save();persist(order,true)}
 order=blank();step=0;edit=null;store('asalat-draft',order);curOrder=id;view='order';render();if(sv)toast('✓ تم الحفظ')}
const dtHost=t=>{const p=String(t||'').split(':');return p[0]==='S'?orders.find(o=>o.id===p[1]):null};
window.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||!b.closest('#app'))return;const d=b.dataset;
 if(d.cltoorder!=null){e.stopPropagation();curOrder=CLBACK.o;CLBACK=null;view='order';render();return}
 if(d.oclient){e.stopPropagation();const o=orders.find(x=>x.id===d.oclient),c=o&&dtClient(o);if(!c)return;openClient(c);CLBACK={o:o.id,c:c.id};view='client';render();return}
 if(d.icx){e.stopPropagation();const[id,i,to]=d.icx.split(':');{const o0=orders.find(x=>x.id===id);if(o0&&itLocked(o0,o0.items[+i]))return lkSay()}setItemStatus(id,+i,to);return}
 if(d.irepx){e.stopPropagation();const[id,u,dp]=d.irepx.split(':'),r=((IREP[id]||{}).items||{})[u]||{},dn0=((staff.depts||[]).find(x=>x.id===dp)||{}).name||'';if(!r[dp])return;
  if(!(await askDlg({title:`إلغاء إبلاغ ${dn0}؟`,msg:`أبلغ ${r[dp].name||'العامل'}. سيصله إشعار بالإلغاء.`,ok:'إلغاء الإبلاغ',cancel:'رجوع',danger:1})))return;
  delete r[dp];store('asalat-ireps',IREP);fCall('item_undo',{p_order:id,p_item:u,p_dept:dp},null,null);render(true);return}
 if(d.dtmiss){e.preventDefault();e.stopPropagation();const[id,i]=d.dtmiss.split(':'),o=orders.find(x=>x.id===id),it=o&&o.items[+i];if(!it)return;const ts=issues(it);if(!ts.length)return;
  const go=await askDlg({title:`${ts.length} معلومات ناقصة`,msg:`${+i+1}. ${itemTitle(it)}`,html:`<ul class="miss">${ts.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`,ok:CANW()?'استكمال الآن':'حسناً',cancel:CANW()?'إغلاق':''});
  if(go&&CANW())fixGo(id,+i);return}
 if(d.dtmenu!=null){e.stopPropagation();DT.menu=!DT.menu;render(true);return}
 if(d.dttab){e.stopPropagation();DT.tab=d.dttab;DT.menu=false;render(true);return}
 if(d.dtadd){e.stopPropagation();if(oLocked(orders.find(x=>x.id===d.dtadd)))return lkSay();editOrder(d.dtadd);step=1;edit=null;pickT=null;adding=true;render();return}
 if(d.dtidel){e.stopPropagation();if(DT.im!=null){DT.im=null;render(true)}const[id,i]=d.dtidel.split(':'),o=orders.find(x=>x.id===id),it=o&&o.items[+i];if(!it)return;if(itLocked(o,it))return lkSay();const st=itStage(o,it);if(o.status==='saved'&&['work','ready','done'].includes(st)&&await askDlg({title:'المنتج بدأ تنفيذه',msg:`${+i+1}. ${itemTitle(it)} حالته «${itName(st)}». الأفضل إلغاؤه بدل حذفه: يبقى ظاهراً بقياساته، ويمكن التراجع عنه.`,ok:'إلغاء المنتج بدل حذفه',cancel:'لا، أريد الحذف'})){setItemStatus(id,+i,'canceled');return}
  const fs=follows.filter(f=>f.order===o.id&&f.item===itemUid(it)&&!f.deleted);
  if(!(await askDlg({title:'حذف المنتج؟',msg:`${+i+1}. ${itemTitle(it)} ينتقل إلى سلة المحذوفات مع قياساته وتسجيلاته${fs.length?`، ومعه ${fs.length} ${fs.length===1?'متابعة مرتبطة به':'متابعات مرتبطة به'}`:''}. يمكن استرجاعه من «المزيد ← سلة المحذوفات».`,ok:'حذف',danger:1})))return;
  itTrash(o,+i);render(true);toast('نُقل المنتج إلى سلة المحذوفات');return}
 if(d.dtedit||d.dtfix){e.stopPropagation();const[id,i]=(d.dtedit||d.dtfix).split(':');const it0=d.dtfix&&(orders.find(x=>x.id===id)||{items:[]}).items[+i];dtEditItem(id,+i,it0?dtFixStep(issues(it0)):null);return}
 if(d.dtdel){e.stopPropagation();DT.menu=false;const o=orders.find(x=>x.id===d.dtdel);if(!o)return;if(oLocked(o)){render(true);return lkSay()}if(vsOf(o.id).length?!(await vsDelGate(o.id)):!(await askDlg({title:'حذف الطلبية؟',msg:`${oNo(o).replace(/[⁦⁩]/g,'')} ${dn(o.client)}: تنتقل إلى سلة المحذوفات ويمكن استرجاعها.`,ok:'حذف',danger:1})))return;trashIt('o',o.id);view='orders';render();toast('نُقلت الطلبية إلى سلة المحذوفات');return}
 if(DT.menu&&!b.closest('.dd')){DT.menu=false}},true);
document.addEventListener('toggle',e=>{const t=e.target;if(t&&t.dataset&&t.dataset.acwork!=null)acUI.work=t.open},true);
document.addEventListener('change',e=>{const t=e.target;if(t.dataset&&t.dataset.dtmt!=null){DT.mt=t.value;render(true)}});

/* V7 stage 4 */

/* 21/12 (chosen on the models): the order's pause is a switch on its page (the status itself changes only with the product buttons) */
window.addEventListener('click',e=>{const b=e.target.closest('[data-dtpz]');if(!b||!b.closest('#app'))return;e.preventDefault();e.stopPropagation();DT.menu=false;const o=orders.find(x=>x.id===b.dataset.dtpz);if(!o)return;setOrderStatus(o.id,o.stage==='paused'?'resume':'paused')},true);
