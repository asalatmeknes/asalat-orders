/* =====================================================================
   Notifications (decision of 08/12): the bell in the app + Web Push on phones and computers.
   Logic and data here (NT*), drawing in vNotes / ntDeviceHtml / ntPrefsHtml only.
   - Every notification is a row fnotes/<id> made by the DATABASE (supabase/followups.sql, push.sql):
     one per event and per person, so nothing is sent twice by a sync or a retry.
   - Order events are sent by the manager's app when they happen (sheet issued, recording added,
     edit approved, pause / resume / cancel), through the same offline queue as the follow-ups.
   - Each new row is pushed by the Edge Function "push-send" to the devices of that person.
   ===================================================================== */
const NK={ann:'إعلان من المدير',wx:'تنبيه طقس',wx1:'انتباه: الطقس',wx2:'خطر: الطقس',oassign:'طلبية جديدة مسندة إليك',osheet:'تحديث ورقة التصنيع',oedit:'تعديل على طلبية مسندة إليك',orec:'تعليمات أو تسجيل جديد',opause:'إيقاف طلبية',oresume:'استئناف طلبية',ocancel:'إلغاء طلبية',
 dqmsg:'لم تؤكد وصول رسالة الموافقة',dcmsg:'لم تؤكد وصول العقد الموقّع',dl3:'باقي 3 أيام على موعد التوصيل',dl2:'باقي يومان على موعد التوصيل',hol:'تأكد من تاريخ العطلة قبل حلولها',foam:'لم تطلب الإسفنج لهذه الطلبية بعد',chqday:'غداً تاريخ شيك. ادفعه للبنك',dproof:'الزبون أرسل وصل الدفعة. أكّدها',dinf:'الزبون أرسل معلومات العقد. تأكد منها',dcgot:'الزبون أكّد استلام الطلبية',dzok:'الزبون وافق على التصميم. جهّز عرض السعر',dzno:'ملاحظة أو تعديل من الزبون على التصميم',vcok:'الزبون أكّد الموعد',vcad:'الزبون كتب عنوانه',vcask:'الزبون يقترح وقتاً آخر',vcx:'الزبون يطلب إلغاء الموعد',vcwait:'الزبون لم يؤكد الموعد',pmiss:'عامل لم يصله ما أرسلته',pgone:'عامل مسح التطبيق أو أوقف الإشعارات',vsnew:'موعد قياس جديد لك',vsch:'تغيّر موعد قياس',vsx:'أُلغي موعد قياس',vssent:'المندوب أرسل المقاسات',dqwait:'الزبون لم يرد على عرض السعر',dprem:'ذكّر الزبون بالدفعة',dpday:'اليوم موعد دفعة',dplate:'دفعة متأخرة',dqyes:'الزبون وافق على عرض السعر',dqno:'الزبون يريد تعديل عرض السعر',dcsign:'الزبون وقّع العقد',
 assign:'متابعة جديدة مسندة إليك',edit:'تعديل متابعة',reply:'رد المدير على متابعة',note:'رد العامل على متابعة',problem:'إبلاغ عن مشكلة',postpone:'طلب تأجيل متابعة',done:'اكتمال تنفيذ متابعة',
 ready:'متابعة جاهزة للتوصيل',delivered:'تم تسليم متابعة',proposed:'متابعة جديدة سجّلها عامل',reopen:'إعادة فتح متابعة',late:'متابعة متأخرة عن موعدها',collect:'مبلغ للتحصيل قبل التسليم',collected:'تم تحصيل مبلغ متابعة',payok:'يمكن تسليم المتابعة',debt:'مبلغ متابعة لم يُحصَّل بعد',irep:'قسم أنهى عمله على منتج',istep:'مرحلة منجزة في منتج',newacc:'عامل جديد ينتظر الموافقة',istepx:'عامل ألغى مرحلة',iready:'منتج جاهز للاعتماد',irepx:'ألغى المدير مرحلة أبلغت بها',chat:'رسائل المحادثة',cview:'الزبون فتح رابط المتابعة',creq:'طلب خدمة ما بعد البيع من زبون',cask:'استفسار جديد من زبون',cfee:'الزبون وافق على الرسوم',cfeex:'الزبون لم يوافق على الرسوم',backup:'فشل النسخ الاحتياطي',atreq:'ساعات إضافية للموافقة',atlv:'طلب إجازة',atabw:'عامل سجّل غيابه',atobj:'اعتراض عامل على قرار',atyes:'تمت الموافقة على طلبك',atfix:'عدّل المدير سجلاً في حضورك',atno:'رُفض طلبك',atfin:'حُسم اعتراضك',atabs:'سجّل المدير غياباً أو تأخيراً لك',atwrn:'إنذار: غياب لم تسجّله',atded:'سجّل المدير خصماً عليك',atadd:'سجّل المدير ساعات أو إجازة لك',atdel:'ألغى المدير سجلاً في حضورك',atask:'قرار ينتظر ردك',brs:'الاستراحة تبدأ بعد دقيقة',bre:'الاستراحة تنتهي بعد دقيقة',test:'إشعار تجريبي',pushoff:'عامل أوقف الإشعارات'};
