/* ======================================================================
   26/12 (asked) — «تأكيد الطلبية»: an approved order stays with the manager while the design and the price are discussed.
   The workers see it only once it is confirmed. 27/12 (asked): he confirms it himself (by 'hand'), and only once the client agreed to the design and the price and
   signed the contract: he is asked once when the order is opened, then the button stays. The first payment no longer confirms ('pay' = confirmed before that rule).
   An order already in progress, done or delivered counts as confirmed.
   ====================================================================== */
const oConf=o=>!!o&&(!!o.conf||(o.status==='saved'&&['work','ready','done','paused'].includes(o.stage)));
const cfNeed=o=>!!o&&o.status==='saved'&&!oConf(o);
function cfPut(o,c){if(c)o.conf=c;else delete o.conf;o.ts=Date.now();if(order.id===o.id){if(c)order.conf=c;else delete order.conf;store('asalat-draft',order)}upsertLocal(o);writeDoc('orders',o,true)}
/* before the work starts by a change of status: an order that is not confirmed is confirmed first, or nothing changes */
/* what is still missing before he can confirm */
function cfWhy(o){const d=dealOf(o.id),p=d&&!d.lost?dlPhase(d):'',h=dzHold(o);return h==='design'?'ننتظر موافقة الزبون على التصميم أولاً':h==='price'?'تغيّر التصميم. أرسل السعر للزبون من جديد أولاً':p==='pay'||p==='open'?'':p==='signwa'?'بانتظار رسالة الزبون بعد التوقيع':p==='contract'||p==='agreed'?'تتأكد بعد توقيع الزبون على العقد':'تتأكد بعد موافقة الزبون على السعر وتوقيع العقد'}
/* he is asked by itself, once for each contract, when the page of the order is open */
function cfPop(o){const k=o.id+'|'+(((dealOf(o.id)||{}).c||{}).at||''),S=load('asalat-cfpop',[]);if(!S.includes(k)&&cfPop.k!==k){cfPop.k=k;setTimeout(()=>{const x=orders.find(z=>z.id===o.id);if(view!=='order'||curOrder!==o.id||!x||!cfNeed(x)||cfWhy(x)||!$('#v6dlg').hidden){cfPop.k='';return}store('asalat-cfpop',[...S.slice(-60),k]);cfAsk(o.id)},500)}return''}
async function cfFirst(o,to){if(!cfNeed(o)||!['work','ready','done'].includes(to))return true;
 {const w=cfWhy(o);if(w){toast(w);return false}}
 if(!(await askDlg({title:'الطلبية غير مؤكدة بعد',msg:'لا يراها العمال حتى تؤكدها. هل تؤكدها الآن وتغيّر الحالة؟',ok:'تأكيد ومتابعة'})))return false;cfPut(o,{at:Date.now(),by:'hand'});return true}
async function cfAsk(id){const o=orders.find(x=>x.id===id);if(!o||!cfNeed(o)||!CANW())return;{const w=cfWhy(o);if(w){toast(w);return}}const m=orderMissing(o).length;
 if(!(await askDlg({title:'وقّع الزبون العقد. هل تؤكد الطلبية؟',msg:`بعد التأكيد تظهر طلبية ${dn(o.client)} للعمال ويصلهم إشعار.${dlGot(dealOf(o.id))>0?'':' الدفعة الأولى لم تُسجل بعد.'}${m?` فيها ${m} معلومات ناقصة.`:''}`,ok:'نعم، أكّدها',cancel:'لاحقاً'})))return;cfPut(o,{at:Date.now(),by:'hand'});render(true);toast('تأكدت الطلبية، وأصبحت ظاهرة للعمال')}
async function cfUndo(id){const o=orders.find(x=>x.id===id);if(!o||!cfCan(o))return;
 if(!(await askDlg({title:'التراجع عن التأكيد؟',msg:'تختفي الطلبية من عند العمال حتى تؤكدها من جديد.',ok:'تراجع عن التأكيد',danger:1})))return;cfPut(o,null);render(true);toast('الطلبية غير مؤكدة، ولا يراها العمال')}
/* taken back only while nothing is done yet, and not when a payment confirmed it */
const cfCan=o=>CANW()&&!!o.conf&&o.conf.by!=='pay'&&o.status==='saved'&&(o.stage||'new')==='new'&&!(o.items||[]).some(it=>itStage(o,it)!=='new'&&itStage(o,it)!=='canceled');
const cfBtn=o=>`<button class="btn main" data-cfok="${esc(o.id)}"><i data-lucide="circle-check"></i><span>تأكيد الطلبية</span></button>`;
function cfHtml(o){if(!CANW()||o.status!=='saved'||oArc(o))return'';
 if(cfNeed(o))return'';/* the button is in the line under the name (dlTop) */
 return o.conf&&(o.stage||'new')==='new'?`<div class="cfbox ok"><p><i data-lucide="eye"></i><span>${o.conf.by==='pay'?'تأكدت بالدفعة الأولى. يراها العمال.':o.conf.by==='old'?'يراها العمال.':'مؤكدة. يراها العمال.'+(dealOf(o.id)&&!(dlGot(dealOf(o.id))>0)?' الدفعة الأولى لم تُسجل بعد.':'')}</span></p>${cfCan(o)?`<button class="cfun" data-cfun="${esc(o.id)}">تراجع</button>`:''}</div>`:''}
window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-cfok],[data-cfun]');if(!b||!b.closest('#app'))return;e.stopPropagation();if(b.dataset.cfok)cfAsk(b.dataset.cfok);else cfUndo(b.dataset.cfun)});
