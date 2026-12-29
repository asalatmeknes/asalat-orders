/* =====================================================================
   Follow-ups (المتابعات): forgotten or missing pieces, customer additions, repairs,
   replacements, installation… linked to an order, with their own steps, people and dates.
   A follow-up is NOT an order and NOT a product: it never changes the order, its products,
   its progress or its manufacturing sheets. The automatic «missing information» (issues())
   stays as it is and is shown next to the follow-ups in the order's «المتابعات» tab.
   Storage: follows/<id> (server numbered, no money), follow_fin/<id> (money, manager only),
   fnotes/<id> (notifications). Every change is a database function (supabase/followups.sql)
   that checks who may do it; this file keeps a local copy and a queue of the calls not sent
   yet (offline), replayed in order when the connection returns.
   ===================================================================== */
const FT=[['forgot','قطعة منسية','package-search',0,1,0],['missing','قطعة ناقصة','puzzle',1,1,0],['addon','إضافة بطلب الزبون','circle-plus',1,1,0],
 ['broken','قطعة مكسورة أو تالفة','shield-alert',1,1,0],['dims','خطأ في المقاسات','ruler',1,1,0],['color','خطأ في اللون أو القماش','palette',1,1,1],
 ['repair','إصلاح أو صيانة','wrench',1,0,0],['replace','استبدال قطعة','repeat',1,1,1],['install','استكمال التركيب','hammer',0,1,0],
 ['return','استرجاع قطعة من الزبون','undo-2',0,0,1],['modify','تعديل منتج','pencil-ruler',1,1,0],['other','أخرى','circle-dot',1,0,0],['collect','تحصيل مبلغ','banknote',0,1,0]];
const FTM=Object.fromEntries(FT.map(t=>[t[0],t]));
const FS=[['new','جديدة'],['wait','انتظار التنفيذ'],['doing','قيد التنفيذ'],['done','تم التنفيذ'],['ready','جاهزة للتوصيل'],['delivered','تم التسليم'],['closed','مكتملة'],['paused','موقوفة'],['canceled','ملغية']];
const FSN=Object.fromEntries(FS);
const FSTEP={collected:'تم التحصيل',start:'بدء التنفيذ',done:'تم التنفيذ',ready:'جاهزة للتوصيل',delivered:'تم التسليم',close:'إغلاق المتابعة'};
const FNK={assign:'أُسندت إليك متابعة',edit:'عُدّلت تعليمات متابعة',done:'انتهى تنفيذ متابعة',ready:'متابعة جاهزة للتوصيل',delivered:'تم تسليم متابعة',postpone:'طلب تأجيل متابعة',problem:'إبلاغ عن مشكلة في متابعة',proposed:'متابعة جديدة سجّلها عامل',reopen:'أُعيد فتح متابعة',note:'ملاحظة جديدة على متابعة',late:'متابعة متأخرة عن موعدها'};
/* payment of a follow-up with a fee (manager only) */
const FPAY=[['unpaid','لم يُدفع بعد'],['paid','تم الدفع'],['approved','موافقة على التسليم دون دفع']],FPAYN={unpaid:'لم يُدفع بعد',paid:'تم الدفع',approved:'التسليم موافق عليه دون دفع',collected:'حصّله عامل التوصيل'},fPayName=x=>FPAYN[(x&&x.pstat)||'unpaid']||FPAYN.unpaid;
/* a fee still to be paid blocks the delivery until it is collected, paid, or the manager approves */
const fFee=f=>{const x=ffin[f.id];return x&&x.paid?x:null};
/* what is left of the fee; open = blocks the delivery; debt = the manager let it go without the rest (same rules as the server) */
const fLeft=x=>!x||!x.paid||x.pstat==='paid'?0:Math.max((+x.amount||0)-(+x.got||0),0);
const fFeeOpen=f=>{const x=fFee(f);return !!x&&fLeft(x)>0&&x.pstat!=='approved'},fDebt=f=>{const x=fFee(f);return !!x&&fLeft(x)>0&&x.pstat==='approved'};
/* the manager's payment step, applied locally the same way the server does */
function fPayLocal(x,act,got,st){x={...x};const amt=+x.amount||0;
 if(act==='paid')Object.assign(x,{pstat:'paid',got:amt});else if(act==='unpaid'){delete x.got;delete x.recv;x.pstat='unpaid'}
 else if(act==='approved'){x.pstat='approved';if(got!=null)x.got=got}
 else if(act==='got'){x.got=got;if(got<amt&&x.pstat==='collected'&&['delivered','closed'].includes(st))x.pstat='approved'}
 else if(act==='recv')Object.assign(x,{recv:true,recvAt:Date.now()});return x}
const wCollects=id=>!!(staff.workers.find(w=>w.id===id)||{}).collect;
const fCollector=f=>{const me=fMe();return !!me&&wCollects(me)&&(f.deliver?f.deliver===me:f.worker===me)};
const FOPEN=s=>!['closed','canceled'].includes(s);
let fRemote=load('asalat-follows-r',[]),ffin=load('asalat-ffin',{}),fnotes=load('asalat-fnotes',[]).filter(n=>n&&n.k!=='cask'),CNOTES=load('asalat-cnotes',[]),fq=load('asalat-fq',[]),follows=[],ftrash=[],curFollow=null,fReady=false,FE=null,FD={menu:false,pdf:null};
let FF={q:'',chip:'open',menu:'',dept:'',worker:'',st:'',type:'',per:'all',sort:'pri',notes:false};
const fMgr=()=>CANW();
const fMe=()=>(window.AUTH&&AUTH.profile&&AUTH.profile.worker_id)||'';
const fDue=f=>f.due?new Date(f.due+'T23:59:59').getTime():0;
const fLate=f=>!!f.due&&FOPEN(f.status)&&!['delivered','paused'].includes(f.status)&&!(f.status==='done'&&!f.deliverNeed)&&!(f.status==='ready'&&false)&&fDue(f)<Date.now();
const fNo=f=>f.no?'م-'+String(f.no).padStart(3,'0'):'م-…';
const fOrder=f=>orders.find(o=>o.id===f.order)||trash.o.find(o=>o.id===f.order)||null;
const fClient=f=>{const o=fOrder(f);return dn(o?o.client:f.oclient)};
const fONo=f=>{const o=fOrder(f);return(o&&oNo(o))||(f.ono?'#'+String(f.ono).padStart(3,'0'):'')};
const fItem=f=>{const o=fOrder(f);if(!o||f.item==null)return null;let i=o.items.findIndex(it=>it.uid&&it.uid===f.item);if(i<0&&f.iidx!=null&&o.items[f.iidx])i=f.iidx;return i>=0?{o,i,it:o.items[i]}:null};
const fItemName=f=>{const x=fItem(f),pc=f.piece||f.pname||'';return (x?`${x.i+1}. ${itemTitle(x.it)}`:(f.iname||''))+(pc?((x||f.iname)?' · ':'')+pc:'')};
const wName=id=>{const w=staff.workers.find(x=>x.id===id);return w?w.name:''};
const dName=id=>{const d=staff.depts.find(x=>x.id===id);return d?d.name:''};
const fFor=o=>follows.filter(f=>f.order===o.id);
const fOpenOf=o=>follows.reduce((n,f)=>n+(f.order===o.id&&FOPEN(f.status)?1:0),0);
/* an amount still to collect on an order (its follow-ups with a fee not received, or a debt) */
const fMoneyOf=o=>follows.find(f=>f.order===o.id&&!f.deleted&&f.status!=='canceled'&&(fFeeOpen(f)||fDebt(f)));
const fMine=f=>{const me=fMe();return !!me&&(f.worker===me||f.deliver===me)};
const fMediaAll=()=>[...follows,...ftrash].flatMap(f=>f.media||[]).concat(CHATS.map(c=>c.media).filter(Boolean),CH.att,fq.filter(e=>e.fn==='_cmedia').flatMap(e=>e.media),typeof crMedia==='function'?crMedia():[],typeof attMedia==='function'?attMedia():[]);
const fTxt=h=>{const d=document.createElement('div');d.innerHTML=h;return d.textContent.replace(/\s+/g,' ').trim()};

/* ---------- the steps: same rules as follow_act() in the database ---------- */
function fNext(f,act,to){const st=f.status,mk=f.make!==false,dl=!!f.deliverNeed,mgr=fMgr(),me=fMe(),mayDel=mgr||(f.deliver?f.deliver===me:(!!me&&f.worker===me));
 switch(act){case'start':return['new','wait'].includes(st)?'doing':null;case'done':return['new','wait','doing'].includes(st)?'done':null;
  case'ready':return dl&&(st==='done'||(!mk&&['new','wait','doing'].includes(st)))?'ready':null;case'delivered':return dl&&st==='ready'&&mayDel&&!fFeeOpen(f)?'delivered':null;
  case'collected':return(fFeeOpen(f)||fDebt(f))&&(mgr||fCollector(f))?st:null;
  case'set':return mgr&&FSN[to]?to:null;case'pause':return mgr&&!['paused','closed','canceled'].includes(st)?'paused':null;case'resume':return mgr&&st==='paused'?(f.pausedFrom||'wait'):null;
  case'cancel':return mgr&&st!=='canceled'?'canceled':null;case'close':return mgr&&st!=='closed'?'closed':null;case'reopen':return mgr&&['closed','canceled','delivered','done'].includes(st)?'wait':null}return null}
/* the next useful step(s) offered as buttons */
/* 21/12: «بدء التنفيذ» is the manager's; a follow-up a worker recorded waits for the manager's «موافقة» */
function fSteps(f){if(f.deleted||!(fMgr()||fMine(f)||f.by===(AUTH.user&&AUTH.user.id)))return[];if(f.proposed&&!fMgr())return[];const mk=f.make!==false,out=[];
 if(mk){if(fMgr()&&fNext(f,'start'))out.push('start');if(fNext(f,'done'))out.push('done')}
 if(fNext(f,'ready')&&(fMgr()||f.status!=='new'||!mk))out.push('ready');if(fNext(f,'delivered'))out.push('delivered');
 if(!fMgr()&&fCollector(f)&&((f.status==='ready'&&fFeeOpen(f))||fDebt(f)))out.push('collected');
 if(fMgr()&&(f.status==='delivered'||(f.status==='done'&&!f.deliverNeed)))out.push('close');return out.slice(0,2)}

/* ---------- local copy + queue ---------- */
function fApply(L,e){const i=L.findIndex(x=>x.id===e.fid);
 if(e.fn==='follow_save'||e.fn==='follow_propose'){const b=i>=0?L[i]:{hist:[],media:[],created:e.at,status:'new'};const d={...b,...e.local,_pend:1};if(i>=0)L[i]=d;else L.unshift(d);return}
 if(i<0)return;const f={...L[i],_pend:1},a=e.args||{};
 if(e.fn==='follow_act'){const nx=['note','problem','postpone','collected'].includes(a.p_act)?null:fNext(f,a.p_act,a.p_to);if(nx){if(a.p_act==='pause')f.pausedFrom=f.status;f.status=nx}
  f.hist=[...(f.hist||[]),{k:nx?'st':a.p_act,from:L[i].status,to:nx,note:a.p_note||'',at:e.at,name:(AUTH.profile&&AUTH.profile.name)||'',pend:1}]}
 if(a.p_act==='collected'&&ffin[f.id])ffin[f.id]={...ffin[f.id],pstat:'collected',got:ffin[f.id].amount,recv:false};
 if(e.fn==='follow_pay'&&ffin[f.id])ffin[f.id]=fPayLocal(ffin[f.id],a.p_act,a.p_got,f.status);
 if(e.fn==='_media')f.media=[...(f.media||[]),...e.media.filter(m=>!(f.media||[]).some(x=>x.id===m.id))];
 if(e.fn==='follow_delete')f.deleted=e.at;if(e.fn==='follow_restore')delete f.deleted;if(e.fn==='follow_purge'){L.splice(i,1);return}L[i]=f}