const NT_MGR=['wx','dzok','dzno','atreq','atlv','atabw','atobj','creq','cask','cfee','cfeex','cview','dqyes','dinf','dproof','chqday','dl3','dl2','foam','hol','dqno','dcsign','dqmsg','dcmsg','dcgot','dqwait','dprem','dpday','dplate','vssent','vcok','vcad','vcask','vcx','vcwait','newacc','pushoff','pmiss','pgone','istep','istepx','irep','iready','problem','note','postpone','done','ready','delivered','collected','debt','proposed','late','backup'];
const NT_WRK=['ann','brs','bre','wx','vsnew','vsch','vsx','oassign','oedit','osheet','orec','opause','oresume','ocancel','irepx','chat','assign','edit','reply','ready','collect','payok','reopen','late','atyes','atfix','atno','atfin','atabs','atwrn','atded','atadd','atdel','atask'];
const NT_ICON=k=>k==='brs'||k==='bre'?'coffee':k==='ann'?'megaphone':k==='wx'?'cloud-sun':k.startsWith('vc')?(k==='vcok'?'circle-check':k==='vcx'?'circle-x':k==='vcad'?'map-pin':'calendar-clock'):k.startsWith('vs')?'ruler':k==='dl3'||k==='dl2'?'truck':k==='hol'?'calendar-check':k==='foam'?'layers':k==='dinf'?'id-card':k==='dcgot'?'circle-check':k==='dqwait'||k==='dqmsg'||k==='dcmsg'?'hourglass':k.startsWith('dp')||k==='chqday'?'banknote':k==='cview'?'eye':k==='dqyes'||k==='dzok'||k==='dcsign'?'circle-check':k==='dqno'||k==='dzno'?'pencil':k==='creq'?'headset':k==='cask'?'message-circle-question':k==='cfee'?'circle-check':k==='cfeex'?'circle-x':k.startsWith('at')?'calendar-clock':k==='newacc'?'user-plus':k==='pushoff'||k==='pmiss'||k==='pgone'?'bell-off':k[0]==='o'?'clipboard-list':k==='backup'?'archive':k==='test'?'bell':k==='late'?'clock':k==='problem'?'triangle-alert':'list-checks';
/* 29/12 (asked): a worker swipes away the alerts of the breaks too; they go alone after 10 minutes. His other alerts stay, as before */
const ntWipe=n=>CANW()||n.k==='brs'||n.k==='bre';
const NT_DEL=new Set(),NT_PEND=new Map();
const cnLive=()=>CNOTES.filter(n=>!NT_DEL.has(n.id));
/* 23/12 (asked): opening the bell's page makes everything read (no «mark all» button). What was new keeps its mark until the page is left;
   a chat row stays until its chat is opened, but no longer counts on the bell (NT_CS: chat row → the time of its last message seen here) */
const NT_FRESH=new Set();let NT_CS=load('asalat-nt-cs',{});
const cnNew=n=>!NT_PEND.has(n.id)&&!(NT_CS[n.id]>=(n.at||0));
function ntSeenAll(){if(view!=='notes'||document.hidden)return;const L=fnotes.filter(n=>!n.read).map(n=>n.id),C=cnLive().filter(cnNew);if(!L.length&&!C.length)return;
 if(C.length){const m={};CNOTES.forEach(n=>{m[n.id]=NT_CS[n.id]||0});C.forEach(n=>{m[n.id]=n.at||0});NT_CS=m;store('asalat-nt-cs',NT_CS)}L.forEach(id=>NT_FRESH.add(id));ntRead(L);ntBadge()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)ntSeenAll()});
async function ntClear(){if(!CANW())return;if(!navigator.onLine||!DB){toast('يحتاج اتصالاً بالإنترنت');return}
 if(!(await askDlg({title:'مسح كل الإشعارات؟',msg:'تُحذف كل الإشعارات من هذه القائمة نهائياً. لا تُحذف الطلبيات ولا الرسائل ولا أي بيانات أخرى.',ok:'مسح الكل',danger:true})))return;
 const ids=[...fnotes,...cnLive()].map(n=>n.id);let bad=0;ids.forEach(id=>{clearTimeout(NT_PEND.get(id));NT_PEND.delete(id);NT_DEL.add(id)});render(true);ntBadge();
 for(let i=0;i<ids.length;i+=10)(await Promise.allSettled(ids.slice(i,i+10).map(id=>DB.doc('fnotes/'+id).delete()))).forEach((r,k)=>{if(r.status==='rejected'){bad++;NT_DEL.delete(ids[i+k])}});
 if(view==='notes')render(true);ntBadge();toast(bad?'تعذّر مسح بعض الإشعارات. حاول مرة أخرى':'مُسحت كل الإشعارات')}
