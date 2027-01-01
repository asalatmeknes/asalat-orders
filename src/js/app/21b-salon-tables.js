
/* ======================================================================
   Salon tables (decision of 08/12): big and small tables are part of the salon itself,
   not separate products. Each table: type, quantity, shape, note and an optional photo.
   Shown in the salon review step, in the product summary and on the salon's sheet (PDF).
   Stored in it.tables = [{type:'tbig'|'tsmall', qty, shape, note, img:{id,thumb,parts}, model, dims:{l,w,h}, custom}]
   Models (decision of 08/12): settings.tmodels = [{id,name,type,l,w,h}], set in Settings. Choosing a model copies
   its sizes into the table; editing them changes this order only, never the model.
   ====================================================================== */
const TBT={tbig:'طاولة كبيرة',tsmall:'طاولة صغيرة'};
const TBS={rect:'مستطيلة',square:'مربعة',round:'دائرية',oct:'مثمنة منتظمة',octl:'مثمنة ممدودة',oval:'بيضوية'};
/* 15/12: five table shapes, each with its own fields (cm). An octagon is measured between opposite sides, never corner to corner;
   its eight sides are not asked; «قص الزوايا» is an optional workshop field (m.cut, copied to the order as t.cut).
   Square and regular octagon keep l = w, round keeps w = l, so l · w · h stay complete for old readers. */
const TB_SH=['round','square','rect','oct','octl'];
const TBF={round:[['l','القطر'],['h','الارتفاع']],square:[['w','العرض'],['h','الارتفاع']],rect:[['l','الطول'],['w','العرض'],['h','الارتفاع']],oct:[['w','العرض الكلي'],['h','الارتفاع']],octl:[['l','الطول'],['w','العرض'],['h','الارتفاع']]};
/* 01/01/2027: a table of the first list takes the shape of its picture until another one is chosen (an eight-sided one came out rectangular) */
const tmSh=m=>{if(m&&TBF[m.sh])return m.sh;if(!m)return'rect';if(m.rd)return'round';const z=(TBLIB.find(x=>x[0]===m.ic)||[])[2];return z==='oct'?(num(m.l)&&num(m.w)&&num(m.l)!==num(m.w)?'octl':'oct'):'rect'};
const tbSh=t=>t.shape||(t.rd?'round':'');
const tbOct=sh=>sh==='oct'||sh==='octl';
function tbMirror(o,sh,k){if(sh==='round'&&k==='l')o.w=o.l;if((sh==='square'||sh==='oct')&&k==='w')o.l=o.w}
/* a small drawing showing where each size is taken */
function tbMiniSVG(sh,d){d=d||{};const v=k=>num(d[k])?f1(num(d[k])):(TBF[sh]||[]).find(x=>x[0]===k)?.[1]||'';
 const st='fill="var(--soft)" stroke="var(--pri)" stroke-width="1.4"',ar=(x1,y1,x2,y2)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--hot)" stroke-width="1.3" marker-start="url(#tbar)" marker-end="url(#tbar)"/>`,
  tx=(x,y,t)=>`<text x="${x}" y="${y}" font-size="11" font-weight="700" fill="var(--hot)" text-anchor="middle" dominant-baseline="middle" paint-order="stroke" stroke="var(--soft)" stroke-width="3">${esc(String(t))}</text>`,
  oc=(cx,cy,hw,hh,c)=>[[cx-hw+c,cy-hh],[cx+hw-c,cy-hh],[cx+hw,cy-hh+c],[cx+hw,cy+hh-c],[cx+hw-c,cy+hh],[cx-hw+c,cy+hh],[cx-hw,cy+hh-c],[cx-hw,cy-hh+c]].map(p=>p.join(',')).join(' ');
 let g='<defs><marker id="tbar" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L8,4 L0,8 z" fill="var(--hot)"/></marker></defs>';
 if(sh==='round')g+=`<circle cx="50" cy="40" r="30" ${st}/>`+ar(20,40,80,40)+tx(50,30,'Ø '+v('l'));
 else if(sh==='square')g+=`<rect x="20" y="10" width="60" height="60" ${st}/>`+ar(20,40,80,40)+tx(50,30,v('w'));
 else if(sh==='rect')g+=`<rect x="8" y="18" width="84" height="44" ${st}/>`+ar(8,32,92,32)+tx(50,24,v('l'))+ar(70,18,70,62)+tx(70,50,v('w'));
 else if(sh==='oct')g+=`<polygon points="${oc(50,40,30,30,9)}" ${st}/>`+ar(20,40,80,40)+tx(50,30,v('w'));
 else g+=`<polygon points="${oc(50,40,44,26,9)}" ${st}/>`+ar(6,32,94,32)+tx(50,24,v('l'))+ar(72,14,72,66)+tx(72,52,v('w'));
 return `<svg class="tbmini" viewBox="0 0 100 80" width="100" height="80" role="img" aria-label="اتجاه القياسات">${g}</svg>`}
const tbList=it=>Array.isArray(it.tables)?it.tables:[];
const tbModels=type=>(Array.isArray(settings.tmodels)?settings.tmodels:[]).filter(m=>m&&m.name&&(!type||!m.type||m.type===type));
const tbModelName=t=>{const m=t.model&&(settings.tmodels||[]).find(x=>x.id===t.model);return m?m.name:(t.mname||'')};
/* 15/12: a round table (t.rd / model.rd) is written by its diameter: «Ø 100 × 45 cm» */
const tbD1Txt=(d,rd)=>{d=d||{};if(rd){const D=num(d.l)||num(d.w),H=num(d.h);return D||H?'Ø '+(D?f1(D):'—')+' × '+(H?f1(H):'—')+'‎ cm':''}const v=[d.l,d.w,d.h].map(num);return v.some(Boolean)?v.map(x=>x?f1(x):'—').join(' × ')+'‎ cm':''};
/* 15/12: nested tables. A model (and the order table copied from it) may be a set of 2 or 3 tables (n), all of one shape:
   table 1 keeps l · w · h, the others are in sub = [{l,w,h},…]. The order quantity counts sets. */
