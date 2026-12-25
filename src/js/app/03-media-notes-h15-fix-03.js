/* ---------- media notes (H15 / FIX-03) ----------
   Each recording keeps its real file type. It is stored in IndexedDB on the phone first,
   then uploaded as JSON packages (base64, ≤12MB of the file per package, so every package
   stays under the 20MB asset limit). The order document keeps the package ids. */
const IDB=(()=>{let p=null;const open=()=>p||(p=new Promise((res,rej)=>{try{const r=indexedDB.open('asalat-media',1);r.onupgradeneeded=()=>r.result.createObjectStore('b');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}}));
 const tx=(m,f)=>open().then(db=>new Promise((res,rej)=>{const t=db.transaction('b',m),q=f(t.objectStore('b'));t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error)}));
 return{put:(k,v)=>tx('readwrite',st=>st.put(v,k)),get:k=>tx('readonly',st=>st.get(k)).catch(()=>null),del:k=>tx('readwrite',st=>st.delete(k)).catch(()=>{})}})();
let ASSETS=null;try{if(window.claude&&claude.use)claude.use('assets').then(a=>{ASSETS=a;retryMedia();cleanOrphans()}).catch(()=>{})}catch(e){}
/* decision of 11/12: smaller upload parts (4 MB) so weak connections finish; a file that already has parts keeps its old size (12 MB) */
let UPTO=120000;
const PART=4*1024*1024,PART0=12*1024*1024,MAXMEDIA=300*1024*1024,mediaMem={},murl={},mload={};
const mPsz=m=>m.psz||((m.parts&&m.parts.length)?PART0:PART);
const mParts=m=>Math.max(1,Math.ceil((m.size||0)/mPsz(m)));
const mDone=m=>!!(m.asset||(m.parts&&m.parts.length>=mParts(m)));
function allMediaOrders(){/* orders containing media */const mp=new Map();[...orders,...trash.o].forEach(o=>mp.set(o.id,o));mp.set(order.id,order);if(typeof VISITS!=='undefined')VISITS.forEach(v=>{if(v.items&&CANW())mp.set('v~'+v.id,v)});Object.values(typeof VSL!=='undefined'?VSL:{}).forEach(v=>{if(!mp.has(v.id))mp.set(v.id,v)});return[...mp.values()]}
function mediaFailed(){return allMediaOrders().some(o=>allMedia(o).some(x=>!mDone(x)&&x.fail==='err'))}
function mediaPending(){return allMediaOrders().some(o=>allMedia(o).some(x=>!mDone(x)&&x.fail!=='big'&&x.local!==false))}
function syncMediaMeta(oid,m){if(vsIs(oid)){vsMedia(oid,m);return}setLocal('orders',oid,o=>{const mm=allMedia(o).find(x=>x.id===m.id);if(mm){mm.parts=(m.parts||[]).slice();if(m.psz)mm.psz=m.psz;if(m.fail)mm.fail=m.fail;else delete mm.fail}});writeDoc('orders',{id:oid},true);const el=document.querySelector(`[data-mst="${m.id}"]`);if(el)el.textContent=mstate(m)}
const b64=blob=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]||'');r.onerror=()=>rej(r.error);r.readAsDataURL(blob)});
/* upload one recording or photo as JSON packages; used by orders and by follow-ups (prefix 'f') */
async function mUpload(m,blob,opt,onPart){const sz=mPsz(m);m.psz=sz;const n=mParts(m);m.parts=m.parts||[];for(let i=m.parts.length;i<n;i++){const part=blob.slice(i*sz,Math.min(blob.size,(i+1)*sz));
  const pkg=new Blob([JSON.stringify({kind:'asalat-media',v:1,mid:m.id,name:m.name||'',type:m.type||blob.type||'',size:m.size,part:i,parts:n,data:await b64(part)})],{type:'application/json'});
  /* decision of 11/12: a part that gets no answer in 2 minutes counts as failed, so the file is retried instead of staying «جارٍ الرفع» forever */
  const r=await Promise.race([ASSETS.upload(pkg,opt),new Promise((_,rej)=>setTimeout(()=>rej(new Error("timeout")),UPTO))]);m.parts.push(r.id);if(onPart)onPart()}}
