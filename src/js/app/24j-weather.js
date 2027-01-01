/* =====================================================================
   26/12 (asked; chosen on the model «تنبيهات الطقس») — every evening the server looks at tomorrow's weather at the workshop, and in another emirate only when a
   delivery, a measuring appointment or a follow-up to deliver is planned there (supabase/weather.sql). A warning = a notification in the reader's language,
   a card on his home page until it is over, and the page «طقس الغد» in «المزيد». The day of the delivery (o.dlv = {d, w: who goes}) is written on the order's page.
   Data: wx/cfg (the manager's settings) and wx/<day>; written by the server only.
   ===================================================================== */
let WX=load('asalat-wx',[]),WXS=[],WXF=null;
const WXK={rain:['مطر','cloud-rain'],wind:['ريح قوية','wind'],fog:['ضباب','cloud-fog'],heat:['حر شديد','thermometer-sun']};
/* what he chose on the model, and what the workers have to do, in their languages */
/* rt = the road from the workshop to each emirate: the emirates crossed (asked 26/12: rain in Dubai matters for a delivery in Abu Dhabi) */
const WX_DEF={on:false,fc:'الشارقة',nm:'',rt:{'أبوظبي':['الشارقة','دبي'],'دبي':['الشارقة'],'عجمان':['الشارقة'],'الشارقة':[],'أم القيوين':[],'رأس الخيمة':[],'الفجيرة':[]},to:'all',hh:21,am:true,ok:false,L:{wind:[20,40],rain:[1,10],heat:[40,47],fog:1},T:{
 rain:{ar:'أدخلوا الأغراض إلى المحل وغطّوا الخشب.',am:'ዕቃዎቹን ወደ ውስጥ አስገቡ፣ እንጨቱንም ሸፍኑ።',en:'Bring everything inside and cover the wood.'},
 wind:{ar:'ثبّتوا الأغراض وأدخلوا ما في الخارج.',am:'ዕቃዎቹን አጥብቃችሁ እሰሩ፣ ውጭ ያለውንም አስገቡ።',en:'Secure everything and bring in what is outside.'},
 fog:{ar:'انطلقوا متأخرين وقودوا بهدوء.',am:'ዘግይታችሁ ውጡ፣ ቀስ ብላችሁም ንዱ።',en:'Leave later and drive slowly.'},
 road:{ar:'غطّوا الحمولة وقودوا بهدوء.',am:'ጭነቱን ሸፍኑ፣ ቀስ ብላችሁም ንዱ።',en:'Cover the load and drive slowly.'},
 heat:{ar:'اشربوا الماء وخذوا راحة في الظل.',am:'ውሃ ጠጡ፣ በጥላም ሥር እረፉ።',en:'Drink water and rest in the shade.'}}};
const wxCfg=()=>WX.find(x=>x.id==='cfg')||null,wxH=n=>String(n).padStart(2,'0')+':00';
function subWx(){if(!DB||subWx.on||!window.AUTH||!AUTH.active())return;subWx.on=1;
 try{DB.collection('wx').onSnapshot(s=>{WX=s.docs.map(d=>d.data()).filter(x=>x&&x.id);store('asalat-wx',WX);wxPop();if(view==='wx'||view==='order'&&!document.querySelector('#shsheet:not([hidden])'))render(true)},()=>{});if(CANW())DB.collection('wxs').onSnapshot(s=>{WXS=s.docs.map(d=>d.data()).filter(x=>x&&x.id);if(view==='wx')render(true)},()=>{})}catch(e){}}
