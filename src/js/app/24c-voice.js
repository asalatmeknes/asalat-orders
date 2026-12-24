/* =====================================================================
   24/12 (asked, chosen on the model) — speaking to the app. Manager only; a floating button; the answer written and read aloud.
   The phone records up to 15 s and sends the sound to the server function «voice-ask» (Gemini, free plan), which answers with
   a small order {action,no,dept,status,text}. The app works out the answer itself: no order and no client is sent.
   Only the order number is said, never a name or a phone. Every change waits for «تأكيد» and has «تراجع».
   Prices, payments, contracts, measurements, delivery and deletion are never done by voice.
   The button shows only where the function is ready: before that, nothing changes in the app.
   ===================================================================== */
const VO={on:load('asalat-voice',false)===true,st:'',r:null,mr:null,undo:null,run:0};
/* 24/12 (his remark: he leaves the app in the middle of the work, comes back, and the button is gone): the voice works on every page now, so its button is on every page; only the chat keeps its own microphone. On the pages where one writes it is smaller */
const VO_VIEWS=['home','orders','order','follows','follow','clients','client','more'],VO_NOT=['chat'];
const voUrl=()=>ASALAT_CFG.url.replace(/\/$/,'')+'/functions/v1/'+(ASALAT_CFG.voiceFn||'voice-ask');
async function voHead(){const s=await AUTH.sb.auth.getSession(),t=s&&s.data&&s.data.session&&s.data.session.access_token;return {apikey:ASALAT_CFG.key,Authorization:'Bearer '+(t||''),'Content-Type':'application/json'}}
async function voProbe(){try{const r=await fetch(voUrl(),{headers:await voHead()});if(r.ok)VO.on=(await r.json()).ok===true;else if([403,404].includes(r.status))VO.on=false;store('asalat-voice',VO.on)}catch(e){/* offline: as last time; the function missing: stays hidden */}voSync()}
if(window.AUTH&&AUTH.ready)AUTH.ready.then(()=>{let n=0;const go=()=>{if(AUTH.active()&&CANW()&&!AUTH.offline)voProbe();else if(++n<120)setTimeout(go,1000)};go()});
function voSync(){document.body.classList.toggle('lv',!!window.LV_ON);const show=VO.on&&!window.LV_ON&&CANW()&&!VO_NOT.includes(view)&&!document.body.classList.contains('gate');let b=$('#vofab');document.body.classList.toggle('vo',show);
 if(!b){if(!show)return;b=document.createElement('button');b.id='vofab';b.dataset.vo='live';b.setAttribute('aria-label','تكلّم مع التطبيق');b.innerHTML='<i data-lucide="mic"></i>';document.body.appendChild(b);icons()}
 b.hidden=!show;b.classList.remove('off');b.classList.toggle('sm',!VO_VIEWS.includes(view))}
document.addEventListener('visibilitychange',()=>{if(document.hidden||!window.VO_READY)return;setTimeout(()=>{if(window.LV_ON&&(!LV.ws||LV.ws.readyState>1)&&Date.now()-LV.t0>15000)lvEnd();voSync();if(!VO.on&&AUTH.active()&&CANW()&&!AUTH.offline)voProbe()},300)});
{let y=0,h=0;addEventListener('scroll',()=>{const b=$('#vofab');if(!b||b.hidden)return;const n=window.scrollY,d=n-y;if(Math.abs(d)<6)return;y=n;b.classList.toggle('off',d>0&&n>40);clearTimeout(h);h=setTimeout(()=>b.classList.remove('off'),700)},{passive:true})}

/* ---------- the voice of the phone ---------- */
/* 24/12 (asked): a natural man's voice from Gemini and short sentences in darija. Until he chooses a voice, the phone's own voice stays;
   it also takes over when the network is slow or the free quota is used up. Sentences hold order numbers, never a client's name. */
