/* ======================================================================
   V6 — home page, tab bar, More, trash
   ====================================================================== */
const fmtDay=t=>{if(!t)return'';const d=new Date(t),z=n=>String(n).padStart(2,'0');return `${z(d.getDate())}/${z(d.getMonth()+1)}/${d.getFullYear()}`};
const oCreated=o=>{const m=/^o([0-9a-z]{8})/.exec(o.id||'');const t=m?parseInt(m[1],36):0;return t>1e12&&t<4e12?t:(o.ts||0)};
const prodKinds=o=>{const n=[];(o.items||[]).forEach(it=>{const s=it.type==='salon'?'صالون '+(SHAPES[it.shape]?SHAPES[it.shape].n:''):it.type==='curtain'?'ستارة'+(cshape(it)!=='I'?' '+CSH[cshape(it)]:''):itemTitle(it);if(!n.includes(s.trim()))n.push(s.trim())});return n.join(' · ')||'بدون منتجات'};
let lastEdit={id:null,t:0};const scrollMem={};let backView='home';
/* mini diagram of the first measurable product (salon plan or curtain) */
/* simple curtain pictogram for cards (no labels or arrows): rail + side panels + centre sheer */
function curtainMini(it){const n=Math.min(3,+it.layers||1);let g='<line x1="6" y1="8" x2="58" y2="8" stroke="#3a3f4a" stroke-width="3" stroke-linecap="round"/>';
 const panel=(x,w,c)=>{let r=`<rect x="${x}" y="10" width="${w}" height="32" fill="${c}" stroke="#8a6a3a" stroke-width=".8"/>`;for(let k=1;k<4;k++)r+=`<line x1="${x+w*k/4}" y1="10" x2="${x+w*k/4}" y2="42" stroke="#8a6a3a" stroke-opacity=".35" stroke-width=".7"/>`;return r};
 if(n>1)g+=panel(20,24,'#e9e2d2');g+=panel(8,13,'#c9a97a')+panel(43,13,'#c9a97a');
 return `<span class="mini" aria-hidden="true"><svg width="64" height="48" viewBox="0 0 64 48">${g}</svg></span>`}
function miniSvg(o){const i=(o.items||[]).findIndex(it=>(it.type==='salon'&&SHAPES[it.shape])||(it.type==='curtain'&&(cTotal(it)||num(it.height))));if(i<0)return'';const it=o.items[i];
 if(it.type==='curtain')return curtainMini(it);
 return `<span class="mini" aria-hidden="true"><svg data-mini="${o.id}:${i}"></svg></span>`}
function drawMinis(){document.querySelectorAll('svg[data-mini]').forEach(sv=>{const[id,i]=sv.dataset.mini.split(':');const o=orders.find(x=>x.id===id)||trash.o.find(x=>x.id===id);const it=o&&o.items[+i];if(!it)return;try{drawPlan(sv,JSON.parse(JSON.stringify(it)),null,'mini')}catch(e){}})}
function homeCard(o){const fresh=lastEdit.id===o.id&&Date.now()-lastEdit.t<90000,cx=o.status==='canceled';
 return `<div class="sw ${cx?'cx':''}" data-sw="${o.id}"><div class="acts">${cx?`<button class="a-res" data-restore="${o.id}"><i data-lucide="rotate-ccw"></i>استرجاع</button>`:`<button class="a-can" data-cancelo="${o.id}"><i data-lucide="ban"></i>إلغاء</button>`}<button class="a-del" data-askdel="${o.id}"><i data-lucide="trash-2"></i>حذف</button></div>
 <div class="item ocard hcard${fresh?' fresh':''}" data-open="${o.id}" role="button" tabindex="0" aria-label="فتح طلبية ${esc(dn(o.client))}">${miniSvg(o)||`<span class="ic"><i data-lucide="${o.items.some(it=>it.type==='salon')?'sofa':'blinds'}"></i></span>`}
 <div class="grow"><span class="ono">${oNo(o)?esc(oNo(o)):'<small>رقم مؤقت</small>'}</span><b>${esc(dn(o.client))}</b><span class="meta pk">${esc(prodKinds(o))}</span><span class="meta">${fmtDay(o.ts)}</span>${stChip(o)}${fOpenOf(o)?`<span class="stc fo"><i data-lucide="list-checks"></i>${fOpenOf(o)} متابعة</span>`:''}${fMgr()&&fMoneyOf(o)?'<span class="stc hot">مبلغ للتحصيل</span>':''}${fresh?'<span class="stc fr">تم التعديل الآن</span>':''}</div>
 <button class="kebab" data-omenu="${o.id}" aria-label="خيارات الطلبية"><i data-lucide="ellipsis-vertical"></i></button></div></div>`}
