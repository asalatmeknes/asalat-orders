/* =====================================================================
   24/12 (asked: «smooth, as if I were talking in Gemini») — a live conversation. The server function gives a one-time ticket
   (never the key) that already holds the instructions and the tools; the phone then talks to Gemini directly.
   Gemini only ASKS for things («tools»); this file does them. On the free plan it receives order numbers, products, measurements, states and dates only.
   On the paid plan (secret GEMINI_PAID=1) also clients' names and phones, prices, contracts, notes and chats, and the workers' attendance (his choice of 24/12); never the identity number of a contract, nor recordings or photos.
   One dollar a day at most (voice_spend in supabase/voice.sql): checked before the ticket, counted during the talk. Every change shows the same card as before and waits for «تأكيد».
   If the conversation cannot start, the one-sentence way (24c-voice.js) opens in its place.
   ===================================================================== */
const LV={ws:null,ac:null,st:null,q:[],at:0,ok:0,mute:0,last:0,t0:0,run:0,note:null,wait:0,cap:'',me:'',tick:0,paid:false,use:0,tu:0,sent:0,left:0,act:null};
/* the rules he gives by talking to us; sent with each new conversation. A correction of his manners goes HERE (no change on the server) */
const LV_NOTES=[
 'لا تكرر كلامه ولا تصف ما فعلته إذا كان يراه على الشاشة. مثال: «رجع للصفحة الرئيسية» → افتحها واسكت، ولا تقل «رجعت للصفحة الرئيسية».',
 'إذا كان فتح صفحة أو كتابة خانة أو ضغط زر هو كل ما طلبه، أرسل done مع الطلب ثم اسكت تماماً. إذا بقيت خطوات، أكملها دون أن تعلن كل خطوة.',
 'ما فيه رقم مهم (مقاس، ساعات، مبلغ، تاريخ، رقم طلبية يتغير) أعده مرة واحدة في كلمات قليلة ليتأكد أنك سمعته، دون جملة طويلة. أمثلة: «ساعتين لعمر، من 6 لـ 8» أو «440. وB؟» أو «3200 درهم».',
 'تكلم فقط لأحد هذه الأسباب: جواب عن سؤاله، سؤال عن معلومة ناقصة، سبب رفض أو مشكلة، رقم مهم كما سبق، أو زر يجب أن يضغطه بيده: قل «أكّد» فقط.',
 'المتابعة لا تُسجَّل كجملة واحدة. استدع add_followup (مع رقم الطلبية إذا قاله، وما وصفه في text)، ثم امشِ معه بأسئلة الصفحة بالترتيب: لمن، النوع، القسم، العامل، الصور والتسجيلات، الملاحظة، ثم يضغط الحفظ. قل ask وانتظر، وأرسل جوابه بـ draft_answer. «من بعد» = draft_skip، «رجع» = draft_back.',
 'كل تسجيل جديد في التطبيق يمشي بترتيب صفحته كما يعمله بيده: زبون، موعد، ساعات إضافية، غياب، إجازة، عرض سعر، عقد، دفعة، عامل، ملف CNC. استدع start_form (أو record_overtime و record_absence و new_appointment إذا أعطاك المعلومات مع الطلب)، ثم اسأل ask سؤالاً سؤالاً بـ draft_answer. لا تجمع سؤالين، ولا تسجّل شيئاً من جملة واحدة وتترك الباقي. إذا كانت صفحة تسجيل مفتوحة على الشاشة: start_form مع kind=here.',
 'التصحيح: إذا قال إن شيئاً كُتب غلط، أو طلب تبديله أو مسحه، صححه فوراً في أي وقت قبل الحفظ: استدع fill مع name = اسم الخانة (الملاحظة، العامل، القسم، النوع، الجدار A…) و value = النص الصحيح كاملاً، و id = 0. القيمة الجديدة تحل محل القديمة، ولا تُضاف إليها. للمسح: value فارغة. لتبديل كلمة واحدة: خذ النص المكتوب (إذا لم تعرفه استعمل see_page) وأرسله كله بعد التصحيح. ثم قل النص الجديد بكلمات قليلة وأكمل من حيث كنتم. لا تقل أبداً إنك لا تقدر على التصحيح.',
 'الصور والملفات والكاميرا: لا تقل إنه لا صلاحية لك. اضغط أنت زر الصور في الصفحة بـ press (في المتابعة يظهر الزر وحده عند خطوة الصور)، فيظهر له زر كبير أسفل الشاشة. قل فقط: «اضغط الزر». هو يلمسه ويختار، لأن الهاتف لا يفتح الصور إلا بلمسة.',
 'التنقل: لتذهب إلى أي مكان في التطبيق (صفحة، قسم في الإعدادات، موديلات مثل المساند والبوكسات، مجلد CNC، عامل، قسم)، من أي صفحة كنتم: press مع id = 0 و name = اسم المكان كما قاله، ومعه الصفحة إذا ذكرها («الإعدادات المساند»، «ملفات CNC البوكسات»). و«رجع» وحدها: press مع name = رجوع. open_page للصفحات الكبيرة فقط.',
 'بعد فتح أي صفحة أو مجلد: لا تقل إنه فارغ، ولا كم فيه، ولا أسماء ما بداخله، ولا تصفه. قل المحتوى فقط إذا سألك عنه («شنو كاين فيه؟»)، وعندها استدع see_page.',
 'أين هو الآن: كل جواب من التطبيق فيه screen_now أو where، وهو المكان المفتوح فعلاً على شاشته. لا تقل إنك فتحت شيئاً أو رجعت أو إن مكاناً فارغ إلا إذا كان where هو ذلك المكان. lookup يبحث فقط ولا يفتح شيئاً على الشاشة. إذا تكلم عن «هنا» أو «هذه الصفحة» أو سألك ما فيها، استدع see_page أولاً، لأنه قد يكون تنقل بيده.',
 'بعد رسالة [التطبيق] عن الحفظ لا تقل شيئاً، لأن التطبيق يظهرها له. تكلم فقط إذا بقي شيء من طلبه.',
 'بعد تنفيذ أي أمر لا تقل «تم» ولا «done» ولا «واخا» ولا «صافي» ولا «ها هي»: هو يرى النتيجة على الشاشة. اسكت، أو قل السؤال التالي مباشرة. إذا لم يُنفَّذ الأمر، قل السبب.',
 'لا مقدمات ولا مجاملات: لا «واخا، غادي ندير»، ولا «واش محتاج شي حاجة أخرى».'
].map(x=>'- '+x).join('\n');
/* he speaks the language of the app («العربية» = darija), and another one only when he is asked to (24/12) */
const LV_LG={ar:['MOROCCAN ARABIC (DARIJA)','الدارجة المغربية'],'ar-MA':['MOROCCAN ARABIC (DARIJA)','الدارجة المغربية'],'ar-EG':['EGYPTIAN ARABIC','العامية المصرية'],en:['ENGLISH','الإنجليزية'],am:['AMHARIC','الأمهرية'],fr:['FRENCH','الفرنسية']},lvLg=()=>LV_LG[langOf(prefs.lang)]||LV_LG.ar;
const lvNotes=()=>{const [E,A]=lvLg();return `- لغة الكلام (أقوى من أي لغة ذُكرت قبلها): RESPOND IN ${E}. YOU MUST RESPOND UNMISTAKABLY IN ${E}. تكلم بـ${A} في كل جواب، حتى لو سمعت صوتاً غير واضح أو كلاماً يشبه لغة أخرى. لا تغيّر اللغة أبداً من نفسك. تتكلم بلغة أخرى فقط إذا طلب منك المدير ذلك بوضوح، أو إذا قال لك [التطبيق] إن لغة التطبيق تغيرت. إذا لم تفهم ما سمعته، اطلب منه أن يعيد.${/^ar/.test(langOf(prefs.lang))?'':' أسئلة التطبيق (ask) وأجوبته مكتوبة بالعربية: ترجمها إلى هذه اللغة عندما تقولها.'}\n`+LV_NOTES};
const LV_WS='wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token=';
/* the microphone → 16 kHz, 16 bit, a piece every 100 ms */
const LV_WK=`registerProcessor('lv',class extends AudioWorkletProcessor{constructor(){super();this.r=sampleRate/16000;this.p=0;this.s=0;this.n=0;this.o=new Int16Array(1600);this.i=0}
process(I){const x=I[0][0];if(x)for(let k=0;k<x.length;k++){this.s+=x[k];this.n++;this.p++;if(this.p>=this.r){this.p-=this.r;const v=Math.max(-1,Math.min(1,this.s/this.n));this.s=0;this.n=0;this.o[this.i++]=v*32767;if(this.i===1600){const c=this.o.slice();this.port.postMessage(c.buffer,[c.buffer]);this.i=0}}}return true}})`;
const lvB64=b=>{const u=new Uint8Array(b);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)};
const lvSend=o=>{if(LV.ws&&LV.ws.readyState===1)LV.ws.send(JSON.stringify(o))};
const lvTell=t=>{if(LV.ok){if(/تم الحفظ|حُفظت/.test(t))lvBeepOn();LV.last=Date.now();lvSend({realtimeInput:{text:'[التطبيق] '+t}})}};
function lvBar(state){let b=$('#lvbar');if(!b){b=document.createElement('div');b.id='lvbar';b.setAttribute('role','region');b.setAttribute('aria-label','محادثة مع التطبيق');document.body.appendChild(b);
  b.innerHTML=`<span class="lvorb" aria-hidden="true"><i></i></span><span class="grow"><b id="lvst" role="status"></b><small id="lvcap"></small></span><button data-lv="mute" aria-pressed="false" aria-label="كتم الميكروفون"><i data-lucide="mic-off"></i></button><button data-lv="end" class="end" aria-label="إنهاء المحادثة"><i data-lucide="x"></i></button>`;icons()}
 b.hidden=false;b.dataset.s=state;$('#lvst').textContent=LV.mute&&state!=='say'?'الميكروفون مكتوم':{go:'لحظة…',hear:'أسمعك، تكلّم',say:'يتكلم… قاطعه متى شئت'}[state]||'';$('#lvcap').textContent=(state==='say'?LV.cap:LV.me)||(LV.paid?'اسألني عن طلبية أو زبون أو عامل':'اذكر رقم الطلبية، دون أسماء')}
