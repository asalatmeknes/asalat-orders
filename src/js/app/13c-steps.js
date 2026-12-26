/* =====================================================================
   Department work steps on a product (supabase/isteps.sql) — decision of 13/12, model ج:
   each department has GROUPS of steps per product kind; the groups follow each other,
   the steps inside a group in any order. The worker marks «تم التنفيذ» and may «إلغاء» a step he
   marked; the manager sees a table and may cancel any step. A step moves the product status
   forward (new → in progress → done) on the manager's app.
   ===================================================================== */
const SKIND=t=>t==='salon'?'salon':t==='curtain'?'curtain':'other';
const SKINDS=[['salon','صالون'],['curtain','ستارة'],['other','منتجات أخرى']];
const STEP_ONE=[['انتهى العمل']];
const STEP_SEED=[[/نجار/,{salon:[['تقطيع الخشب'],['تجميع الهيكل'],['الصنفرة'],['جاهزة للصباغة']],curtain:[],other:[['تقطيع الخشب'],['تجميع الهيكل'],['الصنفرة'],['جاهزة للصباغة']]}],
 [/صباغ|صبغ/,{salon:[['المعجون والتحضير'],['الطبقة الأساسية'],['الصباغة النهائية'],['جفّت وجاهزة']],curtain:[],other:[['المعجون والتحضير'],['الطبقة الأساسية'],['الصباغة النهائية'],['جفّت وجاهزة']]}],
 [/خياط/,{salon:[['تفصيل القماش'],['الخياطة'],['الحشو والتلبيس'],['جاهزة للتسليم']],curtain:[['تفصيل القماش'],['الخياطة'],['الكي والحلقات'],['جاهزة للتسليم']],other:[]}],
 [/مساعد/,{salon:[['قص الإسفنج'],['التغليف'],['جاهزة للتحميل']],curtain:[['تجهيز الحديد'],['التغليف']],other:[['التغليف']]}]];