const VS=load('asalat-voice-pick',null)||{id:'',nm:'',pace:'n'},VO_AU=new Audio(),VO_MEM=new Map();VO.say=0;VO.noTts=0;
const VO_MEN=[['Achird','ودود'],['Umbriel','هادئ'],['Zubenelgenubi','عفوي'],['Iapetus','واضح'],['Charon','رزين'],['Algieba','ناعم'],['Schedar','متوازن'],['Alnilam','حازم'],['Algenib','خشن'],['Fenrir','متحمس']];
const VO_TRY=['عندك جوج طلبيات معطلين.','الطلبية 25 سالات من النجارة. نسجلها؟','صافي، تسجلات.'];
const voAr=()=>{const V=speechSynthesis.getVoices().filter(v=>/^ar/i.test(v.lang));return V.find(v=>/AE|SA/i.test(v.lang))||V[0]||null};
const voHushBtn=on=>document.querySelectorAll('[data-vo=hush]').forEach(b=>b.hidden=!on);
function voHush(){VO.say++;try{speechSynthesis.cancel()}catch(e){}try{VO_AU.pause()}catch(e){}voHushBtn(false)}
/* iPhone plays a sound later only on a player that was started inside a tap */
function voUnlock(){try{VO_AU.src='data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==';const p=VO_AU.play();if(p)p.catch(()=>{})}catch(e){}}
function voPhone(t){try{if(!('speechSynthesis' in window))return;const u=new SpeechSynthesisUtterance(t),v=voAr();if(!v&&speechSynthesis.getVoices().length)return;if(v)u.voice=v;u.lang=v?v.lang:'ar-SA';u.onend=u.onerror=()=>voHushBtn(false);speechSynthesis.speak(u);voHushBtn(true)}catch(e){}}
async function voTts(t,id,pace){const k=[id,pace,t].join('|');if(VO_MEM.has(k))return VO_MEM.get(k);const c=new AbortController(),h=setTimeout(()=>c.abort(),12000);
 try{const r=await fetch(voUrl(),{method:'POST',headers:await voHead(),signal:c.signal,body:JSON.stringify({say:t,voice:id,pace})}),d=await r.json();if(!r.ok||!d.audio)throw new Error(d.error||'busy');
  const u=URL.createObjectURL(new Blob([Uint8Array.from(atob(d.audio),x=>x.charCodeAt(0))],{type:'audio/wav'}));VO_MEM.set(k,u);if(VO_MEM.size>40){const [o,x]=VO_MEM.entries().next().value;URL.revokeObjectURL(x);VO_MEM.delete(o)}return u}finally{clearTimeout(h)}}
async function voPlay(u,n){if(n!==VO.say)return;VO_AU.onended=VO_AU.onerror=()=>voHushBtn(false);VO_AU.src=u;await VO_AU.play();if(n===VO.say)voHushBtn(true);else VO_AU.pause()}
async function voSay(t){if(!t||window.LV_ON)return;voHush();const n=VO.say;if(!VS.id||Date.now()<VO.noTts){voPhone(t);return}
 try{await voPlay(await voTts(t,VS.id,VS.pace),n)}catch(e){if(['quota','cap'].includes(e.message))VO.noTts=Date.now()+6e5;if(n===VO.say)voPhone(t)}}

