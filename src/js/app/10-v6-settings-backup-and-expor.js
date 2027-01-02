/* ======================================================================
   V6 — settings, backup and export/import screens
   ====================================================================== */
const back=(v,t)=>`<div class="srow"><button class="nav prev" data-view="${v}"><i data-lucide="chevron-right"></i>${t}</button></div>`;
const dtm=t=>t?`${fmtDay(t)} ${new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}`:'—';
function seg(name,cur,opts){return `<div class="segc" role="group">${opts.map(([v,t])=>`<button data-pref="${name}:${v}" aria-pressed="${cur===v}">${t}</button>`).join('')}</div>`}
/* company details: short summary; «تعديل» opens the fields; leaving with changes asks to save or not (08/12) */
let DS_EDIT=false,LG_EDIT=false,CO_EDIT=false,CO_SNAP=null;const CO_KEYS=['company','cPhone','cAddr','cEmail','logo','green','gold'];
const coSnap=()=>JSON.stringify(CO_KEYS.map(k=>settings[k]||''));
const coDirty=()=>CO_EDIT&&CO_SNAP!=null&&coSnap()!==CO_SNAP;
function coRestore(){const v=JSON.parse(CO_SNAP);CO_KEYS.forEach((k,i)=>{settings[k]=v[i]});applyTheme();queueCompany()}
/* three-way question: save / don't save / back to editing */
function ask3({title,msg}){return new Promise(res=>{const el=$('#v6dlg');
 el.innerHTML=`<div class="v6box" role="alertdialog" aria-modal="true"><h3></h3><p></p><div style="display:grid;gap:8px"><button class="btn main" data-c3="save">حفظ</button><button class="btn" data-c3="discard">عدم الحفظ</button><button class="btn" data-c3="stay">رجوع للتعديل</button></div></div>`;
 el.querySelector('h3').textContent=title;el.querySelector('p').textContent=msg;el.hidden=false;
 const h=e=>{const b=e.target.closest('[data-c3]');if(!b)return;e.stopPropagation();el.removeEventListener('click',h,true);el.hidden=true;res(b.dataset.c3)};el.addEventListener('click',h,true)})}
/* every unsaved edit form registers here: {dirty(), save(), discard()} */
const EDITS=[];
EDITS.push({dirty:coDirty,save:()=>{CO_EDIT=false;CO_SNAP=null;toast('تم حفظ بيانات الشركة')},discard:()=>{coRestore();CO_EDIT=false;CO_SNAP=null}});
/* settings sections: changes wait for «حفظ التغييرات»; leaving asks to save or not (13/12) */
let SET_HOLD=null;const HOLD_SECS=['numbering','drafts','notif','defaults','models','lib','woods','labels','deal'];
const holdS=()=>{const o={};Object.keys(settings).forEach(k=>{if(k!=='at'&&k!=='_dirty')o[k]=settings[k]});return JSON.stringify(o)};
const holdOff=()=>JSON.stringify((typeof me==='function'&&me()||{}).pushOff||[]);
const holdNow=()=>holdS()+'|'+JSON.stringify(prefs)+'|'+holdOff();
function holdStart(){SET_HOLD={s:holdS(),p:JSON.stringify(prefs),off:holdOff()};SET_HOLD.snap=SET_HOLD.s+'|'+SET_HOLD.p+'|'+SET_HOLD.off}
const setDirty=()=>!!SET_HOLD&&holdNow()!==SET_HOLD.snap;
async function holdSave(){const h=SET_HOLD;SET_HOLD=null;if(!h)return;clearTimeout(cTimer);if(holdS()!==h.s)await saveCompany();if(JSON.stringify(prefs)!==h.p)savePrefs();const u=me();if(u&&holdOff()!==h.off)putUser(u);toast('تم حفظ التغييرات')}
function holdDiscard(){const h=SET_HOLD;SET_HOLD=null;if(!h)return;clearTimeout(cTimer);const S=JSON.parse(h.s),P=JSON.parse(h.p);
 Object.keys(settings).forEach(k=>{if(!(k in S)&&k!=='at'&&k!=='_dirty')delete settings[k]});Object.assign(settings,S);
 Object.keys(prefs).forEach(k=>{if(!(k in P))delete prefs[k]});Object.assign(prefs,P);const u=me();if(u)u.pushOff=JSON.parse(h.off);
 store('asalat-settings',settings);store('asalat-prefs',prefs);applyTheme();if(typeof applyFont==='function')applyFont();applyLang();if(typeof startUnits==='function')startUnits()}
