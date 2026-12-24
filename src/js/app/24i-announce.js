/* =====================================================================
   25/12 (asked; chosen on the model «زر الإعلان للجميع») — «إعلان للجميع»: a message of the manager to all the workers, about no order
   («عيد مبارك سعيد»، «انتباه، أمطار غداً»). A golden button in the head of his home page, beside the account; sent now or at a chosen time.
   The worker gets a notification in his language and a window in the middle of the app until he presses «فهمت» (a warning 24 h, the rest 3 days;
   several: one after the other, the newest first). The manager sees who read it, can cancel a planned one and stop a sent one.
   Data: ann/<id> (manager), annr/<id> (one row per worker); written only by supabase/announce.sql.
   ===================================================================== */
let ANN=load('asalat-ann',[]),ANR=load('asalat-annr',[]),ANF=null;
const AN_K={c:['party-popper','تهنئة'],w:['triangle-alert','تنبيه'],i:['megaphone','إعلان']};
/* the ready sentences, with their translations: no translation service is needed for them */
const AN_READY=[['c','عيد مبارك سعيد','ዒድ ሙባረክ','Eid Mubarak'],['w','انتباه، أمطار غداً','ተጠንቀቁ፣ ነገ ዝናብ ይዘንባል','Take care, rain tomorrow'],['i','غداً عطلة رسمية','ነገ የበዓል ቀን ነው፣ ሥራ የለም','Tomorrow is a public holiday']];
/* what the reader sees: in his language when there is a translation, as it was written otherwise */
const anText=(x,tr)=>{const L=langOf(prefs.lang);return (tr||{})[L]||(L==='fr'&&(tr||{}).en)||x||''};
const anAt=t=>`<bdi>${fmtDay(t).slice(0,5)} ${new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Dubai'})}</bdi>`;
function annBtn(){return CANW()?'<button class="ib annb" data-an="new" aria-label="إعلان للجميع"><i data-lucide="megaphone"></i></button>':''}
function subAnn(){if(!DB||subAnn.on||!window.AUTH||!AUTH.active())return;subAnn.on=1;
 try{if(CANW())DB.collection('ann').onSnapshot(s=>{ANN=s.docs.map(d=>d.data()).filter(x=>x&&x.id);store('asalat-ann',ANN);anList()},()=>{})}catch(e){}
 try{DB.collection('annr').onSnapshot(s=>{ANR=s.docs.map(d=>d.data()).filter(x=>x&&x.id);store('asalat-annr',ANR);if(CANW())anList();else anPop()},()=>{})}catch(e){}}
if(window.AUTH&&AUTH.ready)AUTH.ready.then(()=>{let n=0;const go=()=>{if(DB&&AUTH.active()){subAnn();anPop()}else if(++n<120)setTimeout(go,700)};go()});

/* ---------- the manager: write and send ---------- */
const anOpen=()=>!$('#shsheet').hidden&&!!$('#shbox .anb');
const anClose=()=>{$('#shsheet').hidden=true;ANF=null};
const anHead=t=>`<h3 id="shtt">${t}</h3>`;
const anCount=()=>new Set((AUTH.profiles||[]).filter(p=>p.role==='worker'&&p.status==='active').map(p=>p.uid)).size;
/* a day and a time in Dubai → the moment */
const anDue=f=>Date.parse(`${f.d}T${f.t}:00+04:00`);
function anForm(){const f=ANF;cncSheet(`${anHead('إعلان للجميع')}<div class="shb anb" data-anv="form">
 <div class="anc" role="group" aria-label="النوع">${Object.entries(AN_K).map(([k,[i,n]])=>`<button class="btn" data-an="k:${k}" aria-pressed="${f.k===k}"><i data-lucide="${i}"></i>${n}</button>`).join('')}</div>
 <label class="anl" for="antx">الرسالة</label><div class="anc">${AN_READY.map((r,i)=>`<button class="btn" data-an="r:${i}"><span translate="no">${esc(r[1])}</span></button>`).join('')}</div>
 <textarea id="antx" rows="3" maxlength="200" placeholder="اكتب رسالتك">${esc(f.x)}</textarea>
 <div class="anl">وقت الإرسال</div><div class="anc"><button class="btn" data-an="w:now" aria-pressed="${!f.later}">الآن</button><button class="btn" data-an="w:later" aria-pressed="${!!f.later}">في موعد أحدده</button></div>
 ${f.later?`<div class="and"><input type="date" id="andd" aria-label="اليوم" min="${atToday()}" max="${atAdd(atToday(),59)}" value="${f.d}"><input type="time" id="andt" step="300" aria-label="الساعة" value="${f.t}"></div>`:''}
 <p class="note">يصل إلى كل العمال، ولكل عامل بلغته.</p><p class="anerr" role="alert" hidden></p>
 <button class="btn main big ango" data-an="send"${f.busy?' disabled':''}><i data-lucide="${f.later?'calendar-clock':'send'}"></i>${f.busy?'جارٍ الإرسال…':f.later?'جدولة الإرسال':'إرسال'}</button>
 <button class="btn" data-an="list" style="width:100%;justify-content:center;margin-top:8px"><i data-lucide="history"></i>الإعلانات السابقة</button></div><button class="btn cancel" data-an="x">إغلاق</button>`)}
