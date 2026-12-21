/* =====================================================================
   21/12 (chosen on the model): a delivered order is locked — view only.
   · whole order delivered (stage done): no «إضافة منتج», no تعديل / حذف of the order or its products, the product
     status and the departments' steps are shown only, the 3D opens to look only; the order keeps: ورقة التصنيع, 3D,
     المتابعات, الوسائط, المحادثة, رابط الزبون, الأرشفة, the payments
   · one product delivered (others not): that product alone is locked; «إضافة منتج» stays
   · «فتح للتعديل» (manager): the reason is asked and kept in the order's log (o.ulog); the order locks again by itself
     after the edit is saved or when its page is left (also «إعادة القفل»)
   · pieces asked after delivery: «طلبية إضافية مرتبطة بهذه الطلبية» = a new order for the same client, o.linkOf = the first
   The unlock lives on this device only (ULK); the log is stored in the order.
   ===================================================================== */
let ULK=null; /* {id, why, ed: the edit screen of this order was opened} */
const oDeliv=o=>!!o&&o.status==='saved'&&o.stage==='done';
const oUnl=o=>!!(ULK&&o&&ULK.id===o.id);
const oLocked=o=>oDeliv(o)&&!oUnl(o);
const itDeliv=(o,it)=>!!o&&!!it&&o.status==='saved'&&(o.stage==='done'||itStage(o,it)==='done');
const itLocked=(o,it)=>itDeliv(o,it)&&!oUnl(o);
const lkAny=o=>!!o&&o.status==='saved'&&(o.items||[]).some(it=>itDeliv(o,it));
const LKMSG='تم التسليم: افتح الطلبية للتعديل أولاً';
function lkSay(){toast(LKMSG);return false}
function lkLog(o,e){const c=JSON.parse(JSON.stringify(o));c.ulog=[...(c.ulog||[]),{...e,at:Date.now(),by:(window.AUTH&&AUTH.profile&&AUTH.profile.name)||''}];saveOrderObj(c);return c}
async function lkOpen(id){const o=orders.find(x=>x.id===id);if(!o||!CANW()||!lkAny(o))return;let v='',msg=`${oNo(o).replace(/[⁦⁩]/g,'')} ${dn(o.client)}: ${oDeliv(o)?'الطلبية مُسلَّمة':'فيها منتج مُسلَّم'}. اكتب سبب التعديل، ويُحفظ في سجل الطلبية.`;
 for(;;){v=await askDlg({title:'فتح الطلبية للتعديل',msg,input:'text',value:v,ok:'فتح للتعديل'});if(v==null)return;v=v.trim();if(v)break;msg='اكتب سبب التعديل أولاً.'}
 lkLog(o,{a:'open',why:v.slice(0,300)});ULK={id,why:v.slice(0,300),ed:0};render(true);toast('فُتحت الطلبية للتعديل')}
function lkClose(auto){if(!ULK)return;const o=orders.find(x=>x.id===ULK.id);ULK=null;if(o&&lkAny(o))lkLog(o,{a:auto?'auto':'close'});if(!auto)toast('أُعيد قفل الطلبية')}
/* the lock comes back after the edit (back from the edit screen) or when the order's page is left */
function lkTick(){if(!ULK)return;const inEdit=view==='new'&&order&&order.id===ULK.id,inPage=view==='order'&&curOrder===ULK.id;
 if(inEdit){ULK.ed=1;return}if(!inPage||ULK.ed)lkClose(1)}
function lkBar(o){if(!CANW()||!lkAny(o))return'';
 if(oUnl(o))return `<div class="lkbar lkopen"><span><i data-lucide="lock-open"></i><span>مفتوحة للتعديل · السبب:</span> ${esc(ULK.why)}</span><button class="btn" data-lkclose><i data-lucide="lock"></i>إعادة القفل</button></div>`;
 return `<div class="lkbar"><span><i data-lucide="lock"></i>${oDeliv(o)?'مُسلَّمة · للعرض فقط':'المنتج المُسلَّم للعرض فقط'}</span><button class="btn" data-lkopen="${esc(o.id)}"><i data-lucide="lock-open"></i>فتح للتعديل</button></div>`}
function lkLogHtml(o){const L=o.ulog||[];if(!L.length||!CANW())return'';const nm={open:'فتح للتعديل',close:'أُعيد القفل',auto:'أُعيد القفل تلقائياً'};
 return `<details class="lklog"${DT.lkl?' open':''}><summary><i data-lucide="history"></i>سجل التعديل بعد التسليم (${L.filter(x=>x.a==='open').length})</summary>${L.slice().reverse().map(x=>`<div class="lkl"><b>${nm[x.a]||x.a}</b>${x.why?` · «${esc(x.why)}»`:''}<small>${dtDay(x.at)} ${new Date(x.at||0).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}${x.by?' · '+esc(x.by):''}</small></div>`).join('')}</details>`}
/* the linked order: shown on both orders */
function lkLinks(o){const up=o.linkOf&&(orders.find(x=>x.id===o.linkOf)||trash.o.find(x=>x.id===o.linkOf)),kids=orders.filter(x=>x.linkOf===o.id);if(!up&&!kids.length)return'';
 const a=x=>`<button class="lkln" data-lkgo="${esc(x.id)}">${oNo(x)||'طلبية'}</button>`;
 return `<div class="lklinks">${up?`<span><i data-lucide="link-2"></i>إضافة على الطلبية ${a(up)}</span>`:''}${kids.length?`<span><i data-lucide="link-2"></i>طلبيات إضافية: ${kids.map(a).join(' ')}</span>`:''}</div>`}
function lkExtraBtn(o){return CANW()?`<div class="row dtaddrow"><button class="btn lkextra" data-lkextra="${esc(o.id)}"><i data-lucide="circle-plus"></i>طلبية إضافية مرتبطة بهذه الطلبية</button></div>`:''}
function lkExtra(id){const o=orders.find(x=>x.id===id);if(!o)return;const c=o.clientId&&clients.find(x=>x.id===o.clientId);if(hasContent(order))persist(order,true);
 order=blank();order.clientId=c?c.id:o.clientId||null;order.client=c?snap(c):JSON.parse(JSON.stringify(o.client||{}));order.linkOf=o.id;step=1;edit=null;view='new';save();render();toast('طلبية إضافية على '+(oNo(o).replace(/[⁦⁩]/g,'')||'الطلبية'))}
document.addEventListener('click',e=>{const b=e.target.closest('[data-lkopen],[data-lkclose],[data-lkextra],[data-lkgo]');if(!b||!b.closest('#app'))return;e.stopPropagation();e.preventDefault();const d=b.dataset;
 if(d.lkopen){lkOpen(d.lkopen);return}
 if(d.lkclose!=null){lkClose(0);render(true);return}
 if(d.lkextra){lkExtra(d.lkextra);return}
 if(d.lkgo){const t=d.lkgo;if(!orders.some(x=>x.id===t)){toast('الطلبية غير موجودة');return}curOrder=t;view='order';render();window.scrollTo(0,0)}},true);
document.addEventListener('toggle',e=>{const t=e.target;if(t&&t.classList&&t.classList.contains('lklog'))DT.lkl=t.open},true);