EDITS.push({dirty:setDirty,save:holdSave,discard:holdDiscard});
function holdBar(){const b=document.querySelector('[data-hsave]');if(!b)return;const d=setDirty();b.classList.toggle('main',d);b.setAttribute('aria-disabled',String(!d));const u=document.querySelector('[data-hundo]');if(u)u.hidden=!d}
window.addEventListener('input',()=>setTimeout(holdBar,0));window.addEventListener('change',()=>setTimeout(holdBar,0));
async function leaveOk(){const e=EDITS.find(x=>x.dirty());if(!e)return true;const r=await ask3({title:'تغييرات غير محفوظة',msg:'عدّلت بيانات ولم تحفظها. هل تريد حفظ التغييرات؟'});
 if(r==='stay')return false;if(r==='save'){if((await e.save())===false)return false}else await e.discard();return true}
window.addEventListener('click',async e=>{if(e.target.closest('[data-pref^="lang:"]'))LG_EDIT=false;
 const g=e.target.closest('[data-dsedit],[data-dsdone],[data-lgedit]');if(g){e.stopPropagation();const d=g.dataset;if(d.dsedit!=null)DS_EDIT=true;else if(d.dsdone!=null)DS_EDIT=false;else LG_EDIT=true;render(true);return}
 const b=e.target.closest('[data-coedit],[data-cosave],[data-cocancel]');if(b){e.stopPropagation();const d=b.dataset;
  if(d.coedit!=null){CO_EDIT=true;CO_SNAP=coSnap()}
  else if(d.cosave!=null){CO_EDIT=false;CO_SNAP=null;toast('تم حفظ بيانات الشركة')}
  else if(d.cocancel!=null){if(coDirty())coRestore();CO_EDIT=false;CO_SNAP=null}
  render(true);return}
 const hb=e.target.closest('[data-hsave],[data-hundo]');if(hb){e.stopPropagation();if(hb.dataset.hsave!=null){if(!setDirty()){toast('لا توجد تغييرات للحفظ');return}await holdSave();if(!['models','sewm','lib','woods'].includes(SET_SEC))SET_SEC=null}else{holdDiscard();holdStart()}render(true);scrollTo(0,0);return}
 const ss=e.target.closest('[data-setsec]');if(ss){e.stopPropagation();if(!await leaveOk())return;DFT='home';TMED=null;if(ss.dataset.setsec==='steps'){SET_HOLD=null;SET_SEC=null;spOpen();return}if(ss.dataset.setsec==='look'){SET_HOLD=null;SET_SEC=null;AC_BACK='settings';view='account';render();window.scrollTo(0,0);return}SET_HOLD=null;SET_SEC=ss.dataset.setsec||null;DS_EDIT=false;if(HOLD_SECS.includes(SET_SEC))holdStart();render(true);scrollTo(0,0);return}
 const nav=e.target.closest('[data-view]');if(!nav)return;if(!EDITS.some(x=>x.dirty())){/* the + only opens a window over the page: the page stays what it is */if(nav.classList.contains('fab'))return;SET_SEC=null;SET_HOLD=null;return}e.preventDefault();e.stopImmediatePropagation();
 if(await leaveOk()){SET_SEC=null;SET_HOLD=null;nav.click()}},true);
/* language: one compact card, on the account page of every user (decision of 08/12) */
function langCard(){return `<div class="side"><h3>اللغة</h3><div class="item lgcard"><span class="ic"><i data-lucide="languages"></i></span><span class="grow"><b translate="no">${LANGS[langOf(prefs.lang)].n}</b></span>${LG_EDIT?`<div class="lgmini" role="group" aria-label="اللغة" translate="no">${Object.entries(LANGS).filter(([k,v])=>!v.hidden||k===prefs.lang).map(([k,v])=>`<button data-pref="lang:${k}" aria-pressed="${langOf(prefs.lang)===k}" title="${v.n}">${v.s}</button>`).join('')}</div>`:`<button class="btn" data-lgedit><i data-lucide="pencil"></i>تغيير</button>`}</div></div>`}
/* settings as a grouped list with coloured icons; each row opens its own page (model 2, 13/12) */
let SET_SEC=null;
/* 01/01/2027 (asked): three pages instead of one. «المقاسات الافتراضية» in the settings holds only the unit and the measures; «موديلات الخشب» (tables, armrests, boxes,
   the owner's own sections), «موديلات الخياطة والمخدات», «مكتبة الأقمشة» and «ألوان الخشب» have their buttons in «عناصر التصميم» */
