/* =====================================================================
   25/12 (his rule, chosen on the model «توثيق الموافقة عبر واتساب») — the client agrees or signs on his page, then sends a ready WhatsApp message with the
   amount, a code and the link of the paper. Nothing is complete before the manager has pressed «وصلتني»: from the link itself (#k-<token>.<q|c|d>, sent
   here by the client's page when this browser is the manager's) or in the order. Then a ready answer. Signed on paper, no WhatsApp: by hand, with the reason.
   Offers and contracts from before this rule have no code and stay complete (dlOK = deal_ok on the server).
   ===================================================================== */
const PR_W={q:['الموافقة','وافق الزبون على العرض','رسالة الموافقة'],c:['التوقيع','وقّع الزبون العقد','العقد الموقّع'],d:['الاستلام','أكّد الزبون استلام الطلبية','رسالة الاستلام']};
const prX=(d,k)=>d?(k==='q'?d.q:k==='c'?d.c:d.dl):null;
/* what still waits for a message: q, c or d */
const prWait=d=>!d||d.lost?'':d.q&&d.q.st==='ok'&&!dlOK(d.q)?'q':d.c&&d.c.st==='signed'&&!dlOK(d.c)?'c':d.dl&&!dlOK(d.dl)?'d':'';
const prAt=(d,k)=>k==='q'?d.q.okAt:k==='c'?((d.c.sig||{}).at):d.dl.at;
const prPh=o=>{const c=dtClient(o);return waNum((c&&c.phone)||o.client.phone||'')};
const prWa=(o,t)=>{const p=prPh(o);return p.length>7?`https://wa.me/${p}?text=${encodeURIComponent(t)}`:''};
const prDocN=(o,d,k)=>k==='q'?`عرض السعر${d.q.no?' رقم '+d.q.no:''}`:k==='c'?`العقد رقم ${d.c.no}`:`الطلبية ${String(oNo(o)||'').replace(/[\u2066\u2069]/g,'')}`;
/* the message as the client's page writes it (src/t/index.html, mQ mC mG): kept here for the file of proofs */
const prGrp=q=>oqGrp(q.lines).flatMap(G=>G.g?[G.g+': '+dlF(dlR(G.L.reduce((t,[x])=>t+oqVal(x),0)))]:G.L.map(([x])=>x.d+': '+dlF(oqVal(x))));
const prMsg=(o,d,k)=>{const n=k==='c'&&d.c.sig?d.c.sig.n:clName(o);return k==='q'?`أنا ${n}، قرأت ${prDocN(o,d,k)} ووافقت عليه بمبلغ ${dlF(d.q.total)} درهم.\n${prGrp(d.q).concat(+d.q.disc?['الخصم: - '+dlF(d.q.disc)]:[],+d.q.ship?['التوصيل'+(d.q.em?' · '+d.q.em:'')+': '+dlF(d.q.ship)]:[]).map(x=>'- '+x).join('\n')}\nرمز التحقق: ${d.q.code||'—'}`
 :k==='c'?`أنا ${n}، قرأت ${prDocN(o,d,k)} ووقّعته بمبلغ ${dlF(d.c.total||d.q.total)} درهم.\nرمز التحقق: ${d.c.code||'—'}`:`أنا ${n}، استلمت ${prDocN(o,d,k)} كاملة وبحالة جيدة.\nرمز التحقق: ${d.dl.code||'—'}`};
