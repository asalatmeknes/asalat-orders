/* ======================================================================
   Accounts (AC01–AC25) — REAL, on Supabase Auth (see js/backend.js and supabase/schema.sql).
   Sign-in with phone or e-mail + password, no SMS. First account = manager; others are workers
   (read only), activated by the manager. Role and status live in the database (table profiles),
   and the database enforces them. Not available in this trial: biometrics, 2-step verification,
   recovery codes by SMS/e-mail (deferred) — a worker who forgot his password gets a temporary
   one from the manager.
   ====================================================================== */
let users=load('asalat-users',[]),session=null,acUI={tab:'phone',reg:false,menu:null,msg:''};
const me=()=>session&&users.find(u=>u.uid===session.uid)||null;
const devName=()=>{const u=navigator.userAgent;return /iPhone/.test(u)?'iPhone':/iPad/.test(u)?'iPad':/Android/.test(u)?'Android':/Mac/.test(u)?'Mac':/Windows/.test(u)?'Windows':'متصفح'};
const normPhone=p=>{let d=digits(p);if(d.startsWith('00'))d=d.slice(2);if(d.startsWith('0'))d='971'+d.slice(1);return d};
function storeUsers(){store('asalat-users',users)}
async function putUser(u){u.ts=Date.now();const i=users.findIndex(x=>x.uid===u.uid);if(i>=0)users[i]=u;else users.push(u);storeUsers();if(!(CANW()||(session&&u.uid===session.uid)))return;if(DB){try{await DB.collection('users').doc(u.uid).set(JSON.parse(JSON.stringify(u)))}catch(e){(putUser.q=putUser.q||new Set()).add(u.uid)}}}
function subUsers(){if(!DB||subUsers.on)return;subUsers.on=1;try{DB.collection('users').onSnapshot(s=>{const rem=s.docs.map(d=>d.data()).filter(u=>u&&u.uid);const m=new Map(users.map(u=>[u.uid,u]));rem.forEach(r=>{const l=m.get(r.uid);if(!l||(r.ts||0)>=(l.ts||0))m.set(r.uid,r)});users=[...m.values()];storeUsers();
  (putUser.q||new Set()).forEach(id=>{const u=users.find(x=>x.uid===id);putUser.q.delete(id);if(u)putUser(u)});acCheck();if(['account'].includes(view))render(true)},()=>{})}catch(e){}}
/* a device removed from the account signs out when it next connects (AC15) */
function acCheck(){const u=me();if(!session||!u)return;const dv=(u.devices||{})[DEV];if(dv&&dv.removed)acDrop('أُزيل هذا الجهاز من الحساب.')}
function acDrop(msg){acUI.msg=msg;session=null;store('asalat-gate-msg',msg);AUTH.logout()}
const acGateOn=()=>!(window.AUTH&&AUTH.active());
async function acTouch(u){u.devices=u.devices||{};const d=u.devices[DEV]||{first:Date.now()};Object.assign(d,{name:d.name||devName(),last:Date.now(),removed:false});u.devices[DEV]=d;await putUser(u)}
const AC_ERR={bad:'رقم الهاتف أو البريد أو كلمة المرور غير صحيحة',pending:'حسابك بانتظار موافقة المدير. أخبر المدير ليفعّله.',suspended:'هذا الحساب موقوف. تواصل مع المدير.',deleted:'هذا الحساب محذوف. تواصل مع المدير.',taken:'رقم الهاتف أو البريد مستعمل في حساب آخر',phone:'أدخل رقم هاتف صحيحاً',short:'كلمة المرور 6 أحرف على الأقل',offline:'لا يوجد اتصال بالإنترنت',nobackend:'لم يُربط التطبيق بقاعدة البيانات بعد',confirm:'خيار تأكيد البريد مفعّل في Supabase. يجب إيقافه.',denied:'ليست لديك صلاحية لهذا الإجراء'};
const acErr=e=>AC_ERR[e&&e.code]||('تعذّر إتمام العملية'+(e&&e.message?' — '+String(e.message).slice(0,140):'، حاول مرة أخرى'));
/* after a real sign-in: this device's account record (name, preferences, devices) */
async function acEnter(){const p=AUTH.profile;if(!p)return;session={uid:p.uid,at:Date.now()};if(!DB&&AUTH.active()&&!AUTH.offline){try{DB=await claude.use('db')}catch(e){}}
 let u=users.find(x=>x.uid===p.uid);
 if(DB){try{const s=await DB.collection('users').doc(p.uid).get();if(s.exists){const r=s.data();const i=users.findIndex(x=>x.uid===p.uid);if(i>=0)users[i]=r;else users.push(r);u=r}}catch(e){}}
 if(!u){u={uid:p.uid,name:p.name||'',phone:p.phone||'',email:p.email||'',photo:'',prefs:{font:prefs.font||'n',lang:prefs.lang||'ar',theme:prefs.theme||'auto'},devices:{},created:Date.now()};users.push(u)}
 Object.assign(u,{name:p.name||u.name,phone:p.phone||u.phone,email:p.email||u.email,role:p.role,status:p.status});
 if(u.prefs){Object.assign(prefs,u.prefs);store('asalat-prefs',prefs);applyFont();applyTheme();applyLang();startTr()}
 document.body.classList.toggle('ro',p.role!=='manager');await acTouch(u)}