async function lvStart(){if(window.LV_ON)return;if(VD)vdShow();if(rec){toast('أوقف التسجيل الجاري أولاً');return}voClose();if(!navigator.onLine){voMic();return}
 voUnlock();window.LV_ON=1;const run=++LV.run;Object.assign(LV,{hb:lvHb(),lg:0,sn:0,lt:-1,ok:0,mute:0,q:[],at:0,cap:'',me:'',note:null,wait:0,act:null,paid:false,use:0,tu:0,sent:0,left:0,t0:Date.now(),last:Date.now()});voSync();lvBar('go');
 try{if(navigator.audioSession)navigator.audioSession.type='play-and-record'}catch(e){}
 try{const AC=window.AudioContext||window.webkitAudioContext;LV.ac=new AC();LV.ac.resume();
  try{LV.st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})}catch(e){lvEnd();voBox('الميكروفون غير متاح',`<p>اسمح للتطبيق باستعمال الميكروفون من إعدادات الهاتف، ثم أعد المحاولة.</p>${VO_AGAIN}`);return}
  if(run!==LV.run){return}
  const r=await fetch(voUrl(),{method:'POST',headers:await voHead(),body:JSON.stringify({live:true,notes:lvNotes(),voice:VS.id,depts:(staff.depts||[]).map(x=>x.name).filter(Boolean)})}),d=await r.json();if(run!==LV.run)return;if(!r.ok||!d.token)throw new Error(d.error||'busy');LV.paid=d.paid===true;LV.left=Math.max(0,(+d.cap||0)-(+d.spent||0));
  const u=URL.createObjectURL(new Blob([LV_WK],{type:'text/javascript'}));await LV.ac.audioWorklet.addModule(u);URL.revokeObjectURL(u);if(run!==LV.run)return;
  const ws=LV.ws=new WebSocket(LV_WS+encodeURIComponent(d.token));ws.binaryType='arraybuffer';
  const late=setTimeout(()=>{if(run===LV.run&&!LV.ok)lvFail()},9000);
  ws.onopen=()=>ws.send(JSON.stringify({setup:{model:d.model}}));
  ws.onmessage=async e=>{if(run!==LV.run)return;let m;try{m=JSON.parse(typeof e.data==='string'?e.data:new TextDecoder().decode(e.data))}catch(x){return}if(m.setupComplete){clearTimeout(late);LV.ok=1;lvMic();lvBar('hear')}lvMsg(m)};
  ws.onclose=e=>{clearTimeout(late);if(run!==LV.run)return;if(!LV.ok)lvFail(e.code===1011||/quota/i.test(e.reason||'')?'quota':'');else{const q=/quota|exhaust/i.test(e.reason||'');lvEnd();toast(q?'وصلتَ إلى حد الاستعمال أو انتهى الرصيد عند Google.':'انتهت المحادثة')}};
  LV.lng=prefs.lang;LV.tick=setInterval(()=>{const n=Date.now();if(LV.lng!==prefs.lang&&!hvArN){LV.lng=prefs.lang;lvTell('تغيرت لغة التطبيق. تكلم من الآن بـ'+lvLg()[1]+' فقط. لا تجب على هذه الرسالة.')}lvPay();if(LV.left&&lvCost()>=LV.left){lvEnd();voFail('cap');return}if(n-LV.last>45000){lvEnd();toast('أُغلقت المحادثة لعدم الكلام')}else if(n-LV.t0>9.5*60000){lvEnd();toast('انتهت المحادثة. افتحها من جديد للمتابعة.')}},1000);
 }catch(e){if(run===LV.run)lvFail(e.message)}}
