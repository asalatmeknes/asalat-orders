/* ======================================================================
   Cushion designs (decisions of 16/12).
   A cushion (مخدة) = a face and a back. Fabrics: A = main design, B = second design, C = plain.
   The face is one fabric (A, B or C) or 2–3 vertical pieces mixing a design with C.
   Height 58 net = 60 cut (1 cm top, 1 cm bottom); 1 cm on every edge that meets another piece (cut length = net + 2).
   The middle piece of «ديزاين في الوسط» is 30 net by default (cut 32); half centimetres stay as they are.
   Settings: settings.cdes = [{id,c,n,t,f,mid,hid,own}] (until edited, the nine models م1–م9 below are used).
   Order (salon): it.cdes = {all:id, ov:{'<foam key>:<i>':id}, lib:{id:copy}} — lib keeps a copy of each model used,
   so editing a model in Settings never changes a recorded order; it.cfab = {A,B,C} supplier numbers; it.cfw = fabric width (140).
   Cutting: the 60 cm height lies across the fabric width, the length along the roll, every piece in the same direction;
   pieces of one fabric are shared between floor(width / 60) lanes; the rest of the width (20 cm on 140) is kept, not waste.
   ====================================================================== */
const CD_H=58,CD_HC=60,CD_SA=1,CD_MID=30,CD_FW=140;
/* 18/12: each fabric colour differs by one unit from the foam/back/cushion colours it looks like, so the technical sheet plans can tell them apart (A diagonal lines, B cross, C white) */
const CD_FCOL={A:'#E3CFA7',B:'#A8C3B7',D:'#B9A3C5',C:'#F4F7F6'},CD_FNAME={A:'وردة',B:'اكسسوار',D:'اكسسوار 2',C:'سامبل'};
/* decision of 20/12: some orders have a second accessory (D, written «B2»). It has no models of its own: a model drawn in B is also offered in D,
   with the id «<model>~D» (so the models of Settings serve both). One accessory per cushion. «اكسسوار» is called «اكسسوار 1» only in an order that uses the second. */
const CD_NEU='#D6D2C8',CD_FORD=['A','B','D','C'],cdLet=f=>f==='D'?'B2':f,cdFN=(f,two)=>f==='B'&&two?'اكسسوار 1':CD_FNAME[f];
const cdToD=m=>({...m,id:m.id+'~D',c:(m.c||'')+'-2',n:cdN(m).replace(/اكسسوار(?! 2)/g,'اكسسوار 2'),f:cdNorm(m).f.map(x=>x==='B'?'D':x)});
const cdTwo=it=>{const s=it.cdes||{};return cdUsedIds(it).some(id=>{const m=cdModel(it,id);return m&&cdNorm(m).f.includes('D')})||Object.values(s.mad||{}).includes('D')||Object.values(s.cf||{}).includes('D')||Object.values(s.sf||{}).includes('D')};
/* 31/12 (asked): a whole foam piece in another fabric than the plain one: it.cdes.sf[<foam key>] = A, B or D */
const cdSF=(it,key)=>{const v=((it.cdes||{}).sf||{})[key];return v==='A'||v==='B'||v==='D'?v:'C'};
/* 17/12: the fabrics are called وردة (A), اكسسوار (B) and سامبل (C); the nine models are named after them.
   Models stored or copied into orders with the first names are shown with the new ones (by id, while the name was not changed by hand). */
const CD_OLDN={m1:'ديزاين كامل A',m2:'ديزاين كامل B',m3:'سادة كامل',m4:'ديزاين A في الوسط',m5:'ديزاين B في الوسط',m6:'نصف A يمين',m7:'نصف A يسار',m8:'نصف B يمين',m9:'نصف B يسار'};
const CD_SEED=()=>[
 {id:'m1',c:'م1',n:'وردة كاملة',t:1,f:['A']},{id:'m2',c:'م2',n:'اكسسوار كامل',t:1,f:['B']},{id:'m3',c:'م3',n:'سامبل كامل',t:1,f:['C']},
 {id:'m4',c:'م4',n:'وردة في الوسط',t:3,f:['C','A','C'],mid:CD_MID},{id:'m5',c:'م5',n:'اكسسوار في الوسط',t:3,f:['C','B','C'],mid:CD_MID},
 {id:'m6',c:'م6',n:'نصف وردة يمين',t:2,f:['C','A']},{id:'m7',c:'م7',n:'نصف وردة يسار',t:2,f:['A','C']},
 {id:'m8',c:'م8',n:'نصف اكسسوار يمين',t:2,f:['C','B']},{id:'m9',c:'م9',n:'نصف اكسسوار يسار',t:2,f:['B','C']}];
const cdN=m=>{if(!m)return'';const o=CD_OLDN[m.id];if(o&&m.n===o){const d=CD_SEED().find(x=>x.id===m.id);return d?d.n:m.n}return m.n||''};
const cdAll=()=>settings.cdseed&&Array.isArray(settings.cdes)?settings.cdes.filter(m=>m&&m.id):CD_SEED();
const cdGet=id=>{if(!id)return null;const d=String(id).endsWith('~D'),m=cdAll().find(x=>x.id===(d?id.slice(0,-2):id));return m?(d?cdToD(m):m):null};
/* the models offered in an order: those shown, plus the ones this order already uses */
const cdPicks=it=>{const u=new Set(cdUsedIds(it)),L=cdAll();return L.filter(m=>!m.hid||u.has(m.id)).concat(L.filter(m=>cdNorm(m).f.includes('B')).map(cdToD).filter(m=>!m.hid||u.has(m.id)))};
function cdMat(){if(settings.cdseed&&Array.isArray(settings.cdes))return;settings.cdes=CD_SEED();settings.cdseed=1}
/* 01/01/2027 (asked): up to five pieces. With four or five, w = the net width of each piece; an empty one shares what is left with the other empty ones */
const cdNorm=d=>{const t=[1,2,3,4,5].includes(+d.t)?+d.t:1,f=(Array.isArray(d.f)?d.f:[]).slice(0,t).map(x=>CD_FORD.includes(x)?x:'C');while(f.length<t)f.push('C');return{t,f,mid:t===3?Math.max(1,num(d.mid)||CD_MID):0,...(t>3?{w:f.map((_,i)=>Math.max(0,num((d.w||[])[i])||0))}:{})}};
const cdSig=d=>{const n=cdNorm(d);return n.t+':'+n.f.join('')+':'+(n.w?n.w.join(','):n.mid)};
/* face pieces of one cushion, left to right as seen from the front: {f, net, name} */
function cdParts(d,L){const n=cdNorm(d),f=n.f;
 if(n.t===1)return[{f:f[0],net:L,name:'وجه كامل'}];
 if(n.t===2)return f.map(x=>({f:x,net:L/2,name:'نصف '+CD_FNAME[x]}));
 /* never less than 5 cm for a piece without a width: on a short cushion the written widths shrink together */
 if(n.t>3){const fx=n.w.reduce((a,b)=>a+b,0),z=n.w.filter(x=>!x).length,r=z?Math.max((L-fx)/z,Math.min(5,L/n.t)):0,k=fx?(L-r*z)/fx:1;return f.map((x,i)=>({f:x,net:n.w[i]?n.w[i]*k:r,name:i===0||i===n.t-1?'وجه طرف':'وجه داخلي'}))}
 const e=(L-n.mid)/2;return[{f:f[0],net:e,name:'وجه طرف'},{f:f[1],net:n.mid,name:'وجه وسط'},{f:f[2],net:e,name:'وجه طرف'}]}
/* ---- drawing: a cushion with soft bulging edges; each piece is the outline clipped to its band (no clip paths: the PDF draws polygons) ---- */
const CD_OUT=(()=>{const S=[[12,14,70,4,128,14],[128,14,136,44,128,74],[128,74,70,84,12,74],[12,74,4,44,12,14]],P=[];
 S.forEach(([x0,y0,cx,cy,x1,y1])=>{for(let i=0;i<16;i++){const t=i/16,u=1-t;P.push([u*u*x0+2*u*t*cx+t*t*x1,u*u*y0+2*u*t*cy+t*t*y1])}});return P})();
function cdClip(P,x,keepMore){const O=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],ia=keepMore?a[0]>=x:a[0]<=x,ib=keepMore?b[0]>=x:b[0]<=x;
  if(ia)O.push(a);if(ia!==ib){const t=(x-a[0])/(b[0]-a[0]);O.push([x,a[1]+t*(b[1]-a[1])])}}return O}
const cdPts=P=>P.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ');
/* inner markup in a 140 × 90 box; o.lbl: write A/B/C on each piece */
function cdDraw(d,o={}){const L=o.L||85,parts=cdParts(d,L),xs=[12];let acc=0;parts.forEach(p=>{acc+=p.net;xs.push(12+116*acc/L)});
 let g='<ellipse cx="70" cy="86" rx="54" ry="3.5" fill="#000000" fill-opacity=".07"/>';
 parts.forEach((p,i)=>{let P=CD_OUT;if(i>0)P=cdClip(P,xs[i],true);if(i<parts.length-1)P=cdClip(P,xs[i+1],false);
  g+=`<polygon points="${cdPts(P)}" fill="${o.neu&&p.f!=='C'?CD_NEU:CD_FCOL[p.f]}"/>`;
  if(i>0){const Y=P.filter(q=>Math.abs(q[0]-xs[i])<.01).map(q=>q[1]);if(Y.length>1)g+=`<line x1="${xs[i].toFixed(1)}" y1="${Math.min(...Y).toFixed(1)}" x2="${xs[i].toFixed(1)}" y2="${Math.max(...Y).toFixed(1)}" stroke="#5E6F69" stroke-width="1" stroke-dasharray="2.5 2"/>`}
  const cx=((xs[i]+xs[i+1])/2).toFixed(1);
  /* 17/12: o.cut — the letter small, the cut width of the piece large under it */
  /* 17/12 (card ب): the cut size «width × 60» of the piece, and the fabric name under it — no net size, no letter */
  if(o.cut){const t=cdR(p.net+2*CD_SA)+' × '+CD_HC,fs=Math.min(14,(xs[i+1]-xs[i]-4)/(t.length*.7)),nf=Math.max(5,Math.min(9,fs*.7));g+=`<text x="${cx}" y="${(42+fs*.3).toFixed(1)}" font-size="${fs.toFixed(1)}" font-weight="700" text-anchor="middle" fill="#111111" direction="ltr">${t.replace(/ /g,'\u00a0')}</text><text x="${cx}" y="${(42+fs*.3+nf+4).toFixed(1)}" font-size="${nf.toFixed(1)}" font-weight="700" text-anchor="middle" fill="#3E5C55">${CD_FNAME[p.f]}</text>`}
  else if(o.lbl)g+=`<text x="${cx}" y="50" font-size="15" font-weight="700" text-anchor="middle" fill="#2b2b2b" direction="ltr">${p.f}</text>`});
 g+=`<polygon points="${cdPts(CD_OUT)}" fill="none" stroke="#3E5C55" stroke-width="2.2" stroke-linejoin="round"/>`;
 g+='<path d="M14 16 Q19 19 21 24 M126 16 Q121 19 119 24 M14 72 Q19 69 21 64 M126 72 Q121 69 119 64" fill="none" stroke="#3E5C55" stroke-width=".8" stroke-opacity=".55"/>';
 return g}
/* 18/12: a cushion on the salon plan at its real size: length w along the wall, the same thickness CD_PT for every cushion
   (no stretched icon: the soft edges keep the same shape on a short or a long cushion); the pieces at their real widths (length L) */
let CD_PT=30;
function cdOutWH(w,h){const s=h*.14,t=h*.11,cx=w/2-s,cy=h/2-t,S=[[-cx,-cy,0,-cy-2*t,cx,-cy],[cx,-cy,cx+2*s,0,cx,cy],[cx,cy,0,cy+2*t,-cx,cy],[-cx,cy,-cx-2*s,0,-cx,-cy]],P=[];
 S.forEach(([x0,y0,qx,qy,x1,y1])=>{for(let i=0;i<16;i++){const k=i/16,u=1-k;P.push([u*u*x0+2*u*k*qx+k*k*x1,u*u*y0+2*u*k*qy+k*k*y1])}});return{P,cx,cy,s,t}}
function cdPlanCu(d,w,h,L,o={}){const{P:OUT,cx,cy,s,t}=cdOutWH(w,h);let g='';
 if(d){const parts=cdParts(d,L||w),xs=[-cx];let acc=0;parts.forEach(p=>{acc+=p.net;xs.push(-cx+2*cx*acc/(L||w))});
  parts.forEach((p,i)=>{let Q=OUT;if(i>0)Q=cdClip(Q,xs[i],true);if(i<parts.length-1)Q=cdClip(Q,xs[i+1],false);g+=`<polygon points="${cdPts(Q)}" fill="${CD_FCOL[p.f]}"/>`;
   if(i>0){const Y=Q.filter(q=>Math.abs(q[0]-xs[i])<.01).map(q=>q[1]);if(Y.length>1)g+=`<line x1="${xs[i].toFixed(1)}" y1="${Math.min(...Y).toFixed(1)}" x2="${xs[i].toFixed(1)}" y2="${Math.max(...Y).toFixed(1)}" stroke="#5E6F69" stroke-width=".6" stroke-dasharray="2 1.6"/>`}});
  g+=`<polygon points="${cdPts(OUT)}" fill="none" stroke="#3E5C55" stroke-width="1.3" stroke-linejoin="round"/>`;
  const a=s*.9,b=t*1.6;g+=`<path d="M${(-cx+.4).toFixed(1)} ${(-cy+.6).toFixed(1)} q${(a*.4).toFixed(1)} ${(b*.3).toFixed(1)} ${(a*.6).toFixed(1)} ${b.toFixed(1)} M${(cx-.4).toFixed(1)} ${(-cy+.6).toFixed(1)} q${(-a*.4).toFixed(1)} ${(b*.3).toFixed(1)} ${(-a*.6).toFixed(1)} ${b.toFixed(1)} M${(-cx+.4).toFixed(1)} ${(cy-.6).toFixed(1)} q${(a*.4).toFixed(1)} ${(-b*.3).toFixed(1)} ${(a*.6).toFixed(1)} ${(-b).toFixed(1)} M${(cx-.4).toFixed(1)} ${(cy-.6).toFixed(1)} q${(-a*.4).toFixed(1)} ${(-b*.3).toFixed(1)} ${(-a*.6).toFixed(1)} ${(-b).toFixed(1)}" fill="none" stroke="#3E5C55" stroke-width=".5" stroke-opacity=".55"/>`}
 else g+=`<polygon points="${cdPts(OUT)}" fill="#fffaf0" stroke="#c9a46a" stroke-width="1.6" stroke-dasharray="4 3"/>`;
 if(o.on)g+=`<polygon points="${cdPts(OUT)}" fill="none" stroke="#D85A30" stroke-width="3"/>`;return g}
