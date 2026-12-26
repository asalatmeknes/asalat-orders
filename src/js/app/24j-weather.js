/* =====================================================================
   26/12 (asked; chosen on the model «تنبيهات الطقس») — every evening the server looks at tomorrow's weather at the workshop, and in another emirate only when a
   delivery, a measuring appointment or a follow-up to deliver is planned there (supabase/weather.sql). A warning = a notification in the reader's language,
   a card on his home page until it is over, and the page «طقس الغد» in «المزيد». The day of the delivery (o.dlv = {d, w: who goes}) is written on the order's page.
   Data: wx/cfg (the manager's settings) and wx/<day>; written by the server only.
   ===================================================================== */
let WX=load('asalat-wx',[]),WXF=null;
const WXK={rain:['مطر','cloud-rain'],wind:['ريح قوية','wind'],fog:['ضباب','cloud-fog'],heat:['حر شديد','thermometer-sun']};
/* what he chose on the model, and what the workers have to do, in their languages */
/* rt = the road from the workshop to each emirate: the emirates crossed (asked 26/12: rain in Dubai matters for a delivery in Abu Dhabi) */
const WX_DEF={on:false,fc:'الشارقة',nm:'',rt:{'أبوظبي':['الشارقة','دبي'],'دبي':['الشارقة'],'عجمان':['الشارقة'],'الشارقة':[],'أم القيوين':[],'رأس الخيمة':[],'الفجيرة':[]},to:'all',hh:21,am:true,ok:false,L:{wind:40,rain:1,heat:43},T:{
 rain:{ar:'أدخلوا الأغراض إلى المحل وغطّوا الخشب.',am:'ዕቃዎቹን ወደ ውስጥ አስገቡ፣ እንጨቱንም ሸፍኑ።',en:'Bring everything inside and cover the wood.'},
 wind:{ar:'ثبّتوا الأغراض وأدخلوا ما في الخارج.',am:'ዕቃዎቹን አጥብቃችሁ እሰሩ፣ ውጭ ያለውንም አስገቡ።',en:'Secure everything and bring in what is outside.'},
 fog:{ar:'انطلقوا متأخرين وقودوا بهدوء.',am:'ዘግይታችሁ ውጡ፣ ቀስ ብላችሁም ንዱ።',en:'Leave later and drive slowly.'},
 road:{ar:'غطّوا الحمولة وقودوا بهدوء.',am:'ጭነቱን ሸፍኑ፣ ቀስ ብላችሁም ንዱ።',en:'Cover the load and drive slowly.'},
 heat:{ar:'اشربوا الماء وخذوا راحة في الظل.',am:'ውሃ ጠጡ፣ በጥላም ሥር እረፉ።',en:'Drink water and rest in the shade.'}}};
const wxCfg=()=>WX.find(x=>x.id==='cfg')||null,wxH=n=>String(n).padStart(2,'0')+':00';
function subWx(){if(!DB||subWx.on||!window.AUTH||!AUTH.active())return;subWx.on=1;
 try{DB.collection('wx').onSnapshot(s=>{WX=s.docs.map(d=>d.data()).filter(x=>x&&x.id);store('asalat-wx',WX);if(view==='wx'||view==='home'||view==='order'&&!document.querySelector('#shsheet:not([hidden])'))render(true)},()=>{})}catch(e){}}
