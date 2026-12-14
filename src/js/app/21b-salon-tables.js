
/* ======================================================================
   Salon tables (decision of 08/12): big and small tables are part of the salon itself,
   not separate products. Each table: type, quantity, shape, note and an optional photo.
   Shown in the salon review step, in the product summary and on the salon's sheet (PDF).
   Stored in it.tables = [{type:'tbig'|'tsmall', qty, shape, note, img:{id,thumb,parts}, model, dims:{l,w,h}, custom}]
   Models (decision of 08/12): settings.tmodels = [{id,name,type,l,w,h}], set in Settings. Choosing a model copies
   its sizes into the table; editing them changes this order only, never the model.
   ====================================================================== */
const TBT={tbig:'طاولة كبيرة',tsmall:'طاولة صغيرة'};
const TBS={rect:'مستطيلة',square:'مربعة',round:'دائرية',oval:'بيضوية'};
const tbList=it=>Array.isArray(it.tables)?it.tables:[];
const tbModels=type=>(Array.isArray(settings.tmodels)?settings.tmodels:[]).filter(m=>m&&m.name&&(!type||!m.type||m.type===type));
const tbModelName=t=>{const m=t.model&&(settings.tmodels||[]).find(x=>x.id===t.model);return m?m.name:(t.mname||'')};
const tbDimsTxt=t=>{const d=t.dims||{},v=[d.l,d.w,d.h].map(num);return v.some(Boolean)?v.map(x=>x?f1(x):'—').join(' × ')+'‎ cm':''};
const tbLine=it=>tbList(it).map(t=>(TBT[t.type]||'طاولة')+(tbModelName(t)?' '+tbModelName(t):'')+(+t.qty>1?' × '+(+t.qty):'')).join('، ');
function tablesBlock(it){const L=tbList(it);
 return `<span class="lbl">طاولات الصالون</span><div class="tblist">${L.map((t,j)=>`<div class="item" style="flex-wrap:wrap;align-items:flex-start">
  <span class="grow" style="flex:1 1 60%"><b>${TBT[t.type]||'طاولة'}</b><small>${TBS[t.shape]||'بدون شكل'} · العدد ${+t.qty||1}</small></span>
  <button class="kebab" data-tbdel="${j}" aria-label="حذف الطاولة"><i data-lucide="trash-2"></i></button>
  <div style="flex:1 0 100%;display:grid;gap:8px;margin-top:6px">
   <select data-tbmodel="${j}" aria-label="موديل الطاولة"><option value="">${tbModels(t.type).length?'اختر الموديل':'لا توجد موديلات مسجلة (من الإعدادات)'}</option>${tbModels(t.type).map(m=>`<option value="${m.id}"${t.model===m.id?' selected':''}>${esc(m.name)}</option>`).join('')}</select>
   ${t.model||tbDimsTxt(t)?`<div class="tbrow"><span class="note" style="margin:0">المقاسات: <b>${tbDimsTxt(t)||'—'}</b>${t.custom?' · معدّلة لهذه الطلبية':''}</span><button class="tbb" data-tbdims="${j}">${t.dimEdit?'تم':'تعديل المقاسات'}</button></div>`:''}
   ${t.dimEdit?`<div class="grid2" style="grid-template-columns:repeat(3,1fr)">${[['l','الطول'],['w','العرض'],['h','الارتفاع']].map(([k,n])=>`<div><label class="lbl" style="margin-top:0">${n}</label><div class="unit"><input data-tbdim="${j}:${k}" inputmode="decimal" lang="en" dir="ltr" value="${esc((t.dims||{})[k]||'')}"><span>cm</span></div></div>`).join('')}</div>`:''}
   <div class="tbrow"><span class="note" style="margin:0">العدد</span>
    <button class="tbb" data-tbq="${j}:-1" aria-label="أقل">−</button><b style="min-width:28px;text-align:center">${+t.qty||1}</b><button class="tbb" data-tbq="${j}:1" aria-label="أكثر">+</button></div>
   <div class="tbrow">${Object.entries(TBS).map(([k,n])=>`<button class="tbb tbc" data-tbshape="${j}:${k}" aria-pressed="${t.shape===k}">${n}</button>`).join('')}</div>
   <input data-tbnote="${j}" value="${esc(t.note||'')}" placeholder="ملاحظة (اللون، النقش…)">
   <div class="tbrow">${t.img&&t.img.thumb?`<img src="${t.img.thumb}" alt="" style="width:64px;height:64px;object-fit:cover;border-radius:10px">`:''}<button class="tbb" data-tbimg="${j}"><i data-lucide="camera"></i> ${t.img?'تغيير الصورة':'صورة'}</button>${t.img?`<button class="kebab" data-tbimgx="${j}" aria-label="حذف الصورة"><i data-lucide="x"></i></button>`:''}</div>
  </div></div>`).join('')}</div>
 <div class="row"><button class="btn" data-tbadd="tbig"><i data-lucide="plus"></i>طاولة كبيرة</button><button class="btn" data-tbadd="tsmall"><i data-lucide="plus"></i>طاولة صغيرة</button></div>`}
