
/* ======================================================================
   CNC files library (18/12) — one document per job in docs col «cnc» (the manager writes, every active
   account reads); the machine files are stored like the recordings (JSON packages in the media bucket).
   Shown as folders by kind of work. The manager can send a job to workers (it then sits on top of their
   page under «أُرسل إليك»), link it to an order (shown at the bottom of the order page) or share the file
   outside the app. Workers see the whole library and download.
   ====================================================================== */
let CNC=load('asalat-cnc',[]),CNSEEN=load('asalat-cnc-seen',{}),CNX={edit:null,open:{},busy:null,send:null,files:null};
const CNC_CATS=['المساند','الديكور','البوكسات','الأقواس','الطاولات'];
/* 18/12: folders inside folders, three levels. A job's «cat» is its path («المساند/مستقيم/سادة»). The list of folders
   (so an empty one, a renamed one or a deleted default is remembered) lives in the doc cnc/_folders; until it is first
   written, the five default folders stand. Every folder a job sits in exists, whatever the list says. */
let CNF=load('asalat-cnc-f',null);CNX.path=[];CNX.pick=null;CNX.ren=null;
const CNC_DEPTH=3,cncP=s=>String(s||'').split('/').map(x=>x.trim()).filter(Boolean).slice(0,CNC_DEPTH),cncJ=p=>p.join('/'),cncShow=s=>cncP(s).join(' ‹ ');
function cncAll(){const S=new Set(CNF&&Array.isArray(CNF.list)?CNF.list.map(x=>cncJ(cncP(x))).filter(Boolean):CNC_CATS);CNC.forEach(j=>{const q=cncP(j.cat);for(let i=1;i<=q.length;i++)S.add(cncJ(q.slice(0,i)))});[...S].forEach(x=>{const q=cncP(x);for(let i=1;i<q.length;i++)S.add(cncJ(q.slice(0,i)))});return [...S]}
const cncKids=path=>{const d=cncP(path).length;return cncAll().filter(x=>{const q=cncP(x);return q.length===d+1&&(!d||x.startsWith(path+'/'))}).map(x=>cncP(x)[d])};
const cncIn=(j,path)=>{const c=cncJ(cncP(j.cat));return c===path||c.startsWith(path+'/')},cncCount=path=>CNC.filter(j=>cncIn(j,path)).length;
async function cncFSave(list){const d={id:'_folders',list:[...new Set(list)],upd:Date.now()};await DB.collection('cnc').doc('_folders').set(d);CNF=d;store('asalat-cnc-f',CNF)}
async function cncFAdd(parent,name){name=String(name||'').replace(/\//g,' ').trim();const q=[...cncP(parent),name];if(!name){toast('اكتب اسم المجلد');return null}if(cncP(parent).length>=CNC_DEPTH){toast('ثلاثة مستويات على الأكثر');return null}const path=cncJ(q);if(cncAll().includes(path))return path;
 try{await cncFSave([...cncAll(),path]);return path}catch(e){toast('تعذّر إنشاء المجلد، تحقق من الاتصال');return null}}
async function cncFRename(path,name){name=String(name||'').replace(/\//g,' ').trim();const q=cncP(path),np=cncJ([...q.slice(0,-1),name]);if(!name){toast('اكتب اسم المجلد');return false}if(np===path)return true;if(cncAll().includes(np)){toast('يوجد مجلد بهذا الاسم');return false}
 const mv=x=>x===path?np:x.startsWith(path+'/')?np+x.slice(path.length):x;
 /* the new place first, so a snapshot landing between the writes does not throw the page back to the first level */
 try{const L=cncAll().map(mv),J=CNC.filter(j=>cncIn(j,path));await cncFSave([...L,path]);if(cncJ(CNX.path)===path||cncJ(CNX.path).startsWith(path+'/'))CNX.path=cncP(mv(cncJ(CNX.path)));for(const j of J)await cncPut(Object.assign({},j,{cat:mv(cncJ(cncP(j.cat))),upd:Date.now()}));await cncFSave(L);return true}catch(e){toast('تعذّرت إعادة التسمية، تحقق من الاتصال');return false}}
async function cncFDel(path){if(cncCount(path)){toast('المجلد فيه ملفات. انقلها أو احذفها أولاً');return}if(!(await askDlg({title:'حذف المجلد',msg:`سيُحذف المجلد «${cncShow(path)}»${cncKids(path).length?' وما بداخله من مجلدات فارغة':''}.`,ok:'حذف',danger:true})))return;
 try{await cncFSave(cncAll().filter(x=>x!==path&&!x.startsWith(path+'/')));CNX.path=cncP(path).slice(0,-1);render();toast('تم حذف المجلد')}catch(e){toast('تعذّر الحذف، تحقق من الاتصال')}}
/* 26/12 (asked): the CNC files are for the carpentry only (the department whose name says so, as for the sheets): not shown to the other workers */
function cncDep(w){try{return tplGuess(dName(((staff.workers||[]).find(x=>x.id===w)||{}).dept)||'')==='carp'}catch(e){return false}}
function cncSee(){return CANW()||cncDep(fMe())}
const cncMine=j=>{const me=fMe();return !!me&&(j.to||[]).includes(me)};
function cncUnseen(){try{return CANW()||!cncSee()?0:CNC.filter(j=>cncMine(j)&&(j.sent||0)>(CNSEEN[j.id]||0)).length}catch(e){return 0}}
function subCnc(){if(!DB||subCnc.on||!window.AUTH||!AUTH.active())return;subCnc.on=1;
 try{DB.collection('cnc').onSnapshot(s=>{const A=s.docs.map(d=>d.data()).filter(x=>x&&x.id);CNF=A.find(x=>x.id==='_folders')||null;store('asalat-cnc-f',CNF);CNC=A.filter(x=>x.id[0]!=='_').sort((a,b)=>(b.ts||0)-(a.ts||0));store('asalat-cnc',CNC);if((view==='cnc'&&!CNX.edit)||view==='order'||view==='more')render(true)},()=>{})}catch(e){}}
if(window.AUTH&&AUTH.ready)AUTH.ready.then(()=>{const go=()=>{if(DB&&AUTH.active())subCnc();else setTimeout(go,700)};go()});
/* 18/12: the card as titled lines (المقاس / الخشب / الرأس / الملفات), a large picture, the buttons as icons beside «تحميل»;
   no «sent to» line and no WhatsApp button on the card (sharing outside is inside «إرسال») */
function cncKV(j){const m=[];if(j.dim)m.push(['المقاس',j.dim+' سم']);if(j.mat)m.push(['الخشب',j.mat]);if(j.tool)m.push(['الرأس',j.tool]);if((j.files||[]).length>1)m.push(['الملفات',j.files.length+' ملفات']);return m}
function cncText(j){return [j.name,...cncKV(j).map(([k,v])=>k+': '+v),j.note?'ملاحظة: '+j.note:''].filter(Boolean).join('\n')}
function cncRow(j,o={}){const M=CANW(),nf=(j.files||[]).length,os=(j.oids||[]).map(id=>{const x=orders.find(y=>y.id===id);return x&&x.no?'طلبية '+x.no:''}).filter(Boolean).join('، ');
 return `<div class="cncrow" data-cncid="${j.id}"><div class="cnctop">${j.pv?`<img class="cncpv" src="${esc(j.pv)}" alt="">`:`<span class="cncpv"><i data-lucide="file-cog"></i></span>`}<div class="grow"><b>${esc(j.name)}</b><div class="cnckv">${cncKV(j).map(([k,v])=>`<span>${k}</span><b>${esc(v)}</b>`).join('')}</div></div></div>${j.note?`<small class="cncnote">${esc(j.note)}</small>`:''}${os&&!o.plain?`<small class="cncto">${esc(os)}</small>`:''}
 <div class="cncacts"><button class="btn main" data-cncdl="${j.id}" ${nf?'':'disabled'}><i data-lucide="download"></i>تحميل</button>${M&&!o.plain?`<button class="btn cncsm" data-cncsend="${j.id}" aria-label="إرسال"><i data-lucide="send"></i></button><button class="btn cncsm" data-cncedit="${j.id}" aria-label="تعديل"><i data-lucide="pencil"></i></button>`:''}</div></div>`}
function vCnc(){if(CNX.edit)return vCncEdit();const M=CANW(),mine=M?[]:CNC.filter(cncMine);
 if(mine.length){mine.forEach(j=>CNSEEN[j.id]=j.sent||Date.now());store('asalat-cnc-seen',CNSEEN)}
 if(CNX.path.length&&!cncAll().includes(cncJ(CNX.path)))CNX.path=[];
 const P=CNX.path,path=cncJ(P),root=!P.length,kids=cncKids(path);
 let h=`<div class="srow">${root?`<button class="nav prev" data-view="more"><i data-lucide="chevron-right"></i>المزيد</button>`:`<button class="nav prev" data-cncgo="${esc(cncJ(P.slice(0,-1)))}"><i data-lucide="chevron-right"></i>${esc(P.length>1?P[P.length-2]:'ملفات CNC')}</button>`}</div><div class="clhd" style="margin-top:10px"><h2>${esc(root?'ملفات CNC':P[P.length-1])}</h2>${M?`<button class="btn main" data-cncnew><i data-lucide="plus"></i>ملف</button>`:''}</div>`;
 if(!root)h+=`<div class="cnccrumb"><button data-cncgo="">ملفات CNC</button>${P.map((k,i)=>`<i>‹</i><button data-cncgo="${esc(cncJ(P.slice(0,i+1)))}" ${i===P.length-1?'disabled':''}>${esc(k)}</button>`).join('')}</div>`;
 if(root&&mine.length)h+=`<h3 class="cnch">أُرسل إليك</h3>${mine.map(j=>cncRow(j)).join('')}<h3 class="cnch">المكتبة</h3>`;
 /* the first level as squares, the deeper ones as rows; each with the count of the files inside */
 if(root)h+=`<div class="cnctiles">${kids.map(k=>`<button class="cnctile" data-cncgo="${esc(k)}"><i data-lucide="folder"></i><b>${esc(k)}</b><small>${cncCount(k)} ملفات</small></button>`).join('')}${M?`<button class="cnctile add" data-cncfnew=""><i data-lucide="folder-plus"></i><b>مجلد جديد</b></button>`:''}</div>`;
 else h+=kids.map(k=>{const q=cncJ([...P,k]);return `<button class="cncfrow" data-cncgo="${esc(q)}"><i data-lucide="folder"></i><b>${esc(k)}</b><em>${cncCount(q)}</em><i data-lucide="chevron-left"></i></button>`}).join('');
 const here=CNC.filter(j=>cncJ(cncP(j.cat))===path);h+=here.map(j=>cncRow(j)).join('');
 if(!root&&!kids.length&&!here.length)h+=`<div class="empty">هذا المجلد فارغ.</div>`;
 if(root&&!CNC.length&&!M)h+=`<div class="empty">لا توجد ملفات CNC بعد.</div>`;
 if(M&&!root)h+=`<div class="row cncfacts">${P.length<CNC_DEPTH?`<button class="btn" data-cncfnew="${esc(path)}"><i data-lucide="folder-plus"></i>مجلد داخله</button>`:''}<button class="btn" data-cncfren="${esc(path)}"><i data-lucide="pencil"></i>إعادة تسمية</button><button class="btn" data-cncfdel="${esc(path)}" style="color:#d04545"><i data-lucide="trash-2"></i>حذف المجلد</button></div>`;
 return h}
/* the folder window: one level at a time — tap a folder to go inside, «اختيار» takes the one you are in */
function cncPickSheet(){const K=CNX.pick;if(!K)return;const P=K.cur,path=cncJ(P),kids=cncKids(path),ren=K.mode==='ren',nw=K.mode==='new';
 if(ren||nw){cncSheet(`<h3 id="shtt">${ren?'إعادة تسمية المجلد':'مجلد جديد'+(P.length?' داخل «'+esc(P[P.length-1])+'»':'')}</h3><div class="shb"><label class="lbl" for="cncfname">اسم المجلد</label><input id="cncfname" value="${ren?esc(P[P.length-1]):''}" autocomplete="off"></div><div class="row" style="margin:12px 16px 0"><button class="btn main" data-cncfok>${ren?'حفظ':'إضافة'}</button><button class="btn" data-cncx>إلغاء</button></div>`);const el=$('#cncfname');if(el)setTimeout(()=>el.focus(),50);return}
 cncSheet(`<h3 id="shtt">اختر المجلد</h3><div class="shb"><div class="cnccrumb"><button data-cncin="">كل المجلدات</button>${P.map((k,i)=>`<i>‹</i><button data-cncin="${esc(cncJ(P.slice(0,i+1)))}" ${i===P.length-1?'disabled':''}>${esc(k)}</button>`).join('')}</div>
 ${P.length?`<button class="btn main" data-cncsel="${esc(path)}" style="width:100%;margin-top:8px"><i data-lucide="check"></i>اختيار «${esc(P[P.length-1])}»</button>`:''}
 ${kids.map(k=>{const q=cncJ([...P,k]),leaf=P.length+1>=CNC_DEPTH;return `<button class="cncfrow" ${leaf?'data-cncsel':'data-cncin'}="${esc(q)}"><i data-lucide="folder"></i><b>${esc(k)}</b><em>${cncCount(q)}</em>${leaf?'':'<i data-lucide="chevron-left"></i>'}</button>`}).join('')||(P.length?'<p class="note">لا مجلدات داخل هذا المجلد.</p>':'')}
 ${P.length<CNC_DEPTH?`<div class="cncnewf"><input id="cncfnew" placeholder="مجلد جديد${P.length?' داخل «'+esc(P[P.length-1])+'»':''}…" autocomplete="off"><button class="btn" data-cncfadd><i data-lucide="plus"></i>إضافة</button></div>`:''}</div><button class="btn cancel" data-cncx>إغلاق</button>`)}
function vCncEdit(){const e=CNX.edit,F=(k,l,ph,x='')=>`<label class="lbl" for="cn${k}">${l}</label><input id="cn${k}" data-cncf="${k}" value="${esc(e[k]||'')}" placeholder="${ph}" autocomplete="off" ${x}>`;
 return `<div class="srow"><button class="nav prev" data-cnccancel><i data-lucide="chevron-right"></i>ملفات CNC</button></div><h2 style="margin-top:10px">${e.isNew?'ملف CNC جديد':'تعديل الملف'}</h2>
 ${F('name','اسم العمل','مثال: نقش مسند درج')}
 <label class="lbl">نوع العمل (المجلد)</label><button type="button" class="cncfbtn" data-cncfpick><i data-lucide="folder"></i><span class="${e.cat?'':'ph'}">${e.cat?esc(cncShow(e.cat)):'اختر المجلد'}</span><i data-lucide="chevron-down"></i></button>
 ${F('dim','مقاس العمل (سم)','مثال: 60 × 28','dir="ltr" lang="en"')}${F('mat','الخشب والسمك','مثال: MDF 18')}${F('tool','رأس القطع','مثال: 6 مم')}
 <label class="lbl" for="cnnote">ملاحظة للعامل</label><textarea id="cnnote" data-cncf="note" rows="2">${esc(e.note||'')}</textarea>
 <label class="lbl">صورة المعاينة</label><div class="srow">${e.pv?`<img class="cncpv big" src="${esc(e.pv)}" alt="">`:''}<button class="btn" data-cncpick="pv"><i data-lucide="image"></i>${e.pv?'تغيير الصورة':'اختيار صورة'}</button>${e.pv?`<button class="btn" data-cncnopv><i data-lucide="x"></i>حذف</button>`:''}</div>
 <label class="lbl">ملفات التشغيل</label>${[...e.files.map((m,i)=>[m.name,m.size,'o'+i]),...e.add.map((f,i)=>[f.name,f.size,'n'+i])].map(([n,s,k])=>`<div class="item cncfile"><span class="ic"><i data-lucide="file"></i></span><div class="grow"><b dir="ltr">${esc(n)}</b><small>${mb(s||0)}${k[0]==='n'?' · جديد':''}</small></div><button class="btn cncsm" data-cncrm="${k}" aria-label="حذف"><i data-lucide="trash-2"></i></button></div>`).join('')||'<p class="note">لم تُضف ملفات بعد.</p>'}
 <div class="srow" style="margin-top:8px"><button class="btn" data-cncpick="files"><i data-lucide="paperclip"></i>إضافة ملف تشغيل</button></div>
 <div class="row" style="margin-top:18px"><button class="btn main" data-cncsave ${CNX.busy?'disabled':''}><i data-lucide="check"></i>${CNX.busy?esc(CNX.busy):'حفظ'}</button><button class="btn" data-cnccancel ${CNX.busy?'disabled':''}>إلغاء</button></div>
 ${e.isNew?'':`<div class="row" style="margin-top:10px"><button class="btn" data-cncdel="${e.id}" style="color:#d04545" ${CNX.busy?'disabled':''}><i data-lucide="trash-2"></i>حذف هذا العمل</button></div>`}`}
function cncNew(j){CNX.edit=j?{id:j.id,name:j.name||'',cat:j.cat||'',dim:j.dim||'',mat:j.mat||'',tool:j.tool||'',note:j.note||'',pv:j.pv||'',files:(j.files||[]).slice(),add:[],gone:[]}:{isNew:true,id:'cn'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),name:'',cat:'',dim:'',mat:'',tool:'',note:'',pv:'',files:[],add:[],gone:[]};if(!j)CNX.edit.cat=cncJ(CNX.path);view='cnc';render();window.scrollTo(0,0)}
async function cncPut(j){await DB.collection('cnc').doc(j.id).set(j);const i=CNC.findIndex(x=>x.id===j.id);if(i>=0)CNC[i]=j;else CNC.unshift(j);store('asalat-cnc',CNC)}
async function cncSave(){const e=CNX.edit;if(!e||CNX.busy)return;const name=String(e.name||'').trim();if(!name){toast('اكتب اسم العمل');return}if(!e.files.length&&!e.add.length){toast('أضف ملف تشغيل واحداً على الأقل');return}
 if(!DB||!ASSETS||!navigator.onLine){toast('يلزم الاتصال بالإنترنت لحفظ الملف');return}
 const big=e.add.find(f=>f.size>MAXMEDIA);if(big){toast('الملف أكبر من '+mb(MAXMEDIA));return}
 const paint=t=>{CNX.busy=t;if(view==='cnc'&&CNX.edit===e)render(true)};paint('جارٍ الرفع…');
 try{const up=[];for(let i=0;i<e.add.length;i++){const f=e.add[i],m={id:'m'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),kind:'file',type:f.type||'',name:f.name||'file',size:f.size,ts:Date.now(),parts:[]};paint(`جارٍ الرفع ${i+1}/${e.add.length}…`);await mUpload(m,f,null,null);mediaMem[m.id]=f;try{await IDB.put(m.id,f)}catch(x){}up.push(m)}
  const old=CNC.find(x=>x.id===e.id)||{},j={id:e.id,name,cat:cncJ(cncP(e.cat)),dim:String(e.dim||'').trim(),mat:String(e.mat||'').trim(),tool:String(e.tool||'').trim(),note:String(e.note||'').trim(),pv:e.pv||'',files:[...e.files,...up].map(m=>({id:m.id,kind:'file',type:m.type||'',name:m.name||'',size:m.size||0,parts:(m.parts||[]).slice(),psz:m.psz||PART})),to:old.to||[],oids:old.oids||[],sent:old.sent||0,ts:old.ts||Date.now(),upd:Date.now()};
  await cncPut(j);if(j.cat&&CNF&&!(CNF.list||[]).includes(j.cat))try{await cncFSave(cncAll())}catch(x){}e.gone.forEach(m=>dropMedia(m));CNX.busy=null;CNX.edit=null;CNX.path=cncP(j.cat);render();toast('تم حفظ ملف CNC')}
 catch(x){CNX.busy=null;render(true);toast(x&&x.code==='quota_exceeded'?'المساحة ممتلئة، احذف بيانات قديمة':'تعذّر الحفظ، حاول مرة أخرى')}}
