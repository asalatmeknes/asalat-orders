/* =====================================================================
   23/12 (agreed) — «إخبار الزبون»: one place for what the client has to know, instead of a WhatsApp button in every section.
   When he asked for the reminders on his page, his phone is told by itself (supabase/client_push.sql) and there is no button;
   otherwise one button, with the message of the step reached. What was told is kept (CT). The free WhatsApp chat in his file stays.
   ===================================================================== */
let CT=load('asalat-ct',[]);
function subTell(){if(!DB||subTell.on||!CANW()||!window.AUTH||!AUTH.active())return;subTell.on=1;
 try{DB.collection('cpush').onSnapshot(s=>{CT=s.docs.map(d=>d.data()).filter(x=>x&&x.oid);store('asalat-ct',CT);if(['order','deal','visit','creq'].includes(view)&&!(document.activeElement&&document.activeElement.matches('input,textarea,select')))render(true)},()=>{})}catch(e){}}
if(window.AUTH&&AUTH.ready)AUTH.ready.then(()=>{let n=0;const go=()=>{if(DB&&AUTH.active())subTell();else if(++n<120)setTimeout(go,700)};go()});
const ctSub=oid=>((CT.find(x=>x.u&&x.oid===oid)||{}).n||0)>0;
const ctRow=(oid,s)=>CT.filter(x=>!x.u&&x.oid===oid&&String(x.s||'').startsWith(s)).sort((a,b)=>b.at-a.at)[0]||null;
const ctLine=r=>r.wa?`أخبرته عبر واتساب <bdi>${dlAt(r.at)}</bdi>`:r.ok?`وصله تلقائياً <bdi>${dlAt(r.ok)}</bdi>`:`أُرسل له تلقائياً <bdi>${dlAt(r.at)}</bdi>، ولم يؤكد هاتفه وصوله بعد`;
/* the step reached: what he has to know now */
function ctCur(o){const d=dealOf(o.id);if(o.status==='canceled')return null;const q=d&&d.q,c=d&&d.c,sub=ctSub(o.id);if(d&&d.lost||dzPend(o)||dzNew(o))return null;
 const R=d?dlRem(d):null;if(R)return{k:'payrem',s:`p|${R.i}|${R.d}`,t:`${R.late?`الدفعة ${DL_ORD[R.i]} متأخرة منذ ${dlD(R.d)}`:R.n===0?`اليوم موعد الدفعة ${DL_ORD[R.i]}`:`الدفعة ${DL_ORD[R.i]} يوم ${dlD(R.d)}`} · ${dlDh(R.a)}`,warn:1,day:R.n<=0,m:`تذكير بالدفعة ${DL_ORD[R.i]}: ${dlF(R.a)} درهم، ${R.late?'وكان موعدها':'موعدها'} يوم ${dlD(R.d)}. التفاصيل من هنا:`};
 {const w=prWait(d);if(w&&w!=='d')return null}   // 25/12: his message is awaited: its own block, with its own reminder (prBox)
 if(c&&c.st==='sent')return{k:'contract',s:'c|'+c.at,t:'العقد جاهز ليوقّعه.',m:'العقد جاهز. يرجى الاطلاع عليه وتوقيعه من هنا:'};
 if(q&&q.st==='sent'){const n=atDiff(atToday(),new Date(q.at).toLocaleDateString('en-CA',{timeZone:'Asia/Dubai'}));return n>=3&&!q.chg?{k:'offer',s:'q|'+q.v,t:`لم يرد على عرض السعر منذ ${n} أيام.`,warn:1,nudge:1,m:'هل اطلعت على عرض السعر؟ نحن جاهزون لأي سؤال:'}:{k:'offer',s:'q|'+q.v,t:'عرض السعر جاهز.',m:'عرض السعر الخاص بك جاهز. يمكنك الاطلاع عليه والموافقة من هنا:'}}
 const st=o.status==='saved'&&{work:'بدأ العمل على طلبيته.',ready:'طلبيته جاهزة.',done:'تم التسليم.'}[o.stage];return st&&sub&&ctRow(o.id,'s|'+o.stage)?{k:o.stage,s:'s|'+o.stage,t:st}:null}
