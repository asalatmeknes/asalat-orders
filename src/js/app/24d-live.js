/* =====================================================================
   24/12 (asked: «smooth, as if I were talking in Gemini») — a live conversation. The server function gives a one-time ticket
   (never the key) that already holds the instructions and the tools; the phone then talks to Gemini directly.
   Gemini only ASKS for things («tools»); this file does them. It receives order numbers, products, states, dates and departments:
   never a client's name, phone, address, price or note. Every change shows the same card as before and waits for «تأكيد».
   If the conversation cannot start, the one-sentence way (24c-voice.js) opens in its place.
   ===================================================================== */
const LV={ws:null,ac:null,st:null,q:[],at:0,ok:0,mute:0,last:0,t0:0,run:0,note:null,wait:0,cap:'',me:'',tick:0};
const LV_WS='wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token=';
/* the microphone → 16 kHz, 16 bit, a piece every 100 ms */
const LV_WK=`registerProcessor('lv',class extends AudioWorkletProcessor{constructor(){super();this.r=sampleRate/16000;this.p=0;this.s=0;this.n=0;this.o=new Int16Array(1600);this.i=0}
process(I){const x=I[0][0];if(x)for(let k=0;k<x.length;k++){this.s+=x[k];this.n++;this.p++;if(this.p>=this.r){this.p-=this.r;const v=Math.max(-1,Math.min(1,this.s/this.n));this.s=0;this.n=0;this.o[this.i++]=v*32767;if(this.i===1600){const c=this.o.slice();this.port.postMessage(c.buffer,[c.buffer]);this.i=0}}}return true}})`;
const lvB64=b=>{const u=new Uint8Array(b);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)};
const lvSend=o=>{if(LV.ws&&LV.ws.readyState===1)LV.ws.send(JSON.stringify(o))};
const lvTell=t=>{if(LV.ok){LV.last=Date.now();lvSend({realtimeInput:{text:'[التطبيق] '+t}})}};
function lvBar(state){let b=$('#lvbar');if(!b){b=document.createElement('div');b.id='lvbar';b.setAttribute('role','region');b.setAttribute('aria-label','محادثة مع التطبيق');document.body.appendChild(b);
  b.innerHTML=`<span class="lvorb" aria-hidden="true"><i></i></span><span class="grow"><b id="lvst" role="status"></b><small id="lvcap"></small></span><button data-lv="mute" aria-pressed="false" aria-label="كتم الميكروفون"><i data-lucide="mic-off"></i></button><button data-lv="end" class="end" aria-label="إنهاء المحادثة"><i data-lucide="x"></i></button>`;icons()}
 b.hidden=false;b.dataset.s=state;$('#lvst').textContent=LV.mute&&state!=='say'?'الميكروفون مكتوم':{go:'لحظة…',hear:'أسمعك، تكلّم',say:'يتكلم… قاطعه متى شئت'}[state]||'';$('#lvcap').textContent=(state==='say'?LV.cap:LV.me)||'اذكر رقم الطلبية، دون أسماء'}
async function lvStart(){if(window.LV_ON)return;if(rec){toast('أوقف التسجيل الجاري أولاً');return}voClose();if(!navigator.onLine){voMic();return}
 voUnlock();window.LV_ON=1;const run=++LV.run;Object.assign(LV,{ok:0,mute:0,q:[],at:0,cap:'',me:'',note:null,wait:0,t0:Date.now(),last:Date.now()});voSync();lvBar('go');
 try{if(navigator.audioSession)navigator.audioSession.type='play-and-record'}catch(e){}
 try{const AC=window.AudioContext||window.webkitAudioContext;LV.ac=new AC();LV.ac.resume();
  try{LV.st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})}catch(e){lvEnd();voBox('الميكروفون غير متاح',`<p>اسمح للتطبيق باستعمال الميكروفون من إعدادات الهاتف، ثم أعد المحاولة.</p>${VO_AGAIN}`);return}
  if(run!==LV.run){return}
  const r=await fetch(voUrl(),{method:'POST',headers:await voHead(),body:JSON.stringify({live:true,voice:VS.id,depts:(staff.depts||[]).map(x=>x.name).filter(Boolean)})}),d=await r.json();if(run!==LV.run)return;if(!r.ok||!d.token)throw new Error(d.error||'busy');
  const u=URL.createObjectURL(new Blob([LV_WK],{type:'text/javascript'}));await LV.ac.audioWorklet.addModule(u);URL.revokeObjectURL(u);if(run!==LV.run)return;
  const ws=LV.ws=new WebSocket(LV_WS+encodeURIComponent(d.token));ws.binaryType='arraybuffer';
  const late=setTimeout(()=>{if(run===LV.run&&!LV.ok)lvFail()},9000);
  ws.onopen=()=>ws.send(JSON.stringify({setup:{model:d.model}}));
  ws.onmessage=async e=>{if(run!==LV.run)return;let m;try{m=JSON.parse(typeof e.data==='string'?e.data:new TextDecoder().decode(e.data))}catch(x){return}if(m.setupComplete){clearTimeout(late);LV.ok=1;lvMic();lvBar('hear')}lvMsg(m)};
  ws.onclose=e=>{clearTimeout(late);if(run!==LV.run)return;if(!LV.ok)lvFail(e.code===1011||/quota/i.test(e.reason||'')?'quota':'');else{const q=/quota|exhaust/i.test(e.reason||'');lvEnd();toast(q?'انتهت الحصة المجانية الآن. جرّب لاحقاً.':'انتهت المحادثة')}};
  LV.tick=setInterval(()=>{const n=Date.now();if(n-LV.last>45000){lvEnd();toast('أُغلقت المحادثة لعدم الكلام')}else if(n-LV.t0>9.5*60000){lvEnd();toast('انتهت المحادثة. افتحها من جديد للمتابعة.')}},1000);
 }catch(e){if(run===LV.run)lvFail(e.message)}}