function vHome(){const dr=orders.filter(isDraft),last=orders.slice().sort((a,b)=>(b.ts||0)-(a.ts||0)).slice(0,5);
 return `<div class="hero"><div class="top">${bellBtn()}<div class="logo"><img src="${logoHero()}" alt="${esc(settings.company||'أصالة مكناس')}"></div><button class="ib" data-view="account" aria-label="الحساب"><i data-lucide="user-round"></i></button></div>
 <label class="hsearch"><span class="sr" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">بحث سريع</span><i data-lucide="search"></i><input data-hsearch type="search" placeholder="اسم، هاتف، رقم طلبية" aria-label="بحث بالاسم أو الهاتف أو رقم الطلبية" autocomplete="off" enterkeyhint="search"><button class="hclear" data-hclear aria-label="مسح البحث" hidden><i data-lucide="x"></i></button></label></div>
 <div id="ualert">${unsyncAlert()}</div><div id="hres"></div>
 <div id="hmain">${dr.length?`<button class="dcard" data-drafts><span class="ic"><i data-lucide="file-pen-line"></i></span><span class="grow"><b>المسودات</b><small><span class="cnt">${dr.length}</span> <span>${dr.length===1?'مسودة':'مسودات'}</span></small></span><i data-lucide="chevron-left"></i></button>`:''}
 ${hSum()}<div class="sechead"><h3>آخر الطلبيات</h3>${orders.length?'<button class="btn" data-allorders>عرض الكل<i data-lucide="chevron-left"></i></button>':''}</div>
 ${last.map(homeCard).join('')||'<div class="empty">لا توجد طلبيات بعد. اضغط «طلبية جديدة» لتسجيل أول طلبية.</div>'}</div>`}
/* search: instant, one mixed list (no grouping by type), clients without orders included */
function homeSearch(q){const box=$('#hres'),main=$('#hmain'),cl=document.querySelector('[data-hclear]');if(cl)cl.hidden=!q;if(!box)return;if(!q.trim()){box.innerHTML='';main.hidden=false;return}main.hidden=true;
 const r=[...orders.filter(o=>hMatch(o,q)).map(o=>({t:o.ts||0,h:homeCard(o)})),...clients.filter(c=>cMatch(c,q)).map(c=>({t:c.ts||0,h:`<button class="item rclient" data-cprof="${c.id}" style="width:100%;text-align:start;cursor:pointer"><span class="ic"><i data-lucide="user-round"></i></span><span class="grow"><b>${esc(dn(c))}</b><small>${c.phone?`<span dir="ltr">${esc(c.phone)}</span>`:'بدون هاتف'}${c.emirate?' · '+esc(c.emirate):''} · ${ordersOf(c.id).length} طلبية</small></span><span class="tag">زبون</span></button>`}))].sort((a,b)=>b.t-a.t);
 box.innerHTML=r.map(x=>x.h).join('')||'<div class="empty">لا توجد نتائج.</div>';icons();drawMinis()}
/* simplified sync indicator + clear alert when data is not synced */
function unsyncAlert(){const[k]=syncState(),pend=Object.keys(dirty).length||mediaPending();if(!(settings.notif||{}).unsynced&&settings.notif)return'';
 if(k==='bad'||(k==='wait'&&pend))return `<button class="warn ualert" data-syncnow role="alert"><i data-lucide="cloud-alert"></i><span><b>بيانات غير متزامنة</b><small>${k==='wait'?'محفوظة على هذا الهاتف، وستُرسل عند عودة الإنترنت.':'اضغط لإعادة المزامنة الآن.'}</small></span></button>`;return''}
