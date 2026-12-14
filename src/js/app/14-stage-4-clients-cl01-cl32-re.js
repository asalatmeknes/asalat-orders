/* ======================================================================
   V7 · stage 4 — clients (CL01–CL32). Rejected: CL03, CL04, CL06, CL10, CL21, CL29.
   ====================================================================== */
const CLS={q:'',sort:'recent',city:'',arch:false,menu:null};
const CSORT=[['recent','آخر تعديل'],['name','الاسم'],['no','رقم الزبون'],['orders','عدد الطلبيات']];
const cityOf=c=>(c.city||'').trim()||(c.emirate||'').trim();
const linkedOrders=id=>[...orders,...trash.o].filter(o=>o.clientId===id);
function cMatch(c,q){q=(q||'').trim().toLowerCase();if(!q)return true;const qd=digits(q);
 if([c.name,c.nick,c.email,c.city,c.emirate,c.address,cnoTxt(c)].some(x=>String(x||'').toLowerCase().includes(q)))return true;
 return qd.length>=3&&(digits(c.phone).includes(qd)||digits(c.phone2).includes(qd))}
/* CL22: duplicates by phone (empty phones never match) */
function dupGroups(){const m=new Map();clients.forEach(c=>{const p=digits(c.phone);if(p.length<8)return;const k=p.slice(-9);m.set(k,[...(m.get(k)||[]),c])});return[...m.values()].filter(g=>g.length>1)}
function clientList(){let L=clients.filter(c=>!!c.archived===CLS.arch&&cMatch(c,CLS.q)&&(!CLS.city||cityOf(c)===CLS.city));
 const n=c=>ordersOf(c.id).length;L.sort(CLS.sort==='name'?(a,b)=>dn(a).localeCompare(dn(b),'ar'):CLS.sort==='no'?(a,b)=>(+a.cno||0)-(+b.cno||0):CLS.sort==='orders'?(a,b)=>n(b)-n(a)||(b.ts||0)-(a.ts||0):(a,b)=>(b.ts||0)-(a.ts||0));return L}
/* 14/12: client cards (the design the manager sent): name, number · city, ⋮ menu, orders count, WhatsApp and call;
   swipe left for «أرشفة» and «حذف» (same rules as before) */
const CLK={m:null};
function clientRows(){const L=clientList();return L.map(c=>{const ph=waNum(c.phone),n=ordersOf(c.id).length,sub=[c.cno?cnoTxt(c):'',cityOf(c)].filter(Boolean).map(esc).join(' · ');
 return `<div class="sw clsw"><div class="acts"><button class="a-can" data-clarchive="${c.id}"><i data-lucide="${c.archived?'archive-restore':'archive'}"></i>${c.archived?'إلغاء الأرشفة':'أرشفة'}</button><button class="a-del" data-askdelc="${c.id}"><i data-lucide="trash-2"></i>حذف</button></div>
 <div class="item clcard"><div class="clhead"><button class="clmain" data-cprof="${c.id}"><span class="clav">${c.photo?`<img src="${esc(c.photo)}" alt="">`:`<i data-lucide="${c.archived?'archive':'user'}"></i>`}</span><span class="grow"><b>${esc(dn(c))}</b>${sub?`<small>${sub}</small>`:''}</span></button>
 <span class="dd"><button class="kebab" data-clkm="${c.id}" aria-haspopup="true" aria-expanded="${CLK.m===c.id}" aria-label="خيارات الزبون"><i data-lucide="more-vertical"></i></button>${CLK.m===c.id?`<div class="ddm"><button data-clked="${c.id}"><i data-lucide="pencil"></i>تعديل</button><button data-neworder="${c.id}"><i data-lucide="circle-plus"></i>طلبية جديدة</button><button data-clarchive="${c.id}"><i data-lucide="${c.archived?'archive-restore':'archive'}"></i>${c.archived?'إلغاء الأرشفة':'أرشفة'}</button><button data-askdelc="${c.id}" class="danger"><i data-lucide="trash-2"></i>حذف</button></div>`:''}</span></div>
 <div class="clfoot"><span class="clnum"><i data-lucide="clipboard-list"></i>${n} <span>طلبية</span></span><span class="clacts">${ph.length>=8?`<a href="https://wa.me/${ph}" target="_blank" rel="noopener" aria-label="واتساب ${esc(dn(c))}"><i data-lucide="message-circle"></i></a><a href="tel:${esc(String(c.phone).replace(/[^\d+]/g,''))}" aria-label="اتصال بـ ${esc(dn(c))}"><i data-lucide="phone"></i></a>`:'<span class="off" aria-label="بدون هاتف"><i data-lucide="message-circle"></i></span><span class="off" aria-hidden="true"><i data-lucide="phone"></i></span>'}</span></div></div></div>`}).join('')||`<div class="empty">${CLS.arch?'لا يوجد زبائن مؤرشفون.':clients.length?'لا يوجد زبون بهذا البحث.':'لا يوجد زبائن بعد.'}</div>`}