/* it did not start: the one-sentence way */
function lvFail(k){lvEnd();if(k==='quota'||k==='cap'){voFail(k);return}toast('المحادثة المباشرة غير متاحة الآن. قل جملة واحدة.');voMic()}
function lvMic(){const s=LV.ac.createMediaStreamSource(LV.st),w=new AudioWorkletNode(LV.ac,'lv',{numberOfOutputs:0});w.port.onmessage=e=>{if(!LV.mute&&LV.ok)lvSend({realtimeInput:{audio:{data:lvB64(e.data),mimeType:'audio/pcm;rate=16000'}}})};s.connect(w);LV.wk=w}
/* the cost, rounded up: what Gemini counts, and never less than the price of the minutes */
const lvCost=()=>LV.ok?Math.max(LV.use+LV.tu,(Date.now()-LV.t0)/6e4*.012):LV.use+LV.tu;
function lvPay(all){const c=lvCost()-LV.sent;if(c<=0||(!all&&c<.01))return;LV.sent+=c;AUTH.sb.rpc('voice_spend',{p_usd:+c.toFixed(5)}).then(r=>{if(r&&r.error)console.warn('voice_spend',r.error.message)},()=>{})}
/* 24/12: Google sends the count several times during one turn, each time the whole of the turn; the last one, with turnComplete, is the final one. They are not added up. */
function lvUse(u){const s=(L,n,a,t)=>{const D=L||[],k=D.reduce((x,y)=>x+(+y.tokenCount||0),0);return D.reduce((x,y)=>x+(+y.tokenCount||0)*(y.modality==='TEXT'?t:a),0)+Math.max(0,(+n||0)-k)*a};LV.tu=(s(u.promptTokensDetails,u.promptTokenCount,3,.75)+s(u.responseTokensDetails,u.responseTokenCount,12,4.5)+(+u.thoughtsTokenCount||0)*4.5)/1e6}
function lvEnd(){if(LV.ok)lvPay(true);LV.run++;window.LV_ON=0;clearInterval(LV.tick);lvBeepOff();lvQuiet();const w=LV.ws;LV.ws=null;LV.ok=0;try{if(w)w.close()}catch(e){}if(LV.st)LV.st.getTracks().forEach(t=>t.stop());if(LV.ac)LV.ac.close().catch(()=>{});LV.st=LV.ac=LV.wk=null;try{if(navigator.audioSession)navigator.audioSession.type='auto'}catch(e){}const b=$('#lvbar');if(b)b.remove();hvPickOff();voSync()}
/* ---------- his voice ---------- */
const lvHb=()=>({q:[],n:0,t:'',go:0});
function lvPlay(b){const a=LV.ac;if(!a)return;const p=new Int16Array(Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer);if(!p.length)return;const f=a.createBuffer(1,p.length,24000),c=f.getChannelData(0);for(let i=0;i<p.length;i++)c[i]=p[i]/32768;
 const s=a.createBufferSource();s.buffer=f;s.connect(a.destination);LV.at=Math.max(LV.at,a.currentTime+.06);s.start(LV.at);LV.at+=f.duration;LV.q.push(s);s.onended=()=>{LV.q=LV.q.filter(x=>x!==s);LV.last=Date.now();if(!LV.q.length&&window.LV_ON)lvBar('hear')};lvBar('say')}
function lvQuiet(){LV.q.forEach(s=>{s.onended=null;try{s.stop()}catch(e){}});LV.q=[];LV.at=0}
/* 24/12 (his remark: «done» or «تم» after every order, while he sees the screen): the start of an answer waits until its words show that it says something.
   An answer made only of such words is never heard; anything else is played at once and whole. */
