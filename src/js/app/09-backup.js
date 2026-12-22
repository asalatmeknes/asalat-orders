/* ---------------- backup ---------------- */
let bkIdx=load('asalat-bkindex',{list:[],pinned:null,lastOk:0,lastErr:null});const bkIndex=()=>bkIdx;const KEEPBK=3,SAFEDAYS=30;/* V6-D02: safety copies are kept apart from the 3: 30 days, newest always kept (decision of 08/12) */
function bkKeep(list,pinned){const per=list.filter(x=>x.kind!=='safety'&&x.id!==pinned).slice(0,KEEPBK),saf=list.filter(x=>x.kind==='safety'&&x.id!==pinned),now=Date.now(),keep=new Set(per.map(x=>x.id));saf.forEach((x,i)=>{if(i===0||now-x.at<SAFEDAYS*864e5)keep.add(x.id)});if(pinned)keep.add(pinned);return keep}let bkBusy=false,bkKeyC=null;
function subBackups(){if(!DB||subBackups.on)return;subBackups.on=1;try{DB.doc('meta/backups').onSnapshot(s=>{if(s.exists){const d=s.data()||{};bkIdx={list:Array.isArray(d.list)?d.list:[],pinned:d.pinned||null,lastOk:d.lastOk||0,lastErr:d.lastErr||null};store('asalat-bkindex',bkIdx);if(['backup','more'].includes(view)&&!bkBusy)render(true)}},()=>{})}catch(e){}}
const bkHeld=()=>new Set(bkIdx.list.flatMap(e=>e.media||[]));
async function sha256(u){return[...new Uint8Array(await crypto.subtle.digest('SHA-256',u))].map(b=>b.toString(16).padStart(2,'0')).join('')}
async function bkKey(){if(bkKeyC)return bkKeyC;const ref=DB.doc('meta/bkkey'),s=await ref.get();let k=s.exists&&s.data().k;if(!k){k=b64e(crypto.getRandomValues(new Uint8Array(32)));await ref.set({k,at:Date.now()})}bkKeyC=await crypto.subtle.importKey('raw',b64d(k),'AES-GCM',false,['encrypt','decrypt']);return bkKeyC}
async function bkSaveIdx(f){const ref=DB.doc('meta/backups');let ls=null;try{for(let t=0;t<5&&!(ls&&ls.acquired);t++){ls=await ref.acquire({holder:DEV,ttlMs:4000});if(!(ls&&ls.acquired))await sleep(500)}}catch(e){}
 const s=await ref.get(),cur=s.exists?s.data():{list:[],pinned:null};const nx=f({list:Array.isArray(cur.list)?cur.list:[],pinned:cur.pinned||null,lastOk:cur.lastOk||0,lastErr:cur.lastErr||null});await ref.set(JSON.parse(JSON.stringify(nx)));bkIdx=nx;store('asalat-bkindex',bkIdx);return nx}
