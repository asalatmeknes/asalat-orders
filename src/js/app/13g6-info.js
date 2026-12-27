/* =====================================================================
   27/12 (asked) — after the client agrees to the price he writes on his page what the contract needs: his full name, the number of his identity card, his phone, his
   email and the two pictures of the card. The manager checks them here before the contract is prepared: right, or he marks what is wrong and the client sends only that again.
   d.inf = {st:'sent'|'back'|'ok', at, name, idn, phone, email, bad:[fields], why, okAt}; the pictures are cidp/<order id>.f / .b, read by the manager only and only when shown.
   Once right, the number and the pictures go to the client's own file (25-client-id.js) and cidp is emptied.
   ===================================================================== */
const IN_F={name:'الاسم الكامل',idn:'رقم الهوية',phone:'رقم الهاتف',email:'الإيميل',f:'صورة وجه الهوية',b:'صورة ظهر الهوية'};
const INF={oid:'',bad:{},why:'',open:false,busy:false},INPIC={};
const inOK=d=>!!(d&&d.inf&&d.inf.st==='ok'),inNeed=d=>!!d&&dlPhase(d)==='agreed'&&!d.c&&!inOK(d);
async function inPics(oid,at){const k=oid+'|'+at;if(INPIC[k])return;INPIC[k]={};for(const s of['f','b'])try{const x=await DB.doc('cidp/'+oid+'.'+s).get();INPIC[k][s]=x.exists&&x.data().u||''}catch(e){INPIC[k][s]=''}
 if(['deal','order'].includes(view))render(true)}
const inPic=(P,s)=>P[s]?`<button class="inpic" data-inzoom="${s}" aria-label="تكبير ${IN_F[s]}"><img src="${/^data:image\/[a-z]+;base64,[A-Za-z0-9+/=]+$/.test(P[s])?P[s]:''}" alt="${IN_F[s]}"></button>`:`<div class="inpic no">${P[s]===''?'الصورة غير متوفرة':'جارٍ التحميل…'}</div>`;
/* the card in «عرض السعر والعقد», above the contract */
function inCard(o){const d=dealOf(o.id),q=d&&d.q,c=d&&d.c,I=d&&d.inf;if(!q||q.st!=='ok'||d.lost||c&&!I)return'';const dis=INF.busy?' disabled':'',ch=(t,k)=>`<span class="stc ${k}">${t}</span>`,hd=x=>`<div class="dlhd"><h3>معلومات الزبون للعقد</h3>${x}</div>`;
 if(!I||I.st==='back'){const x=dlNext(o);return `<section class="card dlc">${hd(ch('في انتظار الزبون','hot'))}<p class="note">${I?`طلبت منه تصحيح: <b>${(I.bad||[]).map(k=>IN_F[k]).join('، ')}</b>${I.why?` · <span translate="no">${esc(I.why)}</span>`:''}`:'يكتب في صفحته الاسم الكامل ورقم الهوية والهاتف والإيميل، ويرسل صورتي الهوية. بعد أن تتأكد منها تجهّز العقد.'}</p>${x&&x.inf===1?`<div class="dlnd">${dlNudge(o,x)}</div>`:''}</section>`}
 const row=k=>`<div class="inr"><span>${IN_F[k]}</span><b translate="no"><bdi>${esc(I[k]||'—')}</bdi></b></div>`,rows=['name','idn','phone','email'].map(row).join('');
 if(I.st==='ok')return `<section class="card dlc">${hd(ch('تأكدت منها','ok'))}<details class="oqd"><summary>عرض المعلومات</summary>${rows}<p class="note">صورتا الهوية محفوظتان في ملف الزبون.</p></details></section>`;
 const P=INPIC[o.id+'|'+I.at]||{};if(!INPIC[o.id+'|'+I.at])setTimeout(()=>inPics(o.id,I.at),0);if(INF.oid!==o.id)Object.assign(INF,{oid:o.id,bad:{},why:'',open:false});const n=Object.values(INF.bad).filter(Boolean).length;
 return `<section class="card dlc inc">${hd(ch('تأكد منها','late'))}<p class="note" style="margin-top:0">قارن المكتوب بصورة الهوية. وصلت ${dlAt(I.at)}.</p>${rows}<div class="cidtwo" style="margin-top:12px">${['f','b'].map(s=>`<div>${inPic(P,s)}<small>${s==='f'?'وجه الهوية':'ظهر الهوية'}</small></div>`).join('')}</div>
 ${INF.open?`<h4>ما الذي يحتاج تصحيحاً؟</h4><div class="inb">${Object.keys(IN_F).map(k=>`<button class="btn" data-inbad="${k}" aria-pressed="${!!INF.bad[k]}">${IN_F[k]}</button>`).join('')}</div><label class="lbl" for="inwhy">ملاحظة للزبون (اختياري)</label><textarea id="inwhy" data-inwhy rows="2" maxlength="300">${esc(INF.why)}</textarea><button class="btn main dlwide" data-inback${dis||(n?'':' disabled')}><i data-lucide="send"></i>إرسال طلب التصحيح</button><button class="btn dlwide" data-inopen>رجوع</button>`
 :`<button class="btn main dlwide" data-inok${dis}><i data-lucide="check"></i>${dlPhase(d)==='agreed'?'المعلومات صحيحة، تجهيز العقد':'المعلومات صحيحة'}</button><button class="btn dlwide" data-inopen${dis}>فيها خطأ، طلب تصحيح</button>`}</section>`}
