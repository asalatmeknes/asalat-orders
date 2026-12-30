/* ======================================================================
   Order chat (chat.sql) — one conversation per order, full screen like WhatsApp.
   The manager writes, then presses whom it is for (everyone / a department / a worker): that press sends.
   A worker sees messages to everyone, to his department and to himself, and writes to the manager only.
   Closed once the order is delivered; the manager's app deletes it (with its files) a month later.
   ====================================================================== */
let CHATS=load('asalat-chats',[]),CSEEN=load('asalat-cseen',{}),curChat=null,CH={att:[],txt:'',on:null,tm:null,clean:0};
const chMe=()=>(window.AUTH&&AUTH.user&&AUTH.user.id)||'';
const chOf=oid=>CHATS.filter(c=>c.order===oid).sort((a,b)=>(a.at||0)-(b.at||0));
const chUnread=oid=>{const me=chMe(),s=CSEEN[oid]||0;return CHATS.filter(c=>c.order===oid&&c.by!==me&&(c.at||0)>s).length};
const chLocked=o=>!o||o.status==='canceled'||stageOf(o)==='done';
const chPend=oid=>fq.filter(e=>(e.fn==='chat_send'&&e.args.p_order===oid)||(e.fn==='_cmedia'&&e.chat&&e.chat.p_order===oid));
const chTo=t=>t==='all'?'للجميع':t==='mgr'?'إلى المدير':t&&t.startsWith('d:')?'إلى قسم '+(dName(t.slice(2))||''):t&&t.startsWith('w:')?'إلى '+(wName(t.slice(2))||''):'';
function subChats(){if(!DB||subChats.on||!window.AUTH||!AUTH.active())return;subChats.on=1;
 try{DB.collection('chats').onSnapshot(s=>{CHATS=s.docs.map(d=>d.data()).filter(c=>c&&c.id);store('asalat-chats',CHATS);if(view==='chat'){chSeen();chPaint()}else if(['order','chats'].includes(view))render(true);chBar();chClean()},()=>{})}catch(e){}}
if(window.AUTH&&AUTH.ready)AUTH.ready.then(()=>{const go=()=>{if(DB&&AUTH.active())subChats();else setTimeout(go,700)};go()});
function chSeen(){if(!curChat)return;const l=chOf(curChat),t=l.length?l[l.length-1].at||0:0;if(t>(CSEEN[curChat]||0)){CSEEN[curChat]=t;store('asalat-cseen',CSEEN)}}
/* the chat is open on this phone: the server sends no notification for it (chat_presence) */
function chPresence(oid,on){try{if(AUTH.sb&&navigator.onLine)AUTH.sb.rpc('chat_presence',{p_order:oid,p_on:on})}catch(e){}}
setInterval(()=>{const open=view==='chat'&&curChat&&!document.hidden;if(open){if(CH.on!==curChat){if(CH.on)chPresence(CH.on,false);CH.on=curChat;CH.tm=0}if(!CH.tm||Date.now()-CH.tm>30000){CH.tm=Date.now();chPresence(curChat,true)}}else if(CH.on){chPresence(CH.on,false);CH.on=null}},2000);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&CH.on){chPresence(CH.on,false);CH.on=null}});
/* a month after delivery the manager's app deletes the chat and its files */
async function chClean(){if(!fMgr()||!DB||!ARC_OK||Date.now()-CH.clean<6*36e5)return;CH.clean=Date.now();const lim=Date.now()-30*864e5;
 const old=CHATS.filter(c=>{const o=orders.find(x=>x.id===c.order)||(trash.o||[]).find(x=>x.id===c.order);if(!o)return (c.at||0)<lim;return stageOf(o)==='done'&&((o.dates||{}).delivered||o.ts||0)<lim});
 for(const c of old){try{for(const p of ((c.media||{}).parts||[]))await ASSETS.delete(p).catch(()=>{});await DB.collection('chats').doc(c.id).delete()}catch(e){}}}
/* 26/12 (asked): «المحادثة» in a worker's bar: the conversations of all his orders, the unread first, then the latest */
const chLast=o=>{const L=chOf(o.id);return L[L.length-1]||null};
const chUnAll=()=>orders.reduce((n,o)=>n+(oArc(o)?0:chUnread(o.id)),0);
/* 26/12 (asked): the client's name alone looked like the sender: it is said that the conversation is about his order */
const chAbout=o=>`<b class="chab"><span>محادثة بخصوص طلبية</span> <span translate="no">${esc(dn(o.client))}</span></b>`;
function chPrev(c){if(!c)return '<span>لا رسائل بعد</span>';const w=c.by===chMe()?'<span>أنت</span>: ':c.name?`<span translate="no">${esc(c.name)}</span>: `:'';return w+(c.kind==='text'?`<span translate="no">${esc(String(c.text||'').slice(0,80))}</span>`:`<span>${c.kind==='audio'?'رسالة صوتية':c.kind==='image'?'صورة':'فيديو'}</span>`)}
function chWhen(t){const d=new Date(t);return fmtDay(t)===fmtDay(Date.now())?`${d.getHours()}:${String(d.getMinutes()).padStart(2,'0')}`:fmtDay(t).slice(0,5)}
function vChats(){const L=orders.filter(o=>!o.deleted&&!oArc(o)&&!oWait(o)).map(o=>[o,chLast(o),chUnread(o.id)]).filter(([o,c])=>c||!chLocked(o)).sort((a,b)=>!!b[2]-!!a[2]||((b[1]||{}).at||0)-((a[1]||{}).at||0)||(b[0].ts||0)-(a[0].ts||0));
 return `${back('home','الرئيسية')}<h2 style="margin-top:10px">المحادثة</h2><p class="note">اختر الطلبية لتكتب إلى المدير.</p>${L.map(([o,c,n])=>`<button class="item chrow${n?' on':''}" data-chat="${o.id}" data-chfrom="1"><span class="cav">${esc(String(o.no||'').padStart(3,'0'))}</span><span class="grow">${chAbout(o)}<small>${chPrev(c)}</small></span><span class="chrt">${c?`<small dir="ltr">${chWhen(c.at||0)}</small>`:''}${n?`<span class="ccnt">${n}</span>`:''}</span></button>`).join('')||'<div class="empty">لا توجد طلبيات بعد.</div>'}`}
