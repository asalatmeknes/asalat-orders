
/* ======================================================================
   The client's identity card (19/12): front, back and number, in the client form. The manager only:
   the document is cids/<client id> and the pictures sit under «id/» in the media bucket, both closed to
   every other account by restrictive policies (supabase/cids.sql). Never in the client's own document,
   never in a worker's page, never in the client's tracking link.
   ====================================================================== */
let CIDS=load('asalat-cids',{}),CIDX={busy:null,pick:null};
function subCids(){if(!DB||subCids.on||!window.AUTH||!AUTH.active()||!CANW())return;subCids.on=1;
 try{DB.collection('cids').onSnapshot(s=>{const M={};s.docs.forEach(d=>{const x=d.data();if(x&&x.id)M[x.id]=x});CIDS=M;store('asalat-cids',CIDS);if(view==='clients'||(view==='client'&&!CIDX.busy&&!document.activeElement?.matches?.('input,textarea,select')))render(true)},()=>{})}catch(e){}}
if(window.AUTH&&AUTH.ready)AUTH.ready.then(()=>{let n=0;const go=()=>{if(DB&&AUTH.active()){if(CANW())subCids();else if(n++<20)setTimeout(go,1500)}else setTimeout(go,700)};go()});
const cidOf=id=>CIDS[id]||{id},cidN=id=>{const d=CIDS[id]||{};return (d.f?1:0)+(d.b?1:0)};
/* the mark on the client's card in the list (manager only: nobody else has the documents) */
function cidBadge(c){if(!CANW())return'';const n=cidN(c.id);return n===2?'<span class="cidbg ok"><i data-lucide="badge-check"></i>الهوية</span>':n===1?'<span class="cidbg half">الهوية ناقصة</span>':''}
function cidSlot(cid,k,t){const d=cidOf(cid)[k],busy=CIDX.busy===cid+':'+k;
 return d?`<div class="cidslot full"><button class="cidimg" data-cidzoom="${k}" aria-label="تكبير ${t}"><img src="${esc(d.thumb||'')}" alt=""></button><span class="cidtag">${t}</span><button class="cidx" data-cidrm="${k}" aria-label="حذف ${t}"><i data-lucide="x"></i></button></div>`
  :`<button type="button" class="cidslot" data-cidadd="${k}" ${busy?'disabled':''}><i data-lucide="${busy?'loader':'camera'}"></i><span>${busy?'جارٍ الرفع…':t}</span></button>`}
function cidBlock(c){if(!CANW()||!c||!c.id)return'';const d=cidOf(c.id);
 return `<span class="lbl">هوية الزبون</span><div class="cidtwo">${cidSlot(c.id,'f','وجه الهوية')}${cidSlot(c.id,'b','ظهر الهوية')}</div>
 <label class="lbl" for="cidnum">رقم الهوية</label><input id="cidnum" data-cidnum value="${esc(d.num||'')}" inputmode="text" lang="en" dir="ltr" autocomplete="off" placeholder="784-0000-0000000-0">
 <p class="note">صور الهوية ورقمها يراها المدير فقط. لا تظهر للعمال ولا في رابط الزبون.</p>`}
async function cidPut(cid,patch){const d=Object.assign({},cidOf(cid),patch,{id:cid,upd:Date.now()});Object.keys(d).forEach(k=>{if(d[k]==null)delete d[k]});
 if(!d.f&&!d.b&&!String(d.num||'').trim()){await DB.collection('cids').doc(cid).delete();delete CIDS[cid]}else{await DB.collection('cids').doc(cid).set(d);CIDS[cid]=d}store('asalat-cids',CIDS)}
async function cidAdd(cid,k,file){if(!file||!CANW())return;if(!DB||!ASSETS||!navigator.onLine){toast('يلزم الاتصال بالإنترنت لإضافة الهوية');return}
 CIDX.busy=cid+':'+k;render(true);
 try{let blob=null;try{blob=await imgResize(file,1800,.85)}catch(e){}blob=blob||file;const thumb='data:image/jpeg;base64,'+await b64(await imgResize(file,420,.72));
  const r=await ASSETS.upload(blob,{prefix:'id',type:blob.type||'image/jpeg'});const old=cidOf(cid)[k];
  await cidPut(cid,{[k]:{asset:r.id,type:blob.type||'image/jpeg',size:blob.size,thumb,ts:Date.now()}});if(old&&old.asset)ASSETS.delete(old.asset).catch(()=>{});toast('تمت إضافة '+(k==='f'?'وجه':'ظهر')+' الهوية')}
 catch(e){toast(e&&e.code==='quota_exceeded'?'المساحة ممتلئة':'تعذّرت إضافة الصورة، حاول مرة أخرى')}finally{CIDX.busy=null;render(true)}}