window.addEventListener('click',e=>{const b=e.target.closest('[data-clkm],[data-clked]');if(!b||!b.closest('#app'))return;e.stopPropagation();const d=b.dataset;
 if(d.clkm){CLK.m=CLK.m===d.clkm?null:d.clkm;render(true);return}
 if(d.clked){const c=clients.find(x=>x.id===d.clked);CLK.m=null;if(!c)return;openClient(c);cdraft=JSON.parse(JSON.stringify(c));cdirty=false;cedit=true;view='client';render()}},true);
document.addEventListener('pointerdown',e=>{if(CLK.m&&!e.target.closest('.clcard .dd')){CLK.m=null;if(view==='clients')render(true)}},true);
function vClients(){const cities=[...new Set(clients.map(cityOf).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ar')),dg=dupGroups(),na=clients.filter(c=>c.archived).length;
 const fOn=CLS.sort!==CSORT[0][0]||!!CLS.city||CLS.arch,sum=[CLS.sort!==CSORT[0][0]?CSORT.find(x=>x[0]===CLS.sort)[1]:'',CLS.city?esc(CLS.city):'',CLS.arch?'المؤرشفون':''].filter(Boolean).join(' · ');
 return `<div class="clhd"><h2>الزبائن</h2><button class="btn main" data-addclient><i data-lucide="user-plus"></i>زبون جديد</button></div><div class="row" style="margin-top:12px;gap:8px;align-items:center;flex-wrap:nowrap"><input data-clsearch placeholder="بحث: اسم، هاتف، رقم، مدينة" style="flex:1;min-width:0;margin:0" autocomplete="off" value="${esc(CLS.q)}">
 <div class="dd"><button class="btn" style="width:52px;padding:0;position:relative" data-clm="more" aria-label="الترتيب والتصفية" aria-haspopup="true" aria-expanded="${CLS.menu==='more'}"><i data-lucide="ellipsis-vertical"></i>${fOn?'<span style="position:absolute;top:8px;inset-inline-end:8px;width:9px;height:9px;border-radius:50%;background:#D1AF82"></span>':''}${na&&!CLS.arch&&!fOn?'':''}</button>
 ${CLS.menu==='more'?`<div class="ddm" style="inset-inline-start:auto;inset-inline-end:0;max-height:70vh;overflow:auto">
  <span class="lbl" style="margin:6px 10px 2px">الترتيب</span>${CSORT.map(([k,n])=>`<button data-clsort="${k}" aria-pressed="${CLS.sort===k}">${n}</button>`).join('')}
  <span class="lbl" style="margin:10px 10px 2px">المدينة</span><button data-clcity="" aria-pressed="${!CLS.city}">كل المدن</button>${cities.map(x=>`<button data-clcity="${esc(x)}" aria-pressed="${CLS.city===x}">${esc(x)}</button>`).join('')}
  <span class="lbl" style="margin:10px 10px 2px">العرض</span><button data-clarch aria-pressed="${CLS.arch}">${CLS.arch?'الزبائن النشطون':'المؤرشفون'}${na&&!CLS.arch?` <span class="cnt">${na}</span>`:''}</button></div>`:''}</div></div>
 ${fOn?`<p class="note" style="margin-top:6px">${sum}</p>`:''}
 ${dg.length&&!CLS.arch?`<div class="warn"><b>${dg.length}</b> <span>مجموعات زبائن بنفس رقم الهاتف.</span>${dg.map((g,i)=>`<div class="row" style="margin-top:6px;align-items:center"><span class="grow">${g.map(c=>esc(dn(c))+(c.cno?' ('+cnoTxt(c)+')':'')).join(' · ')} — <span dir="ltr">${esc(g[0].phone)}</span></span><button class="btn" data-clmerge="${i}"><i data-lucide="merge"></i>دمج</button></div>`).join('')}</div>`:''}
 ${clients.length?`<p class="note">اسحب الزبون لليسار لأرشفته أو حذفه. الزبون المرتبط بطلبيات لا يُحذف، ويمكن أرشفته.</p><div class="clmeta"><span><b>${clientList().length}</b> <span>زبائن</span></span><span>${CSORT.find(x=>x[0]===CLS.sort)[1]}</span></div>`:''}<div id="clist">${clientRows()}</div>${trashLink('c')}`}
/* CL20: photos and attachments of the client (no voice/video — CL21 rejected) */
async function addClientFiles(id,files){const c=clients.find(x=>x.id===id);if(!c)return;c.files=c.files||[];
 for(const f of files){try{const isImg=/^image\//.test(f.type),blob=isImg?await imgKeep(f):f,fid='cf'+rid(10);
  const e={id:fid,name:f.name||'ملف',type:isImg?(blob.type||'image/jpeg'):(f.type||'application/octet-stream'),size:blob.size,ts:Date.now(),parts:[]};if(isImg)e.thumb='data:image/jpeg;base64,'+await b64(await imgResize(f,220,.7));
  mediaMem[fid]=blob;try{await IDB.put(fid,blob)}catch(er){}c.files.push(e);persistClient(c,true);render(true);
  if(ASSETS&&navigator.onLine){try{e.parts=await assetPut(blob,fid,e.name);delete e.fail}catch(er){e.fail=1}persistClient(c,true);render(true)}else e.fail=1}catch(er){toast('تعذّر قراءة الملف')}}}
function pickClientFiles(id){const i=document.createElement('input');i.type='file';i.accept='image/*,application/pdf,.pdf,.doc,.docx,.xls,.xlsx';i.multiple=true;i.style.display='none';document.body.appendChild(i);i.onchange=()=>{const fs=[...(i.files||[])];i.remove();addClientFiles(id,fs)};i.click()}
async function openClientFile(cid,fid){const c=clients.find(x=>x.id===cid),f=c&&(c.files||[]).find(x=>x.id===fid);if(!f)return;try{const b=mediaMem[fid]||await IDB.get(fid).catch(()=>null)||await fetchMedia(f);const u=URL.createObjectURL(new Blob([b],{type:f.type}));const w=window.open(u,'_blank','noopener');if(!w&&DL)DL.save({filename:f.name,data:new Uint8Array(await b.arrayBuffer())})}catch(e){toast('تعذّر فتح الملف الآن')}}
function retryClientFiles(c){if(!ASSETS||!navigator.onLine)return;(c.files||[]).forEach(async f=>{if(!f.fail||f.busy)return;f.busy=1;try{const b=mediaMem[f.id]||await IDB.get(f.id);if(!b)return;f.parts=await assetPut(b,f.id,f.name);delete f.fail;persistClient(c,true);render(true)}catch(e){}finally{delete f.busy}})}
function vClientProfile(){const saved=clients.find(x=>x.id===curClient),c=cedit&&cdraft&&cdraft.id===curClient?cdraft:(saved||cdraft);if(!c)return `<div class="empty">الزبون غير موجود.</div><div class="row"><button class="btn" data-view="clients">رجوع</button></div>`;
 const ph=waNum(c.phone),ol=ordersOf(c.id),lk=linkedOrders(c.id).length;
 const fromO=CLBACK&&CLBACK.c===curClient&&orders.find(o=>o.id===CLBACK.o);const top=`<div class="srow" style="justify-content:space-between">${fromO?`<button class="nav prev" data-cltoorder><i data-lucide="chevron-right"></i>الطلبية ${esc(oNo(fromO))}</button>`:'<button class="nav prev" data-view="clients" aria-label="الزبائن"><i data-lucide="chevron-right"></i></button>'}${cedit?'':`<span class="dd"><button class="kebab" data-clmenu aria-haspopup="true" aria-expanded="${!!CLM}" aria-label="خيارات الزبون"><i data-lucide="more-vertical"></i></button>${CLM?`<div class="ddm"><button data-editclient><i data-lucide="pencil"></i>تعديل</button><button data-clarchive="${c.id}"><i data-lucide="${c.archived?'archive-restore':'archive'}"></i>${c.archived?'إلغاء الأرشفة':'أرشفة'}</button></div>`:''}</span>`}</div>`;
 if(cedit)return top+`<h2 style="margin-top:12px">${saved?'تعديل ملف الزبون':'زبون جديد'}</h2>${c.cno?`<p class="note">رقم الزبون: <b class="cno">${esc(cnoTxt(c))}</b></p>`:'<p class="note">يُعطى رقم الزبون تلقائياً عند الحفظ. الاسم والهاتف اختياريان.</p>'}
 ${CF.map(([k,l,t])=>`<label class="lbl" for="cf${k}">${l}</label>${t==='area'?`<textarea id="cf${k}" data-cf="${k}" rows="3">${esc(c[k])}</textarea>`:t==='emirate'?emSelect(`data-cf="emirate" id="cfemirate"`,c.emirate):`<input id="cf${k}" data-cf="${k}" value="${esc(c[k])}" ${t==='tel'?'inputmode="tel" lang="en" dir="ltr"':t==='email'?'inputmode="email" type="email" lang="en" dir="ltr"':t==='url'?'inputmode="url" lang="en" dir="ltr" placeholder="https://maps.app.goo.gl/…"':''}>`}`).join('')}
 <div id="cfdup"></div><div class="row"><button class="btn" data-canceledit>إلغاء</button><button class="btn main" data-saveclient="${c.id}"><i data-lucide="save"></i>حفظ المعلومات</button></div>
 ${saved?`<div class="row"><button class="btn" data-delclient="${c.id}"><i data-lucide="trash-2"></i>حذف ملف الزبون</button></div><p class="note">${lk?'هذا الزبون مرتبط بطلبيات، فلا يمكن حذفه. يمكن أرشفته.':'حذف الملف ينقله إلى سلة المحذوفات.'}</p>`:''}`;
 retryClientFiles(c);
 const info=[c.phone&&`<span dir="ltr">${esc(c.phone)}</span>`,c.email&&`<span dir="ltr">${esc(c.email)}</span>`,[c.city,c.emirate].filter(Boolean).map(esc).join('، '),c.address&&esc(c.address)].filter(Boolean).join(' · ');
 return top+`<div class="ccard"><div class="item" style="align-items:flex-start"><span class="ic" style="width:56px;height:56px"><i data-lucide="${c.archived?'archive':'user'}"></i></span><div class="grow">${c.cno?`<small class="cno">${esc(cnoTxt(c))}</small>`:''}<h2 style="font-size:calc(24px*var(--fs,1))">${esc(dn(c))}</h2>${c.nick&&c.name?`<div style="color:var(--mut)">${esc(c.name)}</div>`:''}${info?`<small style="display:block;margin-top:4px">${info}</small>`:''}${c.note?`<small style="display:block;margin-top:4px">${esc(c.note)}</small>`:''}${c.archived?'<small class="stc cx" style="margin-top:6px">مؤرشف</small>':''}</div></div>
 ${ph.length>=8||/^https:\/\//.test(c.map||'')?`<div class="cicons">${ph.length>=8?`<a class="cico" href="tel:${esc(digits(c.phone))}" aria-label="اتصال"><i data-lucide="phone"></i></a><a class="cico wa" href="https://wa.me/${ph}" target="_blank" rel="noopener" aria-label="واتساب"><i data-lucide="message-circle"></i></a>`:''}${/^https:\/\//.test(c.map||'')?`<a class="cico" href="${esc(c.map)}" target="_blank" rel="noopener" aria-label="الموقع"><i data-lucide="map-pin"></i></a>`:''}</div>`:''}</div>
 <div class="row"><button class="btn main" data-neworder="${c.id}"><i data-lucide="circle-plus"></i>طلبية جديدة</button></div>
 <h3 style="margin-top:20px">الصور والمرفقات (${(c.files||[]).length})</h3><div class="cfiles">${(c.files||[]).map(f=>`<span class="cfile"><button data-cfopen="${c.id}:${f.id}" aria-label="${esc(f.name)}">${f.thumb?`<img src="${f.thumb}" alt="">`:`<i data-lucide="file-text"></i>`}<small>${esc(f.name)}</small>${f.fail?'<small class="hot">على هذا الهاتف</small>':''}</button><button class="kebab" data-cfdel="${c.id}:${f.id}" aria-label="حذف المرفق"><i data-lucide="x"></i></button></span>`).join('')}<button class="pimg add" data-cfadd="${c.id}"><i data-lucide="paperclip"></i><small>إضافة صور أو ملفات</small></button></div>
 <h3 style="margin-top:20px">الطلبيات (${ol.length})</h3>${ol.map(o=>orderRow(o)).join('')||'<p class="note">لا توجد طلبيات بعد.</p>'}`}
/* CL24/CL25: a client linked to orders (also in the trash) cannot be deleted */
async function tryDelClient(id){const c=clients.find(x=>x.id===id);if(!c)return false;if(!(await clAdmin()))return false;const n=linkedOrders(id).length;
 if(n){const arch=await askDlg({title:'لا يمكن حذف هذا الزبون',msg:`${dn(c)} مرتبط بـ ${n} طلبية. حذفه ممنوع لحماية الطلبيات. يمكنك أرشفته ليختفي من القائمة دون فقدان بياناته.`,ok:c.archived?'حسناً':'أرشفة',cancel:'إلغاء'});if(arch&&!c.archived)setArchived(id,true);return false}
 if(!(await askDlg({title:'حذف الزبون؟',msg:`${dn(c)} غير مرتبط بأي طلبية. سينتقل إلى سلة المحذوفات.`,ok:'حذف',danger:1})))return false;trashIt('c',id);toast('نُقل الزبون إلى سلة المحذوفات');return true}
function setArchived(id,v){const c=clients.find(x=>x.id===id);if(!c)return;if(v)c.archived=Date.now();else delete c.archived;persistClient(c,true);render(true);toast(v?'أُرشف الزبون':'أُلغيت الأرشفة')}
/* CL31: client management restricted to the manager when switched on (temporary until the permissions matrix) */
async function clAdmin(){return settings.clientAdmin?await needAdmin():true}
/* CL23: merge duplicates sharing a phone — keeps the oldest number, fills empty fields, relinks orders; old order snapshots unchanged (CL32) */
async function mergeGroup(g){if(!(await clAdmin()))return;const keep=g.slice().sort((a,b)=>(+a.cno||1e9)-(+b.cno||1e9)||(a.ts||0)-(b.ts||0))[0],rest=g.filter(c=>c!==keep);
 if(!(await askDlg({title:'دمج الزبائن؟',msg:`يبقى ${dn(keep)}${keep.cno?' ('+cnoTxt(keep)+')':''}، وتُنقل إليه طلبيات ${rest.map(dn).join('، ')} ومرفقاتهم، وتُكمَّل بياناته الفارغة. الزبائن المدموجون ينتقلون إلى سلة المحذوفات.`,ok:'دمج'})))return;
 rest.forEach(c=>{CF.forEach(([k])=>{if(!String(keep[k]||'').trim()&&String(c[k]||'').trim())keep[k]=c[k]});if(c.note&&keep.note&&!keep.note.includes(c.note))keep.note+='\n'+c.note;keep.files=[...(keep.files||[]),...(c.files||[])];
  linkedOrders(c.id).forEach(o=>{o.clientId=keep.id;if(trash.o.includes(o))store('asalat-trash',trash);else upsertLocal(o);writeDoc('orders',o,true)});c.mergedInto=keep.id;c.files=[];persistClient(c,true);trashIt('c',c.id)});
 persistClient(keep,true);CLS.menu=null;render(true);toast('تم دمج الزبائن')}
/* CL12: automatic, independent client number — also for existing clients, duplicates renumbered */
function fixCnos(){const all=[...clients,...trash.c],seen=new Set(),chg=[];all.slice().sort((a,b)=>(+a.cno||1e9)-(+b.cno||1e9)||String(a.id).localeCompare(String(b.id))).forEach(c=>{if(c.cno&&!seen.has(+c.cno)){seen.add(+c.cno);return}if(c.cno||!c.cno)chg.push(c)});
 chg.sort((a,b)=>(a.ts||0)-(b.ts||0)).forEach(c=>{c.cno=Math.max(0,...seen)+1;seen.add(c.cno);if(clients.includes(c))persistClient(c,true);else{writeDoc('clients',c,true);store('asalat-trash',trash)}})}
window.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||!b.closest('#app'))return;const d=b.dataset;
 if(d.clm){e.stopPropagation();CLS.menu=CLS.menu===d.clm?null:d.clm;render(true);return}
 if(d.clsort){e.stopPropagation();CLS.sort=d.clsort;CLS.menu=null;render(true);return}
 if(d.clcity!=null){e.stopPropagation();CLS.city=d.clcity;CLS.menu=null;render(true);return}
 if(d.clarch!=null){e.stopPropagation();CLS.arch=!CLS.arch;CLS.menu=null;render(true);return}
 if(d.clmerge){e.stopPropagation();const g=dupGroups()[+d.clmerge];if(g)mergeGroup(g);return}
 if(d.clarchive){e.stopPropagation();const c=clients.find(x=>x.id===d.clarchive);if(c&&(await clAdmin()))setArchived(c.id,!c.archived);return}
 if(d.askdelc||d.delclient){e.stopPropagation();const ok=await tryDelClient(d.askdelc||d.delclient);if(ok&&d.delclient){cdraft=null;cedit=false;view='clients'}render(true);return}
 if(d.cfadd){e.stopPropagation();pickClientFiles(d.cfadd);return}
 if(d.cfopen){e.stopPropagation();const[c,f]=d.cfopen.split(':');openClientFile(c,f);return}
 if(d.cfdel){e.stopPropagation();const[cid,fid]=d.cfdel.split(':'),c=clients.find(x=>x.id===cid),f=c&&(c.files||[]).find(x=>x.id===fid);if(!f)return;if(!(await askDlg({title:'حذف المرفق؟',msg:f.name,ok:'حذف',danger:1})))return;c.files=c.files.filter(x=>x!==f);(f.parts||[]).forEach(id=>{if(!orphans.includes(id))orphans.push(id)});store('asalat-orphans',orphans);IDB.del(fid);persistClient(c,true);cleanOrphans();render(true);return}
 if(CLS.menu&&!b.closest('.dd')){CLS.menu=null;render(true)}},true);
document.addEventListener('input',e=>{const t=e.target;if(t.hasAttribute&&t.hasAttribute('data-clsearch'))CLS.q=t.value;
 if(t.dataset&&t.dataset.cf==='phone'&&cdraft){const ph=digits(t.value),x=ph.length>=8&&clients.find(c=>c.id!==cdraft.id&&digits(c.phone).slice(-9)===ph.slice(-9)),el=$('#cfdup');if(el)el.innerHTML=x?`<div class="warn">الرقم مسجّل للزبون ${esc(dn(x))}${x.cno?' ('+cnoTxt(x)+')':''}. يمكن دمجهما من قائمة الزبائن.</div>`:''}},true);
function itemMini(o,i){const it=o.items[i];if(it.type==='curtain'&&(cTotal(it)||num(it.height)))return curtainMini(it);
 if(it.type==='salon'&&SHAPES[it.shape])return `<span class="mini" aria-hidden="true"><svg data-mini="${o.id}:${i}"></svg></span>`;
 if(it.type==='tbig'||it.type==='tsmall'){const sh=it.shape||'',big=it.type==='tbig',st='fill="#c9a27a" stroke="#16203a" stroke-width="1.4"';
  const g=sh==='round'?`<circle cx="32" cy="24" r="${big?17:12}" ${st}/>`:sh==='oval'?`<ellipse cx="32" cy="24" rx="${big?24:17}" ry="${big?15:10}" ${st}/>`:sh==='square'?`<rect x="${big?15:20}" y="${big?7:12}" width="${big?34:24}" height="${big?34:24}" rx="2" ${st}/>`:`<rect x="${big?8:16}" y="${big?11:15}" width="${big?48:32}" height="${big?26:18}" rx="2" ${st}/>`;
  return `<span class="mini" aria-hidden="true"><svg viewBox="0 0 64 48">${g}</svg></span>`}
 if(SIMPLE[it.type])return `<span class="mini mic" aria-hidden="true"><i data-lucide="${SIMPLE[it.type][1]}"></i></span>`;return''}

/* V7 stage 5 */
/* client page (12/12, option ب): «تعديل» and «أرشفة» in the ⋯ menu; call, WhatsApp and location as icons in the client card */
let CLM=false;
document.addEventListener('click',e=>{const b=e.target.closest('[data-clmenu]');if(b){e.stopPropagation();e.preventDefault();CLM=!CLM;render(true);return}if(CLM){CLM=false;if(!e.target.closest('button,a,input,select,textarea'))render(true)}},true);