async function cncDel(id){const j=CNC.find(x=>x.id===id);if(!j||!CANW())return;if(!(await askDlg({title:'حذف ملف CNC',msg:`سيُحذف «${j.name}» مع ملفاته من عند الجميع.`,ok:'حذف',danger:true})))return;
 try{await DB.collection('cnc').doc(id).delete();(j.files||[]).forEach(m=>dropMedia(m));CNC=CNC.filter(x=>x.id!==id);store('asalat-cnc',CNC);CNX.edit=null;render();toast('تم الحذف')}catch(e){toast('تعذّر الحذف، حاول مرة أخرى')}}
async function cncBlob(m){let b=mediaMem[m.id]||await IDB.get(m.id);if(!b){b=await fetchMedia(m);mediaMem[m.id]=b}return b}
async function cncGet(j,m,share){const btn=document.querySelector(`[data-cncid="${j.id}"] [data-cncdl]`);if(cncGet.busy)return;cncGet.busy=1;toast('جارٍ تجهيز الملف…');
 try{const b=await cncBlob(m),name=m.name||(j.name+'.nc');
  if(share){let f=null;try{f=new File([b],name,{type:m.type||'application/octet-stream'})}catch(e){}
   if(f&&navigator.canShare&&navigator.canShare({files:[f]})){const text=cncText(j);try{await navigator.clipboard.writeText(text)}catch(e){}try{await navigator.share({files:[f],title:j.name,text});toast('تمت المشاركة')}catch(e){if(!(e&&e.name==='AbortError'))toast('تعذّرت المشاركة')}return}
   toast('المشاركة المباشرة غير متاحة هنا، سيُحمَّل الملف لترسله')}
  const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=name;a.rel='noopener';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);if(!share)toast('تم تحميل «'+name+'»')}
 catch(e){toast(navigator.onLine?'تعذّر تحميل الملف':'لا يوجد اتصال، والملف غير محفوظ على هذا الهاتف')}finally{cncGet.busy=0}}
