/* ---- department sheets (PDF09) ---- */
const SECS=[['salon','wplan','مخطط قياسات الخشب'],['salon','mplan','مخطط قياسات الإسفنج'],['salon','iplan','مخطط مقاسات تفصيل الخشب'],['salon','wtbl','جدول الخشب'],['salon','corners','الزوايا'],['salon','arms','المساند والبوكس'],['salon','back','الظهر'],['salon','mtbl','الإسفنج والمخدات'],['salon','ccut','تفصيل المخدات'],['salon','tables','طاولات الصالون'],
 ['curtain','cfront','رسم الستارة'],['curtain','cplan','منظر الستارة من الأعلى'],['curtain','cdims','المقاسات والتركيب'],['curtain','cfab','قماش كل طبقة'],
 ['common','notes','الملاحظات الكتابية'],['common','recs','الملاحظات الصوتية والفيديو'],['common','contact','بيانات التوصيل (الهاتف، الإمارة، الموقع)'],['common','qc','خانة «مطابق» وتوقيع المراجعة']];
const TPLS={all:['wplan','mplan','iplan','wtbl','corners','arms','back','mtbl','ccut','tables','cfront','cplan','cdims','cfab','notes','recs'],
 carp:['wplan','iplan','wtbl','corners','arms','back','tables','notes','recs'],sew:['mplan','corners','back','mtbl','ccut','cfront','cplan','cdims','cfab','notes','recs'],paint:['wplan','wtbl','arms','tables','notes','recs'],
 qc:['wplan','mplan','iplan','wtbl','corners','arms','back','mtbl','ccut','tables','cfront','cplan','cdims','cfab','notes','recs','qc'],deliv:['wplan','mtbl','tables','cfront','cplan','cdims','contact','notes','recs']};
const TPLN={all:'الورقة الكاملة',carp:'النجارة',sew:'الخياطة',paint:'الصبغ',qc:'معاينة الجودة',deliv:'التوصيل والتركيب'};
const tplGuess=name=>/نجار/.test(name)?'carp':/خياط/.test(name)?'sew':/صبغ|صباغ|دهان|طلاء/.test(name)?'paint':/جود|معاين|مراقب/.test(name)?'qc':/توصيل|تركيب/.test(name)?'deliv':'all';
function deptOf(aud){if(!aud||aud==='all')return null;if(aud.startsWith('d:'))return staff.depts.find(d=>'d:'+d.id===aud)||null;const w=staff.workers.find(x=>'w:'+x.id===aud);return w&&w.dept?staff.depts.find(d=>d.id===w.dept)||null:null}
/* decision of 10/12: one general sheet for every department (no contact data, no QC box) */
/* 26/12 (asked, instead of the one general sheet of 10/12): each worker gets the sheet of his own department, with its finishing page last; the manager has the complete one and
   can open any of the three. OVS says which parts the drawing leaves out; it is set for one sheet at a time (makeSheet) */