/* ---------- «صوت التطبيق»: listen, then choose ---------- */
async function voVoices(){voClose();VO.t=0;VO.lib=VO.lib||[];voVList();if(VO.libOk)return;const run=VO.run;try{const r=await fetch(voUrl()+'?voices=1',{headers:await voHead()}),d=await r.json();VO.lib=(d.voices||[]).filter(v=>v&&v.id);VO.libOk=r.ok}catch(e){}if(run===VO.run&&$('#vovl'))voVList()}
const VO_LANG={'ar-ma':'مغربي','ar-ae':'إماراتي','ar-sa':'سعودي','ar-eg':'مصري'};
function voVList(){const L=[...VO.lib.map(v=>[v.id,v.name||v.id,VO_LANG[String(v.lang).toLowerCase()]||v.accent||'عربي']),...VO_MEN.map(([a,b])=>[a,a,b])],top=$('#vosheet .vob')?$('#vosheet .vob').scrollTop:0;
 voBox('صوت التطبيق',`<div id="vovl"><p class="note">اضغط على الجملة التي تريد سماعها، ثم جرّب الأصوات.</p><div class="vopk">${VO_TRY.map((t,i)=>`<button class="btn" data-vo="tx" data-i="${i}" aria-pressed="${VO.t===i}">${t}</button>`).join('')}</div>
 <div class="vopk p3">${[['s','بطيء'],['n','عادي'],['f','سريع']].map(([k,t])=>`<button class="btn" data-vo="pace" data-i="${k}" aria-pressed="${VS.pace===k}">${t}</button>`).join('')}</div>
 ${L.map(([id,nm,d])=>`<div class="vovr${VS.id===id?' on':''}"><button class="btn" data-vo="try" data-i="${esc(id)}" aria-label="استمع إلى ${esc(nm)}"><i data-lucide="play"></i></button><span class="grow"><b translate="no">${esc(nm)}</b><small>${esc(d)}</small></span><button class="btn${VS.id===id?' main':''}" data-vo="use" data-i="${esc(id)}" data-n="${esc(nm)}">${VS.id===id?'مختار':'اختيار'}</button></div>`).join('')}
 <div class="vovr${VS.id?'':' on'}"><button class="btn" data-vo="try" data-i="" aria-label="استمع إلى صوت الهاتف"><i data-lucide="play"></i></button><span class="grow"><b>صوت الهاتف</b><small>بدون إنترنت</small></span><button class="btn${VS.id?'':' main'}" data-vo="use" data-i="" data-n="">${VS.id?'اختيار':'مختار'}</button></div>
 <p class="note" id="vovm" role="status"></p><button class="btn" style="width:100%" data-vo="x">إغلاق</button></div>`);$('#vosheet .vob').scrollTop=top}
async function voTry(id){voUnlock();voHush();const n=VO.say,m=t=>{const e=$('#vovm');if(e)e.textContent=t},t=VO_TRY[VO.t||0];if(!id){voPhone(t);return}
 document.querySelectorAll('[data-vo=try]').forEach(b=>b.classList.toggle('wait',b.dataset.i===id));try{await voPlay(await voTts(t,id,VS.pace),n);m('')}catch(e){if(n===VO.say){const x=e.message==='cap'?'بلغتَ سقف اليوم (دولار).':e.message==='quota'?'وصلتَ إلى حد الاستعمال. انتظر دقيقة.':'تعذّر تشغيل هذا الصوت.';m(x);toast(x)}}finally{document.querySelectorAll('[data-vo=try].wait').forEach(b=>b.classList.remove('wait'))}}

/* ---------- the window ---------- */
function voBox(title,body){let el=$('#vosheet');if(!el){el=document.createElement('div');el.id='vosheet';el.className='sheet-bg';document.body.appendChild(el)}
 el.innerHTML=`<div class="osheet vobox" role="dialog" aria-modal="true" aria-labelledby="vot"><h3 id="vot" class="voh"><span class="grow" aria-live="polite">${esc(title)}</span><button class="vohush" data-vo="hush" hidden aria-label="إسكات الصوت"><i data-lucide="volume-x"></i></button><button class="vohush" data-vo="voices" aria-label="صوت التطبيق"><i data-lucide="settings-2"></i></button></h3><div class="vob">${body}</div></div>`;el.hidden=false;icons()}
function voClose(){VO.run++;voStop(true);voHush();VO.r=null;const el=$('#vosheet');if(el){el.hidden=true;el.innerHTML=''}}
const voHeard=()=>VO.r&&VO.r.heard?`<p class="vosaid"><small>سمعتُ</small>${esc(VO.r.heard)}</p>`:'';
const VO_AGAIN=`<div class="row"><button class="btn main" data-vo="mic"><i data-lucide="mic"></i>تكلّم من جديد</button><button class="btn" data-vo="x">إغلاق</button></div>`;
function voAnswer(t,body,say){if(window.LV_ON){LV.note=t;voClose();return}voBox(t,voHeard()+(body||'')+VO_AGAIN);voSay(say||t)}