function stepSeed(name){const m=STEP_SEED.find(([re])=>re.test(name||''));return JSON.parse(JSON.stringify(m?m[1]:{salon:STEP_ONE,curtain:STEP_ONE,other:STEP_ONE}))}
/* the groups of a department for a kind: no list = one step, [] = the department does not work on it */
const deptSteps=(dep,kind)=>{const d=(staff.depts||[]).find(x=>x.id===dep),g=d&&d.steps&&d.steps[kind];return Array.isArray(g)?g.map(x=>Array.isArray(x)?x:[]):STEP_ONE};
const stDepts=it=>(staff.depts||[]).filter(d=>d.name&&deptSteps(d.id,SKIND(it.type)).some(g=>g.length));
const stWhen=t=>{const d=new Date(t);return fmtDay(t)+' '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
function stepState(o,it,dep){const G0=deptSteps(dep,SKIND(it.type)),rec=irepOf(o,it)[dep]||null,legacy=!!(rec&&rec.at&&!rec.s),u=itemUid(it);
 let n=0;const G=G0.map(g=>g.map(name=>({name,i:n++}))).filter(g=>g.length),s=Object.assign({},legacy?{}:(rec&&rec.s)||{});
 fq.forEach(e=>{const a=e.args||{};if(a.p_order!==o.id||a.p_item!==u)return;
  if(e.fn==='item_step'&&dep===myDept())s[a.p_idx]={by:fMe(),at:e.at,pend:1};
  if(e.fn==='item_step_undo'&&a.p_dept===dep){const gi=G.findIndex(g=>g.some(x=>x.i===a.p_idx));G.slice(gi).forEach((g,k)=>g.forEach(x=>{if(k>0||x.i===a.p_idx)delete s[x.i]}))}});
 const all=G.flat(),done=legacy||(all.length>0&&all.every(x=>s[x.i]));return {G,s,done,legacy}}

/* the product card: a table for the manager, the worker's own steps for a worker */
function dtSteps(o,it){if(itStage(o,it)==='canceled')return'';const ds=stDepts(it);if(!ds.length)return'';const u=itemUid(it),lk=itLocked(o,it);
 if(!CANW())return stWorker(o,it,u);
 return `<span class="lbl">تقدم الأقسام${lk?' · للعرض فقط':''}</span><div class="stgrid">${ds.map(d=>{const S=stepState(o,it,d.id);
  return `<div class="stgr"><b>${esc(d.name)}</b><div class="stcells">${S.G.map(g=>g.map(x=>{const r=S.s[x.i],ok=S.legacy||!!r;
   const act=lk?'disabled':S.legacy?`data-irepx="${o.id}:${u}:${d.id}"`:r?`data-stx="${o.id}:${u}:${d.id}:${x.i}"`:'disabled';
   return `<button class="stc2${ok?' ok':''}${g.length>1?' grp':''}" ${act}${r&&r.name?` title="${esc(r.name+' · '+stWhen(r.at))}"`:''}>${ok?'✓ ':''}${esc(x.name)}</button>`}).join('')).join('')}</div></div>`}).join('')}</div>`}
function stWorker(o,it,u){const my=myDept();if(!my||!stDepts(it).some(d=>d.id===my))return'';const S=stepState(o,it,my),lk=stLocked(o,it);let open=!lk;
 const rows=S.G.map(g=>{const can=open;const body=g.map(x=>{const r=S.s[x.i],ok=S.legacy||!!r;
  return `<div class="sjrow${ok?' ok':can?' nx':''}"><span class="sjdot">${ok?'<i data-lucide="check"></i>':x.i+1}</span><span class="grow">${esc(x.name)}${r&&r.pend?'<small>بانتظار الاتصال</small>':r&&r.at?`<small>${stWhen(r.at)}${r.name?' · '+esc(r.name):''}</small>`:''}</span>${ok?(r&&r.by===fMe()&&!r.pend&&!lk?`<button class="btn sjun" data-stu="${o.id}:${u}:${x.i}">إلغاء</button>`:''):can?`<button class="btn main sjgo" data-sto="${o.id}:${u}:${x.i}">تم التنفيذ</button>`:''}</div>`}).join('');
  open=open&&g.every(x=>S.legacy||S.s[x.i]);return g.length>1?`<div class="sjgrp"><small>بأي ترتيب</small>${body}</div>`:body}).join('');
 return `<span class="lbl">مراحل عملك</span>${lk?`<p class="note">${o.stage==='paused'?'الطلبية موقوفة مؤقتاً':o.status==='canceled'||it.stage==='canceled'?'المنتج ملغى':'تم تسليم المنتج'}: المراحل مقفلة.</p>`:''}<div class="sjlist">${rows}</div>${S.done?'<div class="irdone"><i data-lucide="check"></i>أنهيت كل مراحل عملك على هذا المنتج</div>'+(audDp('d:'+my)?'<p class="note" style="text-align:center">هل ملأت ورقة «إنهاء العمل» المطبوعة؟</p>':''):''}`}

window.addEventListener('click',async e=>{const b=e.target.closest('[data-sto],[data-stu],[data-stx]');if(!b)return;e.stopPropagation();const d=b.dataset;
 const[id,u,a3,a4]=(d.sto||d.stu||d.stx).split(':'),o=orders.find(x=>x.id===id),it=o&&o.items.find(x=>itemUid(x)===u);if(!it)return;if(d.stx&&itLocked(o,it))return lkSay();
 if(d.sto){fCall('item_step',{p_order:id,p_item:u,p_idx:+a3,p_eid:null},null,null);render(true);toast('وصل للمدير');return}
 const dep=d.stx?a3:myDept(),idx=+(d.stx?a4:a3),S=stepState(o,it,dep),gi=S.G.findIndex(g=>g.some(x=>x.i===idx)),name=(S.G[gi]||[]).find(x=>x.i===idx).name,
  later=S.G.slice(gi+1).flat().filter(x=>S.s[x.i]).length,dn0=((staff.depts||[]).find(x=>x.id===dep)||{}).name||'',r=S.s[idx]||{};
 const msg=(d.stx?`${dn0} · ${r.name?'أنجزها '+r.name+'. سيصله إشعار بالإلغاء.':''}`:'سيصل المدير إشعار بالإلغاء.')+(later?` تُلغى معها مراحل المجموعات التي بعدها (${later}).`:'');
 if(!(await askDlg({title:`إلغاء مرحلة «${name}»؟`,msg,ok:'إلغاء المرحلة',cancel:'رجوع',danger:1})))return;
 if(d.stx){const rec=((IREP[id]||{}).items||{})[u]&&IREP[id].items[u][dep];if(rec&&rec.s){S.G.slice(gi).forEach((g,k)=>g.forEach(x=>{if(k>0||x.i===idx)delete rec.s[x.i]}));delete rec.done;store('asalat-ireps',IREP)}}
 fCall('item_step_undo',{p_order:id,p_item:u,p_dept:dep,p_idx:idx},null,null);render(true)},true);

/* model ب (13/12): every device works out the product status from the steps when they changed after the
   manager's last manual status; a manual status (with the time it was set) wins until the next step change */
function stT(o,it){try{const u=itemUid(it);let t=(((IREP[o.id]||{}).items||{})[u]||{})._t||0;fq.forEach(e=>{const a=e.args||{};if((e.fn==='item_step'||e.fn==='item_step_undo'||e.fn==='item_steps_wipe'||(e.fn==='item_steps_set'&&a.p_fill))&&a.p_order===o.id&&a.p_item===u&&e.at>t)t=e.at});return t}catch(e){return 0}}
const stManT=(o,it)=>Math.max(o.stAt||0,it.stage?(it.stAt||0):0);
function stRaw(o,it){try{const ds=stDepts(it);if(!ds.length)return null;let any=false,all=true;ds.forEach(d=>{const S=stepState(o,it,d.id);if(S.legacy||Object.keys(S.s).length)any=true;if(!S.done)all=false});return all?'ready':any?'work':'new'}catch(e){return null}}
const stFresh=(o,it)=>{const t=stT(o,it);return t>0&&t>stManT(o,it)};
/* steps are closed on a delivered / cancelled product and on a paused / cancelled order (same rule in isteps.sql) */
const stLocked=(o,it)=>o.status==='canceled'||o.stage==='paused'||o.stage==='done'||it.stage==='canceled'||it.stage==='done';
/* a choice of several answers in the app's dialog box */
function stChoose({title,msg,opts}){return new Promise(res=>{const el=$('#v6dlg');
 el.innerHTML=`<div class="v6box" role="alertdialog" aria-modal="true" aria-labelledby="v6t" aria-describedby="v6m"><h3 id="v6t"></h3><p id="v6m"></p><div class="stchoose">${opts.map(([k,l,c])=>`<button class="btn ${c||''}" data-stch="${k}"></button>`).join('')}</div></div>`;
 el.querySelector('#v6t').textContent=title||'';el.querySelector('#v6m').textContent=msg||'';opts.forEach(([k,l])=>{el.querySelector(`[data-stch="${k}"]`).textContent=l});el.hidden=false;
 const done=v=>{el.hidden=true;el.onclick=null;el.onkeydown=null;res(v)};el.onclick=e=>{const b=e.target.closest('[data-stch]');if(b)done(b.dataset.stch);else if(e.target===el)done(null)};el.onkeydown=e=>{if(e.key==='Escape')done(null)}})}
/* a manual status against the steps: «waiting» with steps done, «in progress» with all done, «done»/«delivered» with steps missing */
const stBad=(o,it,to)=>{const r=stRaw(o,it);return !!r&&(to==='new'?r!=='new':to==='work'?r==='ready':(to==='ready'||to==='done')?r!=='ready':false)};
/* 19/12: what a worker marked is never lost by a change of status. A step the manager added with «إكمال المراحل الباقية»
   carries m (or an empty «by»); going back to «انتظار» / «قيد التنفيذ» takes those back, so the product is again as the
   workers left it. Wiping the workers' own steps is a separate, explicit choice. (same rule in isteps.sql) */
const stIsM=r=>!!r&&(r.m===true||(!r.pend&&(r.by==null||r.by==='')));
function stHasM(o,it){try{const R=irepOf(o,it)||{};return Object.keys(R).some(k=>{const rec=R[k];if(k==='_t'||!rec||typeof rec!=='object')return false;return (rec.s&&Object.values(rec.s).some(stIsM))||(rec.done&&stIsM(rec))})}catch(e){return false}}
/* the status the steps give once the manager's additions are taken back */
function stRawReal(o,it){try{const ds=stDepts(it);if(!ds.length)return null;let any=false,all=true;ds.forEach(d=>{const S=stepState(o,it,d.id);if(S.legacy){any=true;return}const mine=S.G.flat().filter(x=>S.s[x.i]&&!stIsM(S.s[x.i]));if(mine.length)any=true;if(!S.G.flat().length||mine.length<S.G.flat().length)all=false});return all?'ready':any?'work':'new'}catch(e){return null}}
/* a status that does not match the steps: complete them, take back the manager's additions, or change the status only */
async function stCheck(o,items,to){if(!['new','work','ready','done'].includes(to))return true;const bad=items.filter(it=>stBad(o,it,to));if(!bad.length)return true;
 const set=(L,fill)=>L.forEach(it=>fCall('item_steps_set',{p_order:o.id,p_item:itemUid(it),p_fill:fill},null,null));
 if(to==='ready'||to==='done'){const miss=[...new Set(bad.flatMap(it=>stDepts(it).filter(d=>!stepState(o,it,d.id).done).map(d=>d.name)))];
  const c=await stChoose({title:`«${itName(to)}» لا تطابق المراحل`,msg:miss.length?'لم تكتمل مراحل: '+miss.join('، ')+'.':'المراحل منجزة كلها.',opts:[['fill','إكمال المراحل الباقية','main'],['only','تغيير الحالة فقط'],['back','رجوع']]});
  if(!c||c==='back')return false;if(c==='fill')set(bad,true);return true}
 const mine=bad.filter(it=>stHasM(o,it)),still=bad.filter(it=>{const r=stRawReal(o,it);return to==='new'?r!=='new':r==='ready'});
 if(!still.length){if(!(await askDlg({title:'تغيير الحالة إلى «'+itName(to)+'»؟',msg:'تعود المراحل كما أنجزها العمال: يُزال ما أكمله المدير فقط.',ok:'تأكيد',cancel:'رجوع'})))return false;set(mine,false);return true}
 const c=await stChoose({title:`«${itName(to)}» لا تطابق المراحل`,msg:to==='new'?'هناك مراحل أنجزها العمال على '+(still.length>1?'هذه المنتجات':'هذا المنتج')+'. تبقى كما هي'+(mine.length?'، ويُزال ما أكمله المدير فقط':'')+'.':'العمال أنجزوا المراحل كلها.',
  opts:[['only','تغيير الحالة فقط','main'],...(to==='new'?[['wipe','مسح كل المراحل حتى ما أنجزه العمال','dang']]:[]),['back','رجوع']]});
 if(!c||c==='back')return false;
 if(c==='wipe'){if(!(await askDlg({title:'مسح كل المراحل؟',msg:'يُمسح كل ما أنجزه العمال على '+(bad.length>1?'هذه المنتجات':'هذا المنتج')+' ولا يمكن استرجاعه.',ok:'مسح الكل',cancel:'رجوع',danger:1})))return false;bad.forEach(it=>fCall('item_steps_wipe',{p_order:o.id,p_item:itemUid(it)},null,null));return true}
 set(mine,false);return true}

/* departments without steps get the suggested ones once (the manager's app) */
function stSeedAll(){if(!CANW())return false;let ch=false;(staff.depts||[]).forEach(d=>{if(d.name&&!d.steps){d.steps=stepSeed(d.name);ch=true}});return ch}
/* clean a department's steps before saving: no empty names, no empty groups */
function stClean(d){if(!d||!d.steps)return;SKINDS.forEach(([k])=>{const g=d.steps[k];if(!Array.isArray(g))return;d.steps[k]=g.map(x=>(x||[]).map(s=>String(s||'').trim()).filter(Boolean)).filter(x=>x.length)})}

/* 22/12: the workers' marks are kept by the step's number, so the editor remembers which old step each row was:
   STV.ix[kind] has the shape of the groups and holds the old number (null = a new step) */
const ssOrig=()=>{try{return (JSON.parse(STV.orig)||{}).steps||{}}catch(e){return {}}};
const ssGroups=v=>Array.isArray(v)?v.map(g=>Array.isArray(g)?g:[]):STEP_ONE;
function ssIx(x,k){if(STV.ixo!==STV.orig||STV.ixx!==x){STV.ix={};STV.ssoff={};STV.ixo=STV.orig;STV.ixx=x}/* another object = the page was opened again or the staff came again from the server */
 const cur=ssGroups(x.steps[k]),same=v=>v&&v.length===cur.length&&v.every((g,i)=>g.length===cur[i].length);
 if(!same(STV.ix[k])){const old=ssGroups(ssOrig()[k]).flat().map((n,i)=>({n:String(n).trim(),i}));
  STV.ix[k]=cur.map(g=>g.map(n=>{const j=old.findIndex(o=>o.n===String(n).trim());return j<0?null:old.splice(j,1)[0].i}));
  /* a name that is not found but whose place is free = a renamed step, not a new one */
  let n=0;STV.ix[k]=STV.ix[k].map(g=>g.map(v=>{const at=n++;if(v!=null)return v;const j=old.findIndex(o=>o.i===at);return j<0?null:old.splice(j,1)[0].i}))}
 return STV.ix[k]}
/* what moved between the saved steps and the edited ones: {kind:{old:new}}, or null when every step kept its number */
function ssMap(x){const out={};SKINDS.forEach(([k])=>{const was=ssGroups(ssOrig()[k]).flat().length,G=ssGroups(x.steps[k]);if(!was||!G.flat().length)return;
  const ix=ssIx(x,k),m={};let n=0;G.forEach((g,gi)=>g.forEach((name,i)=>{if(!String(name||'').trim())return;if(ix[gi][i]!=null)m[ix[gi][i]]=n;n++}));
  if(Array.from({length:was},(_,i)=>i).some(i=>m[i]!==i))out[k]=m});return Object.keys(out).length?out:null}
/* the new order and the marks are saved together on the server (supabase/steps_order.sql), or not at all */
async function ssSave(x,map){const S=STV.sel,orig=JSON.parse(STV.orig),id=x.id,b=document.querySelector('[data-stsave2]');if(b)b.disabled=true;
 if(!navigator.onLine||!AUTH.sb){toast('تغيير ترتيب المراحل يحتاج اتصالاً بالإنترنت');if(b)b.disabled=false;return false}
 const steps=JSON.parse(JSON.stringify(x.steps));
 const keep={steps:x.steps,ix:STV.ix};stClean({steps});let error;
 try{({error}=await AUTH.sb.rpc('dept_steps_save',{p_dept:id,p_old:orig.steps||null,p_new:steps,p_map:map}))}catch(e){error=e}
 if(error){const m=String(error.message||'');toast(/stale/.test(m)?'تغيّرت المراحل من جهاز آخر. ارجع وافتح الصفحة من جديد':/dept_steps_save|schema cache/.test(m)?'حفظ الترتيب يحتاج تحديث قاعدة البيانات أولاً':'تعذّر الحفظ الآن، حاول لاحقاً');
  const y=(staff.depts||[]).find(d=>d.id===id);if(y){y.steps=keep.steps;STV.ix=keep.ix}if(b)b.disabled=false;return false}
 const y=(staff.depts||[]).find(d=>d.id===id);if(y)y.steps=steps;store('asalat-staff',staff);if(STV.sel===S&&y)STV.orig=JSON.stringify(y);toast('تم الحفظ');if(view==='staff'&&STV.sel===S)render(true);return true}

/* the steps editor (chosen on the model of 22/12): the three kinds in one row, each with its own switch;
   under them the steps as numbered cards with arrows */
const ssCount=n=>n===1?'مرحلة واحدة':n===2?'مرحلتان':n<11?n+' مراحل':n+' مرحلة';
function stStepsEd(d){if(!d.steps)d.steps=stepSeed(d.name);const k=STV.sk||'salon',G=ssGroups(d.steps[k]),on=G.length>0,N=G.flat().length;let f=0;SKINDS.forEach(([z])=>ssIx(d,z));
 return `<div class="stct">المنتجات التي يعمل عليها قسم ${esc(d.name||'')}</div><div class="spks">${SKINDS.map(([x,n])=>{const g=ssGroups(d.steps[x]).flat().length;
  return `<div class="spk${k===x?' s':''}${g?'':' off'}"><button data-sskind="${x}" aria-pressed="${k===x}" aria-label="${n}: ${g?ssCount(g):'لا يعمل عليه'}">${n}</button><button class="spsw" role="switch" aria-checked="${g>0}" aria-label="يعمل القسم على ${n}" data-sson="${x}"><i></i></button></div>`}).join('')}</div>
 <div class="stct">المراحل · ${(SKINDS.find(z=>z[0]===k)||[])[1]}</div>
 ${on?G.map((grp,gi)=>`<div class="ssgrp${grp.length>1?' multi':''}">${grp.map((s,i)=>{const p=`${k}:${gi}:${i}`,at=f++;return `<div class="sscard"><div class="ssrow"><span class="ssn">${gi+1}</span><input data-sstep="${p}" value="${esc(s)}" placeholder="اسم المرحلة" aria-label="اسم المرحلة"></div>
  <div class="ssacts"><button class="btn sm" data-ssup="${p}" aria-label="تقديم المرحلة" ${at?'':'disabled'}><i data-lucide="arrow-up"></i></button><button class="btn sm" data-ssdn="${p}" aria-label="تأخير المرحلة" ${at<N-1?'':'disabled'}><i data-lucide="arrow-down"></i></button>
  ${i>0?`<button class="btn sm ssj on" data-sssplit="${p}" title="تُنفذ مع السابقة. المس لفصلها">معاً، بأي ترتيب</button>`:gi>0?`<button class="btn sm ssj" data-ssjoin="${k}:${gi}" title="تُنفذ مع المرحلة السابقة بأي ترتيب">مع السابقة</button>`:'<span class="ssj"></span>'}
  <button class="btn sm ssdel" data-ssx="${p}" aria-label="حذف المرحلة"><i data-lucide="trash-2"></i></button></div></div>`}).join('')}</div>`).join('')+`<button class="btn ssnew" data-ssgrp="${k}"><i data-lucide="plus"></i>مرحلة جديدة</button>`:'<p class="note">لا تظهر لهذا القسم مراحل على هذا النوع من المنتجات.</p>'}`}
function ssUndoToast(m){const t=$('#toast');if(!t)return;toast(m);t.insertAdjacentHTML('beforeend',' <button class="arcundo" data-ssundo>تراجع</button>');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),5000)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-ssundo]');if(!b)return;e.stopPropagation();const U=STV.ssu,x=stCur();$('#toast').classList.remove('on');if(!U||view!=='staff'||!x||x!==U.x)return;
 x.steps[U.k]=U.g;STV.ix[U.k]=U.ix;STV.sk=U.k;STV.ssu=null;render(true);stMark()},true);