const cdSVG=(d,o={})=>`<svg class="cdsvg" viewBox="0 0 140 90" width="${o.w||140}" height="${Math.round((o.w||140)*90/140)}" role="img" aria-label="${esc(cdN(d))}">${cdDraw(d,o)}</svg>`;
/* ---- an order's cushions ---- */
const cdState=it=>{const s=it.cdes=it.cdes&&typeof it.cdes==='object'?it.cdes:{};s.ov=s.ov&&typeof s.ov==='object'?s.ov:{};s.lib=s.lib&&typeof s.lib==='object'?s.lib:{};s.ext=s.ext&&typeof s.ext==='object'?s.ext:{};s.mad=s.mad&&typeof s.mad==='object'?s.mad:{};s.cf=s.cf&&typeof s.cf==='object'?s.cf:{};return s};
function cdList(it,c){const L=[];sidesOf(it).forEach(k=>{const o=c[k];if(!o||!o.wood)return;o.segs.forEach(g=>{if(!g.cn||!g.cs)return;for(let i=0;i<g.cn;i++)L.push({key:g.key+':'+i,seg:g,side:k,i,len:g.cs})})});return L}
/* 31/12 (asked): the cushions of a corner are apart from its foam: each one has its own fabric and shape, kept in it.cdes.ov under «k@<corner>:<n>»; not chosen yet: whole, in the corner's fabric */
const cdIdOf=(it,key)=>{const s=it.cdes||{},v=(s.ov||{})[key];if(v)return v;if(String(key).startsWith('k@'))return{A:'m1',B:'m2',D:'m2~D',C:'m3'}[cdCF(it,+String(key).slice(2).split(':')[0])]||'m3';return s.all||''};
const cdCoP=(it,z,j)=>{const k='k@'+z.i+':'+j,L=z.cush[j].len,own=((it.cdes||{}).ov||{})[k],d=own&&cdModel(it,own);return d?cdParts(d,L):[{f:z.f,net:L,name:'وجه كامل'}]},cdCoM=(it,z,j)=>{const own=((it.cdes||{}).ov||{})['k@'+z.i+':'+j];return own&&cdModel(it,own)||{t:1,f:[z.f]}},cdCoK=it=>cdCorners(it).flatMap(z=>z.cush.map((_,j)=>'k@'+z.i+':'+j));
const cdUsedIds=it=>{const s=it.cdes||{};return[...new Set([s.all,...Object.values(s.ov||{})].filter(Boolean))]};
const cdModel=(it,id)=>{const s=it.cdes||{};return(s.lib||{})[id]||cdGet(id)};
function cdKeep(it,id){const s=cdState(it),m=cdGet(id);if(m)s.lib[id]=JSON.parse(JSON.stringify(m));Object.keys(s.lib).forEach(k=>{if(!cdUsedIds(it).includes(k))delete s.lib[k]})}
/* the models of an order with the count of each net size: [{d, id, sizes:[[len,n]], n}] */
function cdGroups(it,c){const G=new Map();cdList(it,c).forEach(q=>{const id=cdIdOf(it,q.key),d=id&&cdModel(it,id);if(!d)return;const g=G.get(id)||{id,d,m:new Map(),n:0};g.m.set(q.len,(g.m.get(q.len)||0)+1);g.n++;G.set(id,g)});
 const A=cdAll();return[...G.values()].map(g=>({id:g.id,d:g.d,n:g.n,sizes:[...g.m].sort((a,b)=>b[0]-a[0])})).sort((a,b)=>{const ix=g=>{const i=A.findIndex(m=>m.id===g.id.replace(/~D$/,''));return(i<0?99:i)+(g.id.endsWith('~D')?.5:0)};return ix(a)-ix(b)})}
/* every cut piece: {f, name, cut} (faces, then one back in C per cushion) */
/* 17/12: «امتداد التقسيم إلى الإسفنج», chosen for each cushion: every piece of the face that is not C goes on over the foam under it
   (top and front), 120 deep; C is never cut (the foam cover stays one C piece). A piece at the end next to a 28 cm side cushion
   goes on under it too (+28). Pieces: {f, key, side, a, b (along the side), cut = b − a + 2} */
const cdExtOn=(it,key)=>!!((it.cdes||{}).ext||{})[key];
const cdHasD=d=>!!d&&cdNorm(d).f.some(x=>x!=='C');
/* 17/12: «مضمة» on a foam piece: a 120 piece of A (or B) across the middle of the foam, all its depth; where it lies,
   it replaces any cushion extension (the extensions are cut only outside it). {f, key (foam), side, a, b, cut} */
const CD_MAD=120,cdMadOf=(it,key)=>{const v=((it.cdes||{}).mad||{})[key];return v==='A'||v==='B'||v==='D'?v:''};
/* 17/12: on the side that passes over at a «تداخل» corner, the part under the other side (seat depth) is left out before taking the middle */
function cdMads(it,c){const O=[],d=num(it.depth)||75,X={};(cornersOf(it)||[]).forEach(([p,n],i)=>{const cn=(it.corners||[])[i]||{};if(cn.type!=='pass')return;const ov=cn.over||n;(X[ov]=X[ov]||[]).push(ov===p?'e':'s')});
 sidesOf(it).forEach(k=>{const o=c[k];if(!o||!o.wood)return;o.segs.forEach(g=>{const f=cdMadOf(it,g.key);if(!f||g.b<=g.a||f===cdSF(it,g.key))return;let ea=g.a,eb=g.b;(X[k]||[]).forEach(e=>{if(e==='s')ea=Math.max(ea,d);else eb=Math.min(eb,o.wood-d)});if(eb<=ea){ea=g.a;eb=g.b}const m=(ea+eb)/2,a=Math.max(g.a,m-CD_MAD/2),b=Math.min(g.b,m+CD_MAD/2);O.push({f,key:g.key,side:k,a,b,cut:b-a+2*CD_SA})})});return O}
function cdExt(it,c){const O=[],MD=cdMads(it,c);cdList(it,c).forEach(q=>{if(!cdExtOn(it,q.key))return;const id=cdIdOf(it,q.key),d=id&&cdModel(it,id);if(!cdHasD(d))return;const g=q.seg,a0=g.a+SIDEC*(g.sdS||0)+q.i*g.cs,P=cdParts(d,q.len);let acc=0;
  P.forEach((p,j)=>{let a=a0+acc,b=a0+acc+p.net;acc+=p.net;if(p.f==='C'||p.f===cdSF(it,g.key))return;if(j===0&&q.i===0&&g.sdS)a-=SIDEC;if(j===P.length-1&&q.i===g.cn-1&&g.sdE)b+=SIDEC;let R=[[a,b]];MD.filter(m=>m.key===g.key).forEach(m=>{const n=[];R.forEach(([x,y])=>{if(m.b<=x||m.a>=y){n.push([x,y]);return}if(m.a>x)n.push([x,m.a]);if(m.b<y)n.push([m.b,y])});R=n});
   R.filter(([x,y])=>y-x>.5).forEach(([x,y])=>O.push({f:p.f,key:q.key,side:q.side,a:x,b:y,cut:y-x+2*CD_SA}))})});return O}
/* 17/12: corner cushions follow the corner's fabric (A by default; A, B or C, chosen by a tap on the corner):
   «فرماجة» (triangle box) = one slanted cushion as long as the box's slanted side; «إسفنج زاوية» = two cushions, one on each wall,
   each the corner size − 10. Height 58 net / 60 cut like the others; the back in C. */
const cdCF=(it,i)=>{const v=((it.cdes||{}).cf||{})[i];return CD_FORD.includes(v)?v:(it.cdes||{}).u?'C':'A'};
function cdCorners(it){if(it.shape==='X')return ODX.cor(it);const d=num(it.depth)||75,O=[];if(it.shape==='P')return O;(cornersOf(it)||[]).forEach(([p,n],i)=>{const cn=(it.corners||[])[i]||{},a=num(cn.a)||0;
  /* 17/12: «تداخل» (one side passes over the other): its corner cushion (seat depth − 10) on the side that stops, drawn like the others */
  if(cn.type==='pass'){const k=cn.over===n?p:n,o=calc(it)[k];if(!o||!o.wood||d<=10)return;const len=d-10,a0=k===p?o.wood-d:10;O.push({i,p,n,type:'pass',k,a0,f:cdCF(it,i),cush:[{len,wall:k}]});return}
  if(cn.type==='tri'){const g=triGeom(a,d);if(g.ok)O.push({i,p,n,type:'tri',a,g,f:cdCF(it,i),cush:[{len:Math.round(g.diag),wall:''}]})}
  else if(cn.type==='cushion'){const g=triGeom(a,d);if(g.ok&&a>10)O.push({i,p,n,type:'cushion',a,g,f:cdCF(it,i),cush:[{len:a-10,wall:p},{len:a-10,wall:n}]})}});return O}
/* 01/01 (his rules): the cover of a seat foam, plain or not = pieces sewn side by side, never one cloth over another. Every piece is 120 across the
   fabric, + the seam; plain ones lie along the roll, a design keeps its head to the back like the cushion above it (his answer), so its length lies across (one longer than the cloth is wide stays one piece, its flower lying: his choice ج): what «مضمة» and the extensions leave of the foam is cut between them. Then, always plain:
   one back (foam length × foam height, + the seam) and two ends (foam width × foam height, + the seam). A curved piece is not a rectangle: its cut is not known yet */
const CD_SEAT=120;
function cdSeat(it,c){const O=[],IN=cdMads(it,c).map(m=>[m.key,m.a,m.b,m.f,'مضمة']).concat(cdExt(it,c).map(x=>[x.key.slice(0,x.key.lastIndexOf(':')),x.a,x.b,x.f,'امتداد']));if(it.shape==='R')return O;
 sidesOf(it).forEach(k=>{const o=c[k];if(!o||!o.wood)return;o.segs.forEach(g=>{if(g.b<=g.a)return;const f=cdSF(it,g.key),M=IN.filter(m=>m[0]===g.key).sort((a,b)=>a[1]-b[1]),len=g.len||g.b-g.a,R=[],Z=[];
  if(!M.length){R.push(len);Z.push({l:len,f,n:''})}else{let x=g.a;M.concat([[0,g.b,g.b]]).forEach(([,a,b,mf,n])=>{if(a-x>.5){R.push(a-x);Z.push({l:a-x,f,n:''})}if(n)Z.push({l:b-a,f:mf,n});x=Math.max(x,b)})}O.push({f,key:g.key,len,R,Z})})});return O}
function cdPieces(it,c,fo){const P=[];cdList(it,c).forEach(q=>{const id=cdIdOf(it,q.key),d=id&&cdModel(it,id);if(!d)return;cdParts(d,q.len).forEach(p=>P.push({f:p.f,name:p.name,cut:p.net+2*CD_SA,h:CD_HC}));P.push({f:'C',name:'ظهر',cut:q.len+2*CD_SA,h:CD_HC},...swGus(it))});
 cdExt(it,c).forEach(x=>P.push({f:x.f,name:'امتداد على الإسفنج',cut:x.cut,h:CD_SEAT}));
 if(cdGroups(it,c).length)cdCorners(it).forEach(z=>z.cush.forEach((q,j)=>{cdCoP(it,z,j).forEach(p=>P.push({f:p.f,name:'وجه مخدة زاوية',cut:p.net+2*CD_SA,h:CD_HC}));P.push({f:'C',name:'ظهر',cut:q.len+2*CD_SA,h:CD_HC},...swGus(it))}));cdMads(it,c).forEach(x=>P.push({f:x.f,name:'مضمة',cut:x.cut,h:CD_SEAT}));
 if(P.length){const h=(num(it.height)||27)+2*CD_SA,w=(num(it.depth)||75)+2*CD_SA;cdSeat(it,c).forEach(x=>{x.R.forEach(l=>P.push({f:x.f,name:'إسفنج الجلسة',cut:l+2*CD_SA,h:CD_SEAT}));P.push({f:'C',name:'ظهر السداري',cut:x.len+2*CD_SA,h},{f:'C',name:'جنب السداري',cut:w,h},{f:'C',name:'جنب السداري',cut:w,h})});P.push(...ccPieces(it,c,fo))}return P}
/* lanes along the roll: floor(width / 60) lanes, longest pieces first, each into the shortest lane */
/* lanes along the roll: floor(width / 60) lanes, longest pieces first, each into the shortest lane; a piece = a length or {cut, name} */
/* 17/12: the nap runs along the roll. Every piece with a nap (faces, extensions, مضمة, corner faces) lies with its height along the roll
   and its length across the width, never turned, its top always on the same side. The backs have no nap: turned either way.
   Packing: free rectangles (each piece at the lowest place along the roll), hundreds of orders tried, the shortest kept: every gap is filled.
   A nap piece longer than the width cannot lie that way: it is laid across, marked.
   A long layout is cut into nearly equal parts, only where a straight cut across the width crosses no piece. */
function cdPack(list,W){let fr=[{x:0,y:0,w:1e6,h:W}];const out=[];
 for(const o of list){const H=o.h||CD_HC,opts=o.back?[[H,o.cut],[o.cut,H]]:o.roll||o.cut>W?[[o.cut,H]]:[[H,o.cut]];let b=null;
  for(const f of fr)for(const[aa,bb]of opts)if(aa<=f.w+1e-6&&bb<=f.h+1e-6){const sc=f.x+aa;if(!b||sc<b.s-1e-6||(Math.abs(sc-b.s)<1e-6&&f.y<b.y))b={s:sc,x:f.x,y:f.y,a:aa,b:bb}}
  if(!b)return null;const r={x:b.x,y:b.y,a:b.a,b:b.b,o,rot:!o.back&&!o.roll&&o.cut>W};out.push(r);const nf=[];
  for(const f of fr){if(r.x>=f.x+f.w-1e-6||r.x+r.a<=f.x+1e-6||r.y>=f.y+f.h-1e-6||r.y+r.b<=f.y+1e-6){nf.push(f);continue}
   if(r.x>f.x)nf.push({x:f.x,y:f.y,w:r.x-f.x,h:f.h});if(r.x+r.a<f.x+f.w)nf.push({x:r.x+r.a,y:f.y,w:f.x+f.w-r.x-r.a,h:f.h});
   if(r.y>f.y)nf.push({x:f.x,y:f.y,w:f.w,h:r.y-f.y});if(r.y+r.b<f.y+f.h)nf.push({x:f.x,y:r.y+r.b,w:f.w,h:f.y+f.h-r.y-r.b})}
  fr=nf.filter((a,i)=>!nf.some((c,j)=>j!==i&&a.x>=c.x-1e-6&&a.y>=c.y-1e-6&&a.x+a.w<=c.x+c.w+1e-6&&a.y+a.h<=c.y+c.h+1e-6&&(j<i||a.x!==c.x||a.y!==c.y||a.w!==c.w||a.h!==c.h)))}
 return{p:out,len:out.length?Math.max(...out.map(r=>r.x+r.a)):0}}