/* ---------- recording: stops by itself after a silence, at 15 s, or with «انتهيت» ---------- */
async function voMic(){if(rec){toast('أوقف التسجيل الجاري أولاً');return}voClose();const run=VO.run;
 if(!navigator.onLine){voAnswer('لا يوجد إنترنت','<p>التكلم مع التطبيق يحتاج إلى الإنترنت.</p>','ما كاينش الإنترنت.');return}
 /* iPhone lets the page speak later only if it spoke inside a tap */
 voUnlock();try{speechSynthesis.getVoices();speechSynthesis.speak(new SpeechSynthesisUtterance(''))}catch(e){}
 let st,ac;try{const AC=window.AudioContext||window.webkitAudioContext;ac=new AC();st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})}catch(e){if(ac)ac.close();voBox('الميكروفون غير متاح',`<p>اسمح للتطبيق باستعمال الميكروفون من إعدادات الهاتف، ثم أعد المحاولة.</p>${VO_AGAIN}`);return}
 if(run!==VO.run){st.getTracks().forEach(t=>t.stop());ac.close();return}
 const mt=['audio/webm;codecs=opus','audio/mp4','audio/ogg'].find(t=>window.MediaRecorder&&MediaRecorder.isTypeSupported(t))||'',mr=new MediaRecorder(st,mt?{mimeType:mt}:{}),ch=[],an=ac.createAnalyser(),buf=new Float32Array(1024);
 an.fftSize=1024;ac.createMediaStreamSource(st).connect(an);let t0=Date.now(),spoke=0,floor=.01,raf=0;
 mr.ondataavailable=e=>{if(e.data&&e.data.size)ch.push(e.data)};
 mr.onstop=async()=>{clearInterval(raf);st.getTracks().forEach(t=>t.stop());const drop=VO.mr!==mr||mr.drop;if(VO.mr===mr)VO.mr=null;if(drop){ac.close();return}
  voBox('لحظة…','<p class="vowait">أفهم طلبك</p>');try{const wav=await voWav(ac,new Blob(ch,{type:mr.mimeType}));ac.close();await voAsk(wav,run)}catch(e){if(run===VO.run)voFail('busy')}};
 VO.mr=mr;mr.start();
 voBox('أسمعك…',`<p class="note">اذكر رقم الطلبية فقط، دون اسم الزبون أو هاتفه.</p><div class="vowave" aria-hidden="true">${'<i></i>'.repeat(7)}</div><div class="row"><button class="btn main" data-vo="stop">انتهيت</button><button class="btn" data-vo="x">إلغاء</button></div>`);
 raf=setInterval(()=>{an.getFloatTimeDomainData(buf);const l=Math.sqrt(buf.reduce((a,x)=>a+x*x,0)/buf.length),now=Date.now();if(now-t0<300)floor=Math.max(.006,Math.min(l,.05));if(l>floor*2.2)spoke=now;
  document.querySelectorAll('.vowave i').forEach((i,k)=>{i.style.transform=`scaleY(${Math.max(.12,Math.min(1,l*9*(1-Math.abs(k-3)*.2)))})`});
  if((spoke&&now-spoke>1700)||now-t0>15000)voStop()},90)}
function voStop(drop){const m=VO.mr;if(!m)return;if(drop){m.drop=1;VO.mr=null}if(m.state!=='inactive')m.stop()}
/* any format of the phone → WAV 16 kHz mono, base64 */
async function voWav(ac,blob){const a=await ac.decodeAudioData(await blob.arrayBuffer()),n=Math.max(1,Math.ceil(a.duration*16000)),oc=new OfflineAudioContext(1,n,16000),s=oc.createBufferSource();s.buffer=a;s.connect(oc.destination);s.start();
 const p=(await oc.startRendering()).getChannelData(0),b=new Uint8Array(44+p.length*2),v=new DataView(b.buffer),w=(o,t)=>[...t].forEach((c,i)=>b[o+i]=c.charCodeAt(0));
 w(0,'RIFF');v.setUint32(4,36+p.length*2,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,p.length*2,true);
 p.forEach((x,i)=>v.setInt16(44+i*2,Math.max(-1,Math.min(1,x))*32767,true));let o='';for(let i=0;i<b.length;i+=8192)o+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(o)}
async function voAsk(audio,run){let r,d={};try{r=await fetch(voUrl(),{method:'POST',headers:await voHead(),body:JSON.stringify({audio,depts:(staff.depts||[]).map(x=>x.name).filter(Boolean)})});d=await r.json()}catch(e){if(run===VO.run)voFail(navigator.onLine?'busy':'net');return}
 if(run!==VO.run)return;if(!r.ok||d.error){voFail(d.error);return}VO.r=d;voDo(d)}