const prRep=(o,d,k)=>k==='q'?`وصلتنا موافقتك على ${prDocN(o,d,k)} بمبلغ ${dlF(d.q.total)} درهم. شكراً لك.`:k==='c'?`وصلنا ${prDocN(o,d,k)} موقّعاً، بمبلغ ${dlF(d.c.total||d.q.total)} درهم. شكراً لثقتك.`:`وصلنا تأكيد استلام ${prDocN(o,d,k)}. شكراً لك، ونحن معك بعد البيع.`;
const prNag=k=>k==='q'?'بقيت خطوة واحدة لتكتمل موافقتك على عرض السعر: أرسل لنا الرسالة الجاهزة من هنا:':'بقيت خطوة واحدة ليكتمل توقيع العقد: أرسل لنا الرسالة الجاهزة من هنا:';
/* one block for the three: waiting → «وصلتني»; received → who and when, and his answer */
function prBox(o,k,big){const d=dealOf(o.id),x=prX(d,k);if(!x||k==='q'&&x.st!=='ok'||k==='c'&&x.st!=='signed'||!x.code&&!x.rcv)return'';const W=PR_W[k],r=x.rcv,dis=DLV.busy?' disabled':'';
 if(!r){if(x.okBy==='mgr')return'';const L=CL[o.id],h=L&&L.token&&k!=='d'?prWa(o,`السلام عليكم ${clName(o)}، ${prNag(k)}\n${clUrl(L.token)}`):'';
  return `<div class="prw"><b>${k==='d'?W[1]:W[1]+'، و'+W[0]+' '+(k==='c'?'غير مكتمل':'غير مكتملة')}</b><small>${dlAt(prAt(d,k))} · ${x.doc?`فتح واتساب ${dlAt(x.doc)}، بانتظار وصول رسالته`:'بانتظار رسالته عبر واتساب'}</small><small>رمز التحقق في الرسالة: <bdi>${esc(x.code)}</bdi> · المبلغ: ${dlDh(k==='c'?x.total||d.q.total:d.q.total)}</small>
   <button class="btn main dlwide" data-prack="${k}" data-pro="${esc(o.id)}"${dis}><i data-lucide="check"></i>وصلتني</button>${big?`<div class="grid2">${h?`<a class="btn" data-prnag target="_blank" rel="noopener" href="${h}"><i data-lucide="send"></i>تذكيره</a>`:''}<button class="btn" data-prhand="${k}" data-pro="${esc(o.id)}"${dis}>إكمال دون رسالة</button></div>`:''}</div>`}
 const h=r.how==='wa'&&!r.rep?prWa(o,prRep(o,d,k)):'';return big||h?`<div class="prw ok"><b>${W[0]} ${k==='q'?'مكتملة':'مكتمل'} ✓</b><small>${r.how==='wa'?`وصلت ${k==='c'?'رسالته':W[2]} عبر واتساب`:`أكملتَه بيدك: <span translate="no">${esc(r.why)}</span>`} · ${dlAt(r.at)}${r.rep?` · رددت عليه ${dlAt(r.rep)}`:''}</small>${h?`<a class="btn wa dlwide" data-prrep="${k}" data-pro="${esc(o.id)}" target="_blank" rel="noopener" href="${h}"><i data-lucide="send"></i>الرد على الزبون</a>`:''}</div>`:''}
/* after a payment: the receipt, in WhatsApp */
function prRcT(o,x){const d=dealOf(o.id),g=dlGot(d),L=CL[o.id];return `استلمنا منك ${dlF(dlR(+x.a+(+x.f||0)))} درهم (${DL_HOW[x.how]}${x.f?`، منها غرامة رجوع الشيك ${dlF(x.f)}`:''}) بتاريخ ${dlD(x.d)}${d.c&&d.c.no?`، من العقد رقم ${d.c.no}`:''}.\nالمدفوع: ${dlF(g)} · الباقي: ${dlF(dlR(d.q.total-g+dlFines(d)))} درهم.${L&&L.token?`\nكل الدفعات في صفحتك:\n${clUrl(L.token)}`:''}`}
const prRcA=(o,x,c)=>{const h=prWa(o,prRcT(o,x));return h?`<a class="btn ${c||''}" data-prrc="${esc(x.id)}" data-pro="${esc(o.id)}" target="_blank" rel="noopener" href="${h}"><i data-lucide="send"></i>${x.msg?'إرسال مرة أخرى':'إرسال الإيصال'}</a>`:''};
function prPay(o){const d=dealOf(o.id),L=((d||{}).rc||[]).filter(x=>!x.x),x=L[L.length-1];if(!x||x.msg||!(Date.now()-x.at<2*864e5))return'';const a=prRcA(o,x,'wa dlwide');return a?`<div class="prw ok"><b>سُجّلت دفعة ${dlF(x.a)} درهم</b><small>أرسل للزبون إيصالها عبر واتساب، ليبقى مكتوباً عند الطرفين.</small>${a}</div>`:''}