async function uploadMedia(oid,m){if(!(CANW()||vsIs(oid))||!ASSETS||mDone(m)||m.busy||!navigator.onLine)return;if((m.size||0)>MAXMEDIA){m.fail='big';syncMediaMeta(oid,m);return}
 const blob=mediaMem[m.id]||await IDB.get(m.id);if(!blob)return;m.busy=1;mediaBusy++;updSync();m.parts=m.parts||[];
 try{await mUpload(m,blob,vsIs(oid)?{prefix:'f'}:null,()=>{delete m.fail;syncMediaMeta(oid,m)})}
 catch(e){m.fail='err';syncMediaMeta(oid,m)}finally{delete m.busy;mediaBusy--;updSync();const el=document.querySelector(`[data-mst="${m.id}"]`);if(el)el.textContent=mstate(m)}}
function retryMedia(){if(!ASSETS||!navigator.onLine)return;if(!CANW()){Object.values(VSL).forEach(o=>allMedia(o).forEach(m=>{if(!mDone(m)&&m.fail!=='big')uploadMedia(o.id,m)}));return}allMediaOrders().forEach(o=>allMedia(o).forEach(m=>{if(!mDone(m)&&m.fail!=='big')uploadMedia(o.id,m)}))}
const mb=n=>(n/1048576).toFixed(n<10485760?1:0)+' MB';
const mstate=m=>mDone(m)?'محفوظ ومتزامن':m.fail==='big'?`أكبر من ${mb(MAXMEDIA)} · على هذا الجهاز فقط`:m.busy?`جارٍ الرفع ${(m.parts||[]).length}/${mParts(m)}…`:m.fail==='err'?'فشل الرفع · ستُعاد المحاولة':!navigator.onLine?'محفوظ محلياً · بانتظار الاتصال':ASSETS?'في انتظار الرفع':'على هذا الجهاز فقط';
async function addMedia(kind,blob,name,tgt){if(String(tgt).startsWith('F:'))return fAddMedia(kind,blob,name,String(tgt).slice(2));if(String(tgt).startsWith('C:'))return chAddMedia(kind,blob,name);if(String(tgt).startsWith('A:'))return attAddMedia(kind,blob,name);const T=mTarget(tgt)||order;if(!blob||!blob.size)return;if(kind==='image'&&/^image\//.test(blob.type||'')){try{const r=await imgKeep(blob);if(r&&r.size)blob=r}catch(e){}}const m={id:'m'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),kind,type:blob.type||'',name:name||blob.name||'',size:blob.size,ts:Date.now(),parts:[],title:'',to:['all'],dur:kind==='image'?0:await probeDur(blob,kind)};mediaMem[m.id]=blob;
 try{await IDB.put(m.id,blob)}catch(e){toast('تعذّر حفظ الملف على الهاتف، سيُرفع مباشرة')}
 const H=dtHost(tgt)||order;T.media=T.media||[];T.media.push(m);if(H===order){save();persist(order,true)}else{H.ts=Date.now();upsertLocal(H);writeDoc('orders',H,true)}if(H.status==='saved')ntOrder('rec',H.id,m.to||['all'],null);render(true);toast(kind==='audio'?'تم حفظ التسجيل الصوتي':kind==='image'?'تم حفظ الصورة':'تم حفظ الفيديو');if(m.size>MAXMEDIA){m.fail='big';syncMediaMeta(H.id,m)}else uploadMedia(H.id,m)}
async function fetchMedia(m){if(mload[m.id])return mload[m.id];return mload[m.id]=(async()=>{if(m.asset){const r=await assetFetch(m.asset);return await r.blob()}
 const chunks=[];for(const id of m.parts||[]){const j=await (await assetFetch(id)).json();const bin=atob(j.data||''),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);chunks.push(u)}
 const b=new Blob(chunks,{type:m.type||''});try{await IDB.put(m.id,b)}catch(e){}return b})()}
