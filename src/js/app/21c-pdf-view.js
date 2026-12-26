/* ---- sheet viewer (decision of 09/12): the sheet opens inside the app; sharing or downloading only when wanted ----
   Pages are drawn with pdf.js (pinned, from the same CDN as the icons, kept by the service worker for offline use).
   If pdf.js cannot load, the sheet opens in the phone's own PDF viewer instead. */
const PDFJS_V='4.10.38',PDFJS_B=`https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_V}/build/`;
let PV=null,PDFJS=null;
async function pdfjs(){if(PDFJS)return PDFJS;const u=f=>new URL('js/'+f,location.href).href;globalThis.pdfjsWorker=await import(u('pdf.worker.min.js'));const m=await import(u('pdf.min.js'));m.GlobalWorkerOptions.workerSrc=u('pdf.worker.min.js');return PDFJS=m}
/* opts: {title, bytes, filename, share: Latin file name for WhatsApp, onShare} */
function pvOpen(o){PV=Object.assign({},o);const el=$('#pdfv');el.innerHTML=`<div class="pdfv-bar"><button class="btn" data-pvx aria-label="إغلاق"><i data-lucide="x"></i></button><b class="grow">${esc(PV.title||'ورقة التصنيع')}</b>
 <button class="btn" data-pvshare ${PV.bytes?'':'disabled'}><i data-lucide="share-2"></i>مشاركة</button><button class="btn" data-pvsave ${PV.bytes?'':'disabled'}><i data-lucide="download"></i>تحميل</button>${PV.send&&CANW()?'<button class="btn main" data-pvsend><i data-lucide="send"></i>إرسال للعمال</button>':''}</div>
 ${PV.dp!=null&&PV.send&&CANW()?`<div class="segc pvdp">${[['','كاملة'],['carp','النجار'],['sew','الخياط'],['paint','الصباغ']].map(([k,n])=>`<button data-pvdp="${k}" aria-pressed="${PV.dp===k}">${n}</button>`).join('')}</div>`:''}<div class="pdfv-pages" id="pdfvp"><p class="note pdfv-wait">${PV.bytes?'جارٍ عرض الورقة…':'جارٍ إنشاء الورقة…'}</p></div>`;el.hidden=false;document.body.classList.add('pvopen');icons();if(PV.bytes)pvRender()}
function pvSet(bytes,filename,share){if(!PV)return;PV.bytes=bytes;PV.filename=filename;PV.share=share;$('#pdfv').querySelectorAll('[data-pvshare],[data-pvsave]').forEach(b=>b.disabled=false);pvRender()}
function pvClose(){const el=$('#pdfv');el.hidden=true;el.innerHTML='';document.body.classList.remove('pvopen');if(PV&&PV.url)URL.revokeObjectURL(PV.url);PV=null}
async function pvRender(){const box=$('#pdfvp');if(!box||!PV||!PV.bytes)return;const me=PV;
 try{const lib=await pdfjs(),doc=await lib.getDocument({data:me.bytes.slice(),disableFontFace:true}).promise;if(PV!==me)return;box.innerHTML='';
  const W=Math.min(box.clientWidth||360,900),dpr=Math.min(2,window.devicePixelRatio||1);
  for(let n=1;n<=doc.numPages;n++){const pg=await doc.getPage(n),v1=pg.getViewport({scale:1}),sc=W/v1.width,vp=pg.getViewport({scale:sc}),vh=pg.getViewport({scale:sc*dpr});
   const wrap=document.createElement('div');wrap.className='pdfv-page';wrap.style.width=W+'px';wrap.style.height=vp.height+'px';
   const c=document.createElement('canvas');c.width=vh.width;c.height=vh.height;wrap.appendChild(c);box.appendChild(wrap);
   await pg.render({canvasContext:c.getContext('2d'),viewport:vh}).promise;
   /* the recordings links inside the sheet stay tappable */
   (await pg.getAnnotations()).filter(a=>a.subtype==='Link'&&a.url).forEach(a=>{const[x1,y1,x2,y2]=vp.convertToViewportRectangle(a.rect),l=document.createElement('a');
    l.href=a.url;l.target='_blank';l.rel='noopener';l.className='pdfv-link';Object.assign(l.style,{left:Math.min(x1,x2)+'px',top:Math.min(y1,y2)+'px',width:Math.abs(x2-x1)+'px',height:Math.abs(y2-y1)+'px'});wrap.appendChild(l)});
   if(PV!==me)return}}
 catch(e){console.warn('pdf viewer',e);if(PV!==me)return;me.url=me.url||URL.createObjectURL(new Blob([me.bytes],{type:'application/pdf'}));
  box.innerHTML=`<div class="pdfv-fb"><p class="note">تعذّر عرض الورقة هنا.</p><a class="btn main" href="${me.url}" target="_blank" rel="noopener"><i data-lucide="file-text"></i>فتح الورقة</a></div>`;icons()}}
async function pvShare(){if(!PV||!PV.bytes)return;let f;try{f=new File([PV.bytes],PV.share||PV.filename||'sheet.pdf',{type:'application/pdf'})}catch(e){}
 if(f&&navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f]});toast('تمت المشاركة');if(PV.onShare)PV.onShare()}catch(e){if(!(e&&e.name==='AbortError'))toast('تعذّرت المشاركة')}return}
 pvSave()}
async function pvSave(){if(!PV||!PV.bytes)return;if(!DL){toast('التحميل غير متاح هنا');return}try{await DL.save({filename:PV.filename||'sheet.pdf',data:PV.bytes});if(PV.onShare)PV.onShare()}catch(e){toast(e&&e.code==='declined'?'تم الإلغاء':'تعذّر التحميل')}}
window.addEventListener('click',e=>{const b=e.target.closest('[data-pvdp],[data-pvx],[data-pvshare],[data-pvsave],[data-pvsend]');if(!b||!b.closest('#pdfv'))return;e.preventDefault();
 if(b.dataset.pvdp!=null)pvDept(b.dataset.pvdp);else if(b.dataset.pvx!=null)pvClose();else if(b.dataset.pvsend!=null)pvSendWorkers();else if(b.dataset.pvshare!=null)pvShare();else pvSave()});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&PV)pvClose()});
