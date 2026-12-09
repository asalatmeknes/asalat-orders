/* =====================================================================
   Notifications (decision of 08/12): the bell in the app + Web Push on phones and computers.
   Logic and data here (NT*), drawing in vNotes / ntDeviceHtml / ntPrefsHtml only.
   - Every notification is a row fnotes/<id> made by the DATABASE (supabase/followups.sql, push.sql):
     one per event and per person, so nothing is sent twice by a sync or a retry.
   - Order events are sent by the manager's app when they happen (sheet issued, recording added,
     edit approved, pause / resume / cancel), through the same offline queue as the follow-ups.
   - Each new row is pushed by the Edge Function "push-send" to the devices of that person.
   ===================================================================== */
const NK={oassign:'طلبية جديدة مسندة إليك',osheet:'تحديث ورقة التصنيع',oedit:'تعديل على طلبية مسندة إليك',orec:'تعليمات أو تسجيل جديد',opause:'إيقاف طلبية',oresume:'استئناف طلبية',ocancel:'إلغاء طلبية',
 assign:'متابعة جديدة مسندة إليك',edit:'تعديل متابعة',reply:'رد المدير على متابعة',note:'رد العامل على متابعة',problem:'إبلاغ عن مشكلة',postpone:'طلب تأجيل متابعة',done:'اكتمال تنفيذ متابعة',
 ready:'متابعة جاهزة للتوصيل',delivered:'تم تسليم متابعة',proposed:'متابعة جديدة سجّلها عامل',reopen:'إعادة فتح متابعة',late:'متابعة متأخرة عن موعدها',collect:'مبلغ للتحصيل قبل التسليم',collected:'تم تحصيل مبلغ متابعة',payok:'يمكن تسليم المتابعة',debt:'مبلغ متابعة لم يُحصَّل بعد',irep:'قسم أنهى عمله على منتج',iready:'منتج جاهز للاعتماد',irepx:'ألغى المدير إبلاغك',chat:'رسائل المحادثة',backup:'فشل النسخ الاحتياطي',test:'إشعار تجريبي'};
const NT_MGR=['irep','iready','problem','note','postpone','done','ready','delivered','collected','debt','proposed','late','backup'];
const NT_WRK=['oassign','oedit','osheet','orec','opause','oresume','ocancel','irepx','chat','assign','edit','reply','ready','collect','payok','reopen','late'];
const NT_ICON=k=>k[0]==='o'?'clipboard-list':k==='backup'?'archive':k==='test'?'bell':k==='late'?'clock':k==='problem'?'triangle-alert':'list-checks';
const ntUnread=()=>fnotes.filter(n=>!n.read).length;
const ntWhat=n=>n.fid?`${fNo(n)}${n.title?' · '+n.title:''}`:n.oid?`${n.dept?n.dept+' · ':''}${n.ono?'طلبية #'+String(n.ono).padStart(3,'0'):'طلبية'}${n.title?' · '+n.title:''}`:(n.title||'');
let NT={busy:false,dev:null};

/* ---------- reading ---------- */
function ntRead(ids){ids=ids.filter(id=>{const n=fnotes.find(x=>x.id===id);return n&&!n.read});if(!ids.length)return;
 fnotes.forEach(n=>{if(ids.includes(n.id))n.read=true});store('asalat-fnotes',fnotes);ntBadge();if(AUTH.sb)AUTH.sb.rpc('fnotes_seen',{p_ids:ids}).then(()=>{}).catch(()=>{})}
function ntBadge(){const n=ntUnread();document.querySelectorAll('[data-bellcnt]').forEach(e=>{e.textContent=n>9?'9+':n;e.hidden=!n});try{if(navigator.setAppBadge){if(n)navigator.setAppBadge(n);else navigator.clearAppBadge()}}catch(e){}}
/* open what a notification is about (also used by the links that the phone notifications carry) */
function ntOpen(target){const m=String(target||'').match(/^#?(f|o|n|c)-?([A-Za-z0-9_-]*)$/);if(!m)return false;
 const go=()=>{if(m[1]==='c'){if(!orders.some(o=>o.id===m[2]))return false;CH.back='home';backView='home';chOpen(m[2]);return true}if(m[1]==='f'){if(!follows.some(f=>f.id===m[2])&&!ftrash.some(f=>f.id===m[2]))return false;FD={menu:false,pdf:null,from:'follows'};curFollow=m[2];view='follow';render();return true}
  if(m[1]==='o'){if(!orders.some(o=>o.id===m[2]))return false;goOrder(m[2]);return true}view='notes';render();return true};
 if(go())return true;let t=0;const iv=setInterval(()=>{if(go()||++t>40)clearInterval(iv)},500);return true}
function ntHash(){if(/^#(f-|o-|n$)/.test(location.hash)){const h=location.hash;try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}ntOpen(h)}}
addEventListener('hashchange',ntHash);
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.type==='open')ntOpen(e.data.url)});