if(window.AUTH&&AUTH.ready)AUTH.ready.then(()=>{let n=0;const go=()=>{if(DB&&AUTH.active()){subWx();wxPop()}else if(++n<120)setTimeout(go,700)};go()});
/* the days from today on, and in each the places that concern the reader */
const wxMine=(d,p)=>CANW()||p.fc||d.to==='all'||(p.u||[]).some(u=>u==='*'||u===(fMe()||'-'));
const wxDays=()=>WX.filter(x=>x.d&&x.d>=atToday()).sort((a,b)=>a.d<b.d?-1:1).map(x=>({...x,p:(x.p||[]).filter(p=>wxMine(x,p))}));
const wxDay=d=>d===atToday()?'اليوم':d===atAdd(atToday(),1)?'غداً':atDM(d);
const wxNowH=()=>+new Date().toLocaleString('en-GB',{hour:'2-digit',hour12:false,timeZone:'Asia/Dubai'});
/* 30/12: the ready sentences in Darija and Egyptian too; a sentence he wrote himself stays as he wrote it */
const WX_SAY={rain:{'ar-MA':'دخلو الحوايج للمحل وغطيو الخشب.','ar-EG':'دخّلوا الحاجة المحل وغطّوا الخشب.'},wind:{'ar-MA':'تبتو الحوايج ودخلو اللي برا.','ar-EG':'ثبّتوا الحاجة ودخّلوا اللي برّه.'},fog:{'ar-MA':'خرجو معطلين وسوقو بشوية.','ar-EG':'اتحركوا متأخر وسوقوا بالراحة.'},road:{'ar-MA':'غطيو السلعة وسوقو بشوية.','ar-EG':'غطّوا الحمولة وسوقوا بالراحة.'},heat:{'ar-MA':'شربو الما ورتاحو فالضل.','ar-EG':'اشربوا مية وارتاحوا في الضل.'}};
const wxDo=(k,p)=>{const T=(wxCfg()||WX_DEF).T||{},q=p&&p.rd&&T.road?'road':k,t=T[q]||{};return (t.ar===WX_DEF.T[q].ar&&WX_SAY[q][langOf(prefs.lang)])||anText(t.ar||'',t)};
const wxWhen=a=>`<span>من الساعة</span> <bdi>${wxH(a.a)}</bdi> <span>إلى الساعة</span> <bdi>${wxH(a.b)}</bdi>`;
const wxTo=p=>`<span>في الطريق إلى</span> ${p.rd.map(e=>`<span>${esc(e)}</span>`).join('، ')}`;
/* 26/12 (asked, chosen on the model «بطاقات تنبيه الطقس»): a warning is a big card in the middle, the first thing seen when the app is opened, from the notification or from
   its icon: «انتباه» or «خطر» (l = 1 | 2, his two limits). Nothing else can be touched before «فهمت»; then it does not come back to him, and the app is on its home page.
   Several: one after the other, the red ones first. What is over does not come. The manager sees who pressed, on the page «طقس الغد» (wxs/<day>). */
/* 30/12 (asked, chosen on the model «تنبيهات طقس هادئة»): easy on the eyes: a soft sky with clouds that move slowly instead of the bright yellow and red;
   the level is a small coloured badge, and a darker sky for a danger. The clouds are drawn once by the phone (no picture to download) and kept. */
const WXSKY={ok:['#3f7396','#6296b4','#a9c3cf',2.6,3,.6],night:['#26344b','#40506a','#66748a',3.4,3,.56],rain:['#3d566e','#566e86','#8092a3',4,3.2,.42],wind:['#665b4a','#7a6e5a','#938770',2.2,7,.45],heat:['#38668f','#58809f','#7f9bb0',3,3,.62],fog:['#59656b','#6d787d','#87918f',1.6,5,.34]},wxTx={};
function wxClouds(k,l){const id=k+l;if(wxTx[id])return wxTx[id];const W=220,H=130,cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d'),im=x.createImageData(W,H),D=im.data,[c0,c1,c2,fx,fy,th]=WXSKY[k],f=l>1?.78:1,sd=k.length+k.charCodeAt(0),
  [A,B,Q]=[c0,c1,c2].map(h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)*f)),sm=t=>t*t*(3-2*t),hs=(a,b,s)=>{const n=Math.sin(a*127.1+b*311.7+s*74.7)*43758.5453;return n-Math.floor(n)},
  ns=(px,py,s)=>{const a=Math.floor(px),b=Math.floor(py),u=sm(px-a),v=sm(py-b),p=hs(a,b,s),q=hs(a+1,b,s),r=hs(a,b+1,s),t=hs(a+1,b+1,s);return p+(q-p)*u+(r-p)*v+(p-q-r+t)*u*v};
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){let v=0,a=.5,px=i/W*fx,py=j/H*fy;const w=ns(px+5,py,sd+9)*.7;for(let o=0;o<5;o++){v+=a*ns(px+w,py+w*.5,sd+o);px*=2.05;py*=2.05;a*=.5}
  const m=sm(Math.min(1,Math.max(0,(v-th+.08)/.36)))*.95,sh=m>.05?1-m*.12*(1-Math.min(1,v*1.7)):1,o=(j*W+i)*4;for(let z=0;z<3;z++){const b=A[z]+(B[z]-A[z])*j/H;D[o+z]=(b+(Q[z]-b)*m)*sh}D[o+3]=255}
 x.putImageData(im,0,0);return wxTx[id]=cv.toDataURL('image/jpeg',.9)}