const tbN=o=>o&&+o.n>1?Math.min(3,+o.n):1;
const tbSetLbl=(n,j)=>n===2?['الكبيرة','الصغيرة'][j]:n===3?['الكبيرة','الوسطى','الصغيرة'][j]:'';
const tbSetDims=(o,main)=>{const n=tbN(o),S=Array.isArray(o.sub)?o.sub:[];return [main].concat(Array.from({length:n-1},(_,j)=>S[j]||{}))};
const tbDimsTxt=t=>{const rd=t.rd||tbSh(t)==='round',n=tbN(t);if(n===1)return tbD1Txt(t.dims,rd);const L=tbSetDims(t,t.dims||{}).map((d,j)=>{const x=tbD1Txt(d,rd);return x?tbSetLbl(n,j)+': '+x:''}).filter(Boolean);return L.length?L.join('\n'):''};
/* for the PDF: a set gives «label» on one line and its sizes on the next, the sizes kept on one line (no-break spaces), so numbers never mix with the Arabic */
const tbDimsPdf=t=>{const nb=x=>x.replace(/ /g,'\u00a0'),rd=t.rd||tbSh(t)==='round',n=tbN(t);if(n===1)return nb(tbDimsTxt(t));return tbSetDims(t,t.dims||{}).map((d,j)=>{const x=tbD1Txt(d,rd);return x?tbSetLbl(n,j)+'\n'+nb(x):''}).filter(Boolean).join('\n')};
const tbDimsHtml=t=>{const n=tbN(t);if(n===1){const x=tbDimsTxt(t);return x?'<bdi dir="ltr">'+esc(x)+'</bdi>':''}const rd=t.rd||tbSh(t)==='round';return tbSetDims(t,t.dims||{}).map((d,j)=>{const x=tbD1Txt(d,rd);return x?'<span class="tbsetl">'+tbSetLbl(n,j)+': <bdi dir="ltr">'+esc(x)+'</bdi></span>':''}).filter(Boolean).join('')};
const tbSetTxt=o=>tbN(o)>1?'طقم '+tbN(o)+' طاولات متداخلة':'';
function tbNorm(o,sh,was){if(sh==='round'){o.l=o.l||o.w||'';o.w=o.l}if(sh==='square'||sh==='oct'){o.w=o.w||o.l||'';o.l=o.w}if(was==='round'&&(sh==='rect'||sh==='octl'))o.w=o.w||o.l}
const tbLine=it=>tbList(it).map(t=>(TBT[t.type]||'طاولة')+(tbModelName(t)?' '+tbModelName(t):'')+(+t.qty>1?' × '+(+t.qty):'')).join('، ');
/* 14/12: tables chosen by picture. A table from a model shows the model's picture (the shape comes with it);
   «+ طاولة كبيرة / صغيرة» opens the pictures of that kind (several at once, a tap adds one more); «بدون موديل» as before */
const tbModelOf=t=>t.model&&(settings.tmodels||[]).find(x=>x.id===t.model)||null;
function tablesBlock(it){const L=tbList(it);
 return `<span class="lbl">طاولات الصالون</span><div class="tblist">${L.map((t,j)=>{const m=tbModelOf(t),src=tbImgSrc(m);return `<div class="item" style="flex-wrap:wrap;align-items:flex-start">
  ${src?`<button class="tbpicb" data-tbpick="${t.type}:${j}" aria-label="تغيير الطاولة"><img src="${src}" alt=""></button>`:''}
  <span class="grow" style="flex:1 1 50%"><b>${esc(tbModelName(t)||TBT[t.type]||'طاولة')}</b><small>${src?esc(TBT[t.type]||'')+(t.shape&&TBS[t.shape]?' · '+TBS[t.shape]:'')+(tbSetTxt(t)?' · '+tbSetTxt(t):''):(TBS[t.shape]||'بدون شكل')}${tbN(t)===1&&tbDimsTxt(t)?' · <bdi dir="ltr">'+tbDimsTxt(t)+'</bdi>':''}</small></span>
  <span class="tbrow" style="margin:0"><button class="tbb" data-tbq="${j}:-1" aria-label="أقل">−</button><b style="min-width:24px;text-align:center">${+t.qty||1}</b><button class="tbb" data-tbq="${j}:1" aria-label="أكثر">+</button></span>
  <button class="kebab" data-tbdel="${j}" aria-label="حذف الطاولة"><i data-lucide="trash-2"></i></button>
  <div style="flex:1 0 100%;display:grid;gap:8px;margin-top:6px">
   ${!m?`<button class="tbb" data-tbpick="${t.type}:${j}"><i data-lucide="image"></i> اختيار من الطاولات</button>`:''}
   ${t.model||tbDimsTxt(t)?`<div class="tbrow"><span class="note" style="margin:0">المقاسات: <b>${tbDimsHtml(t)||'—'}</b>${t.custom?' · معدّلة لهذه الطلبية':''}</span><button class="tbb" data-tbdims="${j}">${t.dimEdit?'تم':'تعديل المقاسات'}</button></div>`:''}
   ${t.dimEdit?(()=>{const sh=tbSh(t)||'rect',F=TBF[sh]||TBF.rect,n=tbN(t);return (n>1?`<div class="tbdimw">${tbOct(sh)?tbMiniSVG(sh,t.dims):''}<div style="flex:1;min-width:0">${tbSetRows(n,F,tbSetDims(t,t.dims||{}),(s,k)=>`data-tbdim="${j}:${k}${s?':'+s:''}"`,'')}</div></div>`:`<div class="tbdimw">${tbOct(sh)?tbMiniSVG(sh,t.dims):''}<div class="grid2" style="flex:1;grid-template-columns:repeat(${F.length},minmax(0,1fr))">${F.map(([k,n])=>`<div><label class="lbl" style="margin-top:0">${n}</label><div class="unit"><input data-tbdim="${j}:${k}" inputmode="decimal" lang="en" dir="ltr" value="${esc((t.dims||{})[k]||'')}"><span>cm</span></div></div>`).join('')}</div></div>`)+(tbOct(sh)?'<p class="note" style="margin:0">يُقاس بين الضلعين المتقابلين، وليس بين الرأسين.</p>':'')})():''}
   ${src?'':`<div class="tbrow">${Object.entries(TBS).map(([k,n])=>`<button class="tbb tbc" data-tbshape="${j}:${k}" aria-pressed="${t.shape===k}">${n}</button>`).join('')}</div>`}
   <input data-tbnote="${j}" value="${esc(t.note||'')}" placeholder="ملاحظة (اللون، النقش…)">
   <div class="tbrow">${t.img&&t.img.thumb?`<img src="${t.img.thumb}" alt="" style="width:64px;height:64px;object-fit:cover;border-radius:10px">`:''}<button class="tbb" data-tbimg="${j}"><i data-lucide="camera"></i> ${t.img?'تغيير الصورة':'صورة خاصة'}</button>${t.img?`<button class="kebab" data-tbimgx="${j}" aria-label="حذف الصورة"><i data-lucide="x"></i></button>`:''}</div>
  </div></div>`}).join('')}</div>
 <div class="row"><button class="btn" data-tbadd="tbig"><i data-lucide="plus"></i>طاولة كبيرة</button><button class="btn" data-tbadd="tsmall"><i data-lucide="plus"></i>طاولة صغيرة</button></div>`}