const ntUnread=()=>fnotes.filter(n=>!n.read&&!NT_DEL.has(n.id)).length+cnLive().filter(cnNew).reduce((a,n)=>a+(+n.cnt||1),0);
/* chat notifications (decision of 13/12, model ب): one row per order chat, in a «المحادثات» section at the top of the bell page,
   named by the client; tapping opens the chat, and opening it removes the row (the server deletes it: chat_presence) */
const CN_GONE=new Set();
function cnClear(oid){const L=CNOTES.filter(n=>n.oid===oid);if(!L.length)return;L.forEach(n=>CN_GONE.add(n.oid+'|'+n.at));CNOTES=CNOTES.filter(n=>n.oid!==oid);store('asalat-cnotes',CNOTES);ntBadge()}
const cnName=n=>{const o=orders.find(x=>x.id===n.oid);return o?dn(o.client):'طلبية #'+String(n.ono||'').padStart(3,'0')+' · لم تعد موجودة'};
function cnLast(n){const me=typeof chMe==='function'?chMe():'',L=(typeof chOf==='function'?chOf(n.oid):[]).filter(c=>c.by!==me),m=L[L.length-1];
 if(!m)return n.from||'';const t=m.kind==='text'?m.text:m.kind==='image'?'📷 صورة':m.kind==='video'?'🎬 فيديو':m.kind==='audio'?'🎤 رسالة صوتية':'📎 ملف';return (m.name||n.from||'')+': '+t}
const cnTime=at=>at?(new Date(at).toDateString()===new Date().toDateString()?'':fmtDay(at)+' ')+new Date(at).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}):'';
/* 13/12: the manager swipes a chat row to delete it too, like the other notifications (same «مُسح الإشعار · تراجع») */
function cnHtml(){const L=cnLive();if(!L.length)return '';const tot=L.filter(n=>!NT_PEND.has(n.id)).reduce((a,n)=>a+(+n.cnt||1),0);
 return `<div class="ntsec">المحادثات <span>(${tot} غير مقروءة)</span></div>${L.map(n=>NT_PEND.has(n.id)?`<div class="ntghost" role="status"><span>مُسح الإشعار</span><button class="btn" data-ntundo="${esc(n.id)}">تراجع</button></div>`
  :`${CANW()?`<div class="ntsw" data-ntsw="${esc(n.id)}"><div class="ntswbg" aria-hidden="true"><i data-lucide="trash-2"></i>مسح</div>`:''}<button class="item ntrow unread cnrow" data-cnopen="${esc(n.oid)}" data-cnid="${esc(n.id)}"${CANW()?' aria-describedby="ntswhelp"':''}><span class="cnav">${esc(String(n.from||'؟').trim().charAt(0))}</span><span class="grow"><b>${esc(cnName(n))}</b><small>${esc(cnLast(n))}</small></span><span class="cnend"><small>${cnTime(n.at)}</small><em class="cncnt">${+n.cnt||1}</em></span></button>${CANW()?'</div>':''}`).join('')}<div class="ntsec">إشعارات أخرى</div>`}
const ntWhat=n=>n.k==='brs'||n.k==='bre'?'\u2066'+(n.title||'')+'\u2069':n.k==='ann'||n.k==='wx'?anText(n.title,n.tr):n.k==='pmiss'||n.k==='pgone'?`${n.k==='pmiss'?`${n.c||1} إشعار، ${n.dev?'قد يكون غير متصل بالإنترنت':'لا إشعارات على هاتفه'}`:'لا تصله الإشعارات الآن'}${n.okAt?` · عاد الاتصال ${rcT(n.okAt)}`:''}`:n.vid?[n.title,n.d&&(n.k==='vsnew'||n.k==='vsch'||n.k.startsWith('vc'))?atDM(n.d)+' '+(n.t||''):''].filter(Boolean).join(' · '):(n.k==='cfeex'&&n.why?`${({price:'السعر مرتفع',noneed:'لم يعد بحاجة للخدمة',self:'سيصلحها بنفسه',other:'سبب آخر'})[n.why]||''}${n.wnote?' · '+n.wnote:''}${n.open?' · بانتظار عرضك':''} · `:'')+(n.fid?`${fNo(n)}${n.title?' · '+n.title:''}`:n.oid?`${n.dept?n.dept+(n.step?': '+n.step:'')+' · ':''}${n.ono?'طلبية #'+String(n.ono).padStart(3,'0'):'طلبية'}${n.title?' · '+n.title:''}`:(n.title||''));
let NT={busy:false,dev:null};

/* ---------- reading ---------- */
function ntRead(ids){ids=ids.filter(id=>{const n=fnotes.find(x=>x.id===id);return n&&!n.read});if(!ids.length)return;
 fnotes.forEach(n=>{if(ids.includes(n.id))n.read=true});store('asalat-fnotes',fnotes);ntBadge();if(AUTH.sb)AUTH.sb.rpc('fnotes_seen',{p_ids:ids}).then(()=>{}).catch(()=>{})}
