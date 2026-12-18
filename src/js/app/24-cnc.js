
/* ======================================================================
   CNC files library (18/12) — one document per job in docs col «cnc» (the manager writes, every active
   account reads); the machine files are stored like the recordings (JSON packages in the media bucket).
   Shown as folders by kind of work. The manager can send a job to workers (it then sits on top of their
   page under «أُرسل إليك»), link it to an order (shown at the bottom of the order page) or share the file
   outside the app. Workers see the whole library and download.
   ====================================================================== */
let CNC=load('asalat-cnc',[]),CNSEEN=load('asalat-cnc-seen',{}),CNX={edit:null,open:{},busy:null,send:null,files:null};
const CNC_CATS=['المساند','الديكور','البوكسات','الأقواس','الطاولات'];
const cncCats=()=>[...new Set([...CNC_CATS,...CNC.map(j=>j.cat).filter(Boolean)])];
const cncMine=j=>{const me=fMe();return !!me&&(j.to||[]).includes(me)};
function cncUnseen(){try{return CANW()?0:CNC.filter(j=>cncMine(j)&&(j.sent||0)>(CNSEEN[j.id]||0)).length}catch(e){return 0}}
function subCnc(){if(!DB||subCnc.on||!window.AUTH||!AUTH.active())return;subCnc.on=1;
 try{DB.collection('cnc').onSnapshot(s=>{CNC=s.docs.map(d=>d.data()).filter(x=>x&&x.id).sort((a,b)=>(b.ts||0)-(a.ts||0));store('asalat-cnc',CNC);if((view==='cnc'&&!CNX.edit)||view==='order'||view==='more')render(true)},()=>{})}catch(e){}}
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
 let h=`<div class="srow"><button class="nav prev" data-view="more"><i data-lucide="chevron-right"></i>المزيد</button></div><div class="clhd" style="margin-top:10px"><h2>ملفات CNC</h2>${M?`<button class="btn main" data-cncnew><i data-lucide="plus"></i>ملف</button>`:''}</div>`;
 if(!CNC.length)return h+`<div class="empty">${M?'لا توجد ملفات بعد. اضغط «ملف» لإضافة أول ملف تشغيل.':'لا توجد ملفات CNC بعد.'}</div>`;
 if(mine.length)h+=`<h3 class="cnch">أُرسل إليك</h3>${mine.map(j=>cncRow(j)).join('')}<h3 class="cnch">المكتبة</h3>`;
 cncCats().forEach((c,k)=>{const L=CNC.filter(j=>(j.cat||'')===c);if(!L.length)return;const op=CNX.open[c]!=null?CNX.open[c]:k<1;h+=`<details class="cncfold" data-cncfold="${esc(c)}" ${op?'open':''}><summary><i data-lucide="folder"></i><span>${esc(c)}</span><em>${L.length}</em></summary>${L.map(j=>cncRow(j)).join('')}</details>`});
 const rest=CNC.filter(j=>!j.cat);if(rest.length)h+=`<details class="cncfold" data-cncfold="" ${CNX.open['']===false?'':'open'}><summary><i data-lucide="folder"></i><span>أخرى</span><em>${rest.length}</em></summary>${rest.map(j=>cncRow(j)).join('')}</details>`;
 return h}