/* the count of unread messages on the button of the bar */
function chBar(){const b=document.querySelector('#tabbar [data-view=chats]');if(!b)return;const n=chUnAll();let e=b.querySelector('em');if(!n){if(e)e.remove();return}if(!e){e=document.createElement('em');b.append(e)}e.textContent=n>9?'9+':n}
function chOpen(oid,from){CH.from=from||'';if(typeof cnClear==='function')cnClear(oid);curChat=oid;CH.att=[];view='chat';chSeen();render()}
function chBubble(c){const me=c.by===chMe(),M=fMgr(),pend=!!c.pend;const tag=c.to==='all'?'<span class="cto all">للجميع</span>':M||me?`<span class="cto">${esc(chTo(c.to))}</span>`:'<span class="cto">خاصة بك</span>';
 const body=c.kind==='text'?`<div class="ctx">${esc(c.text).replace(/\n/g,'<br>')}</div>`:fMediaHtml([c.media||{}])+(c.text?`<div class="ctx">${esc(c.text)}</div>`:'');
 const d=new Date(c.at||Date.now()),tm=`${d.getHours()}:${String(d.getMinutes()).padStart(2,'0')}`;
 return `<div class="cb ${me?'me':'ot'}">${me?'':`<div class="cnm">${esc(c.name||'')}</div>`}${tag}${body}<div class="ctm">${tm}${pend?' <i data-lucide="clock"></i>':me?' <span class="ctk">✓✓</span>':''}</div></div>`}
function chList(oid){const L=chOf(oid),me=chMe(),P=chPend(oid).map(e=>e.fn==='chat_send'?{...e.args,id:e.args.p_id,to:e.args.p_to||'mgr',kind:e.args.p_kind,text:e.args.p_text,by:me,at:e.at,pend:1}:{id:e.chat.p_id,to:e.chat.p_to,kind:e.media[0].kind,media:e.media[0],text:'',by:me,at:e.at,pend:1}).filter(p=>!L.some(c=>c.id===p.id));
 const all=[...L,...P];let day='',h='';all.forEach(c=>{const dd=fmtDay(c.at||Date.now());if(dd!==day){day=dd;h+=`<div class="cday">${dd===fmtDay(Date.now())?'اليوم':dd}</div>`}h+=chBubble(c)});
 return h||'<div class="cempty">لا رسائل بعد. اكتب أول رسالة عن هذه الطلبية.</div>'}