let DFT='home';const nMod=n=>n?n===1?'موديل واحد':n===2?'موديلان':n<11?n+' موديلات':n+' موديلاً':'لا توجد موديلات بعد';
function dfHtml(dis){const U=settings.unit||'cm';
 if(SET_SEC==='defaults')return `<div class="side dfx"><div class="dfrow"><span>وحدة القياس</span><div class="acseg dfunit" role="group" aria-label="وحدة القياس">${['cm','m','in'].map(v=>`<button data-cunit="${v}" data-l="${v}" aria-pressed="${U===v}" aria-label="${v}" ${dis}></button>`).join('')}</div></div></div>
 <span class="lbl dfcap">مقاسات الصالون</span><div class="side dfx">${[['sd','depth','عمق الجلسة'],['sh','height','ارتفاع الإسفنج'],['sf','frontH','ارتفاع واجهة الخشب'],['sg','frontGap','ارتفاع الواجهة عن الأرض'],['sc','corner','مقاس الزاوية'],['sb','box','عرض البوكس'],['sa','arm','عرض المسند'],['sbt','backT','سمك الظهر'],['sbh','backH','ارتفاع الظهر']].map(([id,k,l])=>`<div class="dfrow"><label for="${id}">${l}</label><div class="unit dfin"><input id="${id}" data-set="${k}" inputmode="decimal" lang="en" dir="ltr" value="${esc(settings[k])}" ${dis}><span>cm</span></div></div>`).join('')}</div>`;
 if(DFT==='newcat')return mcNewHtml(dis);
 if(DFT==='lib'||DFT==='fronts'&&libTabs().includes('f'))return `<div class="dftm">${lbHtml(dis)}</div>`;
 if(DFT==='cush')return `<div class="dftm">${cdEditor(dis)}</div>`;
 if(DFT==='small')return `<div class="dftm">${smHtml(dis)}</div>`;
 if(DFT==='sews')return `<div class="dftm">${swEditor(dis)}</div>`;
 if(DFT!=='home'&&mcGet(DFT))return `<div class="dftm">${tmEditor(DFT)}</div>`;
 if(SET_SEC==='sewm'){DFT='home';return `<div class="side dfl"><button class="dfsec" data-dft="sews"><span class="dfic"><i data-lucide="scissors"></i></span><span class="grow"><b>موديلات الخياطة</b><small>${swAll().length} موديلات · الافتراضية: ${esc(swDef().n)}</small></span><i data-lucide="chevron-left"></i></button>
 <button class="dfsec" data-dft="cush"><span class="dfic"><i data-lucide="layers"></i></span><span class="grow"><b>تصاميم المخدات</b><small>${cdAll().length} موديلات · القماش A وB وC</small></span><i data-lucide="chevron-left"></i></button>
 <button class="dfsec" data-dft="small"><span class="dfic"><i data-lucide="square"></i></span><span class="grow"><b>المخدات الصغيرة</b><small>${smAll().length} مخدات · الشكل والمقاس والقماش</small></span><i data-lucide="chevron-left"></i></button></div>`}
 DFT='home';tbSeed();abSeed();const L=Array.isArray(settings.tmodels)?settings.tmodels:[];
 return `<div class="side dfl">${libTabs().includes('f')?`<button class="dfsec" data-dft="fronts"><span class="dfic dfpic">${lbFr(frAll()[0]||{})}</span><span class="grow"><b>الواجهات</b><small>${nMod(frAll().length)}</small></span><i data-lucide="chevron-left"></i></button>`:''}${mcAll().map(c=>{const n=L.filter(m=>(m.type||'tbig')===c.id&&!m.del).length;return `<button class="dfsec" data-dft="${esc(c.id)}">${PIMG[c.id]?`<span class="dfic dfpic">${pPic(c.id)}</span>`:`<span class="dfic"><i data-lucide="${esc(c.ic)}"></i></span>`}<span class="grow"><b>${esc(c.name)}</b><small>${nMod(n)}</small></span><i data-lucide="chevron-left"></i></button>`}).join('')}
 ${dis?'':`<button class="dfsec dfadd" data-dft="newcat"><span class="dfic"><i data-lucide="plus"></i></span><span class="grow">إضافة قسم جديد</span></button>`}</div>`}