if(window.AUTH&&AUTH.ready)AUTH.ready.then(()=>{let n=0;const go=()=>{if(DB&&AUTH.active())subWx();else if(++n<120)setTimeout(go,700)};go()});
/* the days from today on, and in each the places that concern the reader */
const wxMine=(d,p)=>CANW()||p.fc||d.to==='all'||(p.u||[]).some(u=>u==='*'||u===(fMe()||'-'));
const wxDays=()=>WX.filter(x=>x.d&&x.d>=atToday()).sort((a,b)=>a.d<b.d?-1:1).map(x=>({...x,p:(x.p||[]).filter(p=>wxMine(x,p))}));
const wxDay=d=>d===atToday()?'اليوم':d===atAdd(atToday(),1)?'غداً':atDM(d);
const wxNowH=()=>+new Date().toLocaleString('en-GB',{hour:'2-digit',hour12:false,timeZone:'Asia/Dubai'});
const wxDo=(k,p)=>{const T=(wxCfg()||WX_DEF).T||{},t=(p&&p.rd&&T.road)||T[k]||{};return anText(t.ar||'',t)};
const wxWhen=a=>`<span>من الساعة</span> <bdi>${wxH(a.a)}</bdi> <span>إلى الساعة</span> <bdi>${wxH(a.b)}</bdi>`;
const wxTo=p=>`<span>في الطريق إلى</span> ${p.rd.map(e=>`<span>${esc(e)}</span>`).join('، ')}`;
function wxHome(){const L=wxDays().flatMap(d=>d.p.flatMap(p=>(p.al||[]).filter(a=>WXK[a.k]&&(d.d!==atToday()||a.b>wxNowH())).map(a=>({d,p,a}))));
 return L.slice(0,4).map(({d,p,a})=>`<button class="wxc" data-view="wx"><i data-lucide="${WXK[a.k][1]}"></i><span class="grow"><b><span>${WXK[a.k][0]}</span> · <span>${wxDay(d.d)}</span> · <span>${esc(p.e)}</span></b>${p.rd?`<small>${wxTo(p)}</small>`:''}<small>${wxWhen(a)}</small><small translate="no">${esc(wxDo(a.k,p))}</small></span></button>`).join('')}
function vWx(){const c=wxCfg(),D=wxDays();
 const card=(p,d)=>{const al=(p.al||[]).filter(a=>WXK[a.k]),bad=k=>al.some(a=>a.k===k)?' class="wxx"':'',on=h=>al.some(a=>h>=a.a&&h<a.b);
  return `<div class="wxp"><b class="wxe"><span>${esc(p.e)}</span><small>${p.fc?'المصنع':p.rd?wxTo(p):d.d===atToday()?'عمل اليوم':'عمل غداً'}</small></b>${p.err?'<div class="warn">تعذّر جلب الطقس. تحقق منه بنفسك.</div>':`<div class="wxb" aria-hidden="true">${Array.from({length:17},(_,i)=>`<i${on(i+5)?' class="wxx"':''}></i>`).join('')}</div><div class="wxr"><bdi>05:00</bdi><bdi>22:00</bdi></div>
  ${al.map(a=>`<p class="wxa"><i data-lucide="${WXK[a.k][1]}"></i><span><b>${WXK[a.k][0]}</b> ${wxWhen(a)}<small translate="no">${esc(wxDo(a.k,p))}</small></span></p>`).join('')||'<p class="note">طقس عادي</p>'}
  <div class="wxn"><div${bad('wind')}><b>${+p.wind||0}</b><small>الريح كم/س</small></div><div${bad('rain')}><b>${+p.rain||0}</b><small>المطر ملم</small></div><div${bad('heat')}><b>${+p.heat||0}°</b><small>الحرارة</small></div><div${bad('fog')}><b>${p.fog?'نعم':'لا'}</b><small>ضباب</small></div></div>`}</div>`};
 return `${back('more','المزيد')}<div class="wxt"><h2>طقس الغد</h2>${isAdmin()?'<button class="btn" data-wx="set"><i data-lucide="settings"></i>إعدادات الطقس</button>':''}</div>
 ${D.map(d=>`<h3 class="wxd">${wxDay(d.d)}</h3>${d.p.map(p=>card(p,d)).join('')}`).join('')||`<div class="empty">${c&&c.on?`<span>يظهر هنا طقس الغد كل ليلة ابتداءً من الساعة</span> <bdi>${wxH(c.hh)}</bdi>`:'تنبيهات الطقس متوقفة.'}</div>`}
 <p class="note wxs"><span>المصدر:</span> <a href="https://api.met.no/" target="_blank" rel="noopener" translate="no">MET Norway</a> <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener" translate="no">CC BY 4.0</a></p>`}