function cncSheet(h){$('#shbox').innerHTML=h;$('#shsheet').hidden=false;icons()}
function cncFilesSheet(j,share){CNX.files={id:j.id,share};cncSheet(`<h3 id="shtt">${esc(j.name)}</h3><div class="shb">${(j.files||[]).map((m,i)=>`<div class="item cncfile"><span class="ic"><i data-lucide="file"></i></span><div class="grow"><b dir="ltr">${esc(m.name)}</b><small>${mb(m.size||0)}</small></div><button class="btn main" data-cncfile="${i}"><i data-lucide="${share?'share-2':'download'}"></i>${share?'مشاركة':'تحميل'}</button></div>`).join('')}</div><button class="btn cancel" data-cncx>إغلاق</button>`)}
function cncAct(id,share){const j=CNC.find(x=>x.id===id);if(!j||!(j.files||[]).length)return;if(j.files.length===1)cncGet(j,j.files[0],share);else cncFilesSheet(j,share)}
function cncSendSheet(id){const j=CNC.find(x=>x.id===id);if(!j)return;const S=CNX.send=CNX.send&&CNX.send.id===id?CNX.send:{id,to:new Set(j.to||[]),oids:new Set(j.oids||[])};
 const os=orders.filter(o=>o.status==='saved'&&(S.oids.has(o.id)||stageOf(o)!=='done')).slice(0,40);
 cncSheet(`<h3 id="shtt">إرسال «${esc(j.name)}»</h3><div class="shb"><p class="note">العامل المختار يجد الملف أعلى صفحة «ملفات CNC» عنده.</p>
 ${(staff.workers||[]).filter(w=>cncDep(w.id)).map(w=>`<label class="cncck"><input type="checkbox" data-cncw="${esc(w.id)}" ${S.to.has(w.id)?'checked':''}><span>${esc(w.name)}${dName(w.dept)?` · <small>${esc(dName(w.dept))}</small>`:''}</span></label>`).join('')||'<p class="note">لا يوجد عمال في قسم النجارة.</p>'}
 <h4 class="cnch">ربط بطلبية</h4><p class="note">يظهر الملف أسفل صفحة الطلبية لكل من يفتحها.</p>
 ${os.map(o=>`<label class="cncck"><input type="checkbox" data-cnco="${o.id}" ${S.oids.has(o.id)?'checked':''}><span>${esc((o.no?o.no+' · ':'')+dn(o.client))}</span></label>`).join('')||'<p class="note">لا توجد طلبيات جارية.</p>'}
 <h4 class="cnch">خارج التطبيق</h4><p class="note">يُرسل الملف ومعه المعلومات والملاحظة (واتساب أو غيره). النص يُنسخ أيضاً لتلصقه إن لم يظهر مع الملف.</p><button class="btn" data-cncwa="${j.id}" style="width:100%"><i data-lucide="share-2"></i>مشاركة الملف مع المعلومات</button></div>
 <div class="row" style="margin:12px 16px 0"><button class="btn main" data-cncsendok>حفظ وإرسال</button><button class="btn" data-cncx>إلغاء</button></div>`)}