/* it did not start: the one-sentence way */
function lvFail(k){lvEnd();if(k==='quota'){voFail('quota');return}toast('المحادثة المباشرة غير متاحة الآن. قل جملة واحدة.');voMic()}
function lvMic(){const s=LV.ac.createMediaStreamSource(LV.st),w=new AudioWorkletNode(LV.ac,'lv',{numberOfOutputs:0});w.port.onmessage=e=>{if(!LV.mute&&LV.ok)lvSend({realtimeInput:{audio:{data:lvB64(e.data),mimeType:'audio/pcm;rate=16000'}}})};s.connect(w);LV.wk=w}
function lvEnd(){LV.run++;window.LV_ON=0;clearInterval(LV.tick);lvQuiet();const w=LV.ws;LV.ws=null;LV.ok=0;try{if(w)w.close()}catch(e){}if(LV.st)LV.st.getTracks().forEach(t=>t.stop());if(LV.ac)LV.ac.close().catch(()=>{});LV.st=LV.ac=LV.wk=null;try{if(navigator.audioSession)navigator.audioSession.type='auto'}catch(e){}const b=$('#lvbar');if(b)b.remove();voSync()}
/* ---------- his voice ---------- */
function lvPlay(b){const a=LV.ac;if(!a)return;const p=new Int16Array(Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer);if(!p.length)return;const f=a.createBuffer(1,p.length,24000),c=f.getChannelData(0);for(let i=0;i<p.length;i++)c[i]=p[i]/32768;
 const s=a.createBufferSource();s.buffer=f;s.connect(a.destination);LV.at=Math.max(LV.at,a.currentTime+.06);s.start(LV.at);LV.at+=f.duration;LV.q.push(s);s.onended=()=>{LV.q=LV.q.filter(x=>x!==s);LV.last=Date.now();if(!LV.q.length&&window.LV_ON)lvBar('hear')};lvBar('say')}
function lvQuiet(){LV.q.forEach(s=>{s.onended=null;try{s.stop()}catch(e){}});LV.q=[];LV.at=0}
function lvMsg(m){const c=m.serverContent;if(c){
  if(c.interrupted){lvQuiet();LV.cap='';lvBar('hear')}
  if(c.inputTranscription&&c.inputTranscription.text){LV.last=Date.now();if(LV.fresh!==0){LV.me='';LV.fresh=0}LV.me=(LV.me+c.inputTranscription.text).slice(-120);if(!LV.q.length)lvBar('hear')}
  if(c.outputTranscription&&c.outputTranscription.text){if(LV.fresh===0){LV.cap='';LV.fresh=1}LV.cap=(LV.cap+c.outputTranscription.text).slice(-160)}
  ((c.modelTurn||{}).parts||[]).forEach(p=>{if(p.inlineData&&p.inlineData.data){LV.last=Date.now();lvPlay(p.inlineData.data)}})}
 if(m.toolCall)(m.toolCall.functionCalls||[]).forEach(f=>{let r;try{r=lvTool(f.name,f.args||{})}catch(e){r={error:'تعذّر ذلك'}}LV.last=Date.now();lvSend({toolResponse:{functionResponses:[{id:f.id,name:f.name,response:r}]}})})}