function anErr(t){const e=$('#shbox .anerr');if(e){e.textContent=t;e.hidden=false}else toast(t)}
/* Amharic and English, once, before it is sent; when the service does not answer, the message goes as it was written */
async function anTr(x){const r=AN_READY.find(y=>y[1]===x);if(r)return{am:r[2],en:r[3]};
 try{const q=await fetch(voUrl(),{method:'POST',headers:await voHead(),body:JSON.stringify({tr:x}),signal:AbortSignal.timeout(12000)});const d=await q.json();return q.ok&&d.tr?d.tr:null}catch(e){return null}}
async function anSend(){const f=ANF;if(!f||f.busy)return;const x=f.x.trim();if(!x){anErr('اكتب الرسالة أولاً');return}
 const due=f.later?anDue(f):null;if(f.later&&!(due>Date.now())){anErr('اختر وقتاً لم يمضِ بعد');return}
 if(!navigator.onLine){anErr('يحتاج اتصالاً بالإنترنت');return}
 f.busy=1;anForm();const tr=await anTr(x);f.id=f.id||'b'+Date.now().toString(36)+rid(4).toLowerCase();
 try{const r=await crRpc('ann_save',{p:{id:f.id,k:f.k,x,tr:tr||{},due},p_eid:null});ANF=null;AN1=f.later?'':f.id;toast((f.later?'تمت الجدولة':'أُرسل الإعلان إلى كل العمال')+(tr?'':'. تعذّرت الترجمة، فيصل كما كتبته'));anList(true)}
 catch(e){f.busy=0;if(ANF===f&&anOpen())anForm();const m=(e&&e.message)||'';anErr(/nobody/.test(m)?'لا يوجد عمال بحسابات مفعّلة':/past/.test(m)?'اختر وقتاً لم يمضِ بعد':/forbidden/.test(m)?'لا تملك صلاحية هذا الإجراء':'تعذّر الإرسال الآن، حاول مرة أخرى')}}