async function acLogin(kind,id,pw){acUI.msg='';acUI.ident=id;const b=document.querySelector('[data-aclogin]');if(b)b.disabled=true;
 try{await AUTH.login(kind,id,pw);view='home';toast('مرحباً '+(AUTH.profile.name||''));return true}
 catch(e){acUI.msg=acErr(e);render(true);return false}finally{const b2=document.querySelector('[data-aclogin]');if(b2)b2.disabled=false}}
async function acRegister(f){acUI.msg='';acUI.regf=f;if(!String(f.name||'').trim()){toast('اكتب الاسم');return}
 try{await AUTH.register({name:f.name.trim(),phone:f.phone,email:(f.email||'').trim(),pw:f.pw});acUI.reg=false;view='home';toast('تم إنشاء حساب المدير');return true}
 catch(e){acUI.reg=e.code!=='pending';acUI.msg=e.code==='pending'?'تم إنشاء حسابك. هو الآن بانتظار موافقة المدير، وبعدها تستطيع الدخول.':acErr(e);render(true)}}
function acSavePrefs(){const u=me();if(!u)return;u.prefs={font:prefs.font||'n',lang:prefs.lang||'ar',theme:prefs.theme||'auto'};clearTimeout(acSavePrefs.t);acSavePrefs.t=setTimeout(()=>putUser(u),400)}
/* AC25: nothing unsynced may be left behind when signing out */
const pendingAny=()=>Object.keys(dirty).length+(mediaPending()?1:0)+(putUser.q?putUser.q.size:0);
async function acLogout(){const n=pendingAny();if(n&&CANW()){const go=await askDlg({title:'بيانات غير متزامنة',msg:'توجد تغييرات لم تصل إلى السحابة بعد. لا يمكن تسجيل الخروج قبل مزامنتها، حتى لا تضيع.',ok:navigator.onLine?'مزامنة الآن':'حسناً',cancel:'إلغاء'});if(go&&navigator.onLine){await doRefresh();if(!pendingAny())toast('اكتملت المزامنة، يمكنك تسجيل الخروج الآن')}return false}
 if(!(await askDlg({title:'تسجيل الخروج؟',msg:'تبقى البيانات محفوظة في السحابة، وتعود عند الدخول من جديد.',ok:'تسجيل الخروج'})))return false;await ntOff(true);session=null;await AUTH.logout();return true}
