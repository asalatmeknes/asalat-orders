/* ======================================================================
   26/12 (asked) — before any offer, the client looks at his salon in 3D on his page and answers: «موافق على التصميم», or «طلب تعديل» with a message.
   o.dz = {st:'ok'|'chg', at, t, g}: t = what he wants changed, g = the design he answered (the fields below of each salon, as written then). When the manager changes the design
   after that, the agreement no longer stands and the client is asked again. The same list of fields is used by the server (client_design).
   ====================================================================== */
const DZ_F=['shape','pn','cjoin','bstyle','depth','height','front','fgap','wood','corners','ends','etype','eshape','dafter','dlen','mids','cush','color','wcol','s3c','s3f','cdes','back','tables','scu','sew','s3acc','mh'],dzLk=o=>{const i=(o.items||[]).find(x=>Number.isInteger(x.look)&&(x.looks||[]).length>1);return i?' (التشكيلة '+(i.look+1)+')':''};
const dzSort=v=>Array.isArray(v)?v.map(dzSort):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,dzSort(v[k])])):v;
const dzVoid=v=>v==null||v===''||(typeof v==='object'&&!Object.keys(v).length);
const dzPick=o=>(o.items||[]).filter(it=>it.type==='salon'&&it.stage!=='canceled').map(it=>Object.fromEntries(DZ_F.filter(k=>!dzVoid(it[k])).map(k=>[k,it[k]])));
const dzSame=o=>!!(o&&o.dz)&&JSON.stringify(dzSort(o.dz.g||[]))===JSON.stringify(dzSort(dzPick(o)));
const dzOK=o=>dzSame(o)&&o.dz.st!=='chg';
/* 27/12 (his rule): the offer is sent after the design is agreed; a design changed later is agreed again, then the price, then the contract */
const dlSent=d=>!!(d&&d.q&&(d.q.st!=='draft'||(d.oq||[]).length));
/* the client has to agree to the design first. An offer sent before the design was ever asked (before 26/12) goes on */
const dzPend=o=>{const d=dealOf(o.id);return !!o&&o.status==='saved'&&(o.stage||'new')==='new'&&!o.conf&&!(d&&d.lost)&&dzPick(o).length>0&&!dzOK(o)&&(!dlSent(d)||!!o.dz)};
/* agreed again after the offer was sent: a new offer goes to him (not once money was received: the contract stays) */
const dzNew=o=>{const d=dealOf(o.id);return cfNeed(o)&&!!d&&!d.lost&&d.q.st!=='draft'&&dzOK(o)&&o.dz.at>d.q.at&&!(dlGot(d)>0)};
/* 27/12: the colour of the wood is chosen in 3D: said on the order's page as long as the design can still change, before the client agrees to it */
const wdMiss=o=>(o.items||[]).map((it,i)=>[it,i]).filter(([it])=>it.stage!=='canceled'&&!sF(it)&&s3dOk(it)&&!String(it.color||'').trim());
const wdHtml=o=>CANW()&&cfNeed(o)&&!oArc(o)&&!dlSent(dealOf(o.id))&&!d3Wait(o).length?wdMiss(o).map(([it,i],k,A)=>`<div class="cfbox wdm"><p><i data-lucide="palette"></i><span>لون الخشب لم يُختر بعد${A.length>1?' · '+esc(itemName(it,i)):''}</span></p><button class="btn" data-s3d="${esc(o.id)}:${i}"><i data-lucide="box"></i>اختياره من 3D</button></div>`).join(''):'';
/* 27/12 (asked): he may ask twice; after that his page has only «موافق». A request he rewrote before the design changed counts once (the server keeps one line of it) */
const DZ_MAX=2,dzN=o=>(o.dzh||[]).filter(h=>h.st==='chg').length,dzS=o=>'g|'+o.dz.at;
function dzHtml(o){if(!CANW()||o.status!=='saved'||(o.stage||'new')!=='new'||o.conf||!dzPick(o).length)return'';if(dlSent(dealOf(o.id))&&!dzPend(o)&&!dzNew(o))return'';const L=CL[o.id];if(L===undefined)clLoad(o.id);
 if(o.dz&&o.dz.st==='chg'&&dzSame(o))return `<div class="cfbox dzb"><p><i data-lucide="pencil"></i><span><b>ملاحظة أو تعديل من الزبون</b> · <bdi>${dtDay(o.dz.at)}</bdi>${dzN(o)?` · ${Math.min(dzN(o),DZ_MAX)} من ${DZ_MAX}`:''}</span></p><blockquote class="dzq" translate="no">${esc(o.dz.t||'').replace(/\n/g,'<br>')}</blockquote>${(L=>L.length?L.map(([it,i])=>`<button class="btn" data-s3e="${esc(o.id)}:${i}"><i data-lucide="box"></i>التعديل في 3D${L.length>1?' · '+esc(itemName(it,i)):''}</button>`).join(''):`<button class="btn" data-editorder="${esc(o.id)}"><i data-lucide="pencil"></i>تعديل الطلبية</button>`)((o.items||[]).map((it,i)=>[it,i]).filter(([it])=>it.stage!=='canceled'&&s3dOk(it)))}</div>`;
 if(dzOK(o))return `<div class="cfbox ok dzb"><p><i data-lucide="circle-check"></i><span>وافق الزبون على التصميم${dzLk(o)} · <bdi>${dtDay(o.dz.at)}</bdi>.${dzNew(o)?' الخطوة التالية: عرض سعر جديد.':''}</span></p>${o.dz.n?`<blockquote class="dzq" translate="no">${esc(o.dz.n).replace(/\n/g,'<br>')}</blockquote>`:''}</div>`;
 return''/* waiting: the line with «تذكير» (dlBar) */}