const wxSky=(k,l)=>`<div class="wxsky ${k}" aria-hidden="true"><i class="cl" style="background-image:url(${wxClouds(k,l)})"></i>${k==='heat'||k==='ok'?'<i class="sun"></i>':''}${k==='rain'?Array.from({length:l>1?30:16},(_,i)=>`<i class="dp" style="left:${(i*61.8+7)%100}%;animation-duration:${(1.5+i*37%11/10).toFixed(1)}s;animation-delay:-${(i*53%27/10).toFixed(1)}s"></i>`).join(''):''}</div>`;
const WXN={rain:'مطر غزير',wind:'ريح خطيرة',fog:'ضباب كثيف',heat:'حر خطير'},WXU={rain:'ملم',wind:'كم/س',heat:'°'};
const wxNm=a=>a.l>1?WXN[a.k]:WXK[a.k][0],wxKey=(p,a,m)=>[p.e,a.k,a.l||1,m?'m':'n'].join('|');
let WXA=0,WXSN=[],WXB='';   /* WXA: he pressed the notification: shown again even if he had answered, and home at the end */
function wxLive(){const ok=load('asalat-wx-ok',[]);return wxDays().flatMap(d=>d.p.flatMap(p=>(p.al||[]).filter(a=>WXK[a.k]&&(d.d!==atToday()||a.b>wxNowH())).map(a=>({d,p,a,id:d.d+'|'+wxKey(p,a,d.m)})))).filter(x=>WXA?!WXSN.includes(x.id):!ok.includes(x.id)).sort((x,y)=>(y.a.l||1)-(x.a.l||1)||(x.d.d<y.d.d?-1:x.d.d>y.d.d?1:0))}
const wxPlace=p=>p.fc?`<span>في المصنع</span>، <span>${esc(p.e)}</span>`:p.rd?`${wxTo(p)}، <span>${esc(p.e)}</span>`:`<span>${esc(p.e)}</span>، <span>عندكم عمل هناك</span>`;
function wxPop(){let el=$('#wxpop');const L=!window.AUTH||!AUTH.active()||document.body.classList.contains('gate')||rec?[]:wxLive(),x=L[0];
 if(!x){if(el)el.hidden=true;if(WXA){WXA=0;WXSN=[]}return}
 if(!el){el=document.createElement('div');el.id='wxpop';el.setAttribute('role','alertdialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-labelledby','wxpt');document.body.appendChild(el)}
 const sg=x.id+prefs.lang+L.length+atToday();if(!el.hidden&&WXB===sg)return;WXB=sg;const{d,p,a}=x,n=+p[a.k]||0,v=a.k==='heat'?`<bdi dir="ltr">${n}°</bdi>`:WXU[a.k]?`<bdi>${n}</bdi><small>${WXU[a.k]}</small>`:`<i data-lucide="${WXK[a.k][1]}"></i>`;
 el.innerHTML=`<div class="wxk${a.l>1?' r':''}">${wxSky(a.k,a.l||1)}<div class="wh"><div><h3 id="wxpt">${wxNm(a)}</h3><p class="pl">${wxPlace(p)}</p></div><div class="nu">${v}</div></div><div class="wf"><div class="tm"><span>${wxDay(d.d)}</span> <bdi>${wxH(a.a)}</bdi> <span>إلى</span> <bdi>${wxH(a.b)}</bdi></div><div class="lv">${a.l>1?'<i data-lucide="triangle-alert"></i>':''}<span>${a.l>1?'خطر':'انتباه'}</span></div></div>${CANW()?'':`<p class="do" translate="no" dir="auto">${esc(wxDo(a.k,p))}</p>`}<button class="btn big" data-wxok="${esc(x.id)}">فهمت</button></div>`;el.hidden=false;icons();el.querySelector('button').focus({preventScroll:true})}
function wxOpen(){WXA=1;WXSN=[];if(!wxLive().length){WXA=0;return false}wxPop();return true}
window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-wxok]');if(!b)return;e.stopPropagation();const id=b.dataset.wxok,i=id.indexOf('|');
 if(!load('asalat-wx-ok',[]).includes(id)){store('asalat-wx-ok',[...load('asalat-wx-ok',[]),id].slice(-80));if(!CANW())fCall('wx_seen',{p_d:id.slice(0,i),p_k:[id.slice(i+1)]},id,null)}
 const an=WXA;if(an)WXSN.push(id);$('#wxpop').hidden=true;WXB='';if(an&&!wxLive().length&&view!=='home'){view='home';render();scrollTo(0,0)}wxPop()},true);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)wxPop()});setInterval(wxPop,15000);
/* the manager: who pressed «فهمت» on this warning */
function wxWho(d,p,a){if(!CANW())return'';const S=(WXS.find(x=>x.id===d.d)||{}).s||{},k=wxKey(p,a,d.m),W=(AUTH.profiles||[]).filter(x=>x.role==='worker'&&x.status==='active'&&(p.fc||d.to==='all'||(p.u||[]).includes('*')||(p.u||[]).includes(x.worker_id)));if(!W.length)return'';
 const y=W.filter(x=>S[x.uid]&&S[x.uid].k&&S[x.uid].k[k]),n=W.filter(x=>!y.includes(x)),nm=L=>`<span translate="no">${L.map(x=>esc(x.name)).join('، ')}</span>`;return `<small class="wxw">${y.length?`<span>ضغط «فهمت»:</span> ${nm(y)}`:''}${y.length&&n.length?'<br>':''}${n.length?`<span>لم يضغط بعد:</span> ${nm(n)}`:''}</small>`}
