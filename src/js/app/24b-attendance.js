/* ======================================================================
   23/12 — «الحضور»: overtime hours, leaves and absences of the workers.
   Only the exceptions are recorded. The worker records his overtime and asks for a leave; the manager approves, corrects or refuses
   (a correction and a refusal need a reason), and records absences and lateness (the worker can also record his own absence: the manager approves it, or makes it «بدون عذر»). After a decision that differs from what the worker
   wrote he has two buttons, «موافق» and «اعتراض» (one objection, within 3 days; no answer = «لم يرد», never «وافق»).
   Data: att/<id> (each worker reads his own rows only), changed only by the functions of supabase/attendance.sql through the
   offline queue of the follow-ups; the working hours: meta/att («الإعدادات ← أوقات العمل»). No wages here: hours and days only.
   ====================================================================== */
let ATT=load('asalat-att',[]),ATC=load('asalat-att-cfg',null);
const ATV={p:'',tab:'w',dep:null,hm:0,m:'',w:'',cur:'',f:null,act:null,back:''};
const AT_D={1:[],5:[[480,720],[840,1080]]},AT_STD=[[480,780],[840,1080]];
const AT_WD=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const AT_ABS={excused:'غياب بعذر',unexcused:'غياب بدون عذر',sick:'مرض',late:'غياب ساعات (تأخير أو خروج مبكر)'};
/* 23/12: an absence the worker did not record himself and the manager found: with a warning and its number. A deduction is never automatic: the manager makes it by hand on a record (days / hours, no amounts) */
const atPen=()=>({months:Math.min(24,Math.max(1,+((ATC&&ATC.pen)||{}).months||12))});
const atPenN=(A,w,d,m)=>{const e=new Date(Date.UTC(+d.slice(0,4),+d.slice(5,7)-1-m,+d.slice(8,10))).toISOString().slice(0,10);return A.filter(x=>x.worker===w&&x.wn&&x.status==='m'&&x.d>e&&x.d<=d).length};
const AT_ST={w:['بانتظار الموافقة','hot'],y:['موافق عليها','ok'],e:['مُصحّحة','fs'],n:['مرفوضة','late'],m:['سجّلها المدير','cx'],x:['ملغاة','cx']};
/* 23/12: each kind of request has its own reasons for a refusal; the worker reads them in his language (a reason typed by hand stays as it is) */
const AT_NO={ot:['الوقت غير صحيح','لم أطلب هذا العمل','مسجلة من قبل'],leave:['يوجد عمل كثير في هذه الأيام','يوجد توصيل','عامل آخر في إجازة'],abs:['كان حاضراً في ذلك اليوم','التاريخ غير صحيح','مسجل من قبل']};
const AT_NOS=new Set(Object.values(AT_NO).flat()),atWhyT=t=>`<span${AT_NOS.has(t)?'':' translate="no"'}>${esc(t)}</span>`;