/* the nine owner tables become models once (manager's device; the names are temporary) */
function tbSeed(){if(settings.tseed||!CANW())return false;settings.tmodels=Array.isArray(settings.tmodels)?settings.tmodels:[];
 TBLIB.forEach(([ic,name,sh])=>settings.tmodels.push({id:'tm'+rid(8),name,type:'tbig',ic,l:'',w:'',h:'',...(sh==='round'?{rd:1}:{})}));settings.tseed=1;settings.tbrd=1;
 /* saved at once, also when the settings page holds other changes (they stay held: the snapshot gets the new tables too) */
 const h=typeof SET_HOLD!=='undefined'?SET_HOLD:null;try{if(h){const o=JSON.parse(h.s);o.tmodels=settings.tmodels;o.tseed=1;h.s=JSON.stringify(o);h.snap=h.s+'|'+h.p+'|'+h.off}}catch(e){}
 try{if(h)SET_HOLD=null;saveCompany()}finally{if(h)SET_HOLD=h}return true}
const tbPicks=type=>(Array.isArray(settings.tmodels)?settings.tmodels:[]).filter(m=>m&&m.name&&!m.hid&&(m.type||'tbig')===type);
let TBP=null;/* picker: {type, j (replace) | null, sel:{id:n}} */
function tbPickHtml(){if(!TBP)return'';const L=tbPicks(TBP.type),n=Object.values(TBP.sel).reduce((a,b)=>a+b,0);
 return `<div class="tbsheet" data-tbpx><div class="tbsb" role="dialog" aria-modal="true" aria-label="اختيار الطاولات"><h3>${TBP.j!=null?'تغيير الطاولة':TBT[TBP.type]}</h3><p class="note" style="margin:0 0 8px">${TBP.j!=null?'اضغط على الطاولة الجديدة.':'اضغط على الصورة. ضغطة أخرى تزيد العدد.'}</p>
 ${L.length?`<div class="tbgrid">${L.map(m=>{const c=TBP.sel[m.id]||0,src=tbImgSrc(m);return `<button class="tbpic" data-tbsel="${m.id}" aria-pressed="${!!c}">${c&&TBP.j==null?`<i>${c}</i>`:''}${src?`<img src="${src}" alt="">`:'<span class="tbnoimg"><i data-lucide="image-off"></i></span>'}<span>${esc(m.name)}</span>${[m.l,m.w].some(Boolean)?`<small dir="ltr">${esc(m.l||'—')}×${esc(m.w||'—')}</small>`:''}</button>`}).join('')}</div>`:`<p class="note">لا توجد ${TBP.type==='tsmall'?'طاولات صغيرة':'طاولات كبيرة'} في الإعدادات بعد.</p>`}
 <div class="row" style="margin-top:10px">${TBP.j==null?`<button class="btn main" data-tbpok ${n?'':'disabled'}>إضافة (${n})</button>`:''}<button class="btn" data-tbpnone>${TBP.j==null?'طاولة بدون موديل':'بدون موديل'}</button><button class="btn" data-tbpx>إلغاء</button></div></div></div>`}
/* rows of a nested set: one line per table, the field names once on top */
function tbSetRows(n,F,D,attr,dis){return `<div class="tbsetg" style="grid-template-columns:auto repeat(${F.length},minmax(0,1fr))"><span></span>${F.map(([,nm])=>`<small>${nm}</small>`).join('')}
 ${D.map((d,s)=>`<b>${tbSetLbl(n,s)}</b>${F.map(([k,nm])=>`<div class="unit"><input ${attr(s,k)} inputmode="decimal" lang="en" dir="ltr" value="${esc((d||{})[k]||'')}" aria-label="${tbSetLbl(n,s)} ${nm}" ${dis}><span>cm</span></div>`).join('')}`).join('')}</div>`}
function tbFromModel(t,m){const sh=tmSh(m);t.type=m.type||t.type||'tbig';t.model=m.id;t.mname=m.name;
 t.dims=sh==='round'?{l:m.l||'',w:m.l||'',h:m.h||''}:sh==='square'||sh==='oct'?{l:m.w||m.l||'',w:m.w||m.l||'',h:m.h||''}:{l:m.l||'',w:m.w||'',h:m.h||''};
 if(sh==='round')t.rd=1;else delete t.rd;t.shape=sh;if(tbOct(sh)&&m.cut)t.cut=m.cut;else delete t.cut;delete t.custom;
 const n=tbN(m);if(n>1){t.n=n;t.sub=tbSetDims(m,{}).slice(1).map(d=>{const o={l:d.l||'',w:d.w||'',h:d.h||''};tbNorm(o,sh);return o})}else{delete t.n;delete t.sub}}