/* 31/12 (asked, chosen on the model «صفحتا أوقات العمل والطقس»): the page in the design of the warning: one sky for each place, the worst warning in big, a clear sky for an ordinary day.
   The source is named at the foot of «الحساب» (its licence asks for it). As on his card, the manager reads no advice. */
const wxNu=(a,p)=>{const n=+p[a.k]||0;return a.k==='heat'?`<bdi dir="ltr">${n}°</bdi>`:WXU[a.k]?`<bdi>${n}</bdi><small>${WXU[a.k]}</small>`:`<i data-lucide="${WXK[a.k][1]}"></i>`};
function wxCard(p,d){const al=(p.al||[]).filter(a=>WXK[a.k]).sort((x,y)=>(y.l||1)-(x.l||1)),A=al[0],bad=k=>al.some(a=>a.k===k)?' class="wxx"':'',on=h=>Math.max(0,...al.filter(a=>h>=a.a&&h<a.b).map(a=>a.l||1)),pl=p.fc?`<span>في المصنع</span>، <span>${esc(p.e)}</span>`:p.rd?`${wxTo(p)}، <span>${esc(p.e)}</span>`:`<span>${esc(p.e)}</span>، <span>${d.d===atToday()?'عمل اليوم':'عمل غداً'}</span>`;
 if(p.err)return `<div class="wxk wxin wxp">${wxSky('fog',1)}<h3>${esc(p.e)}</h3><p class="do">تعذّر جلب الطقس. تحقق منه بنفسك.</p></div>`;
 const row=a=>`<div class="wf"><div class="tm"><bdi>${wxH(a.a)}</bdi> <span>إلى</span> <bdi>${wxH(a.b)}</bdi></div><div class="lv${a.l>1?' r':''}">${a.l>1?'<i data-lucide="triangle-alert"></i>':''}<span>${a.l>1?'خطر':'انتباه'}</span></div></div>${CANW()?'':`<p class="do" translate="no" dir="auto">${esc(wxDo(a.k,p))}</p>`}${wxWho(d,p,a)}`;
 return `<div class="wxk wxin wxp${A&&A.l>1?' r':''}">${wxSky(A?A.k:'ok',A?A.l||1:1)}<div class="wh"><div><h3>${A?wxNm(A):'طقس عادي'}</h3><p class="pl">${pl}</p></div><div class="nu">${A?wxNu(A,p):`<bdi dir="ltr">${+p.heat||0}°</bdi>`}</div></div>${A?row(A):''}${al.slice(1).map(a=>`<div class="wx2"><div class="wh"><h4>${wxNm(a)}</h4><div class="nu">${wxNu(a,p)}</div></div>${row(a)}</div>`).join('')}
  <div class="wxb" aria-hidden="true">${Array.from({length:17},(_,i)=>`<i${on(i+5)?` class="wxx l${on(i+5)}"`:''}></i>`).join('')}</div><div class="wxr"><bdi>05:00</bdi><bdi>22:00</bdi></div>
  <div class="wxn"><div${bad('wind')}><b>${+p.wind||0}</b><small>الريح كم/س</small></div><div${bad('rain')}><b>${+p.rain||0}</b><small>المطر ملم</small></div><div${bad('heat')}><b>${+p.heat||0}°</b><small>الحرارة</small></div><div${bad('fog')}><b>${p.fog?'نعم':'لا'}</b><small>ضباب</small></div></div></div>`}
function vWx(){const c=wxCfg(),D=wxDays();
 return `${CANW()?back('settings','الإعدادات'):back('more','المزيد')}<div class="wxt"><h2>طقس الغد</h2>${isAdmin()?'<button class="btn" data-wx="set"><i data-lucide="settings"></i>إعدادات الطقس</button>':''}</div>
 ${D.map(d=>`<h3 class="wxd">${wxDay(d.d)}</h3>${d.p.map(p=>wxCard(p,d)).join('')}`).join('')||`<div class="empty">${c&&c.on?`<span>يظهر هنا طقس الغد كل ليلة ابتداءً من الساعة</span> <bdi>${wxH(c.hh)}</bdi>`:'تنبيهات الطقس متوقفة.'}</div>`}`}
const wxSrc=()=>'<p class="note wxs"><span>مصدر الطقس:</span> <a href="https://api.met.no/" target="_blank" rel="noopener" translate="no">MET Norway</a> <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener" translate="no">CC BY 4.0</a></p>';

