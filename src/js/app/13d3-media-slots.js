/* 26/12: the attachments of a salon or a curtain have ready titles (what the workshop needs to see), and «إضافة أخرى» for one with a title of his own.
   [key, title, kind]; a media item keeps m.slot (the key, 'x' for his own title) and m.title */
const MSL={salon:[['place','فيديو المكان الذي سيُركّب فيه الصالون','video'],['wall','فيديو مشاكل الجدار (رطوبة، أعمدة…)','video'],['door','صورة الباب والمدخل','image'],['floor','صورة الأرضية والسقف','image'],['decor','صورة الديكور والألوان عند الزبون','image'],['say','شرح صوتي لما يريده الزبون','audio']],
 curtain:[['place','فيديو النافذة والجدار مكان الستارة','video'],['rail','صورة السقف ومكان السكة','image'],['light','صورة الإضاءة في الغرفة','image'],['say','شرح صوتي: كيف ستكون الستارة','audio']]};
const MSK={video:['video','تصوير فيديو'],image:['camera','التقاط صورة'],audio:['mic','تسجيل صوت']};
let MSX={t:null,v:''};/* the open «إضافة أخرى» form */
const mslOf=t=>{const it=mTarget(t);return it&&it.items?null:it&&MSL[it.type]||null};
const mslTitle=(t,k)=>k==='x'?MSX.v.trim():((mslOf(t)||[]).find(s=>s[0]===k)||[])[1]||'';
const mslRec=(t,k)=>rec&&rec.tgt===String(t)&&(rec.sl||{}).k===k;
const mslBar=()=>'<div class="recbar" role="status"><span class="dot"></span>جارٍ التسجيل <span id="rect">0:00</span></div>';
const mslBtn=(t,k,kind)=>{const on=kind==='audio'&&mslRec(t,k);return `<button class="btn sm" data-rec="${kind}" data-tgt="${t}" data-slot="${k}"><i data-lucide="${on?'square':MSK[kind][0]}"></i><span>${on?'إيقاف التسجيل':MSK[kind][1]}</span></button>`};
const mslPick=(t,k)=>`<button class="btn sm" data-rec="attach" data-tgt="${t}" data-slot="${k}"><i data-lucide="paperclip"></i><span>من الهاتف</span></button>`;
/* list: show what was attached under each title (while recording the order); in the order's page the list is above, a title only says how many it has */
function mslHtml(t,list){const it=mTarget(t)||{},ms=it.media||[],S=mslOf(t)||[],known=new Set(S.map(s=>s[0])),rest=ms.filter(m=>!known.has(m.slot));
 const off=it.mhide||[];return `<div class="mslots">${S.map(([k,n,kind])=>{const mine=ms.filter(m=>m.slot===k);if(!mine.length&&off.includes(k))return '';return `<div class="mslot${mine.length?' has':''}"><b><i data-lucide="${mine.length?'circle-check':MSK[kind][0]}"></i><span>${n}</span>${mine.length>1?`<small>${mine.length}</small>`:''}${mine.length||mslRec(t,k)?'':`<button class="kebab" data-mshx="${k}" data-t="${t}" aria-label="حذف هذا العنوان"><i data-lucide="x"></i></button>`}</b><div class="msb">${mslBtn(t,k,kind)}${mslPick(t,k)}</div>${mslRec(t,k)?mslBar():''}${list?mediaList({media:mine},true,1):''}</div>`}).join('')}
 ${MSX.t===String(t)?`<div class="mslot"><label class="lbl" for="msx" style="margin-top:0">عنوان الإضافة</label><input id="msx" data-msx value="${esc(MSX.v)}" placeholder="مثال: صورة المكيف"><div class="msb">${mslBtn(t,'x','audio')}${mslBtn(t,'x','video')}${mslPick(t,'x')}</div>${mslRec(t,'x')?mslBar():''}<button class="btn sm" data-msxno>إلغاء</button></div>`:`<button class="btn" style="width:100%" data-msxo="${t}"><i data-lucide="plus"></i>إضافة أخرى</button>`}${S.some(s=>off.includes(s[0])&&!ms.some(m=>m.slot===s[0]))?`<button class="btn sm" data-mshb="${t}"><i data-lucide="rotate-ccw"></i>إرجاع العناوين المحذوفة</button>`:''}</div>
 ${list?mediaList({media:rest},true):''}`}
document.addEventListener('input',e=>{if(e.target.dataset&&e.target.dataset.msx!=null)MSX.v=e.target.value});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-msxo],[data-msxno]');if(!b)return;MSX={t:b.dataset.msxo!=null?b.dataset.msxo:null,v:''};render(true);if(MSX.t!=null){const i=$('#msx');if(i)i.focus()}});
/* × takes a title he does not need off this product (it.mhide); the others of the list, and the other orders, keep it */
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-mshx],[data-mshb]');if(!b||!(CANW()||vsOn()))return;const d=b.dataset,t=d.mshx?d.t:d.mshb,it=mTarget(t);if(!it)return;if(d.mshx)it.mhide=[...new Set([...(it.mhide||[]),d.mshx])];else delete it.mhide;mCommit(String(t).startsWith('S:')?orders.find(o=>o.id===String(t).split(':')[1])||order:order);render(true)});
/* what a tap on a button of the list gives to the recorder: null = his own title is still empty */
function mslFrom(d){if(!d.slot)return undefined;const v=mslTitle(d.tgt,d.slot);if(!v){toast('اكتب العنوان أولاً');const i=$('#msx');if(i)i.focus();return null}return {k:d.slot,t:v}}