async function cncSendOk(){const S=CNX.send,j=S&&CNC.find(x=>x.id===S.id);if(!j)return;const to=[...S.to],oids=[...S.oids],fresh=to.some(w=>!(j.to||[]).includes(w));
 try{await cncPut(Object.assign({},j,{to,oids,sent:fresh?Date.now():j.sent||0,upd:Date.now()}));CNX.send=null;$('#shsheet').hidden=true;render(true);toast(to.length||oids.length?'تم الإرسال':'تم الحفظ')}catch(e){toast('تعذّر الإرسال، تحقق من الاتصال')}}
/* the jobs linked to an order, at the bottom of its page */
/* 19/12: on the order page the card is small (one line of info). Workers get «تحميل». The manager gets a ⋮ menu instead
   (تحميل / إلغاء الربط — a question first, then «تراجع» for a few seconds; the file stays in the library) and a «ربط ملف»
   button beside the title to link library files to this order from here. */
function cncMini(j,oid){const M=CANW(),nf=(j.files||[]).length,meta=cncKV(j).map(x=>x[1]).join(' · ');
 return `<div class="cncrow cncmini" data-cncid="${j.id}">${M?`<button class="cncdots" data-cncmenu="${j.id}" aria-haspopup="menu" aria-expanded="false" aria-label="خيارات «${esc(j.name)}»"><i data-lucide="more-vertical"></i></button><div class="cncmenu" role="menu" hidden><button role="menuitem" data-cncdl="${j.id}" ${nf?'':'disabled'}><i data-lucide="download"></i>تحميل</button><button role="menuitem" class="dang" data-cncunl="${j.id}" data-oid="${oid}"><i data-lucide="unlink"></i>إلغاء الربط بهذه الطلبية</button></div>`:''}<div class="cnctop">${j.pv?`<img class="cncpv" src="${esc(j.pv)}" alt="">`:`<span class="cncpv"><i data-lucide="file-cog"></i></span>`}<div class="grow"><b>${esc(j.name)}</b>${meta?`<small>${esc(meta)}</small>`:''}${j.note?`<small class="cncnote">${esc(j.note)}</small>`:''}</div></div>
 ${M?'':`<div class="cncacts"><button class="btn main" data-cncdl="${j.id}" ${nf?'':'disabled'}><i data-lucide="download"></i>تحميل</button></div>`}</div>`}