/* ---------- the manager: what was sent ---------- */
let AN1='';
const anRow=r=>{const c=REACH.find(x=>x.id===r.id),s=r.seen?['ok','قرأه',anAt(r.seen)]:c&&c.ok?['','وصله ولم يقرأه','']:c?rcSt(c):['','أُرسل',''];return `<div class="rcr"><b class="grow" translate="no">${esc(r.n)}</b><span class="rcs"><span class="stc ${s[0]}">${s[1]}</span>${s[2]?`<small>${s[2]}</small>`:''}</span></div>`};
function anList(open){if(!open&&!(anOpen()&&$('#shbox .anb').dataset.anv==='list'))return;const box=$('#shbox .anb'),y=box?box.scrollTop:0;
 const L=[...ANN].sort((a,b)=>(b.st==='w')-(a.st==='w')||(b.sentAt||b.at)-(a.sentAt||a.at));
 cncSheet(`${anHead('الإعلانات السابقة')}<div class="shb anb" data-anv="list">${L.map(a=>{const R=ANR.filter(r=>r.ann===a.id).sort((p,q)=>!!p.seen-!!q.seen||p.n.localeCompare(q.n,'ar')),ok=R.filter(r=>r.seen).length,live=a.st==='s'&&!a.off&&a.exp>Date.now();
  return `<details class="rc ana" data-anid="${a.id}"${AN1===a.id?' open':''}><summary><i data-lucide="${AN_K[a.k][0]}"></i><b class="grow" translate="no">${esc(a.x)}</b>${a.st==='w'?'<span class="stc hot">مجدول</span>':a.st==='x'?'<span class="stc cx">أُلغي</span>':a.off?'<span class="stc cx">أُوقف</span>':`<span class="stc ${ok&&ok===R.length?'ok':''}"><span>قرأه</span> <bdi>${ok}/${R.length||a.n}</bdi></span>`}</summary>
  <p class="note">${a.st==='w'?`<span>يُرسل</span> ${anAt(a.due)}`:a.st==='x'?'أُلغي قبل الإرسال':`<span>أُرسل</span> ${anAt(a.sentAt)}`}</p>${R.map(anRow).join('')}
  ${a.st==='w'?`<button class="btn anstop" data-an="stop:${a.id}"><i data-lucide="x"></i>إلغاء الإرسال</button>`:live?`<button class="btn anstop" data-an="stop:${a.id}"><i data-lucide="circle-stop"></i>إيقاف الإعلان</button>`:''}</details>`}).join('')||'<div class="empty">لم ترسل أي إعلان بعد.</div>'}
 <button class="btn" data-an="new" style="width:100%;justify-content:center;margin-top:10px"><i data-lucide="plus"></i>إعلان جديد</button></div><button class="btn cancel" data-an="x">إغلاق</button>`);const b=$('#shbox .anb');if(b)b.scrollTop=y}
document.addEventListener('toggle',e=>{const d=e.target;if(d.dataset&&d.dataset.anid){if(d.open)AN1=d.dataset.anid;else if(AN1===d.dataset.anid)AN1=''}},true);
async function anStop(id){const a=ANN.find(x=>x.id===id);if(!a)return;const w=a.st==='w';
 if(!(await askDlg({title:w?'إلغاء الإرسال؟':'إيقاف الإعلان؟',msg:w?'لن يصل هذا الإعلان إلى أحد.':'يختفي من تطبيق العمال. الإشعار الذي وصل إلى هواتفهم قد يبقى ظاهراً.',ok:w?'إلغاء الإرسال':'إيقاف',cancel:'رجوع',danger:1})))return;
 try{await crRpc('ann_stop',{p_id:id});toast(w?'أُلغي الإرسال':'أُوقف الإعلان')}catch(e){toast(navigator.onLine?'تعذّر تنفيذ العملية على الخادم':'يحتاج اتصالاً بالإنترنت')}}

/* ---------- the worker: the window in the middle ---------- */
function anMine(){const u=window.AUTH&&AUTH.user&&AUTH.user.id,done=load('asalat-ann-ok',[]);return ANR.filter(r=>r.uid===u&&!r.seen&&!r.off&&r.exp>Date.now()&&!done.includes(r.id)).sort((a,b)=>b.at-a.at)}
function anPop(){let el=$('#annpop');const L=CANW()||!window.AUTH||!AUTH.active()||document.body.classList.contains('gate')||rec?[]:anMine(),r=L[0];
 if(!r){if(el)el.hidden=true;return}
 if(!el){el=document.createElement('div');el.id='annpop';el.setAttribute('role','alertdialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-labelledby','annk');el.setAttribute('aria-describedby','annx');document.body.appendChild(el)}
 if(!el.hidden&&el.dataset.id===r.id&&el.dataset.l===prefs.lang)return;el.dataset.id=r.id;el.dataset.l=prefs.lang;const t=anText(r.x,r.tr);
 el.innerHTML=`<div class="annbox ${r.k}"><i data-lucide="${(AN_K[r.k]||AN_K.i)[0]}"></i><b id="annk">${(AN_K[r.k]||AN_K.i)[1]}</b><p id="annx" translate="no" dir="auto">${esc(t)}</p><button class="btn big" data-annok="${r.id}">فهمت</button></div>`;el.hidden=false;icons();el.querySelector('button').focus()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)anPop()});setInterval(anPop,15000);