const OVS={},DP_S={carp:['wplan','iplan','arms','corners','back','tables','notes','recs'],sew:['mplan','corners','back','ccut','cfront','cplan','cdims','cfab','notes','recs'],paint:['wplan','arms','tables','notes','recs']},DP_N={carp:'النجارة',sew:'الخياطة',paint:'الصباغة'};
const audDp=aud=>{const a=String(aud||'');if(DP_S[a.slice(3)]&&a.startsWith('dp:'))return a.slice(3);const w=a.startsWith('w:')&&(staff.workers||[]).find(x=>x.id===a.slice(2)),d=a.startsWith('d:')?a.slice(2):w?w.dept:'',g=d?tplGuess(dName(d)||''):'';return DP_S[g]?g:''};
const ovsSet=dp=>{for(const k in OVS)delete OVS[k];if(!dp)return;OVS.dept=dp;if(dp!=='carp')OVS.nofront=1;if(dp==='sew')OVS.nocolor=1};
function secsFor(aud){const g=audDp(aud);return g?DP_S[g]:TPLS.all}
/* ---- sheet content per product (same data & calculations as the on-screen review) ---- */
function prodBlocks(o,i,aud,sh,secs){const it=o.items[i];/* 24/12: wood only / foam only */if(sW(it))secs=secs.filter(k=>!['mplan','mtbl','ccut','tables'].includes(k));if(sF(it))secs=secs.filter(k=>!['wplan','iplan','wtbl','arms','back','tables'].includes(k));const on=k=>secs.includes(k),qc=on('qc'),B=[],cm=v=>f1(v)+'‎ cm';
 const T=(title,cols,head,rows)=>{if(!rows.length)return;if(qc){const k=.12,sc=(1-k);cols=[...cols.map(c=>c*sc),k];head=head?[...head,'مطابق']:null;rows=rows.map(r=>[...r,{box:true}])}const bl=tblBlocks(title,cols,head,rows);B.push(rows.length<=5?{group:true,float:true,items:bl}:bl,bGap(10));if(Array.isArray(B[B.length-2]))B.splice(B.length-2,1,...B[B.length-2])};
 if(it.type==='salon'){if(!SHAPES[it.shape]||!sidesOf(it).some(k=>num(it.wood[k])))return null;const c=calc(it);
  const dg=[];if(on('wplan'))dg.push({cap:'قياسات الخشب',w:360,h:290,mk:()=>planSvgEl(it,'plan')});if(on('mplan'))dg.push({cap:'قياسات الإسفنج',w:360,h:290,mk:()=>planSvgEl(it,'mat')});if(on('iplan'))dg.push({cap:'مقاسات تفصيل الخشب',w:360,h:290,mk:()=>planSvgEl(it,'inner')});
  /* PDF19: wood, foam, inner wood — one per row, each with its own table */
  const woodRows=()=>sidesOf(it).map(k=>[k,num(it.wood[k])?cm(woodEff(it,k)):'ناقص']);
  /* decision of 10/12: a corner cushion is not a foam piece — it is added to the cushions line of its side (the piece nearest the corner) */
  const ccNote=(k,j,n)=>(c[k].ccush||[]).filter(g=>(g.a<1?0:n-1)===j).map(g=>' + مخدة زاوية '+cm(g.len)).join('');
  const matRows=()=>sidesOf(it).flatMap(k=>c[k].wood?c[k].segs.map((g,j,A)=>[g.name,cm(g.len),(g.cn?'المخدات: '+g.cn+' × '+cm(g.cs)+(g.sd?' + '+(g.sd>1?'2 × ':'')+'جانبية 28':''):'')+ccNote(k,j,A.length)]):[[k,'—']]);
  const OX=it.shape==='X',oxCard=(p,wd)=>[p.k==='f'?p.nm:ODX.kind(p),[[p.rect||p.k==='b'?'القياس':'من',wd&&wd.n>1?rndH(p.a/wd.n)+' × '+f1(p.b)+'‎ cm':ODX.dimT(p)+'‎ cm',1],...(wd&&wd.n>1?[['العدد',String(wd.n),1]]:[]),...(p.rect||p.k==='b'?[]:[['الشكل','خاص',0]])]];
  const innRows=()=>{if(OX)return ODX.wood(it).map(w=>oxCard(w.p,w));const IW=innerWood(it);return sidesOf(it).flatMap(k=>(IW[k]||[]).length?IW[k].map((g,j)=>[IW[k].length>1?k+'-'+(j+1):k,cm(g.len)]):[[k,'—']])};
  /* decision of 08/12: round and polygon salons — one page per diagram */
  const own=it.shape==='R'||it.shape==='P',BRK={brk:true};
  /* decision of 10/12: the wood plan alone — its lengths on the drawing, no side letters, no table, no wall − back lines */
  if(on('wplan'))B.push(...(own?[BRK]:[]),bPlanSec('قياسات الصالة',()=>planSvgEl(it,'plan'),[],'العرض '+cm(num(it.depth)||75),true),bGap(12));
  /* decision of 10/12: each of these diagrams on its own page, as large as the page allows */
  const PLP=[];
  if(on('iplan'))PLP.push(BRK,bPlanPage('مقاسات تفصيل الخشب',()=>planSvgEl(it,'inner'),innRows(),OX),BRK);
  /* decision of 18/12: the foam cards in the same «سطور معنونة» shape as the back cards, up to 4 in a row */
  const matCards=()=>sidesOf(it).flatMap(k=>c[k].wood?c[k].segs.map((g,j,A)=>{const L=[['الطول',cm(g.len),1]];if(g.cn)L.push(['المخدات',g.cn+' × '+cm(g.cs),1]);if(g.sd)L.push(['جانبية',(g.sd>1?'2 × ':'')+cm(SIDEC),0]);(c[k].ccush||[]).filter(q=>(q.a<1?0:A.length-1)===j).forEach(q=>L.push(['مخدة زاوية',cm(q.len),0]));return[g.name,L]}):[[k,[['الطول','—',1]]]]);
  if(on('mplan'))PLP.push(BRK,bPlanPage('قياسات الإسفنج',()=>planSvgEl(it,'mat'),(OX?ODX.pcs(it).filter(p=>p.k==='f').map(p=>oxCard(p)):matCards().sort((p,q)=>String(p[0]).localeCompare(String(q[0]),'en',{numeric:true}))),true),BRK);
  /* 30/12: the pieces that are not rectangles, each one alone with the length of its sides */
  if(OX&&(on('mplan')||on('iplan'))){const SP=ODX.pcs(it).filter(p=>!p.rect&&p.k!=='b');if(SP.length){PLP.push(bHead(on('mplan')&&on('iplan')?'القطع الخاصة: الإسفنج والخشب تحته':on('iplan')?'قطع الخشب الخاصة':'قطع الإسفنج الخاصة'));for(let i=0;i<SP.length;i+=2)PLP.push(bDiag(SP.slice(i,i+2).map(p=>({cap:(p.k==='f'?'القطعة '+p.nm:'خشب الخلف')+' · من '+ODX.dimT(p)+' cm',w:300,h:270,mk:()=>planStrEl(ODX.pieceSVG(p,300,270,p.k==='w'),'crn')})),2),bGap(6));PLP.push(BRK)}}
  if(on('wplan')||on('iplan')){const L=on('wplan')?[]:[['عرض الخشب:',cm(num(it.depth)||75)]];if(isLF(it))L.push(['الفتحة بين الجهتين:',num(it.wood.gap)?cm(num(it.wood.gap)):'ناقص']);if(it.shape==='R')L.push(['المدخل · القطر:',cm(rGeo(it).c)+' · '+cm(rGeo(it).D)]);if(it.shape==='P')L.push(['القطع المائل:',f1(180/pN(it))+'° · '+cm((num(it.depth)||75)*Math.tan(Math.PI/pN(it)))]);if(L.length)B.push(Object.assign(bWoodBox(L),{float:true}),bGap(8))}
  /* 19/12 (asked): the wooden front for the carpenter — its height and its distance from the floor; only what is written in the order
     (an order from before has neither until it is edited, so no number is printed that nobody entered) */
  if(!OVS.nofront&&(it.front!=null||it.fgap!=null)&&['wplan','iplan','wtbl'].some(on))B.push(Object.assign(bWoodBox([['ارتفاع واجهة الخشب:',cm(num(it.front??FRONT_H))],['ارتفاع الواجهة عن الأرض:',cm(num(it.fgap??FRONT_GAP))]]),{float:true}),bGap(8));
  /* decision of 10/12: no colour legend */
  /* decision of 08/12: one wood colour for every wooden piece */
  /* decision of 10/12: the wood colour as a clear item — label and colour side by side in a tinted row, colour in large type */
  if(it.color&&!OVS.nocolor&&(OVS.color||['wplan','wtbl','corners','arms','tables'].some(on))){const col=String(it.color),h=44;B.push({group:true,float:true,items:[bHead('لون الخشب'),{h,draw:(P,pg,y)=>{pRect(pg,PMG,y-h+2,PCW,h-6,{fill:'#F6F1E7',stroke:'#E9E0CF',lw:.6,r:7});
   const r=pText(P,pg,'لون كل القطع الخشبية',XR-12,y-27,{size:PFS.body,color:PC.t,align:'r'});pText(P,pg,col,XR-12-r.w-20,y-29,{size:21,bold:true,color:PC.t,align:'r'})}}]},bGap(10))}
  if(on('wtbl')&&!on('wplan')){const rows=sidesOf(it).map(k=>[k,num(it.wood[k])?cm(woodEff(it,k)):'ناقص']);rows.push(['عرض الخشب',cm(num(it.depth))]);if(isLF(it))rows.push(['الفتحة بين الجهتين',num(it.wood.gap)?cm(num(it.wood.gap)):'ناقص']);if(it.shape==='R')rows.push(['عرض المدخل · القطر',cm(rGeo(it).c)+' · '+cm(rGeo(it).D)]);if(it.shape==='P')rows.push(['القطع المائل في الأطراف المتصلة',f1(180/pN(it))+'° · ينقص من الأمام '+cm((num(it.depth)||75)*Math.tan(Math.PI/pN(it)))]);T('الخشب',[.5,.5],['الضلع','الطول'],rows)}
  if(OVS.front)B.push(Object.assign(bWoodBox([['ارتفاع واجهة الخشب:',cm(num(it.front??FRONT_H))],['ارتفاع الواجهة عن الأرض:',cm(num(it.fgap??FRONT_GAP))]]),{float:true}));
  if(OVS.pieces){const R=[],m=new Map();const IW=innerWood(it);sidesOf(it).forEach(k=>(IW[k]||[]).forEach(g=>m.set(g.len,(m.get(g.len)||0)+1)));if(OX)ODX.wood(it).forEach(w=>R.push([w.p.k==='f'?'خشب '+w.nm+(w.sp?' · شكل خاص':''):w.nm,w.t+' cm','1',{box:true}]));[...m].sort((a,b)=>b[0]-a[0]).forEach(([l,n])=>R.push(['خشب الجلسة',cm(l),String(n),{box:true}]));
   const tri=(cornersOf(it)||[]).map((_,j)=>it.corners[j]).filter(q=>q.type==='tri').length;if(tri)R.push(['بوكس مثلث','—',String(tri),{box:true}]);const ar=(endsOf(it)||[]).filter(([k,p])=>eKind(it,k+p)==='arm'),bx=(endsOf(it)||[]).filter(([k,p])=>eKind(it,k+p)==='box');if(ar.length)R.push(['مسند','—',String(ar.length),{box:true}]);if(bx.length)R.push(['بوكس','—',String(bx.length),{box:true}]);
   tbList(it).forEach(t=>R.push([TBT[t.type]||'طاولة',tbDimsPdf(t)||'—',String(t.qty||1),{box:true}]));T('القطع المطلوب صباغتها',[.38,.34,.14,.14],['القطعة','القياس','العدد','تم'],R)}
  /* page 1 */
  B.push(...PLP);
  /* decision of 10/12: the back plan and its pieces come before the corners and the arms */
  /* decision of 10/12: the back, for carpentry and sewing (departments set up earlier get it with their inner-wood or foam plan) */
  /* back pieces (10/12): drawn as rectangles to real scale (identical ones grouped ×N), then one line per size with its count */
  if(on('back')||on('iplan')||on('mplan')){const bk=it.back||{},h=num(bk.h),t=num(bk.t),grp=L=>{const m=new Map();L.forEach(x=>{const key=[x.len,x.h,x.t].join('|');const g=m.get(key)||{len:x.len,h:x.h,t:x.t,n:0,pl:[]};g.n+=x.n||1;if(x.place&&!g.pl.includes(x.place))g.pl.push(x.place);m.set(key,g)});return[...m.values()].sort((a,b)=>b.len-a.len)};
   const sec=(title,G)=>{if(!G.length)return;const bl=tblBlocks('',[.22,.18,.14,.12,.34],['الطول','الارتفاع','السمك','العدد','المكان'],G.map(g=>[g.len?cm(g.len):'ناقص',g.h?cm(g.h):'ناقص',g.t?cm(g.t):'—',String(g.n),g.pl.join(' · ')]));B.push({group:true,items:[bHead(title),bGap(4),bBackDraw(G),bGap(6),...bl]},bGap(10))};
   /* decision of 18/12: one back page — the plan, and under it a card per size (length × height, thickness, count, place); no separate «قطع الظهر» page or table */
   const BG=grp(backPieces(it).map(x=>({len:x.len,h,t:x.t||t,place:x.place.replace(/ ÷ \d+$/,'')})));
   if(BG.length)B.push(BRK,bPlanPage('قطع الظهر',()=>planSvgEl(it,'bpieces'),BG.slice().sort((x,y)=>String(x.pl[0]).localeCompare(String(y.pl[0]),'en',{numeric:true})).map(g=>[g.pl.join(' · '),[['الطول',g.len?cm(g.len):'؟',1],['الارتفاع',g.h?cm(g.h):'؟',0],['السمك',g.t?cm(g.t):'—',0],['العدد',String(g.n),1]]]),true),bGap(10));
   sec('قطع ظهر منفصلة',grp(backExtra(it).flatMap((x,j)=>{const len=Math.round(num(x.len)),n=len>SHEET?Math.ceil(len/SHEET):1,c=Math.max(1,Math.round(num(x.n))||1);return[{len:len?Math.round(len/n):0,h:Math.round(num(x.h)),t:num(x.t)||t,n:c*n,place:(x.note?String(x.note):'قطعة '+(j+1))+(n>1?' ÷ '+n:'')}]})))}
  /* decision of 10/12: no arms/box table — the arms and boxes page (plan, circles, cards) carries it */
  const icons=(title,cells,per=2)=>{if(!cells.length)return;B.push(bHead(title));for(let k=0;k<cells.length;k+=per)B.push(bDiag(cells.slice(k,k+per),per),bGap(6))};
  /* decision of 10/12: left/right by the place in the plan; a right-side drawing is mirrored; arms and boxes at half size */
  const FR=frames(it),midX=isLF(it)?FR.L('C')+(num(it.wood.gap)||120)/2:(FR.W||0)/2,sideAt=(k,pos)=>{const f=FR.F[k];if(!f||f.arc)return 'r';const x=f.o[0]+f.u[0]*pos;return x>midX+1?'r':x<midX-1?'l':(f.u[0]>0?(pos?'r':'l'):(pos?'l':'r'))},LR={r:'يمين',l:'يسار'};
  const BL={blank:true,w:1,h:1},lrRows=(R,L,half)=>{const rows=[];for(let k=0;k<Math.max(R.length,L.length);k+=half){const rr=R.slice(k,k+half),ll=L.slice(k,k+half);while(rr.length<half)rr.push(BL);while(ll.length<half)ll.unshift(BL);let row=rr.concat(ll);if(MIR())row=row.reverse();if(row.some(x=>!x.blank))rows.push(row)}return rows};
  /* decision of 11/12: a polygon salon has no corners — no corners page */
  let CRN=null;const cs=it.shape==='P'?[]:cornersOf(it)||[];if(on('corners')&&cs.length){const R=[],Lf=[];cs.forEach(([p,n],j)=>{const cn=it.corners[j],sd=sideAt(p,FR.L(p)),cap=`الزاوية ${j+1} (${p}-${n}) · ${ctN(it,cn.type)} · ${LR[sd]}`;let cell;
    if(cn.type==='pass'){const ov=cn.over||n,st=ov===n?p:n;cell={cap,w:300,h:270,mk:()=>planStrEl(passPlanSVG(it,j,300,270),'crn')}}
    else if(cn.type!=='tri'&&cn.type!=='cushion')cell={cap,text:cn.type==='poly'?String(f1(num(cn.a))):cm(num(cn.a))+' × '+cm(num(cn.b))};
    else{const g=triGeom(num(cn.a),num(it.depth)||75);if(!g.ok)return;cell={cap,w:300,h:270,mk:()=>planStrEl(svTri(it,triSVG(g.S,g.d,300,270,cn.type==='cushion',sd==='r',true)),'crn')}}
    (sd==='r'?R:Lf).push(cell)});
   /* decision of 10/12: all the corners together on one page (the section moves to the next page rather than being split) */
   /* decision of 18/12: the corners go on the page of the arms and boxes (one row under them); alone only when there is no such page */
   CRN={R,Lf,alone:()=>{const rows=lrRows(R,Lf,1);if(rows.length){const items=[bHead('الزوايا')];rows.forEach(row=>items.push(bDiag(row,2),bGap(6)));items.push(bGap(4));B.push({group:true,items})}},
    foot:()=>{let row=R.concat(Lf);const n=Math.max(3,row.length);while(row.length<n)row.push(BL);if(MIR())row=row.reverse();const hd=bHead('الزوايا'),dg=bDiag(row,n);return{h:hd.h+dg.h,draw:(P,pg,y)=>{hd.draw(P,pg,y);dg.draw(P,pg,y-hd.h)}}}}}
  /* decision of 10/12: arms and boxes on the seating plan — a circle on each piece, an arrow to its card (picture, kind, width), no place names;
     the arm shape is shown by its picture only; a box says with or without a drawer (10/12) */
  if(on('arms')){const I=[];(endsOf(it)||[]).forEach(([k,p])=>{const e=k+p,t=eKind(it,e),dc=eDecor(it,e),L=FR.L(k);
    /* decision of 10/12: the decoration space gets its own card: length × seat width */
    if(dc&&t==='none'){I.push({k,p:p==='s'?dc/2:L-dc/2,span:dc,decor:true,name:'قطعة ديكور',w:cm(dc)+' × '+cm(num(it.depth)||75)});return}
    if(t==='none')return;const w=num(it.ends[e])||num(settings[t==='box'?'box':'arm'])||10,pp=dc?(p==='s'?(dc+w)/2:L-(dc+w)/2):(p==='s'?w/2:L-w/2),ws=dc?f1(dc)+' + '+cm(w):cm(w),pre=dc?'قطعة ديكور + ':'';
    /* decision of 10/12: a decoration piece with an armrest/box is one card with one combined icon (one circle on the plan) */
    /* decision of 17/12: «68 + 8» confused the workers — the card gives each piece its own coloured row: ديكور (teal) and مسند/بوكس (amber) */
    if(t==='arm'){const shp=(it.eshape||{})[e];I.push({k,p:pp,ph:(dc&&decPh(shp))||armPh(shp)||tbPh(abModel(shp)),name:pre+'مسند',w:ws,dc:dc?cm(dc):0,aw:cm(w),an:'مسند'+(num((it.mh||{})[shp])?' · العلو '+f1(num(it.mh[shp])):''),span:dc?dc+w:0,warn:'لم يتم اختيار شكل المسند'});return}
    const bs=(it.bstyle||{})[e];I.push({k,p:pp,ph:(dc&&decPh(bs))||boxPh(bs)||tbPh(abModel(bs)),name:pre+'بوكس'+abDr(bs),w:ws,dc:dc?cm(dc):0,aw:cm(w),an:'بوكس'+abDr(bs),span:dc?dc+w:0,warn:'لم يتم اختيار نوع البوكس'})});
   sidesOf(it).forEach(k=>(c[k].boxes||[]).forEach(([x,y],j)=>{const bm=((it.mids||{})[k]||[])[j]||{},bs=bm.style;
    /* 31/12: a decoration in the middle is one card with its armrest or box, the box of a column gives its three sizes and the cut of the wood */
    if(bm.t==='dec'){const n=midN(bm),aw=n?(y-x-num(bm.w||60))/n:0,bx=bm.ar==='box',wh=n===2?' ×2':bm.sd==='e'?' يمين':' يسار';if(!n)I.push({k,p:(x+y)/2,span:y-x,decor:true,name:'قطعة ديكور',w:cm(y-x)+' × '+cm(num(it.depth)||75)});else I.push({mid:1,k,p:(x+y)/2,ph:decPh(bs)||(bx?boxPh(bs):armPh(bs))||tbPh(abModel(bs)),name:'قطعة ديكور + '+(bx?'بوكس':'مسند'),w:'',dc:cm(num(bm.w)||60),aw:cm(aw),an:(bx?'بوكس':'مسند')+wh+(bx?abDr(bs):''),span:y-x,warn:bx?'لم يتم اختيار نوع البوكس':'لم يتم اختيار شكل المسند'});return}
    if(bm.t==='col'){I.push({k,p:(x+y)/2,ph:boxPh(bs)||tbPh(abModel(bs)),mid:1,name:'بوكس السارية',w:`${f1(y-x)} × ${f1(colD(it,k,bm))} × ${f1(num(bm.h)||45)}`,nt:[abDr(bs).replace(' · ',''),colWd(it,k,bm)].filter(Boolean).join(' · '),warn:'لم يتم اختيار نوع البوكس'});return}
    I.push({k,p:(x+y)/2,ph:boxPh(bs)||tbPh(abModel(bs)),name:'بوكس'+abDr(bs),w:cm(y-x),warn:'لم يتم اختيار نوع البوكس'})}));
   if(I.length&&!FR.F[sidesOf(it)[0]].arc){B.push(BRK,bArmsPage(CRN?'المساند والبوكس والزوايا':'المساند والبوكس',()=>planSvgEl(it,'armsmap',I),I,CRN&&CRN.foot()));CRN=null}}
  if(CRN)CRN.alone();
  if(on('mtbl')&&!on('mplan'))T('الإسفنج والمخدات',[.3,.32,.38],['الضلع','الإسفنج','المخدات'],sidesOf(it).flatMap(k=>c[k].wood?c[k].segs.map((g,j,A)=>[g.name,cm(g.len),(g.cn?g.cn+' × '+cm(g.cs)+(g.sd?' + '+(g.sd>1?'2 × ':'')+'جانبية 28':''):'لم تُحدَّد')+ccNote(k,j,A.length)]):[[k,'—','—']]))
  /* decision of 08/12: tables belong to the salon (departments set up earlier get them with «المساند والبوكس») */
  /* 19/12: every table in a card of its own — black head (type, × count), its picture or drawing with the sizes, then its
     own details as titled lines (an empty one is left out); two cards in a row. No shared table any more. */
  if((on('tables')||on('arms'))&&tbList(it).length){const L=tbList(it),gap=12,cw=(PCW-gap)/2,PH=178,LH=16,HH=26;
   const cards=L.map((t,j)=>{const m=tbModelOf(t),ph=tbPh(m),lines=[];const add=(k,v,ltr)=>{v=String(v||'').trim();if(!v)return;tWrap(v,true,PFS.body,cw-78).forEach((l,q)=>lines.push([q?'':k,l,ltr]))};
    add('الموديل',tbModelName(t));if(tbN(t)>1)add('المقاسات',tbSetTxt(t));add('الخامة',m&&m.mat);add('السطح',m&&m.top);
    add('ملاحظة',[m&&m.note,num(t.cut)?'قص الزوايا '+f1(num(t.cut))+' cm':'',t.note,t.img?'صورة في التطبيق':''].filter(Boolean).join(' · '));
    return{t,ph,lines,name:(j+1)+'. '+(TBT[t.type]||'طاولة'),qty:+t.qty||1,h:HH+PH+8+lines.length*LH+(lines.length?8:0)}});
   B.push(bHead('طاولات الصالون'));
   for(let k=0;k<cards.length;k+=2){const R=cards.slice(k,k+2),h=Math.max(...R.map(c=>c.h));
    B.push({h:h+10,diag:true,draw:(P,pg,y)=>{R.forEach((c,i)=>{const x1=XR-i*(cw+gap),x0=x1-cw,top=y-2;
     pRect(pg,x0,top-HH,cw,HH,{fill:'#111111'});pText(P,pg,c.name,x1-8,top-18,{size:PFS.body+1.5,bold:true,color:'#ffffff',align:'r'});
     {const q='× '+c.qty,qw=Math.max(34,tW(q,true,PFS.body+1)+14);pRect(pg,x0+6,top-HH+5,qw,HH-10,{fill:'#ffffff',r:3});pText(P,pg,q,x0+6+qw/2,top-18,{size:PFS.body+1,bold:true,color:'#111111',align:'c',rtl:false})}
     const pt=top-HH-4;
     if(c.ph){P.photos=P.photos||[];let n=P.photos.indexOf(c.ph);if(n<0){P.photos.push(c.ph);n=P.photos.length-1}const sub=tbN(c.t)>1?'':tbDimsPdf(c.t),z=Math.min(cw-16,PH-(sub?26:8)),ix=(x0+x1)/2-z/2,xx=MIR()?PW-ix-z:ix;pg.ops.push(`q ${nf(z)} 0 0 ${nf(z)} ${nf(xx)} ${nf(pt-z)} cm /Ph${n} Do Q\n`);if(sub)pText(P,pg,sub,(x0+x1)/2,pt-PH+8,{size:PFS.body+1,bold:true,color:'#111111',align:'c',rtl:false})}
     else{const mm=strSvgEl(tableIconSVG(c.t,260,220,true));try{svgDraw(P,pg,mm.sv,x0+6,pt,cw-12,PH-8)}finally{mm.done()}}
     let ly=pt-PH;if(c.lines.length)pLine(pg,x0,ly,x1,ly,'#111111',.8);
     c.lines.forEach(([kk,v,ltr],q)=>{const yy=ly-14-q*LH;if(kk)pText(P,pg,kk,x1-8,yy,{size:PFS.body,color:'#555555',align:'r'});pText(P,pg,v,x1-70,yy,Object.assign({size:PFS.body,bold:true,color:'#111111',align:'r'},ltr?{rtl:false}:{}))});
     pRect(pg,x0,top-c.h,cw,c.h,{stroke:'#111111',lw:1.2})})}},bGap(4))}}
 /* 16/12: «تفصيل المخدات» on its own page: the models once with the count of each size, the cut pieces, the lanes on the fabric */
  if(on('ccut'))cdSheet(it,c,T,B)}
 else if(it.type==='curtain'){ensureC(it);if(!cTotal(it)&&!num(it.height))return null;const n=Math.min(3,+it.layers||1);
  /* decision of 11/12: width and height in two large boxes above the drawing; each layer's fabric beside its drawing */
  if(on('cfront')){const bx=(P,pg,x,y,w,lb,v)=>{pRect(pg,x,y-36,w,34,{fill:'#F6F1E7',stroke:'#D9C9A8',lw:1,r:5});pText(P,pg,lb,x+w-10,y-23,{size:11.5,bold:true,color:PC.g,align:'r'});pText(P,pg,v,x+10,y-28,{size:22,bold:true,color:PC.t,align:'l',rtl:false})},hw=(PCW-12)/2;
   B.push({h:40,keep:true,draw:(P,pg,y)=>{bx(P,pg,XR-hw,y,hw,cshape(it)==='R'?'طول القوس':'العرض',cTotal(it)?f1(cTotal(it))+' cm':'—');bx(P,pg,PMG,y,hw,'الطول',num(it.height)?f1(num(it.height))+' cm':'—')}});
   B.push(bDiag([{cap:'رسم الستارة',w:700,h:curtainLayersH(it),mk:()=>strSvgEl(curtainLayersSVG(it,700))}],1),bGap(8))}
  if(on('cplan')&&cshape(it)!=='I')B.push(bDiag([{cap:'منظر من الأعلى',w:600,h:300,mk:()=>strSvgEl(cPlanSVG(it,600,300))}],1),bGap(8));
  if(on('cdims')){const rows=[['المكان',it.room||'—'],['الشكل',CSH[cshape(it)]+(cshape(it)==='P'?' · '+cpn(it)+' أجزاء':'')],...cSegs(it).map(k=>[cshape(it)==='R'?'طول القوس':'الجزء '+k,num((it.cs||{})[k])?cm(num(it.cs[k])):'ناقص'])];
/* decision of 11/12: width, height and layer count are in the boxes and the drawing — not repeated here */
   rows.push(['التركيب',it.mount==='rod'?'عمود':'سكة'],['نوع الحديد',hwName(it)]);
   /* decision of 11/12: the details in two columns (label · value · label · value) to use the page */
   const R2=[];for(let i=0;i<rows.length;i+=2)R2.push([rows[i][0],rows[i][1],rows[i+1]?rows[i+1][0]:'',rows[i+1]?rows[i+1][1]:'']);T('المقاسات والتركيب',[.2,.3,.2,.3],null,R2)}
  if(on('cfab')&&!on('cfront'))T('قماش كل طبقة',[.42,.58],null,Array.from({length:n},(_,j)=>[{t:layerName(j),swatch:PMAP[LCOL[j]]||LCOL[j]},it.fabrics[j]||'لم يُحدَّد']))}
 else return null;
 if(on('contact')){const c=o.client||{},full=clients.find(x=>x.id===o.clientId)||{},ph=[c.phone||full.phone,full.phone2].filter(Boolean),map=/^https:\/\//.test(full.map||'')?full.map:'';
  const rows=[['الزبون',dn(c)],['الهاتف',{t:ph.join(' · ')||'—'}],['الإمارة',c.emirate||full.emirate||'—']];if(map)rows.push(['الموقع',{t:'فتح الموقع على الخريطة',link:map,c:PC.g,b:true}]);T('بيانات التوصيل',[.36,.64],null,rows)}
 if(OVS.force)B.push(bGap(2));if(!B.length)return null;
 if(on('notes')&&it.note){const ns=[bHead('ملاحظات'),...bPara(it.note)];if(ns.reduce((t,x)=>t+x.h,0)<260)B.push({group:true,float:true,items:ns},bGap(10));else B.push(...ns,bGap(10))}
 if(on('recs')){const g=recBlocks(o,i,aud,sh);if(g)B.push(g)}
 if(qc)B.push(bGap(14),{h:40,draw:(P,pg,y)=>{pText(P,pg,'تمت المراجعة بواسطة: ....................................',XR,y-16,{size:PFS.body,align:'r'});pText(P,pg,'التاريخ: ....................',PMG+150,y-16,{size:PFS.body,align:'r'})}});
 while(B.length&&B[B.length-1].gap)B.pop();return B}