function vLogin(){if(window.AUTH&&AUTH.on&&!AUTH.isReady)return `<div class="login"><div class="logo"><img src="${logoHero()}" alt=""></div><p class="note" style="text-align:center">جارٍ التحميل…</p></div>`;if(acUI.reg)return vRegister();const gm=load('asalat-gate-msg','');if(gm){acUI.msg=acUI.msg||gm;store('asalat-gate-msg','')}
 if(!AUTH.on)return `<div class="login"><div class="logo"><img src="${logoHero()}" alt="${esc(settings.company||'أصالة مكناس')}"></div><h2>تسجيل الدخول</h2><div class="warn">لم يُربط التطبيق بقاعدة البيانات بعد (ملف الإعداد config.js).</div></div>`;
 return `<div class="login"><div class="logo"><img src="${logoHero()}" alt="${esc(settings.company||'أصالة مكناس')}"></div><h2>تسجيل الدخول</h2>
 ${acUI.msg?`<div class="warn" role="alert">${esc(acUI.msg)}</div>`:''}
 <div class="segc" role="tablist"><button data-actab="phone" aria-pressed="${acUI.tab==='phone'}">رقم الهاتف</button><button data-actab="email" aria-pressed="${acUI.tab==='email'}">البريد الإلكتروني</button></div>
 <label class="lbl" for="aid">${acUI.tab==='email'?'البريد الإلكتروني':'رقم الهاتف'}</label><input id="aid" ${acUI.tab==='email'?'type="email" inputmode="email"':'inputmode="tel"'} dir="ltr" lang="en" autocomplete="username" value="${esc(acUI.ident||'')}">
 <label class="lbl" for="apw">كلمة المرور</label><input id="apw" type="password" dir="ltr" autocomplete="current-password">
 <div class="row"><button class="btn main" data-aclogin><i data-lucide="log-in"></i>دخول</button></div>
 <div class="row"><button class="btn" data-acforgot>نسيت كلمة المرور</button></div>
 <div class="row"><button class="btn" data-acreg><i data-lucide="user-plus"></i>إنشاء حساب</button></div></div>`}
function vRegister(){return `<div class="login"><h2>إنشاء حساب</h2><p class="note">أول حساب يُنشأ هو حساب المدير. أي حساب بعده يكون حساب عامل، ولا يعمل حتى يفعّله المدير.</p>
 ${acUI.msg?`<div class="warn" role="alert">${esc(acUI.msg)}</div>`:''}
 <label class="lbl" for="rn">الاسم</label><input id="rn" value="${esc((acUI.regf||{}).name||'')}"><label class="lbl" for="rp">رقم الهاتف (للدخول)</label><input id="rp" inputmode="tel" dir="ltr" lang="en" autocomplete="username" value="${esc((acUI.regf||{}).phone||'')}"><label class="lbl" for="re">البريد الإلكتروني (اختياري)</label><input id="re" type="email" inputmode="email" dir="ltr" lang="en" value="${esc((acUI.regf||{}).email||'')}">
 <label class="lbl" for="rw">كلمة المرور (6 أحرف على الأقل)</label><input id="rw" type="password" dir="ltr" autocomplete="new-password">
 <div class="row"><button class="btn main" data-acregok>إنشاء الحساب</button><button class="btn" data-acregx>إلغاء</button></div></div>`}