function ntBadge(){const n=ntUnread();document.querySelectorAll('[data-bellcnt]').forEach(e=>{e.textContent=n>9?'9+':n;e.hidden=!n});try{if(navigator.setAppBadge){if(n)navigator.setAppBadge(n);else navigator.clearAppBadge()}}catch(e){}}
window.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-view]'))NT_FRESH.clear()},true);
/* open what a notification is about (also used by the links that the phone notifications carry) */
function ntOpen(target){const m=String(target||'').match(/^#?(f|o|n|c|r|a|d|v|w)-?([A-Za-z0-9_-]*)$/);if(!m)return false;
 const go=()=>{if(m[1]==='w'){if(!WX.some(x=>x.d))return false;view='home';render();if(!wxOpen()){view='wx';render()}return true}if(m[1]==='a')return attGo(m[2]);if(m[1]==='v'){const v=VISITS.find(x=>x.id===m[2]);if(!v)return false;if(!CANW()&&!vsLive(v)){view='visits';render();return true}vsGo(m[2]);return true}if(m[1]==='d'){if(!CANW()||!orders.some(o=>o.id===m[2]))return false;dlGo(m[2]);return true}if(m[1]==='r'){if(!CREQ.some(x=>x.id===m[2]))return false;crGo(m[2]);return true}if(m[1]==='c'){if(!orders.some(o=>o.id===m[2]))return false;cnClear(m[2]);chPresence(m[2],true);CH.back='home';backView='home';chOpen(m[2]);return true}if(m[1]==='f'){if(!follows.some(f=>f.id===m[2])&&!ftrash.some(f=>f.id===m[2]))return false;FD={menu:false,pdf:null,from:'follows'};curFollow=m[2];view='follow';render();return true}
  if(m[1]==='o'){if(!orders.some(o=>o.id===m[2]))return false;goOrder(m[2]);return true}view='notes';render();return true};
 if(go())return true;let t=0;const iv=setInterval(()=>{if(go()||++t>40)clearInterval(iv)},500);return true}
function ntHash(){if(/^#(f-|o-|c-|r-|a-|d-|v-|n$|w$)/.test(location.hash)){const h=location.hash;try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}ntOpen(h)}}
addEventListener('hashchange',ntHash);
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.type==='open')ntOpen(e.data.url)});

/* ---------- order events (manager) ---------- */
function ntOrder(kind,oid,aud,items){if(!CANW()||!oid)return;if(cfNeed(orders.find(x=>x.id===oid)))return;/* 26/12: not confirmed = the workers do not have it */fCall('order_notify',{p_order:oid,p_kind:kind,p_aud:aud||null,p_items:items||null,p_eid:null},null,null)}
/* an approved edit = ONE notification with the products that changed */
const NTSNAP={};
function ntSnap(o){NTSNAP[o.id]=Object.fromEntries((o.items||[]).map(it=>[itemUid(it),ntItemSig(it)]))}
const ntItemSig=it=>{const c=JSON.parse(JSON.stringify(it));delete c.media;delete c.mhide;delete c.stage;delete c.dates;delete c.s3c;delete c.s3f;/* marks of the 3D page and the looks kept for comparison: nothing of the work changes */delete c.d3w;delete c.looks;return JSON.stringify(c)};
function ntEdited(o){const s=NTSNAP[o.id];delete NTSNAP[o.id];if(!s||o.status!=='saved')return;const ch=(o.items||[]).filter(it=>s[itemUid(it)]!==ntItemSig(it)).map(it=>itemUid(it));
 Object.keys(s).forEach(u=>{if(!(o.items||[]).some(it=>itemUid(it)===u))ch.push(u)});if(ch.length)ntOrder('edit',o.id,null,ch)}

/* ---------- this device ---------- */
const ntCan=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window&&isSecureContext;
const ub64=s=>{s=String(s).replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';return Uint8Array.from(atob(s),c=>c.charCodeAt(0))};
const ntIOS=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)&&!(navigator.standalone||matchMedia('(display-mode: standalone)').matches);
async function ntSub(){if(!ntCan())return null;try{const r=await navigator.serviceWorker.getRegistration();return r?await r.pushManager.getSubscription():null}catch(e){return null}}
async function ntDevice(){NT.dev=!ntCan()?(ntIOS()?'ios-install':'unsupported'):Notification.permission==='denied'?'denied':(await ntSub())?'on':'off';return NT.dev}
async function ntKey(){let r=await AUTH.sb.rpc('push_public_key',{});if(r.data)return r.data;
 /* first device ever: the server makes its VAPID keys once */
 try{await fetch(ASALAT_CFG.url.replace(/\/$/,'')+'/functions/v1/'+(ASALAT_CFG.pushFn||'push-send'),{method:'POST',headers:{'Content-Type':'application/json',apikey:ASALAT_CFG.key,Authorization:'Bearer '+ASALAT_CFG.key},body:'{"setup":1}'})}catch(e){}
 r=await AUTH.sb.rpc('push_public_key',{});return r.data||null}
