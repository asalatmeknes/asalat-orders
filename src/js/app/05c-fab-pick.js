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
function fabSheet(inner){const el=$('#v6dlg');el.innerHTML=`<div class="v6box fabbox" role="dialog" aria-modal="true">${inner}<div class="row"><button class="btn" data-fabx>إلغاء</button></div></div>`;el.hidden=false;icons&&icons();return el}
function fabClose(){const el=$('#v6dlg');el.hidden=true;el.onclick=null;el.oninput=null}
function fabClients(){const list=q=>{const L=fabGroups(q).slice(0,40);return L.length?L.map((g,i)=>`<button class="opt fabc${g.arch?' dim':''}" data-fabg="${i}"><span class="grow">${esc(g.name)}${g.phone?` <small dir="ltr">${esc(g.phone)}</small>`:''}${g.arch?' <small class="ftag">مؤرشف</small>':''}</span><small>${g.os.length?(g.os.length>1?g.os.length+' طلبيات':esc(oNo(g.os[0]))):'لا طلبيات'}</small></button>`).join(''):'<p class="note">لا يوجد زبون بهذا الاسم.</p>'};
 const el=fabSheet(`<h3>متابعة جديدة · اختر الزبون</h3><input id="fabq" dir="auto" placeholder="بحث بالاسم أو الهاتف أو رقم الطلبية" aria-label="بحث عن زبون"><div id="fabl" class="fabl">${list('')}</div>`);
 setTimeout(()=>{const i=$('#fabq');i&&i.focus()},30);
 el.oninput=e=>{if(e.target.id==='fabq'){$('#fabl').innerHTML=list(e.target.value);icons&&icons()}};
 el.onclick=e=>{const t=e.target;if(t===el||t.closest('[data-fabx]')){fabClose();return}const g=t.closest('[data-fabg]');if(!g)return;const G=fabGroups($('#fabq').value).slice(0,40)[+g.dataset.fabg];if(!G)return;
  if(G.os.length===1&&!G.tr.length&&!fMgr()){fabClose();fabGo(G.os[0].id);return}fabOrdersOf(G)}}
/* the form opens as from the order page, but «رجوع» returns to the follow-ups list */
function fabGo(oid){fNew(oid);FD.from='list';FD.oid=null;render()}
function fabOrdersOf(G){const st=o=>{try{return esc(stLabel?stLabel(o):'')}catch(e){return''}},d=o=>o.ts?new Date(o.ts).toLocaleDateString('en-GB'):'';
 const el=fabSheet(`<h3>${esc(G.name)} · اختر الطلبية</h3><div class="fabl">${G.os.map(o=>`<button class="opt fabc" data-fabo="${o.id}"><span class="grow"><b>${esc(oNo(o))}</b> · ${o.items.length} منتج</span><small dir="ltr">${d(o)}</small></button>`).join('')}${G.tr.map(o=>`<button class="opt fabc dim" data-fabt="${o.id}"><span class="grow"><b>${esc(oNo(o))}</b> · ${o.items.length} منتج <small class="ftag tr">في سلة المحذوفات</small></span><small dir="ltr">${d(o)}</small></button>`).join('')}</div>${fMgr()?'<button class="lnk fabnone" data-fabnone>الطلبية غير موجودة في التطبيق (قديمة)</button>':''}`);
 el.oninput=null;el.onclick=async e=>{const t=e.target;if(t===el||t.closest('[data-fabx]')){fabClose();return}
  const b=t.closest('[data-fabo]');if(b){fabClose();fabGo(b.dataset.fabo);return}
  const r=t.closest('[data-fabt]');if(r){const id=r.dataset.fabt;fabClose();if(!(await askDlg({title:'الطلبية في سلة المحذوفات',msg:'تُسترجع الطلبية من السلة لتُربط بها المتابعة. استرجاعها؟',ok:'استرجاع'})))return;untrash('o',id);fabGo(id);return}
  if(t.closest('[data-fabnone]')){fabClose();fNewNoOrder(G);return}}}
/* decision of 12/12 (2nd): the + is «طلبية جديدة» everywhere but on the follow-ups page, where it is «متابعة جديدة»;
   the follow-ups page also has «إضافة متابعة» in the middle */
const fabAddBtn=()=>`<button class="btn main" data-fabadd><i data-lucide="plus"></i>إضافة متابعة</button>`;
function fabLabel(){const f=document.querySelector('#tabbar .fab');if(!f)return;const fol=view==='follows'&&fabCanFollow(),t=fol?'متابعة جديدة':'طلبية جديدة';
 if(f.dataset.lbl!==t){f.dataset.lbl=t;[...f.childNodes].forEach(n=>{if(n.nodeType===3)n.remove()});f.append(t)}}
document.addEventListener('click',e=>{if(e.target.closest('[data-fabadd]')){e.preventDefault();if(fabCanFollow())fabClients();return}
 const f=e.target.closest('#tabbar .fab');if(!f)return;if(view!=='follows'||!fabCanFollow())return;e.stopImmediatePropagation();e.preventDefault();fabClients()},true);