function fRebuild(){const L=JSON.parse(JSON.stringify(fRemote));fq.forEach(e=>{try{fApply(L,e)}catch(x){}});follows=L.filter(f=>!f.deleted);ftrash=L.filter(f=>f.deleted)}
function fSave(){store('asalat-follows-r',fRemote);store('asalat-fq',fq);store('asalat-ffin',ffin)}
function fUpsert(d){if(!d||!d.id)return;const i=fRemote.findIndex(x=>x.id===d.id);if(i>=0){if((fRemote[i].rev||0)>(d.rev||0))return;fRemote[i]=d}else fRemote.unshift(d)}
const fRenderViews=['notes','follows','follow','order','home','more','orders','trash','stats','creq'];
function fRender(){if(view==='att'){attRender();return}if(fRenderViews.includes(view)&&!document.querySelector('#v6dlg:not([hidden])')&&![...document.querySelectorAll('audio,video')].some(m=>!m.paused)&&!(view==='follow'&&document.activeElement&&document.activeElement.matches('textarea,input'))&&!rec)render(true);updMoreBadge()}
function fCall(fn,args,fid,local,extra){/* a double tap sends one call */const fk=fn+fid+JSON.stringify(args||{})+JSON.stringify(extra&&extra.media?extra.media.map(m=>m.id):'');if(fCall.last&&fCall.last.k===fk&&Date.now()-fCall.last.t<800)return;fCall.last={k:fk,t:Date.now()};
 const e={eid:'e'+Date.now().toString(36)+rid(6),fn,args:args||{},fid,local,at:Date.now(),...(extra||{})};if(fn==='follow_act'||'p_eid' in e.args)e.args.p_eid=e.eid;fq.push(e);fSave();fRebuild();fRender();fFlush();return e}
const fErr=e=>{const m=(e&&e.message)||'';return /step_locked/.test(m)?'المنتج مُسلَّم أو موقوف: المراحل مقفلة':/earlier_group/.test(m)?'أنهِ مراحل المجموعة السابقة أولاً':/not_yours/.test(m)?'لا يمكنك إلغاء مرحلة أبلغ بها عامل آخر':/not_concerned|no_step/.test(m)?'هذه المرحلة لم تعد موجودة، أعد فتح الطلبية':/not_collector/.test(m)?'هذا العامل غير مخوّل بتحصيل المبالغ':/forbidden/.test(m)?'لا تملك صلاحية هذا الإجراء':/bad_step/.test(m)?'لا يمكن الانتقال إلى هذه المرحلة الآن':/no_order/.test(m)?'الطلبية غير موجودة':/locked/.test(m)?'المحادثة مقفلة: الطلبية مُسلَّمة':/no_dept/.test(m)?'لم يُحدَّد قسمك. اطلب من المدير تحديده.':/no_item/.test(m)?'المنتج غير موجود في الطلبية':/not_found/.test(m)?'المتابعة غير موجودة':/empty/.test(m)?'اكتب ملاحظة أو أضف ملفاً':'تعذّر تنفيذ العملية على الخادم'};
async function fFlush(){if(fFlush.busy||!navigator.onLine||!window.AUTH||!AUTH.sb||!AUTH.active()||AUTH.offline)return;fFlush.busy=1;let changed=false;
 try{while(fq.length){const e=fq[0];
   if(e.fn==='_cmedia'){/* a chat photo / recording: upload first, then send the message */
    try{for(const m of e.media){if(mDone(m))continue;const b=mediaMem[m.id]||await IDB.get(m.id);if(!b){m.fail='lost';continue}await mUpload(m,b,{prefix:'f'},()=>store('asalat-fq',fq))}}catch(x){break}
    const m=e.media[0];if(!m||!mDone(m)){fq.shift();changed=true;toast('تعذّر رفع الملف');continue}
    e.fn='chat_send';e.args={...e.chat,p_kind:m.kind,p_text:'',p_media:{id:m.id,kind:m.kind,type:m.type,name:m.name,size:m.size,dur:m.dur||0,ts:m.ts,parts:m.parts}};store('asalat-fq',fq)}
   if(e.fn==='_media'){/* photos and recordings: upload first, then attach them with a note */
    try{for(const m of e.media){if(mDone(m))continue;const b=mediaMem[m.id]||await IDB.get(m.id);if(!b){m.fail='lost';continue}await mUpload(m,b,{prefix:'f'},()=>store('asalat-fq',fq))}}catch(x){break}
    e.fn='follow_act';e.args={p_id:e.fid,p_act:'note',p_to:null,p_note:e.note||'',p_media:e.media.filter(mDone).map(m=>({id:m.id,kind:m.kind,type:m.type,name:m.name,size:m.size,dur:m.dur||0,ts:m.ts,parts:m.parts})),p_eid:e.eid};store('asalat-fq',fq)}
   if(e.fn==='_amedia'){/* «الحضور»: the photos / recordings of an objection, then the objection itself */
    try{for(const m of e.media){if(mDone(m))continue;const b=mediaMem[m.id]||await IDB.get(m.id);if(!b){m.fail='lost';continue}await mUpload(m,b,{prefix:'f'},()=>store('asalat-fq',fq))}}catch(x){break}
    e.fn='att_answer';e.args={...e.ans,p_media:e.media.filter(mDone).map(m=>({id:m.id,kind:m.kind,type:m.type,name:m.name,size:m.size,dur:m.dur||0,ts:m.ts,parts:m.parts})),p_eid:e.eid};store('asalat-fq',fq)}
   let r;try{r=await AUTH.sb.rpc(e.fn,e.args)}catch(x){break}
   if(r.error){if(/fetch|network|offline|Failed/i.test(r.error.message||''))break;fq.shift();changed=true;toast(/^att_/.test(e.fn)?attErr(r.error):fErr(r.error));continue}
   const d=r.data||{};changed=true;
   if(d.conflict){fUpsert(d.data);fSave();fRebuild();fRender();const mine=await askDlg({title:'تعارض في تعديل متابعة',msg:`عُدّلت المتابعة ${fNo(d.data)} من جهاز آخر بعد أن بدأت تعديلها. أي نسخة تعتمد؟`,ok:'اعتماد نسختي',cancel:'اعتماد النسخة الأخرى'});
    if(mine){e.args.p_rev=d.data.rev||0;store('asalat-fq',fq);continue}fq.shift();toast('تم اعتماد النسخة الأخرى');fSave();continue}
   fq.shift();
   if(e.fn==='follow_purge'){fRemote=fRemote.filter(x=>x.id!==e.fid);delete ffin[e.fid];(d.media||[]).forEach(m=>dropMedia(m))}
   else if(d.att)attUpsert(d.att);
   else if(d.data)fUpsert(d.data);
   if(e.fn==='follow_save'&&e.args.p_fin)ffin[e.fid]=e.args.p_fin;fSave()}}
 finally{fFlush.busy=0;if(changed){fSave();fRebuild();fRender()}}}
addEventListener('online',()=>setTimeout(fFlush,800));setInterval(()=>{if(fq.length)fFlush()},20000);
fRebuild();

/* ---------- live data ---------- */
let IREP=load('asalat-ireps',{});
const myDept=()=>((staff.workers||[]).find(w=>w.id===fMe())||{}).dept||'';
const irepOf=(o,it)=>((IREP[o.id]||{}).items||{})[itemUid(it)]||{};
const irepPending=(o,it)=>fq.some(e=>e.fn==='item_done'&&e.args.p_order===o.id&&e.args.p_item===itemUid(it));
function subFollows(){if(!DB||subFollows.on||!window.AUTH||!AUTH.active())return;subFollows.on=1;
 try{DB.collection('ireps').onSnapshot(s=>{IREP={};s.docs.forEach(d=>{const x=d.data();if(x&&x.id)IREP[x.id]=x});store('asalat-ireps',IREP);if(view==='order')render(true)},()=>{})}catch(e){}
 try{DB.collection('follows').onSnapshot(s=>{fRemote=s.docs.map(d=>d.data()).filter(f=>f&&f.id);fReady=true;fSave();fRebuild();fRender()},()=>{})}catch(e){}
 /* money: the manager sees all; a delivery person sees the fee he must collect (database rule) */
 try{DB.collection('follow_fin').onSnapshot(s=>{ffin={};s.docs.forEach(d=>{const x=d.data();if(x&&x.id)ffin[x.id]=x});fSave();if(['follow','stats'].includes(view))fRender()},()=>{})}catch(e){}
 try{DB.collection('fnotes').onSnapshot(s=>{const prev=new Set(fnotes.map(n=>n.id)),first=!subFollows.notesLoaded;subFollows.notesLoaded=1;
  const all=s.docs.map(d=>({...d.data(),id:d.id})).filter(n=>n&&n.k);CNOTES=all.filter(n=>n.k==='chat'&&!CN_GONE.has(n.oid+'|'+n.at)).sort((a,b)=>b.at-a.at);store('asalat-cnotes',CNOTES);/* 25/12: a client's question is on its order, not in the bell */fnotes=all.filter(n=>n.k!=='chat'&&n.k!=='cask'&&!(n.exp&&n.exp<Date.now())).sort((a,b)=>b.at-a.at);store('asalat-fnotes',fnotes);setTimeout(rcHere,800);
  const fresh=fnotes.filter(n=>!prev.has(n.id)&&!n.read);if(!first&&fresh.length&&(settings.notif||{}).follow!==false)toast((NK[fresh[0].k]||'إشعار جديد')+(ntWhat(fresh[0])?' · '+ntWhat(fresh[0]):''));ntBadge();if(['notes','follows','home'].includes(view))fRender()},()=>{})}catch(e){}
 fFlush()}
/* late follow-ups: checked once a day by the database (push.sql, follow_late_scan) */
/* 13/12: the «المتابعات» tab counts only the follow-up notifications (chat and the others stay on the bell) */
const F_NK=new Set(['creq','cask','cfee','cfeex','assign','edit','reply','note','problem','postpone','done','ready','delivered','proposed','reopen','late','collect','collected','payok','debt']);
const fUnseen=()=>fnotes.filter(n=>!n.read&&F_NK.has(n.k)&&!NT_DEL.has(n.id)).length;
const updMoreBadge=()=>ntBadge();
if(window.AUTH&&AUTH.ready)AUTH.ready.then(()=>{const go=()=>{if(DB&&AUTH.active())subFollows();else setTimeout(go,700)};go()});

/* ---------- pieces of the interface ---------- */
const fStChip=f=>`<span class="stc ${f.status==='closed'?'ok':['canceled','paused'].includes(f.status)?'cx':f.status==='new'?'dr':'fs'}">${FSN[f.status]||f.status}</span>`;
function fThumb(f){const im=(f.media||[]).find(m=>m.kind==='image');return im?`<span class="fth"><img data-msrc="${im.id}" alt=""></span>`:`<span class="ic"><i data-lucide="${(FTM[f.type]||FTM.other)[2]}"></i></span>`}
function fCard(f,opt={}){const c=fCardIn(f,opt);if(!fMgr()||f.deleted||opt.noSwipe)return c;const cx=f.status==='canceled';
 return `<div class="sw${cx?' one':''}" data-sw="f${f.id}"><div class="acts">${cx?'':`<button class="a-can" data-fswc="${f.id}"><i data-lucide="ban"></i>إلغاء</button>`}<button class="a-del" data-fswd="${f.id}"><i data-lucide="trash-2"></i>حذف</button></div>${c}</div>`}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-fswc],[data-fswd]');if(!b)return;e.stopPropagation();const id=b.dataset.fswc||b.dataset.fswd,f=follows.find(x=>x.id===id);if(!f)return;
 if(b.dataset.fswc){if(await askDlg({title:'إلغاء المتابعة؟',msg:`${fNo(f)} · ${f.title||''}`,ok:'إلغاء المتابعة',danger:1}))fCall('follow_act',{p_id:f.id,p_act:'cancel',p_to:null,p_note:'',p_media:null},f.id);return}
 if(await askDlg({title:'حذف المتابعة؟',msg:'تنتقل إلى سلة المحذوفات ويمكن استرجاعها.',ok:'حذف',danger:1}))fCall('follow_delete',{p_id:f.id},f.id)},true);
