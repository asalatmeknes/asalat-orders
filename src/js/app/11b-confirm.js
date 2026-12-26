/* ======================================================================
   26/12 (asked) — «تأكيد الطلبية»: an approved order stays with the manager while the design and the price are discussed.
   The workers see it only once it is confirmed: by itself when the first payment is recorded (o.conf.by 'pay', set by the server
   with the payment), or by his button (by 'hand'). An order already in progress, done or delivered counts as confirmed.
   ====================================================================== */
const oConf=o=>!!o&&(!!o.conf||(o.status==='saved'&&['work','ready','done','paused'].includes(o.stage)));
const cfNeed=o=>!!o&&o.status==='saved'&&!oConf(o);
function cfPut(o,c){if(c)o.conf=c;else delete o.conf;o.ts=Date.now();if(order.id===o.id){if(c)order.conf=c;else delete order.conf;store('asalat-draft',order)}upsertLocal(o);writeDoc('orders',o,true)}
/* before the work starts by a change of status: an order that is not confirmed is confirmed first, or nothing changes */
async function cfFirst(o,to){if(!cfNeed(o)||!['work','ready','done'].includes(to))return true;
 if(!(await askDlg({title:'الطلبية غير مؤكدة بعد',msg:'لا يراها العمال حتى تؤكدها. هل تؤكدها الآن وتغيّر الحالة؟',ok:'تأكيد ومتابعة'})))return false;cfPut(o,{at:Date.now(),by:'hand'});return true}
async function cfAsk(id){const o=orders.find(x=>x.id===id);if(!o||!cfNeed(o)||!CANW())return;const m=orderMissing(o).length;
 if(!(await askDlg({title:'تأكيد الطلبية؟',msg:`ستظهر طلبية ${dn(o.client)} للعمال ويصلهم إشعار، ويمكنهم بدء العمل.${m?` فيها ${m} معلومات ناقصة.`:''}`,ok:'تأكيد'})))return;cfPut(o,{at:Date.now(),by:'hand'});render(true);toast('تأكدت الطلبية، وأصبحت ظاهرة للعمال')}
async function cfUndo(id){const o=orders.find(x=>x.id===id);if(!o||!cfCan(o))return;
 if(!(await askDlg({title:'التراجع عن التأكيد؟',msg:'تختفي الطلبية من عند العمال حتى تؤكدها من جديد.',ok:'تراجع عن التأكيد',danger:1})))return;cfPut(o,null);render(true);toast('الطلبية غير مؤكدة، ولا يراها العمال')}
/* taken back only while nothing is done yet, and not when a payment confirmed it */
const cfCan=o=>CANW()&&!!o.conf&&o.conf.by!=='pay'&&o.status==='saved'&&(o.stage||'new')==='new'&&!(o.items||[]).some(it=>itStage(o,it)!=='new'&&itStage(o,it)!=='canceled');
function cfHtml(o){if(!CANW()||o.status!=='saved'||oArc(o))return'';
 if(cfNeed(o))return `<div class="cfbox"><p><i data-lucide="eye-off"></i><span>العمال لا يرون هذه الطلبية. تظهر لهم عند تسجيل الدفعة الأولى، أو بهذا الزر.</span></p><button class="btn" data-cfok="${esc(o.id)}"><i data-lucide="circle-check"></i>تأكيد الطلبية</button></div>`;
 return o.conf&&(o.stage||'new')==='new'?`<div class="cfbox ok"><p><i data-lucide="eye"></i><span>${o.conf.by==='pay'?'تأكدت بالدفعة الأولى. يراها العمال.':o.conf.by==='old'?'يراها العمال.':'مؤكدة. يراها العمال.'}</span></p>${cfCan(o)?`<button class="cfun" data-cfun="${esc(o.id)}">تراجع</button>`:''}</div>`:''}
window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-cfok],[data-cfun]');if(!b||!b.closest('#app'))return;e.stopPropagation();if(b.dataset.cfok)cfAsk(b.dataset.cfok);else cfUndo(b.dataset.cfun)});