function voFail(k){VO.r=null;const T={cap:['بلغتَ سقف اليوم','وصل الاستهلاك إلى السقف اليومي. تعود المحادثة غداً، وبقية التطبيق تعمل كالمعتاد.'],quota:['وصلتَ إلى حد الاستعمال عند Google','انتظر دقيقة ثم أعد المحاولة. إذا تكرر ذلك، فراجع الرصيد في Google. بقية التطبيق تعمل كالمعتاد.'],setup:['خدمة الصوت تحتاج إلى ضبط','مفتاح Gemini أو اسم النموذج غير مقبول.'],no_key:['خدمة الصوت غير مفعّلة','لم يُضف مفتاح Gemini بعد.'],forbidden:['التكلم مع التطبيق للمدير فقط',''],net:['انقطع الإنترنت','لم يتغيّر شيء.'],too_long:['التسجيل طويل','قل طلباً واحداً قصيراً.']}[k]||['تعذّر فهم الطلب الآن','لم يتغيّر شيء. أعد المحاولة.'];voAnswer(T[0],T[1]?`<p>${esc(T[1])}</p>`:'',{cap:'كمل السقف ديال اليوم، حتى لغدا.',quota:'وصلنا للحد، جرب من بعد.',net:'تقطع الإنترنت، عاود من بعد.',too_long:'التسجيل طويل، قول غير حاجة وحدة.'}[k]||'وقع مشكل، عاود من بعد.');if(k==='cap'){const b=document.querySelector('#vosheet [data-vo=mic]');if(b)b.remove()}}

/* ---------- the answers, worked out in the app ---------- */
const voCnt=(n,a,b,c,d)=>n===1?a:n===2?b:n<11?n+' '+c:n+' '+d,voDar=(n,a,b)=>n===1?a+' وحدة':n===2?'جوج '+b:n<11?n+' ديال ال'+b:n+' '+a,voDj=n=>voDar(n,'طلبية','طلبيات'),voOrd=n=>voCnt(n,'طلبية واحدة','طلبيتان','طلبيات','طلبية');
const voLive=()=>orders.filter(o=>o.status==='saved'&&!o.deleted&&!oArc(o)&&!isDraft(o)&&!['done','paused','canceled'].includes(ostOf(o)));
/* the day of delivery, as the contract says (fifth clause): its working days from the date of the first payment; Monday is the weekly rest. '' = no contract, no date */
function voDue(o){const c=(dealOf(o.id)||{}).c||{},n=parseInt(c.days)||0;const s=((c.pays||[])[0]||{}).d||c.date||'';if(!['sent','signed','skip'].includes(c.st)||!n||!/^\d{4}-\d\d-\d\d$/.test(s))return'';const d=new Date(s+'T12:00:00Z');for(let k=0;k<n;){d.setUTCDate(d.getUTCDate()+1);if(d.getUTCDay()!==1)k++}return d.toISOString().slice(0,10)}
const voRow=(o,x)=>`<button class="fprow" data-vo="go" data-id="${esc(o.id)}"><span class="fpno">${esc(oNo(o))}</span><span class="grow"><b>${esc(dn(o.client))}</b><small>${esc(x||prodKinds(o))}</small></span><i data-lucide="chevron-left"></i></button>`;
function voList(kind){const L=voLive(),t=atToday(),end=(()=>{const d=new Date(t+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+6);return d.toISOString().slice(0,10)})();
 if(kind==='open_orders'){voAnswer(L.length?`الطلبيات المفتوحة: ${voOrd(L.length)}`:'لا توجد طلبيات مفتوحة',L.length?`<div class="volist">${L.map(o=>voRow(o,ostName(ostOf(o)))).join('')}</div>`:'',L.length?`عندك ${voDj(L.length)} مفتوحة.`:'ما كاين حتى طلبية مفتوحة.');return}
 const D=L.map(o=>[o,voDue(o)]),no=D.filter(x=>!x[1]).length,hit=D.filter(([,d])=>d&&(kind==='late_orders'?d<t:d>=t&&d<=end)).sort((a,b)=>a[1]<b[1]?-1:1);
 const T=kind==='late_orders'?(hit.length?`المتأخرة: ${voOrd(hit.length)}`:'لا توجد طلبيات متأخرة'):(hit.length?`التسليم خلال سبعة أيام: ${voOrd(hit.length)}`:'لا يوجد تسليم خلال سبعة أيام'),nt=no?`${voOrd(no)} بدون موعد، لأن الموعد يُحسب من العقد.`:'';
 voAnswer(T,`${hit.length?`<div class="volist">${hit.map(([o,d])=>voRow(o,'موعد التسليم '+dlD(d))).join('')}</div>`:''}${nt?`<p class="note">${nt}</p>`:''}`,kind==='late_orders'?(hit.length?`عندك ${voDj(hit.length)} ${hit.length===1?'معطلة':'معطلين'}.`:'ما كاين حتى طلبية معطلة.'):(hit.length?`عندك ${voDj(hit.length)} للتسليم هاد السيمانة.`:'ما كاين حتى تسليم هاد السيمانة.'))}