function cncOrderHtml(oid){let L=[],M=false;if(!cncSee())return'';try{L=CNC.filter(j=>(j.oids||[]).includes(oid));M=CANW()&&CNC.length>0}catch(e){}if(!L.length&&!M)return'';
 /* 19/12: folded on the order page; opens on a tap (stays open while one is on this order) */
 return `<details class="cncord cncfoldo" data-cncordf ${CNX.ordOpen===oid?'open':''}><summary><i data-lucide="file-cog"></i><b>ملفات CNC لهذه الطلبية</b><em>${L.length}</em><i data-lucide="chevron-down"></i></summary>${M?`<div class="cncordhd"><button class="btn" data-cnclink="${oid}"><i data-lucide="plus"></i>ربط ملف</button></div>`:''}${L.map(j=>cncMini(j,oid)).join('')||'<p class="note">لا ملفات مربوطة بهذه الطلبية.</p>'}</details>`}
function cncLinkSheet(oid){const K=CNX.link=CNX.link&&CNX.link.oid===oid?CNX.link:{oid,set:new Set(CNC.filter(j=>(j.oids||[]).includes(oid)).map(j=>j.id))};
 cncSheet(`<h3 id="shtt">ربط ملفات CNC بالطلبية</h3><div class="shb"><p class="note">أشّر على الملفات التي تظهر في هذه الطلبية.</p>${CNC.slice().sort((a,b)=>cncJ(cncP(a.cat)).localeCompare(cncJ(cncP(b.cat)),'ar')||String(a.name).localeCompare(String(b.name),'ar')).map(j=>`<label class="cncck"><input type="checkbox" data-cnclk="${j.id}" ${K.set.has(j.id)?'checked':''}><span>${esc(j.name)}${j.cat?`<small style="display:block">${esc(cncShow(j.cat))}</small>`:''}</span></label>`).join('')}</div>
 <div class="row" style="margin:12px 16px 0"><button class="btn main" data-cnclinkok>حفظ</button><button class="btn" data-cncx>إلغاء</button></div>`)}