window.addEventListener('click',e=>{const k=e.target.closest&&e.target.closest('[data-annok]');
 if(k){e.stopPropagation();const id=k.dataset.annok;store('asalat-ann-ok',[...load('asalat-ann-ok',[]),id].slice(-50));$('#annpop').hidden=true;fCall('ann_seen',{p_id:id},id,null);anPop();return}
 const b=e.target.closest&&e.target.closest('[data-an]');if(!b||!CANW())return;e.stopPropagation();const [a,v]=b.dataset.an.split(':');
 if(a==='new'){ANF={k:'w',x:'',later:false,d:atToday(),t:'18:00'};anForm();return}
 if(a==='x'){anClose();return}if(a==='list'){ANF=null;anList(true);return}if(a==='stop'){anStop(v);return}if(!ANF||ANF.busy)return;
 if(a==='k')ANF.k=v;else if(a==='r'){ANF.k=AN_READY[+v][0];ANF.x=AN_READY[+v][1]}else if(a==='w'){ANF.later=v==='later';if(ANF.later&&!(anDue(ANF)>Date.now())){ANF.d=atAdd(atToday(),1);ANF.t='08:00'}}else if(a==='send'){anSend();return}
 anForm()});
document.addEventListener('input',e=>{const t=e.target;if(!ANF)return;if(t.id==='antx')ANF.x=t.value;else if(t.id==='andd')ANF.d=t.value;else if(t.id==='andt')ANF.t=t.value});

(()=>{const T=[['فهمت','ገባኝ','Got it','فهمت','تمام'],['تهنئة','የደስታ መልእክት','Greeting','تهنئة',''],['تنبيه','ማስጠንቀቂያ','Warning','تنبيه',''],['إعلان','ማስታወቂያ','Announcement','إعلان',''],
['إعلان للجميع','ማስታወቂያ ለሁሉም','Announcement to everyone','',''],['الرسالة','መልእክት','Message','',''],['اكتب رسالتك','መልእክትህን ጻፍ','Write your message','',''],['وقت الإرسال','የመላኪያ ጊዜ','When to send','',''],['الآن','አሁን','Now','',''],['في موعد أحدده','በመረጥኩት ጊዜ','At a time I choose','',''],
['يصل إلى كل العمال، ولكل عامل بلغته.','ለሁሉም ሠራተኞች በየቋንቋቸው ይደርሳል።','Sent to all the workers, each in his own language.','',''],['جدولة الإرسال','መላኪያውን መርሐግብር ያዝ','Schedule','',''],['الإعلانات السابقة','ያለፉ ማስታወቂያዎች','Past announcements','',''],['إعلان جديد','አዲስ ማስታወቂያ','New announcement','',''],
['مجدول','መርሐግብር ተይዟል','Scheduled','',''],['أُلغي','ተሰርዟል','Cancelled','',''],['أُوقف','ቆሟል','Stopped','',''],['قرأه','አንብቦታል','Read','',''],['وصله ولم يقرأه','ደርሶታል፣ አላነበበውም','Arrived, not read','',''],['يُرسل','ይላካል','To be sent','',''],['أُلغي قبل الإرسال','ከመላኩ በፊት ተሰርዟል','Cancelled before it was sent','',''],['إلغاء الإرسال','መላኩን ሰርዝ','Cancel sending','',''],['إيقاف الإعلان','ማስታወቂያውን አቁም','Stop the announcement','',''],['لم ترسل أي إعلان بعد.','እስካሁን ማስታወቂያ አልላክህም።','No announcement sent yet.','','']
];['am','en','ar-MA','ar-EG'].forEach((L,i)=>{const D=I18N[L];if(D)T.forEach(r=>{if(r[i+1]&&!D[r[0]])D[r[0]]=r[i+1]})});if(trDict.c)trDict.c={}})();