/* ---------- the manager's settings ---------- */
/* the exact place: «25.1234, 55.1234», or a Google Maps link that has the numbers in it */
const wxLL=s=>{const m=String(s||'').match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/)||String(s||'').replace(/%2C/gi,',').match(/(-?\d{1,2}\.\d+)\s*,\s*\+?(-?\d{1,3}\.\d+)/);if(!m)return null;const a=[+m[1],+m[2]];return a[0]>=22&&a[0]<=27&&a[1]>=51&&a[1]<=57?a.map(x=>Math.round(x*1e4)/1e4):null};
const WXT_K=['rain','wind','fog','heat','road'];
const wxEd=()=>{if(!WXF){const c=wxCfg();WXF=JSON.parse(JSON.stringify(c?{...WX_DEF,...c,T:{...WX_DEF.T,...c.T}}:WX_DEF))}return WXF};
function wxSetHtml(){const f=wxEd(),B=(a,v,l,on)=>`<button data-wx="${a}:${v}" aria-pressed="${!!on}">${l}</button>`,seg=(t,h)=>`<span class="lbl">${t}</span><div class="segc wxseg">${h}</div>`,
 R=(k,t,u,a,b)=>`<div class="oqr"><label for="wx_${k}">${t}</label><input id="wx_${k}" data-wxl="${k}" value="${esc(f.L[k])}" inputmode="decimal" dir="ltr" autocomplete="off"><span>${u}</span></div>`;
 return `<p class="note">كل ليلة يُفحص طقس الغد في مكان المصنع، وفي كل إمارة فيها توصيل أو موعد قياس غداً.</p>
 ${seg('التنبيهات',B('on',1,'مفعّلة',f.on)+B('on',0,'متوقفة',!f.on))}
 <label class="lbl" for="wx_fc">مكان المصنع</label><select id="wx_fc" data-wxf="fc">${EMIRATES.map(e=>`<option${e===f.fc?' selected':''}>${e}</option>`).join('')}</select>
 <label class="lbl" for="wx_nm">اسم المكان (اختياري)</label><input id="wx_nm" data-wxf="nm" maxlength="40" placeholder="${esc(f.fc)}" value="${esc(f.nm||'')}">
 <label class="lbl" for="wx_ll">الموقع بالضبط (اختياري)</label><input id="wx_ll" data-wxf="lt" dir="ltr" autocomplete="off" placeholder="24.4539, 54.3773" value="${esc(f.lt!=null?f.lt:(f.ll||[]).join(', '))}">
 ${seg('تنبيه الإمارة الأخرى يصل إلى',B('to','all','الجميع',f.to==='all')+B('to','out','من سيخرج فقط',f.to==='out'))}
 ${seg('وقت الفحص',[18,20,21,22].map(h=>B('hh',h,`<bdi>${wxH(h)}</bdi>`,f.hh===h)).join(''))}
 ${seg('تذكير في الصباح إذا بقي التحذير',B('am',1,'نعم',f.am)+B('am',0,'لا',!f.am))}
 ${seg('إذا كان الطقس عادياً',B('ok',0,'لا يُرسل شيء',!f.ok)+B('ok',1,'يُرسل «طقس الغد عادي»',f.ok))}
 <h3 class="oqt3">يُرسل التنبيه ابتداءً من</h3><div class="oqg">${R('wind','الريح','كم/س')}${R('rain','المطر','ملم')}${R('heat','الحرارة','°')}</div>
 <h3 class="oqt3">الطريق من المصنع</h3><p class="note">اختر الإمارات التي تمرون منها إلى كل وجهة. يُفحص طقسها أيضاً عندما يكون عندكم عمل هناك.</p>${EMIRATES.map(e=>`<div class="wxrt"><b>${e}</b><div class="anc">${EMIRATES.filter(x=>x!==e).map(x=>`<button class="btn" data-wx="rt:${e}|${x}" aria-pressed="${((f.rt||{})[e]||[]).includes(x)}">${x}</button>`).join('')}</div></div>`).join('')}
 <h3 class="oqt3">ما يُقال للعمال</h3>${WXT_K.map(k=>`<label class="lbl" for="wx_t_${k}">${k==='road'?'لمن هم في الطريق':WXK[k][0]}</label><input id="wx_t_${k}" data-wxt="${k}" maxlength="120" value="${esc((f.T[k]||{}).ar||'')}">`).join('')}
 <p class="note">يصل لكل عامل بلغته. الغبار ليس ضمن هذه التوقعات.</p>
 <button class="btn main dlwide" data-wx="save"${wxSetHtml.busy?' disabled':''}><i data-lucide="save"></i>حفظ</button>`}