async function cncLinkOk(){const K=CNX.link;if(!K||!CANW())return;const ch=CNC.filter(j=>(j.oids||[]).includes(K.oid)!==K.set.has(j.id));
 try{for(const j of ch)await cncPut(Object.assign({},j,{oids:K.set.has(j.id)?[...new Set([...(j.oids||[]),K.oid])]:(j.oids||[]).filter(x=>x!==K.oid),upd:Date.now()}));CNX.link=null;$('#shsheet').hidden=true;render(true);toast(ch.length?'تم الحفظ':'لا تغيير')}catch(e){toast('تعذّر الحفظ، تحقق من الاتصال')}}
async function cncUnlink(id,oid){const j=CNC.find(x=>x.id===id);if(!j||!CANW())return;if(!(await askDlg({title:'إلغاء ربط الملف',msg:`يُزال «${j.name}» من هذه الطلبية فقط، ويبقى في المكتبة.`,ok:'إلغاء الربط',cancel:'رجوع',danger:true})))return;
 try{await cncPut(Object.assign({},j,{oids:(j.oids||[]).filter(x=>x!==oid),upd:Date.now()}));render(true);cncUndoBar(id,oid,j.name)}catch(e){toast('تعذّر إلغاء الربط، تحقق من الاتصال')}}