/* tab bar: right→left Home · Orders · New · Clients · More (visual order fixed in every language) */
const MOREVIEWS=['more','staff','follows','follow','fedit','products','product','trash','backup','settings','xport','stats'];
function tabOf(v){return v==='client'?'clients':v==='order'||v==='orders'||v==='chat'?'home':['follows','follow','fedit'].includes(v)?'follows':MOREVIEWS.includes(v)||v==='account'?'more':v}
/* More */
/* decision of 11/12: the products catalogue is hidden from «المزيد» for now (it was linked to nothing); its data and code are kept */
const MORE=[['follows','list-checks','المتابعات','MO09'],['trash','trash-2','سلة المحذوفات','MO04'],['backup','archive-restore','النسخ الاحتياطي','MO05'],['staff','users','العمال والصلاحيات','MO10'],['settings','settings','الإعدادات','MO06'],['xport','arrow-down-up','التصدير والاستيراد','MO07'],['stats','chart-column','الإحصائيات','MO08']];
function vMore(){const bk=bkIndex(),fail=bk.lastErr&&(!bk.lastOk||bk.lastErr.at>bk.lastOk);
 return `<h2>المزيد</h2><div class="mgrid">${MORE.filter(([v])=>CANW()?v!=='follows':v==='follows').map(([v,ic,n])=>`<button class="mtile" data-view="${v}"><i data-lucide="${ic}"></i><span>${n}</span>${v==='backup'&&fail?'<em class="mbad">فشل آخر نسخ</em>':''}${v==='trash'&&(trash.o.length+itTrashAll().length)?`<em>${trash.o.length+itTrashAll().length}</em>`:''}${v==='follows'&&(fUnseen()||follows.some(fLate))?`<em class="${follows.some(fLate)?'mbad':''}">${fUnseen()||follows.filter(fLate).length}</em>`:''}</button>`).join('')}</div>`}
function itTrashHtml(q){const L=itTrashAll().filter(({o,x})=>!q||hMatch(o,q)||itemTitle(x).includes(q));if(!L.length)return'';
 return `<h3 style="margin-top:16px">المنتجات</h3>${L.map(({o,x})=>`<div class="item"><span class="ic"><i data-lucide="${x.type==='salon'?'sofa':x.type==='curtain'?'blinds':'package'}"></i></span><div class="grow"><b>${esc(itemTitle(x))}</b><small>${oNo(o)?esc(oNo(o))+' · ':''}${esc(dn(o.client))} · <span>حُذف في</span> ${fmtDay(x.deleted)}${(x.fids||[]).length?` · ${x.fids.length} متابعة`:''}</small></div><button class="btn" data-iuntrash="${o.id}:${x.uid}"><i data-lucide="rotate-ccw"></i>استرجاع</button><button class="btn" data-ipurge="${o.id}:${x.uid}" aria-label="حذف نهائي" style="color:#d04545"><i data-lucide="x"></i></button></div>`).join('')}`}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-iuntrash],[data-ipurge]');if(!b||!CANW())return;const[oid,u]=(b.dataset.iuntrash||b.dataset.ipurge).split(':');
 if(b.dataset.iuntrash){itRestore(oid,u);render(true);toast('تم استرجاع المنتج ومتابعاته');return}
 if(!(await needAdmin()))return;if(!(await askDlg({title:'حذف نهائي؟',msg:'يُحذف المنتج مع قياساته وتسجيلاته نهائياً ولا يمكن استرجاعه.',ok:'حذف نهائي',danger:1})))return;itPurge(oid,u);render(true);toast('حُذف المنتج نهائياً')});