function vCncEdit(){const e=CNX.edit,F=(k,l,ph,x='')=>`<label class="lbl" for="cn${k}">${l}</label><input id="cn${k}" data-cncf="${k}" value="${esc(e[k]||'')}" placeholder="${ph}" autocomplete="off" ${x}>`;
 return `<div class="srow"><button class="nav prev" data-cnccancel><i data-lucide="chevron-right"></i>ملفات CNC</button></div><h2 style="margin-top:10px">${e.isNew?'ملف CNC جديد':'تعديل الملف'}</h2>
 ${F('name','اسم العمل','مثال: نقش مسند درج')}
 <label class="lbl" for="cncat">نوع العمل (المجلد)</label><input id="cncat" data-cncf="cat" value="${esc(e.cat||'')}" list="cncatl" placeholder="اختر أو اكتب نوعاً جديداً" autocomplete="off"><datalist id="cncatl">${cncCats().map(c=>`<option value="${esc(c)}">`).join('')}</datalist>
 <div class="pills cncpills">${cncCats().map(c=>`<button type="button" class="pill ${e.cat===c?'on':''}" data-cnccat="${esc(c)}">${esc(c)}</button>`).join('')}</div>
 ${F('dim','مقاس العمل (سم)','مثال: 60 × 28','dir="ltr" lang="en"')}${F('mat','الخشب والسمك','مثال: MDF 18')}${F('tool','رأس القطع','مثال: 6 مم')}
 <label class="lbl" for="cnnote">ملاحظة للعامل</label><textarea id="cnnote" data-cncf="note" rows="2">${esc(e.note||'')}</textarea>
 <label class="lbl">صورة المعاينة</label><div class="srow">${e.pv?`<img class="cncpv big" src="${esc(e.pv)}" alt="">`:''}<button class="btn" data-cncpick="pv"><i data-lucide="image"></i>${e.pv?'تغيير الصورة':'اختيار صورة'}</button>${e.pv?`<button class="btn" data-cncnopv><i data-lucide="x"></i>حذف</button>`:''}</div>
 <label class="lbl">ملفات التشغيل</label>${[...e.files.map((m,i)=>[m.name,m.size,'o'+i]),...e.add.map((f,i)=>[f.name,f.size,'n'+i])].map(([n,s,k])=>`<div class="item cncfile"><span class="ic"><i data-lucide="file"></i></span><div class="grow"><b dir="ltr">${esc(n)}</b><small>${mb(s||0)}${k[0]==='n'?' · جديد':''}</small></div><button class="btn cncsm" data-cncrm="${k}" aria-label="حذف"><i data-lucide="trash-2"></i></button></div>`).join('')||'<p class="note">لم تُضف ملفات بعد.</p>'}
 <div class="srow" style="margin-top:8px"><button class="btn" data-cncpick="files"><i data-lucide="paperclip"></i>إضافة ملف تشغيل</button></div>
 <div class="row" style="margin-top:18px"><button class="btn main" data-cncsave ${CNX.busy?'disabled':''}><i data-lucide="check"></i>${CNX.busy?esc(CNX.busy):'حفظ'}</button><button class="btn" data-cnccancel ${CNX.busy?'disabled':''}>إلغاء</button></div>
 ${e.isNew?'':`<div class="row" style="margin-top:10px"><button class="btn" data-cncdel="${e.id}" style="color:#d04545" ${CNX.busy?'disabled':''}><i data-lucide="trash-2"></i>حذف هذا العمل</button></div>`}`}
