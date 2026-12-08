
/* ======================================================================
   Salon tables (decision of 08/12): big and small tables are part of the salon itself,
   not separate products. Each table: type, quantity, shape, note and an optional photo.
   Shown in the salon review step, in the product summary and on the salon's sheet (PDF).
   Stored in it.tables = [{type:'tbig'|'tsmall', qty, shape, note, img:{id,thumb,parts}}]
   ====================================================================== */
const TBT={tbig:'طاولة كبيرة',tsmall:'طاولة صغيرة'};
const TBS={rect:'مستطيلة',square:'مربعة',round:'دائرية',oval:'بيضوية'};
const tbList=it=>Array.isArray(it.tables)?it.tables:[];
const tbLine=it=>tbList(it).map(t=>(TBT[t.type]||'طاولة')+(+t.qty>1?' × '+(+t.qty):'')).join('، ');
function tablesBlock(it){const L=tbList(it);
 return `<span class="lbl">طاولات الصالون</span><div class="tblist">${L.map((t,j)=>`<div class="item" style="flex-wrap:wrap;align-items:flex-start">
  <span class="grow" style="flex:1 1 60%"><b>${TBT[t.type]||'طاولة'}</b><small>${TBS[t.shape]||'بدون شكل'} · العدد ${+t.qty||1}</small></span>
  <button class="kebab" data-tbdel="${j}" aria-label="حذف الطاولة"><i data-lucide="trash-2"></i></button>
  <div style="flex:1 0 100%;display:grid;gap:8px;margin-top:6px">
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
 if(!['tbadd','tbdel','tbq','tbshape','tbimg','tbimgx'].some(k=>d[k]!=null))return;e.stopPropagation();const it=tbItem();if(!it)return;it.tables=tbList(it);
 if(d.tbadd){it.tables.push({type:d.tbadd,qty:1,shape:'',note:''});tbSave(true)}
 else if(d.tbdel!=null){const t=it.tables[+d.tbdel];if(!t)return;if(!(await askDlg({title:'حذف الطاولة؟',msg:(TBT[t.type]||'طاولة')+' ستُحذف من هذا الصالون.',ok:'حذف',danger:1})))return;it.tables.splice(+d.tbdel,1);tbSave(true)}
 else if(d.tbq){const[j,s]=d.tbq.split(':');const t=it.tables[+j];if(!t)return;t.qty=Math.max(1,Math.min(99,(+t.qty||1)+(+s)));tbSave(true)}
 else if(d.tbshape){const[j,k]=d.tbshape.split(':');const t=it.tables[+j];if(!t)return;t.shape=t.shape===k?'':k;tbSave(true)}
 else if(d.tbimgx!=null){const t=it.tables[+d.tbimgx];if(t){delete t.img;tbSave(true)}}
 else if(d.tbimg!=null){const t=it.tables[+d.tbimg];if(!t)return;const i=document.createElement('input');i.type='file';i.accept='image/*';i.style.display='none';document.body.appendChild(i);
  i.onchange=async()=>{const f=i.files[0];i.remove();if(!f)return;try{const big=await imgResize(f,1600,.85),th=await imgResize(f,240,.7),id='tb'+rid(10);
   t.img={id,type:'image/jpeg',size:big.size,thumb:'data:image/jpeg;base64,'+await b64(th),parts:[]};mediaMem[id]=big;try{await IDB.put(id,big)}catch(er){}tbSave(true);
   if(ASSETS&&navigator.onLine){try{t.img.parts=await assetPut(big,id,'table.jpg')}catch(er){t.img.fail=1}tbSave(false)}}catch(er){toast('تعذّر قراءة الصورة')}};i.click()}},true);
document.addEventListener('input',e=>{const t=e.target,d=t.dataset||{};if(d.tbnote==null)return;const it=tbItem();if(!it)return;const x=tbList(it)[+d.tbnote];if(!x)return;x.note=t.value;clearTimeout(tbSave.t);tbSave.t=setTimeout(()=>save(),500)});