/* ---------- what it may ask for ---------- */
function lvOrder(o){const L=o.items.filter(it=>it&&it.type),D={};L.forEach(it=>{if(stLocked(o,it))return;stDepts(it).forEach(d=>{const x=D[d.name]||(D[d.name]={n:0,k:0});x.n++;if(stepState(o,it,d.id).done)x.k++})});const due=voDue(o);
 return {no:+o.no,products:prodKinds(o),status:ostName(ostOf(o)),delivery_date:due||'بدون موعد (لا يوجد عقد)',late:!!due&&due<atToday()&&ostOf(o)!=='done',departments_finished:Object.keys(D).filter(k=>D[k].k===D[k].n),departments_left:Object.keys(D).filter(k=>D[k].k<D[k].n)}}
function lvTool(n,a){
 const no=Math.floor(+a.no)||0,o=no?orders.find(x=>x.status!=='draft'&&!x.deleted&&x.noFinal&&+x.no===no):null,miss=()=>({error:no?'لا توجد طلبية برقم '+no:'رقم الطلبية ناقص'});
 if(n==='list_orders'){const t=atToday(),w=new Date(t+'T12:00:00Z');w.setUTCDate(w.getUTCDate()+6);const e=w.toISOString().slice(0,10),L=voLive(),H=L.filter(x=>{const d=voDue(x);return a.kind==='late'?d&&d<t:a.kind==='week'?d>=t&&d<=e:true});return {count:H.length,orders:H.slice(0,30).map(x=>{const y=lvOrder(x);return {no:y.no,products:y.products,status:y.status,delivery_date:y.delivery_date}}),orders_without_date:L.filter(x=>!voDue(x)).length}}
 if(n==='order_info')return o?lvOrder(o):miss();
 /* offered by the server only on the paid plan; the search happens here, only numbers and states go back */
 if(n==='find_order'){const N=x=>String(x||'').toLowerCase().replace(/[\u064b-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/\s+/g,' ').trim(),q=N(a.name);if(q.length<2)return {error:'الاسم ناقص'};const H=orders.filter(x=>x.status!=='draft'&&!x.deleted&&x.noFinal&&N((x.client||{}).nick+' '+(x.client||{}).name).includes(q));return {count:H.length,orders:H.slice(0,10).map(x=>({no:+x.no,products:prodKinds(x),status:ostName(ostOf(x))}))}}
 if(n==='late_followups'){const L=follows.filter(f=>!f.deleted&&fLate(f));return {count:L.length,order_numbers:[...new Set(L.map(f=>+f.ono||0).filter(Boolean))]}}
 if(n==='end_conversation'){setTimeout(()=>{const z=()=>LV.q.length?setTimeout(z,300):lvEnd();z()},1500);return {ok:true}}
 if(!['open_order','open_sheet','department_done','add_followup','set_status'].includes(n))return {error:'غير متاح'};
 if(!o)return miss();if(!VO_VIEWS.includes(view))return {error:'هناك صفحة مفتوحة للتعديل. اطلب منه أن يحفظها أو يغلقها أولاً.'};
 const d={person:false,no,heard:'',dept:'',status:'',text:''};LV.note=null;
 if(n==='open_order'||n==='open_sheet'){d.action=n;VO.r=d;voDo(d);return LV.note?{error:LV.note}:{ok:true,opened:true}}
 if(n==='department_done'){d.action='dept_done';d.dept=String(a.department||'').trim()}else if(n==='add_followup'){d.action='add_follow';d.text=String(a.text||'').trim().slice(0,200)}else{d.action='order_status';d.status=['work','ready'].includes(a.status)?a.status:''}
 VO.r=d;LV.wait=0;voDo(d);if(LV.note)return {error:LV.note};LV.wait=n==='set_status'?0:1;return {saved:false,shown_on_screen:true,next:'اطلب منه بكلمة قصيرة أن يضغط تأكيد على الشاشة. لا تقل إنها حُفظت.'}}

window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-lv]');if(!b)return;e.preventDefault();e.stopPropagation();
 if(b.dataset.lv==='end')lvEnd();else{LV.mute=LV.mute?0:1;b.setAttribute('aria-pressed',!!LV.mute);if(LV.mute)lvSend({realtimeInput:{audioStreamEnd:true}});lvBar(LV.q.length?'say':'hear')}},true);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&window.LV_ON)lvEnd()});