function cdLanes(cuts,W){W=W||CD_FW;const all=cuts.map(x=>typeof x==='number'?{cut:x,name:''}:Object.assign({},x));all.forEach(o=>{o.back=/^(ظهر|جنب)/.test(String(o.name));o.roll=/^(إسفنج الجلسة|مضمة|امتداد على الإسفنج)$/.test(o.name)&&(o.f==='C'||o.cut>W)});
 const ar=o=>o.cut*(o.h||CD_HC);let best=null;const tryO=L=>{const r=cdPack(L,W);if(r&&(!best||r.len<best.len-1e-6))best=r};
 tryO(all.slice().sort((a,b)=>(b.h||CD_HC)-(a.h||CD_HC)||b.cut-a.cut));tryO(all.slice().sort((a,b)=>b.cut-a.cut));tryO(all.slice().sort((a,b)=>ar(b)-ar(a)));
 tryO(all.slice().sort((a,b)=>(a.back-b.back)||(b.h||CD_HC)-(a.h||CD_HC)||b.cut-a.cut));
 let sd=7;const rnd=()=>(sd=sd*16807%2147483647)/2147483647,base=all.slice().sort((a,b)=>(b.h||CD_HC)-(a.h||CD_HC)||b.cut-a.cut);
 for(let t=0;t<(all.length>60?150:400);t++){const L=base.slice(),k=1+Math.floor(rnd()*5);for(let i=0;i<k;i++){const a=Math.floor(rnd()*L.length),b=Math.floor(rnd()*L.length),z=L[a];L[a]=L[b];L[b]=z}tryO(L)}
 const P=best?best.p:[],len=best?best.len:0;
 /* the straight cuts across the whole width: where no piece crosses */
 const cuts2=[...new Set(P.map(r=>+(r.x+r.a).toFixed(2)))].filter(x=>x<len-1e-6&&!P.some(r=>r.x<x-1e-6&&r.x+r.a>x+1e-6)).sort((a,b)=>a-b);
 const k=len<=450?1:len<=900?2:Math.ceil(len/450),br=[0];for(let j=1;j<k;j++){const t=len*j/k,c=cuts2.filter(x=>x>br[br.length-1]+1e-6);if(!c.length)break;br.push(c.reduce((a,x)=>Math.abs(x-t)<Math.abs(a-t)?x:a))}br.push(len);
 const parts=[];for(let i=0;i+1<br.length;i++)parts.push({from:br[i],to:br[i+1],len:br[i+1]-br[i]});
 const area=all.reduce((t,o)=>t+ar(o),0);
 return{W,len,placed:P,cuts:cuts2,parts,warn:P.filter(r=>r.rot).length,waste:len?Math.max(0,1-area/(len*W)):0}}
/* 20/12: each fabric has its own width (it.cfws, from the library); else the width of the order */
const cdFW=(it,f)=>num((it.cfws||{})[f])||num(it.cfw)||CD_FW;
const cdR=x=>String(Math.round(x*10)/10);

/* ---- the order: its own stage «تصاميم المخدات» after «الإسفنج والمخدات» (16/12): each foam piece with its cushions;
   a tap on a cushion opens the designs (bottom sheet); «طبّق على كل المخدات التي بدون تصميم» fills the others too.
   (it.cdes.all, from the first version of the same day, is still read as the design of every cushion not set alone) ---- */
let CDSEL=null,CDSEG=null,CDCOR=null;
/* 20/12: fabric and shape are both shown from the start, in any order: a shape tapped before the fabric waits here (grey) until the fabric is chosen */
let CDSH=null;
/* 20/12 (way 4, chosen on the interactive model): the window asks for the fabric first — وردة, سامبل, and «اكسسوار» split in 1 | 2 — then the shape */
/* 20/12 (layout 1, chosen on the interactive model): the four fabrics in one row — a round colour over its name — and the four shapes in one row under it */
const cdFabBtns=(cur,at,mode)=>`<div class="cdfb">${(mode==='mad'?['','A','B','D']:CD_FORD).map(F=>`<button data-${at}="${F}" aria-pressed="${(cur||'')===F}"><i${F?` style="background:${CD_FCOL[F]}"`:' class="none"'}></i>${F?cdFN(F,true):'بدون'}</button>`).join('')}</div>`;
/* the fabric a model belongs to in the window; its short shape name; the shapes offered for a fabric */
const cdGrp=m=>{const f=cdNorm(m).f;return f.includes('D')?'D':f.includes('B')?'B':f.includes('A')?'A':'C'};
const cdShort=m=>{const o=CD_SEED().find(x=>x.id===m.id.replace(/~D$/,'')),n=cdNorm(m);if(!o||cdSig(o).replace(/B/g,m.id.endsWith('~D')?'D':'B').split(':').slice(0,2).join()!==cdSig(m).split(':').slice(0,2).join()||cdN(m)!==cdN(m.id.endsWith('~D')?cdToD(o):o))return cdN(m);return n.t===1?'كامل':n.t===3?'في الوسط':n.f[0]==='C'?'نصف يمين':'نصف يسار'};
const cdShapes=(it,g,id)=>{const L=cdPicks(it).filter(m=>cdGrp(m)===g),m=id&&cdModel(it,id);return m&&cdGrp(m)===g&&!L.some(x=>x.id===id)?L.concat([m]):L};
/* another fabric keeps the shape when that fabric has it, else its first shape */
function cdSwap(it,id,g){const L=cdShapes(it,g),m=id&&cdModel(it,id);if(!m)return L[0];const sg=x=>{const n=cdNorm(x);return n.t+':'+n.f.map(y=>y==='C'?'C':'x').join('')+':'+(n.w?n.w.join(','):n.mid)};return L.find(x=>sg(x)===sg(m))||L[0]}
const cdMissing=it=>{const c=calc(it);return c?cdList(it,c).filter(q=>!cdIdOf(it,q.key)).map(q=>q.key):[]};
/* the salon on top of the stage (17/12): the foam plan, and each cushion drawn OUTSIDE the salon, on the wall side, facing its place
   on the foam (its top towards the wall, so «يمين / يسار» read as seen from inside the room); empty = dashed with «+»; a tap opens its designs */