function cncUndoBar(id,oid,name){let el=$('#cncundo');if(!el){el=document.createElement('div');el.id='cncundo';el.className='cncundo';el.setAttribute('role','status');document.body.appendChild(el)}
 el.innerHTML=`<span>أُلغي ربط «${esc(name)}»</span><button data-cncundo="${id}" data-oid="${oid}">تراجع</button>`;el.hidden=false;clearTimeout(cncUndoBar.t);cncUndoBar.t=setTimeout(()=>{el.hidden=true},7000)}
async function cncRelink(id,oid){const j=CNC.find(x=>x.id===id),el=$('#cncundo');if(el)el.hidden=true;if(!j||!CANW())return;try{await cncPut(Object.assign({},j,{oids:[...new Set([...(j.oids||[]),oid])],upd:Date.now()}));render(true);toast('أُعيد ربط الملف')}catch(e){toast('تعذّر التراجع، تحقق من الاتصال')}}
function cncPick(kind){const inp=document.createElement('input');inp.type='file';inp.style.display='none';if(kind==='pv')inp.accept='image/*';else inp.multiple=true;
 inp.onchange=async()=>{const fs=[...inp.files||[]];inp.remove();const e=CNX.edit;if(!e||!fs.length)return;
  if(kind==='pv'){try{const r=await imgResize(fs[0],360,.8);e.pv=await new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(String(fr.result));fr.onerror=()=>rej(fr.error);fr.readAsDataURL(r||fs[0])})}catch(x){toast('تعذّر قراءة الصورة')}}
  else fs.forEach(f=>{if(f.size>MAXMEDIA)toast('الملف أكبر من '+mb(MAXMEDIA));else if(f.size)e.add.push(f)});render(true)};
 document.body.appendChild(inp);inp.click()}