function hydrateMedia(){document.querySelectorAll('[data-msrc]').forEach(async el=>{const id=el.dataset.msrc;if(el.src||el.dataset.busy)return;el.dataset.busy=1;let u=murl[id];
 if(!u){let b=mediaMem[id]||await IDB.get(id);if(!b){const m=allMediaOrders().flatMap(o=>allMedia(o)).concat(fMediaAll()).find(x=>x.id===id);if(m&&mDone(m)){const st=document.querySelector(`[data-mst="${id}"]`);if(st)st.textContent='جارٍ التحميل…';try{b=await fetchMedia(m)}catch(e){b=null}if(st)st.textContent=mstate(m)}}
  if(b){mediaMem[id]=b;u=murl[id]=URL.createObjectURL(b)}}
 if(u)el.src=u;else el.replaceWith(Object.assign(document.createElement('small'),{textContent:'الملف غير متوفر على هذا الجهاز ولم تكتمل مزامنته بعد'}))})}
/* decision of 11/12: in the order view the manager has a ⋮ menu on each photo/recording (title, «لمن», delete) — no need for edit mode.
   mHost finds the order holding a media item (the draft when editing, otherwise the saved order); mCommit saves that order */
function mHost(id){if(view==='new'&&allMedia(order).some(x=>x.id===id))return order;return orders.find(o=>allMedia(o).some(x=>x.id===id))||order}
function mCommit(H){if(H===order){save();persist(order,true)}else{H.ts=Date.now();upsertLocal(H);writeDoc('orders',H,true)}}
function mediaList(o,editable){const ms=o.media||[];if(!ms.length)return'';const z=n=>String(n).padStart(2,'0');
 return `<div class="media">${ms.map((m,i)=>{const d=new Date(m.ts);return `<div class="mrow${m.kind==='image'?' mi':''}"><div class="mh"><span><i data-lucide="${m.kind==='audio'?'mic':m.kind==='image'?'image':'video'}"></i> ${m.kind==='audio'?'ملاحظة صوتية':m.kind==='image'?'صورة':'فيديو'} ${i+1}${m.kind==='image'?'':` · <b>${fmtDur(m.dur)}</b>`}${m.size?' · '+mb(m.size):''}</span>${editable?`<button class="kebab" data-mdel="${m.id}" aria-label="حذف التسجيل"><i data-lucide="trash-2"></i></button>`:CANW()?`<button class="kebab" data-mmenu="${m.id}" aria-label="خيارات ${m.kind==='image'?'الصورة':'التسجيل'}"><i data-lucide="more-vertical"></i></button>`:''}</div>${editable?`<input data-mtitle="${m.id}" value="${esc(m.title||'')}" placeholder="عنوان التسجيل (اختياري)" aria-label="عنوان التسجيل">`:`${m.title?`<b translate="no">${esc(m.title)}</b>`:''}`}<small class="mst" data-mst="${m.id}">${mstate(m)}</small>${m.kind==='image'?`<button class="mthumb" data-mzoom="${m.id}" aria-label="تكبير الصورة"><img class="mimg" alt="${esc(m.title||'صورة')}" data-msrc="${m.id}"></button>`:m.kind==='audio'?`<audio controls preload="metadata" data-msrc="${m.id}"></audio>`:`<video controls playsinline preload="metadata" data-msrc="${m.id}"></video>`}</div>`}).join('')}</div>`}