/* 21/12 (model أ): the type's icon, the type (or the title of «أخرى» / an older follow-up) with the state beside it,
   the number · order · client under it, and the amount for the manager */
/* 29/12 (his remark): what a worker recorded himself is in his list from the first moment, and says it waits for the manager */
const fWaitChip=f=>`<span class="stc hot fwt">${fMgr()?'تنتظر موافقتك':'في انتظار موافقة المدير'}</span>`;
function fCardIn(f,opt={}){const t=FTM[f.type]||FTM.other,fin=ffin[f.id],amt=fMgr()&&fin&&fin.paid&&+fin.amount>0?+fin.amount:0;
 return `<div class="item fcard fca${fLate(f)?' late':''}${f.urgent?' urg':''}" data-fopen="${f.id}" role="button" tabindex="0"><span class="fcaic"><i data-lucide="${t[2]}"></i></span><div class="grow">
 <div class="fcah"><b>${esc(f.title||t[1])}</b>${f.proposed&&!f.deleted&&FOPEN(f.status)?fWaitChip(f):fStChip(f)}</div>
 <span class="ono">${[fNo(f),opt.noOrder?'':[fONo(f),fClient(f)].filter(Boolean).map(esc).join(' ')].filter(Boolean).join(' · ')}</span>
 ${amt?`<span class="ftags"><span class="stc cx"><i data-lucide="banknote"></i>${amt} درهم${fFeeOpen(f)?' · لم يُدفع':''}</span></span>`:''}</div></div>`}

/* home: a short line, only when something is open (MG18) */
function fMoneyLeft(){return follows.filter(f=>!f.deleted&&f.status!=='canceled'&&(fFeeOpen(f)||fDebt(f))).reduce((s,f)=>s+fLeft(fFee(f)),0)}
function hSum(){const n=k=>orders.filter(o=>ostOf(o)===k).length,late=follows.filter(f=>!f.deleted&&fLate(f)).length,m=fMoneyLeft();
 /* 22/12 (chosen on the model): no icons, the number first; the late card turns brick only when something is late */
 const c=(k,t,v,cls='')=>`<button class="hsc${cls}" data-hsum="${k}"><b>${v}</b><span class="hsl">${t}</span></button>`;
 return `<div class="hsum">${c('new','في انتظار التنفيذ',n('new'))}${c('ready','جاهزة للتوصيل',n('ready'))}${c('late','متابعات متأخرة',late,late?' bad':'')}${c('money','مبالغ لم تُحصَّل',m?`${Math.round(m).toLocaleString('en-US')} <small>درهم</small>`:'0',m?' sum':'')}</div>`}
function fHomeLine(){const op=follows.filter(f=>FOPEN(f.status)),late=op.filter(fLate).length;if(!op.length)return'';
 return `<button class="dcard" data-view="follows"><span class="ic"><i data-lucide="list-checks"></i></span><span class="grow"><b>المتابعات</b><small><span class="cnt">${op.length}</span> <span>مفتوحة</span>${late?` · <span class="hot">${late} متأخرة</span>`:''}${op.filter(f=>f.urgent).length?` · ${op.filter(f=>f.urgent).length} مستعجلة`:''}</small></span><i data-lucide="chevron-left"></i></button>`}
/* order page: «المتابعات» tab = manual follow-ups + automatic missing information (unchanged) */
function fTab(o,miss){const L=fFor(o).sort((a,b)=>(FOPEN(b.status)-FOPEN(a.status))||(b.no||0)-(a.no||0)),open=L.filter(f=>FOPEN(f.status)),done=L.filter(f=>!FOPEN(f.status));
 const canAdd=o.status==='saved'&&(fMgr()||AUTH.active());
 return `<div class="sechead" style="margin-top:4px"><h3>المتابعات</h3>${canAdd?`<button class="btn main" data-fadd="${o.id}"><i data-lucide="plus"></i>${fMgr()?'إضافة متابعة':'تسجيل متابعة'}</button>`:''}</div>
 ${canAdd&&fMgr()?`<button class="btn" data-fcoll="${o.id}" style="width:100%;margin-bottom:8px"><i data-lucide="banknote"></i>إضافة مبلغ للتحصيل</button>`:''}
 ${o.status!=='saved'?'<p class="note">تُضاف المتابعات بعد تسجيل الطلبية.</p>':''}
 ${open.map(f=>fCard(f,{noOrder:1})).join('')||(o.status==='saved'?'<div class="empty">لا توجد متابعات مفتوحة لهذه الطلبية.</div>':'')}
 ${done.length?`<button class="btn" data-fdone style="width:100%;margin-top:8px"><i data-lucide="${FD.done?'eye-off':'eye'}"></i>${FD.done?'إخفاء':'إظهار'} المتابعات المكتملة والملغية (${done.length})</button>${FD.done?done.map(f=>fCard(f,{noOrder:1,noSteps:1})).join(''):''}`:''}
 ${miss.length?`<h3 style="margin-top:18px">النواقص التلقائية</h3>${dtMiss(o,miss)}`:''}`}

/* ---------- general management page (MG01–MG17) ---------- */
const FCH=[['open','المفتوحة'],['late','المتأخرة'],['urgent','المستعجلة'],['doing','قيد التنفيذ'],['ready','جاهزة للتوصيل'],['closed','المكتملة'],['all','الكل']];
const FPER=[['all','كل الفترات'],['7','آخر 7 أيام'],['30','آخر 30 يوماً'],['90','آخر 3 أشهر'],['365','آخر سنة']];
function fList(){const q=FF.q.trim().toLowerCase(),per=FF.per==='all'?0:Date.now()-(+FF.per)*864e5;
 let L=follows.filter(f=>{if(FF.chip==='open'&&!FOPEN(f.status))return false;if(FF.chip==='money'&&!(f.status!=='canceled'&&(fFeeOpen(f)||fDebt(f))))return false;if(FF.chip==='late'&&!fLate(f))return false;if(FF.chip==='urgent'&&!(f.urgent&&FOPEN(f.status)))return false;
  if(FF.chip==='doing'&&f.status!=='doing')return false;if(FF.chip==='ready'&&f.status!=='ready')return false;if(FF.chip==='closed'&&f.status!=='closed')return false;
  if(FF.dept&&f.dept!==FF.dept)return false;if(FF.worker&&f.worker!==FF.worker&&f.deliver!==FF.worker)return false;if(FF.st&&f.status!==FF.st)return false;if(FF.type&&f.type!==FF.type)return false;if(per&&(f.created||0)<per)return false;
  if(q){const s=[fNo(f),String(f.no||''),fONo(f).replace(/[⁦⁩]/g,''),String(f.ono||''),fClient(f),f.title,f.desc,(FTM[f.type]||[])[1]].join(' ').toLowerCase();if(!s.includes(q))return false}return true});
 const pr=f=>(fLate(f)?0:2)+(f.urgent?0:1);
 L.sort(FF.sort==='due'?(a,b)=>(fDue(a)||9e15)-(fDue(b)||9e15):FF.sort==='upd'?(a,b)=>(b.updated||0)-(a.updated||0):(a,b)=>pr(a)-pr(b)||(fDue(a)||9e15)-(fDue(b)||9e15)||(b.updated||0)-(a.updated||0));return L}
function vFollows(){if(fMgr()&&CRV.tab==='c')return crList();const L=fList(),M=fMgr(),fOn=FF.dept||FF.worker||FF.st||FF.type||FF.per!=='all'||FF.sort!=='pri';
 const sel=(k,lab,opts)=>`<label class="lbl">${lab}</label><select data-ffl="${k}"><option value="">الكل</option>${opts.map(([v,t])=>`<option value="${esc(v)}"${FF[k]===v?' selected':''}>${esc(t)}</option>`).join('')}</select>`;
 return `<h2 style="margin-top:10px">المتابعات</h2>${crTabs()}${M?'':'<p class="note">المتابعات المسندة إليك وإلى قسمك.</p>'}
 <div class="srow" style="margin-top:10px;flex-wrap:nowrap"><input data-fq type="search" value="${esc(FF.q)}" placeholder="بحث: زبون، رقم طلبية، رقم أو عنوان متابعة" aria-label="بحث في المتابعات" style="flex:1">
 <div class="dd"><button class="btn" style="width:52px;padding:0;position:relative" data-ffm aria-label="التصفية والترتيب" aria-expanded="${FF.menu==='more'}"><i data-lucide="ellipsis-vertical"></i>${fOn?'<span class="fdot"></span>':''}</button>
 ${FF.menu==='more'?`<div class="ddm" style="inset-inline-start:auto;inset-inline-end:0;max-height:70vh;overflow:auto;min-width:260px;padding:10px">
  ${M?sel('dept','القسم',staff.depts.map(d=>[d.id,d.name]))+sel('worker','العامل',staff.workers.map(w=>[w.id,w.name])):''}${sel('st','الحالة',FS)}${sel('type','نوع المتابعة',FT.map(t=>[t[0],t[1]]))}
  <label class="lbl">الفترة</label><select data-ffl="per">${FPER.map(([v,t])=>`<option value="${v}"${FF.per===v?' selected':''}>${t}</option>`).join('')}</select>
  <label class="lbl">الترتيب</label><select data-ffl="sort">${[['pri','الأولوية'],['due','موعد الإنجاز'],['upd','آخر تعديل']].map(([v,t])=>`<option value="${v}"${FF.sort===v?' selected':''}>${t}</option>`).join('')}</select>
  ${fOn?'<button class="btn" data-ffreset style="width:100%;margin-top:10px">مسح التصفية</button>':''}</div>`:''}</div></div>
 <div class="filt">${FCH.map(([k,t])=>{const c=k==='late'?follows.filter(fLate).length:k==='open'?follows.filter(f=>FOPEN(f.status)).length:0;return `<button class="pill${FF.chip===k?' on':''}" data-fch="${k}">${t}${c?` <span class="cnt">${c}</span>`:''}</button>`}).join('')}</div>
 <p class="note" style="margin-top:8px">${L.length} <span>متابعة</span>${!fReady&&!follows.length?' · جارٍ التحميل…':''}</p>
 ${L.length&&fabCanFollow()?`<div class="fabmid">${fabAddBtn()}</div>`:''}
 ${L.map(f=>fCard(f)).join('')||`<div class="empty">${follows.length?'لا توجد نتائج.':M?'لا توجد متابعات بعد.':'لا توجد متابعات مسندة إليك.'}${fabCanFollow()?`<div class="fabmid">${fabAddBtn()}</div>`:''}</div>`}`}