/* trash: no automatic deletion (TR06 rejected), search, deletion date, single restore / admin-only hard delete */
let trQuery='';
function vTrash(){const q=trQuery.trim(),m=(k,x)=>!q||(k==='o'?hMatch(x,q):cMatch(x,q));
 const row=(k,x)=>`<div class="item"><span class="ic"><i data-lucide="${k==='o'?'clipboard-list':'user'}"></i></span><div class="grow"><b>${k==='o'&&oNo(x)?esc(oNo(x))+' · ':''}${esc(dn(k==='o'?x.client:x))}</b><small>${k==='o'?esc(prodKinds(x))+' · ':''}<span>حُذفت في</span> ${fmtDay(x.deleted)}</small></div><button class="btn" data-untrash="${k}:${x.id}"><i data-lucide="rotate-ccw"></i>استرجاع</button><button class="btn" data-purge="${k}:${x.id}" aria-label="حذف نهائي" style="color:#d04545"><i data-lucide="x"></i></button></div>`;
 const o=trash.o.filter(x=>m('o',x)),c=trash.c.filter(x=>m('c',x));
 return `<div class="srow"><button class="nav prev" data-view="more"><i data-lucide="chevron-right"></i>المزيد</button></div><h2 style="margin-top:10px">سلة المحذوفات</h2><p class="note">تبقى المحذوفات هنا دون مدة محددة. الحذف النهائي من صلاحيات المدير، ويحذف معها تسجيلاتها.</p>
 <input data-trq type="search" value="${esc(trQuery)}" placeholder="بحث في المحذوفات" aria-label="بحث في سلة المحذوفات" style="margin-top:8px">
 <div id="trlist">${o.length?`<h3 style="margin-top:16px">الطلبيات</h3>${o.map(x=>row('o',x)).join('')}`:''}${c.length?`<h3 style="margin-top:16px">الزبائن</h3>${c.map(x=>row('c',x)).join('')}`:''}${o.length||c.length||itTrashAll().length||(fMgr()&&ftrash.length&&!q)?'':`<div class="empty">${q?'لا توجد نتائج.':'السلة فارغة.'}</div>`}${itTrashHtml(q)}${q?'':fTrashHtml()}</div>`}

/* ======================================================================
   V6 — products catalogue (PR01 PR02 PR03 PR06 PR08 PR10)
   Not linked to order recording (PR09 rejected): orders keep their own copy of data.
   ====================================================================== */
let products=load('asalat-products',[]),prodDirty=load('asalat-proddirty',{}),pQuery='',pEdit=null,pDraft=null;
const saveProdLocal=()=>{store('asalat-products',products);store('asalat-proddirty',prodDirty)};
async function pushProd(p){if(!CANW())return;prodDirty[p.id]=1;saveProdLocal();if(!DB||!navigator.onLine){updSync();return}try{await DB.collection('products').doc(p.id).set(JSON.parse(JSON.stringify(p)));delete prodDirty[p.id];saveProdLocal()}catch(e){}updSync()}
function flushProds(){Object.keys(prodDirty).forEach(id=>{const p=products.find(x=>x.id===id);if(p)pushProd(p);else{delete prodDirty[id];saveProdLocal()}})}
function subProducts(){if(!DB||subProducts.on)return;subProducts.on=1;try{DB.collection('products').onSnapshot(s=>{const rem=s.docs.map(d=>d.data()).filter(p=>p&&p.id);const m=new Map(rem.map(p=>[p.id,p]));
  products.forEach(p=>{if(prodDirty[p.id])m.set(p.id,p)});products=[...m.values()].sort((a,b)=>(b.ts||0)-(a.ts||0));saveProdLocal();flushProds();if(['products','product','stats'].includes(view)&&!pDraft)render(true)},()=>{})}catch(e){}}