/* account page: profile, preferences, security, devices, accounts (manager), work settings (manager) */
function vAccount(){const u=me();if(!u)return '<h2>الحساب</h2>';
 const mgr=ROLE()==='manager',devs=Object.entries(u.devices||{}).filter(([,d])=>!d.removed);
 return `<h2>الحساب</h2><div class="item acard" style="position:relative"><span class="ic acph">${u.photo?`<img src="${u.photo}" alt="">`:'<i data-lucide="user-round"></i>'}</span><div class="grow"><h3 style="margin:0">${esc(u.name||'—')}</h3><small>${mgr?'مدير':'عامل · قراءة فقط'}</small></div>
 <div class="dd"><button class="kebab" data-acmenu aria-label="خيارات الحساب" aria-haspopup="true" aria-expanded="${!!acUI.menu}"><i data-lucide="ellipsis-vertical"></i></button>${acUI.menu?`<div class="ddm" style="inset-inline-start:auto;inset-inline-end:0"><button data-acedit><i data-lucide="pencil"></i> تعديل البيانات الشخصية</button><button data-acphoto><i data-lucide="camera"></i> الصورة الشخصية</button></div>`:''}</div></div>
 ${acUI.edit?`<div class="side"><h3>البيانات الشخصية</h3><label class="lbl" for="acn">الاسم</label><input id="acn" data-acf="name" value="${esc(u.name)}"><label class="lbl" for="acp">رقم الهاتف (للدخول)</label><input id="acp" data-acf="phone" value="${esc(u.phone)}" inputmode="tel" dir="ltr" lang="en"><label class="lbl" for="ace">البريد الإلكتروني</label><input id="ace" data-acf="email" value="${esc(u.email)}" type="email" dir="ltr" lang="en">
 <div class="row"><button class="btn main" data-acsave><i data-lucide="save"></i>حفظ</button><button class="btn" data-aceditx>إلغاء</button></div><p class="note">بعد تغيير الهاتف يكون الدخول بالرقم الجديد.</p></div>`:''}
 ${langCard()}${mgr?themeCard():acPrefs()}${ntDeviceHtml()}
 <div class="side"><h3>الأمان</h3><div class="row"><button class="btn" data-acpw><i data-lucide="key-round"></i>تغيير كلمة المرور</button></div><p class="note">الدخول بالبصمة والتحقق بخطوتين مؤجلان.</p></div>
 <div class="side"><h3>الأجهزة المتصلة (${devs.length})</h3>${devs.map(([id,d])=>`<div class="item"><span class="ic"><i data-lucide="smartphone"></i></span><span class="grow"><b>${esc(d.name||'جهاز')}${id===DEV?' · هذا الجهاز':''}</b><small>آخر استعمال: ${dtDay(d.last)}</small></span>${id===DEV?'':`<button class="btn" data-acdevx="${id}">إزالة</button>`}</div>`).join('')}<p class="note">يمكن الدخول من عدة أجهزة. الجهاز المُزال يخرج من الحساب عند اتصاله.</p></div>
 ${mgr?acWorkers():''}
 <div class="row"><button class="btn" data-aclogout><i data-lucide="log-out"></i>تسجيل الخروج</button></div>`}
/* decision of 10/12: the manager chooses light / dark on his account page (moved from the settings page) */
function themeCard(){return `<div class="side"><h3>المظهر</h3><div class="segc">${[['auto','حسب الهاتف'],['light','فاتح'],['dark','داكن']].map(([k,n])=>`<button data-pref="theme:${k}" aria-pressed="${(prefs.theme||'auto')===k}">${n}</button>`).join('')}</div><p class="note">خاص بك على هذا الجهاز، ولا يغيّر شيئاً عند العمال.</p></div>`}
function acPrefs(){return `<div class="side"><h3>تفضيلاتي</h3><span class="lbl">حجم الخط</span><div class="fsz" role="group" aria-label="حجم الخط">${[['n','متوسط',22],['l','كبير',28],['xl','كبير جداً',34]].map(([k,n,z])=>`<button data-fsz="${k}" aria-pressed="${(prefs.font||'n')===k}"><b style="font-size:${z}px">Aa</b><span>${n}</span></button>`).join('')}</div>

 <span class="lbl">المظهر</span><div class="segc">${[['auto','حسب الهاتف'],['light','فاتح'],['dark','داكن']].map(([k,n])=>`<button data-pref="theme:${k}" aria-pressed="${(prefs.theme||'auto')===k}">${n}</button>`).join('')}</div>${me()?'<p class="note">تُحفظ مع حسابك وتعود على أي جهاز تدخل منه.</p>':''}</div>`}
function acWork(){return `<details class="side" data-acwork ${acUI.work?'open':''}><summary><b>القيم الافتراضية</b></summary>
 <h3 style="margin-top:18px">القيم الافتراضية للصالون الجديد</h3>
 <div class="grid2">${[['sd','depth','عمق الجلسة'],['sh','height','ارتفاع القاعدة'],['sc','corner','مقاس الزاوية'],['sb','box','عرض البوكس'],['sa','arm','عرض المسند'],['sbt','backT','سمك الظهر'],['sbh','backH','ارتفاع الظهر']].map(([id,k,l])=>`<div><label class="lbl" for="${id}">${l}</label><div class="unit"><input id="${id}" data-set="${k}" inputmode="decimal" lang="en" dir="ltr" value="${esc(settings[k])}"><span>cm</span></div></div>`).join('')}</div>${tmEditor()}</details>`}