/* ---------- one follow-up (detail) ---------- */
function fRow(l,v){return v?`<div class="frow"><span>${l}</span><b>${v}</b></div>`:''}
function fMediaHtml(ms){if(!ms||!ms.length)return'';return `<div class="fmedia">${ms.map(m=>m.kind==='image'?`<a class="fimg" data-fimg="${m.id}"><img data-msrc="${m.id}" alt=""></a>`:m.kind==='audio'?`<div class="faud"><i data-lucide="mic"></i><audio controls preload="none" data-msrc="${m.id}"></audio><small data-mst="${m.id}">${mDone(m)?fmtDur(m.dur):'بانتظار الرفع'}</small></div>`:`<video controls playsinline preload="metadata" data-msrc="${m.id}"></video>`).join('')}</div>`}
function vFollow(){const f=follows.find(x=>x.id===curFollow)||ftrash.find(x=>x.id===curFollow);if(!f)return `${back('follows','المتابعات')}<div class="empty">المتابعة غير موجودة أو لم تعد مسندة إليك.</div>`;
 const M=fMgr(),o=fOrder(f),x=fItem(f),fin=ffin[f.id],steps=fSteps(f),mine=M||fMine(f)||f.by===(AUTH.user&&AUTH.user.id),late=fLate(f),on=rec&&rec.tgt==='F:'+f.id,t=FTM[f.type]||FTM.other;
 const menu=M?[['edit','pencil','تعديل'],...(f.status==='paused'?[['resume','play','استئناف']]:FOPEN(f.status)?[['pause','pause','إيقاف مؤقت']]:[]),...(fNext(f,'reopen')?[['reopen','rotate-ccw','إعادة فتح']]:[]),...(f.status!=='canceled'?[['cancel','ban','إلغاء المتابعة']]:[]),...(f.status!=='closed'?[['close','circle-check','إغلاق نهائي']]:[]),['set','list','تغيير الحالة'],['pdf','smartphone','ورقة للهاتف (واتساب)'],['pdf4','printer','ورقة للطباعة A4'],['del','trash-2','حذف']]:[];
 return `<div class="srow" style="justify-content:space-between"><button class="nav prev" data-fback><i data-lucide="chevron-right"></i>${FD.from==='order'?'الطلبية':'المتابعات'}</button>
 ${menu.length?`<span class="dd"><button class="kebab" data-fmenu aria-label="خيارات المتابعة" aria-expanded="${FD.menu}"><i data-lucide="more-vertical"></i></button>${FD.menu?`<div class="ddm">${menu.map(([k,ic,n])=>`<button data-fm="${k}"><i data-lucide="${ic}"></i>${n}</button>`).join('')}</div>`:''}</span>`:''}</div>
 <div class="dthead"><h2><span class="dtno">${fNo(f)}</span> ${esc(f.title||t[1])}</h2>${f.title&&f.title!==t[1]?`<small>${t[1]}</small>`:''}
 <div class="dtst">${fStChip(f)}${f.urgent?'<span class="stc hot">مستعجلة</span>':''}${late?'<span class="stc late">متأخرة</span>':''}${fFeeOpen(f)&&(fMgr()||fCollector(f))?'<span class="stc hot">مبلغ للتحصيل</span>':''}${fDebt(f)&&(fMgr()||fCollector(f))?'<span class="stc hot">دين</span>':''}${f.proposed&&FOPEN(f.status)?fWaitChip(f):''}${f._pend?'<span class="dtsync wait"><i data-lucide="cloud-upload"></i>بانتظار المزامنة</span>':''}${f.deleted?'<span class="stc cx">في سلة المحذوفات</span>':''}</div></div>${rcHtml('fid',f.id)}
 ${(()=>{const B=[...(f.deleted?[]:steps.map(a=>`<button class="btn main" data-fact="${f.id}:${a}">${FSTEP[a]}</button>`))];return B.length?`<div class="row">${B.join('')}</div>`:''})()}
 ${M&&f.proposed&&!f.deleted&&FOPEN(f.status)?fAprBox(f):''}
 ${!M&&f.proposed&&FOPEN(f.status)?'<p class="note">سجّلتَ هذه المتابعة. تنتظر موافقة المدير قبل التنفيذ.</p>':''}
 ${fFeeBox(f)}
 
 <div class="side">${fRow('الطلبية',o?`<button class="lnk" data-fgo="${o.id}">${esc(fONo(f))} · ${esc(fClient(f))}</button>`:esc(fONo(f)+' '+fClient(f)))}

 ${fRow('يحتاج',[f.make!==false?'تصنيع أو إصلاح':'',f.deliverNeed?'توصيل':'',f.retNeed?'استرجاع قطعة':''].filter(Boolean).join(' · '))}
 ${M&&fin?fRow('الدفع',fin.paid?`مقابل رسوم${fin.amount!=null&&fin.amount!==''?' · '+esc(fin.amount)+' درهم':''} · ${fPayName(fin)}`:'مجانية'):''}
 </div>
 ${f.desc?`<h3 style="margin-top:14px">العمل المطلوب والتعليمات</h3><p class="fpre">${esc(f.desc)}</p>`:''}
 ${f.specs?`<h3 style="margin-top:14px">المقاسات والمواصفات</h3><p class="fpre">${esc(f.specs)}</p>`:''}
 ${(f.media||[]).length?`<h3 style="margin-top:14px">الصور والتسجيلات</h3>${fMediaHtml(f.media)}`:''}
 ${FD.pdf&&FD.pdf.id===f.id?`<div class="side" style="margin-top:14px"><h3>ورقة المتابعة</h3><p class="note">${esc(FD.pdf.name)} · ${FD.pdf.pages} ${FD.pdf.pages>1?'صفحات':'صفحة'}</p><div class="row"><button class="btn main" data-fpdfshare><i data-lucide="share-2"></i>مشاركة (واتساب)</button><button class="btn" data-fpdfx>إغلاق</button></div></div>`:''}
 ${M?`<h3 style="margin-top:14px">السجل</h3><div class="fhist">${(f.hist||[]).slice().reverse().map(h=>`<div class="fh"><b>${h.k==='st'?(h.from?`${FSN[h.from]||h.from} ← `:'')+(FSN[h.to]||h.to):h.k==='collected'?'تم تحصيل المبلغ':h.k==='pay'?(h.to==='got'?'تسجيل المبلغ المحصّل':h.to==='recv'?'استلام المبلغ من العامل':'الدفع: '+(FPAYN[h.to]||'')):h.k==='problem'?'مشكلة':h.k==='postpone'?'طلب تأجيل':h.k==='worker'?'تغيير العامل: '+esc(wName(h.to)||'—'):'ملاحظة'}</b>${h.note?`<span>${esc(h.note)}</span>`:''}${(h.media||[]).length?`<span><i data-lucide="paperclip"></i> ${h.media.length}</span>`:''}<small>${esc(h.name||'')} · ${fmtDay(h.at)} ${h.at?new Date(h.at).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}):''}${h.pend?' · بانتظار المزامنة':''}</small></div>`).join('')||'<p class="note">لا يوجد سجل بعد.</p>'}</div>`:''}
 <div class="fbot"><div class="row"><button class="btn" data-fm="pdf"><i data-lucide="file-text"></i>ورقة المتابعة</button>${M&&f.status!=='canceled'&&!f.deleted?`<button class="btn fcx" data-fswc="${f.id}"><i data-lucide="ban"></i>إلغاء المتابعة</button>`:''}</div></div>`}

/* fee to collect before delivery: the delivery person sees the amount; the manager sets the payment */
function fFeeBox(f){const x=fFee(f);if(!x||f.deleted)return'';const dh=v=>`${esc(v)} درهم`,amt=+x.amount||0,got=+x.got||0,left=fLeft(x);
 if(fMgr()){const who=wName(f.deliver||f.worker),out=[];
  if(fFeeOpen(f))out.push(`<div class="warn fee"><b>المبلغ لم يُدفع بالكامل · ${dh(amt)}</b>${got?`<p class="note">وصل منه: ${dh(got)} · الباقي: ${dh(left)}</p>`:''}<p class="note">لا يمكن تأكيد التسليم قبل الدفع الكامل أو موافقتك.</p>
   <label class="lbl" for="fe_got">المبلغ المحصّل فعلاً</label><div class="row"><input id="fe_got" type="number" inputmode="decimal" min="0" max="${amt}" value="${got||''}"><button class="btn" data-fpay="got">حفظ المبلغ</button></div>
   <div class="row"><button class="btn main" data-fpay="paid">تم الدفع</button><button class="btn" data-fpay="approved">موافقة على التسليم دون دفع${got?' الباقي':''}</button></div></div>`);
  if(fDebt(f))out.push(`<div class="warn fee"><b>دين على ${esc(who||'العامل')} · الباقي ${dh(left)}</b><p class="note">يصلك تنبيه يومي حتى يتم التحصيل.</p>
   <label class="lbl" for="fe_got">المبلغ المحصّل فعلاً</label><div class="row"><input id="fe_got" type="number" inputmode="decimal" min="0" max="${amt}" value="${got||''}"><button class="btn" data-fpay="got">حفظ المبلغ</button></div>
   <div class="row"><button class="btn main" data-fpay="paid">تم الدفع</button></div></div>`);
  if(x.collectedBy&&got>0&&['collected','approved'].includes(x.pstat)&&!x.recv)out.push(`<div class="warn fee"><b>المبلغ عند ${esc(x.collectedBy)} · ${dh(got)}</b><div class="row"><button class="btn main" data-fpay="recv">استلمت المبلغ من العامل</button></div></div>`);
  return out.join('')}
 if(!fCollector(f))return'';
 if(fFeeOpen(f))return`<div class="warn fee"><b>حصّل ${dh(left)} قبل التسليم</b><p class="note">اضغط «تم التحصيل» بعد استلام المبلغ كاملاً من الزبون، ثم «تم التسليم». إذا دفع الزبون جزءاً فقط، أبلغ المدير.</p></div>`;
 if(fDebt(f))return`<div class="warn fee"><b>باقي ${dh(left)} لم يُحصَّل من الزبون</b><p class="note">بعد تحصيله اضغط «تم التحصيل».</p></div>`;
 return`<p class="note fee-ok">${esc(fPayName(x))}</p>`}
/* ---------- the form: quick, for the phone; extra fields follow the type ---------- */
function fNew(oid,itemUidV){const o=orders.find(x=>x.id===oid);if(!o)return;let iidx=null,iu=null,inm='';
 if(itemUidV){iidx=o.items.findIndex(it=>itemUid(it)===itemUidV);if(iidx>=0){iu=itemUidV;inm=`${iidx+1}. ${itemTitle(o.items[iidx])}`;if(fMgr()&&!o.items[iidx].uid)saveOrderObj(o)}else iidx=null}
 FE={isNew:true,f:{id:'f'+Date.now().toString(36)+rid(8),order:oid,item:iu,iidx,iname:inm,type:'',title:'',desc:'',qty:1,specs:'',dept:'',worker:'',deliver:'',due:'',urgent:false,make:true,deliverNeed:false,retNeed:false,status:'wait'},fin:{paid:false,amount:''},files:[],more:false};
 FD.from='order';view='fedit';render()}
/* 12/12: a follow-up on the client only (an old order not in the app) */
function fNewNoOrder(G){FE={isNew:true,f:{id:'f'+Date.now().toString(36)+rid(8),order:'',client:G.client,cid:G.cid||'',item:null,iidx:null,iname:'',type:'',title:'',desc:'',qty:1,specs:'',dept:'',worker:'',deliver:'',due:'',urgent:false,make:true,deliverNeed:false,retNeed:false,status:'wait'},fin:{paid:false,amount:''},files:[],more:false};FD.from='list';FD.oid=null;view='fedit';render()}
/* 12/12: «أين القطعة؟» — the pieces of the salon on its plan; a tap picks one (it shows in black on the follow-up sheet) */
function fePieces(it){const seen=new Set();return lblPieces(it).filter(p=>p.reg&&p.g!=='p').filter(p=>{const k=p.name;if(seen.has(k))return false;seen.add(k);return true})}
function fePlanSvg(it,sel){const{d,L,F}=frames(it),at=(k,p,q)=>{const f=F[k];return[f.o[0]+f.u[0]*p+f.n[0]*q,f.o[1]+f.u[1]*p+f.n[1]*q]},quad=(k,a,b,q0,q1)=>[at(k,a,q0),at(k,b,q0),at(k,b,q1),at(k,a,q1)];
 const PS=fePieces(it),Q=sidesOf(it).filter(k=>F[k]&&L(k)).map(k=>quad(k,0,L(k),0,d)),H=PS.map(p=>p.reg.map(r=>quad(r.k,r.a,r.b,r.q0,r.q1)));
 const all=[...Q,...H.flat()].flat();if(!all.length)return'';const x0=Math.min(...all.map(p=>p[0])),x1=Math.max(...all.map(p=>p[0])),y0=Math.min(...all.map(p=>p[1])),y1=Math.max(...all.map(p=>p[1])),W=320,s=Math.min((W-20)/((x1-x0)||1),220/((y1-y0)||1)),Hh=(y1-y0)*s+20,T=p=>`${(10+(p[0]-x0)*s).toFixed(1)},${(10+(p[1]-y0)*s).toFixed(1)}`;
 return `<svg class="fepl" viewBox="0 0 ${W} ${Hh.toFixed(0)}" width="100%">${Q.map(q=>`<polygon points="${q.map(T).join(' ')}" fill="#e6e2d8"/>`).join('')}${H.map((qs,i)=>qs.map(q=>`<polygon data-fepc="${i}" points="${q.map(T).join(' ')}" fill="${PS[i].name===sel?'#0A4040':'#c9d3d1'}" stroke="#fff" stroke-width="1.5"/>`).join('')).join('')}</svg>`}