window.addEventListener('click',e=>{const b=e.target.closest('[data-sskind],[data-sson],[data-ssx],[data-ssup],[data-ssdn],[data-ssgrp],[data-ssjoin],[data-sssplit]');if(!b||view!=='staff')return;const d=b.dataset,x=stCur();if(!x)return;e.stopPropagation();
 if(!x.steps)x.steps=stepSeed(x.name);const mv=d.ssup||d.ssdn,P=(d.ssx||mv||d.ssjoin||d.sssplit||d.ssgrp||'').split(':'),k=P[0],gi=+P[1],i=+P[2],cp=v=>JSON.parse(JSON.stringify(v));
 if(d.sskind){STV.sk=d.sskind;render(true);return}
 if(d.sson){const kk=d.sson,ix=ssIx(x,kk),cur=ssGroups(x.steps[kk]);STV.sk=kk;
  if(cur.length){STV.ssoff[kk]={g:cp(cur),ix:cp(ix)};x.steps[kk]=[];STV.ix[kk]=[]}
  else{const o=STV.ssoff[kk],sd=stepSeed(x.name)[kk]||[];x.steps[kk]=o?o.g:cp(sd.length?sd:STEP_ONE);if(o)STV.ix[kk]=o.ix;else delete STV.ix[kk]}
  render(true);stMark();return}
 if(!Array.isArray(x.steps[k]))x.steps[k]=cp(STEP_ONE);const g=x.steps[k],ix=ssIx(x,k),both=f=>{f(g);f(ix)};
 if(d.ssx){if(g.flat().length<2){toast('هذه آخر مرحلة. لإيقاف النوع كله استعمل المفتاح');return}
  const n=g[gi][i];STV.ssu={x,k,g:cp(g),ix:cp(ix)};both(v=>{v[gi].splice(i,1);if(!v[gi].length)v.splice(gi,1)});render(true);stMark();ssUndoToast(`حُذفت «${n||'مرحلة'}»`);return}
 if(mv){const at=[];g.forEach((q,a)=>q.forEach((_,c)=>at.push([a,c])));const n=at.findIndex(q=>q[0]===gi&&q[1]===i),t=at[n+(d.ssup?-1:1)];if(!t)return;
  both(v=>{const z=v[gi][i];v[gi][i]=v[t[0]][t[1]];v[t[0]][t[1]]=z});render(true);stMark();
  const q=`${k}:${t[0]}:${t[1]}`,f=[...document.querySelectorAll('[data-ssup],[data-ssdn]')].find(z=>(d.ssup?z.dataset.ssup:z.dataset.ssdn)===q&&!z.disabled);if(f)f.focus({preventScroll:true});return}
 if(d.ssgrp){g.push(['']);ix.push([null])}
 else if(d.ssjoin)both(v=>{v[gi-1]=v[gi-1].concat(v[gi]);v.splice(gi,1)});
 else if(d.sssplit)both(v=>{v.splice(gi+1,0,v[gi].splice(i))});
 render(true);stMark();if(d.ssgrp){setTimeout(()=>{const f=[...document.querySelectorAll('[data-sstep]')].filter(n=>!n.value).pop();f&&f.focus()},60)}},true);
document.addEventListener('input',e=>{const t=e.target;if(!t.dataset||t.dataset.sstep==null||view!=='staff')return;const x=stCur();if(!x||!x.steps)return;const[k,gi,i]=t.dataset.sstep.split(':');if(Array.isArray(x.steps[k])&&x.steps[k][+gi])x.steps[k][+gi][+i]=t.value;stMark()});
