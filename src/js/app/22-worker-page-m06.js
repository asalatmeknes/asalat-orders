/* ---------- worker page (M06) ---------- */
const WM=/^#w-[a-z0-9]+/i.test(location.hash);
if(WM&&window.claudeAnonDB)DB=window.claudeAnonDB();
function wParse(){const m=location.hash.match(/^#w-([a-z0-9]+)((?:-[rk][a-z0-9]+)*)/i);if(!m)return null;const r=(m[2].match(/-r(\d+)/i)||[])[1],k=(m[2].match(/-k([a-z0-9]+)/i)||[])[1];return{sid:m[1].toLowerCase(),r:r!=null?+r:null,k:k||''}}
function workerPage(msg){document.body.classList.add('wm');const p=wParse();const app=$('#app');
 app.innerHTML=`<div class="hero"><div class="top" style="justify-content:center"><div class="logo"><img src="${LOGO_GOLD}" alt="أصالة مكناس"></div></div></div>
 <div id="wbody"><h2>تسجيلات المنتج</h2><p class="note">أدخل رمز الدخول المكتوب في ورقة التصنيع.</p><form id="wform"><label class="lbl" for="wcode">رمز الدخول</label><input id="wcode" dir="ltr" autocomplete="one-time-code" autocapitalize="characters" placeholder="XXXX-XXXX" style="font-size:calc(26px*var(--fs,1));letter-spacing:3px;text-align:center"><button class="btn main" style="width:100%;margin-top:12px">فتح التسجيلات</button></form><p class="note" id="wmsg" role="alert">${esc(msg||'')}</p></div>`;
 $('#wform').onsubmit=e=>{e.preventDefault();wOpen($('#wcode').value)};const saved=p&&(p.k||load('asalat-wc-'+p.sid,''));if(saved)wOpen(saved,true)}
async function wOpen(code,auto){const p=wParse(),msg=t=>{const el=$('#wmsg');if(el)el.textContent=t};if(!p){msg('الرابط غير صحيح.');return}
 if(!DB){msg('جارٍ الاتصال… إذا طال الانتظار سجّل الدخول ثم أعد فتح الرابط.');setTimeout(()=>wOpen(code,auto),1500);return}
 msg('جارٍ الفتح…');let d;try{const s=await DB.doc('shares/'+p.sid).get();d=s.exists?s.data():null}catch(e){msg('تعذّر الاتصال، حاول مرة أخرى.');return}
 if(!d||!d.active||!d.ct){msg('هذا الرابط موقوف أو غير موجود. اطلب رابطاً جديداً.');return}
 let pl;try{const k=await keyFrom(code,b64d(d.salt));pl=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(d.iv)},k,b64d(d.ct))))}catch(e){if(!auto)msg('الرمز غير صحيح.');else msg('');return}
 store('asalat-wc-'+p.sid,code);const recs=[...pl.recs.map(m=>({...m,g:0})),...pl.gen.map(m=>({...m,g:1}))],au=recs.filter(m=>m.kind==='audio'),vi=recs.filter(m=>m.kind!=='audio');
 const card=(m,n)=>`<div class="mrow${p.r===n?' hit':''}" id="wr${n}"><div class="mh"><span><b>${esc(m.title||(m.kind==='audio'?'ملاحظة صوتية':'فيديو'))}</b>${m.g?' · ملاحظة عامة':''}</span><span>${fmtDur(m.dur)}</span></div>${m.kind==='audio'?`<audio controls preload="metadata" data-wsrc="${n}"></audio>`:`<video controls playsinline preload="metadata" data-wsrc="${n}"></video>`}<small data-wst="${n}">جارٍ التحميل…</small></div>`;
 $('#wbody').innerHTML=`<div class="shprev"><div>رقم الطلبية: <b><bdi dir="ltr">${esc(pl.no||'—')}</bdi></b></div><div>الزبون: <b>${esc(pl.client)}</b></div><div>المنتج: <b>${esc(pl.product)}</b></div><div>الجهة: <b>${esc(pl.aud)}</b></div></div>
 ${au.length?`<h3 style="margin-top:16px">الملاحظات الصوتية (${au.length})</h3>${au.map(m=>card(m,recs.indexOf(m))).join('')}`:''}${vi.length?`<h3 style="margin-top:16px">مقاطع الفيديو (${vi.length})</h3>${vi.map(m=>card(m,recs.indexOf(m))).join('')}`:''}${!recs.length?'<div class="empty">لا توجد تسجيلات لهذه الجهة.</div>':''}`;
 if(p.r!=null){const el=$('#wr'+p.r);el&&el.scrollIntoView({block:'center'})}
 recs.forEach(async(m,n)=>{const el=document.querySelector(`[data-wsrc="${n}"]`),st=document.querySelector(`[data-wst="${n}"]`);try{const b=await fetchMedia({id:'w'+p.sid+n,parts:m.parts,asset:m.asset,type:m.type});el.src=URL.createObjectURL(b);st.textContent=''}catch(e){st.textContent='تعذّر تحميل التسجيل.'}})}