function mediaRefs(){const ids=[];[...clients,...trash.c].forEach(c=>(c.files||[]).forEach(f=>ids.push(...(f.parts||[]))));[...orders,...trash.o].forEach(o=>allMedia(o).forEach(m=>ids.push(...(m.parts||[]),...(m.asset?[m.asset]:[]))));return[...new Set(ids)]}
async function bkMake(kind,reason){if(!DB||!ASSETS||!navigator.onLine)throw Object.assign(new Error('offline'),{code:'offline'});bkBusy=true;updSync();
 try{await arcWait();await flushWrites();const snap=appSnapshot(true),json=enc8(JSON.stringify(snap)),sha=await sha256(json),z=await deflateRaw(json),plain=z||json,key=await bkKey(),iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=b64e(new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,plain))),id='bk'+Date.now().toString(36)+rid(4),CH=12*1024*1024,n=Math.max(1,Math.ceil(ct.length/CH)),parts=[];
  for(let i=0;i<n;i++){const r=await ASSETS.upload(new Blob([JSON.stringify({kind:'asalat-backup',v:1,id,part:i,parts:n,iv:b64e(iv),z:!!z,data:ct.slice(i*CH,(i+1)*CH)})],{type:'application/json'}));parts.push(r.id)}
  const e={id,at:Date.now(),kind,reason:reason||'',size:ct.length,parts,sha,app:APPV,counts:{orders:snap.orders.length,trash:snap.trashOrders.length,clients:snap.clients.length,follows:(snap.follows||[]).length},media:mediaRefs(),by:DEV};
  e.verified=await bkVerify(e).then(()=>Date.now()).catch(()=>0);if(!e.verified)throw Object.assign(new Error('verify'),{code:'verify'});
  let drop=[];await bkSaveIdx(ix=>{const list=[e,...ix.list.filter(x=>x.id!==e.id)],keep=bkKeep(list,ix.pinned);drop=list.filter(x=>!keep.has(x.id));return{...ix,list:list.filter(x=>keep.has(x.id)),lastOk:e.at,lastErr:null}});
  for(const x of drop)for(const p of x.parts||[])try{await ASSETS.delete(p)}catch(er){}cleanOrphans();return e}
 catch(err){const msg=err&&err.code==='offline'?'لا يوجد اتصال':err&&err.code==='archive'?'لم يكتمل تحميل الأرشيف':err&&err.code==='verify'?'فشل التحقق من النسخة':'تعذّر رفع النسخة';try{await bkSaveIdx(ix=>({...ix,lastErr:{at:Date.now(),msg,kind}}))}catch(e2){bkIdx.lastErr={at:Date.now(),msg,kind};store('asalat-bkindex',bkIdx)}
  if((settings.notif||{}).backup!==false)toast('فشل النسخ الاحتياطي: '+msg);if(!(err&&err.code==='offline'))fCall('notify_me',{p_kind:'backup',p_text:msg,p_eid:null},null,null);throw err}finally{bkBusy=false;updSync();if(['backup','more','home'].includes(view))render(true)}}
async function bkLoad(e){const chunks=[];let iv,z;for(const id of e.parts){const j=await(await assetFetch(id)).json();if(j.kind!=='asalat-backup'||j.id!==e.id)throw new Error('pkg');iv=j.iv;z=j.z;chunks[j.part]=j.data}
 const pl=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(iv)},await bkKey(),b64d(chunks.join(''))));const json=z?await inflateRaw(pl):pl;if(await sha256(json)!==e.sha)throw new Error('sha');const d=JSON.parse(dec8(json));if(!validApp(d))throw new Error('app');return d}
const bkVerify=e=>bkLoad(e);
async function bkRestore(id){if(!(await needAdmin()))return;const e=bkIdx.list.find(x=>x.id===id);if(!e)return;
 if(!(await askDlg({title:'استرجاع هذه النسخة؟',msg:`ستعود كل بيانات التطبيق إلى حالتها في ${fmtDay(e.at)} ${new Date(e.at).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}. قبل ذلك تُنشأ نسخة أمان من الوضع الحالي لتتمكن من الرجوع.`,ok:'استرجاع',danger:1})))return;
 toast('جارٍ إنشاء نسخة أمان…');try{await bkMake('safety','قبل الاسترجاع')}catch(er){toast('تعذّر إنشاء نسخة الأمان، لم يُسترجع شيء');return}
 let d;try{d=await bkLoad(e)}catch(er){toast('النسخة تالفة أو لا يمكن فتحها، لم يُسترجع شيء');return}
 bkBusy=true;try{const put=async(col,list)=>{const keep=new Set(list.map(x=>x.id)),cur=(await DB.collection(col).get()).docs.map(x=>x.data()).filter(x=>x&&x.id);
   for(const x of cur)if(!keep.has(x.id))await DB.collection(col).doc(x.id).delete();for(const x of list){const c=JSON.parse(JSON.stringify(x));c.rev=((cur.find(y=>y.id===x.id)||{}).rev||0)+1;c.dev=DEV;await DB.collection(col).doc(x.id).set(c)}};
  const O=[...d.orders,...d.trashOrders],C=[...d.clients,...d.trashClients];await put('orders',O);await put('clients',C);if(d.staff)await DB.doc('meta/staff').set(d.staff);if(d.follows)await fImport(d.follows,d.followFin,true);if(d.settings)await DB.doc('meta/settings').set({...d.settings,at:Date.now()});
  dirty={};store('asalat-dirty',dirty);orders=d.orders.slice().sort((a,b)=>(b.ts||0)-(a.ts||0));trash={o:d.trashOrders,c:d.trashClients};clients=d.clients;if(d.staff)staff=d.staff;if(d.settings){Object.assign(settings,d.settings);applyTheme()}
  store('asalat-orders',orders);store('asalat-trash',trash);store('asalat-clients',clients);store('asalat-staff',staff);store('asalat-settings',settings);toast('تم الاسترجاع · نسخة الأمان محفوظة في القائمة')}
 catch(er){toast('توقف الاسترجاع قبل اكتماله. نسخة الأمان محفوظة ويمكن استرجاعها.')}finally{bkBusy=false;render(true)}}