/* ---------- the manager's settings ---------- */
/* the exact place: «25.1234, 55.1234», or a Google Maps link that has the numbers in it */
const wxLL=s=>{const m=String(s||'').match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/)||String(s||'').replace(/%2C/gi,',').match(/(-?\d{1,2}\.\d+)\s*,\s*\+?(-?\d{1,3}\.\d+)/);if(!m)return null;const a=[+m[1],+m[2]];return a[0]>=22&&a[0]<=27&&a[1]>=51&&a[1]<=57?a.map(x=>Math.round(x*1e4)/1e4):null};
const WXT_K=['rain','wind','fog','heat','road'];
const wxEd=()=>{if(!WXF){const c=wxCfg();WXF=JSON.parse(JSON.stringify(c?{...WX_DEF,...c,T:{...WX_DEF.T,...c.T}}:WX_DEF));['wind','rain','heat'].forEach(k=>{const v=WXF.L[k];if(!Array.isArray(v))WXF.L[k]=[v||WX_DEF.L[k][0],Math.max(WX_DEF.L[k][1],(+v||0)+5)]})}return WXF};
function wxSetHtml(){const f=wxEd(),B=(a,v,l,on)=>`<button data-wx="${a}:${v}" aria-pressed="${!!on}">${l}</button>`,seg=(t,h)=>`<span class="lbl">${t}</span><div class="segc wxseg">${h}</div>`,
 R=(k,t,u)=>`<div class="oqr wxl"><b>${t} <small>${u}</small></b>${[0,1].map(i=>`<label><i class="wxd${i}"></i><span>${i?'أحمر من':'أصفر من'}</span><input id="wx_${k}${i}" data-wxl="${k}:${i}" value="${esc(f.L[k][i])}" inputmode="decimal" dir="ltr" autocomplete="off"></label>`).join('')}</div>`;
 return `<p class="note">كل ليلة يُفحص طقس الغد في مكان المصنع، وفي كل إمارة فيها توصيل أو موعد قياس غداً.</p>
 ${seg('التنبيهات',B('on',1,'مفعّلة',f.on)+B('on',0,'متوقفة',!f.on))}
 <label class="lbl" for="wx_fc">مكان المصنع</label><select id="wx_fc" data-wxf="fc">${EMIRATES.map(e=>`<option${e===f.fc?' selected':''}>${e}</option>`).join('')}</select>
 <label class="lbl" for="wx_nm">اسم المكان (اختياري)</label><input id="wx_nm" data-wxf="nm" maxlength="40" placeholder="${esc(f.fc)}" value="${esc(f.nm||'')}">
 <label class="lbl" for="wx_ll">الموقع بالضبط (اختياري)</label><input id="wx_ll" data-wxf="lt" dir="ltr" autocomplete="off" placeholder="24.4539, 54.3773" value="${esc(f.lt!=null?f.lt:(f.ll||[]).join(', '))}">
 ${seg('تنبيه الإمارة الأخرى يصل إلى',B('to','all','الجميع',f.to==='all')+B('to','out','من سيخرج فقط',f.to==='out'))}
 ${seg('وقت الفحص',[18,20,21,22].map(h=>B('hh',h,`<bdi>${wxH(h)}</bdi>`,f.hh===h)).join(''))}
 ${seg('تذكير في الصباح إذا بقي التحذير',B('am',1,'نعم',f.am)+B('am',0,'لا',!f.am))}
 ${seg('إذا كان الطقس عادياً',B('ok',0,'لا يُرسل شيء',!f.ok)+B('ok',1,'يُرسل «طقس الغد عادي»',f.ok))}
 <h3 class="oqt3">متى يكون أصفر ومتى يكون أحمر؟</h3><div class="oqg">${R('wind','الريح','كم/س')}${R('rain','المطر','ملم')}${R('heat','الحرارة','°')}</div>${seg('لون الضباب',B('fg',1,'أصفر',f.L.fog!==2)+B('fg',2,'أحمر',f.L.fog===2))}
 <h3 class="oqt3">الطريق من المصنع</h3><p class="note">اختر الإمارات التي تمرون منها إلى كل وجهة. يُفحص طقسها أيضاً عندما يكون عندكم عمل هناك.</p>${EMIRATES.map(e=>`<div class="wxrt"><b>${e}</b><div class="anc">${EMIRATES.filter(x=>x!==e).map(x=>`<button class="btn" data-wx="rt:${e}|${x}" aria-pressed="${((f.rt||{})[e]||[]).includes(x)}">${x}</button>`).join('')}</div></div>`).join('')}
 <h3 class="oqt3">ما يُقال للعمال</h3>${WXT_K.map(k=>`<label class="lbl" for="wx_t_${k}">${k==='road'?'لمن هم في الطريق':WXK[k][0]}</label><input id="wx_t_${k}" data-wxt="${k}" maxlength="120" value="${esc((f.T[k]||{}).ar||'')}">`).join('')}
 <p class="note">يصل لكل عامل بلغته. الغبار ليس ضمن هذه التوقعات.</p>
 <button class="btn main dlwide" data-wx="save"${wxSetHtml.busy?' disabled':''}><i data-lucide="save"></i>حفظ</button>`}
