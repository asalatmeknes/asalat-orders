/* =====================================================================
   21/12 (chosen): archiving a delivered order. A button «أرشفة» on the card of every delivered order and on its page
   (and in its ⋮ menu), with a confirmation and «تراجع». An archived order leaves the home page and the orders list
   (tab «الأرشيف»); it stays in the search and the client file, follow-ups may still be added, the client link keeps working.
   Stored on the order: o.arc = time it was archived. Manager only.
   ===================================================================== */
const oArc=o=>!!(o&&o.arc);
const arcCan=o=>!!o&&CANW()&&o.status==='saved'&&stageOf(o)==='done';
const arcBtn=o=>arcCan(o)&&!oArc(o)?`<button class="arcb" data-arcask="${esc(o.id)}" aria-label="أرشفة الطلبية"><i data-lucide="archive"></i><span>أرشفة</span></button>`:'';
function arcBar(o){if(!CANW()||!o)return'';
 if(oArc(o))return `<div class="arcbar"><span><i data-lucide="archive"></i>مؤرشفة · ${dtDay(o.arc)}</span><button class="btn" data-arcun="${esc(o.id)}">إلغاء الأرشفة</button></div>`;
 return arcCan(o)?`<div class="arcbar"><span><i data-lucide="package-check"></i>تم تسليم الطلبية</span><button class="btn" data-arcask="${esc(o.id)}"><i data-lucide="archive"></i>أرشفة</button></div>`:''}
function arcSet(id,on){const o0=orders.find(x=>x.id===id);if(!o0)return;const c=JSON.parse(JSON.stringify(o0));if(on)c.arc=Date.now();else delete c.arc;saveOrderObj(c)}
async function arcAsk(id){const o=orders.find(x=>x.id===id);if(!arcCan(o)||oArc(o))return;
 const y=await askDlg({title:`أرشفة الطلبية ${oNo(o)||''}؟`,msg:`${dn(o.client)} · ${prodKinds(o)}\nتختفي من الرئيسية وقائمة الطلبيات، وتجدها في «الأرشيف» والبحث وملف الزبون. رابط الزبون يبقى يعمل.`,ok:'أرشفة'});if(!y)return;
 arcSet(id,true);if(view==='order'&&curOrder===id){view='orders';OF.grp=OF.grp==='arc'?'all':OF.grp}render(true);
 arcToast(id)}
function arcToast(id){const t=$('#toast');if(!t)return;toast('أُرشفت الطلبية');t.insertAdjacentHTML('beforeend',` <button class="arcundo" data-arcundo="${esc(id)}">تراجع</button>`);clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),4500)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-arcask],[data-arcun],[data-arcundo]');if(!b)return;e.stopPropagation();e.preventDefault();const d=b.dataset;
 if(d.arcask){arcAsk(d.arcask);return}
 if(d.arcun){arcSet(d.arcun,false);render(true);toast('أُلغيت الأرشفة');return}
 if(d.arcundo){arcSet(d.arcundo,false);render(true);toast('أُلغيت الأرشفة')}},true);