function voOrder(d){const n=d.no||0;if(!n){const c=view==='order'&&orders.find(o=>o.id===curOrder);return c&&c.status!=='canceled'?c:null}return orders.find(o=>o.status!=='draft'&&!o.deleted&&o.noFinal&&+o.no===n)||null}
const voNo=o=>String(o.no||'');
function voDo(d){
 if(d.person){voAnswer('اذكر رقم الطلبية بدل الاسم','<p>لم يتغيّر شيء. الأسماء والهواتف لا تُقال هنا، لأن الباقة المجانية لا تناسب بيانات الزبائن.</p>','قول غير رقم الطلبية، بلا سمية.');return}
 if(['late_orders','week_orders','open_orders'].includes(d.action)){voList(d.action);return}
 if(d.action==='late_follows'){const n=follows.filter(f=>!f.deleted&&fLate(f)).length;voAnswer(n?'المتابعات المتأخرة: '+voCnt(n,'متابعة واحدة','متابعتان','متابعات','متابعة'):'لا توجد متابعات متأخرة',n?'<button class="btn" style="width:100%" data-vo="lf">عرض المتابعات المتأخرة</button>':'',n?`عندك ${voDar(n,'متابعة','متابعات')} ${n===1?'معطلة':'معطلين'}.`:'ما كاين حتى متابعة معطلة.');return}
 if(d.action==='manual'){const o=voOrder(d);voAnswer('هذا لا يتم بالصوت',`<p>التسليم والإلغاء والحذف والأسعار والدفعات والعقود والمقاسات تغيّرها بيدك.</p>${o?`<div class="volist">${voRow(o)}</div>`:''}`,'هادي خاصك تديرها بيدك.');return}
 if(d.action==='unclear'){voAnswer('لم أفهم الطلب','<p>لم يتغيّر شيء. جرّب مثلاً: «افتح الطلبية 25» أو «ما الطلبيات المتأخرة؟»</p>','ما فهمتش، عاود من فضلك.');return}
 const o=voOrder(d);if(!o){voAnswer(d.no?`لا توجد طلبية برقم ${d.no}`:'لم أسمع رقم الطلبية','<p>لم يتغيّر شيء. أعد الجملة مع الرقم.</p>',d.no?`ما لقيتش الطلبية ${d.no}.`:'ما سمعتش رقم الطلبية، عاود.');return}
 if(d.action==='open_order'){voClose();goOrder(o.id);voSay(`هاهي الطلبية ${voNo(o)}.`);return}
 if(d.action==='open_sheet'){voClose();goOrder(o.id);voSay(`هاهي ورقة التصنيع ديال الطلبية ${voNo(o)}.`);openSheet(JSON.parse(JSON.stringify(o)),o.items.length===1?0:null);return}
 const who=`<small>الطلبية ${esc(oNo(o))} · ${esc(prodKinds(o))}</small>`,ask=(body,say,extra)=>{voBox('هل أحفظ هذا؟',`${voHeard()}<div class="vochg">${who}${body}</div><div class="row"><button class="btn main" data-vo="ok">تأكيد</button><button class="btn" data-vo="x">إلغاء</button></div>${extra||''}<button class="btn" style="width:100%;margin-top:8px" data-vo="mic"><i data-lucide="mic"></i>أعد الكلام</button>`);voSay(say)};
 VO.o=o.id;
 if(d.action==='add_follow'){const t=(d.text||'').trim();if(!t){voAnswer('لم أسمع نص المتابعة','<p>لم يتغيّر شيء. قل مثلاً: «أضف متابعة للطلبية 25: تغيير المسند».</p>','ما سمعتش شنو نزيد، عاود.');return}if(o.status==='canceled'){voAnswer('الطلبية ملغية','<p>لم يتغيّر شيء.</p>','هاد الطلبية ملغية.');return}
  ask(`<b>${esc(t)}</b><span>متابعة جديدة</span>`,`نزيد متابعة للطلبية ${voNo(o)}: ${t}. نأكد؟`,'<button class="btn" style="width:100%;margin-top:8px" data-vo="fedit">إكمال التفاصيل قبل الحفظ</button>');return}
 if(o.status!=='saved'||isDraft(o)||oLocked(o)||o.stage==='paused'){voAnswer('الطلبية مقفلة أو موقوفة','<p>لم يتغيّر شيء. حالتها الآن: '+esc(ostName(ostOf(o)))+'.</p>','هاد الطلبية مقفولة ولا موقوفة.');return}
 if(d.action==='order_status'){if(!d.status){voAnswer('لم أفهم الحالة المطلوبة','<p>لم يتغيّر شيء.</p>','ما فهمتش الحالة، عاود من فضلك.');return}if(ostOf(o)===d.status){voAnswer('الطلبية بهذه الحالة من قبل','<p>'+esc(ostName(d.status))+'</p>','هادشي مسجل من قبل.');return}
  /* the app's own question (it also checks the steps of the workers) */
  voClose();voSay(`نبدل الطلبية ${voNo(o)} ل${ostName(d.status)}؟`);setOrderStatus(o.id,d.status);return}
 const dep=(staff.depts||[]).find(x=>x.name===d.dept);if(!dep){voAnswer('لم أفهم اسم القسم','<p>لم يتغيّر شيء. الأقسام: '+esc((staff.depts||[]).map(x=>x.name).filter(Boolean).join('، '))+'.</p>','ما فهمتش سمية القسم، عاود.');return}
 const its=o.items.map((it,i)=>({it,i})).filter(({it})=>!stLocked(o,it)&&stDepts(it).some(x=>x.id===dep.id)),left=its.filter(({it})=>!stepState(o,it,dep.id).done);
 if(!its.length){voAnswer(`قسم ${dep.name} لا يعمل على هذه الطلبية`,'<p>لم يتغيّر شيء.</p>','هاد القسم ما خدامش فهاد الطلبية.');return}
 if(!left.length){voAnswer(`${dep.name}: العمل منتهٍ من قبل`,'<p>لم يتغيّر شيء.</p>','هادشي مسجل من قبل.');return}
 VO.dep=dep.id;const miss=({it})=>stepState(o,it,dep.id).G.flat().filter(x=>!stepState(o,it,dep.id).s[x.i]).map(x=>x.name).join('، ');
 ask(`<b>${esc(dep.name)}: انتهى العمل</b>${left.map(x=>`<label class="cncck"><input type="checkbox" data-voit="${esc(itemUid(x.it))}" checked><span class="grow">${esc(itemName(x.it,x.i))}<small style="display:block">تُكمل: ${esc(miss(x))}</small></span></label>`).join('')}`,`الطلبية ${voNo(o)} سالات من ${dep.name}. نسجلها؟`)}