window.addEventListener('click',e=>{const b=e.target.closest('[data-dft]');if(!b||!b.closest('#app'))return;e.stopPropagation();DFT=b.dataset.dft;TMED=null;LBX={t:LBX.t,e:null,q:null,er:'',o:''};EDX=null;TMPICK=false;render(true);window.scrollTo(0,0)});
const numEx=()=>esc((settings.numPrefix||'')+String(Math.max(+settings.numStart||1,1)).padStart(+settings.numPad||3,'0'));
function setSecs(A){const dis=A?'':'disabled',n=settings.notif||{},adm=v=>v?'المدير فقط':'لكل المستخدمين',sa=!!settings.statusAdmin,ca=!!settings.clientAdmin,C=typeof lblCfg==='function'?lblCfg():null;
 return {
 look:{t:'المظهر واللغة',ic:'palette',c:1,sum:'حجم الخط · المظهر · اللغة — في «الحساب»',html:()=>''},
 numbering:{t:'ترقيم الطلبيات',ic:'hash',c:2,sum:`<bdi dir="ltr">${numEx()}</bdi>`,html:()=>`<div class="side">
 <span class="lbl">ترقيم الطلبيات الجديدة</span><div class="grid2"><div><label class="lbl" for="np">البادئة</label><input id="np" data-cset="numPrefix" value="${esc(settings.numPrefix)}" dir="ltr" ${dis}></div><div><label class="lbl" for="nd">عدد الأرقام</label><input id="nd" data-cset="numPad" inputmode="numeric" dir="ltr" value="${esc(settings.numPad)}" ${dis}></div><div><label class="lbl" for="ns">يبدأ الترقيم من</label><input id="ns" data-cset="numStart" inputmode="numeric" dir="ltr" value="${esc(settings.numStart)}" ${dis}></div><div><span class="lbl">مثال</span><b class="nex" dir="ltr">${esc((settings.numPrefix||'')+String(Math.max(+settings.numStart||1,1)).padStart(+settings.numPad||3,'0'))}</b></div></div><p class="note">يُطبَّق على الطلبيات الجديدة فقط. أرقام الطلبيات السابقة وشكلها لا تتغير.</p>
</div>`},
 drafts:{t:'حفظ المسودات',ic:'file-pen-line',c:3,sum:settings.draftSave==='auto'?'تلقائي':'اسألني',html:()=>`<span class="lbl">حفظ المسودات</span><div class="segc">${[['auto','تلقائي عند المغادرة'],['ask','اسألني عند المغادرة']].map(([v,t])=>`<button data-cdraft="${v}" aria-pressed="${settings.draftSave===v}" ${dis}>${t}</button>`).join('')}</div>
 `},
 notif:{t:'الإشعارات',ic:'bell',c:2,sum:'',html:()=>`<span class="lbl">الإشعارات داخل التطبيق</span>${[['backup','فشل النسخ الاحتياطي'],['sync','فشل مزامنة الإعدادات'],['unsynced','تنبيه البيانات غير المتزامنة'],['follow','تنبيهات المتابعات']].map(([k,t])=>`<label class="aopt"><input type="checkbox" data-notif="${k}" ${n[k]!==false?'checked':''} ${dis}><span><b>${t}</b></span></label>`).join('')}${ntPrefsHtml()}
 `},
 company:{t:'بيانات الشركة',ic:'building-2',c:1,sum:esc(settings.company||''),html:()=>`${!CO_EDIT?`<div class="item" style="align-items:center;flex-wrap:wrap"><span class="lprev" style="width:72px;height:52px;flex:none"><img src="${logoHero()}" alt=""></span><span class="grow" style="flex:1 1 55%;min-width:0"><b>${esc(settings.company||'—')}</b>${settings.cPhone?`<small style="display:block"><bdi dir="ltr">${esc(settings.cPhone)}</bdi></small>`:''}${settings.cEmail?`<small style="display:block;overflow-wrap:anywhere"><bdi dir="ltr">${esc(settings.cEmail)}</bdi></small>`:''}${settings.cAddr?`<small style="display:block">${esc(settings.cAddr)}</small>`:''}</span>${A?`<button class="btn" style="flex:1 0 100%;margin-top:8px" data-coedit><i data-lucide="pencil"></i>تعديل بيانات الشركة</button>`:''}</div>`:`
 ${[['company','اسم الشركة'],['cPhone','الهاتف'],['cAddr','العنوان'],['cEmail','البريد الإلكتروني']].map(([k,t])=>`<label class="lbl" for="cs_${k}">${t}</label><input id="cs_${k}" data-cset="${k}" value="${esc(settings[k]||'')}" ${dis} ${k==='cPhone'?'inputmode="tel" dir="ltr"':k==='cEmail'?'inputmode="email" dir="ltr"':''}>`).join('')}
 <span class="lbl">اللوغو</span><div class="logoset"><span class="lprev"><img src="${logoHero()}" alt="اللوغو الحالي"></span><button class="btn" data-logo ${dis}><i data-lucide="image-up"></i>تغيير اللوغو</button>${settings.logo?`<button class="btn" data-logox ${dis}>اللوغو الأصلي</button>`:''}</div>
 <span class="lbl">ألوان التطبيق</span><div class="grid2"><label class="clr"><input type="color" data-cset="green" value="${esc(settings.green)}" ${dis}><span>اللون الأساسي</span></label><label class="clr"><input type="color" data-cset="gold" value="${esc(settings.gold)}" ${dis}><span>لون التمييز</span></label></div>${settings.green!==CDEF.green||settings.gold!==CDEF.gold?`<button class="btn" data-colorx ${dis} style="margin-top:6px">الألوان الأصلية</button>`:''}
 <div class="row"><button class="btn main" data-cosave><i data-lucide="check"></i>حفظ</button><button class="btn" data-cocancel>إلغاء</button></div>`}
 `},
 accs:{more:1,t:'الأكسسوارات',ic:'lamp',c:2,admin:1,sum:'',html:()=>axHtml(dis)},sewm:{more:1,t:'موديلات الخياطة والمخدات',ic:'scissors',c:2,admin:1,sum:'',html:()=>dfHtml(dis)},models:{more:1,t:'موديلات الخشب',ic:'armchair',c:2,admin:1,sum:'',html:()=>dfHtml(dis)},lib:{more:1,t:'مكتبة الأقمشة',ic:'swatch-book',c:2,admin:1,sum:'',html:()=>dfHtml(dis)},woods:{more:1,t:'ألوان الخشب',ic:'palette',c:2,admin:1,sum:'',html:()=>dfHtml(dis)},
 defaults:{t:'المقاسات الافتراضية',ic:'ruler',c:2,sum:`<bdi dir="ltr">${{cm:'cm',m:'m',in:'in'}[settings.unit||'cm']}</bdi>`,admin:1,html:()=>dfHtml(dis)},
 steps:{t:'مراحل العمل',ic:'list-checks',c:3,admin:1,sum:(()=>{const D=(staff.depts||[]).filter(d=>d.name);let n=0;D.forEach(d=>SKINDS.forEach(([k])=>deptSteps(d.id,k).forEach(g=>n+=g.length)));return D.length+' أقسام · '+n+' مرحلة'})(),html:()=>''},
 att:{t:'أوقات العمل',ic:'calendar-clock',c:2,admin:1,sum:'ساعات العمل وأيام الراحة',html:()=>attSetHtml()},
 wxd:{t:'طقس الغد',ic:'cloud-sun',c:2,sum:'',go:'wx',html:()=>''},
 wx:{t:'تنبيهات الطقس',ic:'cloud-sun',c:2,admin:1,sum:window.WX_READY&&(wxCfg()||{}).on?'مفعّلة':'متوقفة',html:()=>wxSetHtml()},
 deal:{t:'العقود والدفعات',ic:'file-text',c:1,admin:1,sum:esc(settings.lName||''),html:()=>dlSetHtml(dis)},
 prices:{t:'أسعار العرض الافتراضية',ic:'tags',c:1,admin:1,sum:'القطع والستائر والتوصيل',html:()=>oqSetHtml()},
 gmap:{t:'خريطة Google',ic:'map-pin',c:3,admin:1,sum:'مكان بيت الزبون',html:()=>mapSetHtml()},
 labels:{t:'ملصقات القطع',ic:'tag',c:3,sum:C?`<bdi dir="ltr">${C.w}×${C.h}</bdi> مم`:'',admin:1,html:()=>lblCard()},
 sync:{t:'الاتصال والمزامنة',ic:'refresh-cw',c:1,sum:dtm(prefs.lastSync),html:()=>`<p class="note">يعمل التطبيق دون إنترنت: كل تعديل يُحفظ على الهاتف أولاً، ثم يُرسل تلقائياً عند عودة الاتصال.</p>
 <div class="item"><span class="grow"><b>آخر مزامنة ناجحة</b><small>${dtm(prefs.lastSync)}</small></span><button class="btn" data-syncnow><i data-lucide="refresh-cw"></i>مزامنة الآن</button></div>
 `},
 reset:{t:'استعادة الإعدادات الافتراضية',ic:'rotate-ccw',c:3,sum:'',html:()=>`<p class="note">تُعيد الألوان واللوغو والوحدة والترقيم والإشعارات وإعداداتك الشخصية إلى الأصل. لا تُحذف أي طلبية أو زبون أو منتج.</p><button class="btn" data-sreset>استعادة الإعدادات الافتراضية</button>`}}}