/* ---------- a measure changed after the offer ---------- */
/* q.ms = the pieces as they were computed when the offer was written; compared with today's. An offer from before 25/12 has none: nothing is said */
const oqIn=x=>x.k==='gt'||x.g&&x.k!=='x',oqMs=o=>oqAll(o).filter(oqIn).map((x,i,A)=>({g:x.g,k:x.k,n:x.n,q:x.q,...(x.T?{T:x.T}:{}),...(i&&A[i-1].g===x.g?{}:{s:x.s})}));
const oqKey=x=>x.k==='gt'?'gt':[x.g||'',x.k,x.n||''].join('|');
function oqDiff(o,q){q=q||(dealOf(o.id)||{}).q;if(!q||!(q.ms||[]).length)return[];const M=new Map(q.ms.map(x=>[oqKey(x),x])),now=oqAll(o).filter(oqIn),N=new Map(now.map(x=>[oqKey(x),x])),L=new Map((q.lines||q.L||[]).map(x=>[oqKey(x),x])),out=[];
 /* 01/01: an offer from before the one line of glass keeps its lines, unless the number of glasses changed */
 const gl=x=>x.k==='gb'||x.k==='gs',tw=now.find(x=>x.k==='gt'),mg=q.ms.filter(gl),was=[...q.ms,...(q.lines||q.L||[])].some(x=>gl(x)||x.k==='tb'||x.k==='ts'),conv=!M.has('gt')&&mg.length&&dlR(mg.reduce((s,x)=>s+ +x.q,0))!==(tw?tw.T.filter(t=>t.s).reduce((s,t)=>s+ +t.q,0):0);
 now.forEach(x=>{const m=M.get(oqKey(x)),l=L.get(oqKey(x));if(x.k==='gt'){if(!m){if(conv||!was)out.push({t:'add',x})}else if(l&&m.T&&oqTs(m.T)!==oqTs(x.T)&&oqTs(l.T||m.T)!==oqTs(x.T))out.push({t:'q',x,was:''});return}if(!m)out.push({t:'add',x});else if(dlR(+m.q)!==dlR(+x.q)&&l&&dlR(+l.q)!==dlR(+x.q))out.push({t:'q',x,was:l.q})});
 q.ms.forEach(m=>{if(gl(m)&&!conv)return;if(!N.has(oqKey(m))&&L.has(oqKey(m)))out.push({t:'rm',x:{...m,d:(OQ_P[m.k]||[m.k])[0],u:(OQ_P[m.k]||[])[1]||''}})});return out}
const oqDifT=c=>c.t==='q'&&c.x.k==='gt'?`<span>${esc(c.x.d)}: <b>تغيّرت الطاولات أو مقاساتها</b></span>`:c.t==='q'?`<span>${esc(c.x.d)}${c.x.n?` · ${esc(c.x.n)}`:''}: في العرض <bdi>${oqF(c.was)}</bdi>، والآن <b><bdi>${oqF(c.x.q)}</bdi> ${esc(c.x.u)}</b></span>`:`<span>${esc(c.x.d)}${c.x.n?` · ${esc(c.x.n)}`:''}: <b>${c.t==='add'?'جديد، وليس في العرض':'لم يعد في الطلبية'}</b></span>`;
const oqOpen=d=>!!(d&&d.q&&!d.lost&&!(d.c&&['sent','signed','skip'].includes(d.c.st)));
function oqWarn(o){const d=dealOf(o.id);if(!CANW()||!oqOpen(d)||DLV.f&&DLV.oid===o.id&&view==='deal')return'';const L=oqDiff(o);if(!L.length)return'';
 return `<div class="prw bad" role="status"><b>القياس تغيّر بعد عرض السعر</b>${L.slice(0,4).map(oqDifT).join('')}${L.length>4?`<span>و${L.length-4} تغييرات أخرى</span>`:''}<button class="btn main dlwide" data-oqupd="${esc(o.id)}"><i data-lucide="refresh-cw"></i>تحديث العرض</button><small>لا يتغير شيء عند الزبون إلا بعد أن ترسل له العرض من جديد.</small></div>`}
/* the offer with today's figures, ready to be read and sent again; the prices he wrote stay */
function oqUpd(o){const f=dlNewQ(o),D=oqDiff(o,{ms:f.ms,L:f.L});D.forEach(c=>{const i=f.L.findIndex(x=>oqKey(x)===oqKey(c.x));
  /* the glasses: a price stays with its table; a table whose size changed waits for a new price */
  if(c.x.k==='gt'&&c.t!=='rm'){const x={...c.x,T:c.x.T.map(t=>({...t}))};if(i>=0){(f.L[i].T||[]).forEach(z=>{const t=x.T.find(t=>t.i===z.i);if(t)t.p=t.n===z.n?z.p:''});x.p=oqTp(x.T);f.L[i]=x;return}
   ['gb','gs'].forEach(k=>{const z=f.L.find(y=>y.k===k);if(z)x.T.forEach(t=>{if((k==='gb')===!!t.b)t.p=z.p})});f.L=f.L.filter(y=>y.k!=='gb'&&y.k!=='gs');x.p=oqTp(x.T);const g=x.g?f.L.map(y=>y.g).lastIndexOf(x.g):-1;g<0?f.L.push(x):f.L.splice(g+1,0,x);return}
  if(c.t==='q'&&i>=0){f.L[i].q=c.x.q;f.L[i].m=c.x.m;delete f.L[i].w}else if(c.t==='rm'&&i>=0)f.L.splice(i,1);else if(c.t==='add'&&i<0){const g=f.L.map(x=>x.g).lastIndexOf(c.x.g);g<0?f.L.push(c.x):f.L.splice(g+1,0,c.x)}});
 f.ms=oqMs(o);f.op=Object.fromEntries(oqGrp(f.L).map(g=>[g.g,D.some(c=>c.x.g===g.g)]));return f}