function tbItem(){return edit!=null&&order.items[edit]&&order.items[edit].type==='salon'?order.items[edit]:null}
function tbSave(rerender){save();if(rerender)render(true)}
window.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||!b.closest('#app'))return;const d=b.dataset;
 if(!['tbadd','tbdel','tbq','tbshape','tbimg','tbimgx','tbdims','tbpick','tbsel','tbpok','tbpnone','tbpx'].some(k=>d[k]!=null))return;e.stopPropagation();const it=tbItem();if(!it)return;it.tables=tbList(it);
 if(d.tbadd){if(d.tbadd==='tbig')tbSeed();if(!tbPicks(d.tbadd).length){it.tables.push({type:d.tbadd,qty:1,shape:'',note:''});tbSave(true);return}TBP={type:d.tbadd,j:null,sel:{}};render(true)}
 else if(d.tbpick){const[ty,j]=d.tbpick.split(':');TBP={type:ty,j:+j,sel:{}};render(true)}
 else if(d.tbsel){if(!TBP)return;const m=(settings.tmodels||[]).find(x=>x.id===d.tbsel);if(!m)return;if(TBP.j!=null){const t=it.tables[TBP.j];if(t)tbFromModel(t,m);TBP=null;tbSave(true);return}TBP.sel[m.id]=(TBP.sel[m.id]||0)+1;if(TBP.sel[m.id]>9)delete TBP.sel[m.id];render(true)}
 else if(d.tbpok!=null){if(!TBP)return;Object.entries(TBP.sel).forEach(([id,q])=>{const m=(settings.tmodels||[]).find(x=>x.id===id);if(!m)return;const ex=it.tables.find(t=>t.model===id&&!t.custom);if(ex)ex.qty=(+ex.qty||1)+q;else{const t={type:m.type||TBP.type,qty:q,note:''};tbFromModel(t,m);it.tables.push(t)}});TBP=null;tbSave(true)}
 else if(d.tbpnone!=null){if(!TBP)return;if(TBP.j!=null){const t=it.tables[TBP.j];if(t){delete t.model;delete t.mname;delete t.dims;delete t.custom;t.shape=t.shape||''}}else it.tables.push({type:TBP.type,qty:1,shape:'',note:''});TBP=null;tbSave(true)}
 else if(d.tbpx!=null){if(e.target.closest('.tbsb')&&!b.matches('[data-tbpx]'))return;TBP=null;render(true)}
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
 if(m)tbFromModel(x,m);else{delete x.model;delete x.mname;delete x.dims;delete x.custom}tbSave(true)});
document.addEventListener('input',e=>{const t=e.target,d=t.dataset||{};if(d.tbdim!=null){const it=tbItem();if(!it)return;const[j,k,sb]=d.tbdim.split(':'),x=tbList(it)[+j];if(!x)return;x.dims=x.dims||{};let o=x.dims;if(sb){x.sub=Array.isArray(x.sub)?x.sub:[];o=x.sub[+sb-1]=x.sub[+sb-1]||{}}o[k]=t.value;tbMirror(o,tbSh(x)||'rect',k);x.custom=true;{const w=t.closest('.tbdimw'),sv=w&&w.querySelector('.tbmini');if(sv)sv.outerHTML=tbMiniSVG(tbSh(x),x.dims)}clearTimeout(tbSave.t);tbSave.t=setTimeout(()=>save(),500);return}if(d.tbnote==null)return;const it=tbItem();if(!it)return;const x=tbList(it)[+d.tbnote];if(!x)return;x.note=t.value;clearTimeout(tbSave.t);tbSave.t=setTimeout(()=>save(),500)});

/* table models and their default sizes (Settings → defaults) */
const TM_OPEN=new Set();document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.matches&&d.matches('details.tmd')){const i=+d.dataset.tmi;d.open?TM_OPEN.add(i):TM_OPEN.delete(i)}},true);
/* 14/12: Settings → «موديلات الطاولات»: a list with pictures; a table opens its page: picture (the owner's pictures or one from the phone),
   name, kind, sizes, material, top, notes for the workshop, shown or hidden in orders */
let TMED=null,TMPICK=false;/* 15/12: the icon picker shows only the chosen icon; a tap opens the others */
/* 15/12: model sections. Built in: big tables, small tables (both used in orders), armrests; the owner adds his own
   (settings.mcats=[{id,name,ic}]). A model's section is its «type»; only tbig/tsmall models reach the orders. */
const MC_BASE=[{id:'tbig',name:'الطاولات الكبيرة',ic:'table'},{id:'tsmall',name:'الطاولات الصغيرة',ic:'square'},{id:'arm',name:'المساند',ic:'armchair'},{id:'box',name:'البوكسات',ic:'box'}];
/* 15/12: armrest shapes and box kinds come from the sections «المساند» and «البوكسات». The old fixed ones become models
   with the same ids (straight, slant, curve, steps; drawer, closed), so old orders keep their pictures and names.
   A deleted armrest / box model is only marked «del»: orders that used it keep its name and picture. */
/* 15/12: armrest = السمك (w, written in the order) · العرض (dp: empty = the foam width «عمق الجلسة») · الارتفاع (h, 55);
   box = الطول (dp: empty = the foam width) · العرض (w, 40, written in the order along the salon) · الارتفاع (h, 40) */
const AB_H={arm:'55',box:'40'};
const AB_SEED=()=>({arm:Object.entries(ARMSH).map(([k,n])=>({id:k,name:n,type:'arm',ic:'a:'+k,w:String(settings.arm||'10'),h:AB_H.arm})),
 box:[{id:'drawer',name:'بوكس بدرج',type:'box',ic:'b:drawer',dr:1,w:String(settings.box||'40'),h:AB_H.box},{id:'closed',name:'بوكس بدون درج',type:'box',ic:'b:closed',dr:0,w:String(settings.box||'40'),h:AB_H.box}]});