/* 14/12: four groups, in the manager's order */
const SET_GROUPS=[['إعدادات التطبيق',['look','notif','drafts']],['إعدادات الشركة',['company','prices','deal','att','wxd','wx','gmap','numbering']],['إعدادات الإنتاج',['steps','defaults','labels']],['إعدادات النظام',['sync','reset']]];
function vSettings(){/* a page opened by its old way (settings → defaults → a model) */if(SET_SEC==='defaults'&&DFT!=='home'&&DFT!=='salon')SET_SEC=DFT==='woods'?'woods':['lib','fabs','fsets'].includes(DFT)?'lib':['sews','cush'].includes(DFT)?'sewm':'models';if(SET_SEC==='lib'||SET_SEC==='woods')DFT='lib';
 const A=isAdmin(),S=setSecs(A),cur=SET_SEC&&S[SET_SEC]&&(A||!S[SET_SEC].admin)?S[SET_SEC]:null;if(!cur||!HOLD_SECS.includes(SET_SEC))SET_HOLD=null;else if(!SET_HOLD)holdStart();
 if(!cur){SET_SEC=null;return `${back('more','المزيد')}<h2 style="margin-top:10px">الإعدادات</h2>
 ${SET_GROUPS.map(([g,ids])=>{const L=ids.filter(id=>A||!S[id].admin);return L.length?`<h3 class="stg-h">${g}</h3><div class="stg-list">${L.map(id=>{const s=S[id];return `<button class="stg-row" ${s.go?`data-view="${s.go}"`:`data-setsec="${id}"`}><span class="stg-ic stg-c${s.c}"><i data-lucide="${s.ic}"></i></span><span class="stg-t"><b>${s.t}</b>${s.sum?`<small>${s.sum}</small>`:''}</span><i data-lucide="chevron-left" class="stg-go"></i></button>`}).join('')}</div>`:''}).join('')}`}
 const H=cur.html(),inn=cur.more&&/class="nav prev"/.test(H);/* a page inside has its own way back: only one button */
 return `${inn?'':`${cur.more?back('dsg','عناصر التصميم'):'<div class="srow"><button class="nav prev" data-setsec=""><i data-lucide="chevron-right"></i>الإعدادات</button></div>'}
 <div class="stg-head"><span class="stg-ic stg-c${cur.c} stg-big"><i data-lucide="${cur.ic}"></i></span><h2>${cur.t}</h2></div>`}
 ${H}${HOLD_SECS.includes(SET_SEC)&&!(cur.more&&(DFT==='sews'||DFT==='fronts'||DFT==='lib'&&LBX.t!=='w')&&!setDirty())&&!edNow()?`<div class="stg-bar"><button class="btn${setDirty()?' main':''}" data-hsave aria-disabled="${!setDirty()}"><i data-lucide="save"></i>حفظ التغييرات</button><button class="btn" data-hundo ${setDirty()?'':'hidden'}>تراجع</button></div>`:''}`}