function feItemOf(f){const o=orders.find(x=>x.id===f.order)||trash.o.find(x=>x.id===f.order);if(o&&f.item){const it=o.items.find(it=>itemUid(it)===f.item);if(it)return it}return f.snap&&f.snap.item||null}
function fEdit(f){FE={isNew:false,rev:f.rev||0,f:JSON.parse(JSON.stringify(f)),fin:{...(ffin[f.id]||{paid:false,amount:''})},files:[],more:false};view='fedit';render()}
function vFEdit(){if(!FE)return `<div class="empty">لا يوجد ما يُعدَّل.</div>`;const f=FE.f,M=fMgr(),o=orders.find(x=>x.id===f.order),t=FTM[f.type],sh=f.type&&(FE.more||M);
 const C=f.type==='collect',inp=(k,l,o2={})=>`<label class="lbl" for="fe_${k}">${l}</label><input id="fe_${k}" data-fe="${k}" data-ffree value="${esc(f[k]==null?'':f[k])}"${o2.num?' inputmode="numeric" dir="ltr"':''}${o2.type?` type="${o2.type}"`:''}${o2.ph?` placeholder="${o2.ph}"`:''}>`;
 const chk=(k,l)=>`<label class="aopt"><input type="checkbox" data-fe="${k}" data-ffree ${f[k]?'checked':''}><span><b>${l}</b></span></label>`;
 /* the responsible worker is chosen among the workers of the chosen department */
 const wsel=(k,l,dept)=>`<label class="lbl" for="fe_${k}">${l}</label><select id="fe_${k}" data-fe="${k}" data-ffree><option value="">—</option>${staff.workers.filter(w=>!dept||w.dept===dept).map(w=>`<option value="${w.id}"${f[k]===w.id?' selected':''}>${esc(w.name)}${w.dept?' · '+esc(dName(w.dept)):''}</option>`).join('')}</select>`;
 /* 21/12 (chosen on the models): the types first; a tap opens the type's own page, its fields in steps (about three).
    The fields of each type as the manager chose them; «حقول إضافية» (last step) keeps the others at hand */
 if(!f.type)return `<div class="srow"><button class="nav prev" data-fecancel><i data-lucide="chevron-right"></i>رجوع</button></div>
 <h2 style="margin-top:10px">${FE.isNew?(M?'متابعة جديدة':'تسجيل متابعة'):'تعديل المتابعة '+fNo(f)}</h2>
 <p class="note">${o?`الطلبية ${esc(oNo(o)||'')} · ${esc(dn(o.client))}`:f.client?`الزبون: ${esc(dn(f.client))} · بدون طلبية في التطبيق`:''}${M?'':' · يراجعها المدير بعد الحفظ.'}</p>
 <span class="lbl">نوع المتابعة</span><div class="ftypes">${FT.filter(t=>t[0]!=='collect'||M).map(([k,n,ic])=>`<button data-fet="${k}"><i data-lucide="${ic}"></i><span>${n}</span></button>`).join('')}</div>`;
 const RQ=f.type==='other',req=x=>x?' <span class="req">*</span>':' <small>(اختياري)</small>';
 if(o&&!f.item&&o.items.length===1&&!C&&FE.isNew)f.item=itemUid(o.items[0]);
 const cw=staff.workers.filter(w=>w.collect||w.id===f.worker);
 const R={
  title:()=>`<label class="lbl" for="fe_title">عنوان مختصر للعمل المطلوب${req(RQ)}</label><input id="fe_title" data-fe="title" data-ffree value="${esc(f.title||'')}" placeholder="${esc(t[1])}">`,
  where:()=>o?`${o.items.length>1?`<label class="lbl" for="fe_item">المنتج</label><select id="fe_item" data-fe="item" data-ffree data-feitem><option value="">الطلبية بشكل عام</option>${o.items.map((it,i)=>`<option value="${esc(itemUid(it))}"${f.item&&f.item===itemUid(it)?' selected':''}>${i+1}. ${esc(itemTitle(it))}</option>`).join('')}</select>`:''}
   ${(()=>{const it=f.item&&o.items.find(x=>itemUid(x)===f.item);if(!it||it.type!=='salon')return `<p class="note">${it?'':'اختر المنتج لتحديد القطعة على مخططه.'}</p>`;const PS=fePieces(it);if(!PS.length)return'';return `<span class="lbl">أين القطعة؟ <small>(اضغط عليها في المخطط)</small></span><div class="fepbox">${fePlanSvg(it,f.piece)}<div class="fepch">${PS.map((p,i)=>`<button data-fepc="${i}" aria-pressed="${p.name===f.piece}">${esc(p.name)}</button>`).join('')}</div><p class="note">${f.piece?'القطعة: <b>'+esc(f.piece)+'</b> · اضغطها مرة أخرى لإلغاء الاختيار':'دون اختيار: يظهر الصالون كاملاً في الورقة.'}</p></div>`})()}`
   :inp('pname','أين القطعة؟ (القطعة أو المنتج)',{ph:'مثال: مسند الصالون، خشبة الزاوية'}),
  dept:()=>M?`<label class="lbl" for="fe_dept">القسم المسؤول</label><select id="fe_dept" data-fe="dept" data-ffree><option value="">—</option>${staff.depts.map(d=>`<option value="${d.id}"${f.dept===d.id?' selected':''}>${esc(d.name)}</option>`).join('')}</select>${wsel('worker','العامل المسؤول',f.dept)}${!staff.workers.length?'<p class="note">أضف العمال وأقسامهم من الإعدادات.</p>':''}`:'',
  media:()=>FE.isNew?`<span class="lbl">الصور والتسجيلات</span><button class="btn" data-fefiles style="width:100%"><i data-lucide="camera"></i>إضافة صور أو تسجيلات${FE.files.length?` (${FE.files.length})`:''}</button><p class="note">تُرفع بعد الحفظ، ويمكن إضافة المزيد من صفحة المتابعة.</p>`:'<span class="lbl">الصور والتسجيلات</span><p class="note">تُضاف من صفحة المتابعة.</p>',
  note:()=>`<label class="lbl" for="fe_desc">ملاحظة <small>(اختياري)</small></label><textarea id="fe_desc" data-fe="desc" data-ffree rows="3">${esc(f.desc||'')}</textarea>`,
  fee:()=>`<label class="lbl" for="fe_amt">المبلغ (درهم)${req(1)}</label><input id="fe_amt" data-feamt data-ffree inputmode="decimal" dir="ltr" value="${esc(FE.fin.amount==null?'':FE.fin.amount)}">`,
  collector:()=>`<label class="lbl" for="fe_worker">المسؤول عن التحصيل</label><select id="fe_worker" data-fe="worker" data-ffree><option value="">—</option>${cw.map(w=>`<option value="${w.id}"${f.worker===w.id?' selected':''}>${esc(w.name)}</option>`).join('')}</select>${cw.length?'':'<p class="note">لا يوجد عمال مخوّلون بالتحصيل. فعّل الصلاحية من المزيد ← العمال والصلاحيات (زر النقود) ثم احفظ.</p>'}`,
  pstat:()=>`<span class="lbl">حالة الدفع</span><div class="segc">${FPAY.map(([k,n])=>`<button data-fepstat="${k}" aria-pressed="${(FE.fin.pstat||'unpaid')===k}">${n}</button>`).join('')}</div>`};
 const G=feGroups(f,M),i=FE.step=Math.min(FE.step||0,G.length-1),last=i===G.length-1;
 /* the other fields, as before, at the end — 21/12: the manager removed «حقول إضافية» (no button; kept for the tests only) */
 const more=()=>C?'':`${o&&!G.flat().includes('where')?`<label class="lbl" for="fe_item">المنتج المرتبط</label><select id="fe_item" data-fe="item" data-ffree data-feitem><option value="">الطلبية بشكل عام</option>${o.items.map((it,i)=>`<option value="${esc(itemUid(it))}"${f.item&&f.item===itemUid(it)?' selected':''}>${i+1}. ${esc(itemTitle(it))}</option>`).join('')}</select>`:''}<div class="grid2">${inp('qty','عدد القطع',{num:1})}${M?`<div><label class="lbl" for="fe_due">موعد الإنجاز (اختياري)</label><input id="fe_due" type="date" data-fe="due" data-ffree value="${esc(f.due||'')}"></div>`:''}</div>
 <label class="lbl" for="fe_specs">المقاسات والمواصفات</label><textarea id="fe_specs" data-fe="specs" data-ffree rows="3">${esc(f.specs||'')}</textarea>${f.item?'<button class="btn" data-feimp style="margin-top:6px"><i data-lucide="copy"></i>استيراد مواصفات المنتج الأصلي</button>':''}
 ${chk('urgent','مستعجلة')}<span class="lbl">ما الذي تحتاجه؟</span>${chk('make','تحتاج إلى تصنيع أو إصلاح')}${chk('deliverNeed','تحتاج إلى توصيل')}${chk('retNeed','تحتاج إلى استرجاع قطعة من الزبون')}
 ${M?`${f.deliverNeed?wsel('deliver','مسؤول التوصيل (تنتقل إليه بعد التجهيز)'):''}<span class="lbl">الدفع</span><div class="segc"><button data-fepaid="0" aria-pressed="${!FE.fin.paid}">مجانية</button><button data-fepaid="1" aria-pressed="${!!FE.fin.paid}">مقابل رسوم</button></div>${FE.fin.paid?`<label class="lbl" for="fe_amt">المبلغ (درهم)</label><input id="fe_amt" data-feamt data-ffree inputmode="decimal" dir="ltr" value="${esc(FE.fin.amount==null?'':FE.fin.amount)}"><span class="lbl">حالة الدفع</span><div class="segc">${FPAY.map(([k,n])=>`<button data-fepstat="${k}" aria-pressed="${(FE.fin.pstat||'unpaid')===k}">${n}</button>`).join('')}</div>`:''}<p class="note">المعلومات المالية يراها المدير فقط.</p>`:''}`;
 return `<div class="srow"><button class="nav prev" ${FE.isNew?'data-feback':'data-fecancel'}><i data-lucide="chevron-right"></i>${FE.isNew?'الأنواع':'رجوع'}</button></div>
 <div class="fehd"><span class="fehi"><i data-lucide="${t[2]}"></i></span><span class="grow"><b>${esc(t[1])}</b><small>${o?`الطلبية ${esc(oNo(o)||'')} · ${esc(dn(o.client))}`:f.client?esc(dn(f.client)):''}${FE.isNew?'':' · تعديل '+fNo(f)}</small></span>${FE.isNew?'<button class="fechg" data-feback>تغيير النوع</button>':''}</div>
 ${G.length>1?`<p class="note fesn">الخطوة ${i+1} من ${G.length}</p><div class="festeps">${G.map((_,j)=>`<span class="${j<=i?'on':''}"></span>`).join('')}</div>`:''}
 ${G[i].map(k=>R[k]()).join('')}${last&&!C&&FE.more?more():''}
 <div class="row fenav">${i?'<button class="btn" data-festep="-1"><i data-lucide="chevron-right"></i>السابق</button>':''}${last?'<button class="btn main" data-fesave><i data-lucide="check"></i>حفظ المتابعة</button>':'<button class="btn main" data-festep="1">التالي<i data-lucide="chevron-left"></i></button>'}</div>`}
