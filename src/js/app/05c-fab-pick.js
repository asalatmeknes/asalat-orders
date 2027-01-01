/* ---------- the centre + (12/12, options د + هـ) ----------
   The + of the tab bar asks «طلبية جديدة» or «متابعة جديدة». A new follow-up starts from the client (search by name or phone);
   a client with one open order goes straight to the follow-up form, with several the orders are listed first. */
/* 12/12 (3rd): the picker lists every client (archived ones marked) and all their orders: open, delivered, and those in
   the bin (marked; picking one asks to restore it). «الطلبية غير موجودة في التطبيق» makes a follow-up on the client only. */
const fabOrders=()=>orders.filter(o=>o.status==='saved'&&!o.deleted);
const fabCanFollow=()=>fMgr()||(typeof AUTH!=='undefined'&&AUTH.active&&AUTH.active()&&fabOrders().length>0);
function fabGroups(q){const m=new Map(),key=o=>o.clientId||('p:'+digits((o.client||{}).phone||'')||'n:'+dn(o.client||{})),M=fMgr();
 if(M)clients.forEach(c=>m.set(c.id,{cid:c.id,name:dn(c)||'بدون اسم',phone:c.phone||'',arch:!!c.archived,client:snap(c),os:[],tr:[]}));
 const add=(o,tr)=>{const k=key(o);let g=m.get(k);if(!g){if(tr&&!M)return;g={cid:o.clientId||'',name:dn(o.client)||'بدون اسم',phone:(o.client||{}).phone||'',arch:false,client:snap(o.client||{}),os:[],tr:[]};m.set(k,g)}(tr?g.tr:g.os).push(o)};
 fabOrders().forEach(o=>add(o,false));if(M)trash.o.filter(o=>o.status==='saved').forEach(o=>add(o,true));
 let L=[...m.values()];q=(q||'').trim().toLowerCase();if(q){const qd=digits(q);L=L.filter(g=>g.name.toLowerCase().includes(q)||(qd&&digits(g.phone).includes(qd))||[...g.os,...g.tr].some(o=>String(oNo(o)).includes(q)))}
 const last=g=>Math.max(0,...[...g.os,...g.tr].map(o=>o.ts||0));return L.sort((a,b)=>(a.arch-b.arch)||(last(b)-last(a)))}
/* 21/12 (chosen on the models, ب2): a page, not a window: two buttons on top, «طلبية موجودة» (chosen at first: the orders
   listed at once) and «زبون بدون طلبية» (manager only), a search, and the list */
let FP={t:'o',q:''};
function fabClients(){FP={t:'o',q:''};FD.from='list';view='fpick';render();scrollTo(0,0)}
function fpOrders(q){const M=fMgr(),L=[...fabOrders().map(o=>[o,0]),...(M?trash.o.filter(o=>o.status==='saved').map(o=>[o,1]):[])];q=(q||'').trim().toLowerCase();const qd=digits(q);
 return L.filter(([o])=>!q||dn(o.client||{}).toLowerCase().includes(q)||String(oNo(o)).includes(q)||(qd&&digits((o.client||{}).phone||'').includes(qd))).sort((a,b)=>(a[1]-b[1])||((b[0].ts||0)-(a[0].ts||0))).slice(0,60)}
function vFPick(){const M=fMgr(),t=M?FP.t:'o';
 const rows=t==='o'?fpOrders(FP.q).map(([o,tr])=>`<button class="fprow${tr?' dim':''}" ${tr?'data-fabt':'data-fabo'}="${o.id}"><span class="fpno">${esc(oNo(o))||'—'}</span><span class="grow"><b>${esc(dn(o.client))}</b><small>${esc(prodKinds(o))}${tr?' · في سلة المحذوفات':''}</small></span><i data-lucide="chevron-left"></i></button>`).join('')||'<p class="note">لا توجد طلبية بهذا البحث.</p>'
  :fabGroups(FP.q).slice(0,60).map((g,i)=>`<button class="fprow${g.arch?' dim':''}" data-fpc="${i}"><span class="fpav">${esc((g.name||'؟').trim()[0])}</span><span class="grow"><b>${esc(g.name)}</b><small dir="ltr">${esc(g.phone||'')}</small></span><i data-lucide="chevron-left"></i></button>`).join('')||'<p class="note">لا يوجد زبون بهذا البحث.</p>';
 return `<div class="srow"><button class="nav prev" data-fpx><i data-lucide="chevron-right"></i>رجوع</button></div>
 <h2 style="margin-top:10px">متابعة جديدة</h2><p class="note">لمن هذه المتابعة؟</p>
 ${M?`<div class="fpduo"><button data-fpt="o" aria-pressed="${t==='o'}">طلبية موجودة</button><button data-fpt="c" aria-pressed="${t==='c'}">زبون بدون طلبية</button></div>`:''}
 <input id="fpq" dir="auto" value="${esc(FP.q)}" placeholder="${t==='o'?'رقم الطلبية أو الاسم أو الهاتف':'الاسم أو الهاتف'}" aria-label="بحث">
 <div class="fplist" id="fpl">${rows}</div>`}
window.addEventListener('input',e=>{if(view==='fpick'&&e.target.id==='fpq'){FP.q=e.target.value;const s=e.target.selectionStart;render(true);const n=$('#fpq');if(n){n.focus();try{n.setSelectionRange(s,s)}catch(_){}}}});
window.addEventListener('click',async e=>{if(view!=='fpick')return;const b=e.target.closest('[data-fpx],[data-fpt],[data-fpc],[data-fabo],[data-fabt]');if(!b||!b.closest('#app'))return;e.preventDefault();e.stopPropagation();const d=b.dataset;
 if(d.fpx!=null){view='follows';render();return}
 if(d.fpt){FP.t=d.fpt;FP.q='';render(true);return}
 if(d.fabo){fabGo(d.fabo);return}
 if(d.fabt){const id=d.fabt;if(!(await askDlg({title:'الطلبية في سلة المحذوفات',msg:'تُسترجع الطلبية من السلة لتُربط بها المتابعة. استرجاعها؟',ok:'استرجاع'})))return;untrash('o',id);fabGo(id);return}
 if(d.fpc!=null){const G=fabGroups(FP.q).slice(0,60)[+d.fpc];if(G)fNewNoOrder(G)}},true);
/* the form opens as from the order page, but «رجوع» returns to the follow-ups list */
function fabGo(oid){fNew(oid);FD.from='list';FD.oid=null;render()}
/* decision of 12/12 (2nd): the + is «طلبية جديدة» everywhere but on the follow-ups page, where it is «متابعة جديدة»;
   the follow-ups page also has «إضافة متابعة» in the middle */
const fabAddBtn=()=>`<button class="btn main" data-fabadd><i data-lucide="plus"></i>إضافة متابعة</button>`;
function fabLabel(){const f=document.querySelector('#tabbar .fab');if(!f)return;document.body.classList.toggle('wfab',fabOnW());const t=fabName();
 if(f.dataset.lbl!==t){f.dataset.lbl=t;[...f.childNodes].forEach(n=>{if(n.nodeType===3)n.remove()});f.append(t)}}
document.addEventListener('click',e=>{if(e.target.closest('[data-fabadd]')){e.preventDefault();if(fabCanFollow())fabClients();return}
 const f=e.target.closest('#tabbar .fab');if(!f)return;const k=fabCtx();if(k==='o')return;e.stopImmediatePropagation();e.preventDefault();fabGoCtx(k)},true);
