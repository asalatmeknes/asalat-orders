/* 27/12 (asked): once the contract is signed, a card in the order's own page opens and closes on «العقد والدفعات»: what is paid and what is left, the contract, the offer,
   the client's details and the file, without going through ⋮ */
const DF={oid:'',open:false,inf:false};
function dlFold(o){const d=dealOf(o.id),c=d&&d.c;if(!CANW()||!d||d.lost||!c||!['signed','skip'].includes(c.st))return'';if(DF.oid!==o.id)Object.assign(DF,{oid:o.id,open:false,inf:false});
 const got=dlGot(d),tot=+d.q.total,left=dlR(tot-got),I=inOK(d)?d.inf:null,op=DF.open,ch=(t,k)=>`<span class="stc ${k}">${t}</span>`,tile=(a,ic,t)=>`<button class="cltile" ${a}><i data-lucide="${ic}"></i>${t}</button>`;
 return `<section class="dkv${op?' dkvo':''}"><button class="dkvh" data-df="open" aria-expanded="${op}" aria-controls="dkvb"><i data-lucide="file-text"></i><span class="grow"><b>العقد والدفعات</b><small>${left<=0?'مدفوعة كاملة':`المدفوع <bdi>${dlF(got)}</bdi> من <bdi>${dlF(tot)}</bdi> درهم`}</small></span><i data-lucide="chevron-down" class="dkvc"></i></button>
 <div class="dlbar"><i style="width:${Math.min(100,got/tot*100)}%"></i></div>
 ${op?`<div id="dkvb">${dlDue(d).map((x,k)=>`<div class="dlp ro"><span>الدفعة ${DL_ORD[k]}<small>${dlD(x.d)}</small></span><b>${dlF(x.a)}</b>${x.left<=0?ch('مدفوعة','ok'):x.d<atToday()?ch(x.left<x.a?'باقي '+dlF(x.left):'متأخرة','late'):x.left<x.a?ch('باقي '+dlF(x.left),'hot'):ch('قادمة','cx')}</div>`).join('')}
 ${left>0&&o.status!=='canceled'&&dlOK(c.st==='skip'?{}:c)?`<button class="btn dlwide" data-dlopen="${esc(o.id)}" data-dlnext="p"><i data-lucide="circle-plus"></i>تسجيل دفعة</button>`:''}
 <div class="cltl dkvt">${c.st==='signed'?tile('data-df="c"','file-signature','العقد'):''}${tile('data-df="q"','receipt-text','عرض السعر')}${I?tile(`data-df="inf" aria-expanded="${DF.inf}"`,'id-card','معلومات الزبون'):''}${tile(`data-dosopen="${esc(o.id)}"`,'folder-archive','ملف التوثيق')}</div>
 ${I&&DF.inf?['name','idn','phone','email'].map(k=>`<div class="inr"><span>${IN_F[k]}</span><b translate="no"><bdi>${esc(I[k]||'—')}</bdi></b></div>`).join(''):''}
 <button class="btn dlwide" data-dlopen="${esc(o.id)}">كل التفاصيل</button></div>`:''}</section>`}
window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-df]');if(!b||!b.closest('#app')||!CANW())return;e.preventDefault();e.stopPropagation();const k=b.dataset.df,o=orders.find(x=>x.id===DF.oid),d=o&&dealOf(o.id);if(!d)return;
 if(k==='open'){DF.open=!DF.open;render(true)}else if(k==='inf'){DF.inf=!DF.inf;render(true)}else dlShow(k,d.q,k==='c'?d.c:null,o)},true);