function cdPlanSVG(it,c,pdf,dims){const{d,F}=frames(it),sides=sidesOf(it),P=[],X=[],Y=[],add=p=>{X.push(p[0]);Y.push(p[1])};
 const at=(k,p,q)=>{const f=F[k];if(f.arc){const ph=f.a0+p/f.R,r=f.R-q;return[f.c[0]+r*Math.cos(ph),f.c[1]+r*Math.sin(ph)]}return[f.o[0]+f.u[0]*p+f.n[0]*q,f.o[1]+f.u[1]*p+f.n[1]*q]};
 const quad=(k,a,b,q1,q2)=>{const n=F[k].arc?Math.max(2,Math.ceil(Math.abs(b-a)/10)):1,o=[];for(let i=0;i<=n;i++)o.push(at(k,a+(b-a)*i/n,q1));for(let i=n;i>=0;i--)o.push(at(k,a+(b-a)*i/n,q2));o.forEach(add);return o};
 const poly=(o,attr)=>`<polygon points="${o.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')}" ${attr}/>`;
 let g='',top='',sq2='',lab=[];const G0=10;
 /* 17/12: a size written along its side, as large as the piece allows; a piece too short for its number gets it in front of the foam, staggered */
 /* 17/12: each size inside its own piece, on the piece's line (along a horizontal side: horizontal; along a vertical side: vertical),
    small enough for the plan; a piece too short for its number along the side gets it across the depth, smaller if needed */
 const dl=(k,a,b,t,col)=>{const len=b-a,f=F[k],m=at(k,(a+b)/2,d*.5);if(f.arc){lab.push([m,t,col,4,0,0,Math.min(d*.24,len*.8)]);return}let deg=Math.atan2(f.u[1],f.u[0])*180/Math.PI;if(deg>90)deg-=180;if(deg<=-90)deg+=180;
  const n=String(t).length*.62,base=d*.24,along=Math.min(base,len*.9/n);if(along>=base*.75){lab.push([m,t,col,4,0,deg,along]);return}
  let d2=deg+90;if(d2>90)d2-=180;lab.push([m,t,col,4,0,d2,Math.min(base*.8,d*.85/n,len*.9)])};
 const OX=it.shape==='X',sfAt=p=>{for(const k of sides){const g=c[k]&&(c[k].segs||[]).find(g=>[.5,.25,.75].some(t=>ODX.inR(at(k,g.a+(g.b-g.a)*t,d/2),p.r)));if(g)return cdSF(it,g.key)}return'C'};if(OX)ODX.pcs(it).forEach(p=>{p.r.forEach(add);const z=p.k==='f'&&cdCorners(it).find(z=>z.q&&ODX.inR(z.q,p.r));g+=poly(p.r,p.k==='f'?`fill="${CD_FCOL[z?z.f:sfAt(p)]}" stroke="#3E5C55" stroke-width="1.2"`:`fill="${p.k==='b'?'#C9AE86':'#8b6b4a'}"${p.k==='w'?' fill-opacity=".45"':''}`)});
 sides.forEach(k=>{const o=c[k];if(!o)return;const len=F[k].arc?o.wood||0:(frames(it).L(k));if(!OX)g+=poly(quad(k,0,len,0,d),'fill="#8b6b4a" fill-opacity=".45"');
  (o.wood?o.segs:[]).forEach(s=>{if(s.b<=s.a)return;if(!OX)g+=poly(quad(k,s.a+3,s.b-3,3,d-3),`fill="${CD_FCOL[cdSF(it,s.key)]}" stroke="#3E5C55" stroke-width="1.2"`);const m=at(k,(s.a+s.b)/2,d*.5);/* 17/12: no fabric letters or cushion names on this plan — the colours only *//* 17/12: only the fabric letter on this page (the foam is always in C), no side names */
   /* decision of 18/12 (sheet): the side cushion 28 is drawn as a cushion like the others, lying across the foam next to the armrest, in the fabric of the piece beside it */
   if(s.cn&&s.cs){const sq=(x,end)=>{if(!pdf){sq2+=poly(quad(k,x+2,x+SIDEC-2,3,d*.85),'fill="#e0643a" fill-opacity=".85"');return}const Q=cdList(it,c).filter(q=>q.seg===s),nb=Q[end?Q.length-1:0],id=nb&&cdIdOf(it,nb.key),md=id&&cdModel(it,id),pp=md?cdParts(md,nb.len):[],f=pp.length?pp[end?pp.length-1:0].f:'C',c0=at(k,x+SIDEC/2,d/2),n0=at(k,x+SIDEC/2,0),n1=at(k,x+SIDEC/2,1),ang=Math.atan2(n1[1]-n0[1],n1[0]-n0[0])*180/Math.PI;
     sq2+=`<g transform="translate(${c0[0].toFixed(1)},${c0[1].toFixed(1)}) rotate(${ang.toFixed(1)})">${cdPlanCu({t:1,f:[f]},d*.84,SIDEC-6)}</g>`};if(s.sdS)sq(s.a,0);if(s.sdE)sq(s.b-SIDEC,1)}});
  (o.boxes||[]).forEach(([x],j)=>{const m=((it.mids||{})[k]||[])[j]||{};midParts(m,x).forEach(z=>{const q=z.k==='col'?colIn(it,k,m):0;if(q>0)g+=poly(quad(k,z.a,z.b,0,q),'fill="#cfcfca" stroke="#555555" stroke-width="1"');g+=poly(quad(k,z.a,z.b,Math.max(0,q),d),z.k==='dec'?'fill="#fbf7ee" stroke="#b39b76" stroke-width="1.2"':'fill="#6b4a2b"')})});
  });
 /* 17/12: the corners as on the foam plan (corner foam «إسفنج زاوية» / «فرماجة» in C, triangle box, wood box) */
 (cornersOf(it)||[]).forEach(([p,n],i)=>{const cn=it.corners[i]||{};if(!F[p]||!F[n]||F[p].arc)return;const C=at(n,0,0),up=F[p].u,un=F[n].u,a=num(cn.a)||d,b=num(cn.b)||d,L2=(u,v)=>{const q=[C[0]+un[0]*u-up[0]*v,C[1]+un[1]*u-up[1]*v];add(q);return q};
  const z=cdCorners(it).find(x=>x.i===i),fo=`fill="${CD_FCOL[z?z.f:'C']}" stroke="#3E5C55" stroke-width="1.2"${!pdf&&z?` data-cdcorner="${i}" style="cursor:pointer"`:''}`;
  if(cn.type==='pass'){if(z){const k=z.k,x0=z.a0+2,x1=z.a0+z.cush[0].len-2,mid=(x0+x1)/2,w=x1-x0,h=CD_PT,c0=at(k,mid,-G0-h/2),o1=at(k,mid,-1),o0=at(k,mid,0),ang=Math.atan2(o1[0]-o0[0],-(o1[1]-o0[1]))*180/Math.PI;quad(k,x0,x1,-G0,-G0-h);top+=`<g${!pdf?` data-cdcorner="${i}" style="cursor:pointer"`:''} transform="translate(${c0[0].toFixed(1)},${c0[1].toFixed(1)}) rotate(${ang.toFixed(1)})">${cdPlanCu(cdCoM(it,z,0),w,h)}</g>`}return}
  if(cn.type==='tri'||cn.type==='cushion'){const gm=triGeom(a,d);if(!gm.ok)return;if(cn.type==='tri')g+=poly([L2(0,0),L2(gm.c,0),L2(0,gm.c)],'fill="#C9AE86"');g+=poly((cn.type==='tri'?[[gm.c,0],[a,0],[a,d],[d,a],[0,a],[0,gm.c]]:[[0,0],[a,0],[a,d],[d,a],[0,a]]).map(([u,v])=>L2(u,v)),fo);
   /* its cushions: on the box's slanted side (فرماجة), or outside on each wall (إسفنج زاوية), in the corner's fabric */
   if(z){if(z.type==='tri'){/* 17/12: the slanted cushion like the others: same proportions, outside the corner, facing it */const gm2=z.g,m0=L2(gm2.c/2,gm2.c/2),o=[C[0]-m0[0],C[1]-m0[1]],ol=Math.hypot(o[0],o[1])||1,ang=Math.atan2(o[0]/ol,-o[1]/ol)*180/Math.PI,w=gm2.diag-6,h=CD_PT,m=[C[0]+o[0]/ol*(G0+h/2),C[1]+o[1]/ol*(G0+h/2)];[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].forEach(([u,v])=>{const r=ang*Math.PI/180;add([m[0]+u*Math.cos(r)-v*Math.sin(r),m[1]+u*Math.sin(r)+v*Math.cos(r)])});top+=`<g${!pdf?` data-cdcorner="${i}" style="cursor:pointer"`:''} transform="translate(${m[0].toFixed(1)},${m[1].toFixed(1)}) rotate(${ang.toFixed(1)})">${cdPlanCu(cdCoM(it,z,0),w,h)}</g>`}
    else{const Lp=frames(it).L(p);[[p,Lp-a+5,Lp-5],[n,5,a-5]].forEach(([k,x0,x1],j)=>{const mid=(x0+x1)/2,w=x1-x0,h=CD_PT,c0=at(k,mid,-G0-h/2),o1=at(k,mid,-1),o0=at(k,mid,0),ang=Math.atan2(o1[0]-o0[0],-(o1[1]-o0[1]))*180/Math.PI;quad(k,x0,x1,-G0,-G0-h);top+=`<g${!pdf?` data-cdcorner="${i}" style="cursor:pointer"`:''} transform="translate(${c0[0].toFixed(1)},${c0[1].toFixed(1)}) rotate(${ang.toFixed(1)})">${cdPlanCu(cdCoM(it,z,j),w,h)}</g>`})}}
   return}
  if(cn.type==='poly')return;
  g+=poly([L2(0,0),L2(b,0),L2(b,a),L2(0,a)],'fill="#C9AE86"')});
 /* 30/12: a special shape: the cushions of its corners, outside, each in front of its place */
 if(OX)cdCorners(it).forEach(z=>z.cush.forEach((q,j)=>{let c0,ang,w=q.len-4;const h=CD_PT;if(q.k){const mid=q.a+q.len/2,o1=at(q.k,mid,-1),o0=at(q.k,mid,0);c0=at(q.k,mid,-G0-h/2);ang=Math.atan2(o1[0]-o0[0],-(o1[1]-o0[1]))*180/Math.PI;quad(q.k,q.a,q.a+q.len,-G0,-G0-h)}else{const l=Math.hypot(...q.out)||1,o=[q.out[0]/l,q.out[1]/l],k=triGeom(z.a,d).c/Math.SQRT2+G0+h/2;c0=[q.m[0]+o[0]*k,q.m[1]+o[1]*k];ang=Math.atan2(o[0],-o[1])*180/Math.PI;add([c0[0]-h,c0[1]-h]);add([c0[0]+h,c0[1]+h])}
  top+=`<g${!pdf?` data-cdcorner="${z.i}" style="cursor:pointer"`:''} transform="translate(${c0[0].toFixed(1)},${c0[1].toFixed(1)}) rotate(${ang.toFixed(1)})">${cdPlanCu(cdCoM(it,z,j),w,h)}</g>`}));
 /* the extensions over the foam, then the side cushions on top of them */
 cdExt(it,c).forEach(x=>{g+=poly(quad(x.side,x.a+1,x.b-1,3,d-3),`fill="${CD_FCOL[x.f]}" stroke="#5E6F69" stroke-width="1" stroke-dasharray="4 3"`);if(dims)dl(x.side,x.a,x.b,cdR(x.b-x.a),'#111111')});
 cdMads(it,c).forEach(x=>{g+=poly(quad(x.side,x.a+1,x.b-1,3,d-3),`fill="${CD_FCOL[x.f]}" stroke="#8a6a3a" stroke-width="1.6"`);if(dims)dl(x.side,x.a,x.b,cdR(x.b-x.a),'#111111');/* 17/12: no word on the first plan, the colour only */});g+=sq2;
 /* 17/12 (dims plan): net sizes, and the length of each plain (C) part left between them on the foam */
 if(dims){const P=cdExt(it,c).concat(cdMads(it,c));sides.forEach(k=>{const o=c[k];(o&&o.wood?o.segs:[]).forEach(sg=>{if(sg.b<=sg.a)return;const I=P.filter(x=>x.side===k&&x.b>sg.a&&x.a<sg.b).map(x=>[Math.max(sg.a,x.a),Math.min(sg.b,x.b)]).sort((u,v)=>u[0]-v[0]);const SF=cdSF(it,sg.key)!=='C';if(!I.length&&!SF)return;let p0=sg.a;I.concat([[sg.b,sg.b]]).forEach(([x,y])=>{if(x-p0>=3)dl(k,p0,x,cdR(x-p0),SF?'#111111':'#6b6b6b');p0=Math.max(p0,y)})})})}
 /* a tap on a foam piece opens its «مضمة» (not on the sheet) */
 if(!pdf)sides.forEach(k=>{const o=c[k];(o&&o.wood?o.segs:[]).forEach(s=>{if(s.b>s.a)g+=poly(quad(k,s.a,s.b,0,d),`fill="#ffffff" fill-opacity="0" data-cdseg="${esc(s.key)}" style="cursor:pointer"`)})});
 cdList(it,c).forEach(q=>{const k=q.side,s=q.seg,a=s.a+SIDEC*(s.sdS||0)+q.i*s.cs,b=Math.min(a+s.cs,s.b),mid=(a+b)/2,w=Math.max(10,b-a-4),inn=OX&&s.len<CUSH_MIN2,h=inn?d*.34:CD_PT;/* 30/12: a cushion of a step is drawn on its foam: outside it would lie on its neighbour */
  const c0=at(k,mid,inn?h/2+4:-G0-h/2),o1=at(k,mid,-1),o0=at(k,mid,0),ang=Math.atan2(o1[0]-o0[0],-(o1[1]-o0[1]))*180/Math.PI;quad(k,a,b,-G0,-G0-h);
  const id=cdIdOf(it,q.key),m=id&&cdModel(it,id),on=!pdf&&CDSEL===q.key;
  top+=`<g data-cdcu="${esc(q.key)}" style="cursor:pointer" transform="translate(${c0[0].toFixed(1)},${c0[1].toFixed(1)}) rotate(${ang.toFixed(1)})">`+cdPlanCu(m,w,h,q.len,{on})+'</g>';
  /* 17/12: on the cushions only the colours, no fabric letters */
  const nv=Math.abs(F[k].arc?0:F[k].n[0]),lp=at(k,mid,-G0-h-9-nv*Math.max(14,d*.32));add(at(k,mid,m||pdf?-G0-h-4:-G0-h-16-nv*Math.max(28,d*.64)));if(!m&&!pdf)lab.push([lp,'+','#c9a46a',0,1])});
 if(!X.length)return'';const x0=Math.min(...X)-6,y0=Math.min(...Y)-6,W=Math.max(...X)-x0+6,H=Math.max(...Y)-y0+6,fs=Math.max(W,H)/24;
 const T=lab.map(([p,t,col,side,big,deg,sz])=>side===4?`<text x="${p[0].toFixed(1)}" y="${(p[1]+sz*.36).toFixed(1)}" font-size="${sz.toFixed(1)}" font-weight="700" text-anchor="middle" fill="${col}" pointer-events="none"${deg?` transform="rotate(${deg.toFixed(1)} ${p[0].toFixed(1)} ${p[1].toFixed(1)})"`:''}>${esc(t)}</text>`:`<text x="${p[0].toFixed(1)}" y="${(p[1]+fs*.36).toFixed(1)}" font-size="${(big?fs*1.3:side===3?fs*.8:side===2?fs*.62:side?fs:fs*.85).toFixed(1)}" font-weight="700" text-anchor="middle" fill="${col}" pointer-events="none">${esc(t)}</text>`).join('');
 const sz=pdf?` width="700" height="${Math.round(700*H/W)}"`:'';
 return `<svg class="cdplansvg"${sz} viewBox="${x0.toFixed(1)} ${y0.toFixed(1)} ${W.toFixed(1)} ${H.toFixed(1)}" role="img" aria-label="مخطط المخدات">${g}${top}${T}</svg>`}
/* 20/12: the fabric numbers and the fabric width left this stage (a later stage will ask for them); it.cfab and it.cfw of recorded orders are kept and still read */
function sCush(it){const c=calc(it),L=cdList(it,c),two=cdTwo(it);
 if(!L.length)return `<h2>تصاميم المخدات</h2><p class="note">اختر عدد المخدات أولاً في مرحلة «الإسفنج والمخدات».</p>`;
 if(CDSEL&&!L.some(q=>q.key===CDSEL))CDSEL=null;
 let h=`<h2>تصاميم المخدات</h2><div class="cdplan">${cdPlanSVG(it,c)}<p class="note" style="margin:4px 0 0;text-align:center">اضغط على مخدة لاختيار تصميمها، أو على الإسفنج لإضافة مضمة</p><div class="cdkey">${CD_FORD.filter(f=>f!=='D'||two).map(f=>`<span><span class="cdsw" style="background:${CD_FCOL[f]}"></span>${cdFN(f,two)}</span>`).join('')}</div></div>`;
 /* 17/12: the cushions are chosen on the plan only (no list of cushions under it) */
 const G=cdGroups(it,c),miss=L.filter(q=>!cdIdOf(it,q.key)).length;
 h+=`<div class="cdsum"><b>ملخص المخدات</b>${G.length?G.map(g=>`<div><span class="cdc">${esc(g.d.c)}</span> ${esc(cdN(g.d))} <span class="grow"></span>${g.sizes.map(([l,n])=>`<bdi dir="ltr">${cdR(l)}</bdi> × ${n}`).join(' · ')}</div>`).join(''):'<div style="color:var(--mut)">لم تختر أي تصميم بعد</div>'}${miss?`<div class="cdmiss">باقي ${miss} ${miss===1?'مخدة':'مخدات'} بدون تصميم</div>`:''}</div>`;
 if(CDSEG){const sg=L.map(q=>q.seg).find(g=>g.key===CDSEG);if(!sg)CDSEG=null;else{const mf=cdMadOf(it,sg.key);h+=`<div class="tbsheet" data-cdx><div class="tbsb" role="dialog" aria-modal="true" aria-label="المضمة"><h3>قطعة الإسفنج · <bdi dir="ltr">${cdR(sg.len)} cm</bdi></h3>
  <p class="note" style="margin:0 0 8px">مضمة طولها ${CD_MAD} في وسط الإسفنج، مخيطة مع القطع التي بجنبها</p>${cdFabBtns(mf,'cdmf','mad')}
  <div class="row" style="margin-top:10px"><button class="btn pri cdok" data-cdx>تم</button></div></div></div>`}}
 if(CDCOR!=null){const z=cdCorners(it).find(x=>x.i===CDCOR);if(!z)CDCOR=null;else h+=`<div class="tbsheet" data-cdx><div class="tbsb" role="dialog" aria-modal="true" aria-label="قماش الزاوية"><h3>الزاوية ${z.i+1} · ${z.type==='tri'?'فرماجة ببوكس':z.type==='pass'?'تداخل':'إسفنج زاوية'}</h3><p class="note" style="margin:0 0 8px">قماش الزاوية ومخداتها (${z.type==='pass'?'مخدة التداخل '+z.cush[0].len:z.cush.length===1?'مخدة مائلة '+z.cush[0].len:'مخدتان × '+z.cush[0].len})</p>
  ${cdFabBtns(z.f,'cdcf','')}
  <div class="row" style="margin-top:10px"><button class="btn pri cdok" data-cdx>تم</button></div></div></div>`}
 const cur=!CDSEG&&CDCOR==null&&CDSEL&&L.find(q=>q.key===CDSEL);
 if(cur){const id=cdIdOf(it,cur.key),m=id&&cdModel(it,id),g=m?cdGrp(m):'',ok=cdHasD(m),on=ok&&cdExtOn(it,cur.key),rest=L.filter(q=>q.key!==cur.key&&!cdIdOf(it,q.key)).length;
  h+=`<div class="tbsheet" data-cdx><div class="tbsb" role="dialog" aria-modal="true" aria-label="اختيار تصميم المخدة"><h3>المخدة ${cur.i+1} في الإسفنج ${esc(cur.seg.name)} · <bdi dir="ltr">${cdR(cur.len)} cm</bdi></h3>
  <span class="lbl" style="margin-top:0">القماش</span>${cdFabBtns(g,'cdfb','')}
  ${(()=>{const G=ok?cdShapes(it,g,id):cdShapes(it,'A'),pl=!!m&&!ok;return `<span class="lbl">الشكل</span><div class="cdgrid${G.length===4?' four':''}${pl?' off':''}">${G.map(x=>`<button class="cdt" data-${ok?'cdov':'cdsh'}="${esc(x.id)}" aria-pressed="${ok?id===x.id:!m&&CDSH===x.id}" aria-label="${esc(ok?cdN(x):cdShort(x))}" ${pl?'disabled':''}>${cdSVG(x,{w:120,neu:!ok})}<small>${esc(cdShort(x))}</small></button>`).join('')}</div>${!m&&CDSH?'<p class="note cdwait">اختر القماش ليُحفظ هذا الشكل</p>':''}
  <button class="btn cdextb" aria-pressed="${on}" data-cdext ${ok?'':'disabled'}>${on?'<i data-lucide="check"></i>':''}امتداد التصميم على الإسفنج</button>`})()}
  <div class="row cdfoot">${m&&rest?`<button class="btn" data-cdrest>تطبيق على الباقي (${rest})</button>`:''}<button class="btn pri cdok" data-cdx>تم</button></div></div></div>`}
 return h}