async function voOk(){const d=VO.r,oid=VO.o,o=orders.find(x=>x.id===oid);if(!d||!o)return;
 if(d.action==='add_follow'){const id='f'+Date.now().toString(36)+rid(8),data={dev:DEV,order:oid,item:null,iidx:null,iname:'',type:'other',title:d.text.trim(),desc:'',qty:1,specs:'',dept:'',worker:'',deliver:'',due:'',urgent:false,make:true,deliverNeed:false,retNeed:false,status:'wait',snap:null,preg:null};
  voClose();fCall('follow_save',{p_id:id,p_data:data,p_fin:{paid:false,amount:'',pstat:''},p_rev:0},id,{...data,id,proposed:false,updated:Date.now(),ono:o.no,oclient:o.client});VO.undo={k:'f',id};render(true);voToast('أُضيفت المتابعة إلى الطلبية '+voNo(o));return}
 if(d.action==='dept_done'){const its=[...document.querySelectorAll('[data-voit]:checked')].map(x=>x.dataset.voit);if(!its.length){toast('اختر منتجاً واحداً على الأقل');return}const b=$('#vosheet [data-vo=ok]');if(b)b.disabled=true;
  const dep=VO.dep,nm=dName(dep);let r;try{r=await AUTH.sb.rpc('voice_dept_done',{p_order:oid,p_items:its,p_dept:dep})}catch(e){r={error:e}}
  if(r.error){if(window.LV_ON){LV.wait=0;lvTell('لم يُحفظ شيء، وقع خطأ.');toast('لم يُحفظ شيء')}VO.r=d;voAnswer('لم يُحفظ شيء',`<p>${esc(/fetch|network/i.test(r.error.message||'')?'انقطع الإنترنت.':fErr(r.error))}</p>`,'ما تسجل والو، عاود من بعد.');return}
  voClose();VO.undo={k:'d',oid,dep,u:(r.data||{}).undo||[]};voToast(`الطلبية ${voNo(o)}: انتهى قسم ${nm}`)}}