document.addEventListener('input',e=>{const d=(e.target&&e.target.dataset)||{};if(d.wxl){const[k,i]=d.wxl.split(':');wxEd().L[k][+i]=e.target.value}else if(d.wxt)wxEd().T[d.wxt]={ar:e.target.value};else if(d.wxf)wxEd()[d.wxf]=e.target.value});
async function wxSave(){const f=wxEd(),L={fog:f.L.fog===2?2:1};for(const[k,a,b]of[['wind',10,120],['rain',.1,100],['heat',25,60]]){const v=f.L[k].map(dlN),bad=!(v[0]>=a&&v[0]<=b)?0:!(v[1]>v[0]&&v[1]<=b)?1:-1;if(bad>=0){toast(bad&&v[1]<=v[0]?`${WXK[k][0]}: الأحمر أكبر من الأصفر`:`${WXK[k][0]}: من ${a} إلى ${b}`);const x=document.querySelector(`[data-wxl="${k}:${bad}"]`);if(x)x.focus();return}L[k]=v}
 if(f.lt!=null){const t=f.lt.trim(),g=t?wxLL(t):null;if(t&&!g){toast('الموقع غير واضح. اكتب الرقمين كما في خرائط Google');const x=$('#wx_ll');if(x)x.focus();return}if(g)f.ll=g;else delete f.ll}
 if(!navigator.onLine){toast('يحتاج اتصالاً بالإنترنت');return}wxSetHtml.busy=1;render(true);
 try{const T={},old=(wxCfg()||WX_DEF).T||{};let no=0;for(const k of WXT_K){const ar=String((f.T[k]||{}).ar||'').trim()||WX_DEF.T[k].ar,had=[f.T[k],old[k],WX_DEF.T[k]].find(t=>t&&t.ar===ar&&t.en);let t=had;if(!t){const r=await anTr(ar);if(!r)no=1;t={...(r||{}),ar}}T[k]=t}
  const r=await crRpc('wx_save',{p:{...f,L,T}});WX=[...WX.filter(x=>x.id!=='cfg'),r.cfg];store('asalat-wx',WX);WXF=null;toast('تم الحفظ'+(no?'. تعذّرت الترجمة، فيصل كما كتبته':''))}
 catch(e){console.warn(e);toast('تعذّر الحفظ الآن، حاول مرة أخرى')}finally{wxSetHtml.busy=0;render(true)}}

/* ---------- the day of the delivery, on the order's page ---------- */
const WXW=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'],wxDate=d=>`<span>${WXW[new Date(d+'T12:00:00').getDay()]}</span> <bdi>${atDM(d)}</bdi>`;
let DLD=null;
function dldRow(o){if(o.status!=='saved'||cfNeed(o)||o.stage==='done'||oArc(o))return'';const D=o.dlv||{},d=D.d;if(!CANW()&&!d)return'';
 const h=`<i data-lucide="truck"></i><span class="grow"><b>موعد التوصيل</b><small>${d?wxDate(d)+(CANW()?D.auto?' · <span>محسوب من العقد</span>':D.calc&&D.calc!==d?' · <span>غيّرته بيدك</span>':'':''):'لم يُحدد بعد'}</small></span>`;return CANW()?`<button class="dld" data-wx="dl:${esc(o.id)}">${h}<i data-lucide="${d?'pencil':'calendar-plus'}"></i></button>`:`<div class="dld">${h}</div>`}
/* 27/12 (asked): counted by the server from the contract: its working days from the first payment, without the weekly rest and the holidays (o.dlv.auto; calc = the counted day). The manager may change it */
const dlvChip=o=>!CANW()&&(o.dlv||{}).d&&o.status==='saved'&&!cfNeed(o)&&!['done','canceled'].includes(ostOf(o))?`<span class="stc dlvc2"><i data-lucide="truck"></i><span>التوصيل</span> <bdi>${atDM(o.dlv.d)}</bdi></span>`:'';
function dldForm(){const f=DLD,W=(staff.workers||[]).filter(w=>w.name&&(AUTH.profiles||[]).some(p=>p.worker_id===w.id&&p.status==='active'));
 cncSheet(`<h3 id="shtt">موعد التوصيل</h3><div class="shb"><label class="lbl" for="dld_d">اليوم</label><input type="date" id="dld_d" min="${atToday()}" value="${f.d}">
 ${f.calc?`<p class="note">المحسوب من العقد: <b>${wxDate(f.calc)}</b>، بعد أول دفعة، دون أيام الراحة والعطل.</p>${f.d!==f.calc?'<button class="btn" style="width:100%" data-wx="da"><i data-lucide="rotate-ccw"></i>الرجوع للموعد المحسوب</button>':''}`:''}
 ${W.length?`<span class="lbl">من يخرج للتوصيل؟ (اختياري)</span><div class="anc">${W.map(w=>`<button class="btn" data-wx="dw:${esc(w.id)}" aria-pressed="${f.w.includes(w.id)}" translate="no">${esc(w.name)}</button>`).join('')}</div>`:''}
 <p class="note">يراه الزبون والعمال، ويصل العمال تذكير قبله بثلاثة أيام وبيومين. ويُستعمل لفحص الطقس في الليلة التي قبله.</p><button class="btn main big" style="width:100%" data-wx="dok"><i data-lucide="check"></i>حفظ</button>${f.had&&!f.calc?'<button class="btn" style="width:100%;margin-top:8px" data-wx="dx"><i data-lucide="calendar-x"></i>إزالة الموعد</button>':''}</div><button class="btn cancel" data-wx="dc">إغلاق</button>`)}