document.addEventListener('input',e=>{const d=(e.target&&e.target.dataset)||{};if(d.wxl)wxEd().L[d.wxl]=e.target.value;else if(d.wxt)wxEd().T[d.wxt]={ar:e.target.value};else if(d.wxf)wxEd()[d.wxf]=e.target.value});
async function wxSave(){const f=wxEd(),L={};for(const[k,a,b]of[['wind',15,100],['rain',.1,50],['heat',30,55]]){const v=dlN(f.L[k]);if(!(v>=a&&v<=b)){toast(`${WXK[k][0]}: من ${a} إلى ${b}`);const x=document.querySelector(`[data-wxl="${k}"]`);if(x)x.focus();return}L[k]=v}
 if(f.lt!=null){const t=f.lt.trim(),g=t?wxLL(t):null;if(t&&!g){toast('الموقع غير واضح. اكتب الرقمين كما في خرائط Google');const x=$('#wx_ll');if(x)x.focus();return}if(g)f.ll=g;else delete f.ll}
 if(!navigator.onLine){toast('يحتاج اتصالاً بالإنترنت');return}wxSetHtml.busy=1;render(true);
 try{const T={},old=(wxCfg()||WX_DEF).T||{};let no=0;for(const k of WXT_K){const ar=String((f.T[k]||{}).ar||'').trim()||WX_DEF.T[k].ar,had=[f.T[k],old[k],WX_DEF.T[k]].find(t=>t&&t.ar===ar&&t.en);let t=had;if(!t){const r=await anTr(ar);if(!r)no=1;t={...(r||{}),ar}}T[k]=t}
  const r=await crRpc('wx_save',{p:{...f,L,T}});WX=[...WX.filter(x=>x.id!=='cfg'),r.cfg];store('asalat-wx',WX);WXF=null;toast('تم الحفظ'+(no?'. تعذّرت الترجمة، فيصل كما كتبته':''))}
 catch(e){console.warn(e);toast('تعذّر الحفظ الآن، حاول مرة أخرى')}finally{wxSetHtml.busy=0;render(true)}}

/* ---------- the day of the delivery, on the order's page ---------- */
const WXW=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'],wxDate=d=>`<span>${WXW[new Date(d+'T12:00:00').getDay()]}</span> <bdi>${atDM(d)}</bdi>`;
let DLD=null;
function dldRow(o){if(o.status!=='saved'||cfNeed(o)||o.stage==='done'||oArc(o))return'';const d=(o.dlv||{}).d;if(!CANW()&&!d)return'';
 const h=`<i data-lucide="truck"></i><span class="grow"><b>موعد التوصيل</b><small>${d?wxDate(d):'لم يُحدد بعد'}</small></span>`;return CANW()?`<button class="dld" data-wx="dl:${esc(o.id)}">${h}<i data-lucide="${d?'pencil':'calendar-plus'}"></i></button>`:`<div class="dld">${h}</div>`}
