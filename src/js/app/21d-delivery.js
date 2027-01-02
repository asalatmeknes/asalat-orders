/* ---------- delivery sheet (10/12) ----------
   The last page of the manufacturing sheet: every piece of the chosen products, by product, with an empty square
   ticked when the piece is loaded, and signatures. In the app (tab «الأوراق») the manager ticks the same list (o.loaded). */
/* decision of 10/12: each row knows its kind (for the sheet's grouping) and a short name used under the kind's heading */
const DLVK={kf:'القماش',kr:'الحديد والتركيب',kb:'الحديد والتركيب',ks:'الحديد والتركيب',kt:'الحديد والتركيب',w:'الخشب',cw:'الخشب',cf:'الإسفنج',c:'الزوايا',e:'المساند والبوكسات',m:'المساند والبوكسات',s:'الإسفنج',p:'المخدات',q:'المخدات',b:'الظهر',x:'الظهر',t:'الطاولات'};
function delivRows(it){const rows=[],uid=itemUid(it),add=(code,name,n,short)=>{if(it.sv){const g=String(code).replace(/[^a-z].*$/,'');if((sW(it)?['s','p','q','cf']:['w','cw','e','m','b','x']).includes(g))return}if(n>0)rows.push({key:uid+':'+code,name,n,kind:DLVK[String(code).replace(/[^a-z].*$/,'')]||'',short:short||name})};
 if(isSimple(it)){add('item',itemTitle(it),qtyOf(it)||1);return rows}
/* decision of 11/12 (curtains): fabric per layer; one rail per layer and per side; hook curtains: one bracket every 10 cm per layer and
    tie-backs (1 for one panel, 2 for two); wave curtains: no brackets, no tie-backs; screws & accessories as a reminder without a count */
 if(it.type==='curtain'){ensureC(it);const L=Math.min(3,+it.layers||1),hook=it.hw==='hook',segs=cshape(it)==='I'?[['',num(it.width)]]:cSegs(it).map(k=>[k,num((it.cs||{})[k])]),rail=it.mount==='rod'?'عمود':'سكة';
  for(let j=0;j<L;j++){const cd=cLay(it,j).code;add('kf'+j,`قماش ${layerName(j)}${it.fabrics[j]?' · '+it.fabrics[j]:''}${cd?' · '+cd:''}`,1)}
  for(let j=0;j<L;j++)segs.forEach(([k,l],q)=>add('kr'+j+'_'+q,`${rail} ${hwName(it)}${L>1?' · الطبقة '+(j+1):''}${k?' '+k:''} · ${Math.round(l)} cm`,1));
  if(hook)add('kb',`حمالات (براكيت)`,Math.ceil((cTotal(it)||0)/10)*L);
  rows.push({key:uid+':ks',name:'براغي والإكسسوارات',n:1,kind:DLVK.ks,short:'براغي والإكسسوارات',noN:true});
  /* tie-backs follow the front layer only */
  if(hook)add('kt',`مرابط الستارة ومعلقها`,cSplits(it)[0]==='2'?2:1);
  return rows}
 if(it.type!=='salon'){add('item',itemTitle(it),1);return rows}
 if(it.shape==='X')ODX.wood(it).forEach((w,j)=>add('w'+j,(w.p.k==='f'?'خشب '+w.nm+(w.sp?' · شكل خاص':''):w.nm)+' · '+w.t+' cm',w.n));
 const IW=innerWood(it);sidesOf(it).forEach(k=>(IW[k]||[]).forEach((g,j)=>add('w'+k+j,`خشب ${(IW[k].length>1?k+'-'+(j+1):k)} · ${f1(g.len)} cm`,1,`${(IW[k].length>1?k+'-'+(j+1):k)} · ${f1(g.len)} cm`)));
 /* decision of 11/12: a corner is delivered as its pieces — its wood under «الخشب», its foam under «الإسفنج»; no «الزوايا» heading.
    Polygon salons have no corners (their pieces are ordinary salon pieces); «تداخل» has nothing of its own */
 const CDLV={cushion:[['cw','خشب الزاوية'],['cf','إسفنج الزاوية']],tri:[['cw','بوكس مثلث'],['cf','إسفنج فرماجة']],table:[['cw','بوكس مربع']]},cPieces=it.shape==='P'?[]:(cornersOf(it)||[]).map(([p,n],j)=>((CDLV[(it.corners[j]||{}).type])||[]).map(([c,nm])=>[c+j,`${nm} ${j+1} (${p}-${n})`])).flat();
 cPieces.filter(x=>x[0].startsWith('cw')).forEach(([c,nm])=>add(c,nm,1));
 (endsOf(it)||[]).forEach(([k,p])=>{const e=k+p,t=eKind(it,e);if(t==='none')return;add('e'+e,`${t==='box'?'بوكس':'مسند'} · ${p==='s'?'بداية':'نهاية'} ${k}`,1)});
 const c=calc(it)||{};midItems(it).forEach(z=>{if(z.k!=='dec')add('m'+z.side+z.j+(z.z||''),`${z.n} · ${z.pl}`,1)});
 sidesOf(it).forEach(k=>{if(!c[k]||!c[k].wood)return;c[k].segs.forEach((g,j)=>{if(it.shape!=='X')add('s'+k+j,`إسفنج ${g.name} · ${Math.round(g.len)} cm`,1,`${g.name} · ${Math.round(g.len)} cm`);add('p'+k+j,`مخدات ${g.name}`,+g.cn||0);add('p'+k+j+'s',`مخدات جانبية 28 · ${g.name}`,+g.sd||0)});(c[k].ccush||[]).forEach((g,j)=>add('q'+k+j,`مخدة ${g.name} · ${Math.round(g.len)} cm`,1))});
 if(it.shape==='X'&&!sW(it))ODX.pcs(it).forEach((p,j)=>{if(p.k==='f')add('s'+j,`إسفنج ${p.nm}${p.rect?'':' · شكل خاص'} · ${ODX.dimT(p)} cm`,1)});
 cPieces.filter(x=>x[0].startsWith('cf')).forEach(([c,nm])=>add(c,nm,1));
 const bp=new Map();backPieces(it).forEach(q=>{const nm=q.place.replace(/ ÷ \d+$/,''),g=bp.get(nm)||{len:q.len,n:0};g.n++;bp.set(nm,g)});bp.forEach((g,nm)=>add('b'+nm,`ظهر ${nm} · ${g.len} cm`,g.n,`${nm} · ${g.len} cm`));
 backExtra(it).forEach((x,j)=>{const len=Math.round(num(x.len)),n=len>SHEET?Math.ceil(len/SHEET):1;add('x'+j,`ظهر منفصل · ${x.note?String(x.note):'قطعة '+(j+1)}`,Math.max(1,Math.round(num(x.n))||1)*n)});
 tbList(it).forEach((t,j)=>add('t'+j,(TBT[t.type]||'طاولة')+(tbModelName(t)?' · '+tbModelName(t):''),Math.max(1,+t.qty||1)));
 return rows}