const cdItem=()=>edit!=null&&order&&order.items&&order.items[edit]&&order.items[edit].type==='salon'?order.items[edit]:null;
window.addEventListener('click',e=>{const b=e.target.closest('[data-cdcu],[data-cdov],[data-cdx],[data-cdext],[data-cdseg],[data-cdfb],[data-cdsh],[data-cdrest],[data-cdmf],[data-cdcorner],[data-cdcf]');if(!b||!b.closest('#app'))return;
 if(b.matches('.tbsheet')&&e.target!==b)return;e.stopPropagation();const it=cdItem();if(!it)return;const d=b.dataset,s=cdState(it);
 if(d.cdsh){if(!b.disabled){CDSH=CDSH===d.cdsh?null:d.cdsh;render(true)}return}
 if(d.cdcu){CDSH=null;CDSEL=d.cdcu;CDSEG=null;CDCOR=null;render(true);return}
 if(d.cdseg){CDSEG=d.cdseg;CDSEL=null;CDCOR=null;render(true);return}
 if(d.cdcorner!=null){CDCOR=+d.cdcorner;CDSEL=null;CDSEG=null;render(true);return}
 if(d.cdcf){if(CDCOR==null)return;s.cf[CDCOR]=d.cdcf;Object.keys(s.ov).forEach(k=>{if(k.startsWith('k@'+CDCOR+':'))delete s.ov[k]});save();render(true);return}
 if(d.cdmf!=null){if(!CDSEG)return;if(d.cdmf)s.mad[CDSEG]=d.cdmf;else delete s.mad[CDSEG];save();render(true);return}
 if(d.cdfb&&CDSEL){const m=cdSwap(it,cdIdOf(it,CDSEL)||CDSH,d.cdfb);if(!m){toast('لا يوجد تصميم ظاهر بهذا القماش في الإعدادات');return}CDSH=null;d.cdov=m.id}
 if(d.cdrest!=null){if(!CDSEL)return;const id=cdIdOf(it,CDSEL);if(!id)return;cdMissing(it).forEach(k=>{s.ov[k]=id;if(s.ext[CDSEL])s.ext[k]=1;else delete s.ext[k]});save();render(true);return}
 if(d.cdov){if(!CDSEL)return;s.ov[CDSEL]=d.cdov;cdKeep(it,d.cdov);if(!cdHasD(cdModel(it,d.cdov)))delete s.ext[CDSEL];save();render(true);return}
 if(d.cdext!=null){if(!CDSEL||b.disabled)return;if(s.ext[CDSEL])delete s.ext[CDSEL];else s.ext[CDSEL]=1;save();render(true);return}
 CDSH=null;CDSEL=null;CDSEG=null;CDCOR=null;render(true)},true);

/* ---- Settings → المقاسات الافتراضية → «تصاميم المخدات» (held: saved with «حفظ التغييرات») ---- */
let CDED=null,CDERR='';const CD_TN={1:'قطعة واحدة',2:'2 قطع',3:'3 قطع',4:'4 قطع',5:'5 قطع'};
function cdEditor(dis){const L=cdAll();
 if(CDED!=null&&L[CDED]){const i=CDED,m=L[i],n=cdNorm(m),names=n.t===1?['الوجه']:n.t===2?['النصف الأيسر','النصف الأيمن']:n.t===3?['الطرف الأيسر','الوسط','الطرف الأيمن']:n.f.map((_,p)=>p===0?'الطرف الأيسر':p===n.t-1?'الطرف الأيمن':n.t===5&&p===2?'الوسط':'القطعة '+(p+1));
  return `<div class="srow"><button class="nav prev" data-cdback><i data-lucide="chevron-right"></i>تصاميم المخدات</button></div>
  <div class="side"><div class="cdprev">${cdSVG(m,{w:220,lbl:true})}<span class="cdc">${esc(m.c)}</span></div>
  <label class="lbl" for="cdn">اسم الموديل</label><input id="cdn" data-cdn="${i}" value="${esc(cdN(m))}" placeholder="وردة في الوسط" ${dis}>
  <p class="note cderr" id="cderr" ${CDERR?'':'hidden'} style="color:var(--bad)">${esc(CDERR)}</p>
  <div class="dfrow cdnr"><label for="cdtn">عدد قطع الوجه</label><select id="cdtn" data-cdtn="${i}" ${dis}>${[1,2,3,4,5].map(v=>`<option value="${v}"${n.t===v?' selected':''}>${CD_TN[v]}</option>`).join('')}</select></div>
  <span class="lbl">قماش كل قطعة</span>${names.map((nm,p)=>`<div class="dfrow"><span>${nm}</span><div class="segc cdfseg">${['A','B','C'].map(F=>`<button data-cdf="${i}:${p}:${F}" aria-pressed="${n.f[p]===F}" aria-label="${nm} ${F}" ${dis}><span class="cdsw" style="background:${CD_FCOL[F]}">${F}</span></button>`).join('')}</div></div>`).join('')}
  ${n.t===3?`<div class="dfrow"><label for="cdmid">عرض قطعة الوسط (صافي)</label><div class="unit dfin"><input id="cdmid" data-cdmid="${i}" inputmode="decimal" lang="en" dir="ltr" value="${esc(m.mid||CD_MID)}" ${dis}><span>cm</span></div></div><p class="note" style="margin:4px 0 0">القص = الصافي + 2 (1 سم من كل جهة).</p>`:''}
  ${n.t>3?`<span class="lbl">عرض كل قطعة (صافي)</span><div class="cdws">${names.map((nm,p)=>`<label><small>${nm}</small><input data-cdw="${i}:${p}" inputmode="decimal" lang="en" dir="ltr" placeholder="تلقائي" value="${esc((m.w||[])[p]||'')}" ${dis}></label>`).join('')}</div><p class="note" style="margin:6px 0 0">الخانة الفارغة تأخذ حصتها من الباقي بالتساوي. القص = الصافي + 2 (1 سم من كل جهة).</p>`:''}
  <div class="dfrow"><span>يظهر في الطلبيات</span><button class="lksw" role="switch" aria-checked="${!m.hid}" aria-label="يظهر في الطلبيات" data-cdhid="${i}" ${dis}></button></div></div>
  <div class="row"><button class="btn pri" data-cdok ${dis}><i data-lucide="check"></i>تم</button>${m.own?`<button class="btn" data-cddel="${i}" style="color:var(--bad)" ${dis}><i data-lucide="trash-2"></i>حذف الموديل</button>`:''}</div>
  <p class="note">تعديل موديل هنا لا يغيّر الطلبيات المسجلة سابقاً. الموديل الموقوف لا يظهر في الطلبيات الجديدة.</p>`}
 CDED=null;CDERR='';
 return `<div class="srow"><button class="nav prev" data-dft="home"><i data-lucide="chevron-right"></i>الخياطة والمخدات</button></div><h3 class="dfh">تصاميم المخدات</h3>
 <div class="side dfl">${L.map((m,i)=>{const n=cdNorm(m);return `<button class="tmrow cdrow" data-cded="${i}" ${m.hid?'style="opacity:.55"':''}>${cdSVG(m,{w:76})}<span class="grow"><b><span class="cdc">${esc(m.c)}</span> ${esc(cdN(m)||'موديل بدون اسم')}</b>${m.hid?' <small class="tmhid">موقوف</small>':''}<small>${n.t===1?'قطعة واحدة':n.t===2?'2 قطع — نصف ونصف':n.t===3?'3 قطع — الوسط '+cdR(n.mid):CD_TN[n.t]}</small></span><i data-lucide="chevron-left"></i></button>`}).join('')}</div>
 <div class="row"><button class="btn" data-cdadd ${dis}><i data-lucide="plus"></i>موديل جديد</button></div>
 <p class="note">الارتفاع ${CD_H} صافي / ${CD_HC} قص لكل المخدات، وهامش 1 سم لكل حافة تلتقي بقطعة أخرى.</p>`}
function cdCheck(i){const L=cdAll(),m=L[i];if(!m)return'';if(!String(cdN(m)).trim())return 'اكتب اسماً للموديل';const sg=cdSig(m);if(L.some((x,j)=>j!==i&&cdSig(x)===sg))return 'هذا التركيب موجود في موديل آخر';const n=cdNorm(m);if(n.w&&n.w.every(x=>x))return 'اترك قطعة واحدة على الأقل بدون عرض، لتأخذ الباقي حسب طول المخدة';if(n.w&&n.w.reduce((a,b)=>a+b,0)+5*n.w.filter(x=>!x).length>75)return 'مجموع العروض كبير: أصغر مخدة طولها 75';return''}
window.addEventListener('click',async e=>{const b=e.target.closest('[data-cded],[data-cdback],[data-cdok],[data-cdadd],[data-cdf],[data-cdhid],[data-cddel]');if(!b||!b.closest('#app'))return;e.stopPropagation();const d=b.dataset;
 if(d.cded!=null){CDED=+d.cded;CDERR='';render(true);scrollTo(0,0);return}
 if(d.cdback!=null||d.cdok!=null){if(CDED!=null&&CANW()){const er=cdCheck(CDED);if(er){CDERR=er;render(true);return}}CDED=null;CDERR='';render(true);scrollTo(0,0);return}
 if(!CANW()||b.disabled)return;cdMat();const L=settings.cdes;
 if(d.cdadd!=null){const k=Math.max(0,...L.map(m=>+String(m.c||'').replace(/\D/g,'')||0))+1;L.push({id:'cd'+rid(8),c:'م'+k,n:'',t:3,f:['C','A','C'],mid:CD_MID,own:1});CDED=L.length-1;CDERR='';render(true);scrollTo(0,0);return}
 if(d.cdf){const[i,p,F]=d.cdf.split(':'),m=L[+i];if(!m)return;m.f=cdNorm(m).f;m.f[+p]=F}
 else if(d.cdhid!=null){const m=L[+d.cdhid];if(!m)return;if(m.hid)delete m.hid;else m.hid=1}
 else if(d.cddel!=null){const m=L[+d.cddel];if(!m||!m.own)return;if(!(await askDlg({title:'حذف الموديل؟',msg:'الطلبيات المسجلة سابقاً تحتفظ بتصميمها.',ok:'حذف',danger:1})))return;L.splice(+d.cddel,1);CDED=null}
 CDERR='';saveCompany();render(true)},true);
/* the number of pieces, from the list: the design and the plain take turns */
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||t.dataset.cdtn==null||!CANW())return;cdMat();const m=settings.cdes[+t.dataset.cdtn],v=+t.value;if(!m||!CD_TN[v])return;const f=m.f||[],X=f.find(x=>x!=='C')||'A';m.t=v;m.f=v===1?[X]:v===2?[f[0]||'C',X]:Array.from({length:v},(_,i)=>i%2?X:'C');if(v===2&&m.f[0]!=='C')m.f[1]='C';if(v===3)m.mid=m.mid||CD_MID;else delete m.mid;delete m.w;CDERR='';saveCompany();render(true)});
document.addEventListener('input',e=>{const t=e.target,d=t.dataset||{};if(d.cdw!=null&&CANW()){cdMat();const[i,p]=d.cdw.split(':'),m=settings.cdes[+i];if(!m)return;m.w=Array.from({length:+m.t},(_,k)=>(m.w||[])[k]||'');m.w[+p]=t.value.trim();if(!m.w.some(x=>num(x)))delete m.w;const pv=document.querySelector('.cdprev svg');if(pv)pv.innerHTML=cdDraw(m,{lbl:true});return}
 if((d.cdn==null&&d.cdmid==null)||!CANW())return;cdMat();const m=settings.cdes[+(d.cdn!=null?d.cdn:d.cdmid)];if(!m)return;
 if(d.cdn!=null){m.n=t.value;const r=document.getElementById('cderr');if(r)r.hidden=true;CDERR=''}else{m.mid=t.value;const v=num(t.value);if(v>0){const pv=document.querySelector('.cdprev svg');if(pv)pv.innerHTML=cdDraw(m,{lbl:true})}}});

/* ---- the sheet: «تفصيل المخدات» (approved 16/12) ---- */
/* a model card: the drawing once, then one line per net size with its count */
/* 17/12: smaller cards, three to a row, so the models fit on one page */
const cdCardH=sizes=>112+sizes.length*34+8;
/* 17/12 (solution 1): one card per size — the drawing at its real proportions with the cut width written on each piece, and the count in a large badge */
const CD_SZH=94;
/* decision of 18/12 (model 3 «العدد جانبي كبير», chosen on the interactive model): the count in a black column on the side; the cushion drawn as a
   plain rectangle, the same width for every size, each piece with its cut size (width × 60) and its fabric name; under it the back piece.
   No model code or name, no «تم القص» box, no net size. Three cards in a row.
   Then (same day): no back size on the face cards — a section «الظهر · سامبل» under them with one card per back size and its count. */
function cdSizeSVG(d,len,n,two){const W=300,H=CD_SZH,cw=58,x0=14,x1=W-cw-14,y0=14,bh=66,P=cdParts(d,len),tot=P.reduce((t,p)=>t+p.net,0)||1;
 let g=`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`,x=x0,tx='';
 g+=`<rect x="${W-cw}" y="0" width="${cw}" height="${H}" fill="#111111"/><text x="${W-cw/2}" y="${H/2-16}" font-size="13" font-weight="700" text-anchor="middle" fill="#FFFFFF">العدد</text><text x="${W-cw/2}" y="${H/2+20}" font-size="34" font-weight="700" text-anchor="middle" fill="#FFFFFF" direction="ltr">${n}</text>`;
 P.forEach((p,k)=>{const w=(x1-x0)*p.net/tot,t=cdR(p.net+2*CD_SA)+' × '+CD_HC,fs=Math.min(17,(w-6)/(t.length*.62)),ns=Math.max(7,Math.min(12,fs*.8));
  g+=`<rect x="${x.toFixed(1)}" y="${y0}" width="${w.toFixed(1)}" height="${bh}" fill="${CD_FCOL[p.f]}" stroke="#3E5C55" stroke-width="1.4"/>`;
  if(P.length>3){/* narrow pieces: the width large, the height under it */const X=(x+w/2).toFixed(1),q=cdR(p.net+2*CD_SA),z=Math.min(19,(w-4)/(q.length*.6)),nm=cdFN(p.f,two),zn=Math.max(6.5,Math.min(11,(w-3)/(nm.length*.55)));tx+=`<text x="${X}" y="${y0+25}" font-size="${z.toFixed(1)}" font-weight="700" text-anchor="middle" fill="#111111" direction="ltr">${q}</text><text x="${X}" y="${y0+41}" font-size="${Math.min(12,(w-4)/2.7).toFixed(1)}" font-weight="700" text-anchor="middle" fill="#111111" direction="ltr">×\u00a0${CD_HC}</text><text x="${X}" y="${y0+57}" font-size="${zn.toFixed(1)}" font-weight="700" text-anchor="middle" fill="#111111">${nm}</text>`;x+=w;return}
  tx+=`<text x="${(x+w/2).toFixed(1)}" y="${y0+bh/2+fs*.1}" font-size="${fs.toFixed(1)}" font-weight="700" text-anchor="middle" fill="#111111" direction="ltr">${t.replace(/ /g,'\u00a0')}</text><text x="${(x+w/2).toFixed(1)}" y="${y0+bh/2+fs*.1+ns+4}" font-size="${ns.toFixed(1)}" font-weight="700" text-anchor="middle" fill="#111111">${cdFN(p.f,two)}</text>`;x+=w});
 return g+tx+'</svg>'}