/* ---------- dates and hours ---------- */
const atToday=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Dubai'});
const atUTC=d=>Date.UTC(+d.slice(0,4),+d.slice(5,7)-1,+d.slice(8,10));
const atAdd=(d,n)=>new Date(atUTC(d)+n*864e5).toISOString().slice(0,10);
const atDiff=(a,b)=>Math.round((atUTC(a)-atUTC(b))/864e5);
const atDow=d=>new Date(atUTC(d)).getUTCDay();
const atDM=d=>`${d.slice(8,10)}/${d.slice(5,7)}`;
const atT=m=>{m=((m%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
const atNum=m=>String(Math.round(m/60*100)/100);
/* a number of hours, in words (under one hour: minutes); every text apart so that it is translated */
const atH=m=>{m=+m||0;return m>0&&m<60?`<bdi>${m}</bdi> <span>دقيقة</span>`:`<bdi>${atNum(m)}</bdi> <span>${m%60===0&&m>=180&&m<=600?'ساعات':'ساعة'}</span>`};
const atHx=m=>m>0&&m<60?`${m} دقيقة`:`${atNum(m)} ساعة`;
const atDays=n=>`<bdi>${n}</bdi> <span>${n>=3&&n<=10?'أيام':'يوم'}</span>`;
/* the working hours of a day: a temporary schedule (Ramadan) first, then the usual one, then the shop's hours */
function atDay(d){const k=String(atDow(d)),c=ATC||{};const p=(c.periods||[]).find(x=>x.from<=d&&x.to>=d&&x.days&&Array.isArray(x.days[k]));if(p)return p.days[k];if(c.days&&Array.isArray(c.days[k]))return c.days[k];return AT_D[k]||AT_STD}
/* 27/12 (asked): the official holidays (the manager writes them with the working hours). They are taken out of the days of a contract; work on them is overtime like on a rest day (atMins) */
const atHol=d=>((ATC||{}).hol||[]).find(h=>h.from<=d&&h.to>=d),atOff=d=>!!atHol(d)||!atDay(d).length;
/* the day after n working days */
function atDue(s,n){let d=s,g=0;for(let k=0;k<n&&g<3000;g++){d=atAdd(d,1);if(!atOff(d))k++}return d}
/* the same count as att_mins on the server */
function atMins(d,f,t){let n=0,rest=0;for(let i=0;i<2;i++){const a=Math.max(f,i*1440)-i*1440,b=Math.min(t,(i+1)*1440)-i*1440;if(b<=a)continue;const q=atAdd(d,i),s=atHol(q)?[]:atDay(q);/* 27/12 (his rule): a holiday counts as a rest day: every hour, once the worker has asked and he has agreed */let m=b-a;if(!s.length)rest+=m;else s.forEach(([x,y])=>{m-=Math.max(0,Math.min(b,y)-Math.max(a,x))});n+=m}return{n,rest}}
function atWork(a,b,m){let n=0;for(let d=a,i=0;d<=b&&i<200;d=atAdd(d,1),i++)if((!m||d.slice(0,7)===m)&&atDay(d).length)n++;return n}

/* ---------- data: the server's rows + what this phone has not sent yet ---------- */
function attUpsert(d){if(!d||!d.id)return;const i=ATT.findIndex(x=>x.id===d.id);if(i>=0)ATT[i]=d;else ATT.push(d);store('asalat-att',ATT)}
function attAll(){const M=new Map(ATT.map(x=>[x.id,x]));fq.forEach(e=>{const a=e.args||{};
  if(e.fn==='att_save'){const p=a.p,o=M.get(p.id)||{hist:[{k:'new',at:e.at,by:'',mgr:CANW()}],status:CANW()?'m':'w',src:CANW()?'mgr':'worker',at:e.at,worker:p.worker||fMe()};const c=p.kind==='ot'?atMins(p.d,p.f,p.t):null;
   M.set(p.id,{...o,...p,d2:p.d2||p.d,worker:o.worker,...(c?{h0:c.n,h:c.n,rest:c.rest}:{...(p.kind==='abs'&&!CANW()?{type0:p.type,...(p.type==='late'?{h0:p.h}:{})}:{}),days:p.type==='late'?0:atWork(p.d,p.d2||p.d)}),...(p.wn?{wn:true,pn:atPenN([...M.values()],p.worker,p.d,atPen().months)+1}:{}),ono:p.oid?(orders.find(x=>x.id===p.oid)||{}).no:null,_pend:1});return}
  const id=a.p_id||(e.ans||{}).p_id,d=M.get(id);if(!d||!/^(att_|_amedia)/.test(e.fn))return;const n={...d,_pend:1};
  if(e.fn==='att_cancel'){n.status='x';delete n.ack}
  if(e.fn==='att_answer'||e.fn==='_amedia'){const ok=e.fn==='att_answer'&&a.p_ok;n.ack=ok?'ok':'obj';n.hist=[...(d.hist||[]),{k:ok?'agree':'obj',why:(e.ans||a).p_why||'',media:e.media||a.p_media||[],at:e.at,by:''}]}
  if(e.fn==='att_decide'){const k=a.p_act;if(k==='y'){n.status='y';delete n.ack}if(k==='e'||k==='c'){n.h=a.p_h;if(n.status!=='m')n.status='e';n.ack=k==='c'?'fin':'ask'}if(k==='u'){n.status='e';n.type='unexcused';n.ack='ask'}if(k==='n'){n.status='n';if(atOt(n))n.h=0;n.ack='ask'}if(k==='ded'){n.ded=true;n.ack='ask'}if(k==='unded'){delete n.ded;if(d.ack==='obj')n.ack='fin'}if(k==='re'){delete n.ded;n.status='w';if(n.h0!=null)n.h=n.h0;if(n.type0)n.type=n.type0;delete n.ack}
   if(k==='ok'&&d.ded){n.ack='fin';delete n.ded}else if(k==='ok'){n.ack='fin';if(n.kind==='ot'){n.h=n.h0;if(n.status!=='m')n.status='y'}else{n.status=n.status==='m'?'x':'y';if(n.h0!=null)n.h=n.h0;if(n.type0)n.type=n.type0}}if(k==='k')n.ack='fin';
   n.hist=[...(d.hist||[]),{k,why:a.p_why||'',from:d.h,to:a.p_h,at:e.at,by:'',mgr:true}]}
  M.set(id,n)});const L=[...M.values()];return CANW()?L:L.filter(x=>x.worker===fMe())/* another account may have used this phone */}
const atOt=x=>x.kind==='ot'||x.type==='late';
function attMedia(){try{return ATT.flatMap(x=>(x.hist||[]).flatMap(h=>h.media||[])).concat(fq.filter(e=>e.fn==='_amedia').flatMap(e=>e.media||[]),(ATV.act&&ATV.act.media)||[])}catch(e){return[]}}
function attRender(){if(view!=='att'&&view!=='wtm')return;const a=document.activeElement;if(a&&a.closest&&a.closest('#app')&&a.matches('input,select,textarea'))return;if(rec||!$('#v6dlg').hidden||[...document.querySelectorAll('audio,video')].some(m=>!m.paused))return;render(true)}
function subAtt(){if(!DB||subAtt.on||!window.AUTH||!AUTH.active())return;subAtt.on=1;
 try{DB.collection('att').onSnapshot(s=>{ATT=s.docs.map(d=>d.data()).filter(x=>x&&x.id);store('asalat-att',ATT);if(['more','home'].includes(view))fRender();else attRender()},()=>{})}catch(e){}
 try{DB.doc('meta/att').onSnapshot(s=>{ATC=s.exists?s.data()||null:null;store('asalat-att-cfg',ATC);attRender()},()=>{})}catch(e){}}
if(window.AUTH&&AUTH.ready)AUTH.ready.then(()=>{let t=0;const go=()=>{if(DB&&AUTH.active())subAtt();else if(++t<120)setTimeout(go,700)};go()});
const attErr=e=>{const m=(e&&e.message)||'';return /overlap/.test(m)?'هذا الوقت مسجل من قبل':/late/.test(m)?'انتهت مدة 3 أيام':/future/.test(m)?'لا يمكن تسجيل وقت لم يأتِ بعد':/inside/.test(m)?'هذا الوقت داخل الدوام':/decided/.test(m)?'تغيّر هذا السجل، أعد فتحه':/rest/.test(m)?'هذه الأيام أيام راحة':/why/.test(m)?'السبب مطلوب':/no_worker/.test(m)?'هذا العامل غير موجود':/no_order/.test(m)?'الطلبية غير موجودة':/not_found/.test(m)?'هذا السجل لم يعد موجوداً':/forbidden/.test(m)?'لا تملك صلاحية هذا الإجراء':'تعذّر تنفيذ العملية على الخادم'};
/* waiting for me: the manager = requests and objections; the worker = decisions that need his answer */
const atMine=x=>CANW()?(x.status==='w'||x.ack==='obj'):x.ack==='ask';
/* functions, not constants: the first drawing of the app (module 22) comes before this file is read */
function attWait(){try{return attAll().filter(x=>x.status!=='x'&&atMine(x)).length}catch(e){return 0}}
function attHome(){if(CANW()||!fMe())return'';const n=attWait();return `<button class="dcard atthome${n?' on':''}" data-view="att"><span class="ic"><i data-lucide="calendar-clock"></i></span><span class="grow"><b>ساعاتي</b><small>${n?`<span class="cnt">${n}</span> <span>ينتظر ردك</span>`:'<span>الساعات الإضافية والإجازات</span>'}</small></span><i data-lucide="chevron-left"></i></button>`}
function attGo(id){const x=attAll().find(y=>y.id===id);if(!x)return false;ATV.p='one';ATV.cur=id;ATV.act=null;ATV.back='';view='att';render();return true}

/* ---------- pieces ---------- */
const atWho=x=>`<span translate="no">${esc(wName(x.worker)||'عامل محذوف')}</span>`;
const atKind=x=>x.kind==='ot'?'ساعات إضافية':x.kind==='leave'?'إجازة':x.type==='late'?'غياب ساعات':AT_ABS[x.type]||'غياب';
const atIcon=x=>x.kind==='ot'?'alarm-clock-plus':x.kind==='leave'?'calendar-off':x.type==='late'?'hourglass':'user-x';
const atRange=x=>x.kind==='ot'?`<span>${AT_WD[atDow(x.d)]}</span> <bdi>${atDM(x.d)}</bdi> · <bdi dir="ltr">${atT(x.f)} – ${atT(x.t)}</bdi>`:x.d2&&x.d2!==x.d?`<bdi>${atDM(x.d)}</bdi> <span>إلى</span> <bdi>${atDM(x.d2)}</bdi>`:`<span>${AT_WD[atDow(x.d)]}</span> <bdi>${atDM(x.d)}</bdi>`;
const atWhere=x=>x.kind!=='ot'?'':x.oid?(()=>{const o=orders.find(y=>y.id===x.oid);return `<span class="meta"><bdi>#${esc(String(x.ono??'').padStart(3,'0'))}</bdi>${o?` · <span translate="no">${esc(dn(o.client))}</span>`:''}</span>`})():'<span class="meta">عمل عام بدون طلبية</span>';
const atQty=x=>{if(x.kind==='ot')return x.h!==x.h0?`<s>${atH(x.h0)}</s> <b>${atH(x.h)}</b>`:`<b>${atH(x.h)}</b>`;if(x.type==='late'&&x.h0!=null&&x.h!==x.h0)return `<s>${atH(x.h0)}</s> <b>${atH(x.h)}</b>`;return `<b>${x.type==='late'?atH(x.h):atDays(x.days||0)}</b>`};
const atAck=x=>{const M=CANW();return x.ack==='ask'?[M?'لم يرد العامل بعد':'ينتظر ردك',M?'cx':'hot']:x.ack==='ok'?[M?'وافق العامل':'وافقتَ','ok']:x.ack==='obj'?[M?'اعترض العامل':'اعتراضك عند المدير','late']:x.ack==='none'?[M?'لم يرد العامل':'لم ترد في 3 أيام','cx']:x.ack==='fin'?['حُسم الاعتراض','fs']:null};
const atTags=x=>{const s=AT_ST[x.status]||AT_ST.w,a=atAck(x);return `<span class="ftags">${x.wn&&x.status!=='x'?`<span class="stc hot"><span>إنذار</span>${x.pn>1?` <bdi>${x.pn}</bdi>`:''}</span>`:''}${x.ded&&x.status!=='x'?'<span class="stc late">خصم</span>':''}<span class="stc ${s[1]}">${s[0]}</span>${a?`<span class="stc ${a[1]}">${a[0]}</span>`:''}${x._pend?'<span class="stc cx">لم تُرسل بعد</span>':''}</span>`};
/* what the manager should notice before he decides (nothing is blocked) */
function atWarn(x,A){if(!CANW()||x.status==='x')return[];const W=[],same=A.filter(y=>y.worker===x.worker&&y.id!==x.id&&y.status!=='x');
 if(x.kind==='ot'){const tot=x.h0+same.filter(y=>y.kind==='ot'&&y.d===x.d&&y.status!=='n').reduce((s,y)=>s+(y.h||0),0);if(tot>120)W.push(`<span>أكثر من ساعتين في هذا اليوم:</span> ${atH(tot)}`);
  const off=same.find(y=>y.kind!=='ot'&&y.type!=='late'&&!['n','w'].includes(y.status)&&y.d<=x.d&&y.d2>=x.d);if(off)W.push(`<span>هذا اليوم مسجل عنده:</span> <span>${atKind(off)}</span>`)}
 if(x.kind==='leave'){const f=follows.filter(y=>(y.worker===x.worker||y.deliver===x.worker)&&y.due&&y.due>=x.d&&y.due<=x.d2&&FOPEN(y.status));if(f.length)W.push(`<span>عنده عمل أو توصيل في هذه الأيام:</span> ${f.slice(0,3).map(y=>`<bdi>${esc(fNo(y))}</bdi>`).join('، ')}`);
  const o=same.filter(y=>y.kind==='ot'&&y.d>=x.d&&y.d<=x.d2);if(o.length)W.push('<span>سجّل ساعات إضافية في هذه الأيام</span>')}
 return W}
function atCard(x,A,o={}){const W=o.warn?atWarn(x,A):[];return `<div class="item atc${atMine(x)&&x.status!=='x'?' on':''}${x.status==='x'?' off':''}"><button class="atcb" data-atopen="${esc(x.id)}"><span class="ic"><i data-lucide="${atIcon(x)}"></i></span><span class="grow">${o.who?`<span class="ono">${atWho(x)}</span>`:''}<b class="atl"><span>${atKind(x)}</span><span class="atq">${atQty(x)}</span></b><span class="meta">${atRange(x)}</span>${atWhere(x)}${x.why&&o.who?`<span class="meta atw" translate="no">${esc(x.why)}</span>`:''}${atTags(x)}${W.map(w=>`<span class="atwarn"><i data-lucide="triangle-alert"></i><span>${w}</span></span>`).join('')}</span></button>
 ${o.act&&CANW()&&x.status==='w'?`<div class="atbs"><button class="btn main" data-atdo="y:${esc(x.id)}">موافقة</button>${atOt(x)?`<button class="btn" data-atact="e:${esc(x.id)}">تصحيح</button>`:x.kind==='abs'?`<button class="btn" data-atact="u:${esc(x.id)}">بدون عذر</button>`:''}<button class="btn" data-atact="n:${esc(x.id)}">رفض</button></div>`:''}
 ${o.act&&CANW()&&x.ack==='obj'?`<div class="atbs"><button class="btn main" data-atopen="${esc(x.id)}">فتح الاعتراض</button></div>`:''}
 ${o.act&&!CANW()&&x.ack==='ask'?`<div class="atbs"><button class="btn main" data-atdo="agree:${esc(x.id)}">موافق</button><button class="btn" data-atact="obj:${esc(x.id)}">اعتراض</button></div>`:''}</div>`}
/* 24/12 (his choices on the model): small squares, three in a row, only what still waits for something (a request, an objection, the
   worker's answer); the rest is in the archive, month by month. Approving is on the square itself; «غيره» opens the record. Under them the departments, then their workers */
const atLive=x=>x.status!=='x'&&(x.status==='w'||x.ack==='obj'||x.ack==='ask');
function atTile(x,A){const w=x.status==='w',a=atAck(x),t=w?AT_ST.w:a||AT_ST[x.status],W=w?atWarn(x,A):[],q=`<button class="attb" data-atopen="${esc(x.id)}"><i data-lucide="${atIcon(x)}"></i><b class="atn">${atWho(x)}</b><small>${atKind(x)}</small><small>${x.d2&&x.d2!==x.d&&x.kind!=='ot'?`<bdi>${atDM(x.d)}</bdi> – <bdi>${atDM(x.d2)}</bdi>`:`<bdi>${atDM(x.d)}</bdi>`}</small><small class="atq">${atQty(x)}</small>${W.length?'<span class="attw"><i data-lucide="triangle-alert"></i>تنبيه</span>':''}${x._pend?'<span class="stc cx">لم تُرسل بعد</span>':w?'':`<span class="stc ${t[1]}">${t[0]}</span>`}</button>`;
 return `<div class="att1${atMine(x)?' on':''}">${q}${w?`<div class="attd"><button class="btn main" data-atdo="y:${esc(x.id)}">موافقة</button><button class="btn" data-atopen="${esc(x.id)}">غيره</button></div>`:''}</div>`}
const atOrd=x=>x.ack==='obj'?0:x.status==='w'?1:2;
const atTiles=A=>{const L=A.filter(atLive).sort((a,b)=>atOrd(a)-atOrd(b)||atSort(a,b));return L.length?`<div class="att3">${L.map(x=>atTile(x,A)).join('')}</div>`:'<div class="empty">لا يوجد طلب ينتظرك.</div>'};
/* the departments, and the workers of one; those without a department come last */
const atDepOf=w=>(staff.depts||[]).some(d=>d.id===w.dept)?w.dept:'';
const atDepL=()=>[...(staff.depts||[]).map(d=>[d.id,d.name]),...((staff.workers||[]).some(w=>!atDepOf(w))?[['','بدون قسم']]:[])].map(([id,n])=>[id,n,(staff.workers||[]).filter(w=>atDepOf(w)===id)]);
const atDepN=id=>id===''?'بدون قسم':((staff.depts||[]).find(d=>d.id===id)||{}).name||'';
const atDeps=(k,all)=>{const L=atDepL().filter(x=>all||x[2].length);return L.length?`<div class="attg">${L.map(([id,n,W])=>`<button class="att1 attb" data-${k}="${esc(id)}"><i data-lucide="users"></i><b class="atn"${id?' translate="no"':''}>${esc(n)}</b><small><bdi>${W.length}</bdi> <span>${W.length>=3&&W.length<=10?'عمال':'عامل'}</span></small></button>`).join('')}</div>`:'<div class="empty">لا يوجد عمال.</div>'};
const atBoard=A=>`${atTiles(A)}<h3 class="ath">الأقسام</h3>${atDeps('atdep',1)}`;
/* one worker in a list, with his month */
function atWRow(w,A,m){const s=atSum(A.filter(x=>x.worker===w),m),off=s.excused+s.unexcused+s.sick,p=[s.ot?`<span>إضافية</span>: ${atH(s.ot)}${s.obj?' *':''}`:'',s.rest?`<span>منها الراحة والعطل</span>: ${atH(s.rest)}`:'',s.leave?`<span>إجازة</span>: ${atDays(s.leave)}`:'',off?`<span>غياب</span>: ${atDays(off)}`:'',s.late?`<span>تأخير</span>: ${atH(s.late)}`:'',s.warn||s.dd||s.dh?`<span class="atpen">${atPenTxt(s)}</span>`:'',s.wait?`<span>بانتظار الموافقة</span>: <bdi>${s.wait}</bdi>`:''].filter(Boolean);
  return `<button class="xr atr" data-atw="${esc(w)}"><i data-lucide="user-round"></i><span class="xrt"><b translate="no">${esc(wName(w)||'عامل محذوف')}</b><small>${p.join(' · ')||'<span>لا شيء مسجل</span>'}</small></span><i data-lucide="chevron-left"></i></button>`}
/* + : the kind, then the department, then the worker, then the form as before */
function atPick(f,k){const t=k==='ot'?'ساعات إضافية':k==='leave'?'إجازة':'تسجيل غياب',W=f.dep==null?[]:(staff.workers||[]).filter(w=>atDepOf(w)===f.dep);
 return `${atBack('رجوع')}<h2 style="margin-top:10px">${f.dep==null?'اختر القسم':'اختر العامل'}</h2><p class="note"><span>${t}</span>${f.dep==null?'':` · <span translate="no">${esc(atDepN(f.dep))}</span>`}</p>${f.dep==null?atDeps('atfdep'):`<div class="attg">${W.map(w=>`<button class="att1 attb" data-atfw="${esc(w.id)}"><i data-lucide="user-round"></i><b class="atn" translate="no">${esc(w.name)}</b></button>`).join('')}</div>`}`}
const atLast=(x,ks)=>[...(x.hist||[])].reverse().find(h=>ks.includes(h.k));
const atSort=(a,b)=>a.d<b.d?1:a.d>b.d?-1:(b.at||0)-(a.at||0);

/* ---------- the month ---------- */
const atM=()=>ATV.m||(ATV.m=atToday().slice(0,7));
const atMAdd=(m,n)=>{const d=new Date(Date.UTC(+m.slice(0,4),+m.slice(5,7)-1+n,1));return d.toISOString().slice(0,7)};
const atMName=m=>`${m.slice(5,7)}/${m.slice(0,4)}`;
function atMonthNav(){const m=atM();return `<div class="atm"><button class="btn" data-atm="-1" aria-label="الشهر السابق"><i data-lucide="chevron-right"></i></button><b><span>شهر</span> <bdi>${atMName(m)}</bdi></b><button class="btn" data-atm="1" aria-label="الشهر التالي" ${m>=atMAdd(atToday().slice(0,7),6)?'disabled':''}><i data-lucide="chevron-left"></i></button></div>`}
const atIn=(x,m)=>x.d.slice(0,7)<=m&&(x.d2&&x.kind!=='ot'?x.d2:x.d).slice(0,7)>=m;
/* totals of one worker in one month; a corrected number counts while the objection is open (marked) */
function atSum(L,m){const s={ot:0,rest:0,leave:0,excused:0,unexcused:0,sick:0,late:0,wait:0,no:0,obj:0,warn:0,dd:0,dh:0};L.filter(x=>x.status!=='x'&&atIn(x,m)).forEach(x=>{
  if(x.status==='w'){s.wait++;return}if(x.ack==='obj')s.obj++;if(x.status==='n'){s.no++;return}
  if(x.wn)s.warn++;if(x.ded){if(x.type==='late')s.dh+=x.h||0;else s.dd+=atWork(x.d,x.d2||x.d,m)}if(x.kind==='ot'){s.ot+=x.h||0;s.rest+=Math.min(x.rest||0,x.h||0)}else if(x.type==='late')s.late+=x.h||0;else s[x.kind==='leave'?'leave':x.type]+=atWork(x.d,x.d2||x.d,m)});return s}
const atPenTxt=s=>[s.warn?`<span>إنذار</span>: <bdi>${s.warn}</bdi>`:'',s.dd||s.dh?`<span>خصم</span>: ${[s.dd?atDays(s.dd):'',s.dh?atH(s.dh):''].filter(Boolean).join(' + ')}`:''].filter(Boolean).join(' · ');
function atSumHtml(s){const c=(t,v,k='')=>`<div class="atk${k}"><small>${t}</small><b>${v}</b></div>`,off=s.excused+s.unexcused+s.sick;
 return `<div class="atks">${c('ساعات إضافية',atH(s.ot)+(s.obj?' <em title="اعتراض لم يُحسم">*</em>':''),' big')}${c('منها الراحة والعطل',atH(s.rest))}${c('إجازة',atDays(s.leave))}${c('غياب',atDays(off))}${c('تأخير',atH(s.late))}</div>${off?`<p class="note">${['excused','unexcused','sick'].filter(k=>s[k]).map(k=>`<span>${AT_ABS[k]}</span>: ${atDays(s[k])}`).join(' · ')}</p>`:''}${s.warn||s.dd||s.dh?`<p class="atpen">${atPenTxt(s)}</p>`:''}${s.wait||s.no||s.obj?`<p class="note">${[[s.wait,'بانتظار الموافقة'],[s.no,'مرفوضة'],[s.obj,'اعتراض لم يُحسم *']].filter(z=>z[0]).map(z=>`<span>${z[1]}</span>: <bdi>${z[0]}</bdi>`).join(' · ')}</p>`:''}`}

/* ---------- the pages ---------- */
function vAtt(){const M=CANW();if(!M&&!fMe())return `${back('more','المزيد')}<h2 style="margin-top:10px">ساعاتي</h2><div class="empty">حسابك غير مربوط بعامل. اطلب من المدير ربطه.</div>`;
 if(ATV.p==='one'){const x=attAll().find(y=>y.id===ATV.cur);if(x)return vAtOne(x);ATV.p=''}
 if(ATV.p==='ot'||ATV.p==='leave'||ATV.p==='abs')return vAtForm();
 return M?vAtMgr():vAtWrk()}
const atBack=t=>`<div class="srow"><button class="nav prev" data-atback><i data-lucide="chevron-right"></i>${t}</button></div>`;
function vAtWrk(){const A=attAll().sort(atSort),me=A.filter(atMine),m=atM(),L=A.filter(x=>(x._pend||atIn(x,m))&&!atMine(x));/* not sent yet: shown in every month */
 return `${back('home','الرئيسية')}<h2 style="margin-top:10px">ساعاتي</h2>${/* 26/12 (asked): the three buttons are in the + only */''}
 ${me.length?`<h3 class="ath">ينتظر ردك</h3>${me.map(x=>{const h=atLast(x,['e','u','n','ded','new']);return atCard(x,A,{act:1})+(h&&h.why?`<p class="atwhy"><span>سبب المدير:</span> ${atWhyT(h.why)}</p>`:'')}).join('')}`:''}
 ${atMonthNav()}${atSumHtml(atSum(A,m))}
 ${L.map(x=>atCard(x,A)).join('')||(me.length?'':'<div class="empty">لا يوجد شيء مسجل في هذا الشهر.</div>')}`}
function vAtMgr(){const A=attAll(),wait=A.filter(x=>atMine(x)&&x.status!=='x').sort((a,b)=>(b.ack==='obj')-(a.ack==='obj')||atSort(a,b)),m=atM();
 if(!ATV.w&&ATV.dep!=null){const W=(staff.workers||[]).filter(w=>atDepOf(w)===ATV.dep);return `${atBack('الحضور')}<h2 style="margin-top:10px"${ATV.dep?' translate="no"':''}>${esc(atDepN(ATV.dep))}</h2>${atMonthNav()}<div class="xl atlist">${W.map(w=>atWRow(w.id,A,m)).join('')||'<div class="empty">لا يوجد عمال في هذا القسم.</div>'}</div>`}
 if(ATV.w){const w=ATV.w,L=A.filter(x=>x.worker===w).sort(atSort);return `${ATV.dep!=null?atBack(`<span${ATV.dep?' translate="no"':''}>${esc(atDepN(ATV.dep))}</span>`):atBack('الحضور')}<h2 style="margin-top:10px" translate="no">${esc(wName(w))}</h2>${atMonthNav()}${atSumHtml(atSum(L,m))}${atExp()}${L.filter(x=>atIn(x,m)).map(x=>atCard(x,A,{act:1,warn:x.status==='w'})).join('')||'<div class="empty">لا يوجد شيء مسجل في هذا الشهر.</div>'}`}
 const tabs=`<div class="tabs att3t" role="tablist"><button role="tab" data-attab="w" aria-selected="${ATV.tab==='w'}">الطلبات${wait.length?` <span class="cnt">${wait.length}</span>`:''}</button><button role="tab" data-attab="a" aria-selected="${ATV.tab==='a'}">الأرشيف</button><button role="tab" data-attab="m" aria-selected="${ATV.tab==='m'}">الملخص</button></div>`;
 const head=`${back('home','الرئيسية')}<h2 style="margin-top:10px">الحضور</h2><div class="atnew at1">${/* 24/12 (chosen, model 1): one button for each, in one row */[['abs','user-x','غياب'],['ot','alarm-clock-plus','ساعات إضافية'],['leave','calendar-off','إجازة']].map(([k,i,n])=>`<button class="btn${k==='abs'?' main':''}" data-atnew="${k}"><i data-lucide="${i}"></i>${n}</button>`).join('')}</div>${tabs}`;
 if(ATV.tab==='w')return head+atBoard(A);
 if(ATV.tab==='a'){const L=A.filter(x=>x.status!=='x'&&!atLive(x)&&atIn(x,m)).sort(atSort);return `${head}${atMonthNav()}${L.map(x=>atCard(x,A,{who:1})).join('')||'<div class="empty">لا يوجد شيء في أرشيف هذا الشهر.</div>'}`}
 const ids=[...new Set([...(staff.workers||[]).map(w=>w.id),...A.filter(x=>atIn(x,m)&&x.status!=='x').map(x=>x.worker)])];
 return `${head}${atMonthNav()}<div class="xl atlist">${ids.map(w=>atWRow(w,A,m)).join('')||'<div class="empty">لا يوجد عمال.</div>'}</div>${ids.some(w=>atSum(A.filter(x=>x.worker===w),m).obj)?'<p class="note">* عدد مؤقت: اعتراض لم يُحسم</p>':''}${atExp()}`}
const atExp=()=>`<div class="grid2 atnew"><button class="btn" data-atx="pdf"><i data-lucide="file-text"></i>PDF</button><button class="btn" data-atx="xls"><i data-lucide="sheet"></i>Excel</button></div>`;

/* one record: what it is, the buttons, and everything that happened to it */
const AT_HK={new:'سُجّلت',edit:'عدّلها العامل',y:'وافق المدير',e:'صحّحها المدير',u:'جعلها المدير بدون عذر',n:'رفضها المدير',re:'أعاد المدير فتحها',agree:'وافق العامل على القرار',obj:'اعترض العامل',ok:'قبل المدير الاعتراض',c:'حدّد المدير عدداً آخر',k:'أبقى المدير قراره',none:'انتهت 3 أيام ولم يرد العامل',cancel:'أُلغيت',ded:'سجّل المدير خصماً',unded:'ألغى المدير الخصم'};
function vAtOne(x){const A=attAll(),M=CANW(),W=atWarn(x,A),act=ATV.act&&ATV.act.id===x.id?ATV.act:null,ot=atOt(x),dec=atLast(x,['e','u','n','ded']),r=(t,v)=>`<div class="frow"><span>${t}</span><b>${v}</b></div>`;
 const steps=M&&x.kind==='ot'&&(x.ack==='obj'||x.status==='w')?atSteps(x):[];let B='';
 if(!act&&x.status!=='x'){
  if(M&&x.ack==='obj')B=`<button class="btn main" data-atdo="ok:${x.id}">${x.kind==='ot'?`<span>اعتماد ساعات العامل</span> (<bdi>${atNum(x.h0)}</bdi>)`:x.ded?'العامل على حق: إلغاء الخصم':x.status==='m'?'العامل على حق: إلغاء السجل':x.kind==='leave'?'قبول الإجازة':'اعتماد ما كتبه العامل'}</button>${ot?`<button class="btn" data-atact="c:${x.id}">عدد آخر</button>`:''}<button class="btn" data-atact="k:${x.id}">إبقاء قراري</button>`;
  else if(M&&x.status==='w')B=`<button class="btn main" data-atdo="y:${x.id}">موافقة</button>${ot?`<button class="btn" data-atact="e:${x.id}">تصحيح</button>`:x.kind==='abs'?`<button class="btn" data-atact="u:${x.id}">بدون عذر</button>`:''}<button class="btn" data-atact="n:${x.id}">رفض</button>`;
  else if(M)B=`${x.status==='m'?(ot?`<button class="btn" data-atact="e:${x.id}">تصحيح</button>`:'')+`<button class="btn" data-atdo="cancel:${x.id}">إلغاء السجل</button>`:`<button class="btn" data-atdo="re:${x.id}">إعادة فتح القرار</button>`}${x.kind==='abs'&&x.status!=='n'?(x.ded?`<button class="btn" data-atdo="unded:${x.id}">إلغاء الخصم</button>`:`<button class="btn" data-atact="ded:${x.id}">تسجيل خصم</button>`):''}`;
  else if(x.ack==='ask')B=`<button class="btn main" data-atdo="agree:${x.id}">موافق</button><button class="btn" data-atact="obj:${x.id}">اعتراض</button>`;
  else if(x.status==='w')B=`<button class="btn" data-atedit="${x.id}"><i data-lucide="pencil"></i>تعديل</button><button class="btn" data-atdo="cancel:${x.id}"><i data-lucide="trash-2"></i>حذف</button>`}
 return `${atBack(M?'الحضور':'ساعاتي')}<div class="card atone"><h2><span>${atKind(x)}</span></h2>${atTags(x)}
 ${M?r('العامل',atWho(x)):''}${r(x.d2&&x.d2!==x.d?'الأيام':'اليوم',atRange(x))}${x.kind==='ot'?r('العمل',atWhere(x).replace('class="meta"','')):''}
 ${x.kind==='ot'?r('كتب العامل',atH(x.h0)).replace('كتب العامل',x.src==='mgr'?'سجّل المدير':'كتب العامل'):''}${x.kind==='ot'?(x.status==='w'?'':r('المعتمد',atH(x.h)+(x.ack==='obj'?' <small>(<span>مؤقت</span>)</small>':''))):r(x.type==='late'?'المدة':'المدة',atQty(x))}${x.rest&&x.kind==='ot'?r('منها الراحة والعطل',atH(Math.min(x.rest,x.h||x.rest))):''}
 ${x.ded&&x.status!=='x'?r('خصم',x.type==='late'?atH(x.h):atDays(x.days||0)):''}${x.wn&&x.status!=='x'?r('إنذار',`<bdi>${x.pn||1}</bdi>`)+`<p class="note"><span>لم يسجّل العامل هذا الغياب بنفسه. المرة رقم</span> <bdi>${x.pn||1}</bdi></p>`:''}
 ${x.why?`<p class="atwhy"><span>السبب:</span> <span translate="no">${esc(x.why)}</span></p>`:''}
 ${!M&&dec&&dec.why?`<p class="atwhy"><span>سبب المدير:</span> ${atWhyT(dec.why)}</p>`:''}
 ${W.map(w=>`<p class="atwarn"><i data-lucide="triangle-alert"></i><span>${w}</span></p>`).join('')}
 ${x.ack==='ask'&&!M?'<p class="note">يمكنك الرد خلال 3 أيام. بعدها يبقى قرار المدير.</p>':''}${B?`<div class="atbs">${B}</div>`:''}</div>
 ${act?atActHtml(x,act):''}
 ${steps.length?`<div class="side"><h3>ما سجّله العامل في ذلك اليوم</h3>${steps.map(s=>`<div class="frow"><bdi>${s.t}</bdi><span class="grow"><span translate="no">${esc(s.n)}</span>${s.o?` · <bdi>${esc(s.o)}</bdi>`:''}</span></div>`).join('')}</div>`:M&&x.kind==='ot'&&x.ack==='obj'?'<div class="side"><h3>ما سجّله العامل في ذلك اليوم</h3><p class="note">لم يسجّل أي مرحلة في ذلك اليوم.</p></div>':''}
 <h3 class="ath">ما حدث</h3><div class="athist">${[...(x.hist||[])].reverse().map(h=>`<div class="ath1"><b><span>${h.k==='new'&&h.mgr?'سجّلها المدير':h.k==='new'?'سجّلها العامل':h.k==='edit'&&h.mgr?'عدّلها المدير':h.k==='cancel'?(h.mgr?'ألغاها المدير':'حذفها العامل'):AT_HK[h.k]||h.k}</span>${h.to!=null?` · ${atH(h.from)} ← ${atH(h.to)}`:''}</b><small><bdi>${dtm(h.at)}</bdi>${h.by?` · <span translate="no">${esc(h.by)}</span>`:''}</small>${h.why?`<p>${atWhyT(h.why)}</p>`:''}${fMediaHtml(h.media)}</div>`).join('')}</div>`}
/* the steps this worker marked that day in any order (day of Dubai) */
function atSteps(x){const out=[];Object.values(IREP).forEach(r=>{const o=orders.find(y=>y.id===r.id);Object.values(r.items||{}).forEach(it=>Object.entries(it).forEach(([,d])=>{if(!d||typeof d!=='object')return;Object.values(d.s||{}).forEach(s=>{if(s.by!==x.worker||!s.at)return;const at=new Date(s.at);if(at.toLocaleDateString('en-CA',{timeZone:'Asia/Dubai'})!==x.d)return;out.push({at:s.at,t:at.toLocaleTimeString('en-GB',{timeZone:'Asia/Dubai',hour:'2-digit',minute:'2-digit'}),n:s.n||'',o:o?oNo(o):''})})}))});return out.sort((a,b)=>a.at-b.at)}
function atActHtml(x,a){const T={e:'تصحيح عدد الساعات',c:'عدد آخر',u:'غياب بدون عذر',n:'رفض الطلب',ded:'تسجيل خصم',k:'إبقاء قراري',obj:'اعتراض'}[a.k],num=a.k==='e'||a.k==='c',on=rec&&rec.tgt==='A:'+x.id;
 return `<div class="card atact"><h3>${T}</h3>${num?`<div class="atstep"><button class="btn" data-ath="-15" aria-label="أقل">−</button><b>${atH(a.h)}</b><button class="btn" data-ath="15" aria-label="أكثر">+</button></div>`:''}
 ${a.k==='n'?`<div class="segc atseg">${AT_NO[x.kind].concat('سبب آخر').map((t,i)=>`<button data-atno="${i}" aria-pressed="${a.no===i}">${t}</button>`).join('')}</div>`:''}
 ${a.k!=='n'||a.no===3?`<label class="lbl" for="atwhy">${a.k==='obj'?'لماذا لا توافق؟':'السبب'}</label><textarea id="atwhy" data-ffree data-atf="why" rows="2" maxlength="500">${esc(a.why||'')}</textarea>`:''}
 ${a.k==='obj'?`<div class="grid2 atnew"><button class="btn" data-atrec><i data-lucide="${on?'square':'mic'}"></i>${on?'إيقاف التسجيل':'تسجيل صوت'}</button><button class="btn" data-atpic><i data-lucide="image-plus"></i>صورة</button></div>${on?'<div class="recbar" role="status"><span class="dot"></span>جارٍ التسجيل <span id="rect">0:00</span></div>':''}${fMediaHtml(a.media)}`:''}
 <div class="atbs"><button class="btn main" data-atsend>${a.k==='obj'?'إرسال الاعتراض':'حفظ القرار'}</button><button class="btn" data-atcx>إلغاء</button></div></div>`}

/* ---------- recording: overtime, leave, absence ---------- */
function atNew(k,pick){const d=atToday();ATV.p=k;ATV.f=k==='ot'?{id:'',d,f:1080,t:1200,oid:null,why:'',worker:''}:k==='leave'?{id:'',d:atAdd(d,1),d2:atAdd(d,1),why:'',worker:''}:{id:'',type:'',d,d2:d,h:60,why:'',worker:'',wn:CANW()};if(ATV.w&&CANW())ATV.f.worker=ATV.w;else if(pick&&CANW()){ATV.f.pick=1;ATV.f.dep=ATV.dep}view='att';render()}
/* the parts of [f,t] that no record of this worker covers yet */
function atFree(w,d,f,t,id){const L=attAll().filter(x=>x.kind==='ot'&&x.worker===w&&x.id!==id&&x.status!=='x').map(x=>({x,a:atDiff(x.d,d)*1440+x.f,b:atDiff(x.d,d)*1440+x.t})).filter(y=>y.a<t&&y.b>f).sort((p,q)=>p.a-q.a);let P=[[f,t]];L.forEach(y=>{P=P.flatMap(([a,b])=>y.b<=a||y.a>=b?[[a,b]]:[[a,y.a],[y.b,b]].filter(z=>z[1]>z[0]))});return{hit:L.map(y=>y.x),parts:P}}
const atEnd=f=>f.t<=f.f?f.t+1440:f.t;
const atSel=(k,v,from=0)=>`<select data-ffree data-atf="${k}" class="atsel" dir="ltr">${Array.from({length:96},(_,i)=>(from+i*15)%1440).map(m=>`<option value="${m}"${m===v%1440?' selected':''}>${atT(m)}</option>`).join('')}</select>`;
function atCheck(){const f=ATV.f,k=ATV.p,M=CANW(),w=M?f.worker:fMe(),r={};if(M&&!w){r.miss='اختر العامل';return r}
 if(k==='ot'){const t=atEnd(f),c=atMins(f.d,f.f,t);r.n=c.n;r.rest=c.rest;if(t-f.f>960){r.err='أكثر من 16 ساعة. راجع الوقت.';return r}if(!c.n){r.err='هذا الوقت داخل الدوام، لا يُحتسب.';return r}
  const now=new Date(),nd=atToday(),nm=now.toLocaleTimeString('en-GB',{timeZone:'Asia/Dubai',hour:'2-digit',minute:'2-digit'}).split(':'),nowM=(+nm[0])*60+(+nm[1]);if(atDiff(f.d,nd)*1440+t>nowM+5){r.err='هذا الوقت لم يأتِ بعد. سجّله بعد انتهاء العمل.';return r}
  const c2=atFree(w,f.d,f.f,t,f.id);if(c2.hit.length){r.hit=c2.hit;r.parts=c2.parts.filter(([a,b])=>a<1440&&atMins(f.d,a,b).n>0);return r}
  if(f.oid==null)r.miss='اختر الطلبية أو «عمل عام»'}
 else{if(k==='abs'&&!f.type){r.miss='اختر النوع';return r}if(f.type!=='late'){if(!f.d||!f.d2||f.d2<f.d){r.err='تاريخ النهاية قبل البداية.';return r}if(atDiff(f.d2,f.d)>90){r.err='المدة أطول من 90 يوماً.';return r}r.days=atWork(f.d,f.d2);if(!r.days){r.err='هذه الأيام أيام راحة.';return r}
   const h=attAll().filter(x=>x.kind!=='ot'&&x.type!=='late'&&x.worker===w&&x.id!==f.id&&!['x','n'].includes(x.status)&&x.d<=f.d2&&x.d2>=f.d);if(h.length){r.hit=h;r.parts=[];return r}}
  if(f.type==='late'){const h=attAll().filter(x=>x.type==='late'&&x.worker===w&&x.d===f.d&&x.id!==f.id&&!['x','n'].includes(x.status));if(h.length){r.hit=h;r.parts=[];return r}}
  if(!M&&(k==='leave'||(k==='abs'&&f.type!=='sick'))&&!f.why.trim())r.miss='اكتب السبب'}
 return r}
function atResHtml(){const c=atCheck();
 if(c.err)return `<p class="atwarn"><i data-lucide="triangle-alert"></i><span>${c.err}</span></p>`;
 if(c.hit)return `<div class="warn"><b>${c.parts.length?'جزء من هذا الوقت مسجل من قبل:':'هذا مسجل من قبل:'}</b>${c.hit.map(x=>`<div class="athit">${atRange(x)} · <span>${(AT_ST[x.status]||AT_ST.w)[0]}</span></div>`).join('')}</div>${c.parts.map(([a,b])=>`<button class="btn atpart" data-atpart="${a}:${b}"><span>تسجيل الجزء الجديد فقط:</span> <bdi dir="ltr">${atT(a)} – ${atT(b)}</bdi></button>`).join('')}${c.hit.some(x=>x.status==='n')?'<p class="note">هذه الساعات مرفوضة. لا تُسجَّل من جديد، استعمل «اعتراض».</p>':''}`;
 if(ATV.p==='ot'&&c.n)return `<div class="atres"><span>تُحتسب</span> <b>${atH(c.n)}</b>${c.rest?`<small><span>منها الراحة والعطل</span>: ${atH(c.rest)}</small>`:''}</div>`;
 if(c.days)return `<div class="atres"><b>${atDays(c.days)}</b><small>أيام الراحة لا تُحتسب</small></div>`;return''}
function atWnHtml(f){const n=f.worker?atPenN(attAll(),f.worker,f.d,atPen().months)+1:0;return `<label class="aopt atwn"><input type="checkbox" data-atwn data-ffree ${f.wn?'checked':''}><span><b>لم يسجّله العامل: مع إنذار</b><small>${!f.wn?'<span>بدون إنذار، لأنه أبلغك مثلاً</span>':n?`<span>المرة رقم</span> <bdi>${n}</bdi>${n>1?' · <span>تكرار</span>':''}`:'<span>يصل العامل إنذار</span>'}</small></span></label>`}
function vAtForm(){const f=ATV.f,k=ATV.p,M=CANW();if(M&&f.pick&&!f.worker)return atPick(f,k);const t=atToday(),ord=orders.filter(o=>o.status==='saved'&&!oArc(o)).sort((a,b)=>(b.no||0)-(a.no||0));if(f.oid&&!ord.some(o=>o.id===f.oid)){const o=orders.find(x=>x.id===f.oid);if(o)ord.unshift(o)}
 const D=[0,1,2,3].map(n=>[atAdd(t,-n),['اليوم','أمس','قبل يومين','قبل 3 أيام'][n]]);
 return `${atBack(M?'الحضور':'ساعاتي')}<h2 style="margin-top:10px">${k==='ot'?'ساعات إضافية':k==='leave'?(M?'إجازة':'طلب إجازة'):'تسجيل غياب'}</h2>
 ${M&&f.pick?`<div class="frow"><span>العامل</span><b translate="no">${esc(wName(f.worker))}</b></div>`:M?`<label class="lbl" for="atfw">العامل</label><select id="atfw" data-ffree data-atf="worker"><option value="">اختر العامل</option>${(staff.workers||[]).map(w=>`<option value="${esc(w.id)}"${w.id===f.worker?' selected':''} translate="no">${esc(w.name)}</option>`).join('')}</select>`:''}
 ${k==='abs'?`<span class="lbl">النوع</span><div class="segc atseg">${Object.entries(AT_ABS).filter(([v])=>M||v!=='unexcused').map(([v,n])=>`<button data-attype="${v}" aria-pressed="${f.type===v}">${n}</button>`).join('')}</div>`:''}
 ${k==='ot'&&!M?`<span class="lbl">اليوم</span><div class="segc atseg atdays">${D.map(([d,n])=>`<button data-atd="${d}" aria-pressed="${f.d===d}"><span>${n}</span><small><span>${AT_WD[atDow(d)]}</span> <bdi>${atDM(d)}</bdi></small></button>`).join('')}</div>`
  :k==='ot'||f.type==='late'?`<label class="lbl" for="atfd">اليوم</label><input id="atfd" type="date" data-ffree data-atf="d" value="${f.d}" ${M?`max="${t}"`:`min="${atAdd(t,-3)}"`}>`
  :`<div class="grid2"><div><label class="lbl" for="atfd">من يوم</label><input id="atfd" type="date" data-ffree data-atf="d" value="${f.d}" ${M?'':`min="${atAdd(t,-3)}"`}></div><div><label class="lbl" for="atfd2">إلى يوم</label><input id="atfd2" type="date" data-ffree data-atf="d2" value="${f.d2}" min="${f.d}"></div></div>`}
 ${k==='ot'?`<div class="grid2"><div><span class="lbl">من الساعة</span>${atSel('f',f.f)}</div><div><span class="lbl">إلى الساعة</span>${atSel('t',f.t,f.f+15)}</div></div>${f.t<=f.f?'<p class="note">ينتهي في اليوم التالي</p>':''}
  <label class="lbl" for="atfo">الطلبية</label><select id="atfo" data-ffree data-atf="oid"><option value="?"${f.oid==null?' selected':''}>اختر…</option><option value=""${f.oid===''?' selected':''}>عمل عام بدون طلبية</option>${ord.map(o=>`<option value="${esc(o.id)}"${o.id===f.oid?' selected':''} translate="no">${esc([oNo(o),dn(o.client)].filter(Boolean).join(' · '))}</option>`).join('')}</select>`:''}
 ${f.type==='late'?`<span class="lbl">المدة</span><div class="atstep"><button class="btn" data-ath="-15" aria-label="أقل">−</button><b>${atH(f.h)}</b><button class="btn" data-ath="15" aria-label="أكثر">+</button></div>`:''}
 <label class="lbl" for="atfy">${!M&&(k==='leave'||(k==='abs'&&f.type!=='sick'))?'السبب':'ملاحظة (اختياري)'}</label><textarea id="atfy" data-ffree data-atf="why" rows="2" maxlength="500">${esc(f.why)}</textarea>
 ${k==='abs'&&M?atWnHtml(f):''}
 <div id="atres" aria-live="polite">${atResHtml()}</div>
 <button class="btn main atsave" data-atsave><i data-lucide="check"></i>${M?'حفظ':'إرسال إلى المدير'}</button>`}
function atSave(){const c=atCheck(),f=ATV.f,k=ATV.p,M=CANW();if(c.miss){toast(c.miss);return}if(c.err){toast(c.err);return}if(c.hit){toast('هذا الوقت مسجل من قبل');return}
 const id=f.id||'a'+Date.now().toString(36)+rid(8),p={id,kind:k,d:f.d,why:f.why.trim()};if(M)p.worker=f.worker;
 if(k==='ot'){p.f=f.f;p.t=atEnd(f);p.oid=f.oid||''}else{p.d2=f.type==='late'?f.d:f.d2;if(k==='abs')p.type=f.type;if(f.type==='late')p.h=f.h;if(M&&k==='abs'&&f.wn)p.wn=true}
 /* recorded for a day of another month (30/12 written on 1/1): his page opens on that month, or he would not find it */if(!M&&!f.id)ATV.m=f.d.slice(0,7);ATV.p='';ATV.f=null;fCall('att_save',{p,p_eid:null},id,null);toast(M?'تم التسجيل':navigator.onLine?'أُرسل إلى المدير':'محفوظ، يُرسل عند عودة الاتصال');atHm();render()}

/* ---------- actions ---------- */
const attAddMedia=async(kind,blob,name)=>{const a=ATV.act;if(!a||a.k!=='obj')return;if(!blob||!blob.size)return;if((a.media||[]).length>=5){toast('5 ملفات على الأكثر');return}(a.media=a.media||[]).push(await fPrep(kind,blob,name));render(true)};
async function atDo(k,id){const x=attAll().find(y=>y.id===id);if(!x)return;
 if(k==='cancel'){if(!(await askDlg({title:CANW()?'إلغاء السجل؟':'حذف الطلب؟',msg:CANW()?'لا يُحتسب بعد الإلغاء، ويصل إشعار إلى العامل.':'يُحذف قبل أن يراه المدير أو يقرر فيه.',ok:CANW()?'إلغاء السجل':'حذف',cancel:'رجوع',danger:true})))return;fCall('att_cancel',{p_id:id,p_eid:null},id,null);ATV.p='';render();return}
 if(k==='agree'){fCall('att_answer',{p_id:id,p_ok:true,p_why:'',p_media:[],p_eid:null},id,null);toast('سُجّلت موافقتك');return}
 if(k==='re'&&!(await askDlg({title:'إعادة فتح القرار؟',msg:'يرجع الطلب إلى قائمة الانتظار لتقرر من جديد.',ok:'إعادة الفتح'})))return;
 fCall('att_decide',{p_id:id,p_act:k,p_h:null,p_why:'',p_eid:null},id,null);ATV.act=null;toast(k==='re'?'أُعيد فتح الطلب':k==='unded'?'أُلغي الخصم':k==='ok'&&x.ded?'أُلغي الخصم':'تمت الموافقة')}
function atSend(){const a=ATV.act,x=a&&attAll().find(y=>y.id===a.id);if(!x)return;if(rec){toast('أوقف التسجيل أولاً');return}const why=a.k==='n'&&a.no!==3?(AT_NO[x.kind][a.no]||''):(a.why||'').trim();if(a.k==='n'&&a.no==null){toast('اختر سبب الرفض');return}if(!why){toast('اكتب السبب');return}
 if(a.k==='obj'){const ans={p_id:x.id,p_ok:false,p_why:why};if((a.media||[]).length)fCall('_amedia',{},x.id,null,{ans,media:a.media});else fCall('att_answer',{...ans,p_media:[],p_eid:null},x.id,null);ATV.act=null;toast('أُرسل اعتراضك إلى المدير');render(true);return}
 if((a.k==='e'||a.k==='c')&&a.h===x.h&&x.status!=='w'&&a.k==='e'){toast('العدد لم يتغيّر');return}
 fCall('att_decide',{p_id:x.id,p_act:a.k,p_h:a.k==='e'||a.k==='c'?a.h:null,p_why:why,p_eid:null},x.id,null);ATV.act=null;toast('تم حفظ القرار');render(true)}
const atHm=()=>{if(ATV.hm&&!ATV.p&&!ATV.w&&ATV.dep==null&&ATV.tab==='w'){ATV.hm=0;view='home'}};
function atLeave(){if(rec&&String(rec.tgt).startsWith('A:'))stopAudio();const f=ATV.f;
 if(ATV.p&&f&&f.pick&&f.worker){f.worker='';render();return}if(ATV.p&&f&&f.pick&&f.dep!=null){f.dep=null;render();return}
 if(ATV.p){ATV.p='';ATV.f=null;ATV.act=null}else if(ATV.w)ATV.w='';else ATV.dep=null;atHm();render()}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-atopen],[data-atdo],[data-atact],[data-atnew],[data-atm],[data-attab],[data-atw],[data-atback],[data-ath],[data-atno],[data-atsend],[data-atcx],[data-atrec],[data-atpic],[data-attype],[data-atd],[data-atpart],[data-atsave],[data-atedit],[data-atx],[data-atdep],[data-atfdep],[data-atfw]');if(!b||!b.closest('#app')||view!=='att')return;const d=b.dataset;
 if(d.atopen){ATV.p='one';ATV.cur=d.atopen;ATV.act=null;render();return}
 if(d.atdo){const i=d.atdo.indexOf(':');atDo(d.atdo.slice(0,i),d.atdo.slice(i+1));return}
 if(d.atact){const i=d.atact.indexOf(':'),k=d.atact.slice(0,i),id=d.atact.slice(i+1),x=attAll().find(y=>y.id===id);if(!x)return;ATV.p='one';ATV.cur=id;ATV.act={k,id,h:x.h||x.h0||60,why:'',no:null};render(true);const c=document.querySelector('.atact');if(c)c.scrollIntoView({block:'center'});return}
 if(d.atnew){atNew(d.atnew,1);return}
 if(d.atdep!=null){ATV.dep=d.atdep;render();window.scrollTo(0,0);return}
 if(d.atfdep!=null&&ATV.f){ATV.f.dep=d.atfdep;render();return}
 if(d.atfw&&ATV.f){ATV.f.worker=d.atfw;render();return}
 if(d.atm){ATV.m=atMAdd(atM(),+d.atm);render(true);return}
 if(d.attab){ATV.tab=d.attab;render(true);return}
 if(d.atw){ATV.w=d.atw;render();return}
 if(d.atback!=null){atLeave();return}
 if(d.ath){const T=ATV.act||ATV.f;T.h=Math.min(1440,Math.max(15,(Math.round(T.h/15)*15)+ +d.ath));render(true);return}
 if(d.atno){ATV.act.no=+d.atno;render(true);return}
 if(d.atcx!=null){if(rec)stopAudio();ATV.act=null;render(true);return}
 if(d.atsend!=null){atSend();return}
 if(d.atrec!=null){startAudio('A:'+ATV.act.id);return}
 if(d.atpic!=null){const inp=document.createElement('input');inp.type='file';inp.accept='image/*';inp.multiple=true;inp.style.display='none';document.body.appendChild(inp);inp.onchange=async()=>{const fs=[...(inp.files||[])];inp.remove();for(const f of fs)await attAddMedia('image',f,f.name)};inp.click();return}
 if(d.attype){ATV.f.type=d.attype;render(true);return}
 if(d.atd){ATV.f.d=d.atd;render(true);return}
 if(d.atpart){const[a,c]=d.atpart.split(':').map(Number);ATV.f.f=a;ATV.f.t=c%1440;render(true);return}
 if(d.atsave!=null){atSave();return}
 if(d.atedit){const x=attAll().find(y=>y.id===d.atedit);if(!x)return;ATV.p=x.kind;ATV.f={id:x.id,d:x.d,d2:x.d2,f:x.f,t:x.kind==='ot'?x.t%1440:0,oid:x.oid||'',type:x.type||'',h:x.h||60,why:x.why||'',worker:x.worker};render();return}
 if(d.atx){atExport(d.atx);return}});