function cncNew(j){CNX.edit=j?{id:j.id,name:j.name||'',cat:j.cat||'',dim:j.dim||'',mat:j.mat||'',tool:j.tool||'',note:j.note||'',pv:j.pv||'',files:(j.files||[]).slice(),add:[],gone:[]}:{isNew:true,id:'cn'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),name:'',cat:'',dim:'',mat:'',tool:'',note:'',pv:'',files:[],add:[],gone:[]};view='cnc';render();window.scrollTo(0,0)}
async function cncPut(j){await DB.collection('cnc').doc(j.id).set(j);const i=CNC.findIndex(x=>x.id===j.id);if(i>=0)CNC[i]=j;else CNC.unshift(j);store('asalat-cnc',CNC)}
async function cncSave(){const e=CNX.edit;if(!e||CNX.busy)return;const name=String(e.name||'').trim();if(!name){toast('اكتب اسم العمل');return}if(!e.files.length&&!e.add.length){toast('أضف ملف تشغيل واحداً على الأقل');return}
 if(!DB||!ASSETS||!navigator.onLine){toast('يلزم الاتصال بالإنترنت لحفظ الملف');return}
 const big=e.add.find(f=>f.size>MAXMEDIA);if(big){toast('الملف أكبر من '+mb(MAXMEDIA));return}
 const paint=t=>{CNX.busy=t;if(view==='cnc'&&CNX.edit===e)render(true)};paint('جارٍ الرفع…');
 try{const up=[];for(let i=0;i<e.add.length;i++){const f=e.add[i],m={id:'m'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),kind:'file',type:f.type||'',name:f.name||'file',size:f.size,ts:Date.now(),parts:[]};paint(`جارٍ الرفع ${i+1}/${e.add.length}…`);await mUpload(m,f,null,null);mediaMem[m.id]=f;try{await IDB.put(m.id,f)}catch(x){}up.push(m)}
  const old=CNC.find(x=>x.id===e.id)||{},j={id:e.id,name,cat:String(e.cat||'').trim(),dim:String(e.dim||'').trim(),mat:String(e.mat||'').trim(),tool:String(e.tool||'').trim(),note:String(e.note||'').trim(),pv:e.pv||'',files:[...e.files,...up].map(m=>({id:m.id,kind:'file',type:m.type||'',name:m.name||'',size:m.size||0,parts:(m.parts||[]).slice(),psz:m.psz||PART})),to:old.to||[],oids:old.oids||[],sent:old.sent||0,ts:old.ts||Date.now(),upd:Date.now()};
  await cncPut(j);e.gone.forEach(m=>dropMedia(m));CNX.busy=null;CNX.edit=null;CNX.open[j.cat]=true;render();toast('تم حفظ ملف CNC')}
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
 ${(staff.workers||[]).map(w=>`<label class="cncck"><input type="checkbox" data-cncw="${esc(w.id)}" ${S.to.has(w.id)?'checked':''}><span>${esc(w.name)}${dName(w.dept)?` · <small>${esc(dName(w.dept))}</small>`:''}</span></label>`).join('')||'<p class="note">لا يوجد عمال بعد.</p>'}
 <h4 class="cnch">ربط بطلبية</h4><p class="note">يظهر الملف أسفل صفحة الطلبية لكل من يفتحها.</p>
 ${os.map(o=>`<label class="cncck"><input type="checkbox" data-cnco="${o.id}" ${S.oids.has(o.id)?'checked':''}><span>${esc((o.no?o.no+' · ':'')+dn(o.client))}</span></label>`).join('')||'<p class="note">لا توجد طلبيات جارية.</p>'}
 <h4 class="cnch">خارج التطبيق</h4><p class="note">يُرسل الملف ومعه المعلومات والملاحظة (واتساب أو غيره). النص يُنسخ أيضاً لتلصقه إن لم يظهر مع الملف.</p><button class="btn" data-cncwa="${j.id}" style="width:100%"><i data-lucide="share-2"></i>مشاركة الملف مع المعلومات</button></div>
 <div class="row" style="margin:12px 16px 0"><button class="btn main" data-cncsendok>حفظ وإرسال</button><button class="btn" data-cncx>إلغاء</button></div>`)}
async function cncSendOk(){const S=CNX.send,j=S&&CNC.find(x=>x.id===S.id);if(!j)return;const to=[...S.to],oids=[...S.oids],fresh=to.some(w=>!(j.to||[]).includes(w));
 try{await cncPut(Object.assign({},j,{to,oids,sent:fresh?Date.now():j.sent||0,upd:Date.now()}));CNX.send=null;$('#shsheet').hidden=true;render(true);toast(to.length||oids.length?'تم الإرسال':'تم الحفظ')}catch(e){toast('تعذّر الإرسال، تحقق من الاتصال')}}
/* the jobs linked to an order, at the bottom of its page */
function cncOrderHtml(oid){let L=[];try{L=CNC.filter(j=>(j.oids||[]).includes(oid))}catch(e){}if(!L.length)return'';return `<div class="cncord"><h3 class="cnch"><i data-lucide="file-cog"></i>ملفات CNC لهذه الطلبية</h3>${L.map(j=>cncRow(j,{plain:true})).join('')}</div>`}
function cncPick(kind){const inp=document.createElement('input');inp.type='file';inp.style.display='none';if(kind==='pv')inp.accept='image/*';else inp.multiple=true;
 inp.onchange=async()=>{const fs=[...inp.files||[]];inp.remove();const e=CNX.edit;if(!e||!fs.length)return;
  if(kind==='pv'){try{const r=await imgResize(fs[0],360,.8);e.pv=await new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(String(fr.result));fr.onerror=()=>rej(fr.error);fr.readAsDataURL(r||fs[0])})}catch(x){toast('تعذّر قراءة الصورة')}}
  else fs.forEach(f=>{if(f.size>MAXMEDIA)toast('الملف أكبر من '+mb(MAXMEDIA));else if(f.size)e.add.push(f)});render(true)};
 document.body.appendChild(inp);inp.click()}
document.addEventListener('input',e=>{const el=e.target.closest&&e.target.closest('[data-cncf]');if(!el||!CNX.edit)return;CNX.edit[el.dataset.cncf]=el.value;if(el.dataset.cncf==='cat')document.querySelectorAll('[data-cnccat]').forEach(b=>b.classList.toggle('on',b.dataset.cnccat===el.value))});
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset||!CNX.send)return;if(t.dataset.cncw!=null)CNX.send.to[t.checked?'add':'delete'](t.dataset.cncw);else if(t.dataset.cnco!=null)CNX.send.oids[t.checked?'add':'delete'](t.dataset.cnco)});
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.dataset&&d.dataset.cncfold!=null)CNX.open[d.dataset.cncfold]=d.open},true);
document.addEventListener('click',e=>{const b=e.target.closest('[data-cncnew],[data-cncedit],[data-cnccancel],[data-cncsave],[data-cncdel],[data-cncdl],[data-cncwa],[data-cncsend],[data-cncsendok],[data-cncx],[data-cncfile],[data-cncpick],[data-cncnopv],[data-cncrm],[data-cnccat]');if(!b)return;const d=b.dataset;e.preventDefault();
 if(d.cncnew!=null){if(CANW())cncNew()}
 else if(d.cncedit!=null){const j=CNC.find(x=>x.id===d.cncedit);if(j&&CANW())cncNew(j)}
 else if(d.cnccancel!=null){if(CNX.busy)return;CNX.edit=null;render()}
 else if(d.cncsave!=null)cncSave();
 else if(d.cncdel!=null)cncDel(d.cncdel);
 else if(d.cncdl!=null)cncAct(d.cncdl,false);
 else if(d.cncwa!=null)cncAct(d.cncwa,true);
 else if(d.cncsend!=null){CNX.send=null;cncSendSheet(d.cncsend)}
 else if(d.cncsendok!=null)cncSendOk();
 else if(d.cncx!=null){$('#shsheet').hidden=true;CNX.send=null;CNX.files=null}
 else if(d.cncfile!=null){const F=CNX.files,j=F&&CNC.find(x=>x.id===F.id);if(j&&j.files[+d.cncfile])cncGet(j,j.files[+d.cncfile],F.share)}
 else if(d.cncpick!=null)cncPick(d.cncpick);
 else if(d.cncnopv!=null){CNX.edit.pv='';render(true)}
 else if(d.cncrm!=null){const E=CNX.edit,k=d.cncrm,i=+k.slice(1);if(k[0]==='o'){E.gone.push(E.files[i]);E.files.splice(i,1)}else E.add.splice(i,1);render(true)}
 else if(d.cnccat!=null){CNX.edit.cat=d.cnccat;const el=$('#cncat');if(el)el.value=d.cnccat;document.querySelectorAll('[data-cnccat]').forEach(x=>x.classList.toggle('on',x===b))}});