function dldForm(){const f=DLD,W=(staff.workers||[]).filter(w=>w.name&&(AUTH.profiles||[]).some(p=>p.worker_id===w.id&&p.status==='active'));
 cncSheet(`<h3 id="shtt">موعد التوصيل</h3><div class="shb"><label class="lbl" for="dld_d">اليوم</label><input type="date" id="dld_d" min="${atToday()}" value="${f.d}">
 ${W.length?`<span class="lbl">من يخرج للتوصيل؟ (اختياري)</span><div class="anc">${W.map(w=>`<button class="btn" data-wx="dw:${esc(w.id)}" aria-pressed="${f.w.includes(w.id)}" translate="no">${esc(w.name)}</button>`).join('')}</div>`:''}
 <p class="note">يُستعمل اليوم لفحص طقس إمارة الزبون في الليلة التي قبله.</p><button class="btn main big" style="width:100%" data-wx="dok"><i data-lucide="check"></i>حفظ</button>${f.had?'<button class="btn" style="width:100%;margin-top:8px" data-wx="dx"><i data-lucide="calendar-x"></i>إزالة الموعد</button>':''}</div><button class="btn cancel" data-wx="dc">إغلاق</button>`)}
window.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-wx]');if(!b||!b.closest('#app,#shsheet'))return;e.stopPropagation();const s=b.dataset.wx,i=s.indexOf(':'),a=i<0?s:s.slice(0,i),v=i<0?'':s.slice(i+1);if(!CANW())return;
 if(a==='set'){WXF=null;SET_HOLD=null;SET_SEC='wx';view='settings';render();scrollTo(0,0);return}
 if(a==='save'){if(!wxSetHtml.busy)wxSave();return}
 if(['on','am','ok'].includes(a)){wxEd()[a]=v==='1';render(true);return}if(a==='to'){wxEd().to=v;render(true);return}if(a==='hh'){wxEd().hh=+v;render(true);return}
 if(a==='dl'){const o=orders.find(x=>x.id===v);if(!o)return;const d=o.dlv||{};DLD={id:v,d:d.d||'',w:[...(d.w||[])],had:!!d.d};dldForm();return}
 if(a==='rt'){const[e,x]=v.split('|'),R=wxEd().rt=wxEd().rt||{},L=R[e]||[];R[e]=L.includes(x)?L.filter(y=>y!==x):[...L,x];render(true);return}
 const x=$('#dld_d');if(DLD&&x)DLD.d=x.value;
 if(a==='dw'&&DLD){DLD.w=DLD.w.includes(v)?DLD.w.filter(w=>w!==v):[...DLD.w,v];dldForm();return}
 if((a==='dok'||a==='dx')&&DLD){const o=orders.find(x=>x.id===DLD.id);if(!o)return;if(a==='dok'&&!(DLD.d>=atToday())){toast('اختر يوماً لم يمضِ بعد');return}
  if(a==='dx')delete o.dlv;else{o.dlv={d:DLD.d,w:DLD.w};if(!((dtClient(o)||{}).emirate||o.client.emirate))setTimeout(()=>toast('إمارة الزبون غير مسجلة، فلن يُفحص طقسها'),50)}o.ts=Date.now();saveOrderObj(o)}
 if(['dok','dx','dc'].includes(a)){DLD=null;$('#shsheet').hidden=true;render(true)}},true);