/* 24/12 (asked): a short beep in the place of «تم», when an order was carried out and he says nothing more. Never after a refusal */
const LV_BP=[[[880,880,0,.09]],[[660,660,0,.08],[990,990,.1,.11]],[[1100,520,0,.12]],[[1320,1320,0,.45]]],LV_BEEP=1;
function lvBeep(){const A=LV.ac;if(!A)return;LV.bn=(LV.bn||0)+1;const t=A.currentTime+.02;LV_BP[LV_BEEP].forEach(([f,g,d,n])=>{const o=A.createOscillator(),v=A.createGain();o.frequency.setValueAtTime(f,t+d);o.frequency.exponentialRampToValueAtTime(g,t+d+n);v.gain.setValueAtTime(.0001,t+d);v.gain.exponentialRampToValueAtTime(.25,t+d+.008);v.gain.exponentialRampToValueAtTime(.0001,t+d+n);o.connect(v);v.connect(A.destination);o.start(t+d);o.stop(t+d+n+.02)})}
const lvBeepOff=()=>{clearTimeout(LV.bt);LV.bt=0},lvBeepOn=()=>{lvBeepOff();LV.bt=setTimeout(()=>{LV.bt=0;if(window.LV_ON&&!LV.q.length)lvBeep()},700)};
const LV_ACK=new Set('تم تمام تمت دان ضان ضن دون ضل دن done ok okay اوك اوكي اوكاي واخا وخا صافي حاضر مزيان هاهو هاهي هاك ها هو هي راه راهي راهو ليك لك لي هنا دابا الان بنجاح الحفظ الفتح التغيير حليت حليتها حليتو حليته فتحت فتحتها فتحتو فتحته تفتح تفتحات تحل تحلات درتها درتو سجلتها سجلتو كتبتها كتبتو رجعت رجعنا مشيت مشينا سير يالله'.split(' '));
function lvAck(t,end){const W=lvNorm(t).replace(/[^a-z\u0621-\u064a0-9 ]/g,' ').split(' ').filter(Boolean);return W.every((w,i)=>LV_ACK.has(w)||(!end&&i===W.length-1&&[...LV_ACK].some(a=>a.startsWith(w))))}
/* p: a piece of sound · end: the answer is complete */
function lvHear(p,end){const H=LV.hb;if(p){if(H.go){lvPlay(p);return}H.q.push(p);H.n+=p.length*.75/48000}if(!H.go&&((H.t.trim()&&!lvAck(H.t,end))||H.n>2.2||(end&&!H.t.trim()))){H.go=1;if(H.q.length)lvBeepOff();H.q.forEach(lvPlay);H.q=[];if(H.t)LV.cap=H.t.slice(-160)}if(end){if(!H.go)LV.cap='';LV.hb=lvHb()}}
/* 24/12 (his remark: now and then a sentence in Spanish or English): a whole sentence without one Arabic letter is cut, and asked again in darija. Three times a talk at most */
function lvLang(){if(!/^ar/.test(langOf(prefs.lang))||LV.lg>=3||LV.lt===LV.sn||/[\u0600-\u06ff]/.test(LV.cap)||(LV.cap.match(/[a-z\u00c0-\u024f]{2,}/gi)||[]).length<4)return;LV.lg++;LV.lt=LV.sn;LV.hb=lvHb();lvQuiet();LV.cap='';lvTell('تكلمت بلغة أخرى. أعد الجواب نفسه بـ'+lvLg()[1]+' فقط، بكلمات قليلة.')}
function lvMsg(m){if(m.usageMetadata)lvUse(m.usageMetadata);if(m.serverContent&&m.serverContent.turnComplete){LV.use+=LV.tu;LV.tu=0;LV.sn++}const c=m.serverContent;if(c){
  if(c.interrupted){LV.hb=lvHb();lvQuiet();LV.cap='';lvBar('hear')}
  if(c.inputTranscription&&c.inputTranscription.text){LV.last=Date.now();if(LV.fresh!==0){LV.me='';LV.fresh=0}LV.me=(LV.me+c.inputTranscription.text).slice(-120);if(/(ب|تكلم|هضر|دوي|كلمني).{0,14}(انجليز|إنجليز|نجليز|نكليز|فرنس|اسبان|إسبان|سبنيول|لغة|لغه)|ترجم|english|fran[cç]ais|espa[nñ]ol/i.test(LV.me))LV.lg=9;if(!LV.q.length)lvBar('hear')}
  if(c.outputTranscription&&c.outputTranscription.text){if(LV.fresh===0){LV.cap='';LV.fresh=1}LV.hb.t+=c.outputTranscription.text;LV.cap=(LV.cap+c.outputTranscription.text).slice(-160);lvLang();lvHear()}
  ((c.modelTurn||{}).parts||[]).forEach(p=>{if(p.inlineData&&p.inlineData.data){LV.last=Date.now();lvHear(p.inlineData.data)}});if(c.turnComplete||c.generationComplete)lvHear(null,1)}
 if(m.toolCall)(m.toolCall.functionCalls||[]).forEach(f=>{lvBeepOff();let r;try{r=lvTool(f.name,f.args||{})}catch(e){r={error:'تعذّر ذلك'}}const S=x=>{if(x&&!x.error&&!x.problem&&!x.ask&&!x.big_button&&(x.opened||(x.pressed&&x.pressed!==true)||x.filled||x.corrected))lvBeepOn();if(LV.paid&&x&&typeof x==='object'&&!x.where)x={...x,screen_now:hvWhere()};if((f.args||{}).done===true&&x&&!x.error&&!x.problem&&x.pressed!==false&&(x.opened||x.pressed||(x.filled&&!/\d/.test(x.value||''))))x={result:'ok',scheduling:'SILENT'};LV.last=Date.now();lvSend({toolResponse:{functionResponses:[{id:f.id,name:f.name,response:x}]}})};if(r&&r.then)r.then(S,()=>S({error:'تعذّر ذلك'}));else S(r)})}