addEventListener('hashchange',()=>{if(/^#w-/i.test(location.hash))workerPage()});

/* ---------- render ---------- */
function render(keep){if(WM)return;/* 01/01/2027 (asked): the library and the models have their own buttons in «المزيد»; they are pages of the settings, with the same saving */if(['lib','models','sewm','accs'].includes(view)){AXE=null;const v=view;view='settings';if(CANW()&&isAdmin()){SET_SEC=v;SET_HOLD=null;DFT=v==='lib'?'lib':'home';TMED=null;LBX={t:'c',e:null,q:null,er:'',o:''};CDED=null;FBED=FSED=null;FSK=FBERR='';TMPICK=false}else SET_SEC=null}vsLeave();window.VSEDIT=!CANW()&&view==='new'&&vsOn();lkTick();document.body.classList.toggle('nocli',!cCan('file'));if(['clients','client'].includes(view)&&!cCan('file'))view='home';if(view==='cnc'&&!CANW()&&!cncSee())view='home';if(acGateOn()){document.body.classList.add('gate');$('#app').innerHTML=vLogin();icons();return}if(!CANW()&&NT.dev==null)ntCheck();else if(CANW()&&!NT.mdone){NT.mdone=1;ntCheckMgr()}if(ntGateOn()){document.body.classList.add('gate');$('#app').innerHTML=vNtGate();icons();return}document.body.classList.remove('gate');if(view==='login')view='home';if(view!=='new'||step!==1||edit!=null)adding=false;if(view==='new'){order.resume={step,sstep,edit,tab,sv:7};store('asalat-draft',order)}
 htBar();document.querySelectorAll('.tabbar button').forEach(b=>{if(b.dataset.view===tabOf(view))b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});fabLabel();if(window.VO_READY)voSync();
 {const fb=document.querySelector('.tabbar [data-view=follows]');if(fb){const late=follows.filter(fLate).length,n=late||fUnseen();let em=fb.querySelector('em');if(!n){em&&em.remove()}else{if(!em){em=document.createElement('em');fb.appendChild(em)}em.textContent=n;em.className=late?'bad':''}}}
 const app=$('#app'),dtOpen=keep&&view==='order'?[...app.querySelectorAll('details.dtc')].map(d=>d.open):null;
 if(view!=='new')app.innerHTML=(['home','orders','order','clients'].includes(view)?'':'')+({home:vHome,find:vFind,orders:vOrders,clients:vClients,client:vClientProfile,order:vOrderView,account:vAccount,trash:vTrash,more:vMore,wtm:vWtm,backup:vBackup,settings:vSettings,staff:vStaff,chat:vChat,chats:vChats,xport:vXport,stats:vStats,follows:vFollows,follow:vFollow,creq:vCreq,deal:vDeal,dos:vDos,visits:vVisits,visit:vVisit,fedit:vFEdit,fpick:vFPick,notes:vNotes,reach:vReach,cnc:vCnc,att:vAtt,wx:vWx,srv:vSrv,sup:vSup})[view]()+(view==='order'&&DT.id===curOrder&&DT.tab==='items'?cncOrderHtml(curOrder):'');
 else if(edit!=null){const it=order.items[edit];app.innerHTML=it.type==='salon'?vSalon(it):isSimple(it)?vSimple(it):vCurtain(it)}
 else app.innerHTML=[vClient,vItems,vSummary][step]();
 if(view==='find'){if(!CANW()){view='home';return render()}if(FQ)homeSearch(FQ)}
 if(dtOpen)app.querySelectorAll('details.dtc').forEach((d,i)=>{if(dtOpen[i])d.open=true});
 if(FIX&&view==='new')fixMark(1);
 document.body.classList.toggle('chatv',view==='chat');if(view==='chat'){const bx=$('#cms');if(bx){bx.scrollTop=bx.scrollHeight;setTimeout(()=>{bx.scrollTop=bx.scrollHeight;hydrateMedia()},60)}}
 if(['home','orders','order','clients'].includes(view)&&Object.keys(conflicts).length){const cb=document.createElement('div');cb.innerHTML=conflictBox();const h=app.querySelector('.hero');(h?h.after(...cb.children):app.prepend(...cb.children))}drawAll();drawMinis();icons();hydrateMedia();ntBadge();{const sc=document.querySelector('.stage [aria-current=step]');if(sc&&sc.parentNode.scrollWidth>sc.parentNode.clientWidth)sc.parentNode.scrollLeft+=sc.getBoundingClientRect().left-sc.parentNode.getBoundingClientRect().left-(sc.parentNode.clientWidth-sc.offsetWidth)/2}if(view==='order')fitPages();updSync();if(uOn()!==!!uObs)startUnits();if(!keep)window.scrollTo(0,0)}
function soft(){save();drawAll();{const rl=document.getElementById('rlen'),ri=edit!=null&&order.items[edit];if(rl&&ri&&ri.shape==='R')rl.textContent='القطر المحسوب: '+f1(rGeo(ri).D)+'‎ cm'}{const td=document.getElementById('tridet'),ti=edit!=null&&order.items[edit];if(td&&ti&&ti.corners){const ok=x=>x&&(x.type==='tri'||x.type==='cushion'),tc=ok(ti.corners[selC])?ti.corners[selC]:ti.corners.find(ok);if(tc){td.innerHTML=triSVG(num(tc.a)||100,num(ti.depth)||75,340,300,tc.type==='cushion');const th=document.getElementById('trih');if(th)th.textContent=tc.type==='tri'?'الزاوية المثلثة':'إسفنج الزاوية'}}}{const pl=document.getElementById('cplan'),ci=edit!=null&&order.items[edit];if(pl&&ci&&ci.type==='curtain')pl.innerHTML=cPlanSVG(ci,360,220).replace('<svg ','<svg style="width:100%;height:100%" ');const ct=document.getElementById('ctot');if(ct&&ci)ct.textContent='العرض الكلي: '+f1(cTotal(ci)||0)+'‎ cm';}const cp=document.getElementById('cprev');if(cp&&edit!=null&&order.items[edit].type==='curtain')cp.innerHTML=curtainSVG(order.items[edit],360,260).replace('<svg ','<svg style="width:100%;height:100%" ');const it=order.items[edit];if(it&&it.type==='salon'&&sstep===3&&tab==='mat'){const c=calc(it);sidesOf(it).forEach(k=>(c[k].segs||[]).forEach(g=>{const el=document.getElementById('fit'+g.key);if(el){el.className='fit '+(g.cn?'ok':'');el.textContent=fitTxt(g)}}))}}
function saveOrder(){linkClient();order.status='saved';save();persist(order,true);ntEdited(order)}

function goPrev(){if(view==='new'&&step===1&&edit==null&&adding&&order.items.length){adding=false;pickT=null;render();return}
 const it=edit!=null?order.items[edit]:null;
 if(it&&it.type==='salon'){if(sstep===0){edit=null;step=1}else{sstep--;const sk=sskip(it);while(sstep>0&&sk.includes(sstep))sstep--}}
 else if(it){edit=null;step=1}
 else if(vsOn()){vsGo(order.visit_);return}
 else if(step>0)step--;else{view='home'}
 render()}
function goNext(){if(view==='new'&&step===1&&edit==null&&pickT){const k=pickT;pickT=null;order.items.push(k==='salon'?newSalon():k==='curtain'?newCurtain():newSimple(k));edit=order.items.length-1;sstep=0;tab='wood';save();render();return}
 if(view==='new'&&step===1&&edit==null&&adding&&order.items.length){toast('اختر منتجاً أولاً');return}
 const it=edit!=null?order.items[edit]:null;
 if(it&&it.type==='salon'){if(!it.shape){toast('اختر الشكل أولاً');return}if(sstep===6){const am=armMissing(it);if(am.length){askDlg({title:'اختيار ناقص',msg:'لم تختر: '+am.map(x=>x.txt).join('، '),ok:'أكمل الآن',cancel:''}).then(()=>{const f=am.find(x=>x.e);if(f)selE=f.e;render();setTimeout(()=>{const t=f?document.querySelector('.earm'):document.querySelector(`[data-mbs^="${am[0].mid}:"]`);t&&t.scrollIntoView({block:'center',behavior:'smooth'})},80)});return}}if((sstep===7||sstep===SLAST)&&!goNext.ok&&!vsM()){const m=cushMissing(it);if(m.length){askDlg({title:'عدد المخدات ناقص',msg:'لم يُحدَّد عدد المخدات في: '+m.join('، '),ok:'أكمل الآن',cancel:'لاحقاً'}).then(y=>{if(y){sstep=7;render();setTimeout(()=>{cushMissingKeys(it).forEach(k=>{const x=document.getElementById('cseg'+k);x&&x.classList.add('bad')});const f=document.getElementById('cseg'+cushMissingKeys(it)[0]);f&&f.scrollIntoView({block:'center',behavior:'smooth'})},80)}else{goNext.ok=1;try{goNext()}finally{goNext.ok=0}}});return}}if((sstep===7||sstep===SLAST)&&!goNext.ok3){const B=cushBadSegs(it);if(B.length){askDlg({title:'مقاس مخدات غير مقبول',msg:B.map(g=>`الإسفنج ${g.name}: ${f1(g.cs)} cm`).join('، ')+' — خارج الحد 75–100.',ok:'صحّح الآن',cancel:'أكمل رغم ذلك'}).then(y=>{if(y){sstep=7;render();setTimeout(()=>{const f=document.getElementById('cseg'+B[0].key);f&&f.scrollIntoView({block:'center',behavior:'smooth'})},80)}else{goNext.ok3=1;try{goNext()}finally{goNext.ok3=0}}});return}}if((sstep===8||sstep===SLAST)&&it.cdreq&&!s3dOk(it)&&!goNext.ok2){const L=cdMissing(it);if(L.length){askDlg({title:'تصميم المخدات ناقص',msg:'باقي '+L.length+(L.length===1?' مخدة':' مخدات')+' بدون تصميم.',ok:'أكمل الآن',cancel:'لاحقاً'}).then(y=>{if(y){sstep=8;CDSEL=L[0];render()}else{goNext.ok2=1;try{goNext()}finally{goNext.ok2=0}}});return}}if(sstep<SLAST){sstep++;const sk=sskip(it);while(sstep<SLAST&&sk.includes(sstep))sstep++}else{edit=null;step=1;save();if(salonSaved())return;toast('تم حفظ الصالون')}}
 else if(it){/* 26/12 (asked): as for the salon, saving a curtain, a table or another product finishes; what is missing is said once */const L=vsOn()||goNext.ok4?[]:issues(it);if(L.length){askDlg({title:'معلومات ناقصة',msg:itemTitle(it),html:`<ul class="miss">${L.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`,ok:'أكمل الآن',cancel:'لاحقاً'}).then(y=>{if(!y){goNext.ok4=1;try{goNext()}finally{goNext.ok4=0}}});return}edit=null;step=1;save();if(salonSaved())return;toast('تم الحفظ')}
 else if(vsOn()){vsGo(order.visit_);return}
 else if(step===1&&!order.items.length){toast('أضف منتجاً أولاً');return}
 else if(step<2){if(step===0)linkClient();step++}
 else{approveOrder();return}
 render()}

$('#tabbar').addEventListener('click',async e=>{const b=e.target.closest('[data-view]');if(!b)return;if(view==='staff'&&STV.sel&&stDirty()){e.stopImmediatePropagation();const v=b.dataset.view;stLeave(()=>{view=v;render()});return}if(b.dataset.view==='home'&&view==='home'){window.scrollTo({top:0,behavior:'smooth'});return}if(view==='client'&&!leaveClient(b.dataset.view))return;
 if(view==='new'&&b.dataset.view!=='new'&&settings.draftSave==='ask'&&hasContent(order)&&isDraft(order)&&!oWait(order)){const keep=await askDlg({title:'حفظ المسودة؟',msg:'الطلبية غير مكتملة. هل تحتفظ بها في المسودات؟',ok:'الاحتفاظ بالمسودة',cancel:'نقلها إلى سلة المحذوفات'});if(!keep&&await vsDelGate(order.id)){const id=order.id;persist(order,true);trashIt('o',id);order=blank();store('asalat-draft',order);edit=null;step=0;toast('نُقلت المسودة إلى سلة المحذوفات')}else toast('المسودة محفوظة')}view=b.dataset.view;if(view==='new'&&edit==null&&!order.items.length&&!order.client.name)step=0;render()});
$('#tabbar').addEventListener('click',e=>{if(e.target.closest('[data-view=find]'))fndGo()});
$('#app').addEventListener('input',e=>{const t=e.target,d=t.dataset;
 if(t.lang==='en'&&/[٠-٩۰-۹٫،]/.test(t.value)){const pos=t.selectionStart;t.value=t.value.replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[٫،]/g,'.');try{t.setSelectionRange(pos,pos)}catch(err){}}
 if(d.set){settings[d.set]=t.value;store('asalat-settings',settings);queueCompany();return}
 if(d.c){order.client[d.c]=t.value;save();return}
 if(t.hasAttribute('data-csearch')){const el=$('#cpick');if(el){el.innerHTML=pickList(t.value);icons()}return}
 if(t.hasAttribute('data-clsearch')){const el=$('#clist');if(el){el.innerHTML=clientRows(t.value);icons()}return}
 if(d.cf){if(cdraft){cdraft[d.cf]=t.value;cdirty=true}return}
 if(d.on){order[d.on]=t.value;save();return}
 if(d.mtitle){const m=allMedia(order).find(x=>x.id===d.mtitle);if(m){m.title=t.value;save();persist(order)}return}
 if(d.stf){const[k,i,f]=d.stf.split(':');staff[k][+i][f]=t.value;store('asalat-staff',staff);return}
 if(d.stcik){const[i,k]=d.stcik.split(':'),x=staff.depts[+i];if(x){x.cinfo=Object.assign({},x.cinfo||{},{[k]:t.checked});store('asalat-staff',staff)}return}
 if(d.stntk){const[i,k]=d.stntk.split(':'),w=staff.workers[+i];if(w){const off=new Set(Array.isArray(w.pushOff)?w.pushOff:[]);t.checked?off.delete(k):off.add(k);w.pushOff=[...off];store('asalat-staff',staff)}return}
 if(d.hsearch!=null){homeSearch(t.value);return}
 if(edit==null)return;const it=order.items[edit];
 if(d.wood){it.wood[d.wood]=t.value;if(d.wood!=='gap')fxBack(it,d.wood,t.value)}
 else if(d.corner){const[i,k]=d.corner.split(':');if(k==='s'){it.corners[i].a=t.value;it.corners[i].b=t.value}else it.corners[i][k]=t.value}
 else if(d.end)it.ends[d.end]=t.value;
 else if(d.dlen)(it.dlen=it.dlen||{})[d.dlen]=t.value;
 else if(d.mid){const[k,j,f]=d.mid.split(':');it.mids[k][+j][f]=t.value;const nt=document.getElementById('midn'+k+j);if(nt)nt.innerHTML=midNote(it,k,it.mids[k][+j])}
 else if(d.bk){const b=it.back=it.back||{},old=b[d.bk];b[d.bk]=t.value;if(d.bk==='t'&&b.ts)Object.keys(b.ts).forEach(k=>{if(b.ts[k]===old||b.ts[k]===''){b.ts[k]=t.value;const y=document.getElementById('bkts'+k);if(y)y.value=t.value}});const x=document.getElementById('bkinfo');if(x)x.innerHTML=bkInfo(it)}
 else if(d.bkts){const b=it.back=it.back||{};(b.ts=b.ts||{})[d.bkts]=t.value;const x=document.getElementById('bkinfo');if(x)x.innerHTML=bkInfo(it);const lb=document.querySelector('label[for="bkts'+d.bkts+'"]');if(lb){const df=num(t.value)&&num(t.value)!==num(b.t);lb.innerHTML='الجهة '+d.bkts+(df?'<span class="bkdf">مختلف</span>':'')}}
 else if(d.bpx){const[j,f]=d.bpx.split(':'),x=((it.back||{}).extra||[])[+j];if(x)x[f]=t.value}
 else if(d.cush){const[k,f]=d.cush.split(':');(it.cush[k]=it.cush[k]||{})[f]=t.value;if(f==='n'){delete it.cush[k].sd;delete it.cush[k].sde;delete it.cush[k].big;it.cush[k].man=1;const L0=cushLenOf(it,k);if(L0!=null)it.cush[k].at=L0;const ch=document.querySelector(`#cseg${k} .cchg`);if(ch)ch.remove()}document.querySelectorAll(`[data-opt^="${k}:"]`).forEach(b=>{const[,n,s]=b.dataset.opt.split(':');b.setAttribute('aria-pressed',Math.round(num(it.cush[k].n))===+n&&!+s)});t.classList.toggle('on',!!Math.round(num(t.value)));const cs=document.getElementById('cseg'+k);if(cs&&num(t.value))cs.classList.remove('bad');if(cs){const n=Math.round(num(t.value)),g=Object.values(calc(it)).flatMap(o=>o.segs||[]).find(g=>g.key===k);let l=cs.querySelector('.cmanl');if(g&&n){if(!l){l=document.createElement('div');l.className='cmanl';t.after(l)}cs.querySelectorAll(':scope > .cbad').forEach(x=>x.remove());const w=rc(g.len/n),bad=w<CUSH_MIN2||w>CUSH_X;cs.classList.toggle('bad',bad);l.innerHTML=`كل مخدة <bdi dir="ltr">${f1(w)} cm</bdi>${bad?'':w<CUSH_MIN||w>CUSH_MAX?' · <span style="color:var(--warn,#b45309)">خارج المعتاد</span>':''}`+(bad?`<div class="cbad">مقاس المخدة ${f1(w)} cm ${w<CUSH_MIN2?'أقل من الحد الأدنى 75':'أكبر من الحد الأقصى 100'}. غيّر العدد أو اختر من الاقتراحات.</div>`:'')}else{if(l)l.remove();cs.classList.remove('bad');cs.querySelectorAll(':scope > .cbad').forEach(x=>x.remove())}}}
 else if(d.fab!=null){ensureC(it);it.fabrics[+d.fab]=t.value}
 else if(d.fcode!=null){ensureC(it);it.fcode[+d.fcode]=t.value}
 else if(d.lgap!=null){ensureC(it);it.lgap[+d.lgap]=t.value}
 else if(d.cs){it.cs=it.cs||{};it.cs[d.cs]=t.value}
 else if(d.f)it[d.f]=t.value;
 soft()});
$('#app').addEventListener('focusin',e=>{const r=e.target.closest('[data-csel]');if(r&&selC!==+r.dataset.csel){selC=+r.dataset.csel;document.querySelectorAll('.crow').forEach(x=>x.classList.toggle('on',x===r));const sv=document.querySelector('svg[data-hi^="c"]');if(sv){sv.dataset.hi='c'+selC;drawAll()}}});
function bkToggle(it,k){const b=it.back=it.back||{},s=new Set(b.sides||[]);s.has(k)?s.delete(k):s.add(k);b.sides=sidesOf(it).filter(x=>s.has(x));if(b.t==null||b.t==='')b.t=settings.backT||'4';if(b.h==null||b.h==='')b.h=settings.backH||'78';save();render(true)}
$('#app').addEventListener('click',async e=>{const row=e.target.closest('.crow');if(row&&!e.target.closest('button,input')){selC=+row.dataset.csel;render(true);return}{const es=e.target.closest('[data-esel]');if(es){selE=es.dataset.esel;render(true);return}}{const bs=e.target.closest('svg [data-bside]');if(bs&&edit!=null&&order.items[edit]){bkToggle(order.items[edit],bs.dataset.bside);return}}const b=e.target.closest('button,a');if(!b)return;const d=b.dataset,it=edit!=null?order.items[edit]:null;
 if(d.prev!=null)goPrev();
 else if(d.next!=null)goNext();
 else if(d.fixnext!=null&&FIX)fixNext(false);
 else if(d.fixskip!=null&&FIX)fixNext(true);
 else if(d.fixx!=null&&FIX)fixEnd(false);
 else if(d.view){if(view==='client'&&!leaveClient(d.view))return;view=d.view;render()}
 else if(d.cprof){const c=clients.find(x=>x.id===d.cprof);if(c){CLF=view==='find'?'find':'clients';openClient(c);view='client';render()}}
 else if(d.pick){const c=clients.find(x=>x.id===d.pick);if(c){order.clientId=c.id;order.client=snap(c);save();render(true)}}
 else if(d.unlink!=null){order.clientId=null;order.client={nick:'',name:'',phone:'',emirate:''};save();render(true)}
 else if(d.addclient!=null){const c=newClient({});cdraft=c;cdirty=false;cedit=true;curClient=c.id;view='client';render();setTimeout(()=>{const el=$('#cfnick');if(el)el.focus()},50)}
 else if(d.neworder){const c=clients.find(x=>x.id===d.neworder);if(c){if(hasContent(order))persist(order,true);order=blank();order.clientId=c.id;order.client=snap(c);step=1;edit=null;view='new';save();render();toast('طلبية جديدة لـ '+dn(c))}}
 else if(d.saveclient){commitClient();view='client';render()}
 else if(d.editclient!=null){const c=clients.find(x=>x.id===curClient);if(c){cdraft=JSON.parse(JSON.stringify(c));cdirty=false;cedit=true;render()}}
 else if(d.canceledit!=null){if(cdirty){pendingView='client';$('#dlg').hidden=false;return}const isNew=!clients.find(x=>x.id===curClient);cdraft=null;cedit=false;view=isNew?'clients':'client';render()}
 else if(d.delclient){trashIt('c',d.delclient);view='clients';render();toast('نُقل الزبون إلى سلة المحذوفات')}
 else if(d.jump!=null){const j=+d.jump;if(it&&it.type==='salon'){if(!it.shape&&j>0){toast('اختر الشكل أولاً');return}sstep=j}else if(!it){if(j>0&&!order.items.length&&j===2){toast('أضف منتجاً أولاً');return}step=j;adding=false;pickT=null}render()}
 else if(d.additem!=null){pickT=null;adding=true;render()}
 else if(d.ptile){pickT=pickT===d.ptile?null:d.ptile;render(true)}
 else if(d.add){order.items.push(d.add==='salon'?newSalon():d.add==='curtain'?newCurtain():newSimple(d.add));edit=order.items.length-1;sstep=0;tab='wood';save();render()}
 else if(d.edit!=null){edit=+d.edit;sstep=order.items[edit].shape?SLAST:0;tab='wood';render()}
 else if(d.shape){const sh=d.shape;if(it.shape!==sh){it.shape=sh;it.corners=[];it.ends={};ensure(it)}save();render(true)} /* decision of 11/12: choosing the shape only selects it; «التالي» moves on */
 else if(d.pn){it.pn=+d.pn;it.ends={};ensure(it);save();sstep=2;render()}
 else if(d.wclr!=null){it.color=d.wclr;save();render(true)}
 else if(d.gvar){if(cjoin(it)!==d.gvar){it.cjoin=d.gvar;it.ends={};ensure(it)}save();sstep=2;render()}
 else if(d.cshape){it.cshape=d.cshape;save();render(true)}
 else if(d.cpn){it.cpn=+d.cpn;save();render(true)}
 else if(d.cjoin){if(it.cjoin!==d.cjoin){it.cjoin=d.cjoin;it.ends={};ensure(it)}save();render(true)}
 else if(d.ctype){const[i,k]=d.ctype.split(':');it.corners[i].type=k;if(k==='tri'||k==='cushion'){it.corners[i].a='100';it.corners[i].b='100'}save();render(true)}
 else if(d.tab){tab=d.tab;render(true)}
 else if(d.over){const[i,k]=d.over.split(':');it.corners[i].over=k;selC=+i;save();render(true)}
 else if(d.opt){const[k,n,s,e]=d.opt.split(':');const g0=Object.values(calc(it)).flatMap(o=>o.segs||[]).find(g=>g.key===k);it.cush[k]=!g0?(+s?{n,sd:+s}:{n}):cushOn(g0,{n:+n,s:+s||0,e:+e||0})?{}:cushPut(g0,n,+s||0,e);save();render(true)}
 else if(d.mount){it.mount=d.mount;save();render(true)}
 else if(d.layers){it.layers=d.layers;save();render(true)}
 else if(d.hw){it.hw=d.hw;save();render(true)}
 else if(d.lend){const[j,k]=d.lend.split(':');ensureC(it);it.lend[+j]=k;if(k==='floor'&&!it.lgap[+j])it.lgap[+j]='1';save();render(true)}
 else if(d.ldir){const[j,k]=d.ldir.split(':');ensureC(it);it.ldir[+j]=k;save();render(true)}
 else if(d.csplit){const[j,k]=d.csplit.split(':');cSplits(it)[+j]=k;save();render(true)}
 else if(d.eshape){const[e,v]=d.eshape.split(':');it.eshape=it.eshape||{};it.eshape[e]=it.eshape[e]===v?'':v;const am=it.eshape[e]&&abModel(v);if(am&&am.w)it.ends[e]=String(am.w);save();render(true)}
 else if(d.etype){const[e,v]=d.etype.split(':');it.etype[e]=v;if(v==='box')it.ends[e]=settings.box||'40';if(v==='arm')it.ends[e]=settings.arm;if(v==='decor'){(it.dafter=it.dafter||{})[e]=it.dafter[e]||'none';it.dlen=it.dlen||{}}save();render(true)}
 else if(d.dafter){const[e,v]=d.dafter.split(':');(it.dafter=it.dafter||{})[e]=v;if(v==='box')it.ends[e]=settings.box||'40';if(v==='arm')it.ends[e]=settings.arm;save();render(true)}
 else if(d.bstyle){const[e,v]=d.bstyle.split(':');(it.bstyle=it.bstyle||{})[e]=v;const bm=abModel(v);if(bm&&bm.w)it.ends[e]=String(bm.w);save();render(true)}
 else if(d.mbs){const[k,j,v]=d.mbs.split(':');const m=it.mids[k][+j];m.style=v;const bm=abModel(v);if(bm&&bm.w&&m.t!=='col')m[m.t==='dec'?'aw':'w']=String(bm.w);save();render(true)}
 else if(d.mset){const[k,j,f,v]=d.mset.split(':'),m=it.mids[k][+j];m[f]=v;if(f==='ar'){const a=v==='arm'?midArm(it):{style:'',aw:settings.box||'40'};Object.assign(m,a)}save();render(true)}
 else if(d.midcol){const k=d.midcol,L=it.mids[k]||[],i=L.findIndex(m=>m.t==='col');if(i>=0)L.splice(i,1);else midAdd(it,k,{t:'col',pos:'',w:'40',out:'20',h:'45',style:''});save();render(true)}
 else if(d.adddec){midAdd(it,d.adddec,{t:'dec',pos:'',w:'60',sd:'b',ar:'arm',...midArm(it)});save();render(true)}
 else if(d.bside)bkToggle(it,d.bside);
 else if(d.bkdiff!=null){const b=it.back=it.back||{};b.diff=!b.diff;if(b.diff){b.ts=b.ts||{};(b.sides||[]).forEach(k=>{if(b.ts[k]==null||b.ts[k]==='')b.ts[k]=b.t})}save();render(true)}
 else if(d.bpadd!=null){const b=it.back=it.back||{};(b.extra=b.extra||[]).push({len:'',h:b.h||settings.backH||'78',t:b.t||settings.backT||'4',n:'1',note:''});save();render(true)}
 else if(d.bpdel!=null){const b=it.back||{};(b.extra||[]).splice(+d.bpdel,1);save();render(true)}
 else if(d.addmid){(it.mids[d.addmid]=it.mids[d.addmid]||[]).push({pos:'',w:settings.box||'40'});save();render(true)}
 else if(d.delmid){const[k,j]=d.delmid.split(':');it.mids[k].splice(+j,1);save();render(true)}
 else if(d.delitem!=null){const gone=order.items[edit];if(!(await askDlg({title:'حذف المنتج؟',msg:itemTitle(gone)+' مع مقاساته وتسجيلاته. بقية المنتجات لا تتأثر.',ok:'حذف',danger:1})))return;(gone&&gone.media||[]).forEach(m=>dropMedia(m));order.items.splice(edit,1);edit=null;step=1;save();render();toast('تم الحذف')}
 else if(d.pdf!=null){if(!order.items.length){toast('أضف منتجاً أولاً');return}openSheet(order,d.pdf===''?null:+d.pdf)}
 else if(d.copy!=null){try{await navigator.clipboard.writeText(text());toast('تم نسخ النص')}catch(err){toast('تعذّر النسخ، استعمل زر واتساب')}}
 else if(d.open){const a=document.activeElement;if(a&&a.blur)a.blur();goOrder(d.open)}
 else if(d.editorder){const o=orders.find(x=>x.id===d.editorder);if(o){if(order.id!==o.id&&hasContent(order))persist(order,true);order=JSON.parse(JSON.stringify(o));edit=null;step=1;view='new';store('asalat-draft',order);render();toast('وضع التعديل')}}
 else if(d.delorder){if(!(await vsDelGate(d.delorder)))return;trashIt('o',d.delorder);view='orders';render();toast('نُقلت الطلبية إلى سلة المحذوفات')}});
let delId=null,delKind='o',menuId=null;
function openMenu(id){menuId=id;const o=orders.find(x=>x.id===id);$('#osht').textContent='خيارات الطلبية'+(o&&o.no?' '+oNo(o):'');{const ar=$('#osheet [data-om=arc]'),un=$('#osheet [data-om=unarc]');if(ar)ar.hidden=!(typeof arcCan==='function'&&arcCan(o)&&!oArc(o));if(un)un.hidden=!(o&&oArc(o)&&CANW());['edit','del'].forEach(k=>{const x=$(`#osheet [data-om=${k}]`);if(x)x.hidden=oLocked(o)})}$('#osheet').hidden=false;icons();setTimeout(()=>{const b=document.querySelector('#osheet .opt');b&&b.focus()},30)}
function closeMenu(){$('#osheet').hidden=true}
function editOrder(id){const o=orders.find(x=>x.id===id);if(!o)return;if(oLocked(o))return lkSay();ntSnap(o);if(order.id!==o.id&&hasContent(order))persist(order,true);order=JSON.parse(JSON.stringify(o));edit=null;step=1;view='new';store('asalat-draft',order);render();FIX||toast('وضع التعديل')}
async function shareOrder(id){const o=orders.find(x=>x.id===id);if(!o)return;const t=(o.no?'رقم '+oNo(o)+'\n':'')+text(o);
 if(navigator.share){try{await navigator.share({title:'طلبية '+dn(o.client),text:t});return}catch(e){if(e&&e.name==='AbortError')return}}
 const ph=waNum(o.client.phone);window.open('https://wa.me/'+(ph||'')+'?text='+encodeURIComponent(t),'_blank','noopener')}
function resumeLast(){const d=orders.filter(o=>isDraft(o)&&!oWait(o)).sort((a,b)=>(b.ts||0)-(a.ts||0))[0];if(!d)return;if(order.id!==d.id){if(hasContent(order))persist(order,true);order=JSON.parse(JSON.stringify(d))}
 const r=order.resume||{};step=Math.min(2,Math.max(0,+r.step||0));edit=r.edit!=null&&order.items[r.edit]?+r.edit:null;sstep=edit!=null?(r.sv===7?(+r.sstep||0):(v6=>v6>=11?v6+1:v6)(r.sv===6?(+r.sstep||0):(v5=>({7:10,8:7,9:8,10:9})[v5]??v5)(r.sv===5?(+r.sstep||0):(v4=>v4>=9?v4+1:v4)(r.sv===4?(+r.sstep||0):(v3=>v3>=2?v3+1:v3)(r.sv===3?(+r.sstep||0):r.sv===2?((+r.sstep||0)>=6?(+r.sstep)+1:(+r.sstep||0)):(+r.sstep===4?9:+r.sstep===3?({wood:3,corners:4,arms:5,mat:7}[r.tab]||3):(+r.sstep||0))))))):0;tab=r.tab||'wood';view='new';store('asalat-draft',order);render()}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#osheet').hidden)closeMenu();if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('.ocard[data-open]')){e.preventDefault();e.target.click()}});
document.addEventListener('click',e=>{const t=e.target;
 const om=t.closest('[data-om]');if(om){const a=om.dataset.om,id=menuId;closeMenu();if(a==='arc'){arcAsk(id);return}if(a==='unarc'){arcSet(id,false);render(true);toast('أُلغيت الأرشفة');return}if(a==='edit')editOrder(id);else if(a==='share')shareOrder(id);else if(a==='del'){const o=orders.find(x=>x.id===id);if(oLocked(o))return lkSay();if(vsOf(id).length){vsDelGo2(id);return}delId=id;delKind='ot';$('#dlg2t').textContent='حذف الطلبية؟';$('#dlg2m').textContent=`طلبية ${o?dn(o.client):''} ستنتقل إلى سلة المحذوفات، ويمكن استرجاعها من هناك.`;$('#dlg2').hidden=false}return}
 if(t.id==='osheet'){closeMenu();return}
 const km=t.closest('[data-omenu]');if(km){e.stopPropagation();openMenu(km.dataset.omenu);return}
 const card=t.closest('.ocard[data-open]');if(card&&!t.closest('button:not(.ocard)')){const a=document.activeElement;if(a&&a.blur)a.blur();goOrder(card.dataset.open);return}
 const sp=t.closest('[data-tpl],[data-tpok],[data-tpx],[data-tpreset],[data-tpdemo],[data-mto],[data-mzoom],[data-mmenu],[data-mmt],[data-mmsave],[data-mmdel],[data-mmx],[data-asok],[data-asx],[data-shgo],[data-shsave],[data-shshare],[data-shclose],[data-sheet],[data-shrev],[data-shnew],[data-stadd],[data-stdel],[data-stsave],[data-stcol],[data-stnt],[data-stci]');
 if(sp){const d=sp.dataset;
  if(d.tpl!=null){openTpl(+d.tpl)}
  else if(d.tpok!=null){const dp=staff.depts[TP.i];const order0=SECS.map(x=>x[1]);dp.sec=order0.filter(k=>TP.sec.includes(k));store('asalat-staff',staff);$('#tpsheet').hidden=true;TP=null;saveStaff();render(true)}
  else if(d.tpx!=null){$('#tpsheet').hidden=true;TP=null}
  else if(d.tpreset!=null){TP.sec=TPLS[tplGuess(staff.depts[TP.i].name||'')].slice();drawTpl()}
  else if(d.tpdemo!=null)tplDemo(sp);
  /* decision of 11/12: photos are small squares beside their details; a tap shows the whole picture */
  else if(d.mzoom){const im=sp.querySelector('img');if(!im||!im.src)return;const z=document.createElement('div');z.className='mzoom';z.setAttribute('role','dialog');z.setAttribute('aria-label','الصورة');z.innerHTML=`<img alt=""><button class="btn" data-mzx>إغلاق</button>`;z.querySelector('img').src=im.src;z.querySelector('img').alt=im.alt;document.body.appendChild(z);const close=()=>{z.remove();document.removeEventListener('keydown',k)},k=e=>{if(e.key==='Escape')close()};z.addEventListener('click',e=>{if(e.target===z||e.target.closest('[data-mzx]'))close()});document.addEventListener('keydown',k);z.querySelector('button').focus()}
  else if(d.mmenu){const H=mHost(d.mmenu),m=allMedia(H).find(x=>x.id===d.mmenu);if(!m)return;const nm=m.kind==='image'?'الصورة':m.kind==='audio'?'الملاحظة الصوتية':'الفيديو';
   $('#mmbox').innerHTML=`<h3 id="mmt">خيارات ${nm}</h3><button class="opt" data-mmt="${m.id}"><i data-lucide="pencil"></i>تغيير العنوان</button><button class="opt danger" data-mmdel="${m.id}"><i data-lucide="trash-2"></i>حذف</button><button class="opt" data-mmx><i data-lucide="x"></i>إغلاق</button>`;$('#mmsheet').hidden=false;icons();setTimeout(()=>{const b=document.querySelector('#mmbox .opt');b&&b.focus()},30)}
  else if(d.mmt){const m=allMedia(mHost(d.mmt)).find(x=>x.id===d.mmt);if(!m)return;$('#mmbox').innerHTML=`<h3 id="mmt">عنوان ${m.kind==='image'?'الصورة':'التسجيل'}</h3><div class="shb"><input id="mmin" value="${esc(m.title||'')}" placeholder="عنوان (اختياري)" aria-label="العنوان"></div><div class="row" style="margin:12px 16px 0"><button class="btn main" data-mmsave="${m.id}">حفظ</button><button class="btn" data-mmx>إلغاء</button></div>`;const i=$('#mmin');i&&i.focus()}
  else if(d.mmsave){const H=mHost(d.mmsave),m=allMedia(H).find(x=>x.id===d.mmsave);if(m){m.title=($('#mmin').value||'').trim();mCommit(H)}$('#mmsheet').hidden=true;render(true)}
  else if(d.mmdel){const m=allMedia(mHost(d.mmdel)).find(x=>x.id===d.mmdel);$('#mmsheet').hidden=true;delId=d.mmdel;delKind='m';$('#dlg2t').textContent=m&&m.kind==='image'?'حذف الصورة؟':'حذف التسجيل؟';$('#dlg2m').textContent=m&&!mDone(m)?'لم يكتمل رفعها بعد. ستُحذف من هذا الهاتف ويتوقف رفعها.':'ستُحذف من الطلبية ومن جميع الأجهزة ولا يمكن استرجاعها.';$('#dlg2').hidden=false}
  else if(d.mmx!=null){$('#mmsheet').hidden=true}
  else if(d.asok!=null){const H=mHost(asgId),m=allMedia(H).find(x=>x.id===asgId);if(m){m.to=[...document.querySelectorAll('#asbody input:checked')].map(x=>x.value);if(!m.to.length)m.to=['all'];mCommit(H)}$('#asheet').hidden=true;render(true)}
  else if(d.asx!=null){$('#asheet').hidden=true}
  else if(d.shgo!=null)shGo(sp);
  else if(d.shsave)shSave(+d.shsave);
  else if(d.shshare!=null)shShare(sp);
  else if(d.shclose!=null){$('#shsheet').hidden=true;SH=null}
  else if(d.sheet){const[oid,ix]=d.sheet.split(':');const o=orders.find(x=>x.id===oid);if(o)openSheet(JSON.parse(JSON.stringify(o)),ix===''?null:+ix)}
  else if(d.shrev||d.shnew){const[oid,sid]=(d.shrev||d.shnew).split(':');const o=JSON.parse(JSON.stringify(orders.find(x=>x.id===oid)||{}));if(!o.id)return;(async()=>{const old=(o.shares||[]).find(x=>x.sid===sid);if(!await revokeShare(o,sid))return;if(d.shnew&&old){const i=o.items.findIndex(it=>it.uid===old.item);if(i>=0)await ensureShare(o,i,old.aud)}saveOrderObj(o);render(true);toast(d.shnew?'تم إصدار رابط ورمز جديدين':'تم إيقاف الرابط')})()}
  else if(d.stci!=null){STCI=STCI===+d.stci?null:+d.stci;render(true)}
  else if(d.stnt!=null){STNT=STNT===+d.stnt?null:+d.stnt;render(true)}
  else if(d.stcol!=null){const w=staff.workers[+d.stcol];if(w){w.collect=!w.collect;store('asalat-staff',staff);render(true)}}
  else if(d.stadd){staff[d.stadd].push(d.stadd==='depts'?{id:rid(8),name:''}:{id:rid(8),name:'',dept:''});store('asalat-staff',staff);render(true)}
  else if(d.stdel&&d.stdel.startsWith('workers:')){const w=staff.workers[+d.stdel.split(':')[1]];if(!w)return;askDlg({title:`حذف ${w.name||'العامل'} وحسابه؟`,msg:'يختفي من القائمة ولا يستطيع الدخول. لا تُحذف الطلبيات ولا المراحل. يمكن استرجاعه من «الحسابات المحذوفة».',ok:'حذف',cancel:'رجوع',danger:1}).then(async y=>{if(!y)return;
   try{await AUTH.removeWorker(w.id);await stReloadStaff();toast('حُذف '+(w.name||''));STV.sel=null;STV.orig=null}catch(er){toast(stAccErr(er))}render(true)})}
  else if(d.stdel){const[k,i]=d.stdel.split(':');askDlg(k==='workers'?{title:'حذف العامل؟',msg:`${(staff.workers[+i]||{}).name||'هذا العامل'} سيُحذف من القائمة. اضغط «حفظ الأقسام والعمال» لتأكيد الحذف.`,ok:'حذف',danger:1}:{title:'حذف القسم؟',msg:`${(staff.depts[+i]||{}).name||'هذا القسم'} سيُحذف من القائمة. اضغط «حفظ الأقسام والعمال» لتأكيد الحذف.`,ok:'حذف',danger:1}).then(y=>{if(!y)return;staff[k].splice(+i,1);stQuiet();render(true)})}
  else if(d.stsave!=null){staff.depts=staff.depts.filter(x=>x.name.trim());staff.workers=staff.workers.filter(x=>x.name.trim());saveStaff();render(true)}
  return}
 const cfb=t.closest('[data-conf]');if(cfb){const[k,ch]=cfb.dataset.conf.split('|');resolveConflict(k,ch);return}
 const b=t.closest('[data-hsum],[data-drafts],[data-allorders],[data-resume],[data-refresh],[data-rec],[data-mdel],[data-fsz]');if(!b)return;const d=b.dataset;
 if(d.hsum){const k=d.hsum;if(k==='new'||k==='ready'){ofilt=k;view='orders'}else{FF.chip=k;view='follows'}render()}
 else if(d.drafts!=null){ofilt='draft';view='orders';render()}
 else if(d.allorders!=null){ofilt='all';OF.grp='all';view='orders';render()}
 else if(d.resume!=null)resumeLast();
 else if(d.refresh!=null)doRefresh();
 else if(d.rec){const sl=rec&&d.rec==='audio'?undefined:mslFrom(d);if(sl===null)return;if(d.rec==='audio')startAudio(d.tgt,sl);else pickFile(d.rec,d.tgt,sl)}
 else if(d.mdel){const m=allMedia(order).find(x=>x.id===d.mdel);delId=d.mdel;delKind='m';$('#dlg2t').textContent='حذف التسجيل؟';$('#dlg2m').textContent=(m&&m.kind==='audio'?'الملاحظة الصوتية':'الفيديو')+' سيُحذف نهائياً ولا يمكن استرجاعه.';$('#dlg2').hidden=false}
 else if(d.fsz){prefs.font=d.fsz;savePrefs();applyFont();render(true)}});
function setStatus(id,st){setOrderStatus(id,st==='canceled'?'canceled':'reactivate')}
document.addEventListener('click',e=>{const sg=e.target.closest('[data-stage],[data-ofilt]');if(sg){e.stopPropagation();if(sg.dataset.ofilt){ofilt=sg.dataset.ofilt;render(true)}else{const[i,k]=sg.dataset.stage.split(':');setStage(i,k)}return}const b=e.target.closest('[data-cancelo],[data-restore],[data-askdel],[data-askdelc],[data-untrash],[data-purge]');if(!b)return;e.stopPropagation();const d=b.dataset;
 if(d.cancelo)setStatus(d.cancelo,'canceled');else if(d.restore)setStatus(d.restore,'saved');else if(d.askdelc){trashIt('c',d.askdelc);render(true);toast('نُقل الزبون إلى سلة المحذوفات')}else if(d.askdel){vsDelGo2(d.askdel)}else if(d.untrash){const[k,id]=d.untrash.split(':');untrash(k,id);render(true);toast('تم الاسترجاع')}else if(d.purge){needAdmin().then(ok=>{if(!ok)return;const[k,id]=d.purge.split(':');delId=id;delKind=k;const x=trash[k].find(y=>y.id===id);$('#dlg2t').textContent='حذف نهائي؟';$('#dlg2m').textContent=`${k==='o'?'طلبية':'ملف'} ${x?dn(k==='o'?x.client:x):''} سيُحذف نهائياً ولا يمكن استرجاعه.`;$('#dlg2').hidden=false})}},true);
$('#dlg2').addEventListener('click',e=>{const b=e.target.closest('[data-dlg2]');if(!b)return;$('#dlg2').hidden=true;if(b.dataset.dlg2==='yes'&&delId&&delKind==='ot'){trashIt('o',delId);render(true);toast('نُقلت الطلبية إلى سلة المحذوفات')}
 else if(b.dataset.dlg2==='yes'&&delId&&delKind==='m'){const H=mHost(delId),m=allMedia(H).find(x=>x.id===delId);[H,...(H.items||[])].forEach(t=>{if(t.media)t.media=t.media.filter(x=>x.id!==delId)});if(m)dropMedia(m);mCommit(H);render(true);toast('تم حذف التسجيل')}
 else if(b.dataset.dlg2==='yes'&&delId){hardDel(delKind,delId);render(true);toast('تم الحذف نهائياً')}delId=null});
(()=>{let sw=null,x0=0,y0=0,base=0,dx=0,mode=null,moved=false,W=170;const close=except=>document.querySelectorAll('.sw.open').forEach(el=>{if(el!==except){el.classList.remove('open');el.firstElementChild.nextElementSibling.style.transform=''}});
 document.addEventListener('pointerdown',e=>{const it=e.target.closest('.sw>.item');if(!it){if(!e.target.closest('.sw .acts'))close();return}sw=it.parentElement;W=sw.querySelector('.acts').offsetWidth||170;close(sw);x0=e.clientX;y0=e.clientY;base=sw.classList.contains('open')?-W:0;dx=0;mode=null;moved=false});
 document.addEventListener('pointermove',e=>{if(!sw)return;const mx=e.clientX-x0,my=e.clientY-y0;if(!mode){if(Math.abs(mx)>8&&Math.abs(mx)>Math.abs(my))mode='h';else if(Math.abs(my)>8){mode='v';sw=null;return}else return}dx=Math.max(-W-20,Math.min(0,base+mx));moved=true;sw.classList.add('drag');sw.querySelector('.item').style.transform=`translateX(${dx}px)`});
 const end=()=>{if(!sw)return;sw.classList.remove('drag');const it=sw.querySelector('.item');if(moved){const op=dx<-W/2;sw.classList.toggle('open',op);it.style.transform=op?`translateX(${-W}px)`:''}else if(base){sw.classList.remove('open');it.style.transform=''}sw=null};
 document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end);
 document.addEventListener('click',e=>{if(moved&&e.target.closest('.sw>.item')){e.stopPropagation();e.preventDefault();moved=false}},true)})();
$('#dlg').addEventListener('click',e=>{const b=e.target.closest('[data-dlg]');if(!b)return;const a=b.dataset.dlg;$('#dlg').hidden=true;
 if(a==='cancel'){pendingView=null;return}
 if(a==='save')commitClient();else{cdraft=null;cdirty=false;cedit=false;toast('لم تُحفظ التغييرات')}
 let to=pendingView||'clients';pendingView=null;if(to==='client'&&!clients.find(x=>x.id===curClient))to='clients';view=to;if(view==='new'&&edit==null&&!order.items.length&&!order.client.name)step=0;render()});
const ro=new ResizeObserver(()=>{drawAll();if(view==='order')fitPages()});ro.observe(document.body);
window.__ev=c=>eval(c);