/* AC20–AC23: accounts (manager). Permissions: manager = everything; worker = read only (decision of 08/12) */
function acWorkers(){const P=(AUTH.profiles||[]).filter(p=>p.uid!==AUTH.user.id&&p.status!=='deleted');const st={pending:'<span class="hot">بانتظار الموافقة</span>',active:'نشط · قراءة فقط',suspended:'<span class="hot">موقوف</span>'};
 return `<div class="side"><h3>حسابات العمال</h3>${P.map(p=>{const wk=staff.workers.find(w=>w.id===p.worker_id);return `<div class="item" style="flex-wrap:wrap"><span class="ic"><i data-lucide="${p.status==='active'?'user':p.status==='pending'?'user-plus':'user-x'}"></i></span><span class="grow" style="flex:1 1 60%"><b>${esc(p.name||'—')}</b><small><span dir="ltr">${esc(p.phone||p.email||'')}</span>${wk?' · '+esc(wk.name):''} · ${st[p.status]||esc(p.status)}</small></span>
  <span class="row" style="margin:6px 0 0;gap:6px;flex-wrap:wrap;width:100%">${p.status==='pending'?`<button class="btn main" data-acok="${p.uid}">تفعيل</button>`:`<button class="btn" data-acsusp="${p.uid}">${p.status==='suspended'?'إعادة التفعيل':'إيقاف'}</button>`}<button class="btn" data-actmp="${p.uid}">كلمة مرور مؤقتة</button><button class="btn dang" data-acdel="${p.uid}">حذف</button></span></div>`}).join('')||'<p class="note">لا توجد حسابات عمال بعد.</p>'}
${(()=>{const D=(AUTH.profiles||[]).filter(p=>p.uid!==AUTH.user.id&&p.status==='deleted'&&p.role!=='manager');return D.length?`<details class="acdel"><summary><i data-lucide="archive"></i>الحسابات المحذوفة <span class="acdn">${D.length}</span><i data-lucide="chevron-down" class="acchev"></i></summary>${D.map(p=>{const wk=staff.workers.find(w=>w.id===p.worker_id);return `<div class="sw one acsw"><div class="acts"><button class="a-del" data-acpurge="${p.uid}"><i data-lucide="trash-2"></i>حذف نهائي</button></div><div class="item acdrow"><span class="grow"><b>${esc(p.name||'—')}</b><small><span dir="ltr">${esc(p.phone||p.email||'')}</span>${wk?' · '+esc(wk.name):' · غير مربوط'}${p.updated_at?' · حُذف '+fmtDay(new Date(p.updated_at).getTime()):''}</small></span><button class="btn acrs" data-acrestore="${p.uid}">استرجاع</button></div></div>`}).join('')}</details>`:''})()}
 <div class="row"><button class="btn" data-acnewworker><i data-lucide="user-plus"></i>حساب عامل جديد</button></div><p class="note">العامل يرى الطلبيات والأوراق دون أي تعديل. إيقاف الحساب أو حذفه لا يحذف أي بيانات. إذا نسي العامل كلمة المرور، أعطه كلمة مرور مؤقتة.</p></div>`}