async function bkPin(id){if(!(await needAdmin()))return;await bkSaveIdx(ix=>({...ix,pinned:ix.pinned===id?null:id}));render(true);toast(bkIdx.pinned===id?'أصبحت النسخة دائمة ومحمية من الحذف التلقائي':'أُلغي تثبيت النسخة')}
async function bkAuto(){if(!CANW()||!DB||!ASSETS||!navigator.onLine||bkBusy||!dbReady)return;const last=Math.max(0,...bkIdx.list.filter(x=>x.kind!=='safety').map(x=>x.at));
 try{const v=await DB.doc('meta/appver').get();if(!v.exists||v.data().v!==APPV){await bkMake('safety','قبل تحديث التطبيق إلى '+APPV);await DB.doc('meta/appver').set({v:APPV,at:Date.now()});return}}catch(e){return}
 if(Date.now()-last>24*3600e3){const ref=DB.doc('meta/bklock');try{const ls=await ref.acquire({holder:DEV,ttlMs:120000});if(!ls||!ls.acquired)return;const s=await DB.doc('meta/backups').get(),l2=Math.max(0,...((s.exists&&s.data().list)||[]).filter(x=>x.kind!=='safety').map(x=>x.at));if(Date.now()-l2>24*3600e3)await bkMake('auto','نسخة يومية تلقائية')}catch(e){}}}
setInterval(()=>{try{bkAuto()}catch(e){}},3600e3);

/* ======================================================================
   V6 — statistics (IS01–IS24, IS33). No financial figures anywhere.
   ====================================================================== */
const PERS=[['today','اليوم'],['yday','أمس'],['week','هذا الأسبوع'],['month','هذا الشهر'],['pmonth','الشهر السابق'],['year','هذه السنة'],['all','جميع الفترات'],['custom','فترة مخصصة']];
const STS=[['exec','المنفذة (تم التنفيذ + تم التسليم)'],['wait','في انتظار التنفيذ'],['work','قيد التنفيذ'],['ready','تم التنفيذ'],['done','تم التسليم'],['canceled','ملغية'],['paused','موقوفة مؤقتاً'],['draft','مسودة'],['deleted','محذوفة'],['all','جميع الحالات']];
let SS={per:'all',from:'',to:'',st:'exec',menu:null,drill:null,tab:'ov'};
function perRange(p,from,to){const n=new Date(),d0=x=>{const d=new Date(x);d.setHours(0,0,0,0);return d.getTime()},D=864e5,t=d0(n);
 if(p==='today')return[t,t+D-1];if(p==='yday')return[t-D,t-1];if(p==='week'){const w=(n.getDay()+6)%7;return[t-w*D,t+D-1]}if(p==='month')return[new Date(n.getFullYear(),n.getMonth(),1).getTime(),t+D-1];
 if(p==='pmonth')return[new Date(n.getFullYear(),n.getMonth()-1,1).getTime(),new Date(n.getFullYear(),n.getMonth(),1).getTime()-1];if(p==='year')return[new Date(n.getFullYear(),0,1).getTime(),t+D-1];
 if(p==='custom')return[from?d0(from+'T00:00:00'):-Infinity,to?d0(to+'T00:00:00')+D-1:Infinity];return[-Infinity,Infinity]}