function abSeed(){if(!CANW())return false;
 /* 15/12: two separate nested-table models: «طاولتان متداخلتان» (picture t4) becomes a set of 2, and «ثلاث طاولات متداخلة» (picture t10, set of 3) is added beside it, once */
 if(settings.tseed&&!settings.tnest){settings.tnest=1;const L=settings.tmodels=Array.isArray(settings.tmodels)?settings.tmodels:[];
  L.forEach(m=>{if(m&&m.ic==='t4'&&!m.pic&&m.n==null){m.n=2;m.sub=Array.isArray(m.sub)?m.sub:[{l:'',w:'',h:''}]}});
  if(!L.some(m=>m&&m.ic==='t10')){const k=L.findIndex(m=>m&&m.ic==='t4'),nm={id:'tm'+rid(8),name:'ثلاث طاولات متداخلة',type:'tbig',ic:'t10',sh:'square',l:'',w:'',h:'',n:3,sub:[{l:'',w:'',h:''},{l:'',w:'',h:''}]};if(k<0)L.push(nm);else L.splice(k+1,0,nm)}
  abSave()}
 /* 15/12: tables seeded before get «دائرية» once, from their picture */
 if(settings.tseed&&!settings.tbrd){settings.tbrd=1;const R=TBLIB.filter(x=>x[2]==='round').map(x=>x[0]);(settings.tmodels||[]).forEach(m=>{if(m&&(m.type||'tbig').startsWith('t')&&!m.pic&&R.includes(m.ic)&&m.rd==null)m.rd=1});abSave()}
 /* models seeded before 15/12 get the default height once */
 if(settings.abseed&&!settings.abh){settings.abh=1;(settings.tmodels||[]).forEach(m=>{if(m&&(m.type==='arm'||m.type==='box')&&!m.h)m.h=AB_H[m.type]});abSave();return true}
 if(settings.abseed)return false;settings.tmodels=Array.isArray(settings.tmodels)?settings.tmodels:[];const S=AB_SEED();
 S.arm.concat(S.box).forEach(m=>{if(!settings.tmodels.some(x=>x.id===m.id))settings.tmodels.push(m)});settings.abseed=1;settings.abh=1;abSave();return true}
function abSave(){const h=typeof SET_HOLD!=='undefined'?SET_HOLD:null;try{if(h){const o=JSON.parse(h.s);o.tmodels=settings.tmodels;o.abseed=settings.abseed;o.abh=settings.abh;o.tbrd=settings.tbrd;o.tnest=settings.tnest;h.s=JSON.stringify(o);h.snap=h.s+'|'+h.p+'|'+h.off}}catch(e){}
 try{if(h)SET_HOLD=null;saveCompany()}finally{if(h)SET_HOLD=h}}
const abAll=type=>{const L=(Array.isArray(settings.tmodels)?settings.tmodels:[]).filter(m=>m&&m.type===type);if(settings.abseed)return L;const S=AB_SEED()[type]||[];return S.filter(s=>!L.some(m=>m.id===s.id)).concat(L)};
const abModel=id=>id?(abAll('arm').find(m=>m.id===id)||abAll('box').find(m=>m.id===id)||null):null;
const abName=id=>{const m=abModel(id);return m?m.name:(ARMSH[id]||BOXST[id]||'')};
const abDr=id=>{if(!id)return'';const m=abModel(id),dr=m?m.dr:id==='drawer'?1:id==='closed'?0:null;return dr==null?'':dr?' · بدرج':' · بدون درج'};
/* the pictures shown in an order: models in use, and the one already chosen even if it was hidden or deleted since */
const abPicks=(type,cur)=>abAll(type).filter(m=>m.name&&((!m.hid&&!m.del)||m.id===cur));
const MC_ICS=['box','package','lamp','frame','shapes','layers','sofa','armchair'];
const mcAll=()=>MC_BASE.concat(Array.isArray(settings.mcats)?settings.mcats.filter(c=>c&&c.id&&c.name):[]);
const mcGet=id=>mcAll().find(c=>c.id===id)||null;
let MCNEW={name:'',ic:'box'};
function mcNewHtml(dis){return `<div class="srow"><button class="nav prev" data-dft="home"><i data-lucide="chevron-right"></i>موديلات الخشب</button></div><h3 class="dfh">قسم جديد</h3>
 <div class="side"><label class="lbl" for="mcn" style="margin-top:0">اسم القسم</label><input id="mcn" data-mcn value="${esc(MCNEW.name)}" placeholder="البوكسات، المرايا…" ${dis}>
 <span class="lbl">أيقونة القسم</span><div class="mcics">${MC_ICS.map(k=>`<button data-mcic="${k}" aria-pressed="${MCNEW.ic===k}" aria-label="${k}" ${dis}><i data-lucide="${k}"></i></button>`).join('')}</div><p class="note mcerr" id="mcerr" hidden>اكتب اسم القسم أولاً</p></div>
 <div class="row"><button class="btn pri" data-mcadd ${dis}><i data-lucide="plus"></i>إضافة القسم</button><button class="btn" data-dft="home">تراجع</button></div>`}
document.addEventListener('input',e=>{if(e.target.matches&&e.target.matches('[data-mcn]')){MCNEW.name=e.target.value;const r=document.getElementById('mcerr');if(r)r.hidden=true}});
window.addEventListener('click',async e=>{const b=e.target.closest('[data-mcic],[data-mcadd],[data-mcdel]');if(!b||!b.closest('#app')||!CANW())return;e.stopPropagation();const d=b.dataset;
 if(d.mcic){MCNEW.ic=d.mcic;render(true);return}
 if(d.mcadd!=null){const n=MCNEW.name.trim();if(!n){const r=document.getElementById('mcerr');if(r)r.hidden=false;return}settings.mcats=Array.isArray(settings.mcats)?settings.mcats:[];const id='mc'+rid(8);settings.mcats.push({id,name:n,ic:MCNEW.ic});MCNEW={name:'',ic:'box'};saveCompany();DFT=id;TMED=null;render(true);toast('تمت إضافة القسم');return}
 if(d.mcdel){const c=(settings.mcats||[]).find(x=>x.id===d.mcdel);if(!c)return;const n=(settings.tmodels||[]).filter(m=>m.type===c.id).length;
  if(!(await askDlg({title:'حذف القسم؟',msg:n?`سيُحذف القسم «${c.name}» مع ${n} موديلات فيه.`:`سيُحذف القسم «${c.name}».`,ok:'حذف',danger:1})))return;
  settings.mcats=settings.mcats.filter(x=>x.id!==c.id);settings.tmodels=(settings.tmodels||[]).filter(m=>m.type!==c.id);saveCompany();DFT='home';render(true)}},true);