async function ntOn(quiet){if(NT.busy)return;if(quiet&&!(ntCan()&&Notification.permission==='granted'))return;NT.busy=true;try{
  if(!ntCan()){toast(ntIOS()?'على iPhone: أضف التطبيق إلى الشاشة الرئيسية وافتحه من أيقونته أولاً':'هذا المتصفح لا يدعم الإشعارات');return}
  const p=await Notification.requestPermission();if(p!=='granted'){toast('لم يُسمح بالإشعارات. يمكن السماح بها من إعدادات الهاتف');return}
  const key=await ntKey();if(!key){if(!quiet)toast('الإشعارات غير مُعدّة في الخادم بعد');return}
  const reg=await navigator.serviceWorker.ready;let sub=await reg.pushManager.getSubscription();
  if(sub&&sub.options&&sub.options.applicationServerKey&&new Uint8Array(sub.options.applicationServerKey).join()!==ub64(key).join()){await sub.unsubscribe();sub=null}
  sub=sub||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:ub64(key)});const j=sub.toJSON();
  const r=await AUTH.sb.rpc('push_sub',{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth,p_ua:navigator.userAgent.slice(0,200)});
  if(r.error)throw r.error;store('asalat-push',1);if(!quiet)toast('تم تفعيل الإشعارات على هذا الجهاز')}
 catch(e){console.warn(e);if(!quiet)toast('تعذّر تفعيل الإشعارات الآن')}finally{NT.busy=false;await ntDevice();render(true)}}
async function ntOff(quiet){try{const s=await ntSub();if(s){const ep=s.endpoint;await s.unsubscribe().catch(()=>{});if(AUTH.sb)await AUTH.sb.rpc('push_unsub',{p_endpoint:ep})}store('asalat-push',0);if(!quiet)toast('أُوقفت الإشعارات على هذا الجهاز')}catch(e){}if(!quiet){await ntDevice();render(true)}}
async function ntTest(){const r=await AUTH.sb.rpc('notify_me',{p_kind:'test',p_text:'',p_eid:'t'+Date.now().toString(36)+rid(4)});toast(r.error?'تعذّر الإرسال الآن':'أُرسل إشعار تجريبي إلى أجهزتك')}
/* kinds this account does not want on its devices (kept in users/<uid>, read by the server) */
function ntPrefsOff(){const u=typeof me==='function'&&me();return(u&&Array.isArray(u.pushOff))?u.pushOff:[]}
function ntPrefSet(k,on){const u=me();if(!u)return;const s=new Set(u.pushOff||[]);if(on)s.delete(k);else s.add(k);u.pushOff=[...s];if(typeof SET_HOLD==='undefined'||!SET_HOLD)putUser(u);render(true)}

/* ---------- drawing ---------- */
function bellBtn(){return `<button class="ib bell" data-view="notes" aria-label="الإشعارات"><i data-lucide="bell"></i><em class="bellcnt" data-bellcnt ${ntUnread()?'':'hidden'}>${ntUnread()>9?'9+':ntUnread()}</em></button>`}
/* read ones stay a week; a test notification goes once it is read (the server removes them too) */
const ntShown=n=>!NT_DEL.has(n.id)&&!(n.read&&(n.k==='test'||(n.at||0)<Date.now()-7*864e5));
function vNotes(){setTimeout(ntSeenAll,0);const L=fnotes.filter(ntShown).sort((a,b)=>(b.at||0)-(a.at||0));
 return `${back('home','الرئيسية')}<div class="sechead nt-head"><h2>الإشعارات</h2>${annBtn()}${CANW()&&(L.length||cnLive().length)?'<button class="btn ntclr" data-ntclear aria-label="مسح الكل"><i data-lucide="trash-2"></i></button>':''}</div>
 ${cnHtml()}${L.map(n=>NT_PEND.has(n.id)?`<div class="ntghost" role="status"><span>مُسح الإشعار</span><button class="btn" data-ntundo="${esc(n.id)}">تراجع</button></div>`:`${ntWipe(n)?`<div class="ntsw" data-ntsw="${esc(n.id)}"><div class="ntswbg" aria-hidden="true"><i data-lucide="trash-2"></i>مسح</div>`:''}<button class="item ntrow${n.read&&!NT_FRESH.has(n.id)?'':' unread'}" data-ntopen="${esc(n.id)}"${ntWipe(n)?' aria-describedby="ntswhelp"':''}><span class="ic"><i data-lucide="${NT_ICON(n.k||'')}"></i></span><span class="grow"><b>${esc(n.k==='wx'&&n.lv?(n.lv>1?NK.wx2:NK.wx1):NK[n.k]||'إشعار')}</b><small>${esc(ntWhat(n))}${n.aid&&n.from&&CANW()?` · <span translate="no">${esc(n.from)}</span>`:''}</small><small>${n.from?esc(n.from)+' · ':''}${fmtDay(n.at)} ${n.at?new Date(n.at).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}):''}</small></span></button>${ntWipe(n)?'</div>':''}`).join('')||(CNOTES.length?'<div class="empty">لا توجد إشعارات أخرى.</div>':'<div class="empty">لا توجد إشعارات.</div>')}${L.some(ntWipe)?'<span id="ntswhelp" hidden>اسحب الإشعار إلى اليسار لمسحه</span>':''}
 <p class="note nt-foot">تبقى الإشعارات المقروءة أسبوعاً. وصول الإشعار إلى الهاتف لا يعني أنه قُرئ.</p>`}