const perLabel=()=>SS.per==='custom'?`${SS.from||'…'} ← ${SS.to||'…'}`:PERS.find(x=>x[0]===SS.per)[1];
const stLabel=()=>STS.find(x=>x[0]===SS.st)[1];
function stMatch(o,st){const sv=o.status==='saved',sg=stageOf(o);if(st==='deleted')return!!o.deleted;if(o.deleted)return false;
 return st==='all'?true:st==='exec'?sv&&(sg==='ready'||sg==='done'):st==='wait'?sv&&sg==='new':st==='work'?sv&&sg==='work':st==='ready'?sv&&sg==='ready':st==='done'?sv&&sg==='done':st==='canceled'?o.status==='canceled':st==='paused'?sv&&sg==='paused':st==='draft'?isDraft(o):false}
const inRange=(o,[a,b])=>{const c=oCreated(o);return c>=a&&c<=b};
const ITST=['exec','ready','done'];
function stDate(o,it,st){const I=(it&&it.stage&&it.dates)||{},O=o.dates||{},g=k=>I[k]||(it&&it.stage?0:O[k])||O[k];
 if(st==='exec'||st==='ready')return g('finish')||g('delivered')||oCreated(o);if(st==='done')return g('delivered')||oCreated(o);if(st==='canceled')return O.canceled||oCreated(o);if(st==='paused')return O.paused||oCreated(o);return oCreated(o)}
const within=(t,r)=>t>=r[0]&&t<=r[1];
const inRangeSt=(o,r,st)=>ITST.includes(st)?o.items.some(it=>itemOk(o,it,st)&&within(stDate(o,it,st),r)):within(stDate(o,null,st),r);
function seatLen(it){const c=calc(it);return c?sidesOf(it).reduce((t,k)=>t+((c[k]&&+c[k].mat)||0),0):0}
const cnt=(m,k,q=1)=>{if(k){m[k]=(m[k]||0)+q}};
function measure(list,st,rg){const R={orders:list.length,salons:0,salonCm:0,curtains:0,curtainCm:0,boxes:0,arms:0,bigTables:0,smallTables:0,sShapes:{},cShapes:{},fabrics:{},hw:{},mount:{},corners:{},others:{},clientIds:new Set()};
 list.forEach(o=>{R.clientIds.add(o.clientId||(dn(o.client)+digits(o.client.phone)));o.items.forEach(it=>{if(st&&!itemOk(o,it,st))return;if(rg&&ITST.includes(st)&&!within(stDate(o,it,st),rg))return;
  const q=qtyOf(it);if(it.type==='salon'){if(!SHAPES[it.shape])return;R.salons+=q;R.salonCm+=q*seatLen(it);cnt(R.sShapes,SHAPES[it.shape].n);
   (endsOf(it)||[]).forEach(([k,p])=>{const t=eKind(it,k+p);if(t==='box')R.boxes++;else if(t==='arm')R.arms++});
   const c=calc(it);sidesOf(it).forEach(k=>R.boxes+=((c&&c[k]&&c[k].boxes)||[]).length);
   (cornersOf(it)||[]).forEach((_,i)=>{const cn=it.corners[i]||{};cnt(R.corners,CTYPE[cn.type]?CTYPE[cn.type].n:'');if(cn.type==='table'||cn.type==='tri')R.boxes++})}
  else if(it.type==='curtain'){ensureC(it);R.curtains+=q;R.curtainCm+=q*(cTotal(it)||0);cnt(R.cShapes,CSH[cshape(it)]);const n=Math.min(3,+it.layers||1);it.fabrics.slice(0,n).forEach(f=>cnt(R.fabrics,String(f||'').trim()));cnt(R.hw,hwName(it));cnt(R.mount,it.mount==='rod'?'عمود':'سكة')}
  else if(it.type==='tbig'||(it.type==='table'&&it.size!=='small'))R.bigTables+=q;else if(it.type==='tsmall'||it.type==='table')R.smallTables+=q;else if(it.type==='box')R.boxes+=q;else if(it.type==='arm')R.arms+=q;
  else cnt(R.others,(it.name||it.type||'منتج')+(it.unit?` (${it.unit})`:''),q)})});R.clients=R.clientIds.size;return R}