/* 25/12: has he something to do? Told by himself, or received on the client's phone: nothing on the order page (it is with the client's link) */
function ctNeed(o){if(!CANW())return false;const x=ctCur(o);if(!x||!x.m)return false;const r=ctRow(o.id,x.s),td=r&&new Date(r.at).toDateString()===new Date().toDateString();return !r||(x.day&&!td)||!!(x.nudge&&Date.now()-r.at>2*864e5)||(!r.wa&&!r.ok)}
function ctCard(o){if(!CANW())return'';const x=ctCur(o);if(!x)return'';const L=CL[o.id];if(L===undefined)clLoad(o.id);const sub=ctSub(o.id),r=ctRow(o.id,x.s),c=dtClient(o),ph=waNum((c&&c.phone)||o.client.phone||''),td=r&&new Date(r.at).toDateString()===new Date().toDateString();
 const open=!r||(x.day&&!td)||(x.nudge&&Date.now()-r.at>2*864e5),wa=(t,m)=>x.m&&L&&L.token&&ph.length>7?`<a class="btn${m?' wa':''} dlwide" data-ctwa="${x.k}" data-cts="${esc(x.s)}" data-dlwa data-cto="${esc(o.id)}" target="_blank" rel="noopener" href="https://wa.me/${ph}?text=${encodeURIComponent(`السلام عليكم ${clName(o)}، ${x.m}\n${clUrl(L.token)}`)}"><i data-lucide="send"></i>${t}</a>`:'';
 const push=sub&&x.k==='payrem'&&open?`<button class="btn main dlwide" data-ctpush="${esc(x.s)}" data-cto="${esc(o.id)}"><i data-lucide="bell-ring"></i>إرسال تذكير إلى هاتفه</button>`:'';
 return `<section class="card dlc ctc"><div class="dlhd"><h3>إخبار الزبون</h3>${sub?'<span class="stc ok">تلقائي</span>':'<span class="stc">عبر واتساب</span>'}</div>${x.warn?`<div class="warn">${x.t}</div>`:`<p style="margin:0">${x.t}</p>`}
 ${r?`<p class="note ctl">${ctLine(r)}</p>`:''}${push||(open?wa('إخباره عبر واتساب',1):r&&!r.wa&&r.ok?'':wa(r&&r.wa?'إرسال مرة أخرى':'إخباره عبر واتساب',0))}${!L&&L!==undefined&&x.m?`<button class="btn dlwide" data-clmake="${esc(o.id)}"><i data-lucide="link"></i>إنشاء رابط الزبون</button>`:''}</section>`}
/* he already has his link: from his appointment or his offer, or he opened it */
const ctHas=o=>!!(dealOf(o.id)||VISITS.some(v=>v.oid===o.id&&v.lk)||(CL[o.id]&&CL[o.id].opens)||ctSub(o.id));
async function ctTold(oid,k,s,push){try{const r=await crRpc('client_told',{p_order:oid,p_k:k,p_s:s,p_push:!!push});if(r===false)return false;if(!push&&!ctRow(oid,s)){CT.push({oid,k,s,at:Date.now(),wa:true});store('asalat-ct',CT)}return true}catch(e){console.warn(e);return null}}
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-ctwa]');if(!a)return;const d=a.dataset;setTimeout(async()=>{await ctTold(d.cto,d.ctwa,d.cts);render(true)},300)});
window.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-ctpush]');if(!b)return;e.stopPropagation();e.preventDefault();if(b.disabled)return;b.disabled=true;const r=await ctTold(b.dataset.cto,'payrem',b.dataset.ctpush,true);toast(r?'أُرسل التذكير إلى هاتف الزبون':r===false?'أُرسل تذكير اليوم من قبل':'تعذّر الإرسال الآن');render(true)},true);