/* ---------- order events (manager) ---------- */
function ntOrder(kind,oid,aud,items){if(!CANW()||!oid)return;fCall('order_notify',{p_order:oid,p_kind:kind,p_aud:aud||null,p_items:items||null,p_eid:null},null,null)}
/* an approved edit = ONE notification with the products that changed */
const NTSNAP={};
function ntSnap(o){NTSNAP[o.id]=Object.fromEntries((o.items||[]).map(it=>[itemUid(it),ntItemSig(it)]))}
const ntItemSig=it=>{const c=JSON.parse(JSON.stringify(it));delete c.media;delete c.stage;delete c.dates;return JSON.stringify(c)};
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
async function ntOn(){if(NT.busy)return;NT.busy=true;try{
  if(!ntCan()){toast(ntIOS()?'على iPhone: أضف التطبيق إلى الشاشة الرئيسية وافتحه من أيقونته أولاً':'هذا المتصفح لا يدعم الإشعارات');return}
  const p=await Notification.requestPermission();if(p!=='granted'){toast('لم يُسمح بالإشعارات. يمكن السماح بها من إعدادات الهاتف');return}
  const key=await ntKey();if(!key){toast('الإشعارات غير مُعدّة في الخادم بعد');return}
  const reg=await navigator.serviceWorker.ready;let sub=await reg.pushManager.getSubscription();
  if(sub&&sub.options&&sub.options.applicationServerKey&&new Uint8Array(sub.options.applicationServerKey).join()!==ub64(key).join()){await sub.unsubscribe();sub=null}
  sub=sub||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:ub64(key)});const j=sub.toJSON();
  const r=await AUTH.sb.rpc('push_sub',{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth,p_ua:navigator.userAgent.slice(0,200)});
  if(r.error)throw r.error;store('asalat-push',1);toast('تم تفعيل الإشعارات على هذا الجهاز')}
 catch(e){console.warn(e);toast('تعذّر تفعيل الإشعارات الآن')}finally{NT.busy=false;await ntDevice();render(true)}}
async function ntOff(quiet){try{const s=await ntSub();if(s){const ep=s.endpoint;await s.unsubscribe().catch(()=>{});if(AUTH.sb)await AUTH.sb.rpc('push_unsub',{p_endpoint:ep})}store('asalat-push',0);if(!quiet)toast('أُوقفت الإشعارات على هذا الجهاز')}catch(e){}if(!quiet){await ntDevice();render(true)}}
async function ntTest(){const r=await AUTH.sb.rpc('notify_me',{p_kind:'test',p_text:'',p_eid:'t'+Date.now().toString(36)+rid(4)});toast(r.error?'تعذّر الإرسال الآن':'أُرسل إشعار تجريبي إلى أجهزتك')}
/* kinds this account does not want on its devices (kept in users/<uid>, read by the server) */
function ntPrefsOff(){const u=typeof me==='function'&&me();return(u&&Array.isArray(u.pushOff))?u.pushOff:[]}
function ntPrefSet(k,on){const u=me();if(!u)return;const s=new Set(u.pushOff||[]);if(on)s.delete(k);else s.add(k);u.pushOff=[...s];putUser(u);render(true)}