function voToast(m){const t=$('#toast');toast(m);t.insertAdjacentHTML('beforeend',' <button class="arcundo" data-vo="undo">تراجع</button>');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),7000);if(window.LV_ON){LV.wait=0;lvTell('ضغط تأكيد، وتم الحفظ.')}voSay('صافي، تسجلات.')}
async function voUndo(){const u=VO.undo;if(!u)return;VO.undo=null;voHush();
 if(u.k==='a'){arcSet(u.id,false);render(true);toast('أُلغيت الأرشفة');return}if(u.k==='t'){untrash('o',u.id);render(true);toast('تم الاسترجاع');return}if(u.k==='s'){try{await lvStatus(u.id,u.to);toast('تم التراجع')}catch(e){toast('تعذّر التراجع')}return}
 if(u.k==='c'){fCall('follow_act',{p_id:u.id,p_act:'set',p_to:u.st,p_note:'',p_media:null},u.id);render(true);toast('أُعيد فتح المتابعة');return}
 if(u.k==='f'){fCall('follow_delete',{p_id:u.id},u.id);render(true);toast('أُلغيت المتابعة، وهي في سلة المحذوفات');return}
 let r;try{r=await AUTH.sb.rpc('voice_dept_undo',{p_order:u.oid,p_dept:u.dep,p_undo:u.u})}catch(e){r={error:e}}toast(r.error?'تعذّر التراجع: '+fErr(r.error):'تم التراجع')}
window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-vo]');if(!b){if(e.target.id==='vosheet')voClose();return}e.preventDefault();e.stopPropagation();const k=b.dataset.vo;
 if(!CANW())return;if(k==='live')lvStart();else if(k==='mic')voMic();else if(k==='stop')voStop();else if(k==='x'){voClose();if(window.LV_ON&&LV.wait){LV.wait=0;lvTell('ضغط إلغاء، ولم يُحفظ شيء.')}}else if(k==='hush')voHush();else if(k==='voices')voVoices();else if(k==='try')voTry(b.dataset.i);else if(k==='tx'){VO.t=+b.dataset.i;voHush();voVList()}else if(k==='pace'){VS.pace=b.dataset.i;store('asalat-voice-pick',VS);voHush();voVList()}else if(k==='use'){VS.id=b.dataset.i;VS.nm=b.dataset.n;VO.noTts=0;store('asalat-voice-pick',VS);voVList();toast('تم اختيار الصوت')}else if(k==='ok')voOk();else if(k==='undo')voUndo();
 else if(k==='go'){const id=b.dataset.id;voClose();goOrder(id)}else if(k==='lf'){voClose();CRV.tab='i';FF.chip='late';view='follows';render()}
 else if(k==='fedit'){const t=VO.r.text.trim(),id=VO.o;voClose();fNew(id);if(FE){FE.f.type='other';FE.f.title=t;render()}}},true);
window.addEventListener('keydown',e=>{if(e.key==='Escape'){const el=$('#vosheet');if(el&&!el.hidden)voClose()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&VO.mr)voClose()});
/* the first render may come before this module has run (an account kept on the phone): render() asks for this mark first */
window.VO_READY=1;voSync();