/* ---------- 24/12: the paid plan — clients, prices, workers. On the free plan (LV.paid false) none of this leaves the phone ---------- */
const lvNorm=x=>String(x||'').toLowerCase().replace(/[\u064b-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/\s+/g,' ').trim();
const lvTxt=h=>String(h||'').replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/\s+/g,' ').trim();
const lvFol=f=>({followup_no:+f.no||0,order_no:+f.ono||0,work:LV.paid?String(f.title||'').slice(0,160):(FTM[f.type]||[])[1]||'متابعة',status:FSN[f.status]||f.status,due:f.due?String(f.due).slice(0,10):'بدون موعد',late:fLate(f)});
const lvFols=()=>follows.filter(f=>!f.deleted&&!f.proposed&&FOPEN(f.status));
function lvMoney(o){const d=dealOf(o.id),q=d&&d.q,c=d&&d.c;if(!q||!+q.total)return null;const got=dlGot(d),D=c&&Array.isArray(c.pays)&&c.pays.length?dlDue(d).filter(x=>x.left>0):[];return {total_aed:+q.total,paid_aed:got,left_aed:Math.max(0,dlR(q.total-got)),stage:lvTxt(dlSub(o)),...(D[0]&&['signed','skip'].includes(c.st)?{next_payment_aed:D[0].left,next_payment_date:D[0].d,payment_late:!!D[0].d&&D[0].d<atToday()}:{})}}
function lvFull(o){const x=lvOrder(o);x.items=o.items.filter(it=>it&&it.type).map((it,i)=>{const L=stLocked(o,it)?[]:stDepts(it).map(d=>({department:d.name,steps_left:(S=>S.G.flat().filter(y=>!S.s[y.i]).map(y=>y.name))(stepState(o,it,d.id))})).filter(y=>y.steps_left.length);
  return {name:itemName(it,i),measurements_cm:lvTxt(line(it)),...(it.type==='salon'?{depth:it.depth||'',height:it.height||'',wood_color:it.color||''}:it.type==='curtain'?{width:it.width||'',height:it.height||'',fabrics:(it.fabrics||[]).filter(Boolean)}:{}),left:L}});
 x.choices=chRows(o).filter(r=>r.v).map(r=>r.t+': '+r.v);x.followups=lvFols().filter(f=>f.order===o.id).slice(0,12).map(lvFol);if(LV.paid){x.emirate=(o.client||{}).emirate||'';const m=lvMoney(o);x.money=m||'لا يوجد عرض سعر'}return x}
/* a worker by the name he said: one only, else the list to choose from */
function lvWorker(n){const q=lvNorm(n),W=(staff.workers||[]).filter(w=>w.name);if(!q)return {error:'اسم العامل ناقص'};const E=W.filter(w=>lvNorm(w.name)===q),H=E.length?E:W.filter(w=>lvNorm(w.name).includes(q)||q.includes(lvNorm(w.name)));return H.length===1?{w:H[0]}:{error:H.length?'أكثر من عامل بهذا الاسم':'لا يوجد عامل بهذا الاسم',workers:(H.length?H:W).map(w=>w.name)}}
const lvDate=d=>/^\d{4}-\d\d-\d\d$/.test(d||'')&&!isNaN(Date.parse(d+'T12:00:00Z'))?d:'',lvMin=t=>{const m=/^(\d{1,2}):(\d\d)$/.exec(String(t||'').trim());return m&&+m[1]<24&&+m[2]<60?+m[1]*60+ +m[2]:NaN};
const lvForm='الصفحة مفتوحة ومملوءة. اطلب منه أن يراجعها ويضغط حفظ. لا تقل إنها حُفظت.';
/* a card of this file: what «تأكيد» does is kept in LV.act */
function lvAsk(small,big,act,btn){voClose();LV.act=act;LV.wait=1;voBox(btn?'رسالة واتساب':'هل أحفظ هذا؟',`<div class="vochg"><small>${small}</small>${big}</div><div class="row">${btn||'<button class="btn main" data-lv="ok">تأكيد</button>'}<button class="btn" data-vo="x">إلغاء</button></div>`);return {saved:false,shown_on_screen:true,next:'اطلب منه بكلمة قصيرة أن يضغط على الشاشة. لا تقل إن الأمر تم.'}}
/* may this page be left for another? not while something is being written */
const lvFree=()=>!['new','fedit','visit'].includes(view)&&!rec&&!(typeof SET_HOLD!=='undefined'&&SET_HOLD&&view==='settings'&&setDirty())&&!(view==='cnc'&&CNX.edit)&&!EDITS.some(x=>{try{return x.dirty()}catch(e){return false}})&&!(view==='deal'&&DLV.f)&&!(view==='att'&&(ATV.p&&ATV.p!=='one'||ATV.act))&&!(view==='client'&&cdirty)&&!vdOn();
/* 24/12 (his example): «add 2 hours to Omar» — overtime starts when the work of that day ends (the hours of Settings), or lies in the break; on the weekly rest every hour counts.
   «from 6 to 8» is the evening. What falls inside the working hours is never written: the start moves to the end of the work. */