function vBackup(){if(!isAdmin())return lockView('النسخ الاحتياطي');const ix=bkIndex(),fail=ix.lastErr&&(!ix.lastOk||ix.lastErr.at>ix.lastOk),kn={auto:'تلقائية',manual:'يدوية',safety:'نسخة أمان'};
 return `${back('more','المزيد')}<h2 style="margin-top:10px">النسخ الاحتياطي</h2>
 <div class="side"><p style="margin:0"><b>المزامنة</b> ترسل كل تعديل فوراً إلى أجهزتك. <b>النسخة الاحتياطية</b> صورة مستقلة مشفّرة لكل البيانات في لحظة معينة، تُستعمل للرجوع إليها.</p></div>
 <div class="item" style="margin-top:10px"><span class="grow"><b>آخر نسخة ناجحة</b><small>${dtm(ix.lastOk)}</small></span><button class="btn main" data-bknow ${bkBusy?'disabled':''}><i data-lucide="archive"></i>${bkBusy?'جارٍ النسخ…':'نسخة الآن'}</button></div>
 ${fail?`<div class="warn" role="alert"><b>فشل آخر نسخ احتياطي</b><p style="margin:4px 0 0">${esc(ix.lastErr.msg||'')} · ${dtm(ix.lastErr.at)}</p></div>`:''}
 ${!DB||!ASSETS?'<div class="warn">النسخ الاحتياطي يحتاج الاتصال بقاعدة بيانات التطبيق وتخزينه.</div>':''}
 <p class="note">تُحفظ آخر ${KEEPBK} نسخ دورية (يومية تلقائية أو يدوية)، وتُحذف الأقدم تلقائياً. النسخة المثبّتة دائمة. نسخ الأمان، التي تُنشأ قبل الاسترجاع والاستيراد وتحديث التطبيق، تُحفظ مستقلة ولا تدخل ضمن هذا العدد.</p>
 ${ix.list.map(e=>`<div class="item bk"><span class="ic"><i data-lucide="${ix.pinned===e.id?'pin':'archive'}"></i></span><span class="grow"><b>${dtm(e.at)} · <span>${kn[e.kind]||e.kind}</span>${ix.pinned===e.id?' · <span>دائمة</span>':''}</b><small>${esc(e.reason||'')}</small><small>${e.counts?`${e.counts.orders} <span>طلبية</span> · ${e.counts.clients} <span>زبون</span> · ${(e.media||[]).length} <span>ملف وسائط</span> · `:''}${mb(e.size||0)} · ${e.verified?'<span class="okc">تم التحقق ✓</span>':'<span>لم يُتحقق</span>'} · <span>مشفّرة</span></small></span>
  <span class="bka"><button class="btn" data-bkverify="${e.id}">تحقق</button><button class="btn" data-bkpin="${e.id}">${ix.pinned===e.id?'إلغاء التثبيت':'تثبيت'}</button><button class="btn" data-bkrestore="${e.id}">استرجاع</button></span></div>`).join('')||'<div class="empty">لا توجد نسخ بعد.</div>'}
 <p class="note">الاسترجاع يعيد كل البيانات إلى حالة النسخة المختارة، مع نسخة أمان قبله.</p>`}
