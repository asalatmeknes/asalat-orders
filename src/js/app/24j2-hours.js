/* =====================================================================
   31/12 (asked, chosen on the model «صفحتا أوقات العمل والطقس») — «أوقات العمل», now also for the manager: under the hours, the times of prayer of the place
   where one works that day (the workshop in الذيد; another emirate by itself on a day with a delivery or a measuring appointment there), Ramadan
   (its expected start, then the adhan of الفجر and المغرب of the day) and the expected religious holidays with the days left.
   Everything is worked out on the phone: no connection needed, no place asked. A date the manager corrected in the settings (meta/att.hol) wins.
   ===================================================================== */
const WT_AT=[25.2881,55.8816],WT_EM={'أبوظبي':[24.4539,54.3773],'دبي':[25.2048,55.2708],'الشارقة':[25.3463,55.4209],'عجمان':[25.4052,55.5136],'أم القيوين':[25.5647,55.5552],'رأس الخيمة':[25.8007,55.9762],'الفجيرة':[25.1288,56.3265]},WT_PR=['الفجر','الشروق','الظهر','العصر','المغرب','العشاء'];
/* minutes of the day, UTC+4. The way used in the Emirates: 18.2° for الفجر and العشاء; the last line = the minutes the published tables add */
function wtPray(ds,[lat,lon]){const R=Math.PI/180,sn=x=>Math.sin(x*R),cs=x=>Math.cos(x*R),jd=atUTC(ds)/864e5+2440587.5;
 const sun=t=>{const D=Math.floor(jd-.5)+.5-lon/360+t/24-2451545,g=357.529+.98560028*D,q=280.459+.98564736*D,L=q+1.915*sn(g)+.02*sn(2*g),e=23.439-36e-8*D,ra=Math.atan2(cs(e)*sn(L),cs(L))/R/15;let E=q/15-ra;E-=24*Math.round(E/24);return[Math.asin(sn(e)*sn(L))/R,E]};
 const noon=t=>12-sun(t)[1],ang=(a,t,s)=>{const D=sun(t)[0];return noon(t)+s*Math.acos((-sn(a)-sn(D)*sn(lat))/(cs(D)*cs(lat)))/R/15},asr=t=>ang(-Math.atan(1/(1+Math.tan(Math.abs(lat-sun(t)[0])*R)))/R,t,1);
 return [ang(18.2,5,-1),ang(.833,6,-1),noon(12),asr(13),ang(.833,18,1),ang(18.2,18,1)].map((x,i)=>Math.round((x+4-lon/15)*60)+[0,-4,2,1,3,0][i])}
/* where he works today: his delivery, his appointment, or what the evening's weather knew of him; otherwise the workshop */
function wtPlace(){const T=atToday(),m=CANW()?'mgr':fMe()||'-',em=o=>((o&&dtClient(o))||{}).emirate||(o&&o.client||{}).emirate||'';let e='';
 if(!CANW()){const o=orders.find(o=>o.dlv&&o.dlv.d===T&&(o.dlv.w||[]).includes(m)&&o.stage!=='done'&&WT_EM[em(o)]);e=o?em(o):''}
 if(!e){const v=VISITS.find(v=>v.d===T&&v.who===m&&(v.st||'new')==='new');if(v)e=(v.adx||{}).em||em(orders.find(o=>o.id===v.oid)||(typeof vsCid==='function'&&{clientId:vsCid(v)}))}
 if(!WT_EM[e]&&!CANW()){const w=WX.find(x=>x.d===T),p=w&&(w.p||[]).find(p=>!p.fc&&!p.rd&&(p.u||[]).includes(m)&&WT_EM[p.e]);e=p?p.e:''}
 return WT_EM[e]?{n:e,g:WT_EM[e],away:1}:{n:'الذيد',g:WT_AT}}
function wtPrayer(){const p=wtPlace(),n=new Date(),now=(n.getUTCHours()*60+n.getUTCMinutes()+240)%1440,L=wtPray(atToday(),p.g).map((x,i)=>[WT_PR[i],x]).filter((x,i)=>i!==1),nx=L.find(x=>x[1]>now);
 return `<section class="wxk wxin wtp">${wxSky('ok',1)}<div class="wtph"><h3>أوقات الصلاة</h3><span class="wtr">${p.n}</span></div>${p.away?'<p class="pl">عندك عمل هناك اليوم</p>':''}<div class="wt5">${L.map(x=>`<div${x===nx?' class="on"':''}><small>${x[0]}</small><b><bdi>${atT(x[1])}</bdi></b></div>`).join('')}</div></section>`}
