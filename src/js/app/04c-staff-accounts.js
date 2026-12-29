/* =====================================================================
   A worker and his login account are one thing (accounts.sql, decision of 13/12):
   - «العمال والصلاحيات» shows each worker with his account; «عامل جديد» creates both, linked
   - registrations wait for the manager at the top: choose the department, approve
   - an account without a worker (or a worker without an account) is shown to be fixed
   - removing a worker deletes his account (both restorable), «الحسابات المحذوفة» are here
   ===================================================================== */
const acOf=wid=>wid?(AUTH.profiles||[]).find(p=>p.worker_id===wid&&p.role!=='manager'&&p.status!=='deleted'):null;
const acMine=p=>window.AUTH&&AUTH.user&&p.uid===AUTH.user.id;
const acWaiting=()=>(AUTH.profiles||[]).filter(p=>p.role!=='manager'&&!acMine(p)&&(p.status==='pending'||((p.status==='active'||p.status==='suspended')&&!staff.workers.some(w=>w.id===p.worker_id))));
const acGoneList=()=>(AUTH.profiles||[]).filter(p=>p.role!=='manager'&&!acMine(p)&&p.status==='deleted');
function stAccBadge(w){const p=acOf(w.id);return !p?'<span class="stbd stwarn">بدون حساب</span>':p.status==='suspended'?'<span class="stbd stwarn">موقوف</span>':''}
const stDeptOpts=sel=>`<option value="">اختر القسم…</option>${staff.depts.map(d=>`<option value="${esc(d.id)}" ${sel===d.id?'selected':''}>${esc(d.name||'قسم بدون اسم')}</option>`).join('')}`;

/* top of the workers list: registrations to approve, accounts to link */
function stWaitingHtml(){const L=acWaiting();if(!L.length)return'';
 return `<div class="stct">بانتظار الموافقة (${L.length})</div>${L.map(p=>{const pend=p.status==='pending';return `<div class="stpend"><b>${esc(p.name||'—')}</b> <small dir="ltr">${esc(p.phone||p.email||'')}</small>
  <small class="stpendwhy">${pend?'سجّل بنفسه وينتظر موافقتك':'حساب غير مربوط بعامل: لا تظهر له مراحل قسمه'}</small>
  <select data-stpd="${p.uid}" aria-label="قسم ${esc(p.name||'')}">${stDeptOpts('')}</select>
  <div class="row" style="margin:8px 0 0;gap:6px">${pend?`<button class="btn dang" data-strej="${p.uid}">رفض</button>`:''}<button class="btn main" data-stapr="${p.uid}">${pend?'موافقة':'ربط'}</button></div></div>`}).join('')}`}

/* bottom of the workers list: deleted accounts (restore / swipe to delete for good) */
function stGoneHtml(){const D=acGoneList();if(!D.length)return'';
 return `<details class="acdel"><summary><i data-lucide="archive"></i>الحسابات المحذوفة <span class="acdn">${D.length}</span><i data-lucide="chevron-down" class="acchev"></i></summary>${D.map(p=>{const wk=(staff.gone||[]).find(w=>w.id===p.worker_id)||staff.workers.find(w=>w.id===p.worker_id);
  return `<div class="sw one acsw"><div class="acts"><button class="a-del" data-acpurge="${p.uid}"><i data-lucide="trash-2"></i>حذف نهائي</button></div><div class="item acdrow"><span class="grow"><b>${esc(p.name||'—')}</b><small><span dir="ltr">${esc(p.phone||p.email||'')}</span>${wk&&wk.dept?' · '+esc(dName(wk.dept)):''}${p.updated_at?' · حُذف '+fmtDay(new Date(p.updated_at).getTime()):''}</small></span><button class="btn acrs" data-acrestore="${p.uid}">استرجاع</button></div></div>`}).join('')}</details>`}

/* the account card in a worker's page */
function stAccCard(w){const p=acOf(w.id);
 if(!p)return `<div class="stct">حساب الدخول</div><div class="stcard"><p class="note" style="margin:0 0 8px">ليس له حساب دخول بعد. لكل عامل حساب.</p><button class="btn main" data-stmkacc="${esc(w.id)}"><i data-lucide="user-plus"></i>إنشاء حساب له</button></div>`;
 const st={active:'نشط · قراءة فقط',suspended:'موقوف'}[p.status]||p.status;
 return `<div class="stct">حساب الدخول</div><div class="stcard"><div class="stit"><span>الهاتف</span><b dir="ltr">${esc(p.phone||p.email||'')}</b></div><div class="stit"><span>الحالة</span><b>${esc(st)}</b></div>
  <div class="row" style="margin:8px 0 0;gap:6px"><button class="btn" data-acsusp="${p.uid}">${p.status==='suspended'?'إعادة التفعيل':'إيقاف'}</button><button class="btn" data-actmp="${p.uid}">كلمة مرور مؤقتة</button></div></div>`}