/* decision of 11/12: curtain details as a small table (label · value, two pairs per row) */
function delivInfo(it){if(it.type!=='curtain')return[];const L=Math.min(3,+it.layers||1);return[['المكان',it.room||'—'],['الشكل',CSH[cshape(it)]],['المقاس',`${f1(cTotal(it)||0)} × ${f1(num(it.height))} cm`],['التركيب',`${it.mount==='rod'?'عمود':'سكة'} ${hwName(it)}`],['التقسيم',(()=>{const sp=cSplits(it).slice(0,L).map(x=>x==='2'?'قطعتان':'قطعة واحدة');return L===1?sp[0]:sp.map((x,j)=>(j===0?'الأمامية ':'ط'+(j+1)+' ')+x).join(' · ')})()],['الطبقات',L===1?'طبقة واحدة':L===2?'طبقتان':'3 طبقات']]}
function delivSub(it){return delivInfo(it).map(x=>x[1]).join(' · ')}
function delivList(o,idxs){return idxs.filter(i=>o.items[i]&&itStage(o,o.items[i])!=='canceled').map(i=>({t:itemName(o.items[i],i),sub:delivSub(o.items[i]),info:delivInfo(o.items[i]),rows:delivRows(o.items[i])})).filter(g=>g.rows.length)}
/* the PDF page: title, one heading per product, a row per piece with an empty square, then signatures */
function delivBlocks(o,idxs){const L=delivList(o,idxs);if(!L.length)return[];const B=[];
 B.push({h:40,draw:(P,pg,y)=>{pText(P,pg,'ورقة التوصيل '+(oNo(o)||''),PW/2,y-22,{size:17,bold:true,color:PC.g,align:'c'});pLine(pg,PMG,y-34,XR,y-34,PC.go,1.2)}},bGap(6));
 /* decision of 11/12: the client's name under the title */
 {const cn=dn(o.client||{});if(cn)B.push({h:24,draw:(P,pg,y)=>{const lb='الزبون: ';pText(P,pg,lb,XR,y-15,{size:12.5,color:PC.t,align:'r'});pText(P,pg,cn,XR-tW(lb,false,12.5),y-15,{size:13.5,bold:true,color:PC.t,align:'r'})}},bGap(4))}
 /* decision of 10/12: the pieces grouped by kind under small headings, in two columns, so the list and the signatures share a page */
 const ORD=['القماش','الحديد والتركيب','الخشب','الزوايا','المساند والبوكسات','الإسفنج','المخدات','الظهر','الطاولات',''],RH=18,HH=20,GP=8,CW=(PCW-18)/2,CAP=600;
 L.forEach(g=>{B.push(Object.assign(bHead(g.t),{keep:true}));if(g.info&&g.info.length){const R=Math.ceil(g.info.length/2),RHt=20,lw=PCW*.16,vw=PCW*.34;B.push({h:R*RHt+8,keep:true,draw:(P,pg,y)=>{for(let r=0;r<R;r++){const yy=y-r*RHt;[0,1].forEach(c=>{const it=g.info[r*2+c];if(!it)return;const x0=XR-c*(lw+vw);pRect(pg,x0-lw,yy-RHt,lw,RHt,{fill:'#F6F1E7',stroke:'#D9C9A8',lw:.6});pRect(pg,x0-lw-vw,yy-RHt,vw,RHt,{stroke:'#D9C9A8',lw:.6});pText(P,pg,it[0],x0-6,yy-14,{size:10.5,bold:true,color:PC.g,align:'r'});pText(P,pg,it[1],x0-lw-6,yy-14,{size:11,color:PC.t,align:'r'})})}}})}const S=ORD.map(k=>({k,rows:g.rows.filter(r=>(r.kind||'')===k)})).filter(x=>x.rows.length).map(x=>Object.assign(x,{h:(x.k?HH:0)+x.rows.length*RH+GP}));
  while(S.length){const tot=S.reduce((t,x)=>t+x.h,0),half=Math.min(CAP,Math.max(tot/2,S[0].h)),A=[],Bc=[];let ha=0,hb=0;
   while(S.length&&(ha+S[0].h<=half+RH||!A.length)&&ha+S[0].h<=CAP){ha+=S[0].h;A.push(S.shift())}
   while(S.length&&hb+S[0].h<=Math.max(CAP,S[0].h)&&(hb+S[0].h<=CAP||!Bc.length)){hb+=S[0].h;Bc.push(S.shift())}
   const h=Math.max(ha,hb)+4,col=(P,pg,y,x1,secs)=>{let yy=y;secs.forEach(sec=>{if(sec.k){pRect(pg,x1-CW,yy-HH+3,CW,HH-4,{fill:'#F4F1EA',r:3});pText(P,pg,sec.k,x1-6,yy-13,{size:10.5,bold:true,color:PC.m,align:'r'});yy-=HH}
     sec.rows.forEach(r=>{pRect(pg,x1-13,yy-14,11,11,{stroke:PC.t,lw:1});pText(P,pg,r.short||r.name,x1-19,yy-12,{size:11.5,color:PC.t,align:'r'});if(!r.noN)pText(P,pg,'العدد '+r.n,x1-CW,yy-12,{size:9.5,color:PC.m,align:'l'});pLine(pg,x1-CW,yy-RH+1,x1,yy-RH+1,PC.l,.4);yy-=RH});yy-=GP})};
   B.push({h,draw:(P,pg,y)=>{col(P,pg,y,XR,A);col(P,pg,y,XR-CW-18,Bc)}})}
  B.push(bGap(6))});
 B.push(bGap(10),{h:40,bottom:true,draw:(P,pg,y)=>{pText(P,pg,'المحمِّل: ........................',XR,y-20,{size:PFS.body,color:PC.t,align:'r'});pText(P,pg,'المستلم: ........................',PMG,y-20,{size:PFS.body,color:PC.t,align:'l'})}});
 return B}
