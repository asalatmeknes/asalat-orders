/* =====================================================================
   25/12 (his choices on the models) — the client's questions («استفسار») live in the order, not in «المتابعات» nor in the bell:
   a button «الاستفسارات» beside «المحادثة», with the number that waits; it opens a window with every question and the reply under it.
   Answered = it goes by itself under «ما تم الرد عليه», closed. A question is never deleted. The card of the order carries the mark
   «استفسار جديد», and the home page puts those orders first. «خدمة ما بعد البيع» stays in «المتابعات».
   ===================================================================== */
const CQ={oid:null,arc:false,txt:{},err:{},busy:null};
const cqOf=oid=>CREQ.filter(r=>r.kind==='ask'&&!r.deleted&&r.order===oid).sort((a,b)=>(b.created||0)-(a.created||0));
const cqNew=oid=>fMgr()?CREQ.reduce((n,r)=>n+(r.kind==='ask'&&!r.deleted&&r.order===oid&&r.status==='new'?1:0),0):0;
const cqChip=o=>{const n=cqNew(o.id);return n?`<span class="stc hot cqc"><i data-lucide="message-circle-question"></i><span>${n===1?'استفسار جديد':'استفسارات جديدة'}</span>${n>1?` <b>${n}</b>`:''}</span>`:''};
const cqBtn=o=>{const n=cqNew(o.id);return fMgr()&&(o.status==='saved'||cqOf(o.id).length)?`<button class="btn cqb" data-cqopen="${esc(o.id)}" aria-haspopup="dialog"><i data-lucide="message-circle-question"></i><span>الاستفسارات</span>${n?`<span class="ccnt">${n}</span>`:''}</button>`:''};
const cqWhen=t=>`${new Date(t||0).toDateString()===new Date().toDateString()?'اليوم':fmtDay(t)} <bdi>${new Date(t||0).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}</bdi>`;
function cqCard(r){const w=r.status==='new',b=CQ.busy===r.id;return `<section class="cq" data-cq="${esc(r.id)}"><div class="cqh"><small>${cqWhen(r.created)}</small><span class="stc ${w?'hot':'ok'}">${w?'ينتظر ردّك':'تم الرد'}</span></div>
 ${r.text?`<p class="crtxt">${esc(r.text)}</p>`:''}${fMediaHtml(r.media)}
 ${w?`<label class="lbl" for="cqt-${esc(r.id)}">ردّك</label><textarea id="cqt-${esc(r.id)}" data-cqt rows="3" maxlength="2000" placeholder="اكتب جوابك"${b?' disabled':''}>${esc(CQ.txt[r.id]||'')}</textarea><p class="crerr" aria-live="polite">${esc(CQ.err[r.id]||'')}</p><button class="btn main" data-cqsend${b?' disabled':''}><i data-lucide="send"></i>${b?'جارٍ الإرسال…':'إرسال الرد'}</button>`
  :`<div class="cqr"><small>ردّك${r.replyAt?' · '+cqWhen(r.replyAt):''}</small><p class="crtxt">${esc(r.reply||'')}</p></div>${CQ.last===r.id?crTellHtml(r):''}`}</section>`}
function cqDraw(){const o=orders.find(x=>x.id===CQ.oid);if(!o)return;const L=cqOf(o.id),w=L.filter(r=>r.status==='new'),a=L.filter(r=>r.status!=='new'),l=a.find(r=>r.id===CQ.last),box=$('#shbox'),y=box?box.scrollTop:0;
 cncSheet(`<h3 id="shtt">استفسارات الزبون</h3><div class="shb cqs" data-cqs>${L.length?`${w.map(cqCard).join('')||(l?'':'<p class="note">لا يوجد سؤال ينتظر ردّك.</p>')}${l?cqCard(l):''}${a.length>(l?1:0)?`<button class="btn cqa" data-cqarc aria-expanded="${CQ.arc}"><span>${CQ.arc?'إخفاء ما تم الرد عليه':'عرض ما تم الرد عليه'}</span> <span class="cnt">${a.length-(l?1:0)}</span></button>${CQ.arc?a.filter(r=>r!==l).map(cqCard).join(''):''}`:''}`:'<div class="empty">لم يرسل الزبون أي استفسار بعد.</div>'}</div><button class="btn cancel" data-cncx>إغلاق</button>`);
 if(box)box.scrollTop=y;hydrateMedia()}
const cqIsOpen=()=>{const s=$('#shsheet');return !!(s&&!s.hidden&&s.querySelector('[data-cqs]'))};
function cqOpen(oid){CQ.oid=oid;CQ.arc=false;CQ.last=null;CQ.err={};cqDraw()}
/* from an old notification of a question: its order, with the window */
function cqGo(r){if(!orders.some(o=>o.id===r.order))return false;goOrder(r.order);cqOpen(r.order);return true}
document.addEventListener('input',e=>{if(e.target.matches&&e.target.matches('[data-cqt]'))CQ.txt[e.target.closest('[data-cq]').dataset.cq]=e.target.value});
window.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-cqopen],[data-cqs] button,[data-cqs] [data-crtold],[data-cqs] [data-fimg]');if(!b)return;const d=b.dataset,c=b.closest('[data-cq]'),r=c&&CREQ.find(x=>x.id===c.dataset.cq);
 if(d.cqopen){e.stopPropagation();cqOpen(d.cqopen);return}
 if(d.cqarc!=null){CQ.arc=!CQ.arc;cqDraw();return}
 if(d.fimg){e.stopPropagation();if(murl[d.fimg])window.open(murl[d.fimg],'_blank');return}
 if(d.crtold!=null&&r){r.told={...(r.told||{}),[r.status]:Date.now()};store('asalat-creqs',CREQ);setTimeout(()=>{if(cqIsOpen())cqDraw()},300);crRpc('creq_set',{p_id:r.id,p_act:'told'}).then(x=>crPut(x.data)).catch(()=>{});return}
 if(d.cqsend!=null&&r){if(CQ.busy)return;const t=(CQ.txt[r.id]||'').trim();if(!t){CQ.err[r.id]='اكتب الرد أولاً';cqDraw();const f=document.getElementById('cqt-'+r.id);if(f)f.focus();return}
  CQ.busy=r.id;CQ.err[r.id]='';cqDraw();
  try{const x=await crRpc('creq_answer',{p_id:r.id,p_reply:t,p_fee:0});crPut(x.data);delete CQ.txt[r.id];CQ.last=r.id;toast('تم إرسال الرد')}catch(er){CQ.err[r.id]=crErr(er)}
  CQ.busy=null;if(cqIsOpen())cqDraw();render(true)}},true);