function tmEditor(cat){tbSeed();abSeed();cat=cat||'tbig';const C=mcGet(cat)||MC_BASE[0],L=Array.isArray(settings.tmodels)?settings.tmodels:[],dis=CANW()?'':'disabled';
 if(TMED!=null&&L[TMED]){const i=TMED,m=L[i],cur=m.pic?'pic':m.ic||'';
  return `<div class="srow"><button class="nav prev" data-tmback><i data-lucide="chevron-right"></i>${esc(C.name)}</button></div>
  <div class="side"><div class="tmtop"><div class="tmicw">${(()=>{const src=tbImgSrc(m);return `<button class="tmicsel" data-tmicopen aria-expanded="${TMPICK}" aria-label="تغيير الأيقونة" ${dis}><span class="tbpic" aria-pressed="true">${src?`<img src="${src}" alt="">`:'<i data-lucide="image-plus"></i>'}</span><small>${src?'تغيير الأيقونة':'اختيار أيقونة'}</small></button>`})()}</div>
  <div class="grow"><label class="lbl" for="tmn" style="margin-top:0">اسم الموديل</label><input id="tmn" data-tm="${i}:name" value="${esc(m.name||'')}" placeholder="اسم الموديل" ${dis}></div></div>
  ${TMPICK?`<div class="tmpick"><span class="lbl" style="margin-top:0">اختر أيقونة</span><div class="tbgrid">${(cat==='arm'?Object.keys(ARMIMG).map(k=>'a:'+k):cat==='box'?Object.keys(BOXIMG).map(k=>'b:'+k):cat==='tbig'||cat==='tsmall'?Object.keys(TBIMG):Object.keys(TBIMG).concat(Object.keys(ARMIMG).map(k=>'a:'+k),Object.keys(BOXIMG).map(k=>'b:'+k))).map((k,n)=>`<button class="tbpic" data-tmic="${i}:${k}" aria-pressed="${cur===k}" aria-label="صورة ${n+1}" ${dis}><img src="${icSrc(k)}" alt=""></button>`).join('')}${m.pic?`<button class="tbpic" aria-pressed="true" data-tmic="${i}:pic"><img src="${m.pic}" alt=""></button>`:''}<button class="tbpic tbup" data-tmup="${i}" ${dis}><i data-lucide="image-plus"></i><span>صورة من الهاتف</span></button></div></div>`:''}
  ${cat==='arm'||cat==='box'?`<span class="lbl tmsz">المقاسات الافتراضية</span><div class="tmdims">${cat==='box'?'':`<div><label for="tmw">السمك</label><div class="unit"><input id="tmw" data-tm="${i}:w" inputmode="decimal" lang="en" dir="ltr" value="${esc(m.w||'')}" ${dis}><span>cm</span></div></div>`}
  <div><label for="tmdp">${cat==='box'?'الطول':'العرض'}</label><div class="unit"><input id="tmdp" data-tm="${i}:dp" inputmode="decimal" lang="en" dir="ltr" class="${m.dp?'':'tmlk'}" value="${esc(m.dp||settings.depth||'')}" ${dis}><span>cm</span></div><button class="tmlkb" data-tmdp="${i}" ${m.dp?'':'aria-pressed="true"'} ${dis}><i data-lucide="${m.dp?'unlink':'link'}"></i>${m.dp?'رجوع لعرض الإسفنج':'مثل عرض الإسفنج'}</button></div>${cat==='box'?`
  <div><label for="tmw">العرض</label><div class="unit"><input id="tmw" data-tm="${i}:w" inputmode="decimal" lang="en" dir="ltr" value="${esc(m.w||'')}" ${dis}><span>cm</span></div></div>`:''}
  <div><label for="tmh">الارتفاع</label><div class="unit"><input id="tmh" data-tm="${i}:h" inputmode="decimal" lang="en" dir="ltr" value="${esc(m.h||'')}" ${dis}><span>cm</span></div></div></div><p class="note" style="margin:6px 0 0">${cat==='arm'?'السمك':'العرض'} يُكتب تلقائياً عند اختياره في الطلبية، ويمكن تغييره لكل زبون.</p>${cat==='box'?`<div class="dfrow" style="margin-top:6px"><span>بدرج · يُكتب في ورقة التصنيع</span><button class="lksw" role="switch" aria-checked="${!!m.dr}" aria-label="بدرج" data-tmdr="${i}" ${dis}></button></div>`:''}`:(()=>{const sh=tmSh(m),F=TBF[sh],n=tbN(m);return `<span class="lbl tmsz">شكل الطاولة</span><div class="segc tmshp">${TB_SH.map(k=>`<button data-tmsh="${i}:${k}" aria-pressed="${sh===k}" ${dis}>${TBS[k]}</button>`).join('')}</div>
  <span class="lbl">عدد الطاولات في الطقم</span><div class="segc tmshp">${[[1,'طاولة واحدة'],[2,'متداخلتان'],[3,'3 متداخلة']].map(([v,nm])=>`<button data-tmn="${i}:${v}" aria-pressed="${n===v}" ${dis}>${nm}</button>`).join('')}</div>
  <div class="tmshw"><span id="tmmini">${tbMiniSVG(sh,m)}</span><div style="flex:1;min-width:0"><span class="lbl" style="margin-top:0">المقاسات الافتراضية</span>${n>1?tbSetRows(n,F,tbSetDims(m,m),(s,k)=>s?`data-tmsub="${i}:${s}:${k}"`:`id="tm${k}" data-tm="${i}:${k}"`,dis):`<div class="tmdims" style="grid-template-columns:repeat(${F.length},minmax(0,1fr))">${F.map(([k,n])=>`<div><label for="tm${k}">${n}</label><div class="unit"><input id="tm${k}" data-tm="${i}:${k}" inputmode="decimal" lang="en" dir="ltr" value="${esc(m[k]||'')}" ${dis}><span>cm</span></div></div>`).join('')}</div>`}</div></div>${tbOct(sh)?'<p class="note" style="margin:4px 0 0">يُقاس بين الضلعين المتقابلين، وليس بين الرأسين.</p>':''}`})()}
  <details class="tmmore"${m.mat||m.top||m.note||m.hid||m.cut?' open':''}><summary>معلومات للورشة (اختياري)</summary>
  <div class="dfrow"><label for="tmmat">الخامة</label><input id="tmmat" data-tm="${i}:mat" value="${esc(m.mat||'')}" placeholder="خشب زان، MDF…" style="max-width:60%" ${dis}></div>
  <div class="dfrow"><label for="tmtop">السطح</label><input id="tmtop" data-tm="${i}:top" value="${esc(m.top||'')}" placeholder="زجاج 8 مم…" style="max-width:60%" ${dis}></div>
  ${(cat==='tbig'||cat==='tsmall'||!MC_BASE.some(c=>c.id===cat))&&tbOct(tmSh(m))?`<div class="dfrow"><label for="tmcut">قص الزوايا</label><div class="unit" style="max-width:40%"><input id="tmcut" data-tm="${i}:cut" inputmode="decimal" lang="en" dir="ltr" value="${esc(m.cut||'')}" placeholder="—" ${dis}><span>cm</span></div></div>`:''}
  <label class="lbl" for="tmnote">ملاحظات للورشة</label><textarea id="tmnote" data-tm="${i}:note" rows="3" placeholder="الحواف، الأرجل، التشطيب…" ${dis}>${esc(m.note||'')}</textarea>
  ${MC_BASE.some(c=>c.id===cat)?`<div class="dfrow"><span>تظهر في الطلبيات</span><button class="lksw" role="switch" aria-checked="${!m.hid}" aria-label="تظهر في الطلبيات" data-tmhid="${i}" ${dis}></button></div>`:''}</details></div>
  <div class="row"><button class="btn" data-tmdel="${i}" style="color:var(--bad)" ${dis}><i data-lucide="trash-2"></i>حذف الموديل</button></div><p class="note">تعديل موديل هنا لا يغيّر ما سُجّل سابقاً في الطلبيات.</p>`}
 TMED=null;const own=!MC_BASE.some(c=>c.id===cat);
 const rows=L.map((m,i)=>[m,i]).filter(([m])=>(m.type||'tbig')===cat&&!m.del);
 return `<div class="srow"><button class="nav prev" data-dft="home"><i data-lucide="chevron-right"></i>موديلات الخشب</button></div><h3 class="dfh">${esc(C.name)}</h3>
 <div class="side dfl">${rows.length?rows.map(([m,i])=>{const src=tbImgSrc(m);return `<button class="tmrow" data-tmed="${i}">${src?`<img src="${src}" alt="">`:'<span class="tbnoimg"><i data-lucide="image-off"></i></span>'}<span class="grow"><b>${esc(m.name||'موديل بدون اسم')}</b>${m.hid?' <small class="tmhid">مخفية</small>':''}<small>${cat==='arm'||cat==='box'?([m.w,m.dp||settings.depth,m.h].some(Boolean)?`<bdi dir="ltr">${(cat==='box'?[m.dp||settings.depth,m.w,m.h]:[m.w,m.dp||settings.depth,m.h]).map(x=>x?esc(fU(+x)):'—').join(' × ')} ${esc(uName())}</bdi>`:'بدون مقاسات')+(cat==='box'?(m.dr?' · بدرج':' · بدون درج'):''):tbN(m)>1?esc(tbSetTxt(m))+tbDimsHtml({...m,dims:m,shape:tmSh(m)}):tmSh(m)==='round'&&(m.l||m.h)?`<bdi dir="ltr">Ø ${m.l?esc(fU(+m.l)):'—'} × ${m.h?esc(fU(+m.h)):'—'} ${esc(uName())}</bdi>`:[m.l,m.w,m.h].some(Boolean)?(m.sh&&TBS[m.sh]?esc(TBS[m.sh])+' · ':'')+`<bdi dir="ltr">${(m.sh==='square'||m.sh==='oct'?[m.w||m.l,m.w||m.l,m.h]:[m.l,m.w,m.h]).map(x=>x?esc(fU(+x)):'—').join(' × ')} ${esc(uName())}</bdi>`:'بدون مقاسات'}</small></span><i data-lucide="chevron-left"></i></button>`}).join(''):'<p class="note" style="margin:4px">لا توجد موديلات بعد.</p>'}</div>
 <div class="row"><button class="btn" data-tmadd="${esc(cat)}" ${dis}><i data-lucide="plus"></i>موديل جديد</button></div>
 ${own&&!dis?`<div class="row"><button class="btn" data-mcdel="${esc(cat)}" style="color:var(--bad)"><i data-lucide="trash-2"></i>حذف القسم</button></div>`:''}`}