function cidPick(cid,k,cam){const i=document.createElement('input');i.type='file';i.accept='image/*';if(cam)i.setAttribute('capture','environment');i.style.display='none';document.body.appendChild(i);
 i.onchange=()=>{const f=(i.files||[])[0];i.remove();if(f)cidAdd(cid,k,f)};i.click()}
function cidAsk(cid,k){CIDX.pick={cid,k};$('#shbox').innerHTML=`<h3 id="shtt">${k==='f'?'وجه الهوية':'ظهر الهوية'}</h3><div class="shb"><button class="btn" data-cidsrc="cam" style="width:100%"><i data-lucide="camera"></i>تصوير بالكاميرا</button><button class="btn" data-cidsrc="gal" style="width:100%;margin-top:8px"><i data-lucide="image"></i>اختيار من الصور</button></div><button class="btn cancel" data-cidshut>إلغاء</button>`;$('#shsheet').hidden=false;icons()}
async function cidZoom(cid,k){const d=cidOf(cid)[k];if(!d)return;let el=$('#cidzoom');if(!el){el=document.createElement('div');el.id='cidzoom';el.className='cidzoom';el.setAttribute('role','dialog');el.setAttribute('aria-label','صورة الهوية');document.body.appendChild(el)}
 el.innerHTML=`<img src="${esc(d.thumb||'')}" alt=""><button class="cidzx" data-cidzshut aria-label="إغلاق"><i data-lucide="x"></i></button>`;el.hidden=false;icons();
 try{const r=await assetFetch(d.asset),u=URL.createObjectURL(await r.blob()),im=el.querySelector('img');if(im&&!el.hidden){im.src=u;im.onload=()=>setTimeout(()=>URL.revokeObjectURL(u),30000)}}catch(e){}}
async function cidRm(cid,k){const d=cidOf(cid)[k];if(!d||!CANW())return;if(!(await askDlg({title:'حذف صورة الهوية',msg:'تُحذف صورة '+(k==='f'?'وجه':'ظهر')+' الهوية نهائياً.',ok:'حذف',cancel:'رجوع',danger:true})))return;
 try{await cidPut(cid,{[k]:null});if(d.asset)ASSETS.delete(d.asset).catch(()=>{});render(true)}catch(e){toast('تعذّر الحذف، تحقق من الاتصال')}}
async function cidDrop(cid){const d=CIDS[cid];if(!d)return;try{await DB.collection('cids').doc(cid).delete();['f','b'].forEach(k=>{if(d[k]&&d[k].asset)ASSETS.delete(d[k].asset).catch(()=>{})});delete CIDS[cid];store('asalat-cids',CIDS)}catch(e){}}
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset||t.dataset.cidnum==null||!CANW()||!curClient)return;const v=String(t.value||'').trim();if(v===String(cidOf(curClient).num||''))return;cidPut(curClient,{num:v||null}).catch(()=>toast('تعذّر حفظ رقم الهوية، تحقق من الاتصال'))});
document.addEventListener('click',e=>{const T=e.target.closest&&e.target;if(!T)return;
 /* a new client given up before it was saved: its identity card goes too */
 if(T.closest('[data-canceledit]')){try{if(curClient&&!clients.find(x=>x.id===curClient)&&CIDS[curClient])cidDrop(curClient)}catch(x){}return}
 const b=T.closest('[data-cidadd],[data-cidsrc],[data-cidshut],[data-cidzoom],[data-cidzshut],[data-cidrm]');if(!b){if(T.id==='cidzoom'||T.closest('#cidzoom'))$('#cidzoom').hidden=true;return}const d=b.dataset;e.preventDefault();
 if(d.cidadd!=null)cidAsk(curClient,d.cidadd);
 else if(d.cidsrc!=null){const p=CIDX.pick;$('#shsheet').hidden=true;CIDX.pick=null;if(p)cidPick(p.cid,p.k,d.cidsrc==='cam')}
 else if(d.cidshut!=null){$('#shsheet').hidden=true;CIDX.pick=null}
 else if(d.cidzoom!=null)cidZoom(curClient,d.cidzoom);
 else if(d.cidzshut!=null)$('#cidzoom').hidden=true;
 else if(d.cidrm!=null)cidRm(curClient,d.cidrm)},true);