document.addEventListener('input',e=>{const el=e.target.closest&&e.target.closest('[data-cncf]');if(!el||!CNX.edit)return;CNX.edit[el.dataset.cncf]=el.value});
function cncMenuShut(){document.querySelectorAll('.cncmenu:not([hidden])').forEach(m=>{m.hidden=true;const b=m.previousElementSibling;if(b)b.setAttribute('aria-expanded','false')})}
document.addEventListener('click',e=>{if(!(e.target.closest&&e.target.closest('.cncdots,.cncmenu')))cncMenuShut()},true);
document.addEventListener('change',e=>{const t=e.target;if(t&&t.dataset&&t.dataset.cnclk!=null&&CNX.link){CNX.link.set[t.checked?'add':'delete'](t.dataset.cnclk);return}if(!t||!t.dataset||!CNX.send)return;if(t.dataset.cncw!=null)CNX.send.to[t.checked?'add':'delete'](t.dataset.cncw);else if(t.dataset.cnco!=null)CNX.send.oids[t.checked?'add':'delete'](t.dataset.cnco)});
document.addEventListener('click',e=>{const b=e.target.closest('[data-cncnew],[data-cncedit],[data-cnccancel],[data-cncsave],[data-cncdel],[data-cncdl],[data-cncwa],[data-cncsend],[data-cncsendok],[data-cncx],[data-cncfile],[data-cncpick],[data-cncnopv],[data-cncrm],[data-cncgo],[data-cncfpick],[data-cncin],[data-cncsel],[data-cncfadd],[data-cncfnew],[data-cncfren],[data-cncfdel],[data-cncfok],[data-cncunl],[data-cncundo],[data-cncmenu],[data-cnclink],[data-cnclinkok]');if(!b)return;const d=b.dataset;e.preventDefault();
 if(d.cncmenu!=null){const m=b.nextElementSibling,op=m&&m.hidden;cncMenuShut();if(m&&op){m.hidden=false;b.setAttribute('aria-expanded','true');try{m.scrollIntoView({block:'nearest',behavior:'smooth'})}catch(x){}}return}
 cncMenuShut();
 if(d.cncunl!=null)cncUnlink(d.cncunl,d.oid);
 else if(d.cnclink!=null){if(CANW()){CNX.link=null;cncLinkSheet(d.cnclink)}}
 else if(d.cnclinkok!=null)cncLinkOk();
 else if(d.cncundo!=null)cncRelink(d.cncundo,d.oid);
 else if(d.cncnew!=null){if(CANW())cncNew()}
 else if(d.cncedit!=null){const j=CNC.find(x=>x.id===d.cncedit);if(j&&CANW())cncNew(j)}
 else if(d.cnccancel!=null){if(CNX.busy)return;CNX.edit=null;render()}
 else if(d.cncsave!=null)cncSave();
 else if(d.cncdel!=null)cncDel(d.cncdel);
 else if(d.cncdl!=null)cncAct(d.cncdl,false);
 else if(d.cncwa!=null)cncAct(d.cncwa,true);
 else if(d.cncsend!=null){CNX.send=null;cncSendSheet(d.cncsend)}
 else if(d.cncsendok!=null)cncSendOk();
 else if(d.cncx!=null){$('#shsheet').hidden=true;CNX.send=null;CNX.files=null;CNX.pick=null;CNX.link=null}
 else if(d.cncfile!=null){const F=CNX.files,j=F&&CNC.find(x=>x.id===F.id);if(j&&j.files[+d.cncfile])cncGet(j,j.files[+d.cncfile],F.share)}
 else if(d.cncpick!=null)cncPick(d.cncpick);
 else if(d.cncnopv!=null){CNX.edit.pv='';render(true)}
 else if(d.cncrm!=null){const E=CNX.edit,k=d.cncrm,i=+k.slice(1);if(k[0]==='o'){E.gone.push(E.files[i]);E.files.splice(i,1)}else E.add.splice(i,1);render(true)}
 else if(d.cncgo!=null){CNX.path=cncP(d.cncgo);render();window.scrollTo(0,0)}
 else if(d.cncfpick!=null){CNX.pick={mode:'pick',cur:cncP(CNX.edit.cat).slice(0,-1)};cncPickSheet()}
 else if(d.cncin!=null){CNX.pick.cur=cncP(d.cncin);cncPickSheet()}
 else if(d.cncsel!=null){if(CNX.edit)CNX.edit.cat=d.cncsel;CNX.pick=null;$('#shsheet').hidden=true;render(true)}
 else if(d.cncfadd!=null){const K=CNX.pick,el=$('#cncfnew');if(!K||!CANW())return;cncFAdd(cncJ(K.cur),el&&el.value).then(pth=>{if(!pth)return;if(CNX.edit)CNX.edit.cat=pth;CNX.pick=null;$('#shsheet').hidden=true;render(true)})}
 else if(d.cncfnew!=null){if(CANW()){CNX.pick={mode:'new',cur:cncP(d.cncfnew)};cncPickSheet()}}
 else if(d.cncfren!=null){if(CANW()){CNX.pick={mode:'ren',cur:cncP(d.cncfren)};cncPickSheet()}}
 else if(d.cncfdel!=null){if(CANW())cncFDel(d.cncfdel)}
 else if(d.cncfok!=null){const K=CNX.pick,el=$('#cncfname'),v=el&&el.value;if(!K||!CANW())return;(K.mode==='ren'?cncFRename(cncJ(K.cur),v):cncFAdd(cncJ(K.cur),v)).then(ok=>{if(!ok)return;CNX.pick=null;$('#shsheet').hidden=true;render();toast(K.mode==='ren'?'تمت إعادة التسمية':'تم إنشاء المجلد')})}});
/* coming in from «المزيد» always opens the first level */
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.mtile[data-view="cnc"]')){CNX.path=[];CNX.edit=null}},true);
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.dataset&&d.dataset.cncordf!=null)CNX.ordOpen=d.open?curOrder:null},true);