/* images: resized JPEG uploaded as JSON packages (same storage as recordings) + small inline thumbnail */
async function imgResize(file,max,q){const u=URL.createObjectURL(file);try{const im=new Image();im.src=u;await im.decode();const s=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight)),w=Math.max(1,Math.round(im.naturalWidth*s)),h=Math.max(1,Math.round(im.naturalHeight*s));
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;const cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,w,h);cx.drawImage(im,0,0,w,h);return await new Promise(r=>cv.toBlob(r,'image/jpeg',q))}finally{URL.revokeObjectURL(u)}}
/* decision of 11/12: photos keep their original quality up to 50 MB; only a larger photo is reduced (first to 4000 px, then 1600 px) */
const IMGMAX=50*1024*1024;
async function imgKeep(f){if(!f||(f.size||0)<=IMGMAX)return f;let r=null;try{r=await imgResize(f,4000,.9)}catch(e){}if(!r||r.size>IMGMAX){try{r=await imgResize(f,1600,.85)}catch(e){}}return r||f}
async function assetPut(blob,id,name){const n=Math.max(1,Math.ceil(blob.size/PART)),ids=[];for(let i=0;i<n;i++){const part=blob.slice(i*PART,Math.min(blob.size,(i+1)*PART));
 const pkg=new Blob([JSON.stringify({kind:'asalat-media',v:1,mid:id,name:name||'',type:blob.type||'',size:blob.size,part:i,parts:n,data:await b64(part)})],{type:'application/json'});ids.push((await ASSETS.upload(pkg)).id)}return ids}
async function addProdImages(files){if(!pDraft)return;for(const f of files){if(!/^image\//.test(f.type)){toast('اختر ملف صورة');continue}try{const big=await imgKeep(f),th=await imgResize(f,220,.7),id='pi'+rid(10);
  const img={id,type:big.type||'image/jpeg',size:big.size,name:(f.name||'صورة').replace(/\.[^.]+$/,'')+'.jpg',thumb:'data:image/jpeg;base64,'+await b64(th),parts:[]};mediaMem[id]=big;try{await IDB.put(id,big)}catch(e){}
  pDraft.images.push(img);drawProd();if(ASSETS&&navigator.onLine){try{img.parts=await assetPut(big,id,img.name)}catch(e){img.fail=1;toast('تعذّر رفع الصورة الآن، ستبقى على هذا الهاتف')}drawProd()}}catch(e){toast('تعذّر قراءة الصورة')}}}
function pickProdImages(){const i=document.createElement('input');i.type='file';i.accept='image/*';i.multiple=true;i.style.display='none';document.body.appendChild(i);i.onchange=()=>{const fs=[...(i.files||[])];i.remove();addProdImages(fs)};i.click()}
const pMatch=(p,q)=>{q=q.trim().toLowerCase();if(!q)return true;return[p.name,p.desc,...(p.specs||[]).flatMap(s=>[s.name,s.def,...(s.options||[])])].some(x=>String(x||'').toLowerCase().includes(q))};
function vProducts(){const list=products.filter(p=>pMatch(p,pQuery));
 return `<div class="srow"><button class="nav prev" data-view="more"><i data-lucide="chevron-right"></i>المزيد</button></div><h2 style="margin-top:10px">المنتجات</h2><p class="note">كتالوج المنتجات والمواصفات. لا يرتبط تلقائياً بتسجيل الطلبيات، وتعديله لا يغيّر الطلبيات القديمة.</p>
 <input data-pq type="search" value="${esc(pQuery)}" placeholder="بحث في المنتجات" aria-label="بحث في المنتجات" style="margin-top:8px">
 <div class="row"><button class="btn main" data-pnew><i data-lucide="plus"></i>منتج جديد</button></div><div id="plist">${prodRows(list)}</div>`}
function prodRows(list){return list.map(p=>`<button class="item" data-pedit="${p.id}" style="width:100%;text-align:start;cursor:pointer">${p.images&&p.images[0]?`<img class="pthumb" src="${p.images[0].thumb}" alt="">`:'<span class="ic"><i data-lucide="package"></i></span>'}<span class="grow"><b>${esc(p.name||'منتج بدون اسم')}</b><small>${(p.specs||[]).map(s=>esc(s.name)+(s.def?': '+esc(s.def):'')).join(' · ')||'بدون مواصفات'}</small></span><i data-lucide="chevron-left"></i></button>`).join('')||`<div class="empty">${pQuery?'لا توجد نتائج.':'لا توجد منتجات بعد.'}</div>`}
function openProd(id){const p=id&&products.find(x=>x.id===id);pEdit=id||null;pDraft=p?JSON.parse(JSON.stringify(p)):{id:'p'+Date.now().toString(36)+rid(4),name:'',desc:'',specs:[],images:[],ts:Date.now()};view='product';render()}
function vProduct(){if(!pDraft)return vProducts();const p=pDraft;
 return `<div class="srow" style="justify-content:space-between"><button class="nav prev" data-pback><i data-lucide="chevron-right"></i>المنتجات</button></div><h2 style="margin-top:10px">${pEdit?'تعديل المنتج':'منتج جديد'}</h2><div id="pform">${prodForm(p)}</div>
 <div class="row"><button class="btn main" data-psave><i data-lucide="check"></i>حفظ المنتج</button><button class="btn" data-pback>إلغاء</button></div>`}