window.addEventListener('click',e=>{const b=e.target.closest('[data-tmed],[data-tmback]');if(!b||!b.closest('#app'))return;e.stopPropagation();TMED=b.dataset.tmed!=null?+b.dataset.tmed:null;TMPICK=false;render(true);window.scrollTo(0,0)},true);
window.addEventListener('click',e=>{const b=e.target.closest('[data-tmicopen]');if(!b||!b.closest('#app')||b.disabled)return;e.stopPropagation();TMPICK=!TMPICK;render(true)},true);
window.addEventListener('click',async e=>{const b=e.target.closest('[data-tmadd],[data-tmdel],[data-tmtype],[data-tmic],[data-tmup],[data-tmhid],[data-tmdr],[data-tmdp],[data-tmrd],[data-tmsh],[data-tmn]');if(!b||!b.closest('#app')||!CANW())return;const d=b.dataset;settings.tmodels=Array.isArray(settings.tmodels)?settings.tmodels:[];
 if(d.tmic){const q=d.tmic.indexOf(':'),i=d.tmic.slice(0,q),k=d.tmic.slice(q+1),m=settings.tmodels[+i];if(!m)return;if(k!=='pic'){m.ic=k;delete m.pic}TMPICK=false;saveCompany();render(true);return}
 if(d.tmsh){const[i,v]=d.tmsh.split(':'),m=settings.tmodels[+i];if(!m||!TBF[v])return;const was=tmSh(m);m.sh=v;if(v==='round'){m.rd=1;m.l=m.l||m.w||'';m.w=m.l}else delete m.rd;
  if(v==='square'||v==='oct'){m.w=m.w||m.l||'';m.l=m.w}if(was==='round'&&(v==='rect'||v==='octl'))m.w=m.w||m.l;(Array.isArray(m.sub)?m.sub:[]).forEach(o=>o&&tbNorm(o,v,was));saveCompany();render(true);return}
 if(d.tmn){const[i,v]=d.tmn.split(':'),m=settings.tmodels[+i];if(!m)return;if(+v>1){m.n=+v;m.sub=Array.isArray(m.sub)?m.sub:[];while(m.sub.length<+v-1)m.sub.push({l:'',w:'',h:''})}else delete m.n;saveCompany();render(true);return}
 if(d.tmrd){const[i,v]=d.tmrd.split(':'),m=settings.tmodels[+i];if(!m)return;if(+v)m.rd=1;else delete m.rd;saveCompany();render(true);return}
 if(d.tmdp!=null){const m=settings.tmodels[+d.tmdp];if(!m||!m.dp)return;delete m.dp;saveCompany();render(true);return}
 if(d.tmdr!=null){const m=settings.tmodels[+d.tmdr];if(!m)return;m.dr=m.dr?0:1;saveCompany();render(true);return}
 if(d.tmhid!=null){const m=settings.tmodels[+d.tmhid];if(!m)return;m.hid=!m.hid;if(!m.hid)delete m.hid;saveCompany();render(true);return}
 if(d.tmup!=null){const i=+d.tmup,inp=document.createElement('input');inp.type='file';inp.accept='image/*';inp.style.display='none';document.body.appendChild(inp);
  inp.onchange=async()=>{const f=inp.files[0];inp.remove();if(!f)return;try{const pic=await tbSquare(f);const m=settings.tmodels[i];if(!m)return;m.pic=pic;delete m.ic;TMPICK=false;saveCompany();render(true)}catch(er){toast('تعذّر قراءة الصورة')}};inp.click();return}
 if(d.tmadd!=null){TMED=settings.tmodels.length;TMPICK=false;settings.tmodels.push({id:'tm'+rid(8),name:'',type:d.tmadd||'tbig',l:'',w:d.tmadd==='arm'?String(settings.arm||''):d.tmadd==='box'?String(settings.box||''):'',h:AB_H[d.tmadd]||'',...(d.tmadd==='box'?{dr:0}:{})})}
 else if(d.tmdel!=null){if(!(await askDlg({title:'حذف الموديل؟',msg:'الطاولات المسجلة سابقاً تحتفظ بمقاساتها.',ok:'حذف',danger:1})))return;{const m=settings.tmodels[+d.tmdel];if(m&&(m.type==='arm'||m.type==='box'))m.del=1;else settings.tmodels.splice(+d.tmdel,1)}TMED=null}
 else if(d.tmtype){const[i,v]=d.tmtype.split(':');if(settings.tmodels[+i])settings.tmodels[+i].type=v}
 saveCompany();render(true)});