/* read by hand: some pages forbid fetch() of a data: address */
const inBlob=u=>{const b=atob(u.split(',')[1]),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return new Blob([a],{type:'image/jpeg'})};
/* the pictures and the number, into the client's file */
async function inKeep(o,I){const cid=o.clientId;if(!cid)return false;const P=INPIC[o.id+'|'+I.at]||{},old=cidOf(cid),pt={num:I.idn};
 for(const s of['f','b']){if(!P[s])throw new Error('pic');const blob=inBlob(P[s]),th='data:image/jpeg;base64,'+await b64(await imgResize(blob,420,.72)),r=await ASSETS.upload(blob,{prefix:'id',type:'image/jpeg'});pt[s]={asset:r.id,type:'image/jpeg',size:blob.size,thumb:th,ts:Date.now()}}
 await cidPut(cid,pt);for(const s of['f','b'])if(old[s]&&old[s].asset)ASSETS.delete(old[s].asset).catch(()=>{});return true}
window.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-inok],[data-inback],[data-inbad],[data-inopen],[data-inzoom]');if(!b||!b.closest('#app')||!CANW())return;e.stopPropagation();e.preventDefault();const D=b.dataset,o=orders.find(x=>x.id===DLV.oid),d=o&&dealOf(o.id),I=d&&d.inf;if(!I||INF.busy)return;
 if(D.inzoom){let el=$('#cidzoom');if(!el){el=document.createElement('div');el.id='cidzoom';el.className='cidzoom';el.setAttribute('role','dialog');el.setAttribute('aria-label','صورة الهوية');document.body.appendChild(el)}const im=b.querySelector('img');el.innerHTML=`<img src="${im.src}" alt=""><button class="cidzx" data-cidzshut aria-label="إغلاق"><i data-lucide="x"></i></button>`;el.hidden=false;icons();return}
 if(D.inopen!=null){INF.open=!INF.open;render(true);return}
 if(D.inbad){INF.bad[D.inbad]=!INF.bad[D.inbad];render(true);return}
 INF.busy=true;render(true);
 try{if(D.inback!=null){const L=Object.keys(IN_F).filter(k=>INF.bad[k]);if(L.length&&await dlSet('infback',{at:String(I.at),bad:L,why:INF.why.trim()})){INF.oid='';toast('أُرسل طلب التصحيح إلى صفحة الزبون')}}
  else{let kept=false;try{kept=await inKeep(o,I)}catch(x){console.warn(x);toast(x&&x.message==='pic'?'صورة الهوية غير متوفرة. اضغط «فيها خطأ، طلب تصحيح» ليرسلها الزبون من جديد':'تعذّر حفظ صورتي الهوية. تحقق من الاتصال ثم أعد المحاولة');return}
   if(await dlSet('infok',{at:String(I.at),kept})){INF.oid='';if(dlPhase(dealOf(o.id))==='agreed'){DLV.f=dlNewC(o);dlKeep();toast('تم. راجع العقد ثم أرسله')}else toast('تم. تجهّز العقد بعد وصول رسالة الموافقة')}}}
 finally{INF.busy=false;render(true);if(DLV.f)window.scrollTo(0,0)}},true);
document.addEventListener('input',e=>{if(e.target.dataset&&e.target.dataset.inwhy!=null)INF.why=e.target.value});