window.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-wx]');if(!b||!b.closest('#app,#shsheet'))return;e.stopPropagation();const s=b.dataset.wx,i=s.indexOf(':'),a=i<0?s:s.slice(0,i),v=i<0?'':s.slice(i+1);if(!CANW())return;
 if(a==='set'){WXF=null;SET_HOLD=null;SET_SEC='wx';view='settings';render();scrollTo(0,0);return}
 if(a==='save'){if(!wxSetHtml.busy)wxSave();return}
 if(['on','am','ok'].includes(a)){wxEd()[a]=v==='1';render(true);return}if(a==='to'){wxEd().to=v;render(true);return}if(a==='hh'){wxEd().hh=+v;render(true);return}if(a==='fg'){wxEd().L.fog=+v;render(true);return}
 if(a==='dl'){const o=orders.find(x=>x.id===v);if(!o)return;const d=o.dlv||{};DLD={id:v,d:d.d||'',w:[...(d.w||[])],had:!!d.d,calc:d.calc||''};dldForm();return}
 if(a==='rt'){const[e,x]=v.split('|'),R=wxEd().rt=wxEd().rt||{},L=R[e]||[];R[e]=L.includes(x)?L.filter(y=>y!==x):[...L,x];render(true);return}
 const x=$('#dld_d');if(DLD&&x)DLD.d=x.value;
 if(a==='dw'&&DLD){DLD.w=DLD.w.includes(v)?DLD.w.filter(w=>w!==v):[...DLD.w,v];dldForm();return}
 if(a==='da'&&DLD){DLD.d=DLD.calc;dldForm();return}
 if((a==='dok'||a==='dx')&&DLD){const o=orders.find(x=>x.id===DLD.id);if(!o)return;if(a==='dok'&&!(DLD.d>=atToday())&&!(DLD.d&&DLD.d===DLD.calc)){toast('اختر يوماً لم يمضِ بعد');return}
  if(a==='dx')delete o.dlv;else{o.dlv={d:DLD.d,w:DLD.w,...(DLD.calc?{calc:DLD.calc,...(DLD.d===DLD.calc?{auto:1}:{})}:{})};if(!((dtClient(o)||{}).emirate||o.client.emirate))setTimeout(()=>toast('إمارة الزبون غير مسجلة، فلن يُفحص طقسها'),50)}o.ts=Date.now();saveOrderObj(o)}
 if(['dok','dx','dc'].includes(a)){DLD=null;$('#shsheet').hidden=true;render(true)}},true);