/* «نقل البيانات» (was «التصدير والاستيراد», 13/12): two tabs, compact rows with switches, button fixed above the tab bar */
let XTAB='ex';
const xRow=(attr,ic,t,on,radio)=>`<button class="xr" ${attr} role="${radio?'radio':'switch'}" aria-checked="${!!on}"><i data-lucide="${ic}"></i><span class="xrt">${t}</span>${radio?`<i data-lucide="${on?'circle-check':'circle'}" class="xrd${on?' on':''}"></i>`:`<span class="xsw${on?' on':''}"></span>`}</button>`;
const XDATA=[['orders','clipboard-list','الطلبيات'],['trash','trash-2','الطلبيات المحذوفة'],['clients','users','الزبائن'],['follows','list-checks','المتابعات'],['meta','settings','الأقسام والإعدادات']];
const XFMT=[['xlsx','file-spreadsheet','Excel'],['csv','file-text','CSV'],['json','braces','JSON'],['zip','file-archive','ZIP شامل']];
const xPer=()=>XS.per||(XS.from||XS.to?'custom':'all');
function vXport(){if(!isAdmin())return lockView('نقل البيانات');const S=XS.sel,r=IMP,tab=XTAB,n=XDATA.filter(x=>S[x[0]]).length,all=n===XDATA.length;
 const top=`${back('more','المزيد')}<h2 style="margin-top:6px">نقل البيانات</h2><div class="xtabs" role="tablist">${[['ex','download','التصدير'],['im','upload','الاستيراد']].map(([k,ic,t])=>`<button role="tab" data-xtab="${k}" aria-selected="${tab===k}"><i data-lucide="${ic}"></i>${t}</button>`).join('')}</div>`;
 if(tab==='ex')return top+`
 <div class="xh"><span>البيانات</span><button class="xlink" data-xall>${all?'إلغاء تحديد الكل':'تحديد الكل'}</button></div>
 <div class="xl">${XDATA.map(([k,ic,t])=>xRow(`data-xs="${k}"`,ic,t,S[k])).join('')}</div>
 <div class="xh"><span>الفترة</span></div>
 <div class="xl">${xRow('data-xper="all"','calendar','كل الفترات',xPer()==='all',1)}${xRow('data-xper="custom"','calendar-range','فترة مخصصة',xPer()==='custom',1)}</div>
 ${xPer()==='custom'?`<div class="xdates"><label><small>من</small><input type="date" data-xfrom value="${esc(XS.from)}"></label><label><small>إلى</small><input type="date" data-xto value="${esc(XS.to)}"></label></div><p class="note">حسب تاريخ حالة الطلبية.</p>`:''}
 <div class="xh"><span>الصيغة</span></div>
 <div class="xl">${XFMT.map(([v,ic,t])=>xRow(`data-xfmt="${v}"`,ic,t,XS.fmt===v,1)).join('')}${XS.fmt==='zip'?xRow('data-xmed','image','تضمين الصور والتسجيلات بصيغها الأصلية',XS.media):''}</div>
 <div class="xh"><span>الحماية</span></div>
 <div class="xl">${xRow('data-xprot','lock','حماية الملف بكلمة مرور',XS.prot)}</div>
 ${XS.prot?`<input id="xpw" class="xpw" data-xpw type="password" value="${esc(XS.pw)}" autocomplete="new-password" dir="ltr" placeholder="كلمة المرور" aria-label="كلمة المرور"><p class="note">يصبح الملف ZIP محمياً يُفتح في Windows وmacOS وبرامج الضغط.</p>`:''}
 ${XS.last?`<p class="okline">آخر تصدير: ${esc(XS.last.name)} · ${mb(XS.last.size)}</p>`:''}
 <div class="xcta"><button class="btn${n?' main':''}" data-xgo aria-disabled="${!n}"><i data-lucide="download"></i>تصدير${n?` (${n})`:''}</button></div>`;
 return top+`<p class="note xnote">يقبل ملف تصدير التطبيق (JSON أو ZIP)، أو ملف Excel/CSV للزبائن. لا يُحذف أي شيء موجود، وتُنشأ نسخة أمان قبل الاستيراد.</p>
 ${r?`<div class="side" id="impv"><h3>معاينة: <span dir="auto">${esc(r.name)}</span></h3>
  <table class="itab"><tr><th></th><th>جديد</th><th>مكرر</th></tr><tr><td>الطلبيات</td><td>${r.newO.length}</td><td>${r.dup.orders.length}</td></tr><tr><td>الزبائن</td><td>${r.newC.length}</td><td>${r.dup.clients.length}</td></tr>${(r.follows||[]).length?`<tr><td>المتابعات</td><td>${r.follows.filter(f=>![...follows,...ftrash].some(x=>x.id===f.id)).length}</td><td>${r.follows.filter(f=>[...follows,...ftrash].some(x=>x.id===f.id)).length}</td></tr>`:''}</table>
  ${r.renum?`<p class="note">${r.renum} <span>طلبية رقمها مستعمل هنا، ستأخذ رقماً جديداً.</span></p>`:''}${Object.keys(r.media).length?`<p class="note">${Object.keys(r.media).length} <span>ملف وسائط مرفق.</span></p>`:''}
  <ul class="ilist">${[...r.newO.map(o=>'طلبية: '+dn(o.client)),...r.newC.map(c=>'زبون: '+dn(c)+(c.phone?' · '+c.phone:''))].slice(0,12).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
  <div class="xl">${xRow('data-xupdt','refresh-cw','تحديث العناصر المكررة بالنسخة المستوردة',r.upd)}</div><p class="note">بدون هذا الخيار تُتجاهل المكررات ولا يُستبدل شيء.</p></div>`:''}
 <div class="xcta">${r?`<button class="btn main" data-xapply ${r.newO.length+r.newC.length+(r.follows||[]).length+(r.upd?r.dup.orders.length+r.dup.clients.length:0)?'':'disabled'}>استيراد</button><button class="btn" data-xcancel>إلغاء</button>`:`<button class="btn main" data-ximp><i data-lucide="upload"></i>اختيار ملف للاستيراد</button>`}</div>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-xtab],[data-xs],[data-xall],[data-xper],[data-xmed],[data-xprot],[data-xupdt]');if(!b||!b.closest('#app'))return;const d=b.dataset;
 if(d.xtab)XTAB=d.xtab;else if(d.xs)XS.sel[d.xs]=XS.sel[d.xs]?0:1;else if(d.xall!=null){const on=!XDATA.every(x=>XS.sel[x[0]]);XDATA.forEach(x=>{XS.sel[x[0]]=on?1:0})}
 else if(d.xper){XS.per=d.xper;if(d.xper==='all'){XS.from='';XS.to=''}}else if(d.xmed!=null)XS.media=XS.media?0:1;else if(d.xprot!=null){XS.prot=!XS.prot;if(!XS.prot)XS.pw=''}
 else if(d.xupdt!=null&&IMP)IMP.upd=!IMP.upd;render(true)});

/* V7 stage 1 */