function ntDeviceHtml(){if(NT.dev==null)ntDevice().then(()=>{if(['account','settings'].includes(view))render(true)});const st=NT.dev;
 const txt={on:'مفعّلة على هذا الجهاز',off:'غير مفعّلة على هذا الجهاز',denied:'ممنوعة من إعدادات الهاتف أو المتصفح','ios-install':'على iPhone تعمل فقط من أيقونة التطبيق على الشاشة الرئيسية',unsupported:'هذا المتصفح لا يدعم الإشعارات'}[st]||'جارٍ التحقق…';
 return `<div class="side"><h3>الإشعارات على هذا الجهاز</h3><div class="frow"><span>الحالة</span><b>${txt}</b></div>
 <div class="row">${st==='on'?(CANW()?'<button class="btn" data-ntoff><i data-lucide="bell-off"></i>إيقاف على هذا الجهاز</button>':'')+'<button class="btn" data-nttest><i data-lucide="send"></i>إشعار تجريبي</button>':st==='off'?'<button class="btn main" data-nton><i data-lucide="bell-ring"></i>تفعيل الإشعارات</button>':''}</div>
 ${st==='denied'?'<p class="note">اسمح بالإشعارات لهذا التطبيق من إعدادات الهاتف، ثم ارجع هنا.</p>':''}${st!=='on'&&st!=='unsupported'?ntGuideHtml(st):''}<p class="note">يُفعَّل لكل جهاز على حدة، ويُوقَف تلقائياً عند تسجيل الخروج.</p></div>`}
/* decision of 14/12: a step-by-step guide to turn notifications on (shown by itself when the iPhone app was opened from Safari) */
const NT_GUIDE=[['أضف التطبيق إلى الشاشة الرئيسية','في Safari اضغط زر المشاركة، ثم «إضافة إلى الشاشة الرئيسية».','share'],
 ['افتح التطبيق من الشاشة الرئيسية','من الأيقونة الجديدة على الشاشة، وليس من Safari. سجّل الدخول إن طُلب منك.','smartphone'],
 ['فعّل الإشعارات','ارجع إلى «حسابي» واضغط «تفعيل الإشعارات»، ثم «السماح» في نافذة الهاتف.','bell-ring'],
 ['جرّب','اضغط «إشعار تجريبي». يجب أن يصلك خلال ثوانٍ.','send']];
function ntGuideHtml(st){const ios=/iPhone|iPad|iPod/.test(navigator.userAgent),first=ios?0:2;let g=NT.g;if(g==null&&st==='ios-install')g=NT.g=0;
 if(g==null||g<0)return `<button class="btn ntgbtn" data-ntg="${first}"><i data-lucide="circle-help"></i>${ios?'كيف أفعّل الإشعارات على الآيفون؟':'كيف أفعّل الإشعارات؟'}</button>`;
 g=Math.max(g,first);const S=NT_GUIDE[g],last=g===NT_GUIDE.length-1;
 return `<div class="ntguide" role="group" aria-label="خطوات تفعيل الإشعارات"><div class="ntgstep"><span class="ntgnum">${g-first+1}</span><span class="grow"><b>${S[0]}</b><small>${S[1]}</small></span><span class="ntgic"><i data-lucide="${S[2]}"></i></span></div>
 <div class="ntgdots" aria-hidden="true">${NT_GUIDE.slice(first).map((_,i)=>`<i class="${i+first===g?'on':''}"></i>`).join('')}</div>
 <div class="row">${g>first?`<button class="btn" data-ntg="${g-1}">السابق</button>`:''}<button class="btn main" data-ntg="${last?-1:g+1}">${last?'تم':'التالي'}</button></div></div>`}