/* [Arabic, Amharic, English, Moroccan Darija, Egyptian] */
(()=>{const T=[['طقس الغد','የነገ የአየር ሁኔታ','Tomorrow’s weather','الطقس ديال غدا','طقس بكرة'],['مطر','ዝናብ','Rain','شتا','مطر'],['ريح قوية','ኃይለኛ ነፋስ','Strong wind','ريح قاصح','هوا جامد'],['ضباب','ጭጋግ','Fog','ضبابة','شبورة'],['حر شديد','ከፍተኛ ሙቀት','Extreme heat','سخونية بزاف','حر جامد'],
['غداً','ነገ','Tomorrow','غدا','بكرة'],['المصنع','ፋብሪካው','Workshop','المعمل','المصنع'],['عمل غداً','ነገ ሥራ አለ','Work there tomorrow','خدمة غدا','شغل بكرة'],['عمل اليوم','ዛሬ ሥራ አለ','Work there today','خدمة اليوم','شغل النهارده'],['في الطريق إلى','በመንገድ ላይ ወደ','On the road to','فالطريق ل','في الطريق إلى'],['الذيد','አል ዳይድ','Al Dhaid','',''],['الطريق من المصنع','','The road from the workshop','',''],['لمن هم في الطريق','','For those on the road','',''],['اسم المكان (اختياري)','','Name of the place (optional)','',''],['طقس عادي','መደበኛ የአየር ሁኔታ','Normal weather','الطقس عادي','الجو عادي'],['الريح كم/س','ነፋስ ኪ.ሜ/ሰ','Wind km/h','',''],['المطر ملم','ዝናብ ሚ.ሜ','Rain mm','',''],['الحرارة','ሙቀት','Heat','السخونية','الحرارة'],
['أبوظبي','አቡ ዳቢ','Abu Dhabi','',''],['دبي','ዱባይ','Dubai','',''],['الشارقة','ሻርጃ','Sharjah','',''],['عجمان','አጅማን','Ajman','',''],['أم القيوين','ኡም አል ቁዋይን','Umm Al Quwain','',''],['رأس الخيمة','ራስ አል ኸይማ','Ras Al Khaimah','',''],['الفجيرة','ፉጃይራ','Fujairah','',''],
['نعم','አዎ','Yes','',''],['لا','አይ','No','',''],['المصدر:','ምንጭ፦','Source:','',''],['تنبيهات الطقس متوقفة.','የአየር ሁኔታ ማስጠንቀቂያ ጠፍቷል።','Weather warnings are off.','',''],['يظهر هنا طقس الغد كل ليلة ابتداءً من الساعة','የነገ የአየር ሁኔታ በየምሽቱ እዚህ ይታያል፣ ከሰዓት','Tomorrow’s weather appears here every evening from','كيبان هنا الطقس ديال غدا كل ليلة من الساعة','طقس بكرة بيظهر هنا كل ليلة من الساعة'],
['تعذّر جلب الطقس. تحقق منه بنفسك.','የአየር ሁኔታውን ማግኘት አልተቻለም። ራስህ አረጋግጥ።','The weather could not be fetched. Please check it yourself.','',''],['موعد التوصيل','የማድረሻ ቀን','Delivery day','نهار التوصيل','ميعاد التوصيل'],['لم يُحدد بعد','ገና አልተወሰነም','Not set yet','مازال ما تحدد','لسه ما اتحددش'],
['إعدادات الطقس','','Weather settings','',''],['تنبيهات الطقس','','Weather warnings','',''],['التنبيهات','','Warnings','',''],['مفعّلة','','On','',''],['متوقفة','','Off','',''],['مكان المصنع','','Where the workshop is','',''],['تنبيه الإمارة الأخرى يصل إلى','','A warning for another emirate goes to','',''],['الجميع','','Everyone','',''],['من سيخرج فقط','','Only those who go there','',''],['وقت الفحص','','Time of the check','',''],['تذكير في الصباح إذا بقي التحذير','','Again in the morning if the warning stands','',''],['إذا كان الطقس عادياً','','When the weather is normal','',''],['لا يُرسل شيء','','Nothing is sent','',''],['يُرسل «طقس الغد عادي»','','«Normal weather tomorrow» is sent','',''],['يُرسل التنبيه ابتداءً من','','A warning is sent from','',''],['الريح','','Wind','',''],['المطر','','Rain','',''],['ما يُقال للعمال','','What the workers are told','',''],['من يخرج للتوصيل؟ (اختياري)','','Who goes? (optional)','',''],['إزالة الموعد','','Remove the date','','']
];['am','en','ar-MA','ar-EG'].forEach((L,i)=>{const D=I18N[L];if(D)T.forEach(r=>{if(r[i+1]&&!D[r[0]])D[r[0]]=r[i+1]})});if(trDict.c)trDict.c={}})();
window.WX_READY=1;if(view==='home'&&WX.length&&document.querySelector('#hmain'))render(true);   /* a page drawn while the app was still loading */