/* the fields of each type (21/12, the manager's choice) and their steps; workers do not choose the department */
/* 21/12: no title: the type is the title (only «أخرى» keeps one, required) */
const FT_FIELDS={forgot:['dept','media','note'],missing:['dept','media','note'],addon:['media','note'],
 broken:['dept','media','note'],dims:['dept','media','note'],color:['dept','media','note'],repair:['dept','media','note'],
 replace:['dept','media','note'],install:['dept','media','note'],return:['dept','media','note'],modify:['dept','media','note'],
 other:['title','dept','media','note'],collect:['fee','collector','pstat','note']},FT_FREE=['install','return'];
function feGroups(f,M){const L=(FT_FIELDS[f.type]||FT_FIELDS.other).filter(k=>M||k!=='dept'),n=Math.ceil(L.length/3);return [L.slice(0,n),L.slice(n,2*n),L.slice(2*n)].filter(x=>x.length)}
function feRead(){document.querySelectorAll('[data-fe]').forEach(el=>{const k=el.dataset.fe;FE.f[k]=el.type==='checkbox'?el.checked:el.value});const a=document.querySelector('[data-feamt]');if(a)FE.fin.amount=a.value}
function feSave(){feRead();const f=FE.f,M=fMgr(),o=orders.find(x=>x.id===f.order);if(!f.type){toast('اختر نوع المتابعة');return}
 const toStep=k=>{const G=feGroups(f,M),j=G.findIndex(g=>g.includes(k));if(j>=0)FE.step=j;render(true)};
 if(f.type==='other'&&!String(f.title||'').trim()){toast('اكتب عنواناً مختصراً للعمل');toStep('title');return}
 if(f.type==='collect'&&!(+FE.fin.amount>0)){toast('أدخل المبلغ المطلوب تحصيله');toStep('fee');return}
 if(f.type==='collect'&&(!f.worker||!wCollects(f.worker))){toast('اختر المسؤول عن التحصيل من العمال المخوّلين');toStep('collector');return}
 if(f.type==='collect'){if(!(+FE.fin.amount>0)){toast('أدخل المبلغ المطلوب تحصيله');return}if(!f.worker||!wCollects(f.worker)){toast('اختر المسؤول عن التحصيل من العمال المخوّلين');return}Object.assign(f,{dept:(staff.workers.find(w=>w.id===f.worker)||{}).dept||'',make:false,deliverNeed:true,retNeed:false,deliver:'',item:null,qty:1});FE.fin.paid=true;if(FE.isNew)f.status='ready'}
 if(!String(f.title||'').trim()||(FE.isNew&&f.type!=='other'))f.title=FTM[f.type][1];f.qty=Math.max(1,parseInt(f.qty)||1);
 if(o&&f.item){const i=o.items.findIndex(it=>it.uid===f.item);f.iidx=i>=0?i:null;f.iname=i>=0?`${i+1}. ${itemTitle(o.items[i])}`:''}else{f.item=null;f.iidx=null;f.iname=''}
 if(!f.deliverNeed)f.deliver='';if(f.status==='new'&&(f.worker||f.dept)&&FE.isNew)f.status='wait';
 if(o&&f.item){const it=o.items.find(x=>itemUid(x)===f.item);if(it&&it.type==='salon'){const c=JSON.parse(JSON.stringify(it));delete c.media;(c.tables||[]).forEach(t=>delete t.photo);f.snap={item:c}}else f.snap=null}else if(o)f.snap=null;if(!f.piece)f.preg=null;
  const keep=['order','item','iidx','iname','type','title','desc','qty','specs','dept','worker','deliver','due','urgent','make','deliverNeed','retNeed','status','share','piece','preg','pname','snap','client','cid','creq'],data={dev:DEV};keep.forEach(k=>{if(f[k]!==undefined)data[k]=f[k]});
 if(!FE.isNew&&f.proposed&&M)data.proposed=false;
 const local={...data,id:f.id,proposed:M?(FE.isNew?false:data.proposed===false?false:f.proposed):true,updated:Date.now(),ono:o&&o.no,oclient:o?o.client:(f.client||{})};
 if(M)fCall('follow_save',{p_id:f.id,p_data:data,p_fin:{paid:!!FE.fin.paid,amount:FE.fin.paid?String(FE.fin.amount||''):'',pstat:FE.fin.paid?(FE.fin.pstat||'unpaid'):''},p_rev:FE.isNew?0:FE.rev},f.id,local);
 else fCall('follow_propose',{p_id:f.id,p_data:data},f.id,{...local,worker:fMe(),by:AUTH.user&&AUTH.user.id,status:'new'});
 if(FE.files.length)fQueueMedia(f.id,FE.files,'');const id=f.id;FE=null;curFollow=id;view='follow';render();toast(M?'تم حفظ المتابعة':'تم تسجيل المتابعة، يراجعها المدير')}