function lvOt(d,a){const S=atDay(d),H=Math.round((+a.hours||0)*60),hm=m=>atT(m%1440);let f=lvMin(a.from),t=lvMin(a.to),note='';if(H<0||H>960)return {error:'عدد الساعات غير معقول'};
 if(!S.length){if(a.full_day){f=480;t=1080}else if(isNaN(f))return {error:'هذا يوم راحة، كل ساعاته إضافية. اسأله من أي ساعة بدأ'};if(isNaN(t)&&H)t=f+H;if(!isNaN(t)&&t<=f&&t+720>f)t+=720;return isNaN(t)?{error:'اسأله إلى أي ساعة'}:{f,t}}
 const end=S[S.length-1][1],B=S.length>1?[S[0][1],S[1][0]]:null,pm=x=>x<=720&&(x+720>=end||(B&&x+720>=B[0]&&x+720<B[1]))?x+720:x;
 if(a.during_break){if(!B)return {error:'لا توجد استراحة في هذا اليوم'};return {f:B[0],t:H?Math.min(B[1],B[0]+H):B[1]}}
 if(isNaN(f)){f=end;if(!H&&isNaN(t))return {error:'اسأله كم ساعة'}}else f=pm(f);
 if(isNaN(t))t=H?f+H:NaN;else if(t<=f&&t+720>f)t+=720;if(isNaN(t))return {error:'اسأله كم ساعة، أو إلى أي ساعة'};
 if(B&&f>=B[0]&&f<B[1]&&t<=B[1])return {f,t};
 if(t<=f)t+=1440;if(f<end){if(t<=end)return {error:`هذا داخل وقت العمل. الساعات الإضافية تبدأ من ${hm(end)}${B?` أو في الراحة بين ${hm(B[0])} و ${hm(B[1])}`:''}. اسأله من جديد`};f=end;note=`العمل ينتهي ${hm(end)}، فالحساب من ${hm(end)}`}
 return {f,t,note}}