/* «عامل جديد»: the worker and his account together */
function vStaffNew(){const f=STV.nw||(STV.nw={name:'',dept:'',phone:'',pw:''});
 return `<div class="srow"><button class="nav prev" data-stnwback><i data-lucide="chevron-right"></i>العمال</button></div><h2 style="margin-top:10px">عامل جديد</h2>
 <div class="stcard"><label class="stit"><span>الاسم</span><input data-stnw="name" value="${esc(f.name)}" placeholder="اسم العامل"></label>
 <label class="stit"><span>القسم</span><select data-stnw="dept">${stDeptOpts(f.dept)}</select></label>
 <label class="stit"><span>الهاتف<small>يستعمله للدخول</small></span><input data-stnw="phone" dir="ltr" inputmode="tel" value="${esc(f.phone)}" placeholder="05xxxxxxxx"></label>
 <label class="stit"><span>كلمة مرور مؤقتة<small>6 أحرف على الأقل، يغيّرها بعد الدخول</small></span><input data-stnw="pw" value="${esc(f.pw)}" autocomplete="off"></label></div>
 <button class="btn main" data-stnwsave style="width:100%;margin-top:12px"><i data-lucide="user-plus"></i>إضافة العامل وحسابه</button>
 <p class="note">يُنشأ العامل وحسابه معاً، مربوطين. يدخل العامل بهذا الهاتف وكلمة المرور.</p>`}

async function stReloadStaff(){try{if(DB){const s=await DB.doc('meta/staff').get();const d=s&&s.exists?s.data()||{}:null;if(d){staff={depts:Array.isArray(d.depts)?d.depts:[],workers:Array.isArray(d.workers)?d.workers:[],gone:Array.isArray(d.gone)?d.gone:[]};store('asalat-staff',staff)}}}catch(e){}}
const stAccErr=e=>{const m=(e&&(e.message||e.code))||'';return /no_dept/.test(m)?'اختر القسم أولاً':/worker_taken/.test(m)?'هذا العامل مربوط بحساب آخر':/taken/.test(m)?'هذا الهاتف مستعمل في حساب آخر':/phone/.test(m)?'رقم الهاتف غير صحيح':/short/.test(m)?'كلمة المرور 6 أحرف على الأقل':'تعذّر الحفظ، حاول لاحقاً'};

window.addEventListener('click',async e=>{const b=e.target.closest('[data-stapr],[data-strej],[data-stnwsave],[data-stnwback],[data-stmkacc]');if(!b||!b.closest('#app')||view!=='staff')return;e.stopPropagation();const d=b.dataset;
 if(d.stnwback!=null){STV.sel=null;STV.nw=null;render();return}
 if(d.stapr){const p=(AUTH.profiles||[]).find(x=>x.uid===d.stapr),sel=document.querySelector(`[data-stpd="${d.stapr}"]`),dep=sel&&sel.value;if(!p)return;if(!dep){toast('اختر القسم أولاً');sel&&sel.focus();return}
  b.disabled=true;try{await AUTH.linkWorker(p.uid,dep,p.name,p.worker_id||'');await stReloadStaff();toast((p.status==='pending'?'وافقت على ':'رُبط ')+(p.name||'')+' · '+dName(dep))}catch(er){toast(stAccErr(er));b.disabled=false}render(true);return}
 if(d.strej){const p=(AUTH.profiles||[]).find(x=>x.uid===d.strej);if(!p)return;if(!(await askDlg({title:`رفض طلب ${p.name||''}؟`,msg:'لا يستطيع الدخول. يبقى في «الحسابات المحذوفة» ويمكن استرجاعه.',ok:'رفض',cancel:'رجوع',danger:1})))return;
  try{await AUTH.setProfile(p.uid,{status:'deleted'});toast('رُفض طلب '+(p.name||''))}catch(er){toast(stAccErr(er))}render(true);return}
 if(d.stnwsave!=null){const f=STV.nw||{};if(!String(f.name||'').trim()){toast('اكتب الاسم أولاً');return}if(!f.dept){toast('اختر القسم أولاً');return}
  b.disabled=true;try{await AUTH.createWorker({name:f.name.trim(),phone:f.phone,pw:f.pw,dept:f.dept});await stReloadStaff();toast('أُضيف '+f.name.trim()+' وحسابه');STV.nw=null;STV.sel=null;STV.dep=f.dept}catch(er){toast(stAccErr(er));b.disabled=false}render(true);return}
 if(d.stmkacc){const w=staff.workers.find(x=>x.id===d.stmkacc);if(!w)return;if(!w.dept){toast('اختر قسمه واحفظ أولاً');return}
  const ph=await askDlg({title:'هاتف '+(w.name||'العامل'),msg:'يستعمله للدخول.',input:'text',ok:'متابعة'});if(!ph)return;
  const pw=await askDlg({title:'كلمة مرور مؤقتة',msg:'6 أحرف على الأقل. يغيّرها العامل بعد الدخول.',input:'text',ok:'إنشاء'});if(pw==null)return;
  try{await AUTH.createWorker({name:w.name,phone:ph,pw,workerId:w.id,dept:w.dept});await stReloadStaff();toast('أُنشئ حساب '+(w.name||''))}catch(er){toast(stAccErr(er))}render(true);return}},true);
document.addEventListener('input',e=>{const t=e.target;if(view!=='staff'||!t.dataset||t.dataset.stnw==null)return;(STV.nw||(STV.nw={}))[t.dataset.stnw]=t.value});
document.addEventListener('change',e=>{const t=e.target;if(view!=='staff'||!t.dataset||t.dataset.stnw==null)return;(STV.nw||(STV.nw={}))[t.dataset.stnw]=t.value});