function cdCardSVG(d,sizes){const W=300,top=112,H=cdCardH(sizes);
 return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><g transform="translate(66,2) scale(1.2)">${cdDraw(d,{lbl:true})}</g>`+
  sizes.map(([l,n],j)=>{const y=top+22+j*34;return `<line x1="14" y1="${y+10}" x2="${W-14}" y2="${y+10}" stroke="#cfcfcf" stroke-width="1" stroke-dasharray="3 3"/><text x="${W-18}" y="${y}" font-size="23" font-weight="700" text-anchor="end" fill="#111111" direction="ltr">${cdR(l)} × ${CD_H}</text><text x="18" y="${y}" font-size="23" font-weight="700" text-anchor="start" fill="#3E5C55" direction="ltr">× ${n}</text>`}).join('')+'</svg>'}
/* 01/01 (asked): one picture per seat for the worker — the seat with its seams, then every piece to scale with its cut sizes. The hatches are those of the sheet;
   one flower on each design piece shows where its head goes. Seats that are alike share a card, with their count */
const cdFlw=(x,y,k,rot)=>`<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${rot?-90:0}) scale(${k.toFixed(2)})"><path d="M0 -1 L0 11" stroke="#111111" stroke-width="1.8" fill="none"/><path d="M0 9 C-6 8 -7 4 -7 2 C-3 3 0 5 0 9 M0 7 C5 6 7 3 7 0 C3 1 0 3 0 7" fill="#111111"/><path d="M-6 -10 L-3 -6 L0 -11 L3 -6 L6 -10 C7 -3 4 0 0 0 C-4 0 -7 -3 -6 -10 Z" fill="#111111"/></g>`;
function cdSeatCards(it,c){const G=new Map();cdSeat(it,c).forEach(x=>{const k=x.Z.map(z=>z.f+z.n+cdR(z.l)).join('|');G.has(k)?G.get(k).n++:G.set(k,{...x,n:1})});return[...G.values()]}
const CD_SCH=430;
function cdSeatSVG(it,x,two){const W=700,D=num(it.depth)||75,H=num(it.height)||27,ink='#111111',F=v=>v.toFixed(1),FC={C:'#ffffff'},ln=(a,b,p,q,w,o='')=>`<line x1="${F(a)}" y1="${F(b)}" x2="${F(p)}" y2="${F(q)}" stroke="${ink}" stroke-width="${w}" ${o}/>`,
  tx=(X,Y,t,z,o='')=>`<text x="${F(X)}" y="${F(Y)}" font-size="${F(z)}" font-weight="700" text-anchor="middle" fill="${ink}" ${o}>${t}</text>`,
  poly=(P,f)=>`<polygon points="${P.map(p=>F(p[0])+','+F(p[1])).join(' ')}" fill="${f}" stroke="${ink}" stroke-width="1.4"/>`,
  /* the hatch of a fabric on a w × h face, through the map M */
  hat=(f,w,h,M,st)=>{let g='';const seg=(a,b,p,q)=>{const u=M(a,b),v=M(p,q);g+=`<line x1="${F(u[0])}" y1="${F(u[1])}" x2="${F(v[0])}" y2="${F(v[1])}" stroke="#8a8a8a" stroke-width=".8"/>`};
   if(f==='D')for(let t=st;t<h-.1;t+=st)seg(0,t,w,t);else if(f!=='C')for(let t=st;t<w+h-.1;t+=st){seg(Math.max(0,t-h),Math.min(t,h),Math.min(t,w),Math.max(0,t-w));if(f==='B')seg(Math.max(0,t-h),h-Math.min(t,h),Math.min(t,w),h-Math.max(0,t-w))}return g},
  hd=(a,b,y,t,z=15)=>ln(a,y,b,y,1.1)+ln(a,y-4,a,y+4,1.1)+ln(b,y-4,b,y+4,1.1)+tx((a+b)/2,y-5,t,Math.min(z,Math.max(9,(b-a)/(String(t).length*.62)))),vd=(X,a,b,t,z=15)=>ln(X,a,X,b,1.1)+ln(X-4,a,X+4,a,1.1)+ln(X-4,b,X+4,b,1.1)+`<text x="${F(X-5)}" y="${F((a+b)/2)}" font-size="${z}" font-weight="700" text-anchor="middle" fill="${ink}" transform="rotate(-90 ${F(X-5)} ${F((a+b)/2)})">${t}</text>`;
 let g=`<rect x="0" y="0" width="${W}" height="${CD_SCH}" fill="#fefefe" stroke="${ink}" stroke-width="1.6"/><rect x="0" y="0" width="${W}" height="36" fill="${ink}"/><text x="${W-150}" y="25" font-size="19" font-weight="700" text-anchor="middle" fill="#fefefe">سداري ${cdR(x.len)} × ${cdR(D)} × ${cdR(H)}</text><text x="70" y="25" font-size="19" font-weight="700" text-anchor="middle" fill="#fefefe">العدد ${x.n}</text>`;
 /* the seat */
 {const L=x.len,k=Math.min(290/(L+D*.32),.95),q=.5,sh=.32,X0=372+D*sh*k,Y0=56,T=(a,v)=>[X0+(a-v*sh)*k,Y0+v*q*k],xf=X0-D*sh*k,yf=Y0+D*q*k;let a=0;
  x.Z.forEach(z=>{const b=a+z.l,w=z.l;g+=poly([T(a,0),T(b,0),T(b,D),T(a,D)],z.f==='C'?'#ffffff':'#f4f4f4')+poly([[xf+a*k,yf],[xf+b*k,yf],[xf+b*k,yf+H*k],[xf+a*k,yf+H*k]],z.f==='C'?'#ffffff':'#f4f4f4');const a0=a;
   g+=hat(z.f,w,D,(u,v)=>T(a0+u,v),13)+hat(z.f,w,H,(u,v)=>[xf+(a0+u)*k,yf+v*k],13);if(x.Z.length>1&&w*k>14)g+=hd(xf+a*k,xf+b*k,yf+H*k+22,cdR(w),13);a=b});
  g+=poly([T(L,0),T(L,D),[T(L,D)[0],yf+H*k],[T(L,0)[0],Y0+H*k]],'#dddddd')+hd(xf,xf+L*k,yf+H*k+(x.Z.length>1?46:22),cdR(L),15)}
 /* the plain back and the two ends */
 {const w=x.len+2*CD_SA,e=D+2*CD_SA,h=H+2*CD_SA,k=Math.min(280/w,280/(e*2+22),1.25),X=44;let y=80;const N=cdFN('C',two);
  g+=tx(X+140,y-22,'الظهر · '+N+' · 1',14)+hd(X,X+w*k,y,cdR(w))+`<rect x="${X}" y="${y+7}" width="${F(w*k)}" height="${F(h*k)}" fill="#ffffff" stroke="${ink}" stroke-width="1.4"/>`+vd(X-10,y+7,y+7+h*k,cdR(h),13);
  y+=h*k+54;g+=tx(X+140,y-22,'الجناب · '+N+' · 2',14);const g2=22;[0,1].forEach(i=>{const xx=X+i*(e*k+g2);g+=hd(xx,xx+e*k,y,cdR(e),14)+`<rect x="${F(xx)}" y="${y+7}" width="${F(e*k)}" height="${F(h*k)}" fill="#ffffff" stroke="${ink}" stroke-width="1.4"/>`});g+=vd(X-10,y+7,y+7+h*k,cdR(h),13)}
 /* the pieces of the top and the front, in the order they are sewn */
 {const n=x.Z.length,gp=n>7?6:14,sm=x.Z.reduce((t,z)=>t+z.l+2*CD_SA,0),k=Math.min((W-70-gp*(n-1))/sm,1.12),y=CD_SCH-12-CD_SEAT*k;let X=44+(W-70-(sm*k+gp*(n-1)))/2;g+=ln(14,y-46,W-14,y-46,.6)+tx(W/2,y-30,'قطع الفوق والقدّام بالترتيب، من اليسار إلى اليمين',14)+vd(X-10,y,y+CD_SEAT*k,CD_SEAT);
  x.Z.forEach(z=>{const w=(z.l+2*CD_SA)*k,h=CD_SEAT*k,x0=X,ds=z.f!=='C',tn=ds&&z.l+2*CD_SA>cdFW(it,z.f),nm=[z.n,cdFN(z.f,two)].filter(Boolean),zz=Math.min(15,(w-5)/(Math.max(...nm.map(t=>t.length))*.66)),bh=nm.length*(zz+3)+6,cy=y+h*(ds?.66:.5);
   g+=hd(x0,x0+w,y-7,cdR(z.l+2*CD_SA),16)+`<rect x="${F(x0)}" y="${F(y)}" width="${F(w)}" height="${F(h)}" fill="#ffffff" stroke="${ink}" stroke-width="1.6"/>`+hat(z.f,w,h,(u,v)=>[x0+u,y+v],13);
   if(ds){const fk=Math.min(1.7,w/26);g+=`<rect x="${F(x0+w/2-12*fk)}" y="${F(y+h*.3-13*fk)}" width="${F(24*fk)}" height="${F(27*fk)}" fill="#fefefe"/>`+cdFlw(x0+w/2,y+h*.3,fk,tn)}
   if(zz>=6){const bw=Math.max(...nm.map(t=>t.length))*zz*.6+6;g+=`<rect x="${F(x0+Math.max(1,(w-bw)/2))}" y="${F(cy-bh/2)}" width="${F(Math.min(w-2,bw))}" height="${F(bh)}" fill="${ds?'#fefefe':'#ffffff'}"/>`;nm.forEach((t,i)=>g+=tx(x0+w/2,cy-bh/2+(i+1)*(zz+3)-1,t,zz))}X+=w+gp})}
 return`<svg viewBox="0 0 ${W} ${CD_SCH}" width="${W}" height="${CD_SCH}">${g}</svg>`}
/* the fabric: lanes along the roll, the rest of the width kept */
/* the fabric: lanes along the roll, the rest of the width kept — drawn to real scale (17/12): one scale for the length and the width */
const cdLaneS=pl=>Math.min(680/Math.max(...pl.parts.map(p=>p.len),60),440/pl.W),cdLaneH=pl=>Math.round(8+pl.W*cdLaneS(pl)+34);
/* 17/12: one part of the layout, real scale. Faint arrows = the nap along the roll; the dark edge of a piece = its top (wall side);
   red dashed = a straight cut across the whole width; grey = fabric left over */
function cdLaneSVG(f,pl,pi){const W=700,s=cdLaneS(pl),FW=pl.W*s,top=8,H=cdLaneH(pl),P=pl.parts[pi||0],PL=P.len,col=CD_FCOL[f],ink='#3E5C55',X=x=>10+(x-P.from)*s;
 let g=`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect x="10" y="${top}" width="${(PL*s).toFixed(1)}" height="${FW.toFixed(1)}" fill="#E4E1DA" stroke="#999999" stroke-width="1"/>`;
 const fs0=Math.max(10,Math.min(15,CD_HC*s*.26));
 pl.placed.filter(r=>r.x>=P.from-1e-6&&r.x<P.to-1e-6).forEach(r=>{const o=r.o,x=X(r.x),y=top+r.y*s,w=r.a*s,h=r.b*s,fill=r.rot?'#F7D9CC':o.back?'#FFFFFF':col;
  g+=`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${fill}" stroke="${ink}" stroke-width="1"/>`;
  if(!o.back&&!r.rot&&!o.roll)g+=`<line x1="${(x+1.2).toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x+1.2).toFixed(1)}" y2="${(y+h).toFixed(1)}" stroke="${ink}" stroke-width="2.6"/>`;
  const num=cdR(o.cut)+((o.h||CD_HC)>CD_HC?' × '+(o.h||CD_HC):''),fs=Math.min(fs0,(w-4)/(num.length*.62),h/2.6),nm=o.name==='امتداد على الإسفنج'?'امتداد':o.name==='وجه مخدة زاوية'?'وجه زاوية':o.name||'',nf=Math.min(fs*.8,11),showN=nm&&nm.length*nf*.55<w-4&&h>fs*2.4;
  if(fs>=6){if(showN)g+=`<text x="${(x+w/2).toFixed(1)}" y="${(y+h/2-fs*.35).toFixed(1)}" font-size="${nf.toFixed(1)}" text-anchor="middle" fill="${ink}">${esc(nm)}</text>`;
   g+=`<text x="${(x+w/2).toFixed(1)}" y="${(y+h/2+(showN?fs*.85:fs*.35)).toFixed(1)}" font-size="${fs.toFixed(1)}" font-weight="700" text-anchor="middle" fill="#111111">${num.replace(/ /g,'\u00a0')}</text>`}});
 {const st=Math.max(14,22*s/1.6);for(let ax=10+st/2;ax<10+PL*s;ax+=st)for(let ay=top+st/2;ay<top+FW;ay+=st)g+=`<path d="M${(ax-4).toFixed(1)} ${ay.toFixed(1)} L${(ax+4).toFixed(1)} ${ay.toFixed(1)} M${(ax+1.5).toFixed(1)} ${(ay-2.5).toFixed(1)} L${(ax+4).toFixed(1)} ${ay.toFixed(1)} L${(ax+1.5).toFixed(1)} ${(ay+2.5).toFixed(1)}" stroke="${ink}" stroke-width="0.9" fill="none" opacity="0.25"/>`}
 pl.cuts.filter(c=>c>P.from+1e-6&&c<P.to-1e-6).forEach(c=>{const v=X(c).toFixed(1);g+=`<line x1="${v}" y1="${(top-7).toFixed(1)}" x2="${v}" y2="${(top+FW+7).toFixed(1)}" stroke="#c0392b" stroke-width="1.4" stroke-dasharray="5 3"/>`});
 g+=`<text x="${(10+Math.max(PL*s,600)/2).toFixed(1)}" y="${H-8}" font-size="13" font-weight="700" text-anchor="middle" fill="#333333">${pl.parts.length>1?'طول الجزء':'طول الثوب'} ${cdR(PL)} cm · عرض الثوب ${cdR(pl.W)} · الوبر على طول الثوب · بالمقياس الحقيقي</text></svg>`;return g}