function chPaint(){const box=$('#cms');if(!box||!curChat)return;box.innerHTML=chList(curChat);icons();hydrateMedia();box.scrollTop=box.scrollHeight}
function chTargets(){return [['all','الجميع','megaphone'],...(staff.depts||[]).filter(d=>d.name).map(d=>['d:'+d.id,'قسم '+d.name,'users']),...(staff.workers||[]).filter(w=>w.name).map(w=>['w:'+w.id,w.name,'user'])]}
function vChat(){const o=orders.find(x=>x.id===curChat);if(!o){view='home';return vHome()}const M=fMgr(),lk=chLocked(o),recOn=rec&&rec.tgt==='C:'+o.id;
 const att=CH.att.length?`<div class="catt">${CH.att.map((m,i)=>`<span class="cachip"><i data-lucide="${m.kind==='audio'?'mic':m.kind==='image'?'image':'video'}"></i>${m.kind==='audio'?'رسالة صوتية '+fmtDur(m.dur):m.kind==='image'?'صورة':'فيديو '+fmtDur(m.dur)}<button data-cattx="${i}" aria-label="حذف المرفق"><i data-lucide="x"></i></button></span>`).join('')}</div>`:'';
 const sendBtns=M?chTargets().map(([k,n,ic])=>`<button class="csend${k==='all'?' all':''}" data-csend="${k}"><i data-lucide="${ic}"></i>${esc(n)}</button>`).join(''):'<button class="csend all" data-csend="mgr"><i data-lucide="send"></i>إرسال إلى المدير</button>';
 return `<div class="chatfs" dir="rtl"><div class="chd"><button class="cbk" data-cback aria-label="رجوع"><i data-lucide="chevron-right"></i></button><span class="cav">${esc(String(o.no||'').padStart(3,'0'))}</span><span class="grow">${M?`<b>${oNo(o)?esc(oNo(o))+' ':''}${esc(dn(o.client))}</b>`:chAbout(o)}<small>${M?'كل الرسائل':'العامة وما يخصك'}</small></span></div>
 <div class="cms" id="cms">${chList(o.id)}</div>
 ${lk?'<div class="clock"><i data-lucide="lock"></i>الطلبية مُسلَّمة. المحادثة للقراءة فقط، وتُحذف بعد شهر من التسليم.</div>':`<div class="ccmp">${att}<div class="cbar"><div class="cinp"><button data-catt="pick" aria-label="إرفاق صورة أو فيديو"><i data-lucide="paperclip"></i></button><textarea data-ffree data-ctx rows="1" placeholder="${M?'اكتب ثم اختر لمن ترسل':'رسالة إلى المدير'}">${esc(CH.txt)}</textarea><button data-catt="cam" aria-label="تصوير"><i data-lucide="camera"></i></button></div><button class="cmic${recOn?' on':''}" data-cmic aria-label="${recOn?'إيقاف التسجيل':'رسالة صوتية'}"><i data-lucide="${recOn?'square':'mic'}"></i></button></div>
 ${recOn?'<div class="recbar" role="status"><span class="dot"></span>جارٍ التسجيل <span id="rect">0:00</span></div>':''}${M?'<div class="clbl">إرسال إلى:</div>':''}<div class="csnd${CH.txt.trim()||CH.att.length?' on':''}">${sendBtns}</div></div>`}</div>`}
/* recordings and attachments wait in the composer until a «send to» button is pressed */
async function chAddMedia(kind,blob,name){if(!blob||!blob.size)return;const m=await fPrep(kind,blob,name);if(m.size>MAXMEDIA){toast('الملف أكبر من '+mb(MAXMEDIA));return}
 if(kind==='video'&&(m.dur||0)>61){toast('الفيديو أطول من دقيقة. صوّر مقطعاً أقصر أو قصّه ثم أرسله.');return}CH.att.push(m);if(view==='chat')render(true)}
function chSend(to){const o=orders.find(x=>x.id===curChat);if(!o||chLocked(o))return;const t=CH.txt.trim();if(!t&&!CH.att.length){toast(fMgr()?'اكتب رسالة أو أرفق ملفاً، ثم اختر لمن ترسل':'اكتب رسالة أو أرفق ملفاً');return}
 const nid=()=>'c'+Date.now().toString(36)+rid(6);
 CH.att.forEach(m=>fCall('_cmedia',{},null,null,{media:[m],chat:{p_id:nid(),p_order:o.id,p_to:to}}));
 if(t)fCall('chat_send',{p_id:nid(),p_order:o.id,p_to:to,p_kind:'text',p_text:t,p_media:null},null,null);
 CH.txt='';CH.att=[];render(true)}
window.addEventListener('click',async e=>{const b=e.target.closest('[data-chat],[data-cback],[data-csend],[data-catt],[data-cattx],[data-cmic]');if(!b||!b.closest('#app'))return;const d=b.dataset;
 if(d.chat){e.stopPropagation();if(CANW()&&cfNeed(orders.find(x=>x.id===d.chat))){toast('أكّد الطلبية أولاً: العمال لا يرونها بعد');return}CH.back=backView;chOpen(d.chat,d.chfrom?'chats':'');return}
 if(d.cback!=null){if(rec&&String(rec.tgt).startsWith('C:'))stopAudio();if(CH.from==='chats'){view='chats';render();return}curOrder=curChat;backView=CH.back||backView;view='order';render();return}
 if(d.csend){chSend(d.csend);return}
 if(d.cattx!=null){CH.att.splice(+d.cattx,1);render(true);return}
 if(d.catt){fPickFiles(async ms=>{for(const m of ms){if(m.kind==='video'&&(m.dur||0)>61){toast('الفيديو أطول من دقيقة. صوّر مقطعاً أقصر أو قصّه ثم أرسله.');continue}CH.att.push(m)}render(true)},d.catt==='cam'?'video':'');return}
 if(d.cmic!=null){startAudio('C:'+curChat);return}});
document.addEventListener('input',e=>{if(e.target.matches&&e.target.matches('[data-ctx]')){CH.txt=e.target.value;const s=document.querySelector('.csnd');if(s)s.classList.toggle('on',!!(CH.txt.trim()||CH.att.length));e.target.style.height='auto';e.target.style.height=Math.min(120,e.target.scrollHeight)+'px'}});

/* every product keeps one id on all phones (reports, follow-ups, sheets): older orders get theirs saved once, by the manager */
setInterval(()=>{if(!fMgr()||!DB)return;orders.forEach(o=>{if(isDraft(o)||!(o.items||[]).some(it=>!it.uid))return;o.items.forEach(itemUid);upsertLocal(o);writeDoc('orders',o,true)})},5000);