window.addEventListener('click',e=>{const b=e.target.closest('[data-ntg]');if(!b||!b.closest('#app'))return;e.stopPropagation();NT.g=+b.dataset.ntg;render(true)});
function ntPrefsHtml(){const off=ntPrefsOff(),L=CANW()?NT_MGR:NT_WRK;
 return `<div class="side"><h3>أنواع الإشعارات التي تصل إلى أجهزتي</h3>${L.map(k=>`<label class="aopt"><input type="checkbox" data-ntpref="${k}" data-ffree ${off.includes(k)?'':'checked'}><span><b>${esc(NK[k])}</b></span></label>`).join('')}<p class="note">تبقى كل الإشعارات ظاهرة في الجرس داخل التطبيق.</p></div>`}

/* ---------- events ---------- */
window.addEventListener('click',async e=>{const c=e.target.closest('[data-cnopen]');if(c&&c.closest('#app')){e.stopPropagation();if(Date.now()-(NT.swiped||0)<500)return;if(!orders.some(x=>x.id===c.dataset.cnopen)){if(DB&&!ARC_OK){toast('جارٍ تحميل الأرشيف، حاول بعد لحظة');return}toast('هذه الطلبية لم تعد موجودة');if(CANW())NT_PEND.set(c.dataset.cnid,setTimeout(()=>{NT_PEND.delete(c.dataset.cnid);NT_DEL.add(c.dataset.cnid);ntBadge();if(view==='notes')render(true);DB&&DB.doc('fnotes/'+c.dataset.cnid).delete().catch(()=>{})},0));return}ntOpen('c-'+c.dataset.cnopen);return}const b=e.target.closest('[data-ntopen],[data-ntclear],[data-nton],[data-ntoff],[data-nttest]');if(!b||!b.closest('#app'))return;const d=b.dataset;e.stopPropagation();
 if(d.ntopen!=null){if(Date.now()-(NT.swiped||0)<500)return;const n=fnotes.find(x=>x.id===d.ntopen);if(!n)return;ntRead([n.id]);if(n.k==='brs'||n.k==='bre'){view='wtm';render();window.scrollTo(0,0);return}if(n.k==='pmiss'||n.k==='pgone'){view='reach';render();window.scrollTo(0,0);return}if(n.k==='wx'){if(!wxOpen()){view='wx';render();window.scrollTo(0,0)}return}if(n.k==='newacc'){view='staff';STV.tab='w';STV.sel=null;render();window.scrollTo(0,0);return}if(!ntOpen(n.aid?'a-'+n.aid:n.vid?'v-'+n.vid:n.deal?'d-'+n.oid:n.crid?'r-'+n.crid:n.fid?'f-'+n.fid:n.oid?'o-'+n.oid:''))render(true);return}
 if(d.ntclear!=null){ntClear();return}
 if(d.nton!=null){ntOn();return}if(d.ntoff!=null){ntOff();return}if(d.nttest!=null){ntTest();return}});
window.addEventListener('change',e=>{const t=e.target;if(t.matches&&t.matches('[data-ntpref]'))ntPrefSet(t.dataset.ntpref,t.checked)});

/* ---------- decision of 10/12: a worker's app opens only with notifications on; the manager can exempt a worker ---------- */
const ntExempt=()=>{const id=typeof fMe==='function'&&fMe(),w=id&&staff.workers.find(x=>x.id===id);return !!(w&&w.pushExempt)};
const ntGateOn=()=>!CANW()&&!!(window.AUTH&&AUTH.active())&&!ntExempt()&&NT.dev!=null&&NT.dev!=='on';
async function ntCheck(){if(CANW()||!(window.AUTH&&AUTH.active())||NT.checking)return;NT.checking=true;const was=NT.dev;try{
  await ntDevice();
  if(NT.dev==='on'){try{const s=await ntSub(),r=await AUTH.sb.rpc('push_has_sub',{p_endpoint:s.endpoint});
    if(r&&r.data===false){await s.unsubscribe().catch(()=>{});NT.busy=false;await ntOn(true)}}catch(e){}}   /* the server dropped this device: subscribe again, no question asked */
  if(NT.dev!=='on'&&load('asalat-push',0)==1&&!ntExempt()){store('asalat-push',0);AUTH.sb.rpc('push_lost',{}).then(()=>{},()=>{})}}
 finally{NT.checking=false}if(was!==NT.dev)render(true)}
/* the manager's device: same check, without the gate — a device the server dropped subscribes again, no question asked */
async function ntCheckMgr(){if(!CANW()||!(window.AUTH&&AUTH.active())||NT.mchk)return;NT.mchk=true;try{
  await ntDevice();if(NT.dev==='on'){const s=await ntSub(),r=await AUTH.sb.rpc('push_has_sub',{p_endpoint:s.endpoint});
   if(r&&r.data===false){await s.unsubscribe().catch(()=>{});NT.busy=false;await ntOn(true);await ntDevice();if(['account','settings'].includes(view))render(true)}}}catch(e){}finally{NT.mchk=false}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){ntCheck();ntCheckMgr()}});