/* 18/12: the sheet's layout — black and white, a ruler of the straight cuts above the roll, each piece with its two sizes on its
   own edges (bottom = along the roll, side = across it), the left-over size in the grey, no caption under it */
const cdLaneBH=pl=>Math.round(34+pl.W*cdLaneS(pl)+10);
function cdLaneBW(f,pl,pi){const W=700,s=cdLaneS(pl),FW=pl.W*s,top=34,H=cdLaneBH(pl),P=pl.parts[pi||0],PL=P.len,ink='#111111',X=x=>10+(x-P.from)*s,F=v=>v.toFixed(1),Z=1.2;
 let g=`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect x="10" y="${top}" width="${F(PL*s)}" height="${F(FW)}" fill="#D4D4D4" stroke="${ink}" stroke-width="1"/>`;
 const here=pl.placed.filter(r=>r.x>=P.from-1e-6&&r.x<P.to-1e-6),fs0=Math.max(10,Math.min(13*Z,CD_HC*s*.3));
 /* left-over under each strip between two cuts */
 {const cs=[P.from,...pl.cuts.filter(c=>c>P.from+1e-6&&c<P.to-1e-6),P.to];for(let i=0;i<cs.length-1;i++){const a=cs[i],b=cs[i+1],u=Math.max(0,...here.filter(r=>r.x>=a-1e-6&&r.x<b-1e-6).map(r=>r.y+r.b)),rest=pl.W-u;if(rest>=8&&b-a>=20){const t='باقي '+cdR(rest)+' × '+cdR(b-a),z=Math.min(10.5*Z,(b-a)*s/(t.length*.5),rest*s*.7);if(z>=6)g+=`<text x="${F(X(a)+(b-a)*s/2)}" y="${F(top+u*s+rest*s/2+z*.35)}" font-size="${F(z)}" font-weight="700" text-anchor="middle" fill="#444444">${t.replace(/ /g,'\u00a0')}</text>`}}}
 here.forEach(r=>{const o=r.o,x=X(r.x),y=top+r.y*s,w=r.a*s,h=r.b*s;
  g+=`<rect x="${F(x)}" y="${F(y)}" width="${F(w)}" height="${F(h)}" fill="${r.rot?'#9A9A9A':'#FFFFFF'}" stroke="${ink}" stroke-width="1.2"/>`;
  if(!o.back&&!r.rot&&!o.roll)g+=`<line x1="${F(x+1.5)}" y1="${F(y)}" x2="${F(x+1.5)}" y2="${F(y+h)}" stroke="${ink}" stroke-width="3.2"/>`;
  const st=Math.max(16,22*s/1.6);for(let ax=x+st/2;ax<x+w-5;ax+=st)for(let ay=y+st/2;ay<y+h-5;ay+=st)g+=`<path d="M${F(ax-4)} ${F(ay)} L${F(ax+4)} ${F(ay)} M${F(ax+1.5)} ${F(ay-2.5)} L${F(ax+4)} ${F(ay)} L${F(ax+1.5)} ${F(ay+2.5)}" stroke="${ink}" stroke-width="0.9" fill="none" opacity="0.2"/>`;
  const e=Math.min(fs0,w/3.2,h/(h<fs0*4?3.7:2.2)),nm=o.name==='امتداد على الإسفنج'?'امتداد':o.name==='وجه مخدة زاوية'?'وجه زاوية':o.name||'',nz=Math.min(e*.85,(w-e*1.6)/(Math.max(nm.length,1)*.5));
  if(e>=5.5){g+=`<text x="${F(x+w/2)}" y="${F(y+h-4)}" font-size="${F(e)}" font-weight="700" text-anchor="middle" fill="${ink}">${cdR(r.a)}</text>`;
   g+=`<text x="${F(x+w-4)}" y="${F(y+h/2)}" font-size="${F(e)}" font-weight="700" text-anchor="middle" fill="${ink}" transform="rotate(-90 ${F(x+w-4)} ${F(y+h/2)})">${cdR(r.b)}</text>`}
  if(nm&&nz>=5.5&&h>e*2.4+nz)g+=`<text x="${F(x+w/2-e*.4)}" y="${F(y+(h-e)/2+nz*.35)}" font-size="${F(nz)}" font-weight="700" text-anchor="middle" fill="${ink}">${esc(nm)}</text>`});
 /* the ruler: a tick every 10 cm, the place of each straight cut written on it */
 {const ry=top-6;g+=`<line x1="10" y1="${ry}" x2="${F(10+PL*s)}" y2="${ry}" stroke="${ink}" stroke-width="1"/>`;for(let t=0;t<=PL+1e-6;t+=10)g+=`<line x1="${F(10+t*s)}" y1="${ry}" x2="${F(10+t*s)}" y2="${ry-(t%50?3:6)}" stroke="${ink}" stroke-width="0.7"/>`;
  const marks=[P.from,...pl.cuts.filter(c=>c>P.from+1e-6&&c<P.to-1e-6),P.to];let lastX=-99;marks.forEach((c,i)=>{const v=X(c),t=cdR(c-P.from);if(v-lastX<t.length*7.5+6)return;lastX=v;g+=`<text x="${F(v)}" y="${ry-9}" font-size="${F(11*Z)}" font-weight="700" text-anchor="${i===0?'start':i===marks.length-1?'end':'middle'}" fill="${ink}">${t}</text>`})}
 pl.cuts.filter(c=>c>P.from+1e-6&&c<P.to-1e-6).forEach(c=>{const v=F(X(c));g+=`<line x1="${v}" y1="${top-6}" x2="${v}" y2="${F(top+FW+7)}" stroke="${ink}" stroke-width="1.5" stroke-dasharray="6 3"/>`});
 return g+'</svg>'}
function cdSheet(it,c,T,B){const G=cdGroups(it,c);if(!G.length)return false;const fab=it.cfab||{},two=cdTwo(it),SP=scPieces(it,c),P=cdPieces(it,c).concat(SP.filter(p=>CD_FORD.includes(p.f))),used=CD_FORD.filter(f=>P.some(p=>p.f===f));
 B.push({brk:true},bHead('تفصيل المخدات'),bGap(4));
 /* 17/12: the salon with its cushions outside, each with its design and code, as in the order */
 {const sv=cdPlanSVG(it,c,true),m=/height="(\d+)"/.exec(sv),h=Math.min(560,m?+m[1]:400);B.push(bDiag([{cap:'مكان المخدات على الصالون',w:700,h,mk:()=>planStrEl(sv,'cush')}],1),bGap(6));
  /* 17/12: the same plan again, with the cut size written on each piece laid on the foam (extensions, مضمة) */
  if(cdExt(it,c).length||cdMads(it,c).length||Object.values((it.cdes||{}).sf||{}).length){const sv2=cdPlanSVG(it,c,true,true);B.push(bDiag([{cap:'مقاسات القطع على الإسفنج (القياس الصافي، والسامبل بالرمادي)',w:700,h,mk:()=>planStrEl(sv2,'cush')}],1),bGap(6))}}
 {const K=cdSeatCards(it,c);if(K.length){B.push({brk:true},bHead('تفصيل السداري'),bGap(4),...bPara('كل قطعة بقياس القص، ومعها الخياطة. رأس الوردة جهة الظهر، مثل المخدة.',{size:PFS.body,b:true}),bGap(4));if(K.some(x=>x.Z.some(z=>z.f!=='C'&&z.l+2*CD_SA>cdFW(it,z.f))))B.push(...bPara('القطعة الأطول من عرض القماش تُقص قطعة واحدة، والوردة فيها على جنب كما في الرسم.',{size:PFS.body}),bGap(4));K.forEach(x=>B.push(bDiag([{w:700,h:CD_SCH,mk:()=>strSvgEl(cdSeatSVG(it,x,two))}],1),bGap(8)))}}
 {const K=ccCards(it,c);if(K.length){B.push({brk:true},bHead('تفصيل الزاوية'),bGap(4),...bPara('أ و ب قطعة وحدة. ج و د والمثلثات من الهدر. رأس الوردة جهة الظهر.',{size:PFS.body,b:true}),bGap(4));K.forEach(x=>B.push(bDiag([{w:700,h:CC_H,mk:()=>strSvgEl(ccSVG(it,x,two))}],1),bGap(8)))}}
 B.push(...bPara('الخياطة: '+swOf(it).n+' · '+swDesc(swOf(it)),{size:PFS.body,b:swBl(it)}),bGap(4));
 if(!sF(it)&&!fsOk(it)&&!fsOld(it))B.push(...bPara(it.shape==='X'?'القماش غير محدد: لا يُقص أي قماش قبل كتابة رقمه في الطلبية.':'القماش غير معتمد: لا يُقص أي قماش قبل اعتماده في صفحة 3D.',{size:PFS.body+2,b:true}),bGap(4));
 /* 26/12: the order no longer asks for the designs, so a sheet with some of them missing says it */
 {const n=cdMissing(it).length;if(n)B.push(...bPara(`باقي ${n} ${n===1?'مخدة':'مخدات'} بدون تصميم، يُختار في صفحة 3D.`,{size:PFS.body+2,b:true}),bGap(4))}
 T('الأقمشة'+(it.fsel&&it.fsel.n?' · '+it.fsel.n+(fsMod(it)?' (معدّلة)':''):''),[.18,.3,.32,.2],['القماش','النوع','رقم القماش','العرض'],used.map(f=>[{t:cdLet(f),swatch:CD_FCOL[f],hatch:f},cdFN(f,two),fab[f]||'لم يُحدَّد',cdR(cdFW(it,f))+' cm']));
 B.push(...bPara(`الارتفاع ${CD_H} صافي / ${CD_HC} قص · هامش 1 سم لكل حافة تلتقي بقطعة أخرى`,{size:PFS.sm,c:PC.m}),bGap(6));
 const cells=[],BKS=new Map();G.forEach(g=>g.sizes.forEach(([l,n])=>{BKS.set(l,(BKS.get(l)||0)+n);cells.push({w:300,h:CD_SZH,mk:()=>planStrEl(cdSizeSVG(g.d,l,n,two),'cush')})}));
 /* 17/12: the corner cushions drawn like the others, one card per corner fabric, with the count of each size */
 {const ZG=new Map();cdCorners(it).forEach(z=>z.cush.forEach((q,j)=>{const f=JSON.stringify(cdNorm(cdCoM(it,z,j))),g=ZG.get(f)||new Map();g.set(q.len,(g.get(q.len)||0)+1);ZG.set(f,g)}));
  ZG.forEach((m,f)=>{const sizes=[...m].sort((a,b)=>b[0]-a[0]),n=sizes.reduce((t,x)=>t+x[1],0);sizes.forEach(([l,k])=>{BKS.set(l,(BKS.get(l)||0)+k);cells.push({w:300,h:CD_SZH,mk:()=>planStrEl(cdSizeSVG(JSON.parse(f),l,k,two),'cush')})})})}
 const bcells=[...BKS].sort((a,b)=>b[0]-a[0]).map(([l,n])=>({w:300,h:CD_SZH,mk:()=>planStrEl(cdSizeSVG({t:1,f:['C']},l,n),'cush')}));
 /* decision of 18/12: the model cards always on one page — more cards per row (3 → 6) until they all fit on a full page */
 {const AV=PH-PMG-6-PBOT,mk=c=>{const items=[bHead('الموديلات والمقاسات')];const add=A=>{for(let k=0;k<A.length;k+=c){const row=A.slice(k,k+c);while(row.length<c)row.push({blank:true,w:1,h:1});items.push(bDiag(row,c),bGap(4))}};add(cells);if(bcells.length){items.push(bGap(6),bHead('الظهر · '+CD_FNAME.C));add(bcells)}return items},H=it=>it.reduce((t,x)=>t+(x.gap!=null?x.gap:x.h),0);
  let items=mk(3);for(let c=4;c<=6&&H(items)>AV;c++)items=mk(c);B.push({group:true,items})}
 if(swBl(it))B.push(...bPara(`البليزة: لكل مخدة كبيرة جنبان ${cdR(swG(it)+2*CD_SA)} × ${CD_HC} سامبل (في قطع القص ومخطط القص)`,{size:PFS.sm,c:PC.m}),bGap(4));
 /* 21/12: the small cushions chosen in 3D — one line per kind, shape and fabrics; their pieces go with the others (plain colours in their own table) */
 {const L=scList(it,c);if(L.length){const R=new Map();L.forEach(q=>{const k=[q.k,q.L.s,q.L.s==='p'?'':q.L.f,q.L.b].join('|');R.set(k,(R.get(k)||0)+1)});
  T('المخدات الصغيرة',[.3,.16,.22,.2,.12],['النوع','الشكل','القماش العلوي / الغطاء','القماش','العدد'],[...R].map(([k,n])=>{const[kk,sh,f,b]=k.split('|');return[SC_NM[kk]+' '+SC_M[kk][0]+'×'+SC_M[kk][1],SC_S[sh],f?scFN(f,two):'—',scFN(b,two),String(n)]}));
  B.push(...bPara('هامش 1 سم لكل حافة · الظهر سامبل · '+(L.some(q=>q.L.s!=='p')?'ارتفاع الغطاء والجزء العلوي مؤقت (حسب الرسم) إلى أن يُحدَّد':''),{size:PFS.sm,c:PC.m}),bGap(6));
  const Z=new Map();SP.filter(p=>!CD_FORD.includes(p.f)).forEach(p=>{const k=[p.f,p.name,p.cut,p.h].join('|');Z.set(k,(Z.get(k)||0)+1)});
  if(Z.size){T('قماش سادة للمخدات الصغيرة',[.24,.34,.14,.14,.14],['اللون','القطعة','القص','الارتفاع','العدد'],[...Z].map(([k,n])=>{const[f,nm,cu,h]=k.split('|');return[scFN(f,two),nm,cu,h,String(n)]}));B.push(bGap(6))}}}
 /* 17/12: no table of the corner cushions (their cards above say it) */
 const R=new Map();P.forEach(p=>{if(p.set)return;const k=p.f+'|'+p.name+'|'+p.cut+'|'+p.h;R.set(k,(R.get(k)||0)+1)});
 const ord={A:0,B:1,D:1.5,C:2},nm={'وجه كامل':0,'وجه وسط':1,'نصف وردة':2,'نصف اكسسوار':3,'نصف اكسسوار 2':3,'امتداد على الإسفنج':4,'مضمة':4.5,'زاوية أ + ب':4.51,'زاوية ج و د':4.52,'زاوية ج و د (1)':4.52,'زاوية ج و د (2)':4.53,'زاوية مثلث':4.54,'ظهر الزاوية':7.65,'إسفنج الجلسة':-1,'وجه مخدة زاوية':4.7,'وجه طرف':5,'نصف سامبل':6,'ظهر':7,'جنب':7.5,'ظهر السداري':7.6,'جنب السداري':7.7};
 /* 17/12: the cut pieces on their own page, in two tables side by side */
 /* 18/12: the cut pieces as a worker's checklist — one section per fabric under a black head (big fabric square, letter, name, total), then a line per piece with a «تم القص» box */
 {const RR=[...R].map(([k,n])=>{const[f,name,cut,h]=k.split('|');return{f,name,cut:+cut,h:+h,n}}).sort((a,b)=>ord[a.f]-ord[b.f]||(nm[a.name]??9)-(nm[b.name]??9)||b.cut-a.cut);
  var sq=(pg,x0,y0,z,hk,white)=>{const bx=MIR()?PW-x0-z:x0,ln=(a,b,c,e)=>`${nf(a)} ${nf(b)} m ${nf(c)} ${nf(e)} l S `;let o=`q ${hk==='C'?hx('#E4E4E4'):'1 1 1'} rg ${nf(bx)} ${nf(y0)} ${nf(z)} ${nf(z)} re f ${nf(bx)} ${nf(y0)} ${nf(z)} ${nf(z)} re W n ${hx('#111111')} RG .6 w `;if(hk==='D')for(let t=4;t<z;t+=4.5)o+=ln(bx,y0+t,bx+z,y0+t);else if(hk!=='C')for(let t=-z;t<=z;t+=hk==='B'?6:4.5){o+=ln(bx+t,y0,bx+t+z,y0+z);if(hk==='B')o+=ln(bx+t,y0+z,bx+t+z,y0)}pg.ops.push(o+'Q\n');pRect(pg,x0,y0,z,z,{stroke:white?'#ffffff':'#111111',lw:1})};
  const FS=16,RH=30,xN=XR-12,xC=XR-PCW*.52,xH=XR-PCW*.68,xQ=XR-PCW*.82,xB=PMG+PCW*.07;
  B.push({brk:true},bHead('قطع القص'),bGap(4));
  CD_FORD.forEach(f=>{const rows=RR.filter(r=>r.f===f);if(!rows.length)return;const tot=rows.reduce((t,r)=>t+r.n,0),items=[];
   items.push({h:40,keep:true,draw:(P,pg,y)=>{pRect(pg,PMG,y-38,PCW,36,{fill:'#111111'});sq(pg,XR-34,y-34,28,f,true);pText(P,pg,cdLet(f)+' · '+cdFN(f,two)+(fab[f]?' · '+fab[f]:''),XR-44,y-26,{size:FS+2,bold:true,color:'#ffffff',align:'r'});pText(P,pg,'المجموع '+tot+' قطعة',PMG+10,y-25,{size:FS-2,bold:true,color:'#ffffff',align:'l'})}});
   items.push({h:22,keep:true,draw:(P,pg,y)=>{pRect(pg,PMG,y-22,PCW,22,{fill:'#E4E4E4'});const o={size:11.5,bold:true,color:'#111111'};pText(P,pg,'القطعة',xN,y-15,Object.assign({align:'r'},o));pText(P,pg,'القص',xC,y-15,Object.assign({align:'c'},o));pText(P,pg,'الارتفاع',xH,y-15,Object.assign({align:'c'},o));pText(P,pg,'العدد',xQ,y-15,Object.assign({align:'c'},o));pText(P,pg,'تم القص',xB,y-15,Object.assign({align:'c'},o))}});
   rows.forEach(r=>items.push({h:RH,draw:(P,pg,y)=>{const nmx=r.name==='امتداد على الإسفنج'?'امتداد':r.name==='وجه مخدة زاوية'?'وجه زاوية':r.name;pText(P,pg,nmx,xN,y-20,{size:FS,bold:true,align:'r'});pText(P,pg,cdR(r.cut),xC,y-21,{size:FS+3,bold:true,align:'c',rtl:false});pText(P,pg,String(r.h),xH,y-20,{size:FS,align:'c',rtl:false});pRect(pg,xQ-17,y-RH+4,34,RH-8,{fill:'#111111',r:3});pText(P,pg,String(r.n),xQ,y-21,{size:FS+2,bold:true,color:'#ffffff',align:'c',rtl:false});pRect(pg,xB-9,y-RH+6,18,18,{stroke:'#111111',lw:1.4});pLine(pg,PMG,y-RH,XR,y-RH,'#999999',.6)}}));
   B.push(rows.length<=22?{group:true,items}:items,bGap(12));if(Array.isArray(B[B.length-2]))B.splice(B.length-2,1,...B[B.length-2])})}
 /* 18/12: every fabric on its own page under a black head (square, letter, name); the parts of one fabric stay together */
 const tot=[];used.forEach((f,q)=>{const pl=cdLanes(P.filter(p=>p.f===f&&!p.in).map(p=>({cut:p.cut,name:p.name,h:p.h,f})),cdFW(it,f)),m=(pl.len/100).toFixed(2),N=pl.parts.length;tot.push([{t:cdLet(f),swatch:CD_FCOL[f],hatch:f},fab[f]||cdFN(f,two),m+' م',Math.round(pl.waste*100)+'%']);
  const h=cdLaneBH(pl),fh={h:42,keep:true,draw:(Pp,pg,y)=>{pRect(pg,PMG,y-38,PCW,36,{fill:'#111111'});sq(pg,XR-34,y-34,28,f,true);pText(Pp,pg,cdLet(f)+' · '+cdFN(f,two)+(fab[f]?' · '+fab[f]:''),XR-44,y-26,{size:18,bold:true,color:'#ffffff',align:'r'})}};
  B.push({brk:true});
  pl.parts.forEach((pt,i)=>{const dg=bDiag([Object.assign({w:700,h,mk:()=>strSvgEl(cdLaneBW(f,pl,i))},N>1?{cap:`الجزء ${i+1} من ${N}`}:{})],1);B.push(!i?{group:true,items:[bHead('مخطط القص على الثوب'),bGap(4),fh,dg]}:dg,bGap(6))});
  if(pl.warn)B.push(...bPara(`تنبيه: ${pl.warn} قطعة في قماش ${cdFN(f,two)} أطول من عرض الثوب (${cdR(cdFW(it,f))})، وُضعت بالعرض (الرمادي الغامق) فيكون وبرها عرضياً.`,{size:PFS.sm,c:PC.dgo}),bGap(6))});
 /* 18/12: no consumption table on the sheet (asked) */
 return true}