/* ---------- drawing ---------- */
function bellBtn(){return `<button class="ib bell" data-view="notes" aria-label="الإشعارات"><i data-lucide="bell"></i><em class="bellcnt" data-bellcnt ${ntUnread()?'':'hidden'}>${ntUnread()>9?'9+':ntUnread()}</em></button>`}
/* read ones stay a week; a test notification goes once it is read (the server removes them too) */
const ntShown=n=>!(n.read&&(n.k==='test'||(n.at||0)<Date.now()-7*864e5));
function vNotes(){const L=fnotes.filter(ntShown).sort((a,b)=>(b.at||0)-(a.at||0));
 return `${back('home','الرئيسية')}<div class="sechead nt-head"><h2>الإشعارات</h2>${ntUnread()?'<button class="btn" data-ntall><i data-lucide="check-check"></i>تحديد الكل كمقروء</button>':''}</div>
 ${L.map(n=>`<button class="item ntrow${n.read?'':' unread'}" data-ntopen="${esc(n.id)}"><span class="ic"><i data-lucide="${NT_ICON(n.k||'')}"></i></span><span class="grow"><b>${esc(NK[n.k]||'إشعار')}</b><small>${esc(ntWhat(n))}</small><small>${n.from?esc(n.from)+' · ':''}${fmtDay(n.at)} ${n.at?new Date(n.at).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}):''}</small></span></button>`).join('')||'<div class="empty">لا توجد إشعارات.</div>'}
 <p class="note nt-foot">تبقى الإشعارات المقروءة أسبوعاً. وصول الإشعار إلى الهاتف لا يعني أنه قُرئ.</p>`}
function ntDeviceHtml(){if(NT.dev==null)ntDevice().then(()=>{if(['account','settings'].includes(view))render(true)});const st=NT.dev;
 const txt={on:'مفعّلة على هذا الجهاز',off:'غير مفعّلة على هذا الجهاز',denied:'ممنوعة من إعدادات الهاتف أو المتصفح','ios-install':'على iPhone تعمل فقط من أيقونة التطبيق على الشاشة الرئيسية',unsupported:'هذا المتصفح لا يدعم الإشعارات'}[st]||'جارٍ التحقق…';
 return `<div class="side"><h3>الإشعارات على هذا الجهاز</h3><div class="frow"><span>الحالة</span><b>${txt}</b></div>
 <div class="row">${st==='on'?'<button class="btn" data-ntoff><i data-lucide="bell-off"></i>إيقاف على هذا الجهاز</button><button class="btn" data-nttest><i data-lucide="send"></i>إشعار تجريبي</button>':st==='off'?'<button class="btn main" data-nton><i data-lucide="bell-ring"></i>تفعيل الإشعارات</button>':''}</div>
 ${st==='denied'?'<p class="note">اسمح بالإشعارات لهذا التطبيق من إعدادات الهاتف، ثم ارجع هنا.</p>':''}<p class="note">يُفعَّل لكل جهاز على حدة، ويُوقَف تلقائياً عند تسجيل الخروج.</p></div>`}
function ntPrefsHtml(){const off=ntPrefsOff(),L=CANW()?NT_MGR:NT_WRK;
 return `<div class="side"><h3>أنواع الإشعارات التي تصل إلى أجهزتي</h3>${L.map(k=>`<label class="aopt"><input type="checkbox" data-ntpref="${k}" data-ffree ${off.includes(k)?'':'checked'}><span><b>${esc(NK[k])}</b></span></label>`).join('')}<p class="note">تبقى كل الإشعارات ظاهرة في الجرس داخل التطبيق.</p></div>`}

/* ---------- events ---------- */
window.addEventListener('click',async e=>{const b=e.target.closest('[data-ntopen],[data-ntall],[data-nton],[data-ntoff],[data-nttest]');if(!b||!b.closest('#app'))return;const d=b.dataset;e.stopPropagation();
 if(d.ntopen!=null){const n=fnotes.find(x=>x.id===d.ntopen);if(!n)return;ntRead([n.id]);if(!ntOpen(n.fid?'f-'+n.fid:n.oid?'o-'+n.oid:''))render(true);return}
 if(d.ntall!=null){ntRead(fnotes.map(n=>n.id));render(true);return}
 if(d.nton!=null){ntOn();return}if(d.ntoff!=null){ntOff();return}if(d.nttest!=null){ntTest();return}});
window.addEventListener('change',e=>{const t=e.target;if(t.matches&&t.matches('[data-ntpref]'))ntPrefSet(t.dataset.ntpref,t.checked)});