/* recordings section (PDF07): flows right after the sheet, moves to the next page if it does not fit */
function recBlocks(o,i,aud,sh){const it=o.items[i],{mine,gen}=shareRecs(o,it,aud),all=[...mine,...gen];if(!all.length)return null;
 const au=all.filter(m=>m.kind==='audio'),vi=all.filter(m=>m.kind!=='audio'),tot=all.reduce((t,m)=>t+(m.dur||0),0),base=wLink(sh);
 const rows=all.map((m,n)=>{const ok=sh&&mDone(m);return[m.kind==='audio'?'صوت':'فيديو',{t:m.title||(m.kind==='audio'?'ملاحظة صوتية':'فيديو'),b:true,sub:gen.includes(m)?'ملاحظة عامة للطلبية':''},{t:fmtDur(m.dur),size:PFS.body},ok?{t:m.kind==='audio'?'اضغط للاستماع':'اضغط للمشاهدة',link:base+'-r'+n,c:PC.g,b:true}:{t:sh?'لم تكتمل المزامنة':'بدون رابط (غير متصل)',c:'#a85a0c',size:PFS.sm}]});
 const items=[bGap(6),bHead('الملاحظات الصوتية والفيديو'),...bPara(`ملاحظات صوتية: ${au.length} · مقاطع فيديو: ${vi.length} · المدة الإجمالية: ${fmtDur(tot)}`,{size:PFS.sm,c:PC.m}),...tblBlocks('',[.13,.47,.13,.27],['النوع','العنوان','المدة','الرابط'],rows).map(b=>(b.tbl&&(b.tbl.title='الملاحظات الصوتية والفيديو'),b))];
 items[1].keep=true;if(sh)items.push(bGap(8),bLinkBox(base,sh.code));return{group:true,float:items.reduce((t,x)=>t+(x.gap!=null?x.gap:x.h),0)<300,items}}