function dropMedia(m){IDB.del(m.id);delete mediaMem[m.id];(m.parts||[]).concat(m.asset?[m.asset]:[]).forEach(id=>{if(!orphans.includes(id))orphans.push(id)});store('asalat-orphans',orphans);cleanOrphans()}
async function cleanOrphans(){if(!CANW()||!ASSETS||!navigator.onLine||!orphans.length||cleanOrphans.busy)return;cleanOrphans.busy=1;try{const tried=new Set();let id;while((id=orphans.find(x=>!tried.has(x)&&!bkHeld().has(x)))){tried.add(id);try{await ASSETS.delete(id);orphans=orphans.filter(x=>x!==id);store('asalat-orphans',orphans)}catch(e){}}}finally{cleanOrphans.busy=0;updSync()}}
let rec=null;
const mTarget=t=>{if(String(t).startsWith('S:')){const p=String(t).split(':'),o=orders.find(x=>x.id===p[1]);return o?(p[2]==='o'?o:o.items[+p[2]]):null}return t==='o'||t==null?order:order.items[+t]};
function mediaBlock(t){const on=rec&&rec.tgt===String(t);return `<div class="grid2" style="margin-top:10px"><button class="btn" data-rec="audio" data-tgt="${t}"><i data-lucide="${on?'square':'mic'}"></i>${on?'إيقاف التسجيل':'تسجيل صوت'}</button><button class="btn" data-rec="video" data-tgt="${t}"><i data-lucide="video"></i>تسجيل فيديو</button></div><button class="btn" data-rec="attach" data-tgt="${t}" style="width:100%;margin-top:8px"><i data-lucide="paperclip"></i>إرفاق صورة أو تسجيل من الهاتف</button>${on?`<div class="recbar" role="status"><span class="dot"></span>جارٍ التسجيل <span id="rect">0:00</span></div>`:''}${mediaList(mTarget(t)||{},true)}`}
function mediaView(o){const g=[];if((o.media||[]).length)g.push(['ملاحظات الطلبية العامة',o.media]);(o.items||[]).forEach((it,i)=>{if((it.media||[]).length)g.push([`${i+1}. ${itemTitle(it)}`,it.media])});
 return g.length?`<div class="side" style="margin-top:10px"><h3>الصور والتسجيلات</h3>${g.map(([t,ms])=>`<b style="display:block;margin-top:8px">${esc(t)}</b>${mediaList({media:ms},false)}`).join('')}</div>`:''}
function allMedia(o){return[...(o.media||[]),...((o.items||[]).flatMap(it=>it.media||[]))]}
async function startAudio(tgt){tgt=String(tgt==null?'o':tgt);if(rec){stopAudio();return}
 if(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.MediaRecorder){try{const st=await navigator.mediaDevices.getUserMedia({audio:true});const mt=['audio/mp4','audio/webm;codecs=opus','audio/webm','audio/ogg'].find(t=>MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(t))||'';const mr=new MediaRecorder(st,mt?{mimeType:mt,audioBitsPerSecond:64000}:{});const ch=[];
  mr.ondataavailable=e=>e.data&&e.data.size&&ch.push(e.data);mr.onstop=()=>{st.getTracks().forEach(t=>t.stop());const ty=(mr.mimeType||mt||'audio/webm').split(';')[0],b=new Blob(ch,{type:ty});const tg=rec&&rec.tgt;clearInterval(rec&&rec.tm);rec=null;addMedia('audio',b,'voice-'+Date.now()+(ty.includes('mp4')?'.m4a':ty.includes('ogg')?'.ogg':'.webm'),tg)};
  mr.start(1000);const t0=Date.now();rec={mr,tgt,tm:setInterval(()=>{const el=$('#rect');if(el){const s2=Math.floor((Date.now()-t0)/1000);el.textContent=`${Math.floor(s2/60)}:${String(s2%60).padStart(2,'0')}`}},500)};render(true);return}catch(e){toast('لم يُسمح باستعمال الميكروفون هنا. سجّل بتطبيق «المذكرات الصوتية» ثم استعمل «إرفاق من الهاتف».');return}}
 toast('التسجيل المباشر غير مدعوم هنا. سجّل بتطبيق «المذكرات الصوتية» ثم استعمل «إرفاق من الهاتف».')}
function stopAudio(){if(rec&&rec.mr.state!=='inactive')rec.mr.stop()}
function pickFile(mode,tgt){const inp=document.createElement('input');inp.type='file';inp.style.display='none';if(mode==='video'){inp.accept='video/*';inp.setAttribute('capture','environment')}else{inp.accept='audio/*,video/*,image/*';inp.multiple=true}
 document.body.appendChild(inp);inp.onchange=()=>{const fs=[...(inp.files||[])];inp.remove();fs.forEach(f=>addMedia(/^image\//.test(f.type)?'image':/^audio\//.test(f.type)||/\.(m4a|mp3|aac|wav|ogg|opus|amr|caf)$/i.test(f.name)?'audio':'video',f,f.name,tgt))};inp.click()}