document.addEventListener('input',e=>{const t=e.target,k=t.dataset&&t.dataset.atf;if(k==='why'&&view==='att'){(ATV.act||ATV.f||{}).why=t.value}});
document.addEventListener('change',e=>{const t=e.target,k=t.dataset&&t.dataset.atf;if(t.dataset&&t.dataset.atwn!=null&&ATV.f){ATV.f.wn=t.checked;t.blur();render(true);return}if(!k||k==='why'||view!=='att'||!ATV.f)return;const f=ATV.f;f[k]=k==='f'||k==='t'?+t.value:k==='oid'?(t.value==='?'?null:t.value):t.value;if(k==='d'&&f.d2&&f.d2<f.d)f.d2=f.d;t.blur();render(true)});

/* ---------- the month on paper: PDF (seen first, then shared) and Excel ---------- */
function atRows(){const m=atM(),A=attAll(),ids=(ATV.w?[ATV.w]:(staff.workers||[]).map(w=>w.id).concat(A.filter(x=>atIn(x,m)&&x.status!=='x').map(x=>x.worker))).filter((x,i,L)=>L.indexOf(x)===i),n=x=>+atNum(x);
 const head=['العامل','ساعات إضافية','منها الراحة والعطل','إجازة (يوم)','غياب بعذر','غياب بدون عذر','مرض','تأخير (ساعة)','إنذار','خصم (يوم)','خصم (ساعة)','غير محسوم'];
 const rows=ids.map(w=>{const s=atSum(A.filter(x=>x.worker===w),m);return[wName(w)||'عامل محذوف',n(s.ot),n(s.rest),s.leave,s.excused,s.unexcused,s.sick,n(s.late),s.warn,s.dd,n(s.dh),s.wait+s.obj]});
 const L=A.filter(x=>x.status!=='x'&&atIn(x,m)&&ids.includes(x.worker)).sort((a,b)=>ids.indexOf(a.worker)-ids.indexOf(b.worker)||(a.d<b.d?-1:1));
 const list=L.map(x=>{const a=atAck(x);return[wName(x.worker)||'عامل محذوف',atKind(x),x.d2&&x.d2!==x.d?`${atDM(x.d)}-${atDM(x.d2)}`:atDM(x.d),x.kind==='ot'?`${atT(x.f)}-${atT(x.t)}`:'',x.kind==='ot'?(x.oid?'#'+String(x.ono??'').padStart(3,'0'):'عمل عام'):'',x.kind==='ot'||x.type==='late'?atHx(x.h||0):`${atWork(x.d,x.d2,m)} يوم`,(x.wn?'إنذار · ':'')+(x.ded?'خصم · ':'')+AT_ST[x.status][0]+(a?' · '+a[0]:'')]});
 return{m,head,rows,list,lh:['العامل','النوع','اليوم','الوقت','الطلبية','المدة','الحالة']}}
