/* ======================================================================
   V6 — export / import (EX01–EX20) and backup (BK01–BK17)
   ====================================================================== */
const today=()=>{const d=new Date(),z=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}`};
const safeName=s=>String(s||'').replace(/[^\p{L}\p{N} ._-]/gu,'').trim().slice(0,60)||'file';
function companySettings(withSecrets){const o={};CKEYS.forEach(k=>{if(settings[k]!==undefined)o[k]=settings[k]});if(!withSecrets){delete o.adminHash;delete o.adminSalt}return JSON.parse(JSON.stringify(o))}
function appSnapshot(full,sel){const S=sel||{orders:1,clients:1,products:1,meta:1};const d={app:'asalat-meknes',kind:full?'backup':'export',v:1,version:APPV,at:Date.now(),unitNote:'all lengths in cm'};
 if(S.orders){d.orders=JSON.parse(JSON.stringify(sel&&sel.list?sel.list:orders));d.trashOrders=sel&&sel.list?[]:JSON.parse(JSON.stringify(trash.o))}
 if(S.clients){d.clients=JSON.parse(JSON.stringify(clients));d.trashClients=JSON.parse(JSON.stringify(trash.c))}
 if(S.products)d.products=JSON.parse(JSON.stringify(products));if(full||S.follows)Object.assign(d,fSnapshot());if(S.meta){d.staff=JSON.parse(JSON.stringify(staff));d.settings=companySettings(full)}
 [...(d.orders||[]),...(d.trashOrders||[])].forEach(o=>{delete o.resume;allMedia(o).forEach(m=>{delete m.busy})});return d}
const stName=o=>o.deleted?'محذوفة':ostName(ostOf(o));
const LU=v=>v?uConv(v):'';
function itemDims(it){if(it.type==='salon')return sidesOf(it).map(k=>k+'='+(num(it.wood[k])?LU(num(it.wood[k])):'?')).join('; ');if(it.type==='curtain')return cSegs(it).map(k=>k+'='+(num((it.cs||{})[k])?LU(num(it.cs[k])):'?')).join('; ');return''}
function tables(d){const U=uName(),ol=[...(d.orders||[]),...(d.trashOrders||[]).map(o=>({...o,deleted:o.deleted||1}))];
 const T={};
 if(d.orders)T.orders=[['رقم الطلبية','الزبون','الهاتف','الإمارة','الحالة','تاريخ الإنشاء','آخر تعديل','المنتجات','عدد التسجيلات','ملاحظات'],...ol.map(o=>[oNo(o).replace(/[⁦⁩]/g,'')||'مؤقت',dn(o.client),o.client.phone||'',o.client.emirate||'',stName(o),fmtDay(oCreated(o)),fmtDay(o.ts),prodKinds(o),allMedia(o).length,o.note||''])];
 if(d.orders)T.items=[['رقم الطلبية','المنتج','النوع','الشكل',`الأضلاع / الأجزاء (${U})`,`عمق الجلسة (${U})`,`الطول الكلي (${U})`,`الارتفاع (${U})`,'الطبقات','الأقمشة','التركيب','ملاحظات'],...ol.flatMap(o=>o.items.map((it,i)=>{const no=oNo(o).replace(/[⁦⁩]/g,'')||'مؤقت';
  if(it.type==='salon'){const tot=sidesOf(it).reduce((t,k)=>t+num(it.wood[k]),0);return[no,i+1,'صالون',SHAPES[it.shape]?SHAPES[it.shape].n:'',itemDims(it),LU(num(it.depth)),LU(tot),'','','','',it.note||'']}
  if(it.type==='curtain'){ensureC(it);const n=Math.min(3,+it.layers||1);return[no,i+1,'ستارة',CSH[cshape(it)],itemDims(it)||LU(num(it.width)),'',LU(cTotal(it)),LU(num(it.height)),n,it.fabrics.slice(0,n).filter(Boolean).join(' / '),(it.mount==='rod'?'عمود':'سكة')+' · '+hwName(it),it.note||'']}
  return[no,i+1,it.type||'',it.name||'','','','','','','','',it.note||'']}))];
 if(d.clients)T.clients=[['اللقب','الاسم','الهاتف','الهاتف 2','الإمارة','العنوان','الموقع','ملاحظات','عدد الطلبيات'],...[...d.clients,...(d.trashClients||[])].map(c=>[c.nick||'',c.name||'',c.phone||'',c.phone2||'',c.emirate||'',c.address||'',c.map||'',c.note||'',ordersOf(c.id).length])];
 if(d.products)T.products=[['المنتج','الوصف','المواصفات','عدد الصور'],...d.products.map(p=>[p.name||'',p.desc||'',(p.specs||[]).map(s=>`${s.name}=${(s.options||[]).join('|')}${s.def?' ['+s.def+']':''}`).join('; '),(p.images||[]).length])];
 if(d.follows)T.follows=fTable(d.follows,d.followFin||{});
 return T}
const TBN={orders:'الطلبيات',items:'المنتجات في الطلبيات',clients:'الزبائن',products:'كتالوج المنتجات',follows:'المتابعات'};
const extOf=m=>{const n=m.name||'';if(/\.[a-z0-9]{2,5}$/i.test(n))return n.split('.').pop();const t=(m.type||'').split('/')[1]||'bin';return t.replace('quicktime','mov').replace('x-m4a','m4a').replace('mpeg','mp3').replace('jpeg','jpg')};
async function mediaBytes(m){let b=mediaMem[m.id]||await IDB.get(m.id);if(!b&&(m.asset||(m.parts&&m.parts.length)))b=await fetchMedia(m);return b?new Uint8Array(await b.arrayBuffer()):null}
async function mediaFiles(d,miss){const out=[],map={};for(const o of[...(d.orders||[]),...(d.trashOrders||[])]){const dir='media/'+safeName((oNo(o).replace(/[^\d]/g,'')||o.id)+' '+dn(o.client));let n=0;
  for(const m of allMedia(o)){n++;try{const u=await mediaBytes(m);if(!u){miss.push(m.title||m.id);continue}const p=`${dir}/${String(n).padStart(2,'0')} ${safeName(m.title||(m.kind==='audio'?'ملاحظة صوتية':'فيديو'))}.${extOf(m)}`;out.push({name:p,data:u,store:true});map[m.id]=p}catch(e){miss.push(m.title||m.id)}}}
 for(const p of d.products||[]){let n=0;for(const im of p.images||[]){n++;try{const u=await mediaBytes(im);if(!u){miss.push(im.name);continue}const f=`products/${safeName(p.name)}/${n}.jpg`;out.push({name:f,data:u,store:true});map[im.id]=f}catch(e){miss.push(im.name)}}}return{out,map}}
/* export */
let XS={sel:{orders:1,clients:1,products:1,follows:1,meta:1},from:'',to:'',fmt:'xlsx',media:1,pw:'',busy:0,last:null};
function periodList(){const f=XS.from?new Date(XS.from+'T00:00:00').getTime():-Infinity,t=XS.to?new Date(XS.to+'T23:59:59').getTime():Infinity;return o=>{const c=oCreated(o);return c>=f&&c<=t}}
async function buildExport(){const S=XS.sel,inP=periodList(),d=appSnapshot(false,S);if(d.orders){d.orders=d.orders.filter(inP);d.trashOrders=d.trashOrders.filter(inP)}if(XS.from||XS.to)d.period={from:XS.from||null,to:XS.to||null};
 const T=tables(d),stamp=today(),miss=[];let name,data;const sheets=Object.entries(T).map(([k,rows])=>({name:TBN[k],rows}));if(!sheets.length&&!d.staff)throw Object.assign(new Error('x'),{code:'empty'});
 if(XS.fmt==='json'){name=`asalat-data-${stamp}.json`;data=enc8(JSON.stringify(d,null,1))}
 else if(XS.fmt==='xlsx'){name=`asalat-${stamp}.xlsx`;data=await xlsxBuild(sheets)}
 else if(XS.fmt==='csv'){const fs=Object.entries(T).map(([k,rows])=>({name:`${TBN[k]}.csv`,data:csvBuild(rows)}));if(fs.length===1&&!XS.pw){name=`asalat-${safeName(TBN[Object.keys(T)[0]])}-${stamp}.csv`;data=enc8(fs[0].data)}else{name=`asalat-csv-${stamp}.zip`;data=await zipBuild(fs,XS.pw||null);XS.pwDone=1}}
 else{const fs=[{name:'data.json',data:JSON.stringify(d,null,1)},{name:'asalat.xlsx',data:await xlsxBuild(sheets)},...Object.entries(T).map(([k,rows])=>({name:`csv/${TBN[k]}.csv`,data:csvBuild(rows)}))];
  if(XS.media&&(S.orders||S.products)){const mf=await mediaFiles(d,miss);fs.push(...mf.out);fs[0].data=JSON.stringify({...d,mediaFiles:mf.map},null,1)}
  fs.push({name:'README.txt',data:`أصالة مكناس — تصدير ${stamp}\ndata.json: كل البيانات (المقاسات بالسنتيمتر).\nasalat.xlsx و csv: جداول للقراءة في Excel (${uName()}).\nmedia: التسجيلات بصيغتها الأصلية.\nproducts: صور المنتجات.\n`});name=`asalat-export-${stamp}.zip`;data=await zipBuild(fs,XS.pw||null);XS.pwDone=1}
 if(XS.pw&&!XS.pwDone){data=await zipBuild([{name,data}],XS.pw);name=name.replace(/\.[a-z]+$/,'')+'.zip'}delete XS.pwDone;return{name,data,miss}}
async function doExport(btn){if(!(await needAdmin()))return;if(!DL){toast('الحفظ غير متاح هنا');return}btn.disabled=true;const t0=btn.textContent;btn.textContent='جارٍ التصدير…';
 try{const r=await buildExport();await DL.save({filename:r.name,data:r.data});XS.last={name:r.name,size:r.data.length,miss:r.miss.length};toast(r.miss.length?`تم التصدير · ${r.miss.length} ملف غير متوفر على هذا الهاتف`:'تم التصدير')}
 catch(e){toast(e&&e.code==='declined'?'تم الإلغاء':e&&e.code==='empty'?'اختر بيانات للتصدير':'تعذّر التصدير');console.error(e)}btn.disabled=false;btn.textContent=t0;if(view==='xport')render(true)}
/* single order with all its details (EX09) */
async function exportOrder(id){if(!(await needAdmin()))return;const o=orders.find(x=>x.id===id);if(!o||!DL)return;const pw=await askDlg({title:'تصدير الطلبية',msg:'ملف ZIP يضم بيانات الطلبية وجدول Excel وورقة التصنيع والتسجيلات بصيغتها الأصلية. كلمة مرور اختيارية:',input:'password',ok:'تصدير'});if(pw==null)return;
 toast('جارٍ تجهيز الملف…');try{const c=JSON.parse(JSON.stringify(o)),d={app:'asalat-meknes',kind:'order',v:1,version:APPV,at:Date.now(),orders:[c],trashOrders:[]},T=tables(d),miss=[],mf=await mediaFiles(d,miss);
  const fs=[{name:'order.json',data:JSON.stringify({...d,mediaFiles:mf.map},null,1)},{name:'order.xlsx',data:await xlsxBuild([{name:TBN.orders,rows:T.orders},{name:TBN.items,rows:T.items}])}];
  try{const r=await makeSheet(JSON.parse(JSON.stringify(o)),null,'all');fs.push({name:'ورقة التصنيع.pdf',data:r.bytes,store:true})}catch(e){}fs.push(...mf.out);
  const no=oNo(o).replace(/[^\d]/g,'')||'مؤقت',data=await zipBuild(fs,pw||null);await DL.save({filename:`طلبية ${no} ${safeName(dn(o.client))}.zip`,data});toast(miss.length?`تم · ${miss.length} تسجيل غير متوفر`:'تم تصدير الطلبية')}catch(e){toast(e&&e.code==='declined'?'تم الإلغاء':'تعذّر التصدير')}}
/* import (EX10–EX17): preview, duplicates, merge without deleting, safety backup first */
let IMP=null;
const HDR={name:['الاسم','الاسم الكامل','name','nom','full name'],nick:['اللقب','nick','surnom','nickname'],phone:['الهاتف','phone','téléphone','telephone','tel','mobile'],phone2:['الهاتف 2','phone 2','phone2'],emirate:['الإمارة','emirate','émirat','emirat'],address:['العنوان','address','adresse'],note:['ملاحظات','notes','note','remarques'],
 pname:['المنتج','اسم المنتج','product','produit','name','nom'],desc:['الوصف','description'],specs:['المواصفات','specs','spécifications','specifications']};
const hIdx=(h,k)=>h.findIndex(x=>HDR[k].includes(String(x).trim().toLowerCase())||HDR[k].includes(String(x).trim()));
function rowsToClients(rows){const h=rows[0]||[],i={};['name','nick','phone','phone2','emirate','address','note'].forEach(k=>i[k]=hIdx(h,k));if(i.name<0&&i.nick<0&&i.phone<0)return null;
 return rows.slice(1).map(r=>{const g=k=>i[k]>=0?String(r[i[k]]==null?'':r[i[k]]).trim():'';const c=newClient({nick:g('nick'),name:g('name'),phone:g('phone'),emirate:g('emirate')});c.phone2=g('phone2');c.address=g('address');c.note=g('note');return c}).filter(c=>c.name||c.nick||c.phone)}
function rowsToProducts(rows){const h=rows[0]||[],ni=hIdx(h,'pname'),di=hIdx(h,'desc'),si=hIdx(h,'specs');if(ni<0)return null;
 return rows.slice(1).map((r,k)=>({id:'p'+Date.now().toString(36)+k+rid(4),name:String(r[ni]||'').trim(),desc:di>=0?String(r[di]||''):'',images:[],ts:Date.now(),specs:si>=0?String(r[si]||'').split(';').map(x=>x.trim()).filter(Boolean).map(x=>{const m=x.match(/^([^=]+)=([^\[]*)(?:\[([^\]]*)\])?/);if(!m)return{name:x,options:[],def:''};const op=m[2].split(/[|،,]/).map(s=>s.trim()).filter(Boolean);return{name:m[1].trim(),options:op,def:(m[3]||'').trim()}}):[]})).filter(p=>p.name)}
function validApp(d){return d&&d.app==='asalat-meknes'&&(Array.isArray(d.orders)||Array.isArray(d.clients)||Array.isArray(d.products)||Array.isArray(d.follows))&&(d.orders||[]).every(o=>o&&o.id&&o.client&&Array.isArray(o.items))&&(d.clients||[]).every(c=>c&&c.id)&&(d.products||[]).every(p=>p&&p.id)}
async function readImport(file){const u=new Uint8Array(await file.arrayBuffer()),nm=file.name||'',res={name:nm,size:u.length,kind:null,orders:[],clients:[],products:[],staff:null,media:{},warn:[]};
 if(!u.length)throw Object.assign(new Error('e'),{code:'bad'});
 if(/\.(xlsx|zip)$/i.test(nm)&&!isZip(u))throw Object.assign(new Error('e'),{code:'bad'});
 if(isZip(u)){const en=zipList(u);let pw=null;if(en.some(e=>e.enc)){pw=await askDlg({title:'ملف محمي',msg:'هذا الملف محمي بكلمة مرور. أدخلها لفتحه.',input:'password',ok:'فتح'});if(pw==null)throw Object.assign(new Error('c'),{code:'cancel'})}
  if(en.some(e=>e.name==='xl/workbook.xml'))return fromSheets(res,await xlsxRead(u));
  const dj=en.find(e=>/(^|\/)(data|order)\.json$/.test(e.name));
  if(!dj){const inner=en.find(e=>/\.(json|xlsx|csv)$/i.test(e.name));if(!inner)throw Object.assign(new Error('e'),{code:'bad'});const b=await zipRead(inner,pw);return readImport(new File([b],inner.name))}
  const d=JSON.parse(dec8(await zipRead(dj,pw)));if(!validApp(d))throw Object.assign(new Error('e'),{code:'bad'});fromApp(res,d);
  const mf=d.mediaFiles||{};for(const[mid,p]of Object.entries(mf)){const e=en.find(x=>x.name===p);if(e)res.media[mid]={entry:e,pw}}return res}
 if(/\.csv$/i.test(nm)||(!/\.json$/i.test(nm)&&u[0]!==0x7b&&u[0]!==0x5b&&!(u[0]===0xEF&&u[3]===0x7b))){return fromSheets(res,[{name:nm,rows:csvParse(dec8(u))}])}
 let d;try{d=JSON.parse(dec8(u).replace(/^﻿/,''))}catch(e){throw Object.assign(new Error('e'),{code:'bad'})}if(!validApp(d))throw Object.assign(new Error('e'),{code:'bad'});fromApp(res,d);return res}
function fromApp(res,d){res.kind='app';res.orders=[...(d.orders||[]),...(d.trashOrders||[])];res.clients=[...(d.clients||[]),...(d.trashClients||[])];res.products=d.products||[];res.staff=d.staff||null;res.follows=d.follows||[];res.followFin=d.followFin||{};return res}
function fromSheets(res,sheets){for(const s of sheets){const c=rowsToClients(s.rows);if(c&&c.length){res.kind=res.kind||'clients';res.clients.push(...c);continue}const p=rowsToProducts(s.rows);if(p&&p.length){res.kind=res.kind||'products';res.products.push(...p)}}
 if(!res.clients.length&&!res.products.length)throw Object.assign(new Error('e'),{code:'cols'});return res}
function findDups(r){const oIds=new Set([...orders,...trash.o].map(o=>o.id)),cIds=new Set([...clients,...trash.c].map(c=>c.id)),pIds=new Set(products.map(p=>p.id)),
 phones=new Map([...clients,...trash.c].flatMap(c=>[digits(c.phone),digits(c.phone2)].filter(x=>x.length>=8).map(x=>[x,c.id]))),names=new Set(products.map(p=>String(p.name).trim().toLowerCase())),nos=new Set([...orders,...trash.o].filter(o=>o.noFinal).map(o=>+o.no));
 r.dup={orders:r.orders.filter(o=>oIds.has(o.id)),clients:r.clients.filter(c=>cIds.has(c.id)||[digits(c.phone),digits(c.phone2)].some(x=>x.length>=8&&phones.has(x))),products:r.products.filter(p=>pIds.has(p.id)||names.has(String(p.name).trim().toLowerCase()))};
 r.newO=r.orders.filter(o=>!r.dup.orders.includes(o));r.newC=r.clients.filter(c=>!r.dup.clients.includes(c));r.newP=r.products.filter(p=>!r.dup.products.includes(p));r.renum=r.newO.filter(o=>o.noFinal&&nos.has(+o.no)).length;return r}
async function pickImport(){if(!(await needAdmin()))return;const i=document.createElement('input');i.type='file';i.accept='.json,.zip,.xlsx,.csv,application/json,application/zip,text/csv';i.style.display='none';document.body.appendChild(i);
 i.onchange=async()=>{const f=i.files&&i.files[0];i.remove();if(!f)return;try{IMP=findDups(await readImport(f));IMP.upd=false;render(true);toast('راجع المعاينة قبل الاستيراد')}catch(e){IMP=null;if(e&&e.code==='cancel')return;toast(e&&e.code==='badpw'?'كلمة المرور غير صحيحة':e&&e.code==='cols'?'لم أجد أعمدة الزبائن أو المنتجات في الملف':'الملف تالف أو غير متوافق، لم يُستورد شيء');console.warn(e)}};i.click()}
async function applyImport(btn){const r=IMP;if(!r)return;if(!(await needAdmin()))return;
 if(r.upd&&!(await askDlg({title:'تحديث البيانات الموجودة؟',msg:`ستُستبدل ${r.dup.orders.length+r.dup.clients.length+r.dup.products.length} عناصر موجودة بنسختها المستوردة. لا يُحذف أي شيء آخر.`,ok:'نعم، حدّث المكررات',danger:1})))return;
 btn.disabled=true;btn.textContent='جارٍ إنشاء نسخة أمان…';
 try{await bkMake('safety','قبل الاستيراد: '+r.name)}catch(e){btn.disabled=false;btn.textContent='استيراد';toast('تعذّر إنشاء نسخة الأمان، لم يُستورد شيء. تحقق من الاتصال.');return}
 btn.textContent='جارٍ الاستيراد…';const nos=new Set([...orders,...trash.o].filter(o=>o.noFinal).map(o=>+o.no));
 const addO=r.newO.concat(r.upd?r.dup.orders:[]),addC=r.newC.concat(r.upd?r.dup.clients.filter(c=>[...clients,...trash.c].some(x=>x.id===c.id)):[]),addP=r.newP.concat(r.upd?r.dup.products.filter(p=>products.some(x=>x.id===p.id)):[]);
 for(const o0 of addO){const o=JSON.parse(JSON.stringify(o0));if(o.noFinal&&nos.has(+o.no)&&!r.dup.orders.includes(o0)){o.noFinal=false;o.no=0}
  for(const m of allMedia(o)){const f=r.media[m.id];if(f&&!(await IDB.get(m.id))){try{const raw=await zipRead(f.entry,f.pw),b=new Blob([raw],{type:m.type||''});mediaMem[m.id]=b;await IDB.put(m.id,b);if(!r.dup.orders.includes(o0)){m.parts=[];delete m.asset}}catch(e){}}}
  delete o.rev;if(o.deleted){trash.o=trash.o.filter(x=>x.id!==o.id);trash.o.unshift(o);store('asalat-trash',trash);writeDoc('orders',o,true)}else{upsertLocal(o);writeDoc('orders',o,true)}}
 for(const c0 of addC){const c=JSON.parse(JSON.stringify(c0));delete c.rev;if(c.deleted){trash.c=trash.c.filter(x=>x.id!==c.id);trash.c.unshift(c);store('asalat-trash',trash)}else upsertClient(c);writeDoc('clients',c,true)}
 for(const p0 of addP){const p=JSON.parse(JSON.stringify(p0));for(const im of p.images||[]){const f=r.media[im.id];if(f){try{const raw=await zipRead(f.entry,f.pw),b=new Blob([raw],{type:'image/jpeg'});mediaMem[im.id]=b;await IDB.put(im.id,b);im.parts=[]}catch(e){}}}
  const i=products.findIndex(x=>x.id===p.id);if(i>=0)products[i]=p;else products.unshift(p);saveProdLocal();pushProd(p)}
 let nf=0;if((r.follows||[]).length){const have=new Set([...follows,...ftrash].map(f=>f.id));try{nf=await fImport(r.follows.filter(f=>r.upd||!have.has(f.id)),r.followFin,false)}catch(e){toast('تعذّر استيراد المتابعات')}}
 retryMedia();retryProdImages();setTimeout(assignNos,800);const n=addO.length+addC.length+addP.length+nf;IMP=null;render(true);toast(`تم استيراد ${n} عنصر · أُنشئت نسخة أمان قبل الاستيراد`)}