function prodForm(p){return `<label class="lbl" for="pn">اسم المنتج</label><input id="pn" data-pf="name" value="${esc(p.name)}" placeholder="مثال: صالون مغربي كلاسيكي">
 <label class="lbl" for="pd">الوصف</label><textarea id="pd" data-pf="desc" rows="2">${esc(p.desc)}</textarea>
 <span class="lbl">الصور</span><div class="pimgs">${p.images.map((im,i)=>`<span class="pimg"><img src="${im.thumb}" alt="${esc(im.name)}"><small>${im.parts&&im.parts.length?'محفوظة':im.fail?'على هذا الهاتف':'جارٍ الرفع…'}</small><button class="kebab" data-pimgdel="${i}" aria-label="حذف الصورة"><i data-lucide="x"></i></button></span>`).join('')}<button class="pimg add" data-pimg><i data-lucide="image-plus"></i><small>إضافة صور</small></button></div>
 <span class="lbl">المواصفات والقيمة الافتراضية</span><p class="note">اكتب الخيارات مفصولة بفاصلة، ثم اختر الخيار الافتراضي.</p>
 ${p.specs.map((s,i)=>`<div class="pspec"><input data-ps="${i}:name" value="${esc(s.name)}" placeholder="المواصفة (مثال: القماش)" aria-label="اسم المواصفة"><input data-ps="${i}:opts" value="${esc((s.options||[]).join('، '))}" placeholder="الخيارات: مخمل، كتان، جلد" aria-label="خيارات المواصفة"><label class="pdef"><small>الافتراضي</small><select data-ps="${i}:def" aria-label="الخيار الافتراضي"><option value="">—</option>${(s.options||[]).map(o=>`<option ${o===s.def?'selected':''}>${esc(o)}</option>`).join('')}</select></label><button class="kebab" data-psdel="${i}" aria-label="حذف المواصفة"><i data-lucide="trash-2"></i></button></div>`).join('')}
 <button class="btn" data-psadd style="margin-top:8px"><i data-lucide="plus"></i>مواصفة</button>`}
function drawProd(){const f=$('#pform');if(f&&pDraft){f.innerHTML=prodForm(pDraft);icons()}}
async function saveProd(){const p=pDraft;if(!p)return;if(!String(p.name||'').trim()){toast('اكتب اسم المنتج');return}if(p.images.some(im=>!(im.parts&&im.parts.length)&&!im.fail)){toast('انتظر حتى يكتمل رفع الصور');return}
 p.specs=p.specs.filter(s=>String(s.name||'').trim());p.ts=Date.now();const i=products.findIndex(x=>x.id===p.id);if(i>=0)products[i]=p;else products.unshift(p);products.sort((a,b)=>(b.ts||0)-(a.ts||0));saveProdLocal();await pushProd(p);
 pDraft=null;pEdit=null;view='products';render();toast('تم حفظ المنتج')}
function retryProdImages(){if(!ASSETS||!navigator.onLine)return;products.forEach(p=>(p.images||[]).forEach(async im=>{if(im.parts&&im.parts.length||im.busy)return;const b=mediaMem[im.id]||await IDB.get(im.id);if(!b)return;im.busy=1;try{im.parts=await assetPut(b,im.id,im.name);delete im.fail;delete im.busy;pushProd(p)}catch(e){delete im.busy}}))}