function statsData(){const rg=perRange(SS.per,SS.from,SS.to),live=orders.filter(o=>inRange(o,rg)),dele=trash.o.filter(o=>inRange(o,rg)),first=new Map();
 [...orders,...trash.o].forEach(o=>{const k=o.clientId||(dn(o.client)+digits(o.client.phone)),c=oCreated(o);if(!first.has(k)||first.get(k)>c)first.set(k,c)});
 const ov={total:live.length,complete:live.filter(o=>o.status==='saved').length,drafts:live.filter(isDraft).length,deleted:dele.length,clients:new Set(live.map(o=>o.clientId||(dn(o.client)+digits(o.client.phone)))).size,newClients:[...first.entries()].filter(([k,c])=>c>=rg[0]&&c<=rg[1]&&live.some(o=>(o.clientId||(dn(o.client)+digits(o.client.phone)))===k)).length};
 const pool=SS.st==='deleted'?dele:orders,rep=pool.filter(o=>repMatch(o,SS.st)&&inRangeSt(o,rg,SS.st)),R=measure(rep,SS.st,rg);let prev=null;
 if(isFinite(rg[0])&&isFinite(rg[1])){const len=rg[1]-rg[0]+1,pr=[rg[0]-len,rg[0]-1];prev=measure((SS.st==='deleted'?trash.o:orders).filter(o=>inRangeSt(o,pr,SS.st)&&repMatch(o,SS.st)),SS.st,pr);prev.range=pr}
 return{rg,ov,R,rep,prev,live,dele}}
const m2=cm=>Math.round(cm)/100;
const topE=o=>Object.entries(o).filter(([k])=>k).sort((a,b)=>b[1]-a[1]);
function bars(entries,unit=''){if(!entries.length)return'<p class="note">لا توجد بيانات في هذه الفترة.</p>';const mx=Math.max(...entries.map(x=>x[1]));
 return `<div class="bars">${entries.slice(0,8).map(([k,v])=>`<div class="bar"><span class="bl">${esc(k)}</span><span class="bt"><i style="inline-size:${Math.max(4,v/mx*100)}%"></i></span><b>${v}${unit}</b></div>`).join('')}</div>`}
function delta(cur,pre){if(pre==null)return'';const d=cur-pre;if(!pre&&!cur)return'';return `<small class="dl ${d>0?'up':d<0?'dn':''}">${d>0?'+':''}${Math.round(d*100)/100} <span>مقارنة بالفترة السابقة</span></small>`}
function kpi(key,label,val,pre,unit=''){return `<button class="kpi" data-drill="${key}"><span>${label}</span><b>${val}${unit?` <small>${unit}</small>`:''}</b>${delta(typeof val==='number'?val:0,pre)}</button>`}
/* statistics page in tabs (13/12): totals card + cards (عام), rows (المنتجات), bars (الأشكال والمواد), columns (الشهور); same figures as before */
const STABS=[['ov','عام'],['prod','المنتجات'],['shape','الأشكال والمواد'],['time','الشهور']];
function dPct(cur,pre){if(pre==null)return'';cur=+cur||0;pre=+pre||0;if(!pre&&!cur)return'';const p=pre?Math.round((cur-pre)/pre*100):null;if(p===0)return'';const up=p==null?cur>0:p>0;
 return `<small class="dp ${up?'up':'dn'}" title="مقارنة بالفترة السابقة"><i data-lucide="${up?'arrow-up':'arrow-down'}"></i>${p==null?'+'+cur:Math.abs(p)+'%'}</small>`}