document.addEventListener('input',e=>{const t=e.target,d=t.dataset||{};if(d.tm==null||!CANW())return;if(/:dp$/.test(d.tm)){t.classList.remove('tmlk');const b=t.closest('div').parentNode.querySelector('.tmlkb');if(b){b.removeAttribute('aria-pressed');b.lastChild.textContent='رجوع لعرض الإسفنج'}}const[i,k]=d.tm.split(':'),m=(settings.tmodels||[])[+i];if(!m)return;m[k]=t.value;if(m.type!=='arm'&&m.type!=='box'){const sh=tmSh(m);tbMirror(m,sh,k);if(k==='l'||k==='w'){const mm=document.getElementById('tmmini');if(mm)mm.innerHTML=tbMiniSVG(sh,m)}}clearTimeout(tmEditor.t);tmEditor.t=setTimeout(saveCompany,600)});

/* a phone photo → a 240×240 JPEG on white (kept in the settings; printed on the sheet) */
async function tbSquare(f){const u=URL.createObjectURL(f);try{const im=new Image();im.src=u;await im.decode();const c=document.createElement('canvas');c.width=c.height=240;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,240,240);
 const k=Math.min(224/im.naturalWidth,224/im.naturalHeight),w=im.naturalWidth*k,h=im.naturalHeight*k;x.drawImage(im,(240-w)/2,(240-h)/2,w,h);return c.toDataURL('image/jpeg',.78)}finally{URL.revokeObjectURL(u)}}

document.addEventListener('input',e=>{const t=e.target,d=t.dataset||{};if(d.tmsub==null||!CANW())return;const[i,sb,k]=d.tmsub.split(':'),m=(settings.tmodels||[])[+i];if(!m)return;m.sub=Array.isArray(m.sub)?m.sub:[];const o=m.sub[+sb-1]=m.sub[+sb-1]||{};o[k]=t.value;tbMirror(o,tmSh(m),k);clearTimeout(tmEditor.t);tmEditor.t=setTimeout(saveCompany,600)});