async function atExport(k){const R=atRows(),nm=`الحضور ${ATV.w?safeName(wName(ATV.w))+' ':''}${R.m}`;
 try{if(k==='xls'){await DL.save({filename:nm+'.xlsx',data:await xlsxBuild([{name:'الملخص',rows:[R.head,...R.rows]},{name:'التفاصيل',rows:[R.lh,...R.list]}])});toast('تم الحفظ');return}
  const P=pdfNew(),blocks=[...tblBlocks('الملخص',[.14,.08,.08,.07,.08,.08,.07,.08,.08,.08,.08,.08],R.head,R.rows.map(r=>r.map(String))),bGap(10),...(R.list.length?tblBlocks('التفاصيل',[.12,.16,.13,.16,.1,.11,.22],R.lh,R.list):[])];
  try{P.img=await pImg(logoDoc())}catch(e){}paginate(P,[{hd:{title:'الحضور'+(ATV.w?' · '+wName(ATV.w):''),l2:'شهر: '+atMName(R.m),l3:'ساعات وأيام فقط'},blocks}]);pHeaderFooter(P);pvOpen({title:'الحضور '+atMName(R.m),bytes:await pdfBytes(P,{title:'الحضور'}),filename:nm+'.pdf',share:'Asalat-attendance-'+R.m+(ATV.w?'-'+latin(wName(ATV.w)):'')+'.pdf'})}
 catch(e){console.warn(e);toast(e&&e.code==='declined'?'تم الإلغاء':'تعذّر إنشاء الملف')}}