const stIc=ic=>PIMG[ic]?`<span class="stpic">${pPic(ic)}</span>`:`<i data-lucide="${ic}"></i>`;
const k2=(key,ic,label,val,pre,unit='')=>`<button class="k2" data-drill="${key}"><span class="k2l">${stIc(ic)}${label}</span><span class="k2v"><b>${val}</b>${unit?`<small>${unit}</small>`:''}${dPct(val,pre)}</span></button>`;
const r2=(key,ic,label,val,pre,unit='')=>`<button class="r2"${key?` data-drill="${key}"`:''}>${stIc(ic)}<span class="r2t">${esc(label)}</span>${dPct(val,pre)}<b>${val}${unit?` <small>${unit}</small>`:''}</b></button>`;
function vStats(){if(!isAdmin())return lockView('الإحصائيات');const S=statsData(),R=S.R,P=S.prev,tab=SS.tab||'ov';
 setTimeout(()=>{const c=document.querySelector('.schips .sch[aria-pressed=true]'),w=c&&c.parentNode;if(w)w.scrollLeft+=c.getBoundingClientRect().left-w.getBoundingClientRect().left-(w.clientWidth-c.offsetWidth)/2},0);
 const months={};S.rep.forEach(o=>{const d=new Date(stDate(o,ITST.includes(SS.st)?o.items.find(it=>itemOk(o,it,SS.st)):null,SS.st));const k=`${d.getFullYear()}/${String(d.getMonth()+1).padStart(2,'0')}`;months[k]=(months[k]||0)+1});
 const prevTotal=P?orders.filter(o=>inRange(o,P.range)).length:null;
 const head=`<div class="srow"><button class="nav prev" data-view="more"><i data-lucide="chevron-right"></i>المزيد</button></div>
 <div class="sthead"><h2>الإحصائيات</h2><span><button class="sico" data-spdf aria-label="PDF"><i data-lucide="file-down"></i></button><button class="sico" data-sxls aria-label="Excel"><i data-lucide="sheet"></i></button></span></div>
 <div class="schips">${PERS.map(([k,n])=>`<button class="sch" data-sper="${k}" aria-pressed="${SS.per===k||(k==='custom'&&SS.cust)}">${n}</button>`).join('')}</div>
 ${SS.per==='custom'||SS.cust?`<div class="scust"><label><small>من</small><input type="date" data-sfrom value="${esc(SS.from)}"></label><label><small>إلى</small><input type="date" data-sto value="${esc(SS.to)}"></label><button class="btn main" data-scust>تطبيق</button></div>`:''}
 <div class="dd sstf"><button class="sch on" data-ssmenu="st" aria-haspopup="true" aria-expanded="${SS.menu==='st'}"><i data-lucide="filter"></i><span>${esc(stLabel())}</span></button>${SS.menu==='st'?`<div class="ddm">${STS.map(([k,n])=>`<button data-sst="${k}" aria-pressed="${SS.st===k}">${n}</button>`).join('')}</div>`:''}</div>
 <div class="xtabs stabs" role="tablist">${STABS.map(([k,n])=>`<button role="tab" data-stab="${k}" aria-selected="${tab===k}">${n}</button>`).join('')}</div>`;
 let body='';
 if(tab==='ov'){const t=S.ov.total,g=prevTotal?Math.round((t-prevTotal)/prevTotal*100):null;
  body=`<button class="shero" data-drill="ov.total"><span><small>إجمالي الطلبيات</small><b>${t}</b>${prevTotal!=null?`<small>مقابل ${prevTotal} في الفترة السابقة</small>`:''}</span>${g!=null?`<span class="shg"><b>${g>0?'+':''}${g}%</b><small>النمو</small></span>`:''}</button>
  <h3 class="sth2">الطلبيات</h3><div class="k2s">${k2('ov.complete','circle-check','مكتملة التسجيل',S.ov.complete)}${k2('ov.drafts','file-pen-line','المسودات',S.ov.drafts)}${k2('ov.clients','users','الزبائن (دون تكرار)',S.ov.clients)}${k2('ov.new','user-plus','زبائن جدد',S.ov.newClients)}${k2('ov.deleted','trash-2','المحذوفة',S.ov.deleted)}${k2('rep.orders','clipboard-list','طلبيات التقرير',R.orders,P&&P.orders)}</div>
  <h3 class="sth2">الصالونات والستائر</h3><div class="k2s">${k2('rep.salons','salon','الصالونات',R.salons,P&&P.salons)}${k2('rep.salonm','ruler','طول الصالونات',m2(R.salonCm),P&&m2(P.salonCm),'م ط')}${k2('rep.curtains','curtain','الستائر',R.curtains,P&&P.curtains)}${k2('rep.curtm','ruler','عرض الستائر',m2(R.curtainCm),P&&m2(P.curtainCm),'م ط')}</div>
  <p class="note">«مكتملة التسجيل» لا تعني «منفذة». المحذوفات لا تدخل في أي إجمالي. أرقام الصالونات والستائر حسب: <span>${esc(stLabel())}</span>.</p>${fStatsHtml()}`}
 else if(tab==='prod')body=`<h3 class="sth2">تقرير: <span>${esc(stLabel())}</span></h3><div class="r2s">${r2('rep.orders','clipboard-list','الطلبيات',R.orders,P&&P.orders)}${r2('rep.salons','salon','الصالونات',R.salons,P&&P.salons)}${r2('rep.salonm','ruler','طول الصالونات',m2(R.salonCm),P&&m2(P.salonCm),'م ط')}${r2('rep.curtains','curtain','الستائر',R.curtains,P&&P.curtains)}${r2('rep.curtm','ruler','عرض الستائر',m2(R.curtainCm),P&&m2(P.curtainCm),'م ط')}${r2('rep.clients','users','زبائن التقرير',R.clients,P&&P.clients)}</div>
  <h3 class="sth2">المنتجات والمكونات</h3><div class="r2s">${r2('c.boxes','box','البوكسات',R.boxes,P&&P.boxes)}${r2('c.arms','arm','المساند',R.arms,P&&P.arms)}${r2('c.big','tbig','الطاولات الكبيرة',R.bigTables,P&&P.bigTables)}${r2('c.small','tsmall','الطاولات الصغيرة',R.smallTables,P&&P.smallTables)}${topE(R.others).map(([k,v])=>r2('o.'+k,'package',k,v)).join('')}</div>
  <p class="note">الطاولات والبوكسات والمساند والمنتجات الأخرى تُحسب بكمياتها المسجلة في الطلبيات.</p>`;
 else if(tab==='shape')body=`<h3 class="sth2">أشكال الصالونات الأكثر طلباً</h3>${bars(topE(R.sShapes))}<h3 class="sth2">أشكال الستائر الأكثر طلباً</h3>${bars(topE(R.cShapes))}<h3 class="sth2">المواصفات والمواد الأكثر طلباً</h3>${bars([...topE(R.fabrics).map(([k,v])=>['قماش: '+k,v]),...topE(R.hw).map(([k,v])=>['حديد: '+k,v]),...topE(R.mount).map(([k,v])=>['تركيب: '+k,v]),...topE(R.corners).map(([k,v])=>['زاوية: '+k,v])].sort((a,b)=>b[1]-a[1]))}`;
 else{const M=Object.entries(months).sort(),mx=Math.max(1,...M.map(x=>x[1])),best=M.reduce((a,x)=>x[1]>(a?a[1]:-1)?x:a,null),avg=M.length?Math.round(M.reduce((t,x)=>t+x[1],0)/M.length*10)/10:0;
  body=`<h3 class="sth2">الطلبيات حسب الشهر</h3>${M.length?`<div class="scols" dir="ltr">${M.map(([k,v],i)=>`<div class="scol"><small>${v}</small><i style="block-size:${Math.max(4,v/mx*110)}px"${i===M.length-1?' class="last"':''}></i><span>${k.slice(5)}/${k.slice(2,4)}</span></div>`).join('')}</div>
  <div class="r2s" style="margin-top:10px">${r2('','chart-line','متوسط شهري',avg)}${best?r2('','trophy','أعلى شهر ('+best[0]+')',best[1]):''}</div>`:'<p class="note">لا توجد بيانات في هذه الفترة.</p>'}`}
 return head+body+(SS.drill?drillList(S):'')}