/* in the app: the manager ticks each piece when it is loaded (o.loaded = {key:1}) */
function dtDeliv(o){if(o.status!=='saved')return'';const L=delivList(o,o.items.map((_,i)=>i));if(!L.length)return'';const ld=o.loaded||{},all=L.flatMap(g=>g.rows),on=all.filter(r=>ld[r.key]).length,can=CANW();
 return `<div class="side dlv"><h3>التحميل للتوصيل</h3><div class="srow" style="justify-content:space-between"><small>${on===all.length?'<b>تم تحميل جميع القطع</b>':'القطع المحمّلة'}</small><small><b>${on}</b> / ${all.length}</small></div>
 <div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="${all.length}" aria-valuenow="${on}"><i style="inline-size:${Math.round(on/all.length*100)}%"></i></div>
 ${L.map(g=>`<b class="dlvh">${esc(g.t)}</b>${g.sub?`<small class="note">${esc(g.sub)}</small>`:''}${g.rows.map(r=>`<button class="dlvr${ld[r.key]?' on':''}" ${can?`data-dlv="${o.id}|${esc(r.key)}"`:'disabled'} aria-pressed="${!!ld[r.key]}"><span class="dlvc"><i data-lucide="check"></i></span><span class="grow">${esc(r.name)}</span>${r.noN?'':`<small>× ${r.n}</small>`}</button>`).join('')}`).join('')}</div>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-dlv]');if(!b||!CANW())return;const s=b.dataset.dlv,i=s.indexOf('|'),o=orders.find(x=>x.id===s.slice(0,i));if(!o)return;const k=s.slice(i+1);o.loaded=Object.assign({},o.loaded);if(o.loaded[k])delete o.loaded[k];else o.loaded[k]=1;itSync(o);render()});
/* 26/12 (asked): the finishing sheet of a department, the last page of its own technical sheet: every piece with its count,
   a square to tick and a place for the counted number, then the worker's name, the date and the signature */
const FIN_N={carp:'النجارة',sew:'الخياطة',paint:'الصباغة'};
function finRows(it,dp){const S=[],add=(t,R)=>{R=R.filter(r=>r[1]>0);if(R.length)S.push([t,R])},cm=v=>f1(v)+' cm',grp=L=>{const m=new Map();L.forEach(x=>m.set(x,(m.get(x)||0)+1));return[...m]};
 if(it.type==='curtain'){if(dp!=='sew')return S;ensureC(it);const L=Math.min(3,+it.layers||1),R=[];for(let j=0;j<L;j++)R.push([`${layerName(j)}${it.fabrics[j]?' · '+it.fabrics[j]:''}`,cSplits(it)[j]==='2'?2:1]);if(it.hw==='hook')R.push(['مرابط الستارة',cSplits(it)[0]==='2'?2:1]);add(itemTitle(it),R);return S}
 if(it.type!=='salon')return S;const c=calc(it)||{},K=sidesOf(it).slice().sort(),CN=it.shape==='P'?[]:(cornersOf(it)||[]).map((_,j)=>it.corners[j]||{}),nT=t=>CN.filter(q=>q.type===t).length;
 const back=()=>{const B=grp(backPieces(it).map(q=>`ظهر|${f1(q.len)} × ${f1(num((it.back||{}).h))} cm`));add('الظهر',B)};
 if(dp==='sew'){if(sW(it))return S;add('الإسفنج',[...(it.shape==='X'?ODX.pcs(it).filter(p=>p.k==='f').map(p=>[`إسفنج ${p.nm}${p.rect?'':' · شكل خاص'}|${ODX.dimT(p)} cm`,1]):K).flatMap(k=>it.shape==='X'?[k]:k=>c[k]&&c[k].wood?c[k].segs.map(g=>[`إسفنج ${g.name}|${cm(g.len)}`,1]):[]),['إسفنج فرماجة',nT('tri')],['إسفنج الزاوية',nT('cushion')]]);
  add('المخدات الكبيرة',[...K.flatMap(k=>c[k]&&c[k].wood?c[k].segs.flatMap(g=>[[`مخدات ${g.name}|${f1(g.cs)} × ${CD_H} cm`,+g.cn||0],[`جانبية 28 · ${g.name}`,+g.sd||0]]):[]),['مخدات الزاوية',cdCorners(it).reduce((t,z)=>t+z.cush.length,0)]]);
  add('المخدات الصغيرة',grp(scList(it,c).map(q=>`${scNm(q.k,q.L).replace(/\|/g,' ')}|${scSz(q.k,q.L)[0]} × ${scSz(q.k,q.L)[1]} cm`)));back();return S}
 if(sF(it))return S;const IW=innerWood(it);if(it.shape==='X')add('الخشب'+(it.color?' · '+it.color:''),ODX.wood(it).map(w=>[(w.p.k==='f'?'خشب '+w.nm+(w.sp?' · شكل خاص':''):w.nm)+'|'+w.t+' cm',w.n]));
 add('الخشب'+(it.color?' · '+it.color:''),dp==='paint'?grp(K.flatMap(k=>(IW[k]||[]).map(g=>cm(g.len)))).map(([l,n])=>['خشب الجلسة|'+l,n]):K.flatMap(k=>(IW[k]||[]).map((g,j)=>[`خشب ${IW[k].length>1?k+'-'+(j+1):k}|${cm(g.len)}`,1])));
 const E=(endsOf(it)||[]).map(([k,p])=>k+p);add('الزوايا والمساند',[['بوكس مثلث',nT('tri')],['بوكس مربع',nT('table')],['خشب الزاوية',nT('cushion')],['مسند',E.filter(e=>eKind(it,e)==='arm').length+midItems(it).filter(z=>z.k==='arm').length],['بوكس',E.filter(e=>eKind(it,e)==='box').length+midItems(it).filter(z=>z.k==='box').length],['بوكس السارية',midItems(it).filter(z=>z.k==='col').length]]);
 back();add('الطاولات',tbList(it).map(t=>[(TBT[t.type]||'طاولة')+(tbDimsPdf(t)?'|'+tbDimsPdf(t):''),Math.max(1,+t.qty||1)]));return S}
function finHead(o,idxs,t){const nm=idxs.map(i=>itemName(o.items[i],i).replace(/^\d+\. /,'')).join(' · '),em=(o.client||{}).emirate||'';return[{h:64,keep:true,draw:(P,pg,y)=>{pText(P,pg,t,XR,y-20,{size:19,bold:true,color:'#111111',align:'r'});pText(P,pg,(oNo(o)?'طلبية '+oNo(o):''),PMG,y-20,{size:14,bold:true,color:'#111111',align:'l'});pText(P,pg,[dn(o.client||{}),nm,em].filter(Boolean).join(' · '),XR,y-41,{size:12.5,color:'#333333',align:'r'});pLine(pg,PMG,y-52,XR,y-52,'#111111',1.6)}}]}
function finBlocks(o,idxs,dp){const G=idxs.flatMap(i=>finRows(o.items[i],dp));if(!G.length)return[];const n=G.reduce((t,g)=>t+g[1].length,0),RH=Math.max(21,Math.min(31,(560-G.length*27)/n)),B=finHead(o,idxs,'إنهاء العمل · '+FIN_N[dp]),fs=Math.min(14,RH*.5),xN=PMG+168,xC=PMG+84,xT=PMG+22;
 G.forEach(([t,R],gi)=>{const it=[{h:27,keep:true,draw:(P,pg,y)=>{pRect(pg,PMG,y-24,PCW,22,{fill:'#111111'});pText(P,pg,t,XR-10,y-18,{size:13,bold:true,color:'#ffffff',align:'r'});const h={size:10.5,bold:true,color:'#ffffff',align:'c'};pText(P,pg,'العدد',xN,y-17,h);pText(P,pg,'المنجز',xC,y-17,h);pText(P,pg,'تم',xT,y-17,h)}}];
  R.forEach(([a,c])=>it.push({h:RH,draw:(P,pg,y)=>{const m=y-RH/2;{/* the size is written by itself, left to right, after the name */const[nm,dm]=String(a).split('|'),z={size:fs,bold:true,color:'#111111',align:'r'},q=nm?pText(P,pg,nm,XR-10,m-fs*.35,z):{w:-10};if(dm)pText(P,pg,dm,XR-10-((q&&q.w)||(nm?tW(nm,true,fs):-10))-(nm?10:-10),m-fs*.35,{...z,rtl:false})}pText(P,pg,String(c),xN,m-fs*.4,{size:fs+3,bold:true,color:'#111111',align:'c',rtl:false});pLine(pg,xC-20,m-7,xC+20,m-7,'#777777',.8);pRect(pg,xT-8,m-8,16,16,{stroke:'#111111',lw:1.4});pLine(pg,PMG,y-RH,XR,y-RH,'#c9c9c9',.6)}}));B.push(n<=22?{group:true,items:it}:it);if(Array.isArray(B[B.length-1]))B.push(...B.pop())});
 B.push(bGap(8),{h:44,bottom:true,draw:(P,pg,y)=>{pRect(pg,PMG,y-40,PCW,36,{stroke:'#111111',lw:1.4,r:6});const z={size:12,color:'#111111'};pText(P,pg,'اسم العامل: ..............................',XR-12,y-26,{...z,align:'r'});pText(P,pg,'التاريخ: ....................',PMG+PCW*.47,y-26,{...z,align:'c'});pText(P,pg,'التوقيع: ....................',PMG+12,y-26,{...z,align:'l'})}});
 return B}