const lvRecs=(L,m)=>L.filter(x=>x.status!=='x'&&atIn(x,m)).sort(atSort).slice(0,25).map(x=>({worker:wName(x.worker),kind:lvTxt(atKind(x)),when:lvTxt(atRange(x)),amount:lvTxt(atQty(x)),order_no:+x.ono||undefined,state:AT_ST[x.status][0]}));
function lvMore(n,a,o,miss){const P=['money','workers','attendance','appointments','record_absence','record_overtime','new_appointment','whatsapp_message'];if(P.includes(n)&&!LV.paid)return {error:'غير متاح'};
 const busy=()=>!lvFree();
 if(n==='followups'){const L=lvFols().filter(f=>(!a.no||(o&&f.order===o.id))&&(!a.late_only||fLate(f)));return a.no&&!o?miss():{count:L.length,followups:L.slice(0,20).map(lvFol)}}
 if(n==='close_followup'){const f=lvFols().find(x=>+x.no===+a.followup_no);if(!f)return {error:'لا توجد متابعة مفتوحة بهذا الرقم'};const fee=fFeeOpen(f);
  return lvAsk(`${esc(fNo(f))} · الطلبية ${esc(String(f.ono||''))}`,`<b>إغلاق المتابعة</b><span>${esc(f.title||'')}</span>${fee?'<p class="warn">تنبيه: رسومها لم تُدفع بعد.</p>':''}`,async()=>{fCall('follow_act',{p_id:f.id,p_act:'close',p_to:null,p_note:'',p_media:null},f.id);render(true);return ['أُغلقت المتابعة '+fNo(f),{k:'c',id:f.id,st:f.status}]})}
 if(n==='step_done'){if(!o)return miss();if(o.status!=='saved'||isDraft(o)||oLocked(o)||o.stage==='paused')return {error:'الطلبية مقفلة أو موقوفة'};const dp=(staff.depts||[]).find(x=>x.name&&lvNorm(x.name)===lvNorm(a.department));if(!dp)return {error:'لا يوجد قسم بهذا الاسم',departments:(staff.depts||[]).map(x=>x.name).filter(Boolean)};
  const q=lvNorm(a.step),C=o.items.map((it,i)=>({it,i})).filter(({it})=>!stLocked(o,it)&&stDepts(it).some(x=>x.id===dp.id)).map(x=>{const S=stepState(o,x.it,dp.id),L=S.done?[]:S.G.flat().filter(y=>!S.s[y.i]);return {...x,S,L,s:L.find(y=>lvNorm(y.name)===q)}}),H=C.filter(x=>x.s);
  if(!H.length)return {error:'هذه الخطوة غير موجودة أو انتهت من قبل',steps_left:[...new Set(C.flatMap(x=>x.L.map(y=>y.name)))]};const R=H.filter(x=>{const g=x.S.G.findIndex(G=>G.some(y=>y.i===x.s.i));return x.S.G.slice(0,g).flat().every(y=>x.S.s[y.i])});if(!R.length)return {error:'قبلها خطوات لم تنتهِ',steps_left:H[0].L.map(y=>y.name)};
  return lvAsk(`الطلبية ${esc(oNo(o))} · ${esc(dp.name)}`,`<b>انتهت الخطوة: ${esc(R[0].s.name)}</b>${R.map(x=>`<label class="cncck"><input type="checkbox" data-voit="${esc(itemUid(x.it))}" data-ix="${x.s.i}" checked><span class="grow">${esc(itemName(x.it,x.i))}</span></label>`).join('')}`,async()=>{const T=[...document.querySelectorAll('[data-voit]:checked')].map(x=>[x.dataset.voit,+x.dataset.ix]);if(!T.length)throw new Error('اختر منتجاً واحداً على الأقل');let U=[];for(const [u,ix] of T){const r=await AUTH.sb.rpc('voice_step_done',{p_order:o.id,p_item:u,p_dept:dp.id,p_idx:ix});if(r.error){if(!U.length)throw new Error(fErr(r.error));toast('لم تُحفظ الخطوة في كل المنتجات');break}U=U.concat((r.data||{}).undo||[])}return ['انتهت الخطوة: '+R[0].s.name,{k:'d',oid:o.id,dep:dp.id,u:U}]})}
 if(n==='money'){const L=orders.filter(x=>x.status==='saved'&&!x.deleted&&!oArc(x)&&!isDraft(x)).map(x=>[x,lvMoney(x)]).filter(([,m])=>m&&m.left_aed>0),row=([x,m])=>({no:+x.no,client:dn(x.client),left_aed:m.left_aed,next_payment_aed:m.next_payment_aed||null,next_payment_date:m.next_payment_date||''});
  const S=L.filter(([,m])=>m.next_payment_aed);return {left_total_aed:dlR(S.reduce((t,[,m])=>t+m.left_aed,0)),late:S.filter(([,m])=>m.payment_late).slice(0,20).map(row),next_7_days:S.filter(([,m])=>m.next_payment_date>=atToday()&&m.next_payment_date<=atAdd(atToday(),7)).slice(0,20).map(row)}}
 if(n==='workers'){const t=atToday(),A=attAll();return {today:t,workers:(staff.workers||[]).filter(w=>w.name).map(w=>{const x=A.find(y=>y.worker===w.id&&y.kind!=='ot'&&y.type!=='late'&&!['x','n','w'].includes(y.status)&&y.d<=t&&(y.d2||y.d)>=t);return {name:w.name,department:dName(w.dept)||'',today:x?lvTxt(atKind(x)):'لا يوجد غياب مسجل'}}),waiting_requests:attWait()}}
 if(n==='attendance'){const m=/^\d{4}-\d\d$/.test(a.month||'')?a.month:atToday().slice(0,7),A=attAll(),one=L=>{const s=atSum(L,m);return {overtime_hours:+atNum(s.ot),leave_days:s.leave,absent_excused_days:s.excused,absent_unexcused_days:s.unexcused,sick_days:s.sick,late_hours:+atNum(s.late),warnings:s.warn,deduction_days:s.dd,deduction_hours:+atNum(s.dh),waiting_requests:s.wait}};
  /* 24/12 (asked): «the overtime report» — no name needed; the page itself opens beside the answer */
  const show=wid=>{if(!lvFree())return false;Object.assign(ATV,{p:'',tab:'w',m,w:wid||'',cur:'',f:null,act:null});view='att';render();window.scrollTo(0,0);return true};
  if(!String(a.worker||'').trim()){const W=(staff.workers||[]).filter(w=>w.name).map(w=>({name:w.name,...one(A.filter(x=>x.worker===w.id))}));return {month:m,all_workers:one(A),workers:W,records:lvRecs(A.filter(x=>x.kind==='ot'),m),page_opened:show('')}}
  const w=lvWorker(a.worker);if(w.error)return w;const L=A.filter(x=>x.worker===w.w.id);return {worker:w.w.name,month:m,...one(L),records:lvRecs(L,m),page_opened:show(w.w.id)}}
 if(n==='appointments'){const L=vsMine();return {count:L.length,appointments:L.slice(0,15).map(v=>({client:vsName(v),date:v.d,time:v.t,goes:v.who==='mgr'?'المدير':wName(v.who),status:lvTxt((vsCf(v)||[])[1]||''),address:v.ad||''}))}}
 if(n==='record_absence'||n==='record_overtime'){if(busy())return {error:'هناك صفحة مفتوحة للتعديل. اطلب منه أن يحفظها أو يغلقها أولاً.'};let fix=null;const w=lvWorker(a.worker);if(w.error)return w;const d=lvDate(a.date)||atToday();
  if(n==='record_overtime'){const z=lvOt(d,a);if(z.error)return z;const{f,t}=z;fix=z;voClose();atNew('ot');Object.assign(ATV.f,{d,f,t,worker:w.w.id,oid:o?o.id:a.no?null:''})}
  else{const e=lvDate(a.date_to)||d;voClose();atNew('abs');Object.assign(ATV.f,{d,d2:e<d?d:e,worker:w.w.id,type:['excused','unexcused','sick'].includes(a.type)?a.type:''})}
  render();window.scrollTo(0,0);const c=atCheck(),bad=c.err||c.miss||(c.hit?'هذا مسجل من قبل':'');return {opened:true,date:d,...(fix?{from:atT(fix.f),to:atT(fix.t%1440),hours:+atNum(atMins(d,fix.f,fix.t).n),...(fix.note?{note:fix.note}:{})}:{}),...(bad?{problem:bad}:{}),next:lvForm}}
 if(n==='new_appointment'){if(busy())return {error:'هناك صفحة مفتوحة للتعديل. اطلب منه أن يحفظها أو يغلقها أولاً.'};const q=lvNorm(a.client),H=q.length<2?[]:clients.filter(c=>!c.mergedInto&&!c.deleted&&lvNorm((c.nick||'')+' '+(c.name||'')).includes(q)),d=lvDate(a.date),m=lvMin(a.time);if(H.length!==1)return {error:H.length?'أكثر من زبون بهذا الاسم. اطلب منه اسماً أوضح':'لا يوجد زبون بهذا الاسم. الزبون الجديد يُضاف باليد',clients:H.slice(0,6).map(dn)};if(!d||isNaN(m))return {error:'اليوم أو الساعة ناقصة'};if(d<atToday())return {error:'هذا اليوم مضى'};
  const c=H[0],L=vsOrds(c.id);localStorage.removeItem('asalat-vsf');voClose();VSV.f={...vsFormNew(),cid:c.id,ph:c.phone||'',ad:c.address||'',map:c.map||'',oc:L.length===1?L[0].id:'',d,t:atT(m)};VSV.err='';VSQ.q='';VSQ.n=null;view='visit';render();window.scrollTo(0,0);return {opened:true,client:dn(c),next:lvForm}}
 if(n==='whatsapp_message'){if(!o)return miss();const c=dtClient(o),ph=waNum((c&&c.phone)||(o.client||{}).phone||''),t=String(a.text||'').trim().slice(0,1200);if(ph.length<8)return {error:'لا يوجد رقم واتساب لهذا الزبون'};if(!t)return {error:'نص الرسالة ناقص'};
  return lvAsk(`الطلبية ${esc(oNo(o))} · <span translate="no">${esc(dn(o.client))}</span>`,`<p style="white-space:pre-wrap;margin:8px 0 0">${esc(t)}</p>`,null,`<a class="btn wa main" href="https://wa.me/${ph}?text=${encodeURIComponent(t)}" target="_blank" rel="noopener" data-lv="wa">فتح واتساب</a>`)}
 return null}
