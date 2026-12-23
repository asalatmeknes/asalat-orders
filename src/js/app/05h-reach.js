/* =====================================================================
   23/12 (asked, points 8 and 9) — did what the manager sent reach the worker's phone?
   The phone confirms by itself when a notification arrives (sw.js), the app when it is opened (push_here). supabase/reach.sql keeps it.
   The manager sees «وصل / لم يصل بعد» in the order, the appointment and the follow-up, and one page with every worker.
   Alerts in the bell: pmiss (nothing arrived after an hour of work) and pgone (the app was deleted or its notifications turned off).
   ===================================================================== */
let REACH=load('asalat-reach',[]);
function subReach(){if(!DB||subReach.on||!CANW()||!window.AUTH||!AUTH.active())return;subReach.on=1;
 try{DB.collection('reach').onSnapshot(s=>{REACH=s.docs.map(d=>d.data()).filter(x=>x&&x.id);store('asalat-reach',REACH);if(['order','visit','follow','reach'].includes(view)&&!(document.activeElement&&document.activeElement.matches('input,textarea,select')))render(true)},()=>{})}catch(e){}}
/* the worker's app is open and shows its notifications: the server is told once for what is new */
async function rcHere(){if(CANW()||document.hidden||!navigator.onLine||!window.AUTH||!AUTH.active()||rcHere.b)return;const m=fnotes.reduce((a,n)=>Math.max(a,+n.at||0),0),k='asalat-rch',l=load(k,{});if(l.m>=m&&l.u===AUTH.user.id&&Date.now()-(l.t||0)<36e5)return;
 rcHere.b=1;try{const r=await AUTH.sb.rpc('push_here',{});if(!r.error)store(k,{m,u:AUTH.user.id,t:Date.now()})}catch(e){}finally{rcHere.b=0}}
if(window.AUTH&&AUTH.ready)AUTH.ready.then(()=>{let n=0;const go=()=>{if(DB&&AUTH.active()){subReach();setTimeout(rcHere,1500)}else if(++n<120)setTimeout(go,700)};go()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(rcHere,1200)});addEventListener('online',()=>setTimeout(rcHere,1500));
const rcU=uid=>REACH.find(x=>x.u&&x.uid===uid)||{dev:0,ok:0,pr:false},rcT=t=>`${new Date(t).toDateString()===new Date().toDateString()?'':fmtDay(t)+' '}${new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}`;
function rcSt(r){const u=rcU(r.uid);return r.ok?['ok','وصل',rcT(r.ok)]:!u.dev?['late','لم يصل','لا إشعارات على هاتفه']:u.ok>r.at?['','في التطبيق','هاتفه متصل']:u.pr?['hot','لم يصل بعد','']:['','أُرسل','']}
const rcChip=r=>{const s=rcSt(r);return `<span class="rcs"><span class="stc ${s[0]}">${s[1]}</span>${s[2]?`<small><bdi>${s[2]}</bdi></small>`:''}</span>`};
/* the last one sent to each worker about this order / appointment / follow-up */
function rcHtml(k,id){if(!CANW())return'';const m=new Map();REACH.filter(r=>!r.u&&r[k]===id).sort((a,b)=>b.at-a.at).forEach(r=>{if(!m.has(r.uid))m.set(r.uid,r)});const L=[...m.values()];if(!L.length)return'';const ok=L.filter(r=>r.ok).length,bad=L.some(r=>['late','hot'].includes(rcSt(r)[0]));
 return `<details class="rc"${bad?' open':''}><summary><i data-lucide="${bad?'bell-off':'bell-ring'}"></i><b>وصول الإشعارات</b><span class="stc ${bad?'hot':ok===L.length?'ok':''}">${ok} من ${L.length}</span></summary>${L.map(r=>`<div class="rcr"><span class="grow"><b translate="no">${esc(r.n)}</b><small>${esc(NK[r.k]||'')} · <bdi>${rcT(r.at)}</bdi></small></span>${rcChip(r)}</div>`).join('')}</details>`}
/* every worker */
function vReach(){const U=REACH.filter(x=>x.u).map(u=>({u,L:REACH.filter(r=>!r.u&&r.uid===u.uid).sort((a,b)=>b.at-a.at)})).map(x=>({...x,w:x.L.filter(r=>!r.ok&&r.at>(x.u.ok||0))})).sort((a,b)=>(a.u.dev>0)-(b.u.dev>0)||b.w.length-a.w.length||a.u.n.localeCompare(b.u.n,'ar'));
 const ex=u=>{const w=staff.workers.find(x=>x.id===u.w);return !!(w&&w.pushExempt)};
 return `${back('staff','العمال والصلاحيات')}<h2 style="margin-top:10px">وصول الإشعارات</h2><p class="note">هاتف العامل يؤكد وحده وصول كل إشعار. إذا لم يصل شيء خلال ساعة عمل، يأتيك تنبيه واحد.</p>
 ${U.map(({u,L,w})=>`<details class="rc"><summary><b class="grow" translate="no">${esc(u.n)}</b>${!u.dev?`<span class="stc ${ex(u)?'':'late'}">${ex(u)?'معفى من الإشعارات':'لا إشعارات على هاتفه'}</span>`:w.length&&u.pr?`<span class="stc hot">لم يصله ${w.length}</span>`:u.pr?'<span class="stc ok">تصله</span>':'<span class="stc">لم يؤكد هاتفه بعد</span>'}</summary>
 <p class="note">${u.ok?`آخر اتصال: <bdi>${rcT(u.ok)}</bdi>`:'لم يتصل هاتفه منذ تشغيل هذه الميزة.'}</p>${L.slice(0,10).map(r=>`<div class="rcr"><span class="grow"><b>${esc(NK[r.k]||'')}</b><small>${[r.ono?'#'+String(r.ono).padStart(3,'0'):'',esc(r.t||'')].filter(Boolean).join(' · ')} · <bdi>${rcT(r.at)}</bdi></small></span>${rcChip(r)}</div>`).join('')||'<p class="note">لم يُرسل له شيء بعد.</p>'}</details>`).join('')||'<div class="empty">لا يوجد عمال بحسابات مفعّلة.</div>'}`}