/* [Arabic, Amharic, English, Moroccan Darija, Egyptian] */
(()=>{const T=[['ملم','ሚ.ሜ','mm','',''],['كم/س','ኪ.ሜ/ሰ','km/h','',''],['طقس الغد','የነገ የአየር ሁኔታ','Tomorrow’s weather','الطقس ديال غدا','طقس بكرة'],['مطر','ዝናብ','Rain','شتا','مطر'],['ريح قوية','ኃይለኛ ነፋስ','Strong wind','ريح قاصح','هوا جامد'],['ضباب','ጭጋግ','Fog','ضبابة','شبورة'],['حر شديد','ከፍተኛ ሙቀት','Strong heat','سخونية بزاف','حر جامد'],['مطر غزير','ከባድ ዝናብ','Heavy rain','شتا قوية','مطر شديد'],['ريح خطيرة','አደገኛ ነፋስ','Dangerous wind','ريح خطيرة','هوا خطير'],['ضباب كثيف','ጥቅጥቅ ያለ ጭጋግ','Dense fog','ضبابة قاصحة','شبورة تقيلة'],['حر خطير','አደገኛ ሙቀት','Dangerous heat','سخونية خطيرة','حر خطير'],['خطر','አደጋ','Danger','خطر','خطر'],['انتباه','ጥንቃቄ','Take care','رد بالك','خد بالك'],['في المصنع','በፋብሪካው','At the workshop','فالمعمل','في المصنع'],['عندكم عمل هناك','እዚያ ሥራ አላችሁ','you have work there','عندكم خدمة تما','عندكم شغل هناك'],['ضغط «فهمت»:','','Pressed «Got it»:','',''],['لم يضغط بعد:','','Not yet:','',''],['أصفر من','','Yellow from','',''],['أحمر من','','Red from','',''],['متى يكون أصفر ومتى يكون أحمر؟','','When is it yellow, when is it red?','',''],['لون الضباب','','Colour for fog','',''],['أصفر','','Yellow','',''],['أحمر','','Red','',''],
['غداً','ነገ','Tomorrow','غدا','بكرة'],['المصنع','ፋብሪካው','Workshop','المعمل','المصنع'],['عمل غداً','ነገ ሥራ አለ','Work there tomorrow','خدمة غدا','شغل بكرة'],['عمل اليوم','ዛሬ ሥራ አለ','Work there today','خدمة اليوم','شغل النهارده'],['في الطريق إلى','በመንገድ ላይ ወደ','On the road to','فالطريق ل','في الطريق إلى'],['الذيد','አል ዳይድ','Al Dhaid','',''],['الطريق من المصنع','','The road from the workshop','',''],['لمن هم في الطريق','','For those on the road','',''],['اسم المكان (اختياري)','','Name of the place (optional)','',''],['طقس عادي','መደበኛ የአየር ሁኔታ','Normal weather','الطقس عادي','الجو عادي'],['الريح كم/س','ነፋስ ኪ.ሜ/ሰ','Wind km/h','',''],['المطر ملم','ዝናብ ሚ.ሜ','Rain mm','',''],['الحرارة','ሙቀት','Heat','السخونية','الحرارة'],
['أبوظبي','አቡ ዳቢ','Abu Dhabi','',''],['دبي','ዱባይ','Dubai','',''],['الشارقة','ሻርጃ','Sharjah','',''],['عجمان','አጅማን','Ajman','',''],['أم القيوين','ኡም አል ቁዋይን','Umm Al Quwain','',''],['رأس الخيمة','ራስ አል ኸይማ','Ras Al Khaimah','',''],['الفجيرة','ፉጃይራ','Fujairah','',''],
['نعم','አዎ','Yes','',''],['لا','አይ','No','',''],['المصدر:','ምንጭ፦','Source:','',''],['تنبيهات الطقس متوقفة.','የአየር ሁኔታ ማስጠንቀቂያ ጠፍቷል።','Weather warnings are off.','',''],['يظهر هنا طقس الغد كل ليلة ابتداءً من الساعة','የነገ የአየር ሁኔታ በየምሽቱ እዚህ ይታያል፣ ከሰዓት','Tomorrow’s weather appears here every evening from','كيبان هنا الطقس ديال غدا كل ليلة من الساعة','طقس بكرة بيظهر هنا كل ليلة من الساعة'],
['تعذّر جلب الطقس. تحقق منه بنفسك.','የአየር ሁኔታውን ማግኘት አልተቻለም። ራስህ አረጋግጥ።','The weather could not be fetched. Please check it yourself.','',''],['موعد التوصيل','የማድረሻ ቀን','Delivery day','نهار التوصيل','ميعاد التوصيل'],['لم يُحدد بعد','ገና አልተወሰነም','Not set yet','مازال ما تحدد','لسه ما اتحددش'],
['إعدادات الطقس','','Weather settings','',''],['تنبيهات الطقس','','Weather warnings','',''],['التنبيهات','','Warnings','',''],['مفعّلة','','On','',''],['متوقفة','','Off','',''],['مكان المصنع','','Where the workshop is','',''],['تنبيه الإمارة الأخرى يصل إلى','','A warning for another emirate goes to','',''],['الجميع','','Everyone','',''],['من سيخرج فقط','','Only those who go there','',''],['وقت الفحص','','Time of the check','',''],['تذكير في الصباح إذا بقي التحذير','','Again in the morning if the warning stands','',''],['إذا كان الطقس عادياً','','When the weather is normal','',''],['لا يُرسل شيء','','Nothing is sent','',''],['يُرسل «طقس الغد عادي»','','«Normal weather tomorrow» is sent','',''],['يُرسل التنبيه ابتداءً من','','A warning is sent from','',''],['الريح','','Wind','',''],['المطر','','Rain','',''],['ما يُقال للعمال','','What the workers are told','',''],['من يخرج للتوصيل؟ (اختياري)','','Who goes? (optional)','',''],['إزالة الموعد','','Remove the date','','']
];['am','en','ar-MA','ar-EG'].forEach((L,i)=>{const D=I18N[L];if(D)T.forEach(r=>{if(r[i+1]&&!D[r[0]])D[r[0]]=r[i+1]})});if(trDict.c)trDict.c={}})();
window.WX_READY=1;