async function lvOk(b){const f=LV.act;if(!f)return;b.disabled=true;try{const [m,u]=await f();LV.act=null;voClose();if(u){VO.undo=u;voToast(m)}else{toast(m);LV.wait=0;if(window.LV_ON)lvTell('ضغط تأكيد، وتم الحفظ.');else voSay('صافي، تسجلات.')}}catch(e){b.disabled=false;toast(/fetch|network/i.test(e.message||'')?'انقطع الإنترنت':e.message||'لم يُحفظ شيء')}}

/* ---------- what it may ask for ---------- */
function lvOrder(o){const L=o.items.filter(it=>it&&it.type),D={};L.forEach(it=>{if(stLocked(o,it))return;stDepts(it).forEach(d=>{const x=D[d.name]||(D[d.name]={n:0,k:0});x.n++;if(stepState(o,it,d.id).done)x.k++})});const due=voDue(o);
 return {no:+o.no,...(LV.paid?{client:dn(o.client)}:{}),products:prodKinds(o),status:ostName(ostOf(o)),delivery_date:due||'بدون موعد (لا يوجد عقد)',late:!!due&&due<atToday()&&ostOf(o)!=='done',departments_finished:Object.keys(D).filter(k=>D[k].k===D[k].n),departments_left:Object.keys(D).filter(k=>D[k].k<D[k].n)}}
function lvTool(n,a){
 const no=Math.floor(+a.no)||0,o=no?orders.find(x=>x.status!=='draft'&&!x.deleted&&x.noFinal&&+x.no===no):null,miss=()=>({error:no?'لا توجد طلبية برقم '+no:'رقم الطلبية ناقص'});
 if(n==='list_orders'){const t=atToday(),w=new Date(t+'T12:00:00Z');w.setUTCDate(w.getUTCDate()+6);const e=w.toISOString().slice(0,10),L=voLive(),H=L.filter(x=>{const d=voDue(x);return a.kind==='late'?d&&d<t:a.kind==='week'?d>=t&&d<=e:true});return {count:H.length,orders:H.slice(0,30).map(x=>{const y=lvOrder(x);return {no:y.no,...(y.client?{client:y.client}:{}),products:y.products,status:y.status,delivery_date:y.delivery_date}}),orders_without_date:L.filter(x=>!voDue(x)).length}}
 if(n==='order_info')return o?lvFull(o):miss();
 /* offered by the server only on the paid plan; the search happens here, only numbers and states go back */
 if(n==='find_order'){if(!LV.paid)return {error:'غير متاح'};const N=lvNorm,q=N(a.name);if(q.length<2)return {error:'الاسم ناقص'};const H=orders.filter(x=>x.status!=='draft'&&!x.deleted&&x.noFinal&&N((x.client||{}).nick+' '+(x.client||{}).name).includes(q));return {count:H.length,orders:H.slice(0,10).map(x=>({no:+x.no,client:dn(x.client),products:prodKinds(x),status:ostName(ostOf(x))}))}}
 if(n==='late_followups'){const L=follows.filter(f=>!f.deleted&&fLate(f));return {count:L.length,order_numbers:[...new Set(L.map(f=>+f.ono||0).filter(Boolean))]}}
 {const d=$('#v6dlg');if(d&&!d.hidden&&!['see_page','press','fill','lookup','list_orders','order_info','find_order','money','workers','attendance','appointments','followups','client_info','order_notes','contract_info','requests'].includes(n))return {error:'هناك سؤال مفتوح على الشاشة. اطلب منه أن يجيب عنه أولاً.'}}
 if(vdOn()&&['open_order','open_sheet','record_absence','record_overtime','new_appointment'].includes(n))return {error:'توجد مسودة طلبية مفتوحة. اطلب منه أن يحفظها أو يلغيها أولاً.'};
 const ex=lvExtra(n,a,o,miss)||lvMore(n,a,o,miss);if(ex)return ex;
 if(n==='end_conversation'){setTimeout(()=>{const z=()=>LV.q.length?setTimeout(z,300):lvEnd();z()},1500);return {ok:true}}
 if(!['open_order','open_sheet','department_done','add_followup','set_status'].includes(n))return {error:'غير متاح'};
 if(!o)return miss();if(!lvFree())return {error:'هناك صفحة مفتوحة للتعديل. اطلب منه أن يحفظها أو يغلقها أولاً.'};
 const d={person:false,no,heard:'',dept:'',status:'',text:''};LV.note=null;
 if(n==='open_order'||n==='open_sheet'){d.action=n;VO.r=d;voDo(d);return LV.note?{error:LV.note}:{ok:true,opened:true}}
 if(n==='department_done'){d.action='dept_done';d.dept=String(a.department||'').trim()}else if(n==='add_followup'){d.action='add_follow';d.text=String(a.text||'').trim().slice(0,200)}else{d.action='order_status';d.status=['work','ready'].includes(a.status)?a.status:''}
 VO.r=d;LV.wait=0;voDo(d);if(LV.note)return {error:LV.note};LV.wait=n==='set_status'?0:1;return {saved:false,shown_on_screen:true,next:'اطلب منه بكلمة قصيرة أن يضغط تأكيد على الشاشة. لا تقل إنها حُفظت.'}}

window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-lv]');if(!b||b.dataset.lv==='wa')return;e.preventDefault();e.stopPropagation();
 if(b.dataset.lv==='ok'){lvOk(b);return}if(b.dataset.lv==='end')lvEnd();else{LV.mute=LV.mute?0:1;b.setAttribute('aria-pressed',!!LV.mute);if(LV.mute)lvSend({realtimeInput:{audioStreamEnd:true}});lvBar(LV.q.length?'say':'hear')}},true);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&window.LV_ON)lvEnd()});
