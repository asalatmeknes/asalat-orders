/* ---------- the centre + (12/12, options د + هـ) ----------
   The + of the tab bar asks «طلبية جديدة» or «متابعة جديدة». A new follow-up starts from the client (search by name or phone);
   a client with one open order goes straight to the follow-up form, with several the orders are listed first. */
const fabOrders=()=>orders.filter(o=>o.status==='saved'&&!o.deleted);
const fabCanFollow=()=>(fMgr()||(typeof AUTH!=='undefined'&&AUTH.active&&AUTH.active()))&&fabOrders().length>0;
function fabGroups(q){const m=new Map();fabOrders().forEach(o=>{const k=o.clientId||('p:'+digits(o.client.phone||'')||'n:'+dn(o.client));const g=m.get(k)||{name:dn(o.client)||'بدون اسم',phone:o.client.phone||'',os:[]};g.os.push(o);m.set(k,g)});
 let L=[...m.values()];q=(q||'').trim().toLowerCase();if(q){const qd=digits(q);L=L.filter(g=>g.name.toLowerCase().includes(q)||(qd&&digits(g.phone).includes(qd))||g.os.some(o=>String(oNo(o)).includes(q)))}
 return L.sort((a,b)=>Math.max(...b.os.map(o=>o.ts||0))-Math.max(...a.os.map(o=>o.ts||0)))}
function fabSheet(inner){const el=$('#v6dlg');el.innerHTML=`<div class="v6box fabbox" role="dialog" aria-modal="true">${inner}<div class="row"><button class="btn" data-fabx>إلغاء</button></div></div>`;el.hidden=false;icons&&icons();return el}
function fabClose(){const el=$('#v6dlg');el.hidden=true;el.onclick=null;el.oninput=null}
function fabClients(){const list=q=>{const L=fabGroups(q).slice(0,30);return L.length?L.map((g,i)=>`<button class="opt fabc" data-fabg="${i}"><span class="grow">${esc(g.name)}${g.phone?` <small dir="ltr">${esc(g.phone)}</small>`:''}</span><small>${g.os.length>1?g.os.length+' طلبيات':esc(oNo(g.os[0]))}</small></button>`).join(''):'<p class="note">لا يوجد زبون بطلبية مفتوحة بهذا الاسم.</p>'};
 const el=fabSheet(`<h3>متابعة جديدة · اختر الزبون</h3><input id="fabq" dir="auto" placeholder="بحث بالاسم أو الهاتف أو رقم الطلبية" aria-label="بحث عن زبون"><div id="fabl" class="fabl">${list('')}</div>`);
 setTimeout(()=>{const i=$('#fabq');i&&i.focus()},30);
 el.oninput=e=>{if(e.target.id==='fabq'){$('#fabl').innerHTML=list(e.target.value);icons&&icons()}};
 el.onclick=e=>{const t=e.target;if(t===el||t.closest('[data-fabx]')){fabClose();return}const g=t.closest('[data-fabg]');if(!g)return;const G=fabGroups($('#fabq').value).slice(0,30)[+g.dataset.fabg];if(!G)return;
  if(G.os.length===1){fabClose();fabGo(G.os[0].id);return}fabOrdersOf(G)}}
/* the form opens as from the order page, but «رجوع» returns to the follow-ups list */
function fabGo(oid){fNew(oid);FD.from='list';FD.oid=null;render()}
function fabOrdersOf(G){const el=fabSheet(`<h3>${esc(G.name)} · اختر الطلبية</h3><div class="fabl">${G.os.map((o,i)=>`<button class="opt fabc" data-fabo="${o.id}"><span class="grow"><b>${esc(oNo(o))}</b> · ${o.items.length} منتج</span><small dir="ltr">${o.ts?new Date(o.ts).toLocaleDateString('en-GB'):''}</small></button>`).join('')}</div>`);
 el.oninput=null;el.onclick=e=>{const t=e.target;if(t===el||t.closest('[data-fabx]')){fabClose();return}const b=t.closest('[data-fabo]');if(!b)return;fabClose();fabGo(b.dataset.fabo)}}
/* decision of 12/12 (2nd): the + is «طلبية جديدة» everywhere but on the follow-ups page, where it is «متابعة جديدة»;
   the follow-ups page also has «إضافة متابعة» in the middle */
const fabAddBtn=()=>`<button class="btn main" data-fabadd><i data-lucide="plus"></i>إضافة متابعة</button>`;
function fabLabel(){const f=document.querySelector('#tabbar .fab');if(!f)return;const fol=view==='follows'&&fabCanFollow(),t=fol?'متابعة جديدة':'طلبية جديدة';
 if(f.dataset.lbl!==t){f.dataset.lbl=t;[...f.childNodes].forEach(n=>{if(n.nodeType===3)n.remove()});f.append(t)}}
document.addEventListener('click',e=>{if(e.target.closest('[data-fabadd]')){e.preventDefault();if(fabCanFollow())fabClients();return}
 const f=e.target.closest('#tabbar .fab');if(!f)return;if(view!=='follows'||!fabCanFollow())return;e.stopImmediatePropagation();e.preventDefault();fabClients()},true);