/* photos / recordings: saved on the phone first (IndexedDB), uploaded by the queue */
async function fMeta(kind,blob,name){const m={id:'m'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),kind,type:blob.type||'',name:name||blob.name||'',size:blob.size,ts:Date.now(),parts:[],dur:kind==='image'?0:await probeDur(blob,kind)};mediaMem[m.id]=blob;try{await IDB.put(m.id,blob)}catch(e){}return m}
async function fPrep(kind,blob,name){if(kind==='image'&&/^image\//.test(blob.type||'')){try{const r=await imgKeep(blob);if(r&&r.size)blob=r}catch(e){}}return fMeta(kind,blob,name)}
function fQueueMedia(fid,ms,note){fCall('_media',{},fid,null,{media:ms,note:note||''})}
async function fAddMedia(kind,blob,name,fid){if(!blob||!blob.size)return;const m=await fPrep(kind,blob,name);if(m.size>MAXMEDIA){toast('الملف أكبر من '+mb(MAXMEDIA));return}fQueueMedia(fid,[m],'');toast(kind==='audio'?'تم حفظ التسجيل الصوتي':kind==='image'?'تم حفظ الصورة':'تم حفظ الفيديو')}
function fPickFiles(cb,mode){const inp=document.createElement('input');inp.type='file';inp.style.display='none';inp.multiple=mode!=='video';inp.accept=mode==='video'?'image/*,video/*':'audio/*,video/*,image/*';if(mode==='video')inp.setAttribute('capture','environment');document.body.appendChild(inp);
 inp.onchange=async()=>{const fs=[...(inp.files||[])];inp.remove();const out=[];for(const f of fs){const k=/^image\//.test(f.type)?'image':/^audio\//.test(f.type)||/\.(m4a|mp3|aac|wav|ogg|opus|amr|caf)$/i.test(f.name)?'audio':'video';out.push(await fPrep(k,f,f.name))}cb(out)};inp.click()}

/* ---------- the follow-up sheet (PDF) — the order's manufacturing sheets are not touched ---------- */
async function fJpeg(m){const b=mediaMem[m.id]||await IDB.get(m.id)||(mDone(m)?await fetchMedia(m):null);if(!b)return null;const jb=await imgResize(b,900,.82);if(!jb)return null;
 const u=URL.createObjectURL(jb);try{const im=new Image();im.src=u;await im.decode();return{w:im.naturalWidth,h:im.naturalHeight,jpg:new Uint8Array(await jb.arrayBuffer())}}finally{URL.revokeObjectURL(u)}}
function bPhotos(P,list){const gap=10,cw=(PCW-gap)/2,out=[];for(let i=0;i<list.length;i+=2){const row=list.slice(i,i+2),hh=Math.max(...row.map(p=>Math.min(260,cw*p.h/p.w)));
  out.push({h:hh+gap,draw:(P2,pg,y)=>{row.forEach((p,j)=>{const k=P.photos.indexOf(p),w=Math.min(cw,260*p.w/p.h),h=w*p.h/p.w,x0=XR-(j+1)*cw-j*gap+(cw-w)/2,x=MIR()?PW-x0-w:x0;pg.ops.push(`q ${nf(w)} 0 0 ${nf(h)} ${nf(x)} ${nf(y-h)} cm /Ph${k} Do Q\n`)})}})}return out}
/* 12/12: the follow-up sheet, simple for the worker — what to do in big letters, the urgency, the instructions, the photos and
   the salon plan with the piece in black; two sizes: «phone» (one narrow page, read in WhatsApp) and «a4» (to print) */
async function fSheet(f,mode='phone'){const phone=mode!=='a4',P=pdfNew(),t=FTM[f.type]||FTM.other,mir=PMIR;P.photos=[];PMIR=false;let recUrl='';
 try{
 const W=phone?105*MM:PW,m=phone?14:PMG+6,R=W-m,CW=W-2*m,B=[],K=phone?1:1.45,txt=(s,sz,b,col,gap=1.35)=>{const ls=tWrap(String(s),b,sz,CW);return{h:ls.length*sz*gap+2,draw:(pg,y)=>ls.forEach((l,i)=>pText(P,pg,l,R,y-sz-i*sz*gap,{size:sz,bold:b,color:col||'#111111',align:'r'}))}},gap=h=>({h,draw:()=>{}});
 const ono=fONo(f).replace(/[⁦⁩]/g,''),d=new Date(),date=`${d.getDate()}/${d.getMonth()+1}/${d.getFullYear()}`;
 B.push({h:16,draw:(pg,y)=>{pText(P,pg,['متابعة '+fNo(f),ono,fClient(f)].filter(Boolean).join(' · '),R,y-10,{size:8.5*K,color:'#666666',align:'r'});pText(P,pg,date,m,y-10,{size:8.5*K,color:'#666666',align:'l'});pLine(pg,m,y-15,R,y-15,'#dddddd',.6)}},gap(8));
 B.push(txt(f.title||t[1],20*K,true,'#0A4040',1.25));
 const pc=f.piece||f.pname||'';if(pc||fItemName(f))B.push(txt(pc?pc:fItemName(f),11*K,false,'#444444'));
 if(f.urgent)B.push({h:24,draw:(pg,y)=>{const w=62*K;pRect(pg,R-w,y-20,w,18,{fill:'#B91C1C',r:5});pText(P,pg,'مستعجلة',R-w/2,y-14.5,{size:10*K,bold:true,color:'#FFFFFF',align:'c'})}});
 B.push(gap(6));
 if(f.desc){const ls=tWrap(String(f.desc),false,13*K,CW-16),h=ls.length*13*K*1.4+14;B.push({h:h+8,draw:(pg,y)=>{pRect(pg,m,y-h,CW,h,{fill:'#FAF3E3'});pRect(pg,R-3,y-h,3,h,{fill:'#C9A46A'});ls.forEach((l,i)=>pText(P,pg,l,R-10,y-8-13*K-i*13*K*1.4,{size:13*K,color:'#111111',align:'r'}))}})}
 if(f.specs)B.push(txt('المقاسات: '+f.specs,10.5*K,false,'#333333'),gap(4));
 const ims=[];for(const mm of(f.media||[]).filter(x=>x.kind==='image').slice(0,6)){try{const p=await fJpeg(mm);if(p)ims.push(p)}catch(e){}}
 ims.forEach(p=>{P.photos.push(p);const k=P.photos.length-1,maxH=phone?330:420,w=Math.min(CW,maxH*p.w/p.h),h=w*p.h/p.w;B.push({h:h+10,img:true,draw:(pg,y)=>pg.ops.push(`q ${nf(w)} 0 0 ${nf(h)} ${nf(m+(CW-w)/2)} ${nf(y-h)} cm /Ph${k} Do Q\n`)})});
 const it=feItemOf(f);if(it&&it.type==='salon'){const ph=phone?150:200;B.push(txt(f.preg?'مكان القطعة في الصالون':'الصالون',9.5*K,true,'#666666'),{h:ph+8,draw:(pg,y)=>lblPlan(pg,it,f.preg||[],m,y,CW,ph)})}
 const recs=(f.media||[]).filter(m=>m.kind!=='image'&&mDone(m));
 if(recs.length&&DB&&navigator.onLine&&fMgr()){let sh=f.share&&f.share.sid?f.share:{sid:rid(20),code:rid(4,'ABCDEFGHJKMNPQRSTUVWXYZ23456789')+'-'+rid(4,'ABCDEFGHJKMNPQRSTUVWXYZ23456789')};
  const pack=m=>({id:m.id,title:m.title||'',kind:m.kind,dur:m.dur||0,type:m.type||'',size:m.size||0,parts:(m.parts||[]).slice(),asset:m.asset||''});
  try{await sealShare(sh,{v:1,no:fNo(f)+' · '+fONo(f).replace(/[⁦⁩]/g,''),client:fClient(f),product:f.title||t[1],aud:dName(f.dept)||'جميع الأقسام',recs:recs.map(pack),gen:[],at:Date.now()});
   if(!f.share||f.share.sid!==sh.sid){f.share={sid:sh.sid,code:sh.code};fCall('follow_save',{p_id:f.id,p_data:{...Object.fromEntries(['order','item','iidx','iname','type','title','desc','qty','specs','dept','worker','deliver','due','urgent','make','deliverNeed','retNeed','status'].map(k=>[k,f[k]])),share:f.share,dev:DEV},p_fin:null,p_rev:f.rev||0},f.id,{share:f.share})}
   recUrl=wLink(sh)}catch(e){}}

 if(recUrl)B.push(gap(4),{h:22,draw:(pg,y)=>{const r=pText(P,pg,'سماع التسجيلات الصوتية والفيديو',R,y-14,{size:11*K,bold:true,color:'#0A4040',align:'r',link:recUrl});pLine(pg,r.x,y-16,r.x+r.w,y-16,'#0A4040',.6)}});
 const who=[wName(f.worker),dName(f.dept),f.due?'الموعد: '+fmtDay(fDue(f)):''].filter(Boolean).join(' · ');
 if(who)B.push(gap(6),{h:20,draw:(pg,y)=>{pLine(pg,m,y-3,R,y-3,'#dddddd',.6);pText(P,pg,who,R,y-15,{size:9.5*K,color:'#444444',align:'r'})}});
 if(phone){const H=B.reduce((s,b)=>s+b.h,0)+2*m;P.pw=W;P.ph=H;const pg={ops:[],links:[]};P.pages.push(pg);let y=H-m;B.forEach(b=>{b.draw(pg,y);y-=b.h})}
 else{let pg=null,y=0;const np=()=>{pg={ops:[],links:[]};P.pages.push(pg);y=PH-m};np();B.forEach(b=>{if(y-b.h<m+22&&y<PH-m-30)np();b.draw(pg,y);y-=b.h});
  P.pages.forEach((g,k)=>{pLine(g,m,m+12,R,m+12,'#dddddd',.6);pText(P,g,`صفحة ${k+1} من ${P.pages.length}`,W/2,m,{size:8.5,color:'#666666',align:'c'});pText(P,g,'متابعة '+fNo(f),R,m,{size:8.5,color:'#666666',align:'r'})})}
 const bytes=await pdfBytes(P,{title:'متابعة '+fNo(f)+' · '+fClient(f)}),nick=latin(fClient(f))||'client',onum=(fONo(f).replace(/[^\d]/g,''))||'0';
 return{bytes,pages:P.pages.length,name:`F${String(f.no||0).padStart(3,'0')}-${onum}-${nick}${phone?'':'-A4'}.pdf`}}finally{PMIR=mir}}

/* ---------- statistics (no money), trash, export ---------- */
const fk=(l,v,pre,u='')=>`<div class="kpi"><span>${l}</span><b>${v}${u?` <small>${u}</small>`:''}</b></div>`;
function fStatsHtml(){const rg=perRange(SS.per,SS.from,SS.to),L=[...follows].filter(f=>(f.created||0)>=rg[0]&&(f.created||0)<=rg[1]);if(!follows.length&&!ftrash.length)return'';
 const c=k=>L.filter(f=>f.type===k).length,dur=L.filter(f=>f.created&&(f.deliveredAt||f.doneAt)).map(f=>((f.deliveredAt||f.doneAt)-f.created)/864e5),avg=dur.length?(dur.reduce((a,b)=>a+b,0)/dur.length).toFixed(1):'—';
 const by=(key,nm)=>{const m={};L.forEach(f=>{const k=f[key]||'';m[k]=(m[k]||0)+1});return Object.entries(m).sort((a,b)=>b[1]-a[1]).map(([k,n])=>`<div class="frow"><span>${esc(nm(k)||'غير محدد')}</span><b>${n}</b></div>`).join('')};
 return `<h3 style="margin-top:18px">المتابعات</h3><p class="note">حسب تاريخ إنشاء المتابعة · لا تُحتسب كطلبيات.</p><div class="kpis">${fk('إجمالي المتابعات',L.length)}${fk('المفتوحة',L.filter(f=>FOPEN(f.status)).length)}${fk('المكتملة',L.filter(f=>f.status==='closed').length)}${fk('المتأخرة',L.filter(fLate).length)}${fk('الملغية',L.filter(f=>f.status==='canceled').length)}${fk('متوسط مدة الإنجاز',avg,null,'يوم')}
 ${fk('قطع منسية',c('forgot'))}${fk('قطع ناقصة',c('missing'))}${fk('قطع مكسورة',c('broken'))}${fk('إضافات بطلب الزبائن',c('addon'))}${fk('إصلاحات وتعديلات',c('repair')+c('modify'))}</div>
 <div class="grid2" style="margin-top:10px"><div class="side"><b>حسب القسم</b>${by('dept',dName)}</div><div class="side"><b>حسب النوع</b>${by('type',k=>(FTM[k]||[])[1])}</div></div>`}
function fTrashHtml(){if(!fMgr()||!ftrash.length)return'';return `<h3 style="margin-top:16px">المتابعات</h3>${ftrash.map(f=>`<div class="item"><span class="ic"><i data-lucide="list-checks"></i></span><div class="grow"><b>${fNo(f)} · ${esc(f.title||'')}</b><small>${esc(fONo(f))} ${esc(fClient(f))} · <span>حُذفت في</span> ${fmtDay(f.deleted)}</small></div><button class="btn" data-frestore="${f.id}"><i data-lucide="rotate-ccw"></i>استرجاع</button><button class="btn" data-fpurge="${f.id}" aria-label="حذف نهائي" style="color:#d04545"><i data-lucide="x"></i></button></div>`).join('')}`}
const FXH=['رقم المتابعة','رقم الطلبية','الزبون','النوع','العنوان','المنتج','الكمية','القسم','العامل','مسؤول التوصيل','الحالة','الأولوية','موعد الإنجاز','تاريخ الإنشاء','تاريخ الإنجاز','تاريخ التسليم','الدفع','المبلغ','حالة الدفع'];
function fTable(list,fin){return[FXH,...list.map(f=>[fNo(f),fONo(f).replace(/[⁦⁩]/g,''),fClient(f),(FTM[f.type]||FTM.other)[1],f.title||'',fItemName(f),f.qty||1,dName(f.dept),wName(f.worker),wName(f.deliver),f.deleted?'محذوفة':FSN[f.status]||'',f.urgent?'مستعجلة':'عادية',f.due||'',fmtDay(f.created),fmtDay(f.doneAt),fmtDay(f.deliveredAt),(fin[f.id]||{}).paid?'مقابل رسوم':'مجانية',(fin[f.id]||{}).amount||'',(fin[f.id]||{}).paid?fPayName(fin[f.id]):''])]}
function fSnapshot(){return{follows:JSON.parse(JSON.stringify([...follows,...ftrash].map(f=>{const c={...f};delete c._pend;return c}))),followFin:JSON.parse(JSON.stringify(ffin))}}
async function fImport(list,fin,replace){if(!fMgr()||!AUTH.sb)return 0;const r=await AUTH.sb.rpc('follow_import',{p_list:list||[],p_fin:fin||{},p_replace:!!replace});if(r.error)throw r.error;if(DB&&DB.refresh)DB.refresh();return(r.data&&r.data.count)||0}

/* ---------- events ---------- */
window.addEventListener('input',e=>{const t=e.target;if(t.matches&&t.matches('[data-fq]')){FF.q=t.value;clearTimeout(FF.t);FF.t=setTimeout(()=>{const p=t.selectionStart;render(true);const n=document.querySelector('[data-fq]');if(n){n.focus();try{n.setSelectionRange(p,p)}catch(x){}}},250)}});
window.addEventListener('input',e=>{const t=e.target;if(FE&&view==='fedit'&&t.matches&&t.matches('[data-fe],[data-feamt]'))feRead()});
window.addEventListener('change',e=>{const t=e.target;if(!t.matches)return;if(FE&&view==='fedit'&&t.matches('[data-fe],[data-feamt]')&&!t.matches('[data-fe="deliverNeed"],[data-fe="item"],[data-fe="dept"]'))feRead();if(t.matches('[data-ffl]')){FF[t.dataset.ffl]=t.value||(t.dataset.ffl==='per'?'all':t.dataset.ffl==='sort'?'pri':'');render(true)}
 else if(t.matches('[data-fe="deliverNeed"],[data-fe="item"],[data-fe="dept"]')&&FE){feRead();const w=staff.workers.find(x=>x.id===FE.f.worker);if(FE.f.dept&&w&&w.dept!==FE.f.dept)FE.f.worker='';render(true)}});
window.addEventListener('click',async e=>{const b=e.target.closest('[data-fopen],[data-fact],[data-fadd],[data-fcoll],[data-fdone],[data-fch],[data-ffm],[data-ffreset],[data-fback],[data-fmenu],[data-fm],[data-fgo],[data-fpost],[data-frec],[data-fpay],[data-fpdfshare],[data-fpdfx],[data-fet],[data-feback],[data-festep],[data-fepc],[data-fesave],[data-fecancel],[data-feimp],[data-femore],[data-fepaid],[data-fepstat],[data-fefiles],[data-frestore],[data-fpurge],[data-fimg]');
 if(!b||!b.closest('#app'))return;const d=b.dataset;
 if(d.fact!=null){e.stopPropagation();const[id,a]=d.fact.split(':'),f=follows.find(x=>x.id===id);if(!f)return;b.disabled=true;
  if(a==='delivered'&&!(await askDlg({title:'تأكيد التسليم؟',msg:`${fNo(f)} · ${f.title||''}`,ok:'تم التسليم'})))return render(true);
  fCall('follow_act',{p_id:id,p_act:a,p_to:null,p_note:'',p_media:null},id);toast(FSTEP[a]);return}
 if(d.fopen!=null){e.stopPropagation();if(!follows.some(x=>x.id===d.fopen)&&!ftrash.some(x=>x.id===d.fopen)){toast('المتابعة لم تعد متاحة');return}FD={menu:false,pdf:null,done:FD.done,from:view==='order'?'order':'follows',oid:view==='order'?curOrder:null};curFollow=d.fopen;ntRead(fnotes.filter(n=>n.fid===d.fopen).map(n=>n.id));view='follow';render();return}
 if(d.fcoll){e.stopPropagation();fNew(d.fcoll,null);FE.f.type='collect';Object.assign(FE.f,{make:false,deliverNeed:true});FE.fin={paid:true,amount:'',pstat:'unpaid'};render();return}
 if(d.fadd!=null){e.stopPropagation();const[oid,iu]=d.fadd.split(':');fNew(oid,iu||null);return}
 if(d.fdone!=null){FD.done=!FD.done;render(true);return}
 if(d.fch){FF.chip=d.fch;render(true);return}if(d.ffm!=null){e.stopPropagation();FF.menu=FF.menu==='more'?'':'more';render(true);return}
 if(d.ffreset!=null){Object.assign(FF,{dept:'',worker:'',st:'',type:'',per:'all',sort:'pri',menu:''});render(true);return}
 if(d.fback!=null){if(FD.from==='order'&&FD.oid&&orders.some(o=>o.id===FD.oid)){curOrder=FD.oid;DT.tab='miss';view='order'}else view='follows';render();return}
 if(d.fgo){goOrder(d.fgo);DT.tab='miss';render();return}
 if(d.fmenu!=null){e.stopPropagation();FD.menu=!FD.menu;render(true);return}
 if(d.fm){e.stopPropagation();FD.menu=false;const f=follows.find(x=>x.id===curFollow)||ftrash.find(x=>x.id===curFollow);if(!f)return;const k=d.fm;
  if(k==='edit'){fEdit(f);return}
  if(k==='pdf'||k==='pdf4'){if(!DL){toast('الحفظ غير متاح هنا');return}toast('جارٍ إنشاء PDF…');try{const r=await fSheet(f,k==='pdf4'?'a4':'phone');FD.pdf={id:f.id,...r};render(true)}catch(x){console.warn(x);toast('تعذّر إنشاء PDF')}return}
  if(k==='del'){if(await askDlg({title:'حذف المتابعة؟',msg:'تنتقل إلى سلة المحذوفات ويمكن استرجاعها.',ok:'حذف',danger:1})){fCall('follow_delete',{p_id:f.id},f.id);view=FD.from==='order'&&FD.oid?'order':'follows';if(view==='order'){curOrder=FD.oid;DT.tab='miss'}render()}return}
  if(k==='set'){const v=await askDlg({title:'تغيير الحالة',msg:'يمكن تجاوز المراحل غير الضرورية.',html:`<div class="chips">${FS.map(([s,n])=>`<button class="chip" data-fsetpick="${s}" aria-pressed="${f.status===s}">${n}</button>`).join('')}</div>`,ok:'إغلاق'});void v;return}
  if(['pause','resume','cancel','close','reopen'].includes(k)){if(['cancel','close'].includes(k)&&!(await askDlg({title:k==='cancel'?'إلغاء المتابعة؟':'إغلاق المتابعة نهائياً؟',msg:`${fNo(f)} · ${f.title||''}${k==='close'&&fFeeOpen(f)?` — تنبيه: المبلغ (${fFee(f).amount??''} درهم) لم يُدفع بعد`:''}`,ok:k==='cancel'?'إلغاء المتابعة':'إغلاق',danger:k==='cancel'})))return;fCall('follow_act',{p_id:f.id,p_act:k,p_to:null,p_note:'',p_media:null},f.id);return}return}
 if(d.fpost){const f=follows.find(x=>x.id===curFollow),ta=document.querySelector('[data-fnote]'),txt=(ta&&ta.value||'').trim();if(!f)return;if(!txt){toast(d.fpost==='postpone'?'اكتب سبب التأجيل':d.fpost==='problem'?'صف المشكلة':'اكتب الملاحظة');return}
  fCall('follow_act',{p_id:f.id,p_act:d.fpost,p_to:null,p_note:txt,p_media:null},f.id);toast(d.fpost==='postpone'?'أُرسل طلب التأجيل':d.fpost==='problem'?'أُرسل البلاغ':'أُضيفت الملاحظة');return}
 if(d.frec){const id=curFollow;if(d.frec==='audio')startAudio('F:'+id);else fPickFiles(ms=>{if(ms.length)fQueueMedia(id,ms,'');toast('تم حفظ الملفات، تُرفع تلقائياً')},d.frec==='video'?'video':'');return}
 if(d.fpay){const f=follows.find(x=>x.id===curFollow),x=f&&fFee(f);if(!x)return;let got=null;
  if(d.fpay==='got'){const v=($('#fe_got')||{}).value;got=v===''?NaN:+v;if(!(got>=0&&got<=(+x.amount||0)))return toast('أدخل مبلغاً بين 0 و'+(+x.amount||0))}
  if(d.fpay==='approved'&&!(await askDlg({title:'موافقة على التسليم دون دفع؟',msg:`الباقي (${fLeft(x)} درهم) يبقى ديناً على ${wName(f.deliver||f.worker)||'العامل'}، ويصلك تنبيه يومي حتى يتم التحصيل.`,ok:'موافقة'})))return;
  fCall('follow_pay',{p_id:f.id,p_act:d.fpay,p_got:got},f.id);toast({paid:'تم تسجيل الدفع',approved:'تمت الموافقة على التسليم',got:'تم حفظ المبلغ',recv:'تم تسجيل الاستلام'}[d.fpay]);return}
 if(d.fpdfshare!=null){const p=FD.pdf;if(!p)return;try{await DL.save({filename:p.name,data:p.bytes})}catch(x){if(!(x&&x.code==='declined'))toast('تعذّرت المشاركة')}return}
 if(d.fpdfx!=null){FD.pdf=null;render(true);return}
 if(d.fimg){const m=fMediaAll().find(x=>x.id===d.fimg);if(m&&murl[m.id])window.open(murl[m.id],'_blank');return}
 if(d.fepc!=null&&FE){feRead();const it=feItemOf(FE.f);if(it){const p=fePieces(it)[+d.fepc];if(p){if(FE.f.piece===p.name){FE.f.piece='';FE.f.preg=null}else{FE.f.piece=p.name;FE.f.preg=p.reg}}}render(true);return}
 if(d.fet&&FE){feRead();const t=FTM[d.fet];if(FE.f.type!==d.fet){FE.f.type=d.fet;FE.step=0;if(FE.isNew){FE.f.make=!!t[3];FE.f.deliverNeed=!!t[4];FE.f.retNeed=!!t[5]}if(d.fet==='collect'){FE.fin={...FE.fin,paid:true,pstat:FE.fin.pstat||'unpaid'};FE.f.item=null}}render(true);return}
 if(d.feback!=null&&FE){feRead();FE.f.type='';FE.step=0;FE.more=false;render(true);scrollTo(0,0);return}
 if(d.festep&&FE){feRead();FE.step=(FE.step||0)+(+d.festep);render(true);scrollTo(0,0);return}
 if(d.femore!=null&&FE){feRead();FE.more=true;render(true);return}
 if(d.fepaid!=null&&FE){feRead();FE.fin.paid=d.fepaid==='1';render(true);return}
 if(d.fepstat&&FE){feRead();FE.fin.pstat=d.fepstat;render(true);return}
 if(d.feimp!=null&&FE){feRead();const o=orders.find(x=>x.id===FE.f.order),it=o&&o.items.find(x=>x.uid===FE.f.item);if(it){const s=fTxt(line(it))+(it.note?'\n'+it.note:'');FE.f.specs=(FE.f.specs?FE.f.specs+'\n':'')+s;render(true)}return}
 if(d.fefiles!=null&&FE){feRead();fPickFiles(ms=>{FE&&FE.files.push(...ms);render(true)});return}
 if(d.fesave!=null&&FE){if(feSave.t&&Date.now()-feSave.t<1500)return;feSave.t=Date.now();feSave();return}
 if(d.fecancel!=null){const f=FE&&FE.f;FE=null;if(f&&f.creq&&FD.from==='creq'&&!follows.some(x=>x.id===f.id)){view='creq';render();return}if(f&&FD.from==='list'&&!follows.some(x=>x.id===f.id)){view='follows';render();return}if(f&&follows.some(x=>x.id===f.id)){curFollow=f.id;view='follow'}else if(f&&orders.some(o=>o.id===f.order)){curOrder=f.order;DT.tab='miss';view='order'}else view='follows';render();return}
 if(d.frestore){fCall('follow_restore',{p_id:d.frestore},d.frestore);toast('تم استرجاع المتابعة');return}
 if(d.fpurge){if(await askDlg({title:'حذف نهائي؟',msg:'تُحذف المتابعة وصورها وتسجيلاتها نهائياً.',ok:'حذف نهائي',danger:1}))fCall('follow_purge',{p_id:d.fpurge},d.fpurge);return}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-fsetpick]');if(!b)return;const f=follows.find(x=>x.id===curFollow);const dl=document.querySelector('#v6dlg [data-v6ok]');if(f&&f.status!==b.dataset.fsetpick)fCall('follow_act',{p_id:f.id,p_act:'set',p_to:b.dataset.fsetpick,p_note:'',p_media:null},f.id);if(dl)dl.click()},true);

/* 12/12: changing the product re-draws «أين القطعة؟» */
document.addEventListener('change',e=>{if(e.target.closest('[data-feitem]')&&FE){feRead();FE.f.piece='';FE.f.preg=null;render(true)}});
/* 21/12: «موافقة» — the manager accepts a follow-up a worker recorded, as it is (the same save as «مراجعة واعتماد»);
   it goes to «انتظار التنفيذ» and the worker is told */
/* 21/12 (model أ): the approval box: مجانية / مقابل رسوم (+ the amount) above «موافقة» */
const FAPR={};
function fAprBox(f){const a=FAPR[f.id]||(FAPR[f.id]={paid:false,amt:''}),ok=!a.paid||+a.amt>0;
 return `<div class="fapbox"><b>سجّلها ${esc(wName(f.worker)||'عامل')} · راجعها ثم وافق</b><div class="segc"><button data-faprp="0" aria-pressed="${!a.paid}">مجانية</button><button data-faprp="1" aria-pressed="${a.paid}">مقابل رسوم</button></div>
 ${a.paid?`<label class="lbl" for="fapr_amt">المبلغ (درهم)</label><input id="fapr_amt" data-fapramt inputmode="decimal" dir="ltr" value="${esc(a.amt)}" placeholder="0"><div class="fapq">${[50,100,150,200,300].map(v=>`<button data-faprq="${v}">${v}</button>`).join('')}</div>`:''}
 <button class="btn main fapr" data-fapprove${ok?'':' disabled'}>موافقة${a.paid&&+a.amt>0?' · '+esc(a.amt)+' درهم':''}</button></div>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-faprp],[data-faprq]');if(!b||!b.closest('#app'))return;e.stopPropagation();const a=FAPR[curFollow]||(FAPR[curFollow]={paid:false,amt:''});
 if(b.dataset.faprp!=null)a.paid=b.dataset.faprp==='1';else{a.paid=true;a.amt=b.dataset.faprq}render(true);if(a.paid){const i=document.getElementById('fapr_amt');if(i&&!a.amt)i.focus()}},true);
document.addEventListener('input',e=>{if(!e.target.matches||!e.target.matches('[data-fapramt]'))return;const a=FAPR[curFollow];if(!a)return;a.amt=e.target.value.replace(/[^\d.]/g,'');const b=document.querySelector('[data-fapprove]');if(b){b.disabled=!(+a.amt>0);b.textContent='موافقة'+(+a.amt>0?' · '+a.amt+' درهم':'')}});
function fApprove(f){if(!fMgr()||!f||!f.proposed)return;const a=FAPR[f.id]||{paid:false,amt:''};if(a.paid&&!(+a.amt>0)){toast('أدخل المبلغ');return}const keep=['order','item','iidx','iname','type','title','desc','qty','specs','dept','worker','deliver','due','urgent','make','deliverNeed','retNeed','status','share','piece','preg','pname','snap','client','cid'],data={dev:DEV};
 keep.forEach(k=>{if(f[k]!==undefined)data[k]=f[k]});data.proposed=false;if(data.status==='new')data.status='wait';
 fCall('follow_save',{p_id:f.id,p_data:data,p_fin:{paid:!!a.paid,amount:a.paid?String(a.amt):'',pstat:a.paid?'unpaid':''},p_rev:f.rev||0},f.id,{...f,...data,updated:Date.now()});
 if(a.paid)ffin[f.id]={...(ffin[f.id]||{}),id:f.id,paid:true,amount:+a.amt,pstat:'unpaid'};delete FAPR[f.id];
 render(true);toast(a.paid?`تمت الموافقة · ${a.amt} درهم`:'تمت الموافقة · مجانية')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-fapprove]');if(!b||!b.closest('#app'))return;e.stopPropagation();fApprove(follows.find(x=>x.id===curFollow))},true);