function tbItem(){return edit!=null&&order.items[edit]&&order.items[edit].type==='salon'?order.items[edit]:null}
function tbSave(rerender){save();if(rerender)render(true)}
window.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||!b.closest('#app'))return;const d=b.dataset;
 if(!['tbadd','tbdel','tbq','tbshape','tbimg','tbimgx','tbdims'].some(k=>d[k]!=null))return;e.stopPropagation();const it=tbItem();if(!it)return;it.tables=tbList(it);
 if(d.tbadd){it.tables.push({type:d.tbadd,qty:1,shape:'',note:''});tbSave(true)}
 else if(d.tbdel!=null){const t=it.tables[+d.tbdel];if(!t)return;if(!(await askDlg({title:'حذف الطاولة؟',msg:(TBT[t.type]||'طاولة')+' ستُحذف من هذا الصالون.',ok:'حذف',danger:1})))return;it.tables.splice(+d.tbdel,1);tbSave(true)}
 else if(d.tbq){const[j,s]=d.tbq.split(':');const t=it.tables[+j];if(!t)return;t.qty=Math.max(1,Math.min(99,(+t.qty||1)+(+s)));tbSave(true)}
 else if(d.tbshape){const[j,k]=d.tbshape.split(':');const t=it.tables[+j];if(!t)return;t.shape=t.shape===k?'':k;tbSave(true)}
 else if(d.tbdims!=null){const t=it.tables[+d.tbdims];if(!t)return;t.dimEdit=!t.dimEdit;if(!t.dimEdit)delete t.dimEdit;tbSave(true)}
 else if(d.tbimgx!=null){const t=it.tables[+d.tbimgx];if(t){delete t.img;tbSave(true)}}
 else if(d.tbimg!=null){const t=it.tables[+d.tbimg];if(!t)return;const i=document.createElement('input');i.type='file';i.accept='image/*';i.style.display='none';document.body.appendChild(i);
  i.onchange=async()=>{const f=i.files[0];i.remove();if(!f)return;try{const big=await imgKeep(f),th=await imgResize(f,240,.7),id='tb'+rid(10);
   t.img={id,type:big.type||'image/jpeg',size:big.size,thumb:'data:image/jpeg;base64,'+await b64(th),parts:[]};mediaMem[id]=big;try{await IDB.put(id,big)}catch(er){}tbSave(true);
   if(ASSETS&&navigator.onLine){try{t.img.parts=await assetPut(big,id,'table.jpg')}catch(er){t.img.fail=1}tbSave(false)}}catch(er){toast('تعذّر قراءة الصورة')}};i.click()}},true);
document.addEventListener('change',e=>{const t=e.target,d=t.dataset||{};if(d.tbmodel==null)return;const it=tbItem();if(!it)return;const x=tbList(it)[+d.tbmodel];if(!x)return;const m=(settings.tmodels||[]).find(y=>y.id===t.value);
 if(m){x.model=m.id;x.mname=m.name;x.dims={l:m.l||'',w:m.w||'',h:m.h||''};delete x.custom}else{delete x.model;delete x.mname;delete x.dims;delete x.custom}tbSave(true)});
