/* ======================================================================
   26/12 (asked) — «تأكيد الطلبية»: an approved order stays with the manager while the design and the price are discussed.
   The workers see it only once it is confirmed. An order already in progress, done or delivered counts as confirmed.
   27/12 (his rule): design agreed → offer agreed → contract signed, always on the client's own page, without exception; then the first payment (28/12),
   then the app asks him once and he confirms (o.conf.by 'sign'). A payment does not confirm by itself ('pay' and 'hand': orders from before). The client reads «مؤكدة» with the first payment.
   ====================================================================== */
const oConf=o=>!!o&&(!!o.conf||(o.status==='saved'&&['work','ready','done','paused'].includes(o.stage)));
const cfNeed=o=>!!o&&o.status==='saved'&&!oConf(o);
function cfPut(o,c){if(c)o.conf=c;else delete o.conf;o.ts=Date.now();if(order.id===o.id){if(c)order.conf=c;else delete order.conf;store('asalat-draft',order)}upsertLocal(o);writeDoc('orders',o,true)}
/* signed, and nothing changed since: the design he agreed to is still the one of the order */
const cfSigned=d=>!!d&&!d.lost&&!!d.c&&(d.c.st==='signed'&&dlOK(d.c)||d.c.st==='skip');
/* the first payment itself is recorded; the client's page opened by hand (d.force) is not a payment */
const cfPaid=d=>!!d&&dlFirst(d);/* 29/12 (his rule): the deposit, or all the cheques received */
const cfReady=o=>CANW()&&cfNeed(o)&&!oArc(o)&&cfSigned(dealOf(o.id))&&cfPaid(dealOf(o.id))&&!dzPend(o)&&!dzNew(o);
/* 28/12 (his rule): not confirmed before its first payment is recorded; then the app asks him, and only then the workers see it */
/* what is still missing before it can be confirmed */
const cfWhy=o=>{const p=dlPhase(dealOf(o.id));return dzPend(o)?'ينقص: موافقة الزبون على التصميم.':dzNew(o)||['','none','offer'].includes(p)?'ينقص: موافقة الزبون على عرض السعر.':p==='okwa'?'ينقص: رسالة الزبون بالموافقة على السعر.':p==='signwa'?'ينقص: رسالة الزبون بعد توقيع العقد.':cfSigned(dealOf(o.id))&&!cfPaid(dealOf(o.id))?(((dealOf(o.id)||{}).c||{}).pays||[]).some(x=>x.h==='chq')?'ينقص: استلام العربون أو الشيكات.':'ينقص: تسجيل الدفعة الأولى.':'ينقص: توقيع الزبون على العقد.'};
/* before the work starts by a change of status: an order that is not confirmed is confirmed first, or nothing changes */
async function cfFirst(o,to){if(!cfNeed(o)||!['work','ready','done'].includes(to))return true;
 if(!cfReady(o)){await askDlg({title:'لا يمكن بدء العمل بعد',msg:'تبدأ الطلبية بعد الدفعة الأولى وتأكيدها. '+cfWhy(o),ok:'حسناً',cancel:''});return false}
 if(!(await askDlg({title:'الطلبية غير مؤكدة بعد',msg:'لا يراها العمال حتى تؤكدها. هل تؤكدها الآن وتغيّر الحالة؟',ok:'تأكيد ومتابعة'})))return false;cfPut(o,{at:Date.now(),by:'sign'});return true}
async function cfAsk(id){const o=orders.find(x=>x.id===id);if(!o||!cfNeed(o)||!CANW())return;if(!cfReady(o)){toast(cfWhy(o));return}const m=orderMissing(o).length,d=dealOf(o.id);
 if(!(await askDlg({title:(dlGot(d)>0?'سُجّلت الدفعة الأولى':'استلمت الشيكات')+'. هل تؤكد الطلبية؟',msg:`بعد التأكيد تظهر طلبية ${dn(o.client)} للعمال ويصلهم إشعار.${wdMiss(o).length?' لون الخشب لم يُختر بعد، ويُختار من صفحة 3D.':''}${m?` فيها ${m} معلومات ناقصة.`:''}${dlGot(d)>0?'':' يبدأ العمل دون انتظار صرف الشيكات.'}`,ok:'نعم، أكّدها',cancel:'لاحقاً'})))return;if(!cfReady(o))return;cfPut(o,{at:Date.now(),by:'sign'});render(true);toast('تأكدت الطلبية، وأصبحت ظاهرة للعمال')}
/* he is asked once for each contract, when he opens the order and its first payment is recorded; after «لاحقاً» the green button stays */
function cfPop(o){if(!cfReady(o))return;const c=dealOf(o.id).c,k=o.id+'|'+c.at+'|p';if(load('asalat-cfask',[]).includes(k))return;
 setTimeout(()=>{const n=orders.find(x=>x.id===o.id),q=$('#v6dlg');if(!n||!cfReady(n)||!['order','deal'].includes(view)||(q&&!q.hidden)||document.getElementById('s3d'))return;const L=load('asalat-cfask',[]);if(L.includes(k))return;store('asalat-cfask',[...L,k].slice(-60));cfAsk(o.id)},350)}
async function cfUndo(id){const o=orders.find(x=>x.id===id);if(!o||!cfCan(o))return;
 if(!(await askDlg({title:'التراجع عن التأكيد؟',msg:'تختفي الطلبية من عند العمال حتى تؤكدها من جديد.',ok:'تراجع عن التأكيد',danger:1})))return;cfPut(o,null);render(true);toast('الطلبية غير مؤكدة، ولا يراها العمال')}
/* taken back only while nothing is done yet, and not when a payment confirmed it */
const cfCan=o=>CANW()&&!!o.conf&&o.conf.by!=='pay'&&o.status==='saved'&&(o.stage||'new')==='new'&&!(o.items||[]).some(it=>itStage(o,it)!=='new'&&itStage(o,it)!=='canceled');
const cfBtn=o=>`<button class="btn main" data-cfok="${esc(o.id)}"><i data-lucide="circle-check"></i><span>تأكيد الطلبية</span></button>`;
function cfHtml(o){if(!CANW()||o.status!=='saved'||oArc(o))return'';
 if(cfNeed(o))return'';/* the button is in the line under the name (dlTop) */
 return o.conf&&(o.stage||'new')==='new'?`<div class="cfbox ok"><p><i data-lucide="eye"></i><span>${o.conf.by==='pay'?'تأكدت بالدفعة الأولى. يراها العمال.':o.conf.by==='old'?'يراها العمال.':o.conf.by==='sign'&&!(dlGot(dealOf(o.id))>0)?'مؤكدة. يراها العمال. الدفعة الأولى لم تُسجل بعد.':'مؤكدة. يراها العمال.'}</span></p>${cfCan(o)?`<button class="cfun" data-cfun="${esc(o.id)}">تراجع</button>`:''}</div>`:''}
window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-cfok],[data-cfun]');if(!b||!b.closest('#app'))return;e.stopPropagation();if(b.dataset.cfok)cfAsk(b.dataset.cfok);else cfUndo(b.dataset.cfun)});