/* ---------- the Hijri dates: the phone's own calendar (أم القرى), an estimate until the moon is seen ---------- */
const wtHj=ds=>{try{const o={};new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn',{day:'numeric',month:'numeric',timeZone:'UTC'}).formatToParts(new Date(atUTC(ds)+432e5)).forEach(p=>{o[p.type]=+p.value});return o.month&&o.day?[o.month,o.day]:null}catch(e){return null}};
const WT_HO=[['عيد الفطر',10,1,2],['يوم عرفة',12,9,0],['عيد الأضحى',12,10,2],['رأس السنة الهجرية',1,1,0],['المولد النبوي',3,12,0]];
let WTC={};
function wtDates(){const T=atToday(),H=(ATC||{}).hol||[],P=((ATC||{}).periods||[]).filter(p=>atRam(p)),k=T+JSON.stringify([H,P.map(p=>p.from)]);if(WTC.k===k)return WTC.v;
 const day={},near=(a,b,n)=>Math.abs(atUTC(a)-atUTC(b))<=n*864e5,nd=(m,d,i0)=>{for(let i=i0;i<i0+400;i++){const x=atAdd(T,i),h=day[x]||(day[x]=wtHj(x)||[0,0]);if(h[0]===m&&h[1]===d)return x}return''};
 const fe=WT_HO.map(([n,m,d,len])=>{let f=nd(m,d,-6);if(!f)return null;const pick=f0=>{const h=H.find(h=>h.from&&near(h.from,f0,5)&&(n==='عيد الفطر'?/فطر/:m===12?/عرفة|أضحى/:m===1?/هجرية/:/مولد/).test(h.n));if(!h)return[f0,1,atAdd(f0,len)];const a=/عرفة/.test(h.n),s=n==='عيد الأضحى'&&a?1:n==='يوم عرفة'&&!a?-1:0,x=atAdd(h.from,s);return[x,h.x?1:0,atAdd(x,len)]};
  let r=pick(f);if(r[2]<T)r=pick(nd(m,d,30));return{n,d:r[0],x:r[1],end:r[2]}}).filter(x=>x&&x.d&&x.end>=T).sort((a,b)=>a.d<b.d?-1:1);
 let rs=nd(9,1,-31),eid='';const fix=s=>{const p=P.find(p=>near(p.from,s,1));return p?p.from:s};
 if(rs){rs=fix(rs);const e0=nd(10,1,-6),fz=H.find(h=>h.from&&/فطر/.test(h.n)&&near(h.from,atAdd(rs,29),4));eid=fz?fz.from:e0&&near(e0,atAdd(rs,29),4)?e0:atAdd(rs,30);if(T>=eid){rs=fix(nd(9,1,20));eid=''}}
 WTC={k,v:{fe,ram:rs,in:!!rs&&T>=rs&&(!eid||T<eid),n:rs?Math.round((atUTC(T)-atUTC(rs))/864e5)+1:0}};return WTC.v}
const wtDay=d=>`<span>${AT_WD[atDow(d)]}</span> <bdi dir="ltr">${atDM(d)}</bdi>`;
const wtLeft=d=>{const n=Math.round((atUTC(d)-atUTC(atToday()))/864e5);return `<small>${n<1?'<span>اليوم</span>':n===1?'<span>غداً</span>':n===2?'<span>بعد يومين</span>':`<span>بعد</span> <bdi>${n}</bdi> <span>${n<11?'أيام':'يوماً'}</span>`}</small>`};
const wtLn=(b,s)=>`<div class="ats"><div class="atsh wtm wtl"><b>${b}</b><span>${s}</span></div></div>`;
function wtRam(soon){const D=wtDates(),h=soon?wtLn('أوقات العمل في رمضان','قريباً'):'';if(!D.ram)return h?`<h3 class="stg-h">رمضان</h3><div class="xl">${h}</div>`:'';
 if(!D.in)return `<h3 class="stg-h">رمضان</h3><div class="xl">${wtLn('البداية المتوقعة',wtDay(D.ram)+wtLeft(D.ram))}${h}</div>`;
 const L=wtPray(atToday(),wtPlace().g);return `<section class="wxk wxin wtrm">${wxSky('night',1)}<div class="wtph"><h3><bdi>${D.n}</bdi> <span>رمضان</span></h3><span class="wtr">${wtPlace().n}</span></div><div class="wt2"><div><small>أذان الفجر</small><b><bdi>${atT(L[0])}</bdi></b></div><div><small>أذان المغرب</small><b><bdi>${atT(L[4])}</bdi></b></div></div></section>${h?`<div class="xl">${h}</div>`:''}`}
function wtFeasts(){const L=wtDates().fe;return L.length?`<h3 class="stg-h">الأعياد المتوقعة</h3><div class="xl">${L.map(x=>wtLn(x.n,wtDay(x.d)+(x.x&&x.n==='عيد الفطر'?` <span>أو</span> <bdi dir="ltr">${atDM(atAdd(x.d,1))}</bdi>`:'')+wtLeft(x.d))).join('')}</div><p class="note">تواريخ متوقعة، وتُؤكد عند رؤية الهلال.</p>`:''}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-wtset]');if(!b||!CANW())return;SET_HOLD=null;SET_SEC='att';view='settings';render();window.scrollTo(0,0)});
/* the next prayer, and the day */
setInterval(()=>{if(view==='wtm'&&!document.hidden)render(true)},60000);
/* [Arabic, Amharic, English, Moroccan Darija, Egyptian] */
(()=>{const T=[['أوقات الصلاة','የሶላት ሰዓታት','Prayer times','أوقات الصلاة','مواقيت الصلاة'],['الفجر','ፈጅር','Fajr','الفجر','الفجر'],['الظهر','ዙህር','Dhuhr','الظهر','الضهر'],['العصر','ዐስር','Asr','العصر','العصر'],['المغرب','መግሪብ','Maghrib','المغرب','المغرب'],['العشاء','ዒሻ','Isha','العشا','العشا'],['الذيد','አል ዳይድ','Al Dhaid','الذيد','الذيد'],
['عندك عمل هناك اليوم','ዛሬ እዚያ ሥራ አለህ','You work there today','عندك خدمة تما اليوم','عندك شغل هناك النهارده'],['رمضان','ረመዳን','Ramadan','رمضان','رمضان'],['البداية المتوقعة','የሚጠበቀው መጀመሪያ','Expected start','البداية المتوقعة','البداية المتوقعة'],['أذان الفجر','የፈጅር አዛን','Fajr adhan','أذان الفجر','أذان الفجر'],['أذان المغرب','የመግሪብ አዛን','Maghrib adhan','أذان المغرب','أذان المغرب'],
['الأعياد المتوقعة','የሚጠበቁ በዓላት','Expected holidays','الأعياد المتوقعة','الأعياد المتوقعة'],['تواريخ متوقعة، وتُؤكد عند رؤية الهلال.','የሚጠበቁ ቀናት ናቸው፤ ጨረቃ ሲታይ ይረጋገጣሉ።','Expected dates, confirmed when the moon is seen.','تواريخ متوقعة، كتأكد ملي كيبان الهلال.','تواريخ متوقعة، وبتتأكد لما الهلال يبان.'],['يوم عرفة','የአረፋ ቀን','Arafah Day','نهار عرفة','وقفة عرفة'],['عيد الأضحى','ዒድ አል አድሃ','Eid Al Adha','العيد الكبير','عيد الأضحى'],
['اليوم','ዛሬ','Today','اليوم','النهارده'],['غداً','ነገ','Tomorrow','غدا','بكرة'],['بعد يومين','ከሁለት ቀን በኋላ','In 2 days','من هنا يومين','بعد يومين'],['بعد','በኋላ፦','In','من هنا','بعد'],['أيام','ቀናት','days','أيام','أيام'],['يوماً','ቀናት','days','يوم','يوم'],['أو','ወይም','or','ولا','أو'],['مصدر الطقس:','የአየር ሁኔታ ምንጭ፦','Weather source:','مصدر الطقس:','مصدر الطقس:']
];['am','en','ar-MA','ar-EG'].forEach((L,i)=>{const D=I18N[L];if(D)T.forEach(r=>{if(r[i+1]&&!D[r[0]])D[r[0]]=r[i+1]})});if(trDict.c)trDict.c={}})();