/* ---------- actions ---------- */
async function prAck(oid,k,how,why){DLV.oid=oid;const d=await dlSet('ack',{k,how,why:why||''});if(d)toast(k==='q'?'اكتملت الموافقة. يمكنك تحضير العقد':k==='c'?'اكتمل توقيع العقد':'سُجّل تأكيد الاستلام');render(true);return d}
const PR_WHY=['وقّع على ورق','ليس عنده واتساب','وصلتني من رقم آخر'];
function prWhy(k){return new Promise(res=>{const el=$('#v6dlg');el.innerHTML=`<div class="v6box" role="alertdialog" aria-modal="true" aria-labelledby="prt"><h3 id="prt">إكمال دون رسالة: ما السبب؟</h3><p>يُحفظ السبب مع الطلبية، ويظهر في ملف التوثيق.</p><div style="display:grid;gap:8px">${PR_WHY.map(x=>`<button class="btn" data-dw="${x}">${x}</button>`).join('')}<button class="btn" data-dw="*">سبب آخر</button><button class="btn" data-dw="">رجوع</button></div></div>`;el.hidden=false;
 const h=async e=>{const b=e.target.closest('[data-dw]');if(!b)return;e.stopPropagation();el.removeEventListener('click',h,true);el.hidden=true;const v=b.dataset.dw;if(v!=='*')return res(v||null);const w=await askDlg({title:'اكتب السبب',msg:'',input:'text',ok:'إكمال',cancel:'رجوع'});res(w&&w.trim()?w.trim():null)};el.addEventListener('click',h,true)})}
window.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-prack],[data-prhand],[data-prrep],[data-prrc],[data-oqupd]');if(!b||!CANW())return;const d=b.dataset;
 if(d.prrep||d.prrc){const oid=d.pro;setTimeout(async()=>{DLV.oid=oid;await dlSet('msg',d.prrep?{k:d.prrep}:{k:'r',id:d.prrc});render(true)},400);return}   // WhatsApp opens by the link itself
 e.preventDefault();e.stopPropagation();
 if(d.prack)return prAck(d.pro,d.prack,'wa');
 if(d.prhand){const w=await prWhy(d.prhand);if(w)prAck(d.pro,d.prhand,'hand',w);return}
 const o=orders.find(x=>x.id===d.oqupd);if(!o)return;dlGo(o.id);DLV.f=oqUpd(o);dlKeep();render(true);window.scrollTo(0,0);toast('تحدّثت الأمتار. راجع العرض ثم أرسله')},true);

/* ---------- the link in his message, opened by the manager ---------- */
function prLink(){const m=/^#k-([A-Za-z0-9_-]{8,80})\.([qcd])$/.exec(location.hash);if(!m)return;try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}
 const go=async()=>{let id=null;try{id=await crRpc('deal_find',{p_token:m[1]})}catch(e){console.warn(e)}if(!id){toast('لم أجد طلبية هذا الرابط');return}let n=0;const t=()=>{if(orders.some(o=>o.id===id)&&dealOf(id)){dlGo(id);const b=document.querySelector(`[data-prack="${m[2]}"]`);if(b)b.scrollIntoView({block:'center'})}else if(++n<60)setTimeout(t,400);else toast('لم تصل الطلبية إلى هذا الجهاز بعد')};t()};
 if(!window.AUTH||!AUTH.ready)return;AUTH.ready.then(()=>{let n=0;const w=()=>{if(DB&&AUTH.active()&&CANW())go();else if(++n<120)setTimeout(w,500)};w()})}
addEventListener('hashchange',prLink);prLink();

/* an order with a signed contract, a plan of payments or money received is a proof: archived, never deleted for good (the server refuses it too: deal_keep) */
const prKeep=id=>{const d=DEALS[id];return !!(d&&((d.c&&['signed','skip'].includes(d.c.st))||dlGot(d)>0||(d.old||[]).some(c=>c.sig)))};
