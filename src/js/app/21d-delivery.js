/* ---------- delivery sheet (10/12) ----------
   The last page of the manufacturing sheet: every piece of the chosen products, by product, with an empty square
   ticked when the piece is loaded, and signatures. In the app (tab «الأوراق») the manager ticks the same list (o.loaded). */
function delivRows(it){const rows=[],uid=itemUid(it),add=(code,name,n)=>{if(n>0)rows.push({key:uid+':'+code,name,n})};
 if(isSimple(it)){add('item',itemTitle(it),qtyOf(it)||1);return rows}
 if(it.type!=='salon'){add('item',itemTitle(it),1);return rows}
 const IW=innerWood(it);sidesOf(it).forEach(k=>(IW[k]||[]).forEach((g,j)=>add('w'+k+j,`خشب ${(IW[k].length>1?k+'-'+(j+1):k)} · ${Math.round(g.len)} cm`,1)));
 (cornersOf(it)||[]).forEach(([p,n],j)=>{const cn=it.corners[j]||{};if(cn.type==='pass')return;add('c'+j,`زاوية ${j+1} (${p}-${n}) · ${(CTYPE[cn.type]||{}).n||''}`,1)});
 (endsOf(it)||[]).forEach(([k,p])=>{const e=k+p,t=(it.etype||{})[e]||'arm';if(t==='none')return;add('e'+e,`${t==='box'?'بوكس':'مسند'} · ${p==='s'?'بداية':'نهاية'} ${k}`,1)});
 const c=calc(it)||{};sidesOf(it).forEach(k=>{(c[k]&&c[k].boxes||[]).forEach((b,j)=>add('m'+k+j,`بوكس · وسط ${k}`,1))});
 sidesOf(it).forEach(k=>{if(!c[k]||!c[k].wood)return;c[k].segs.forEach((g,j)=>{add('s'+k+j,`إسفنج ${g.name} · ${Math.round(g.len)} cm`,1);add('p'+k+j,`وسائد ${g.name}`,+g.cn||0)});(c[k].ccush||[]).forEach((g,j)=>add('q'+k+j,`وسادة ${g.name} · ${Math.round(g.len)} cm`,1))});
 const bp=new Map();backPieces(it).forEach(q=>{const nm=q.place.replace(/ ÷ \d+$/,''),g=bp.get(nm)||{len:q.len,n:0};g.n++;bp.set(nm,g)});bp.forEach((g,nm)=>add('b'+nm,`ظهر ${nm} · ${g.len} cm`,g.n));
 backExtra(it).forEach((x,j)=>{const len=Math.round(num(x.len)),n=len>SHEET?Math.ceil(len/SHEET):1;add('x'+j,`ظهر منفصل · ${x.note?String(x.note):'قطعة '+(j+1)}`,Math.max(1,Math.round(num(x.n))||1)*n)});
 tbList(it).forEach((t,j)=>add('t'+j,(TBT[t.type]||'طاولة')+(tbModelName(t)?' · '+tbModelName(t):''),Math.max(1,+t.qty||1)));
 return rows}
function delivList(o,idxs){return idxs.filter(i=>o.items[i]&&itStage(o,o.items[i])!=='canceled').map(i=>({t:itemName(o.items[i],i),rows:delivRows(o.items[i])})).filter(g=>g.rows.length)}
/* the PDF page: title, one heading per product, a row per piece with an empty square, then signatures */
function delivBlocks(o,idxs){const L=delivList(o,idxs);if(!L.length)return[];const B=[];
 B.push({h:40,draw:(P,pg,y)=>{pText(P,pg,'ورقة التوصيل '+(oNo(o)||''),PW/2,y-22,{size:17,bold:true,color:PC.g,align:'c'});pLine(pg,PMG,y-34,XR,y-34,PC.go,1.2)}},bGap(6));
 L.forEach(g=>{B.push(Object.assign(bHead(g.t),{keep:true}));g.rows.forEach(r=>B.push({h:22,draw:(P,pg,y)=>{pRect(pg,XR-14,y-17,13,13,{stroke:PC.t,lw:1.1});pText(P,pg,r.name,XR-22,y-14,{size:PFS.body,color:PC.t,align:'r'});pText(P,pg,'العدد '+r.n,PMG,y-14,{size:PFS.sm,color:PC.m,align:'l'});pLine(pg,PMG,y-21,XR,y-21,PC.l,.4)}}));B.push(bGap(8))});
 B.push(bGap(14),{h:40,draw:(P,pg,y)=>{pText(P,pg,'المحمِّل: ........................',XR,y-20,{size:PFS.body,color:PC.t,align:'r'});pText(P,pg,'المستلم: ........................',PMG,y-20,{size:PFS.body,color:PC.t,align:'l'})}});
 return B}
/* in the app: the manager ticks each piece when it is loaded (o.loaded = {key:1}) */
function dtDeliv(o){if(o.status!=='saved')return'';const L=delivList(o,o.items.map((_,i)=>i));if(!L.length)return'';const ld=o.loaded||{},all=L.flatMap(g=>g.rows),on=all.filter(r=>ld[r.key]).length,can=CANW();
 return `<div class="side dlv"><h3>التحميل للتوصيل</h3><div class="srow" style="justify-content:space-between"><small>${on===all.length?'<b>تم تحميل جميع القطع</b>':'القطع المحمّلة'}</small><small><b>${on}</b> / ${all.length}</small></div>
 <div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="${all.length}" aria-valuenow="${on}"><i style="inline-size:${Math.round(on/all.length*100)}%"></i></div>
 ${L.map(g=>`<b class="dlvh">${esc(g.t)}</b>${g.rows.map(r=>`<button class="dlvr${ld[r.key]?' on':''}" ${can?`data-dlv="${o.id}|${esc(r.key)}"`:'disabled'} aria-pressed="${!!ld[r.key]}"><span class="dlvc"><i data-lucide="check"></i></span><span class="grow">${esc(r.name)}</span><small>× ${r.n}</small></button>`).join('')}`).join('')}</div>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-dlv]');if(!b||!CANW())return;const s=b.dataset.dlv,i=s.indexOf('|'),o=orders.find(x=>x.id===s.slice(0,i));if(!o)return;const k=s.slice(i+1);o.loaded=Object.assign({},o.loaded);if(o.loaded[k])delete o.loaded[k];else o.loaded[k]=1;itSync(o);render()});