document.addEventListener('input',e=>{const t=e.target,d=t.dataset||{};if(d.tbdim!=null){const it=tbItem();if(!it)return;const[j,k]=d.tbdim.split(':'),x=tbList(it)[+j];if(!x)return;x.dims=x.dims||{};x.dims[k]=t.value;x.custom=true;clearTimeout(tbSave.t);tbSave.t=setTimeout(()=>save(),500);return}if(d.tbnote==null)return;const it=tbItem();if(!it)return;const x=tbList(it)[+d.tbnote];if(!x)return;x.note=t.value;clearTimeout(tbSave.t);tbSave.t=setTimeout(()=>save(),500)});

/* table models and their default sizes (Settings → defaults) */
const TM_OPEN=new Set();document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.matches&&d.matches('details.tmd')){const i=+d.dataset.tmi;d.open?TM_OPEN.add(i):TM_OPEN.delete(i)}},true);
function tmEditor(){const L=Array.isArray(settings.tmodels)?settings.tmodels:[];
 return `${L.map((m,i)=>`<details class="side tmd" style="margin-top:8px" ${TM_OPEN.has(i)?'open':''} data-tmi="${i}"><summary><b>${esc(m.name||'موديل بدون اسم')}</b><small dir="ltr">${[m.l,m.w,m.h].map(x=>x?esc(fU(+x)):'—').join(' × ')} ${esc(uName())}</small></summary><div class="srow" style="flex-wrap:nowrap;margin-top:8px"><input data-tm="${i}:name" value="${esc(m.name||'')}" placeholder="اسم الموديل" style="flex:1"><button class="kebab" data-tmdel="${i}" aria-label="حذف الموديل"><i data-lucide="trash-2"></i></button></div>
  <div class="segc" style="margin-top:6px">${[['','الكل'],['tbig','كبيرة'],['tsmall','صغيرة']].map(([v,n])=>`<button data-tmtype="${i}:${v}" aria-pressed="${(m.type||'')===v}">${n}</button>`).join('')}</div>
  <div class="grid2" style="grid-template-columns:repeat(3,1fr)">${[['l','الطول'],['w','العرض'],['h','الارتفاع']].map(([k,n])=>`<div><label class="lbl">${n}</label><div class="unit"><input data-tm="${i}:${k}" inputmode="decimal" lang="en" dir="ltr" value="${esc(m[k]||'')}"><span>cm</span></div></div>`).join('')}</div></details>`).join('')}
 <div class="row"><button class="btn" data-tmadd><i data-lucide="plus"></i>موديل طاولة</button></div><p class="note">تغيير مقاسات موديل هنا لا يغيّر الطاولات المسجلة سابقاً في الطلبيات.</p>`}
window.addEventListener('click',async e=>{const b=e.target.closest('[data-tmadd],[data-tmdel],[data-tmtype]');if(!b||!b.closest('#app')||!CANW())return;const d=b.dataset;settings.tmodels=Array.isArray(settings.tmodels)?settings.tmodels:[];
 if(d.tmadd!=null)TM_OPEN.add(settings.tmodels.length),settings.tmodels.push({id:'tm'+rid(8),name:'',type:'',l:'',w:'',h:''});
 else if(d.tmdel!=null){if(!(await askDlg({title:'حذف الموديل؟',msg:'الطاولات المسجلة سابقاً تحتفظ بمقاساتها.',ok:'حذف',danger:1})))return;settings.tmodels.splice(+d.tmdel,1)}
 else{const[i,v]=d.tmtype.split(':');if(settings.tmodels[+i])settings.tmodels[+i].type=v}
 saveCompany();render(true)});
document.addEventListener('input',e=>{const t=e.target,d=t.dataset||{};if(d.tm==null||!CANW())return;const[i,k]=d.tm.split(':'),m=(settings.tmodels||[])[+i];if(!m)return;m[k]=t.value;clearTimeout(tmEditor.t);tmEditor.t=setTimeout(saveCompany,600)});