/* 21/12: the small cushions (chosen on the trial). Placed in 3D; kept in it.scu = {hide, off, k: look per kind, o: look per cushion}.
   Kinds: m = oblong between two large cushions, f / b = front / back square at a triangular corner. Look {s: shape, f: flap or upper fabric, b: fabric of the cushion}. */
const SC_Z=[['عنابي','#8e1230'],['ذهبي','#b8954a'],['زيتي','#5d6238'],['كحلي','#1d2f5c'],['زمردي','#0f5a4c'],['بني','#5f4330'],['وردي','#b9838a'],['أسود','#26262a']],SC_D={m:{s:'v',f:'B',b:'z0'},f:{s:'h',f:'B',b:'C'},b:{s:'p',f:'B',b:'z0'}},SC_M={m:[60,30,13],f:[45,45,14],b:[50,50,14]},SC_S={p:'كاملة',h:'مقسومة',v:'ظرف'};
const SC_NM={m:'مستطيلة',f:'مربعة أمامية',b:'مربعة خلفية'},scKind=k=>k[0]==='m'?'m':k.slice(-1),scLookOf=(it,k)=>({...(k[0]==='n'&&k.slice(-1)==='f'?{s:'p',f:'A',b:'A'}/* 30/12 (asked): the front one beside the armrest is in A */:(it.cdes||{}).u?{s:'p',f:'C',b:'C'}:SC_D[scKind(k)]),...((it.scu||{}).k||{})[scKind(k)],...((it.scu||{}).o||{})[k]}),scOffOf=(it,k)=>!!((it.scu||{}).off||{})[k],scFN=(f,two)=>f[0]==='z'?'سادة '+SC_Z[+f.slice(1)][0]:cdFN(f,two);
const scMidOf=(it,c)=>{const L=cdList(it,c),R=[];L.forEach((q,i)=>{const n=L[i+1],a=q.seg.a+SIDEC*(q.seg.sdS||0)+q.i*q.seg.cs+q.len;if(!n||n.side!==q.side)return;const b=n.seg.a+SIDEC*(n.seg.sdS||0)+n.i*n.seg.cs;if(Math.abs(b-a)<3)R.push({key:'m:'+q.key,side:q.side,x:(a+b)/2})});
 /* 21/12 (asked): also between the corner cushion and the large one beside it (corner without a box: both sides; «تداخل»: the side that stops), never where the two corner cushions meet */
 const ed=(k,x)=>L.some(q=>{const a=q.seg.a+SIDEC*(q.seg.sdS||0)+q.i*q.seg.cs;return q.side===k&&(Math.abs(a-x)<6||Math.abs(a+q.len-x)<6)}),add=(i,k,x)=>{if(ed(k,x))R.push({key:`m:co:${i}:${k}`,side:k,x})};
 cdCorners(it).forEach(z=>{if(it.shape==='X'){if(z.type!=='tri')z.cush.forEach(u=>add(z.i,u.k,u.k===z.p?u.a:u.a+u.len));return}const[p,n]=cornersOf(it)[z.i];if(z.type==='cushion'){add(z.i,p,c[p].wood-10-z.cush[0].len);add(z.i,n,10+z.cush[1].len)}else if(z.type==='pass')add(z.i,z.k,z.k===p?z.a0:z.a0+z.cush[0].len)});return R};
/* 29/12 (asked, with a photo): the 28 cm beside an armrest is a cushion lying from the back to the front, its fringe falling over the foam (z, the usual one, in A),
   or two small ones like those of the triangular corner (s). Kept in it.s3acc.s28 = {d: for all, o: {place: its own}}; a place = the foam piece + S / E */
const sdPos=c=>Object.keys(c||{}).flatMap(k=>((c[k]||{}).segs||[]).flatMap(g=>[...(g.sdS?[g.key+'S']:[]),...(g.sdE?[g.key+'E']:[])])),sdOf=(it,p)=>{const q=(it.s3acc||{}).s28||{};return {k:'z',f:'A',...(q.d||{}),...((q.o||{})[p]||{})}};
/* 30/12 (his choices on the model): turned 12°, the front one 10 cm further out, and still turned in the middle of a seat */
const SC_T={a:12,far:0,out:10};
const scKeysOf=(it,c)=>scMidOf(it,c).map(q=>q.key).concat(sdPos(c).filter(p=>sdOf(it,p).k==='s').flatMap(p=>['b','f'].map(z=>`n:${p}:${z}`)),(it.shape==='X'?cdCorners(it):cornersOf(it)||[]).flatMap((z,i)=>(it.shape==='X'?z:it.corners[i]).type==='tri'?['p','n'].flatMap(e=>['f','b'].map(z=>`c:${i}:${e}:${z}`)):[]));
/* on the sheet only once chosen in 3D (as the workers see them) */
const scList=(it,c)=>!it.scu||it.scu.hide?[]:scKeysOf(it,c).filter(k=>!scOffOf(it,k)).map(k=>({key:k,k:scKind(k),L:scLookOf(it,k)}));
function scPieces(it,c){const P=[],A=2*CD_SA;scList(it,c).forEach(({k,L})=>{const[w,h]=SC_M[k],cut=w+A,nm=' '+SC_NM[k];
 if(L.s==='h'){const u=Math.round(h*.54);P.push({f:L.f,name:'علوي'+nm,cut,h:u+A},{f:L.b,name:'سفلي'+nm,cut,h:h-u+A})}else P.push({f:L.b,name:'وجه'+nm,cut,h:h+A});
 if(L.s==='v')P.push({f:L.f,name:'غطاء'+nm,cut,h:Math.round(h*.71)+A});P.push({f:'C',name:'ظهر'+nm,cut,h:h+A});if(k==='m'&&swBl(it))for(let j=0;j<2;j++)P.push({f:L.b[0]==='z'||L.b==='C'?L.b:'C',name:'جنب'+nm,cut:swG(it)+A,h:h+A})});return P}
/* 21/12: sewing sets (chosen on the interactive model). settings.sews = [{id, n, k: 'n' plain | 'bl' بليزة/شنطة, g: gusset cm, cord: cm}], settings.sewDef = id.
   بليزة: a 6 cm gusset at both ends, rectangle, in the plain fabric (سامبل for the large cushions, the small one's own plain), a 1 cm cord where it meets
   the face and the back (not counted), plain seam on top, zip below (no extra), the face as long as the cushion. Large cushions and small oblong ones only;
   squares keep the plain seam. The order keeps a copy: it.sew = {id, n, k, g, cord}; none = plain (orders before 21/12). */
const SEW_SEED=[{id:'w1',n:'العادية',k:'n'},{id:'w2',n:'البليزة / الشنطة',k:'bl',g:6,cord:1}],SEW_K={n:'عادية',bl:'بليزة / شنطة'};
const swAll=()=>Array.isArray(settings.sews)&&settings.sews.some(s=>s&&s.id)?settings.sews.filter(s=>s&&s.id):SEW_SEED;
const swDef=()=>swAll().find(s=>s.id===settings.sewDef)||swAll()[0];
const swOf=it=>it&&it.sew&&it.sew.k?it.sew:{id:'',n:'العادية',k:'n'},swBl=it=>swOf(it).k==='bl',swG=it=>num(swOf(it).g)||6;
const swCopy=s=>s.k==='bl'?{id:s.id,n:s.n,k:'bl',g:num(s.g)||6,cord:num(s.cord)||1}:{id:s.id,n:s.n,k:'n'};
const swDesc=s=>s.k==='bl'?`جنب ${num(s.g)||6} سم سادة في الطرفين · حبل ${num(s.cord)||1} سم في الجنبين · فوق خياطة عادية · تحت سحّاب · المربعات خياطة عادية`:'خياطة عادية في كل الحواف';
/* the two gussets of a large cushion (in سامبل) */
const swGus=(it,n)=>swBl(it)?[0,1].map(()=>({f:'C',name:'جنب'+(n||''),cut:swG(it)+2*CD_SA,h:CD_HC})):[];