/* 27/12 (asked): «المزيد ← أوقات العمل» of a worker: the same hours, to read only; the current and the coming temporary schedules first */
/* 29/12 (asked): the short breaks: meta/att.br = [{t: minute of the day, m: minutes}], brn 0 = no alerts. Until the manager saves his own: 10:00 and 16:00, 15 minutes each.
   One minute before the start and one before the end, every worker is told (brs, bre); the alert goes from the bell once the break is over */
const AT_BR=[{t:600,m:15},{t:960,m:15}],atBr=()=>(((ATC||{}).br)||AT_BR).slice().sort((a,b)=>a.t-b.t),atBrT=x=>atT(x.t)+' – '+atT(x.t+x.m),AT_BRN=['الأولى','الثانية','الثالثة','الرابعة'];
function atBrBox(){const L=atBr();return L.length?`<h3 class="stg-h">الاستراحات</h3><div class="xl">${L.map((x,i)=>`<div class="ats"><div class="atsh wtm"><b><span>الاستراحة</span>${L.length>1&&AT_BRN[i]?` <span>${AT_BRN[i]}</span>`:''}</b><span><bdi dir="ltr">${atBrT(x)}</bdi> <small>${x.m} <span>دقيقة</span></small></span></div></div>`).join('')}</div>`:''}
/* 29/12 (asked): no holidays and no notes here; in their place the hours of Ramadan, «قريباً» until the manager adds them (الإعدادات ← أوقات العمل ← دوام مؤقت) */
const AT_RM='أوقات العمل في رمضان';
function atRam(p){try{const m=new Date((Date.parse(p.from+'T12:00:00Z')+Date.parse(p.to+'T12:00:00Z'))/2);return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn',{month:'numeric',timeZone:'UTC'}).format(m).replace(/\D/g,'')==='9'}catch(e){return false}}
function vWtm(){const T=atToday(),k0=String(atDow(T)),P=((ATC||{}).periods||[]).filter(p=>p.to>=T).sort((a,b)=>a.from<b.from?-1:1),on=P.some(p=>p.from<=T),U=(ATC||{}).days;
 const box=(D,now)=>`<div class="xl">${AT_ORD.map(i=>{const L=(D&&Array.isArray(D[i])&&D[i])||(U&&Array.isArray(U[i])&&U[i])||AT_D[i]||AT_STD,t=now&&String(i)===k0;return `<div class="ats"><div class="atsh wtm${t?' now':''}"><b>${AT_WD[i]}</b><span>${L.length?`<bdi dir="ltr">${L.map(([a,b])=>atT(a)+' – '+atT(b)).join(' · ')}</bdi>`:'يوم راحة'}</span></div></div>`}).join('')}</div>`;
 const ram=P.some(atRam),hrs=`${P.map(p=>`<h3 class="stg-h"><span>${atRam(p)?AT_RM:'دوام مؤقت'}</span> <bdi dir="ltr">${atDM(p.from)} – ${atDM(p.to)}</bdi></h3>${box(p.days,p.from<=T)}`).join('')}${P.length||wtDates().in?'<h3 class="stg-h">الدوام العادي</h3>':''}${box(U,!on)}${atBrBox()}`;
 /* 31/12: the prayers, Ramadan and the holidays (24j2-hours.js); in Ramadan its two adhans come first */
 return `${back('more','المزيد')}<div class="wxt" style="margin-bottom:14px"><h2>أوقات العمل</h2>${CANW()?'<button class="btn" data-wtset><i data-lucide="pencil"></i>تعديل</button>':''}</div>${wtDates().in?wtRam(!ram)+hrs+wtPrayer():hrs+wtPrayer()+wtRam(!ram)}${wtFeasts()}`}

/* ---------- «الإعدادات ← أوقات العمل»: the hours of each day, the rest days, and a temporary schedule with dates (Ramadan) ---------- */
let ATS=null;const AT_ORD=[6,0,1,2,3,4,5];
const atCfgDays=(days,base)=>Object.fromEntries(AT_WD.map((_,i)=>[i,JSON.parse(JSON.stringify((days&&days[i])||(base&&base[i])||AT_D[i]||AT_STD))]));
function atsLoad(){const c=ATC||{};const days=atCfgDays(c.days);return{days,periods:(c.periods||[]).map(p=>({from:p.from,to:p.to,days:atCfgDays(p.days,days)})),hol:(c.hol||[]).map(h=>({...h})),br:atBr().map(x=>({...x})),brn:c.brn!==0,pen:{...atPen()},open:null,dirty:false}}
function attSetHtml(){if(!ATS||!ATS.dirty&&!ATS.open)ATS=atsLoad();const S=ATS;
 const row=(p,i)=>{const L=(p<0?S.days:S.periods[p].days)[i],id=p+':'+i,op=S.open===id;return `<div class="ats"><button class="atsh" data-atso="${id}" aria-expanded="${op}"><b>${AT_WD[i]}</b><span>${L.length?`<bdi dir="ltr">${L.map(([a,b])=>atT(a)+' – '+atT(b)).join(' · ')}</bdi>`:'يوم راحة'}</span></button>${op?`<div class="atsb">${L.map(([a,b],n)=>`<div class="atsl"><span>${L.length>1?(n?'بعد الاستراحة':'قبل الاستراحة'):'العمل'}</span>${atsSel(`${id}:${n}:0`,a)}${atsSel(`${id}:${n}:1`,b)}</div>`).join('')}<div class="segc atseg"><button data-atsk="${id}:2" aria-pressed="${L.length===2}">فترتان</button><button data-atsk="${id}:1" aria-pressed="${L.length===1}">فترة واحدة</button><button data-atsk="${id}:0" aria-pressed="${!L.length}">يوم راحة</button></div>${L.length?`<button class="btn" data-atsall="${id}">تطبيق على كل أيام العمل</button>`:''}</div>`:''}</div>`};
 return `<p class="note">ما يُسجَّل خارج هذه الأوقات يُحتسب ساعات إضافية. في أيام الراحة والعطل تُحتسب كل الساعات، إذا طلب العامل تسجيلها ووافقت أنت. التغيير لا يمس ما سُجّل من قبل.</p><h3 class="stg-h">الدوام العادي</h3><div class="xl">${AT_ORD.map(i=>row(-1,i)).join('')}</div>
 <h3 class="stg-h">الاستراحات</h3>${S.br.length?`<div class="xl">${S.br.map((x,n)=>`<div class="ats"><div class="atsb brr"><label><span>تبدأ</span>${`<select data-atbr="${n}:t" dir="ltr" class="atsel">${Array.from({length:288},(_,i)=>i*5).filter(m=>m>=300&&m<=1380).map(m=>`<option value="${m}"${m===x.t?' selected':''}>${atT(m)}</option>`).join('')}</select>`}</label><label><span>المدة</span><select data-atbr="${n}:m" class="atsel">${[5,10,15,20,30,45,60].map(m=>`<option value="${m}"${m===x.m?' selected':''}>${m} دقيقة</option>`).join('')}</select></label><button class="btn" data-atbx="${n}" aria-label="حذف الاستراحة"><i data-lucide="trash-2"></i></button></div></div>`).join('')}</div>`:''}<button class="btn atsave" data-atba><i data-lucide="plus"></i>إضافة استراحة</button><button class="btn atsave" data-atbn aria-pressed="${S.brn}"><i data-lucide="${S.brn?'bell-ring':'bell-off'}"></i>${S.brn?'إشعار العمال قبل البداية والنهاية بدقيقة: يعمل':'إشعار العمال: متوقف'}</button>
 ${S.periods.map((p,n)=>`<h3 class="stg-h">دوام مؤقت</h3><div class="grid2"><div><label class="lbl">من يوم</label><input type="date" data-atsp="${n}:from" value="${p.from}"></div><div><label class="lbl">إلى يوم</label><input type="date" data-atsp="${n}:to" value="${p.to}"></div></div><div class="xl" style="margin-top:10px">${AT_ORD.map(i=>row(n,i)).join('')}</div><button class="btn" data-atspx="${n}" style="margin-top:8px"><i data-lucide="trash-2"></i>حذف الدوام المؤقت</button>`).join('')}
 <h3 class="stg-h">أيام العطل والأعياد</h3><p class="note">تُضاف عطل كل سنة تلقائياً. الأعياد الدينية تتبع رؤية الهلال: يصلك تذكير قبلها بأسبوع لتأكيد التاريخ أو تصحيحه. لا تُحسب في مدة إنجاز الطلبيات، ولا يوم الراحة.</p>${S.hol.length?`<div class="xl">${S.hol.map((h,n)=>{const id='h:'+n,op=S.open===id,past=h.to&&h.to<atToday();/* the past ones stay counted, but are not listed */return past&&!op?'':`<div class="ats"><button class="atsh" data-atso="${id}" aria-expanded="${op}"><b>${esc(h.n||'عطلة جديدة')}</b><span>${h.from?`<bdi dir="ltr">${atDM(h.from)}${h.to&&h.to!==h.from?' – '+atDM(h.to):''}/${h.from.slice(0,4)}</bdi>`:''}${h.x?' <small>متوقع</small>':''}</span></button>${op?`<div class="atsb"><label class="lbl" for="hol${n}" style="margin-top:0">الاسم</label><input id="hol${n}" data-atho="${n}:n" value="${esc(h.n||'')}" maxlength="60" placeholder="مثال: عيد الفطر"><div class="grid2"><div><label class="lbl">من يوم</label><input type="date" data-atho="${n}:from" value="${h.from||''}"></div><div><label class="lbl">إلى يوم</label><input type="date" data-atho="${n}:to" value="${h.to||''}"></div></div>${h.x?`<button class="btn" data-athk="${n}" style="margin-top:8px"><i data-lucide="check"></i>التاريخ مؤكد</button>`:''}<button class="btn" data-athx="${n}" style="margin-top:8px"><i data-lucide="trash-2"></i>حذف</button></div>`:''}</div>`}).join('')}</div>`:''}<button class="btn atsave" data-atha><i data-lucide="plus"></i>إضافة عطلة</button>
 <h3 class="stg-h">غياب لم يسجّله العامل</h3><div class="side"><p class="note" style="margin:0">عندما تكتشف الغياب وتسجّله أنت يصل العامل إنذار مع رقم المرة. لا يوجد أي خصم تلقائي: الخصم تسجّله أنت بيدك من صفحة الغياب.</p><label class="lbl">يُحسب التكرار خلال (أشهر)</label><select data-atpn="months" class="atsel">${[1,3,6,12].map(n=>`<option value="${n}"${n===S.pen.months?' selected':''}>${n}</option>`).join('')}</select></div>
 <button class="btn atsave" data-atspn><i data-lucide="plus"></i>دوام مؤقت (رمضان مثلاً)</button>
 <div class="stg-bar"><button class="btn${S.dirty?' main':''}" data-atss aria-disabled="${!S.dirty}"><i data-lucide="save"></i>حفظ التغييرات</button>${S.dirty?'<button class="btn" data-atsu>تراجع</button>':''}</div>`}
const atsSel=(k,v)=>`<select data-atst="${k}" dir="ltr" class="atsel">${Array.from({length:97},(_,i)=>i*15).map(m=>`<option value="${m}"${m===v?' selected':''}>${m===1440?'24:00':atT(m)}</option>`).join('')}</select>`;
const atsDays=p=>+p<0?ATS.days:ATS.periods[+p].days;
document.addEventListener('click',async e=>{const b=e.target.closest('[data-atbx],[data-atba],[data-atbn],[data-atha],[data-athx],[data-athk],[data-atso],[data-atsk],[data-atsall],[data-atspn],[data-atspx],[data-atss],[data-atsu]');if(!b||!b.closest('#app')||view!=='settings'||!CANW())return;const d=b.dataset;
 if(d.atso){ATS.open=ATS.open===d.atso?null:d.atso;render(true);return}
 if(d.atsk){const[p,i,n]=d.atsk.split(':'),D=atsDays(p),c=D[i];D[i]=n==='0'?[]:n==='1'?[c.length?[c[0][0],c[c.length-1][1]]:[480,1080]]:c.length===2?c:c.length&&c[0][0]<780&&c[0][1]>840?[[c[0][0],780],[840,c[0][1]]]:JSON.parse(JSON.stringify(AT_STD));ATS.dirty=true;render(true);return}
 if(d.atsall){const[p,i]=d.atsall.split(':'),D=atsDays(p);Object.keys(D).forEach(k=>{if(D[k].length)D[k]=JSON.parse(JSON.stringify(D[i]))});ATS.dirty=true;ATS.open=null;render(true);return}
 if(d.atspn!=null){const t=atToday();ATS.periods.push({from:t,to:atAdd(t,29),days:JSON.parse(JSON.stringify(ATS.days))});ATS.dirty=true;render(true);return}
 if(d.atspx){ATS.periods.splice(+d.atspx,1);ATS.open=null;ATS.dirty=true;render(true);return}
 if(d.atbx!=null){ATS.br.splice(+d.atbx,1);ATS.dirty=true;render(true);return}if(d.atba!=null){if(ATS.br.length>=4){toast('أربع استراحات على الأكثر');return}ATS.br.push({t:960,m:15});ATS.dirty=true;render(true);return}if(d.atbn!=null){ATS.brn=!ATS.brn;ATS.dirty=true;render(true);return}
 if(d.atsu!=null){ATS=null;render(true);return}
 if(d.atha!=null){ATS.hol.push({n:'',from:'',to:''});ATS.open='h:'+(ATS.hol.length-1);ATS.dirty=true;render(true);const x=$('#hol'+(ATS.hol.length-1));if(x)x.focus();return}if(d.athk!=null){delete ATS.hol[+d.athk].x;ATS.dirty=true;render(true);return}if(d.athx!=null){ATS.hol.splice(+d.athx,1);ATS.open=null;ATS.dirty=true;render(true);return}
 if(d.atss!=null){if(!ATS.dirty)return;const all=[ATS.days,...ATS.periods.map(p=>p.days)];if(all.some(D=>Object.values(D).some(L=>L.some(([a,b])=>b<=a)||(L.length===2&&L[1][0]<L[0][1])))){toast('وقت النهاية يجب أن يكون بعد البداية');return}
  const P=ATS.periods;if(P.some(p=>!p.from||!p.to||p.to<p.from)){toast('راجع تاريخ الدوام المؤقت');return}if(P.some((p,i)=>P.some((q,j)=>j>i&&p.from<=q.to&&q.from<=p.to))){toast('يوجد دوامان مؤقتان في نفس الأيام');return}
  const H=ATS.hol;H.forEach(h=>{if(h.from&&!h.to)h.to=h.from});if(H.some(h=>!h.from||h.to<h.from)){toast('راجع تاريخ العطلة');return}
  const BR=ATS.br.slice().sort((a,b)=>a.t-b.t);if(BR.some((x,i)=>i&&x.t<BR[i-1].t+BR[i-1].m)){toast('استراحتان في نفس الوقت. راجع الاستراحات');return}
  const doc={id:'att',br:BR.map(x=>({t:x.t,m:x.m})),brn:ATS.brn?1:0,hol:H.map(h=>({n:String(h.n||'').trim()||'عطلة',from:h.from,to:h.to,...(h.x?{x:1}:{})})).sort((a,b)=>a.from<b.from?-1:1),days:ATS.days,periods:P.map(p=>({from:p.from,to:p.to,days:p.days})),pen:ATS.pen,upd:Date.now()};if(!DB){toast('غير متصل بقاعدة البيانات');return}try{await DB.doc('meta/att').set(JSON.parse(JSON.stringify(doc)));ATC=doc;store('asalat-att-cfg',ATC);ATS=null;render(true);toast('تم الحفظ')}catch(x){toast('تعذّر الحفظ، حاول مرة أخرى')}}});
document.addEventListener('change',e=>{const d=(e.target.dataset)||{};if(!ATS||view!=='settings')return;if(d.atst){const[p,i,n,j]=d.atst.split(':');atsDays(p)[i][n][j]=+e.target.value;ATS.dirty=true;e.target.blur();render(true)}
 if(d.atbr){const[n,k]=d.atbr.split(':');ATS.br[+n][k]=+e.target.value;ATS.dirty=true;e.target.blur();render(true)}
 if(d.atho){const[n,k]=d.atho.split(':');const h=ATS.hol[+n];h[k]=e.target.value;if(k!=='n')delete h.x;if(k==='from'&&(!h.to||h.to<h.from))h.to=h.from;ATS.dirty=true;e.target.blur();render(true)}
 if(d.atpn){ATS.pen[d.atpn]=+e.target.value;ATS.dirty=true;e.target.blur();render(true)}
 if(d.atsp){const[n,k]=d.atsp.split(':');ATS.periods[+n][k]=e.target.value;ATS.dirty=true;e.target.blur();render(true)}});
/* the tile and the home button always open the first page of the section */
document.addEventListener('click',e=>{const b=e.target.closest('[data-view=att]');if(b){ATV.p='';ATV.w='';ATV.act=null;ATV.f=null;ATV.m='';ATV.tab='w'}},true);