function drillSet(S,k){const L0=k.startsWith('ov.')?k==='ov.deleted'?S.dele:k==='ov.drafts'?S.live.filter(isDraft):k==='ov.complete'?S.live.filter(o=>o.status==='saved'):S.live:S.rep;
 if(k==='rep.salons'||k==='rep.salonm'||k==='c.boxes'||k==='c.arms')return L0.filter(o=>o.items.some(it=>it.type==='salon'));if(k==='rep.curtains'||k==='rep.curtm')return L0.filter(o=>o.items.some(it=>it.type==='curtain'));return L0}
function drillList(S){const L0=drillSet(S,SS.drill);return `<div class="ssheet"><button class="ssbg" data-sdrillx aria-label="إغلاق"></button><div class="side" id="sdrill"><h3>التفاصيل (${L0.length})</h3>${L0.map(o=>`<button class="item" data-open="${o.id}" style="width:100%;text-align:start;cursor:pointer"><span class="grow"><b>${oNo(o)?esc(oNo(o))+' · ':''}${esc(dn(o.client))}</b><small>${esc(prodKinds(o))} · ${esc(stName(o))} · ${fmtDay(oCreated(o))}</small></span></button>`).join('')||'<p class="note">لا توجد طلبيات.</p>'}<button class="btn" data-sdrillx style="margin-top:8px">إغلاق</button></div></div>`}
function statsRows(){const S=statsData(),R=S.R,P=S.prev,r=(a,b,c)=>[a,b,c==null?'':c];
 const sum=[['المؤشر','القيمة',P?'الفترة السابقة':''],r('الفترة',perLabel()),r('الحالة',stLabel()),r('إجمالي الطلبيات',S.ov.total),r('مكتملة التسجيل',S.ov.complete),r('المسودات',S.ov.drafts),r('المحذوفة',S.ov.deleted),r('الزبائن (دون تكرار)',S.ov.clients),r('زبائن جدد',S.ov.newClients),
  r('طلبيات التقرير',R.orders,P&&P.orders),r('الصالونات',R.salons,P&&P.salons),r('طول الصالونات (متر طولي)',m2(R.salonCm),P&&m2(P.salonCm)),r('الستائر',R.curtains,P&&P.curtains),r('عرض الستائر (متر طولي)',m2(R.curtainCm),P&&m2(P.curtainCm)),r('البوكسات',R.boxes,P&&P.boxes),r('المساند',R.arms,P&&P.arms),r('الطاولات الكبيرة',R.bigTables,P&&P.bigTables),r('الطاولات الصغيرة',R.smallTables,P&&P.smallTables),
  ...topE(R.others).map(([k,v])=>r(k,v)),...topE(R.sShapes).map(([k,v])=>r('صالون: '+k,v)),...topE(R.cShapes).map(([k,v])=>r('ستارة: '+k,v)),...topE(R.fabrics).map(([k,v])=>r('قماش: '+k,v)),...topE(R.hw).map(([k,v])=>r('حديد: '+k,v)),...topE(R.corners).map(([k,v])=>r('زاوية: '+k,v))];
 const list=[['رقم الطلبية','الزبون','المنتجات','الحالة','تاريخ الإنشاء'],...S.rep.map(o=>[oNo(o).replace(/[⁦⁩]/g,'')||'مؤقت',dn(o.client),prodKinds(o),stName(o),fmtDay(oCreated(o))])];return{sum:P?sum:sum.map(x=>x.slice(0,2)),list}}
