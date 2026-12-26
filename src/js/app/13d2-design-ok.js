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
function dzHtml(o){if(!CANW()||o.status!=='saved'||(o.stage||'new')!=='new'||dealOf(o.id)||!dzPick(o).length)return'';const L=CL[o.id];if(L===undefined)clLoad(o.id);
 if(o.dz&&o.dz.st==='chg'&&dzSame(o))return `<div class="cfbox dzb"><p><i data-lucide="pencil"></i><span><b>الزبون يطلب تعديل التصميم</b> · <bdi>${dtDay(o.dz.at)}</bdi></span></p><blockquote class="dzq" translate="no">${esc(o.dz.t||'').replace(/\n/g,'<br>')}</blockquote><button class="btn" data-editorder="${esc(o.id)}"><i data-lucide="pencil"></i>تعديل الطلبية</button></div>`;
 if(dzOK(o))return `<div class="cfbox ok dzb"><p><i data-lucide="circle-check"></i><span>وافق الزبون على التصميم${dzLk(o)} · <bdi>${dtDay(o.dz.at)}</bdi>. يمكنك إعداد عرض السعر.</span></p></div>`;
 if(!L||!L.token)return'';
 return `<div class="cfbox dzb"><p><i data-lucide="${o.dz?'refresh-cw':'hourglass'}"></i><span>${o.dz?(o.dz.st==='chg'?'عُدّل التصميم بعد طلب الزبون. ننتظر موافقته.':'تغيّر التصميم بعد موافقة الزبون. ننتظر موافقته من جديد.'):'بانتظار موافقة الزبون على التصميم.'}</span></p></div>`}