const NT_GATE={
 off:['فعّل الإشعارات للدخول','لتصلك الطلبيات والتعديلات والرسائل في وقتها، يجب تفعيل الإشعارات على هذا الهاتف. اضغط الزر ثم اختر «السماح».',true],
 denied:['الإشعارات ممنوعة على هذا الهاتف','فعّلها من إعدادات الهاتف ثم ارجع هنا:<br><b>iPhone:</b> الإعدادات ← الإشعارات ← أصالة ← السماح بالإشعارات.<br><b>Android:</b> اضغط مطولاً على أيقونة التطبيق ← معلومات التطبيق ← الإشعارات ← تشغيل.',false],
 'ios-install':['أضف التطبيق إلى الشاشة الرئيسية','على iPhone تعمل الإشعارات فقط من أيقونة التطبيق:<br>1. افتح هذا الرابط في Safari.<br>2. اضغط زر المشاركة <b>⬆</b>.<br>3. اختر «إضافة إلى الشاشة الرئيسية».<br>4. افتح التطبيق من الأيقونة الجديدة.',false],
 unsupported:['هذا الهاتف لا يدعم الإشعارات','حدّث نظام الهاتف أو استعمل متصفحاً آخر (Chrome أو Safari). إن تعذّر ذلك، اطلب من المدير إعفاءك من الإشعارات.',false]};
function vNtGate(){const g=NT_GATE[NT.dev]||NT_GATE.off;
 return `<div class="login ntgate"><div class="logo"><img src="icons/icon-192.png" alt="" width="72" height="72"></div><div class="side" style="text-align:center"><span class="ntgic"><i data-lucide="bell-ring"></i></span><h2>${g[0]}</h2><p class="note" style="text-align:start;line-height:1.9">${g[1]}</p>
 ${g[2]?'<button class="btn main big" data-nton style="width:100%;justify-content:center"><i data-lucide="bell"></i>تفعيل الإشعارات</button>':'<button class="btn main big" data-ntrecheck style="width:100%;justify-content:center"><i data-lucide="refresh-cw"></i>تحقّق مرة أخرى</button>'}
 <p class="note" style="margin-top:14px">إيقاف الإشعارات بعد تفعيلها يكون بموافقة المدير.</p></div>
 <div class="row" style="justify-content:center"><button class="btn" data-aclogout><i data-lucide="log-out"></i>تسجيل الخروج</button></div></div>`}
window.addEventListener('click',e=>{const b=e.target.closest('[data-ntrecheck]');if(!b)return;e.stopPropagation();ntCheck().then(()=>{if(ntGateOn())toast(NT.dev==='denied'?'ما زالت الإشعارات ممنوعة في إعدادات الهاتف':'لم تُفعَّل الإشعارات بعد')})});

/* the manager swipes a notification to the left to delete it (decision of 13/12): in its place «مُسح الإشعار · تراجع»
   for 4 seconds (model أ), then it is deleted on the server */
(()=>{let row=null,wrap=null,x0=0,y0=0,dx=0,on=false;
 function commit(id){NT_PEND.delete(id);NT_DEL.add(id);if(view==='notes')render(true);if(!DB)return;DB.doc('fnotes/'+id).delete().catch(()=>{NT_DEL.delete(id);if(view==='notes')render(true);toast('تعذّر مسح الإشعار')})}
 function del(id){if(NT_PEND.has(id))return;NT_PEND.set(id,setTimeout(()=>commit(id),4000));if(view==='notes')render(true)}
 document.addEventListener('click',e=>{const b=e.target.closest('[data-ntundo]');if(!b)return;e.stopPropagation();const id=b.dataset.ntundo;clearTimeout(NT_PEND.get(id));NT_PEND.delete(id);if(view==='notes')render(true)},true);
 /* leaving the page: the pending deletions are done at once */
 window.addEventListener('pagehide',()=>{[...NT_PEND.keys()].forEach(id=>{clearTimeout(NT_PEND.get(id));commit(id)})});
 document.addEventListener('pointerdown',e=>{const r=e.target.closest('.ntsw .ntrow');if(!r)return;row=r;wrap=r.parentElement;x0=e.clientX;y0=e.clientY;dx=0;on=false;row.style.transition='none'});
 document.addEventListener('pointermove',e=>{if(!row)return;const mx=e.clientX-x0,my=e.clientY-y0;if(!on){if(Math.abs(mx)<8)return;if(Math.abs(my)>Math.abs(mx)){row=null;return}on=true;try{row.setPointerCapture(e.pointerId)}catch(_){}}
  dx=Math.min(0,mx);row.style.transform=`translateX(${dx}px)`});
 const end=()=>{if(!row)return;const r=row,w=r.offsetWidth,id=wrap.dataset.ntsw;row=null;r.style.transition='transform .2s';if(on)NT.swiped=Date.now();
  if(on&&-dx>w*.35){r.style.transform=`translateX(${-w-20}px)`;setTimeout(()=>del(id),180)}else r.style.transform=''};
 document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end)})();