window.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||!b.closest('#app'))return;const d=b.dataset,v=id=>{const x=document.getElementById(id);return x?x.value:''};
 const hit=k=>d[k]!=null;if(!['acmenu','acedit','aceditx','actab','aclogin','acforgot','acreg','acregok','acregx','acsave','acphoto','acpw','acdevx','aclogout','acsusp','acok','actmp','acdel','acrestore','acpurge','acnewworker'].some(hit))return;e.stopPropagation();
 const P=uid=>(AUTH.profiles||[]).find(x=>x.uid===uid);
 try{
 if(hit('acmenu')){acUI.menu=!acUI.menu;render(true)}
 else if(hit('acedit')){acUI.menu=false;acUI.edit=true;render(true)}
 else if(hit('aceditx')){acUI.edit=false;render(true)}
 else if(hit('actab')){acUI.tab=d.actab;acUI.msg='';render(true)}
 else if(hit('aclogin'))await acLogin(acUI.tab,v('aid'),v('apw'));
 else if(hit('acforgot')){acUI.msg='لا تُرسل رسائل استرجاع في هذه النسخة. اطلب من المدير كلمة مرور مؤقتة، ثم غيّرها من صفحة الحساب.';render(true)}
 else if(hit('acreg')){acUI.reg=true;acUI.msg='';render(true)}
 else if(hit('acregx')){acUI.reg=false;acUI.msg='';render(true)}
 else if(hit('acregok'))await acRegister({name:v('rn'),phone:v('rp'),email:v('re'),pw:v('rw')});
 else if(hit('acsave')){const u=me();if(!u)return;const f={};document.querySelectorAll('[data-acf]').forEach(x=>f[x.dataset.acf]=x.value.trim());if(normPhone(f.phone).length<8){toast('أدخل رقم هاتف صحيحاً');return}
  b.disabled=true;try{await AUTH.setMyContact(f);Object.assign(u,f);await putUser(u);acUI.edit=false;render(true);toast('تم حفظ البيانات')}catch(er){toast(acErr(er))}finally{b.disabled=false}}
 else if(hit('acphoto')){acUI.menu=false;const u=me();if(!u)return;const i=document.createElement('input');i.type='file';i.accept='image/*';i.style.display='none';document.body.appendChild(i);i.onchange=async()=>{const f=i.files[0];i.remove();if(!f)return;try{u.photo='data:image/jpeg;base64,'+await b64(await imgResize(f,256,.8));await putUser(u);render(true)}catch(er){toast('تعذّر قراءة الصورة')}};i.click()}
 else if(hit('acpw')){const old=await askDlg({title:'تغيير كلمة المرور',msg:'أدخل كلمة المرور الحالية.',input:'password',ok:'متابعة'});if(old==null)return;
  const nw=await askDlg({title:'كلمة المرور الجديدة',msg:'6 أحرف على الأقل.',input:'password',ok:'حفظ'});if(nw==null)return;if(nw.length<6){toast('كلمة المرور 6 أحرف على الأقل');return}
  try{await AUTH.changeMyPassword(old,nw);toast('تم تغيير كلمة المرور')}catch(er){toast(er.code==='bad'?'كلمة المرور الحالية غير صحيحة':acErr(er))}}
 else if(hit('acdevx')){const u=me();if(!u||!u.devices[d.acdevx])return;if(!(await askDlg({title:'إزالة الجهاز؟',msg:(u.devices[d.acdevx].name||'جهاز')+' سيخرج من الحساب عند اتصاله.',ok:'إزالة',danger:1})))return;u.devices[d.acdevx].removed=true;await putUser(u);render(true)}
 else if(hit('aclogout'))await acLogout();
 else if(hit('acok')){const p=P(d.acok);if(!p)return;await AUTH.setProfile(p.uid,{status:'active',role:'worker'});render(true);toast('تم تفعيل حساب '+(p.name||''))}
 else if(hit('acsusp')){const p=P(d.acsusp);if(!p)return;const on=p.status!=='suspended';if(!(await askDlg({title:on?'إيقاف حساب العامل؟':'إعادة تفعيل الحساب؟',msg:on?`${p.name} لن يستطيع الدخول، ويخرج فوراً من أجهزته. لا تُحذف أي بيانات.`:`${p.name} يستطيع الدخول من جديد.`,ok:on?'إيقاف':'إعادة التفعيل'})))return;await AUTH.setProfile(p.uid,{status:on?'suspended':'active'});render(true)}
 else if(hit('acpurge')){const p=P(d.acpurge);if(!p)return;if(!(await askDlg({title:`حذف ${p.name||'الحساب'} نهائياً؟`,msg:'لا يمكن استرجاعه أبداً. يتحرر رقم هاتفه لحساب جديد. الطلبيات والمراحل والرسائل القديمة تبقى باسمه.',ok:'حذف نهائي',cancel:'رجوع',danger:1})))return;try{await AUTH.purgeProfile(p.uid);toast('حُذف حساب '+(p.name||'')+' نهائياً')}catch(err){toast('تعذّر الحذف النهائي')}render(true)}
 else if(hit('acrestore')){const p=P(d.acrestore);if(!p)return;if(!(await askDlg({title:`استرجاع حساب ${p.name||''}؟`,msg:'يرجع نشطاً ويدخل بنفس رقمه وكلمة مروره. لا تتغير أي بيانات.',ok:'استرجاع'})))return;try{await AUTH.setProfile(p.uid,{status:'active',role:'worker'});toast('رجع حساب '+(p.name||'')+' نشطاً')}catch(err){toast('تعذّر الاسترجاع')}render(true)}
 else if(hit('acdel')){const p=P(d.acdel);if(!p)return;if(!(await askDlg({title:'حذف حساب العامل؟',msg:`${p.name} لن يستطيع الدخول بعد الآن. لا تُحذف أي طلبيات أو بيانات.`,ok:'حذف',danger:1})))return;await AUTH.setProfile(p.uid,{status:'deleted'});render(true)}
 else if(hit('actmp')){const p=P(d.actmp);if(!p)return;const pw=await askDlg({title:'كلمة مرور مؤقتة لـ '+(p.name||''),msg:'6 أحرف على الأقل. أعطها للعامل، ويغيّرها من صفحة الحساب بعد الدخول.',input:'text',ok:'حفظ'});if(pw==null)return;if(pw.length<6){toast('كلمة المرور 6 أحرف على الأقل');return}await AUTH.setPassword(p.uid,pw);toast('تم حفظ كلمة المرور المؤقتة')}
 else if(hit('acnewworker')){const name=await askDlg({title:'حساب عامل جديد',msg:'اسم العامل',input:'text',ok:'متابعة'});if(!name)return;const ph=await askDlg({title:'هاتف العامل',msg:'يستعمله للدخول.',input:'text',ok:'متابعة'});if(!ph)return;if(normPhone(ph).length<8){toast('أدخل رقم هاتف صحيحاً');return}
  const pw=await askDlg({title:'كلمة مرور مؤقتة',msg:'6 أحرف على الأقل. يغيّرها العامل بعد الدخول.',input:'text',ok:'إنشاء'});if(pw==null)return;if(pw.length<6){toast('كلمة المرور 6 أحرف على الأقل');return}
  const wk=staff.workers.find(w=>w.name.trim()===name.trim());toast('جارٍ إنشاء الحساب…');await AUTH.createWorker({name:name.trim(),phone:ph,pw,workerId:wk?wk.id:''});render(true);toast('أُنشئ حساب العامل وهو نشط')}
 }catch(er){console.error(er);toast(acErr(er))}},true);
/* leaving the account page with unsaved personal data asks to save or not (08/12) */
const acDirty=()=>{if(!acUI.edit)return false;const u=me();if(!u)return false;return [...document.querySelectorAll('[data-acf]')].some(x=>x.value.trim()!==String(u[x.dataset.acf]||'').trim())};
EDITS.push({dirty:acDirty,save:async()=>{const b=document.querySelector('[data-acsave]');if(b)b.click();await sleep(800)},discard:()=>{acUI.edit=false}});
/* account events from the server */
if(window.AUTH)AUTH.onChange(async why=>{if(WM)return;
 if(why==='signin'){await acEnter();render()}
 else if(why==='blocked'){acDrop(AC_ERR[(AUTH.profile||{}).status]||'تم إيقاف الوصول لهذا الحساب.')}
 else if(why==='profiles'){if(view==='account')render(true)}});

/* V6-D09 units */
