/* =====================================================================
   29/12 (asked) — after the signature the client says on his page how he paid and sends the picture: «تحويل بنكي» (the slip of the transfer) or «نقداً» (the receipt he was
   given). It reaches the manager here: he confirms once the money has really arrived, and only then is the payment recorded (deal_set «pay» with pf) and the client thanked.
   d.pf = {id, st:'sent'|'back', how, a, at, why}; the picture is cidp/<order id>.p, and once confirmed cidp/<order id>.<payment id>: read by the manager only.
   ===================================================================== */
const PYF={oid:'',open:false,why:'',busy:false},PYP={};
const pfWait=d=>!!(d&&!d.lost&&d.pf&&d.pf.st==='sent');
const pfDay=t=>new Date(+t).toLocaleDateString('en-CA',{timeZone:'Asia/Dubai'});
async function pyGet(k,v){const K=k+'|'+(v||'');if(PYP[K]!=null)return PYP[K];try{const x=await DB.doc('cidp/'+k).get();PYP[K]=x.exists&&x.data().u||''}catch(e){PYP[K]=''}return PYP[K]}
const pfOkU=u=>/^data:image\/[a-z]+;base64,[A-Za-z0-9+/=]+$/.test(u||'');
function pyZoom(u,t){let el=$('#cidzoom');if(!el){el=document.createElement('div');el.id='cidzoom';el.className='cidzoom';el.setAttribute('role','dialog');document.body.appendChild(el)}el.setAttribute('aria-label',t);el.innerHTML=`<img src="${u}" alt="${t}"><button class="cidzx" data-cidzshut aria-label="إغلاق"><i data-lucide="x"></i></button>`;el.hidden=false;icons()}
/* nothing goes to him by itself: the words are ready, in WhatsApp */
const pyTell=(o,t,c='')=>{const L=CL[o.id],h=prWa(o,`السلام عليكم ${clName(o)}، ${t}${L&&L.token?'\n'+clUrl(L.token):''}`);return h?`<a class="btn ${c}" target="_blank" rel="noopener" href="${h}"><i data-lucide="send"></i>إخبار الزبون</a>`:''};
function pfCard(o){const d=dealOf(o.id);if(d&&!d.lost&&d.pf&&d.pf.st==='back')return `<section class="card dlc"><div class="dlhd"><h3>وصل الدفعة</h3><span class="stc hot">في انتظار الزبون</span></div><p class="note">الدفعة لم تتأكد: <span translate="no">${esc(d.pf.why)}</span></p>${pyTell(o,`لم نتأكد بعد من دفعتك بمبلغ ${dlF(d.pf.a)} درهم: ${d.pf.why}. نرجو إرسال الوصل من جديد من هنا:`,'dlwide')}</section>`;if(!pfWait(d))return'';const f=d.pf,u=PYP[o.id+'.p|'+f.id],dis=PYF.busy?' disabled':'';if(PYF.oid!==f.id)Object.assign(PYF,{oid:f.id,open:false,why:''});
 if(u==null)pyGet(o.id+'.p',f.id).then(()=>{if(view==='deal')render(true)});
 return `<section class="card dlc inc pfc"><div class="dlhd"><h3>الزبون أرسل وصل الدفعة</h3><span class="stc late">تأكد منها</span></div>
 <div class="inr"><span>المبلغ</span><b>${dlDh(f.a)}</b></div><div class="inr"><span>طريقة الدفع</span><b>${DL_HOW[f.how]}</b></div><div class="inr"><span>أرسله</span><b>${dlAt(f.at)}</b></div>
 ${pfOkU(u)?`<button class="inpic pfpic" data-pfa="zoom" aria-label="تكبير الوصل"><img src="${u}" alt="الوصل"></button>`:`<div class="inpic no pfpic">${u===''?'الصورة غير متوفرة':'جارٍ التحميل…'}</div>`}
 ${PYF.open?`<label class="lbl" for="pfwhy">ما المشكلة؟ يقرأها الزبون</label><textarea id="pfwhy" data-pfwhy rows="2" maxlength="300">${esc(PYF.why)}</textarea><p class="crerr" id="pfe" aria-live="polite"></p><button class="btn main dlwide" data-pfa="back"${dis}><i data-lucide="send"></i>حفظ</button><button class="btn dlwide" data-pfa="open">رجوع</button>`
 :`<button class="btn main dlwide" data-pfa="ok"${dis}><i data-lucide="check"></i>تأكيد الدفعة</button><div class="grid2"><button class="btn" data-dled="p"${dis}><i data-lucide="pencil"></i>تعديل المبلغ</button><button class="btn" data-pfa="open"${dis}>لم تصلني</button></div>`}</section>`}
window.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-pfa],[data-pfrc]');if(!b||!b.closest('#app')||!CANW())return;e.stopPropagation();e.preventDefault();const a=b.dataset.pfa,o=orders.find(x=>x.id===DLV.oid),d=o&&dealOf(o.id);if(!d||PYF.busy)return;
 if(a==='zoom'||b.dataset.pfrc){const u=a?PYP[o.id+'.p|'+d.pf.id]:await pyGet(o.id+'.'+b.dataset.pfrc);if(!pfOkU(u)){toast('الصورة غير متوفرة');return}pyZoom(u,'وصل الدفعة');return}
 if(a==='open'){PYF.open=!PYF.open;render(true);return}if(!pfWait(d))return;const f=d.pf;
 if(a==='back'&&!PYF.why.trim()){$('#pfe').textContent='اكتب المشكلة ليعرفها الزبون';$('#pfwhy').focus();return}
 if(a==='ok'&&!(await askDlg({title:'تأكيد الدفعة؟',msg:`تأكد أولاً أن ${dlDh(f.a)} وصلت فعلاً، فالصورة وحدها لا تكفي.`,ok:'تأكيد',cancel:'رجوع'})))return;
 PYF.busy=true;render(true);try{const r=a==='ok'?await dlSet('pay',{a:String(f.a),d:pfDay(f.at),how:f.how,note:'',pf:f.id}):await dlSet('pfback',{id:f.id,why:PYF.why.trim()});if(r)toast(a==='ok'?'تأكدت الدفعة وسُجّلت':'يظهر في صفحة الزبون. أخبره عبر واتساب')}finally{PYF.busy=false;render(true);if(a==='ok')window.scrollTo(0,0)}},true);
document.addEventListener('input',e=>{if(e.target.dataset&&e.target.dataset.pfwhy!=null){PYF.why=e.target.value;const x=$('#pfe');if(x)x.textContent=''}});