async function statsXls(){if(!(await needAdmin()))return;if(!DL)return;const{sum,list}=statsRows();try{await DL.save({filename:`إحصائيات ${safeName(perLabel())} ${today()}.xlsx`,data:await xlsxBuild([{name:'الملخص',rows:sum},{name:'طلبيات التقرير',rows:list}])});toast('تم الحفظ')}catch(e){toast(e&&e.code==='declined'?'تم الإلغاء':'تعذّر الحفظ')}}
async function statsPdf(){if(!(await needAdmin()))return;if(!DL)return;const{sum,list}=statsRows(),P=pdfNew(),w=sum[0].length;
 const blocks=[...tblBlocks('الملخص',w===3?[.5,.25,.25]:[.6,.4],sum[0],sum.slice(1).map(r=>r.map(String))),bGap(10),...tblBlocks('طلبيات التقرير',[.16,.28,.28,.14,.14],list[0],list.slice(1))];
 try{P.img=await pImg(logoDoc())}catch(e){}paginate(P,[{hd:{title:'الإحصائيات · '+stLabel(),l2:'الفترة: '+perLabel(),l3:'بدون أي معلومات مالية'},blocks}]);pHeaderFooter(P);
 try{await DL.save({filename:`إحصائيات ${safeName(perLabel())} ${today()}.pdf`,data:await pdfBytes(P,{title:'الإحصائيات'})});toast('تم الحفظ')}catch(e){toast(e&&e.code==='declined'?'تم الإلغاء':'تعذّر الحفظ')}}
function lockView(name){return `<div class="srow"><button class="nav prev" data-view="more"><i data-lucide="chevron-right"></i>المزيد</button></div><h2 style="margin-top:10px">${name}</h2><div class="empty"><p>هذه الصفحة من صلاحيات المدير.</p><button class="btn main" data-unlock><i data-lucide="lock-open"></i>دخول المدير</button></div>`}

