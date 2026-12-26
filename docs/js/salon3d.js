/* Asalat Orders — the 3D salon for the client page, built 20261226141031 by build.py from src/js/app. Do not edit. */
(()=>{
const settings={},load=(k,d)=>d,store=()=>{},itemUid=()=>"",itemTitle=()=>"",askDlg=async()=>false;let S3D=null;const SV=g=>{if(!g.sv&&(g.etype||{}).sv)g.sv=g.etype.sv;return g};const s3get=async()=>"",s3put=()=>{};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{if(v==null||v==='')return 0;const s=String(v).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(',','.');const x=parseFloat(s);return isFinite(x)&&x>=0?x:0};
const f1=x=>Math.round(x*10)/10;
const rc=x=>{const f=Math.floor(x);return x-f>0.5?f+1:f};

 const icons=()=>{try{window.lucide&&lucide.createIcons()}catch(e){}};
const SHAPES={I:{n:'مستقيمة',sides:['A']},L:{n:'شكل L',sides:['A','B']},U:{n:'شكل U',sides:['C','A','B']},O:{n:'صالة G',sides:['A','B','C','D']},P:{n:'مضلع',sides:['A','B','C','D','E']},R:{n:'دائرية',sides:['A']}};
const CORNERS={R:[],L:[['A','B']],U:[['C','A'],['A','B']],O:[['A','B'],['B','C'],['D','A']],I:[]};
const cjoin=it=>GDEF[it.cjoin]?it.cjoin:'B';
const GDEF={B:{sides:['A','B','C','D'],corners:[['A','B'],['B','C'],['D','A']],ends:[['C','e'],['D','s']]},
 D:{sides:['A','B','C','D'],corners:[['A','B'],['C','D'],['D','A']],ends:[['B','e'],['C','s']]},
 M:{sides:['A','B','C1','C2','D'],corners:[['A','B'],['B','C1'],['C2','D'],['D','A']],ends:[['C1','e'],['C2','s']]},
 AA:{sides:['A1','A2','B','C1','C2','D'],corners:[['A2','B'],['B','C1'],['C2','D'],['D','A1']],ends:[['A1','e'],['A2','s'],['C1','e'],['C2','s']]},
 US:{sides:['D','A','B','C'],corners:[['D','A'],['A','B']],ends:[['D','s'],['B','e'],['C','s'],['C','e']]},
 LS:{sides:['A','B','C'],corners:[['A','B']],ends:[['A','s'],['B','e'],['C','s'],['C','e']]},
 LL:{sides:['A','B','C','D'],corners:[['A','B'],['C','D']],ends:[['A','s'],['B','e'],['C','s'],['D','e']]},
 /* 24/12 (his drawing): two Ls side by side, C-D on the left and A-B on the right, open between C and A; the opening is written (it.wood.gap) */
 LF:{sides:['A','B','C','D'],corners:[['A','B'],['D','C']],ends:[['A','s'],['B','e'],['C','e'],['D','s']]}};
const isLF=it=>it.shape==='O'&&cjoin(it)==='LF';
function rGeo(it){const len=num(it.ra)||900,c=Math.min(Math.max(num(it.ro)||0,1),len*.98),k=c/len;let lo=1e-6,hi=Math.PI-1e-6;for(let i=0;i<60;i++){const m=(lo+hi)/2;if(Math.sin(m)/m>k)lo=m;else hi=m}const th=lo+hi,Rr=len/th;return{len,c,R:Rr,D:2*Rr,th,al:2*Math.PI-th}}
/* 24/12: the version of a salon — 'w' wood only, 'f' foam only (02b-salon-kind.js) */
const sW=it=>!!it&&it.sv==='w',sF=it=>!!it&&it.sv==='f';
function syncR(it){if(it.fx)fxSync(it);if(it.shape==='R'){if(it.ra==null)it.ra='900';if(it.ro==null)it.ro='120';it.wood=it.wood||{};it.wood.A=String(num(it.ra)||900)}}
const LET='ABCDEFGHIJK',pN=it=>Math.min(12,Math.max(3,+it.pn||6));
function sidesOf(it){if(it.shape==='P')return LET.slice(0,pN(it)-1).split('');return it.shape==='O'?GDEF[cjoin(it)].sides:(SHAPES[it.shape]||{sides:[]}).sides}
function cornersOf(it){if(it.shape==='P')return[];if(it.shape==='O')return GDEF[cjoin(it)].corners;return CORNERS[it.shape]}
function endsOf(it){if(it.shape==='P'){const sd=sidesOf(it);return[[sd[0],'s'],[sd[sd.length-1],'e']]}if(it.shape==='O')return GDEF[cjoin(it)].ends;return ENDS[it.shape]}
/* decoration space (قطعة ديكور) — decision of 10/12: an empty wooden space at an open end, part of the side's wood, with no foam;
   an armrest or a box may follow it. eKind = the piece at the end (arm, box or none), eDecor = the space length, eW = the piece width */
const eKind=(it,e)=>{if(sF(it))return 'none';const t=(it.etype||{})[e]||'arm';return t==='decor'?((it.dafter||{})[e]||'none'):t};
const eDecor=(it,e)=>!sF(it)&&((it.etype||{})[e]==='decor')?num((it.dlen||{})[e]):0;
const eW=(it,e)=>eKind(it,e)==='none'?0:num((it.ends||{})[e]);
const ENDS={R:[['A','s'],['A','e']],I:[['A','s'],['A','e']],L:[['A','s'],['B','e']],U:[['C','s'],['B','e']],O:[]};
const FRONT_H=17,FRONT_GAP=3;
/* 26/12 (asked): a new salon starts all plain (سامبل, model م3): its cushions, its corners and the small cushions, until a design is chosen in 3D. cdes.u = started plain (it travels with the designs, to the client's page too) */
const SIDEC=28,CUSH_MIN=78,CUSH_MAX=90,CUSH_X=100,CUSH_MIN2=75;
/* 18/12: a count is recorded with the foam length it was chosen for (cush.at); if that length changes, the count is dropped and asked again.
   A cushion under 75 or over 100 cm is refused: red card, listed in the missing items, asked before going on (old orders without «at» keep their count). */
const backOK=it=>!sF(it)&&['I','L','U','O','P'].includes(it.shape);
const hasBack=(it,k)=>backOK(it)&&!!(it.back&&Array.isArray(it.back.sides)&&it.back.sides.includes(k)&&sidesOf(it).includes(k));
/* decision of 17/12: the back may have a different thickness per wall (back.diff + back.ts[k]); an empty value = the default back.t */
const backTk=(it,k)=>{const b=it.back||{},v=b.diff&&b.ts?num(b.ts[k]):0;return v||num(b.t)||0};
const backT=it=>backOK(it)&&it.back&&Array.isArray(it.back.sides)&&it.back.sides.some(k=>sidesOf(it).includes(k))?Math.max(0,...it.back.sides.filter(k=>sidesOf(it).includes(k)).map(k=>backTk(it,k))):0;
function backCut(it,k){const t=backT(it);let s=0,e=0;if(t&&it.shape!=='P')(cornersOf(it)||[]).forEach(([p,n])=>{if(p===k&&hasBack(it,n))e+=backTk(it,n);if(n===k&&hasBack(it,p))s+=backTk(it,p)});return{s,e}}
/* front panel (لوح الواجهة) — decision of 10/12: an open end with an armrest or a box has a 2 cm panel on its face; its thickness comes off
   the side (wood, foam, cushions). An end with nothing ("بدون") loses nothing. The panel is not listed as a piece. */
const ENDP=2;
function endCut(it,k){let s=0,e=0;if(sF(it))return{s,e};(endsOf(it)||[]).forEach(([q,p])=>{if(q!==k)return;const t=(it.etype||{})[q+p]||'arm';if(t==='none')return;if(p==='s')s+=ENDP;else e+=ENDP});return{s,e}}
function woodEff(it,k){const w=num((it.wood||{})[k]);if(!w)return w;const c=backCut(it,k),f=endCut(it,k);return Math.max(0,w-c.s-c.e-f.s-f.e)}
/* the back strip of each wall, as drawn in the plans: the same extents as backPieces (10/12) */
/* polygon salon (10/12): each back piece = the seat length on the wall side (the wall length), straight cuts, no mitre,
   no overlap; the wood keeps its length */
function triGeom(S,d){const r2=Math.SQRT2,c=S+d-d*r2;return{S,d,c,ok:S>d&&c>0,side:d,back:d*(r2-1),diag:c*r2,chamfer:(S-d)*r2}}
/* decision of 10/12: pass corner card — a simple top view: the passing side runs to the wall, the other stops at it, with a red arrow */
function calc(it){syncR(it);const sh=SHAPES[it.shape];if(!sh)return null;const d=num(it.depth)||75,out={};
 sidesOf(it).forEach(k=>{out[k]={wood:woodEff(it,k),s:0,e:0,ded:[]}});
 const ded=(k,pos,v,lab)=>{out[k][pos]+=v;if(v)out[k].ded.push(`${f1(v)} (${lab})`)};
 (cornersOf(it)||[]).forEach(([p,n],i)=>{const c=it.corners[i]||{};
  if(c.type==='pass'){if(c.over===n)ded(p,'e',d,'يمر عليه '+n);else ded(n,'s',d,'يمر عليه '+p)}
  else{ded(p,'e',num(c.a),'زاوية');ded(n,'s',num(c.b),'زاوية')}});
 (endsOf(it)||[]).forEach(([k,p])=>{const e=k+p,t=eKind(it,e);ded(k,p,eDecor(it,e),'قطعة ديكور');if(t!=='none')ded(k,p,num(it.ends[e]),t==='box'?'بوكس':'مسند')});
 sidesOf(it).forEach(k=>{const o=out[k],A=o.s,B=Math.max(A,o.wood-o.e);let segs=[[A,B]];o.boxes=[];
  ((it.mids||{})[k]||[]).forEach(m=>{const w=num(m.w)||40,p0=m.pos===''||m.pos==null?A+(B-A-w)/2:num(m.pos);o.boxes.push([p0,p0+w]);o.ded.push(`${f1(w)} (بوكس وسط)`);
   segs=segs.flatMap(([x,y])=>p0+w<=x||p0>=y?[[x,y]]:[[x,Math.min(p0,y)],[Math.max(p0+w,x),y]].filter(([u,v])=>v-u>0.5))});
  /* decision of 11/12: a 28 cm side cushion may lie across the foam at an open end (armrest, box, none) or next to a middle box — never at a corner */
  const eS=(endsOf(it)||[]).some(([q,p])=>q===k&&p==='s'),eE=(endsOf(it)||[]).some(([q,p])=>q===k&&p==='e');
  const multi=segs.length>1;o.segs=segs.map(([x,y],j)=>{const key=multi?k+(j+1):k,c=it.cush[key]||{},len=y-x,okS=j>0||eS,okE=j<segs.length-1||eE,ns=(okS?1:0)+(okE?1:0),cn0=Math.round(num(c.n)),chg=cn0&&c.at!=null&&c.at!==''&&Math.abs(num(c.at)-len)>.01?num(c.at):0,cn=chg?0:cn0,sd=Math.min(ns,Math.round(num(c.sd))||0),sdS=sd&&okS?1:0,sdE=sd-sdS,net=len-SIDEC*sd,cs=cn&&len?rc(net/cn):0;return{key,name:multi?k+(j+1):k,a:x,b:y,len,cn,cs,ctot:cn*cs,ns,sd,sdS,sdE,chg,bad:!!(cn&&cs&&(cs<CUSH_MIN2||cs>CUSH_X))}});
  o.mat=o.segs.reduce((t,g)=>t+g.len,0);o.ccush=[]});
/* decision of 10/12: where one side passes over the other, the side that stops gets one corner cushion across the seat width (depth − 10) */
(cornersOf(it)||[]).forEach(([p,n],i)=>{const c=it.corners[i]||{};if(c.type!=='pass')return;const k=c.over===n?p:n,o=out[k];if(!o||!o.wood||d<=10)return;const len=d-10,a=k===p?o.wood-d:10;o.ccush.push({name:'زاوية '+k,a,b:a+len,len})});
 return out}
function frames(it){syncR(it);const d=num(it.depth)||75,L=k=>woodEff(it,k)||(k==='A'?400:/\d/.test(k)?150:300),sh=it.shape,gv=sh==='O'?cjoin(it):'';
 if(sh==='R'){const g=rGeo(it);return{d,W:0,H:0,L,F:{A:{arc:1,R:g.R,c:[g.R,g.R],a0:Math.PI/2+g.al/2,o:[0,0],u:[1,0],n:[0,1]}}}}
 if(sh==='P'){const n=pN(it),ext=360/n,F={};let ph=ext-180,x=0,y=0,xs=[0],ys=[0];sidesOf(it).forEach(k=>{const r=ph*Math.PI/180,u=[Math.cos(r),Math.sin(r)];F[k]={o:[x,y],u,n:[-u[1],u[0]]};x+=u[0]*L(k);y+=u[1]*L(k);xs.push(x);ys.push(y);ph+=ext});
  return{d,W:Math.max(...xs),H:Math.max(...ys),L,F}}
 if(gv==='US'||gv==='LS'||gv==='LL'){const g=Math.max(60,d);let W,H;const F={};
  if(gv==='US'){W=Math.max(L('A'),L('C'));H=Math.max(L('B'),L('D'))+g+d;F.A={o:[(W-L('A'))/2,0],u:[1,0],n:[0,1]};F.D={o:[(W-L('A'))/2,L('D')],u:[0,-1],n:[1,0]};F.B={o:[(W+L('A'))/2,0],u:[0,1],n:[-1,0]}}
  else if(gv==='LS'){W=Math.max(L('A'),L('C'));H=L('B')+g+d;F.A={o:[W-L('A'),0],u:[1,0],n:[0,1]};F.B={o:[W,0],u:[0,1],n:[-1,0]}}
  else{W=Math.max(L('A'),L('C'))+g+d;H=Math.max(L('B'),L('D'))+g+d;F.A={o:[W-L('A'),0],u:[1,0],n:[0,1]};F.B={o:[W,0],u:[0,1],n:[-1,0]};F.D={o:[0,H],u:[0,-1],n:[1,0]}}
  F.C=gv==='LL'?{o:[L('C'),H],u:[-1,0],n:[0,-1]}:{o:[(W+L('C'))/2,H],u:[-1,0],n:[0,-1]};return{d,W,H,L,F}}
 if(gv==='LF'){const g=num(it.wood.gap)||120,W=L('C')+g+L('A');return{d,W,H:Math.max(L('B'),L('D')),L,F:{A:{o:[L('C')+g,0],u:[1,0],n:[0,1]},B:{o:[W,0],u:[0,1],n:[-1,0]},C:{o:[0,0],u:[1,0],n:[0,1]},D:{o:[0,L('D')],u:[0,-1],n:[1,0]}}}}
 if(gv==='M'||gv==='AA'){const gap=Math.max(90,d*1.2),wA=gv==='AA'?L('A1')+L('A2')+gap:L('A'),wC=L('C1')+L('C2')+gap,W=Math.max(wA,wC),H=Math.max(L('B'),L('D'));
  const F={B:{o:[W,0],u:[0,1],n:[-1,0]},C1:{o:[W,H],u:[-1,0],n:[0,-1]},C2:{o:[L('C2'),H],u:[-1,0],n:[0,-1]},D:{o:[0,H],u:[0,-1],n:[1,0]}};
  if(gv==='AA'){F.A1={o:[0,0],u:[1,0],n:[0,1]};F.A2={o:[W-L('A2'),0],u:[1,0],n:[0,1]}}else F.A={o:[0,0],u:[1,0],n:[0,1]};
  return{d,W,H,L,F}}
 const W=L('A');let H=sh==='I'?d*2.2:sh==='L'?L('B'):sh==='U'?Math.max(L('B'),L('C')):Math.max(L('B'),L('D'));
 const F={A:{o:[0,0],u:[1,0],n:[0,1]},B:{o:[W,0],u:[0,1],n:[-1,0]}};
 if(sh==='U')F.C={o:[0,L('C')],u:[0,-1],n:[1,0]};
 /* entrance variants (10/12): a wall that meets a corner starts at that corner, so D always reaches the A corner and C sits at the end
of the wall it joins (D or B); only the open end takes the difference in length */
if(sh==='O'){F.D={o:[0,L('D')],u:[0,-1],n:[1,0]};F.C=cjoin(it)==='D'?{o:[L('C'),L('D')],u:[-1,0],n:[0,-1]}:{o:[W,L('B')],u:[-1,0],n:[0,-1]}}
 return{d,W,H,L,F}}
const ARMSH={straight:'مستقيم',slant:'مائل',curve:'مقوّس',steps:'مدرّج'};
function fxAdd(it,k){const c=backCut(it,k),f=endCut(it,k);let v=c.s+c.e+f.s+f.e;(endsOf(it)||[]).forEach(([q,p])=>{if(q===k)v+=eDecor(it,k+p)+eW(it,k+p)});((it.mids||{})[k]||[]).forEach(m=>{v+=num(m.w)||40});return v}
function fxSync(it){if(!it.fx)return;sidesOf(it).forEach(k=>{const b=num(it.fx[k]);if(!b)return;const v=String(Math.round((b+fxAdd(it,k))*100)/100);it.wood[k]=v;if(it.shape==='R')it.ra=v})}
/* a wall typed by hand after the change: the foam becomes what is left of it */
const tbSh=t=>t.shape||(t.rd?'round':'');
const tbList=it=>Array.isArray(it.tables)?it.tables:[];
const CD_H=58,CD_HC=60,CD_SA=1,CD_MID=30,CD_FW=140;
/* 18/12: each fabric colour differs by one unit from the foam/back/cushion colours it looks like, so the technical sheet plans can tell them apart (A diagonal lines, B cross, C white) */
const CD_FCOL={A:'#E3CFA7',B:'#A8C3B7',D:'#B9A3C5',C:'#F4F7F6'},CD_FNAME={A:'وردة',B:'اكسسوار',D:'اكسسوار 2',C:'سامبل'};
/* decision of 20/12: some orders have a second accessory (D, written «B2»). It has no models of its own: a model drawn in B is also offered in D,
   with the id «<model>~D» (so the models of Settings serve both). One accessory per cushion. «اكسسوار» is called «اكسسوار 1» only in an order that uses the second. */
const CD_NEU='#D6D2C8',CD_FORD=['A','B','D','C'],cdLet=f=>f==='D'?'B2':f,cdFN=(f,two)=>f==='B'&&two?'اكسسوار 1':CD_FNAME[f];
const cdToD=m=>({...m,id:m.id+'~D',c:(m.c||'')+'-2',n:cdN(m).replace(/اكسسوار(?! 2)/g,'اكسسوار 2'),f:cdNorm(m).f.map(x=>x==='B'?'D':x)});
const cdTwo=it=>{const s=it.cdes||{};return cdUsedIds(it).some(id=>{const m=cdModel(it,id);return m&&cdNorm(m).f.includes('D')})||Object.values(s.mad||{}).includes('D')||Object.values(s.cf||{}).includes('D')};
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
const cdNorm=d=>{const t=[1,2,3].includes(+d.t)?+d.t:1,f=(Array.isArray(d.f)?d.f:[]).slice(0,t).map(x=>CD_FORD.includes(x)?x:'C');while(f.length<t)f.push('C');return{t,f,mid:t===3?Math.max(1,num(d.mid)||CD_MID):0}};
function cdParts(d,L){const n=cdNorm(d),f=n.f;
 if(n.t===1)return[{f:f[0],net:L,name:'وجه كامل'}];
 if(n.t===2)return f.map(x=>({f:x,net:L/2,name:'نصف '+CD_FNAME[x]}));
 const e=(L-n.mid)/2;return[{f:f[0],net:e,name:'وجه طرف'},{f:f[1],net:n.mid,name:'وجه وسط'},{f:f[2],net:e,name:'وجه طرف'}]}
/* ---- drawing: a cushion with soft bulging edges; each piece is the outline clipped to its band (no clip paths: the PDF draws polygons) ---- */
const cdState=it=>{const s=it.cdes=it.cdes&&typeof it.cdes==='object'?it.cdes:{};s.ov=s.ov&&typeof s.ov==='object'?s.ov:{};s.lib=s.lib&&typeof s.lib==='object'?s.lib:{};s.ext=s.ext&&typeof s.ext==='object'?s.ext:{};s.mad=s.mad&&typeof s.mad==='object'?s.mad:{};s.cf=s.cf&&typeof s.cf==='object'?s.cf:{};return s};
function cdList(it,c){const L=[];sidesOf(it).forEach(k=>{const o=c[k];if(!o||!o.wood)return;o.segs.forEach(g=>{if(!g.cn||!g.cs)return;for(let i=0;i<g.cn;i++)L.push({key:g.key+':'+i,seg:g,side:k,i,len:g.cs})})});return L}
const cdIdOf=(it,key)=>{const s=it.cdes||{};return(s.ov||{})[key]||s.all||''};
const cdUsedIds=it=>{const s=it.cdes||{};return[...new Set([s.all,...Object.values(s.ov||{})].filter(Boolean))]};
const cdModel=(it,id)=>{const s=it.cdes||{};return(s.lib||{})[id]||cdGet(id)};
const cdExtOn=(it,key)=>!!((it.cdes||{}).ext||{})[key];
const cdHasD=d=>!!d&&cdNorm(d).f.some(x=>x!=='C');
/* 17/12: «مضمة» on a foam piece: a 120 piece of A (or B) across the middle of the foam, all its depth; where it lies,
   it replaces any cushion extension (the extensions are cut only outside it). {f, key (foam), side, a, b, cut} */
const CD_MAD=120,cdMadOf=(it,key)=>{const v=((it.cdes||{}).mad||{})[key];return v==='A'||v==='B'||v==='D'?v:''};
/* 17/12: on the side that passes over at a «تداخل» corner, the part under the other side (seat depth) is left out before taking the middle */
function cdMads(it,c){const O=[],d=num(it.depth)||75,X={};(cornersOf(it)||[]).forEach(([p,n],i)=>{const cn=(it.corners||[])[i]||{};if(cn.type!=='pass')return;const ov=cn.over||n;(X[ov]=X[ov]||[]).push(ov===p?'e':'s')});
 sidesOf(it).forEach(k=>{const o=c[k];if(!o||!o.wood)return;o.segs.forEach(g=>{const f=cdMadOf(it,g.key);if(!f||g.b<=g.a)return;let ea=g.a,eb=g.b;(X[k]||[]).forEach(e=>{if(e==='s')ea=Math.max(ea,d);else eb=Math.min(eb,o.wood-d)});if(eb<=ea){ea=g.a;eb=g.b}const m=(ea+eb)/2,a=Math.max(g.a,m-CD_MAD/2),b=Math.min(g.b,m+CD_MAD/2);O.push({f,key:g.key,side:k,a,b,cut:b-a+2*CD_SA})})});return O}
function cdExt(it,c){const O=[],MD=cdMads(it,c);cdList(it,c).forEach(q=>{if(!cdExtOn(it,q.key))return;const id=cdIdOf(it,q.key),d=id&&cdModel(it,id);if(!cdHasD(d))return;const g=q.seg,a0=g.a+SIDEC*(g.sdS||0)+q.i*g.cs,P=cdParts(d,q.len);let acc=0;
  P.forEach((p,j)=>{let a=a0+acc,b=a0+acc+p.net;acc+=p.net;if(p.f==='C')return;if(j===0&&q.i===0&&g.sdS)a-=SIDEC;if(j===P.length-1&&q.i===g.cn-1&&g.sdE)b+=SIDEC;let R=[[a,b]];MD.filter(m=>m.key===g.key).forEach(m=>{const n=[];R.forEach(([x,y])=>{if(m.b<=x||m.a>=y){n.push([x,y]);return}if(m.a>x)n.push([x,m.a]);if(m.b<y)n.push([m.b,y])});R=n});
   R.filter(([x,y])=>y-x>.5).forEach(([x,y])=>O.push({f:p.f,key:q.key,side:q.side,a:x,b:y,cut:y-x+2*CD_SA}))})});return O}
const CD_EXT=120;
/* 17/12: corner cushions follow the corner's fabric (A by default; A, B or C, chosen by a tap on the corner):
   «فرماجة» (triangle box) = one slanted cushion as long as the box's slanted side; «إسفنج زاوية» = two cushions, one on each wall,
   each the corner size − 10. Height 58 net / 60 cut like the others; the back in C. */
const cdCF=(it,i)=>{const v=((it.cdes||{}).cf||{})[i];return CD_FORD.includes(v)?v:(it.cdes||{}).u?'C':'A'};
function cdCorners(it){const d=num(it.depth)||75,O=[];if(it.shape==='P')return O;(cornersOf(it)||[]).forEach(([p,n],i)=>{const cn=(it.corners||[])[i]||{},a=num(cn.a)||0;
  /* 17/12: «تداخل» (one side passes over the other): its corner cushion (seat depth − 10) on the side that stops, drawn like the others */
  if(cn.type==='pass'){const k=cn.over===n?p:n,o=calc(it)[k];if(!o||!o.wood||d<=10)return;const len=d-10,a0=k===p?o.wood-d:10;O.push({i,p,n,type:'pass',k,a0,f:cdCF(it,i),cush:[{len,wall:k}]});return}
  if(cn.type==='tri'){const g=triGeom(a,d);if(g.ok)O.push({i,p,n,type:'tri',a,g,f:cdCF(it,i),cush:[{len:Math.round(g.diag),wall:''}]})}
  else if(cn.type==='cushion'){const g=triGeom(a,d);if(g.ok&&a>10)O.push({i,p,n,type:'cushion',a,g,f:cdCF(it,i),cush:[{len:a-10,wall:p},{len:a-10,wall:n}]})}});return O}
const SC_Z=[['عنابي','#8e1230'],['ذهبي','#b8954a'],['زيتي','#5d6238'],['كحلي','#1d2f5c'],['زمردي','#0f5a4c'],['بني','#5f4330'],['وردي','#b9838a'],['أسود','#26262a']],SC_D={m:{s:'v',f:'B',b:'z0'},f:{s:'h',f:'B',b:'C'},b:{s:'p',f:'B',b:'z0'}},SC_M={m:[60,30,13],f:[45,45,14],b:[50,50,14]},SC_S={p:'كاملة',h:'مقسومة',v:'ظرف'};
const SC_NM={m:'مستطيلة',f:'مربعة أمامية',b:'مربعة خلفية'},scKind=k=>k[0]==='m'?'m':k.slice(-1),scLookOf=(it,k)=>({...((it.cdes||{}).u?{s:'p',f:'C',b:'C'}:SC_D[scKind(k)]),...((it.scu||{}).k||{})[scKind(k)],...((it.scu||{}).o||{})[k]}),scOffOf=(it,k)=>!!((it.scu||{}).off||{})[k],scFN=(f,two)=>f[0]==='z'?'سادة '+SC_Z[+f.slice(1)][0]:cdFN(f,two);
const scMidOf=(it,c)=>{const L=cdList(it,c),R=[];L.forEach((q,i)=>{const n=L[i+1],a=q.seg.a+SIDEC*(q.seg.sdS||0)+q.i*q.seg.cs+q.len;if(!n||n.side!==q.side)return;const b=n.seg.a+SIDEC*(n.seg.sdS||0)+n.i*n.seg.cs;if(Math.abs(b-a)<3)R.push({key:'m:'+q.key,side:q.side,x:(a+b)/2})});
 /* 21/12 (asked): also between the corner cushion and the large one beside it (corner without a box: both sides; «تداخل»: the side that stops), never where the two corner cushions meet */
 const ed=(k,x)=>L.some(q=>{const a=q.seg.a+SIDEC*(q.seg.sdS||0)+q.i*q.seg.cs;return q.side===k&&(Math.abs(a-x)<6||Math.abs(a+q.len-x)<6)}),add=(i,k,x)=>{if(ed(k,x))R.push({key:`m:co:${i}:${k}`,side:k,x})};
 cdCorners(it).forEach(z=>{const[p,n]=cornersOf(it)[z.i];if(z.type==='cushion'){add(z.i,p,c[p].wood-10-z.cush[0].len);add(z.i,n,10+z.cush[1].len)}else if(z.type==='pass')add(z.i,z.k,z.k===p?z.a0:z.a0+z.cush[0].len)});return R};
const scKeysOf=(it,c)=>scMidOf(it,c).map(q=>q.key).concat((cornersOf(it)||[]).flatMap((_,i)=>it.corners[i].type==='tri'?['p','n'].flatMap(e=>['f','b'].map(z=>`c:${i}:${e}:${z}`)):[]));
/* on the sheet only once chosen in 3D (as the workers see them) */
const SEW_SEED=[{id:'w1',n:'العادية',k:'n'},{id:'w2',n:'البليزة / الشنطة',k:'bl',g:6,cord:1}],SEW_K={n:'عادية',bl:'بليزة / شنطة'};
const swAll=()=>Array.isArray(settings.sews)&&settings.sews.some(s=>s&&s.id)?settings.sews.filter(s=>s&&s.id):SEW_SEED;
const swDef=()=>swAll().find(s=>s.id===settings.sewDef)||swAll()[0];
const swOf=it=>it&&it.sew&&it.sew.k?it.sew:{id:'',n:'العادية',k:'n'},swBl=it=>swOf(it).k==='bl',swG=it=>num(swOf(it).g)||6;
const swCopy=s=>s.k==='bl'?{id:s.id,n:s.n,k:'bl',g:num(s.g)||6,cord:num(s.cord)||1}:{id:s.id,n:s.n,k:'n'};
const swDesc=s=>s.k==='bl'?`جنب ${num(s.g)||6} سم سادة في الطرفين · حبل ${num(s.cord)||1} سم في الجنبين · فوق خياطة عادية · تحت سحّاب · المربعات خياطة عادية`:'خياطة عادية في كل الحواف';
/* the two gussets of a large cushion (in سامبل) */
const WD_SEED=()=>[['w1','جوزي','#6a4328'],['w2','بني فاتح','#a9744a'],['w3','زان طبيعي','#c99a66'],['w4','ماهوجني','#5a2318'],['w5','ذهبي','#b5883e'],['w6','أسود','#2b2523'],['w7','كريمي','#d9c7a3'],['w8','أبيض','#e8e2d6']].map(([id,n,h])=>({id,n,h}));
const woodAll=()=>{const L=Array.isArray(settings.woods)?settings.woods.filter(w=>w&&w.n&&/^#[0-9a-f]{6}$/i.test(w.h||'')):[];return L.length?L:WD_SEED()};
const woodNorm=s=>String(s||'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/\s+/g,' ').trim();
/* an exact name first, then the longest name found in what was written («بني جوزي» → جوزي) */
const woodFind=t=>{const x=woodNorm(t);if(!x)return null;const L=woodAll();return L.find(w=>woodNorm(w.n)===x)||L.filter(w=>x.includes(woodNorm(w.n))).sort((a,b)=>b.n.length-a.n.length)[0]||null};
const woodHex=it=>{const t=String(it.color||'').trim(),c=it.wcol;if(c&&c.n===t&&/^#[0-9a-f]{6}$/i.test(c.h||''))return c.h;const w=woodFind(t);if(w)return w.h;const x=woodNorm(t);return/اسود/.test(x)?'#2b2523':/ابيض/.test(x)?'#e8e2d6':/كريم|بيج/.test(x)?'#d9c7a3':/فاتح|طبيعي|زان/.test(x)?'#a9744a':/ذهب/.test(x)?'#b5883e':'#6a4328'};
const mkc=(a,b)=>{const c=document.createElement('canvas');c.width=Math.max(2,Math.round(a));c.height=Math.max(2,Math.round(b));return c};
/* looks for the distance after which the picture looks the same, across and down, and frames the strongest motif */
function findRepeat(c){const z=Math.min(1,220/Math.max(c.width,c.height)),w=Math.round(c.width*z),h=Math.round(c.height*z),x=mkc(w,h).getContext('2d',{willReadFrequently:true});x.drawImage(c,0,0,w,h);const d=x.getImageData(0,0,w,h).data,g=new Float32Array(w*h);for(let i=0;i<w*h;i++)g[i]=d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11;
 const R=Math.max(6,Math.round(Math.min(w,h)/5)),I=new Float64Array((w+1)*(h+1));for(let j=0;j<h;j++){let q=0;for(let i=0;i<w;i++){q+=g[j*w+i];I[(j+1)*(w+1)+i+1]=I[j*(w+1)+i+1]+q}}
 const o=new Float32Array(w*h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const a=Math.max(0,i-R),b=Math.min(w,i+R+1),p=Math.max(0,j-R),q=Math.min(h,j+R+1);o[j*w+i]=g[j*w+i]-(I[q*(w+1)+b]-I[p*(w+1)+b]-I[q*(w+1)+a]+I[p*(w+1)+a])/((b-a)*(q-p))}
 const per=(n,m,at)=>{const r=[0,0,0];for(let s=3;s<=n*.55;s++){let ab=0,aa=0,bb=0;for(let i=0;i+s<n;i++)for(let j=0;j<m;j+=2){const a=at(i,j),b=at(i+s,j);ab+=a*b;aa+=a*a;bb+=b*b}r[s]=ab/(Math.sqrt(aa*bb)||1)}
  const P=[];for(let s=5;s<r.length-1;s++)if(r[s]>=r[s-1]&&r[s]>r[s+1]&&r[s]>.4)P.push(s);if(!P.length)return 0;const mx=Math.max(...P.map(s=>r[s])),s=P.find(s=>r[s]>=mx*.88),a=r[s-1],b=r[s],e=r[s+1];return s+(a-e)/(2*(a-2*b+e)||1)};
 const pw=per(w,h,(i,j)=>o[j*w+i]),q=per(h,w,(i,j)=>o[i*w+j]);if(!pw||!q)return null;const W=pw/z,H=q/z,m=new Float32Array(w*h);let mean=0;for(let i=0;i<w*h;i++)mean+=Math.abs(o[i]);mean/=w*h;for(let i=0;i<w*h;i++)m[i]=Math.abs(o[i])-mean;let B=null;const x0=(w-pw)/2,y0=(h-q)/2,N=14;
 for(let a=0;a<N;a++)for(let b=0;b<N;b++){const X=x0+(a/N-.5)*pw,Y=y0+(b/N-.5)*q;if(X<0||Y<0||X+pw>w||Y+q>h)continue;let sc=0;for(let j=0;j<q;j++)for(let i=0;i<pw;i++){const u=(i/pw-.5)*3.2,v=(j/q-.5)*3.2;sc+=(m[Math.min(h-1,Y+j|0)*w+Math.min(w-1,X+i|0)])*Math.exp(-u*u-v*v)}if(!B||sc>B[0])B=[sc,X,Y]}
 return[Math.max(0,B?B[1]/z:(c.width-W)/2),Math.max(0,B?B[2]/z:(c.height-H)/2),W,H].map(v=>Math.round(v*10)/10)}
const fbHex=h=>/^#[0-9a-f]{6}$/i.test(h||'')?h:'#d6d2c8';
/* opt (the client's page, docs/t): {client:1} — no colours button, no sizes; {shot:[w,h]} — one still picture, returned as a data address */
function s3dRun(o0,idx,ro,opt={}){const oid=o0.id,src=o0.items[idx],uid=itemUid(src);/* the server gives a saved product back with its keys in another order: compared without it */
const canon=x=>JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(q=>[q,v[q]])):v);let sig=canon(src);const it=JSON.parse(JSON.stringify(src));it.ends=it.ends||{};it.etype=it.etype||{};it.mids=it.mids||{};it.cush=it.cush||{};it.corners=it.corners||[];if(opt.client&&!it.sv&&it.etype.sv)it.sv=it.etype.sv;/* 24/12 (asked): the versions in 3D — wood only: the wood and the armrests; foam only: the foam on the floor, with its cushions and fabrics */const oW=sW(it),oF=sF(it);cdState(it);const base=JSON.parse(JSON.stringify(it.cdes)),TAG='المس القطعة التي تريد تغييرها، أو اضغط «تعديل»';
const el=document.createElement('div');el.id='s3d';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','عرض 3D');
el.innerHTML=`<div class="s3top"><button data-s3="close">إغلاق</button><b>${esc(opt.client?'صالونك':itemTitle(src))}</b>${opt.client?'<span class="s3sp"></span>':`<button data-s3="pal">${ro?'الألوان':'تعديل'}</button>`}</div><div class="s3stage" data-i="stage"><canvas data-i="c" aria-label="الصالون ثلاثي الأبعاد، اسحب للتدوير"></canvas><div class="s3tag" data-i="tag">${TAG}</div><div class="s3hint" data-i="hint" hidden>إصبع للتدوير · إصبعان للتحريك والتكبير</div><div class="s3cams" data-i="cams"><button data-s3="cam:f" aria-label="زاوية" title="زاوية" aria-pressed="true"><svg class="s3cube" viewBox="0 0 24 24" aria-hidden="true"><polygon class="hl" points="20.8,17.1 12.0,22.2 12.0,11.9 20.8,6.9"/><polygon class="hl" points="3.2,17.1 12.0,22.2 12.0,11.9 3.2,6.9"/><polygon class="" points="12.0,1.8 3.2,6.9 12.0,11.9 20.8,6.9"/></svg></button><button data-s3="cam:s" aria-label="أمام" title="أمام"><svg class="s3cube" viewBox="0 0 24 24" aria-hidden="true"><polygon class="" points="20.8,17.1 12.0,22.2 12.0,11.9 20.8,6.9"/><polygon class="hl" points="3.2,17.1 12.0,22.2 12.0,11.9 3.2,6.9"/><polygon class="" points="12.0,1.8 3.2,6.9 12.0,11.9 20.8,6.9"/></svg></button><button data-s3="cam:t" aria-label="من فوق" title="من فوق"><svg class="s3cube" viewBox="0 0 24 24" aria-hidden="true"><polygon class="" points="20.8,17.1 12.0,22.2 12.0,11.9 20.8,6.9"/><polygon class="" points="3.2,17.1 12.0,22.2 12.0,11.9 3.2,6.9"/><polygon class="hl" points="12.0,1.8 3.2,6.9 12.0,11.9 20.8,6.9"/></svg></button></div>${ro&&!opt.client?'':'<div class="s3rq">'+(opt.client?'':'<button data-s3="rq" aria-label="عرض محسّن" title="عرض محسّن"><svg class=\"s3ic\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"3\" y=\"6\" width=\"18\" height=\"12\" rx=\"2.5\"/><text x=\"12\" y=\"15.2\" text-anchor=\"middle\">HD</text></svg></button>')+'<button data-s3="shot" aria-label="صورة واقعية" title="صورة واقعية"><svg class=\"s3ic\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M3 9h3l2-3h5\"/><path d=\"M3 9v10h16v-7\"/><circle cx=\"11\" cy=\"14\" r=\"3\"/><path d=\"M18 3l.9 2.1L21 6l-2.1.9L18 9l-.9-2.1L15 6l2.1-.9z\"/></svg></button><button data-s3="full" aria-label="ملء الشاشة" title="ملء الشاشة"><svg class=\"s3ic\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7\"/></svg></button></div><div class="s3shot" data-i="shot" hidden></div>'}</div>
 <div class="s3sheet" data-i="sel" hidden></div><div class="s3save" data-i="save" hidden><button class="btn" data-s3="undo">تراجع</button><button class="btn main" data-s3="save">حفظ في الطلبية</button></div>`;
document.body.append(el);if(opt.shot)Object.assign(el.style,{inset:'auto',left:'-9999px',top:'0',width:opt.shot[0]+'px',height:opt.shot[1]+'px'});else document.body.classList.add('s3open');if(opt.shot)el.querySelector('.s3top').hidden=true;
/* 21/12 (chosen on the models): the view opens plain; HD turns the enhanced view on and off, each phone keeps its choice. The workers keep the plain view, with the three view buttons alone.
   25/12 (asked): the client always sees HD, without the button; the button stays for the manager only. A phone too weak for HD (under about 14 pictures a second while turning)
   goes back to the plain view by itself, until the page is opened again */
let RQ=opt.client?(window.__s3weak?0:1):ro?0:(()=>{try{return localStorage.getItem('asalat-s3rq')==='1'?1:0}catch(e){return 0}})();{const b=el.querySelector('[data-s3="rq"]');if(b)b.setAttribute('aria-pressed',String(!!RQ))}const $=i=>el.querySelector(`[data-i="${i}"]`),cv=$('c'),gl=cv.getContext('webgl2',{antialias:true,alpha:false});

const PAL={A:[['زمردي وذهبي','#0f5a4c','#d8b878'],['كحلي وذهبي','#1d2f5c','#cfb27a'],['عنابي وبيج','#6d1a2d','#dcb98a'],['بيج وبني','#d8c8a8','#8a6a43'],['رمادي وفضي','#59626a','#e4e2dc']],
 B:[['ذهبي','#b08a4a','#f0deb4'],['زمردي فاتح','#3f8a78','#d9ecdf'],['وردي ترابي','#a8645c','#f0d5c8'],['أزرق رمادي','#5b7390','#dfe6ee'],['بني','#5f4330','#d3b48c']],
 D:[['وردي ترابي','#a8645c','#f0d5c8'],['زمردي فاتح','#3f8a78','#d9ecdf'],['ذهبي','#b08a4a','#f0deb4'],['أزرق رمادي','#5b7390','#dfe6ee'],['بني','#5f4330','#d3b48c']],
 C:[['بيج فاتح','#e2d6c0'],['زمردي','#0f5a4c'],['كحلي','#1d2f5c'],['عنابي','#6d1a2d'],['رمادي','#8b9094']]};
/* one wood for every piece (19/12): the colour of the order (it.color / it.wcol, see 21h-woods). The light warms and deepens a colour, so it is
   turned back first: a piece in plain light then looks like the sample in the library */
const unlit=y=>{const a=2.43*y-2.51,b=.59*y-.03,c=.14*y;return Math.max(.002,(-b-Math.sqrt(Math.max(0,b*b-4*a*c)))/(2*a)/.8)};
const woodC=()=>hex(woodHex(it)).map(unlit);
/* the pattern carved on the wooden front (19/12): four to choose from, or a photo of the real one */
const FRN=['نجوم','معينات','ورود','سادة'];
const S={fr:0,lay:oW?0:2,pA:0,pB:0,pD:0,pC:1,dim:1,tab:1,wal:1,...(opt.client?{dim:0}:(v=>({dim:v.dim==null?0:v.dim,wal:v.wal==null?1:v.wal}))(load('asalat-s3dv2',{})))};
/* 20/12: the sizes are hidden at first for everyone (asked); «العرض ← المقاسات» shows them, remembered on the phone (a new key, so phones that kept the old state start hidden too) */
/* 19/12 (client page): the colours chosen by the manager are kept with the product: it.s3c = {pA,pB,pC,fr,rug} (the wood is the colour of the order) */
const CK=['pA','pB','pC','pD','fr'],RK=['on','d','c','s','w','l'];if(it.s3c)CK.forEach(k=>{const L=k==='fr'?FRN:PAL[k[1]];if(Number.isInteger(it.s3c[k])&&L[it.s3c[k]])S[k]=it.s3c[k]});
/* HX: the plain colour of a library fabric (shown when it has no photo), kept in it.s3c.h */
const HX={},hxSet=h=>{for(const k of'ABDC')if(h&&/^#[0-9a-f]{6}$/i.test(h[k]||''))HX[k]=h[k];else delete HX[k]},palOf=k=>HX[k]?['',HX[k]]:(PAL[k]||PAL.A)[S['p'+k]||0];hxSet((it.s3c||{}).h);const RG={on:1,d:3,c:5,s:it.shape==='P'||it.shape==='R'?2:0,w:0,l:0,im:null,n:0};if(it.s3c&&it.s3c.rug)RK.forEach(k=>{const v=it.s3c.rug[k];if(Number.isFinite(v)&&v>=0&&(k!=='d'||v<4)&&(k!=='c'||v<6)&&v<=1000)RG[k]=v});let FKF=!!(it.s3c&&it.s3c.fk);const cols=()=>({...(FKF?{fk:1}:{}),...Object.fromEntries(CK.filter(k=>k!=='pD'||S.pD).map(k=>[k,S[k]])),...(Object.keys(HX).length?{h:Object.fromEntries([...'ABDC'].filter(k=>HX[k]).map(k=>[k,HX[k]]))}:{}),rug:Object.fromEntries(RK.map(k=>[k,RG[k]]))}),base3=cols();let Cc=null,sel=null,W0=0,ZM=0,alive=true;
const K=100,CH=58;
/* construction (19/12, his rules): one main wood runs under everything, from the corner to the very end; the foam, the armrests and the boxes
   stand on it, and a decoration piece is simply the uncovered end of it. F foam height (it.height, 27); the wooden front is it.front high (17)
   and stands it.fgap (3) off the floor. GP = that gap, H = HT = top of the wood; seat = gap + front + foam (47).
   Armrest (55) and box (40) are measured from the top of the wood. */
let D=75,F=27,GP=3,HT=20,H=20,SY=47;const AH=55,BH=40;
/* the height of the armrest / box model chosen in the order, as written in the settings (19/12); it.mh on the client's page */
const hOf=(id,d)=>num((it.mh||{})[id])||num((typeof abModel==='function'&&abModel(id)||{}).h)||d;
/* G-lounge, polygon and round salons (19/12): cu: cushions where two sides of a polygon meet (1 = cut to the joint, his choice; 0 plain).
   The round one has no button yet (still discussed): wf / ff = pieces of its wood / foam (0 = really curved) */
const RD={cu:1,wf:0,ff:0};let GN=false,BBX=null;
/* the triangular corner box (19/12, his rules): its top is 20 above the cushions; on its long side, at the top, the same carved front as the
   wood (as high, 2 thick); the lid comes out 3 on that side: 2 over the front and 1 beyond it. lt = thickness of the lid.
   TQ: the square corner box, built the same way on its two sides towards the salon, with his own numbers: 5 above the cushions, front 18 */
const TB={up:20,fh:0,ft:2,lo:3,lt:3},TQ={up:5,fh:18,ft:2,lo:3,lt:3};let DY=114;const tbTop=()=>SY+CH+TB.up,tbF=()=>TB.fh||HT-GP;
/* the rug, for display only (19/12, his choice to start from: plain with a border, beige and olive, rectangular, automatic size). on, d design,
   c colours (0 = as the flower fabric), s shape (1 round), w × l in cm (0 = as the free floor): kept in it.s3c.rug; im: its own photo, from it.s3f.R */
const RGN=['كلاسيكي','نقش متكرر','أمازيغي','سادة بإطار'],RGS=[[160,230],[200,290],[250,350],[300,400]];let rugT=null,rugK='',rugD=[0,0,0,0],rugS=0,rugN=8,rugRot=0;
const RGC=[null,['كريمي وبني','#efe6d3','#4a3628'],['أحمر وذهبي','#7c1f26','#e0bf8a'],['أزرق وكريمي','#24406b','#e9ddc4'],['رمادي وأبيض','#6d7378','#efece5'],['بيج وزيتي','#cdbb98','#5a6240']];
const rugCol=()=>{if(RGC[RG.c])return RGC[RG.c].slice(1);if(ED.A&&ED.A.tile){const x=mkc(2,2).getContext('2d');x.drawImage(ED.A.tile.c,0,0,2,2);const d=x.getImageData(0,0,1,1).data;return['#'+[0,1,2].map(i=>Math.round(d[i]*.8).toString(16).padStart(2,'0')).join(''),'#eadfc8']}return HX.A?[HX.A,'#eadfc8']:PAL.A[S.pA].slice(1)};
/* the whole rug drawn once, in cm, at its real proportions */
function rugDraw(w,l){const z=1024/Math.max(w,l),c=mkc(w*z,l*z),x=c.getContext('2d');if(RG.im){x.drawImage(RG.im,0,0,c.width,c.height);return c}const[a,b]=rugCol();x.scale(z,z);x.lineJoin='round';
 const box=(d,st,lw)=>{x.strokeStyle=st;x.lineWidth=lw;x.beginPath();if(rugS===2){const q=w/2-d/Math.cos(Math.PI/rugN);for(let i=0;i<rugN;i++){const t=rugRot+i*2*Math.PI/rugN;x[i?'lineTo':'moveTo'](w/2+Math.cos(t)*q,l/2-Math.sin(t)*q)}x.closePath()}else if(rugS)x.ellipse(w/2,l/2,w/2-d,l/2-d,0,0,7);else x.rect(d,d,w-2*d,l-2*d);x.stroke()},dia=(cx,cy,q,h,f,st,lw)=>{x.beginPath();x.moveTo(cx,cy-h);x.lineTo(cx+q,cy);x.lineTo(cx,cy+h);x.lineTo(cx-q,cy);x.closePath();if(f){x.fillStyle=f;x.fill()}if(st){x.strokeStyle=st;x.lineWidth=lw;x.stroke()}},
  fl=(cx,cy,q,f)=>{x.fillStyle=f;for(let k=0;k<8;k++){x.save();x.translate(cx,cy);x.rotate(k*Math.PI/4);x.beginPath();x.ellipse(0,-q*.6,q*.17,q*.4,0,0,7);x.fill();x.restore()}x.beginPath();x.arc(cx,cy,q*.16,0,7);x.fill()};
 x.fillStyle=a;x.fillRect(0,0,w,l);
 if(RG.d===2){/* Amazigh: loose lozenges in thin dark lines on a light ground */const n=Math.max(2,Math.round(w/55)),q=w/n,m=Math.max(2,Math.round(l/75)),h=l/m;for(let j=-1;j<=m;j++)for(let i=-1;i<=n;i++)for(const o of[0,.5]){const cx=(i+.5+o)*q,cy=(j+.5+o)*h;if(!o)dia(cx,cy,q/2,h/2,0,b,2.2);dia(cx,cy,q*.1,h*.1,o?0:b,b,1.6)}}
 else if(RG.d===1){const n=Math.max(2,Math.round((w-30)/42)),q=(w-30)/n,m=Math.max(2,Math.round((l-30)/42)),h=(l-30)/m;x.globalAlpha=.75;for(let j=0;j<m;j++)for(let i=0;i<n;i++){const cx=15+(i+.5)*q,cy=15+(j+.5)*h;dia(cx,cy,q/2,h/2,0,b,1.1);fl(cx,cy,q*.3,b);if(i<n-1&&j<m-1)fl(cx+q/2,cy+h/2,q*.16,b)}x.globalAlpha=1}
 else if(RG.d===0){/* classic: borders, corners, a medallion in the middle */x.globalAlpha=.4;for(let y=44;y<l-34;y+=17)for(let i=44+((y/17|0)%2)*8;i<w-34;i+=17)fl(i,y,4.5,b);x.globalAlpha=1;const q=Math.min(w,l)*.27,h=q*Math.min(1.5,Math.max(1,l/w));if(!rugS)for(const[i,j]of[[0,0],[1,0],[0,1],[1,1]])dia(i*w,j*l,q*1.1,h*1.1,a,b,2);dia(w/2,l/2,q,h,b);dia(w/2,l/2,q*.88,h*.88,a);dia(w/2,l/2,q*.8,h*.8,0,b,1.4);fl(w/2,l/2,q*.5,b);
  box(13,b,22);box(13,a,18);const P=rugS?[...Array(Math.round((w+l)*1.4/22))].map((_,i,A)=>{const t=i/A.length*2*Math.PI;return[w/2+Math.cos(t)*(w/2-13),l/2+Math.sin(t)*(l/2-13)]}):[];if(!rugS){const n=Math.round(w/20),m=Math.round(l/20);for(let i=0;i<n;i++){const u=13+(w-26)*i/(n-1);P.push([u,13],[u,l-13])}for(let i=1;i<m-1;i++){const u=13+(l-26)*i/(m-1);P.push([13,u],[w-13,u])}}P.forEach(([u,v])=>fl(u,v,7,b));box(27,b,1.5)}
 if(RG.d===3){box(16,b,9);box(26,b,1.6)}box(2.5,RG.d===2?a:b,RG.d===2?3:5);return c}
const rugTx=()=>{const[,,w,l]=rugD,k=JSON.stringify([RG.d,RG.c,rugS,rugN,rugRot,w,l,RG.im?RG.n:0,RG.c||RG.im?0:rugCol()]);if(k!==rugK){if(rugT)gl.deleteTexture(rugT);rugT=tex(0,0,rugDraw(w,l));rugK=k}return{t:rugT,w,h:l,ox:.5,oy:.5}};
const hex=h=>[1,3,5].map(i=>Math.pow(parseInt(h.slice(i,i+2),16)/255,2.2));
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nrm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
const mul=(a,b)=>{const o=[];for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o.push(s)}return o};
const look=(e,t,u)=>{const z=nrm(sub(e,t)),x=nrm(crs(u,z)),y=crs(z,x);return[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1]};
const persp=(f,a,n,r)=>{const t=1/Math.tan(f/2);return[t/a,0,0,0,0,t,0,0,0,0,(r+n)/(n-r),-1,0,0,2*r*n/(n-r),0]};
const ortho=(w,h,n,r)=>[1/w,0,0,0,0,1/h,0,0,0,0,-2/(r-n),0,0,0,-(r+n)/(r-n),1];

/* meshes: position 3, normal 3, uv 2 (cm), shade 1; one list of triangles per material */
let B={};
const put=(m,a,b,c)=>{(B[m]=B[m]||[]).push(...a,...b,...c)};
const quad=(m,a,b,c,d)=>{put(m,a,b,c);put(m,a,c,d)};
/* convex plan outline [x,z] raised from y0 to y1; R rounds it seen from above, r rounds its top edge */
function loaf(m,P,y0,y1,R,r){if(oF&&(m==='wood'||m==='dark'))return;
 let ar=0;P.forEach((p,i)=>{const q=P[(i+1)%P.length];ar+=p[0]*q[1]-q[0]*p[1]});if(ar<0)P=P.slice().reverse();
 const n=P.length,E=P.map((p,i)=>{const q=P[(i+1)%n],l=Math.hypot(q[0]-p[0],q[1]-p[1]),N=[(q[1]-p[1])/l,-(q[0]-p[0])/l];return{N,c:p[0]*N[0]+p[1]*N[1]-R}});
 const ring=[];let s=0;
 P.forEach((p,i)=>{const a=E[(i+n-1)%n],b=E[i],dt=a.N[0]*b.N[1]-a.N[1]*b.N[0],x=(a.c*b.N[1]-b.c*a.N[1])/dt,z=(a.N[0]*b.c-b.N[0]*a.c)/dt;let t0=Math.atan2(a.N[1],a.N[0]),t1=Math.atan2(b.N[1],b.N[0]);while(t1<t0)t1+=2*Math.PI;for(let k=0;k<=4;k++){const t=t0+(t1-t0)*k/4;ring.push([x,z,Math.cos(t),Math.sin(t)])}});
 const C=ring.length,L=[[R,y0,0,.62],[R,Math.min(y0+6,(y0+y1)/2),0,1]];for(let k=0;k<=5;k++){const t=k/5*Math.PI/2;L.push([R-r+r*Math.cos(t),y1-r+r*Math.sin(t),Math.sin(t),1])}
 const V=(i,l)=>{const q=ring[i%C],[d,y,u,o]=L[l],c=Math.sqrt(1-u*u),X=q[0]+q[2]*d,Z=q[1]+q[3]*d,al=Math.abs(q[2])>Math.abs(q[3])?Z:X;return[X,y,Z,q[2]*c,u,q[3]*c,u>.7?X:al,u>.7?Z:y,o]};
 for(let l=0;l<L.length-1;l++)for(let i=0;i<C;i++)quad(m,V(i,l),V(i,l+1),V(i+1,l+1),V(i+1,l));
 const cx=ring.reduce((t,q)=>t+q[0],0)/C,cz=ring.reduce((t,q)=>t+q[1],0)/C,e=L.length-1,M=[cx,y1,cz,0,1,0,cx,cz,1];for(let i=0;i<C;i++)put(m,M,V(i+1,e),V(i,e));
}
const rect=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
/* 21/12 (chosen on the trial): the small cushions in front of the large ones: 60×30 between two large ones; at a triangular corner, on each side, 45×45 before 50×50.
   it.scu = {hide, off:{key}, k:{kind: look}, o:{key: look}}, look = {s: 'p' whole | 'h' cut across | 'v' envelope, f: fabric of the flap, b: fabric letter or plain 'z0'…} */
/* shown at once to the manager; to the workers only once a choice is saved (it.scu); the client's page never receives it.scu, so never there for now */
const scShow=()=>!(it.scu||{}).hide&&(!ro||!!it.scu);
const scLook=k=>scLookOf(it,k),scOff=k=>scOffOf(it,k),scMid=c=>scMidOf(it,c),scKeys=c=>scKeysOf(it,c);
/* a small cushion rests on those behind it: moved back along nx (from o + nx·45) until its back touches one of them; OB = the cushions already placed */
const SC_L=.17;let OB=[];const bul=(u,v)=>Math.pow(Math.max(0,(1-Math.pow(Math.abs(u),3.2))*(1-Math.pow(Math.abs(v),3.2))),.42);
function rest(o,nx,[w,h,t]){const ux=crs([0,1,0],nx),c=Math.cos(SC_L),q=Math.sin(SC_L),up=[-nx[0]*q,c,-nx[2]*q],fr=[nx[0]*c,q,nx[2]*c],P=[],N=OB.filter(b=>Math.hypot(b.o[0]-o[0],b.o[2]-o[2])<130);
 for(let i=-8;i<=8;i++)for(let j=-5;j<=5;j++){const u=i/8,v=j/5,d=-t/2*bul(u,v);P.push([0,1,2].map(m=>o[m]+ux[m]*u*w/2+up[m]*(1+v)*h/2+fr[m]*d))}
 const hit=f=>P.some(p=>N.some(b=>{const z=[0,1,2].map(m=>p[m]+nx[m]*f-b.o[m]),u=dot(z,b.ux)/b.w*2;if(Math.abs(u)>=1)return false;const v=dot(z,b.up)/b.h*2-1;return Math.abs(v)<1&&dot(z,b.fr)<b.t/2*bul(u,v)-.5}));
 let a=-12,b=45;if(!N.length||!hit(a))return 12;for(let i=0;i<9;i++){const m=(a+b)/2;hit(m)?a=m:b=m}return b}
function small(key,o,nx){const k=scKind(key),[w,h,t]=SC_M[k],L=scLook(key),ux=crs([0,1,0],nx),le=SC_L;pillow([{f:L.b,net:1}],o,ux,nx,w,h,t,le,{t:'sc',key});if(L.s==='p')return;
 const c=Math.cos(le),q=Math.sin(le),up=[-nx[0]*q,c,-nx[2]*q],fr=[nx[0]*c,q,nx[2]*c],pt=(u,v,z)=>{const e=Math.pow(Math.max(0,(1-Math.pow(Math.abs(u),3.2))*(1-Math.pow(Math.abs(v),3.2))),.42),a=u*w/2*(Math.abs(u)>.6?1-.045*(1-v*v)*(Math.abs(u)-.6)/.4:1),b=h/2+v*h/2*(Math.abs(v)>.6?1-.05*(1-u*u)*(Math.abs(v)-.6)/.4:1),d=t/2*e+z;return{p:[0,1,2].map(i=>o[i]+ux[i]*a+up[i]*b+fr[i]*d),a,b,e}};
 const vb=L.s==='h'?()=>-.08:u=>-.42+Math.abs(u)*.95,N=24,K=10,nm=(u,v,z)=>{let n=nrm(crs(sub(pt(Math.min(1,u+.08),v,z).p,pt(Math.max(-1,u-.08),v,z).p),sub(pt(u,Math.min(1,v+.08),z).p,pt(u,Math.max(-1,v-.08),z).p)));return dot(n,fr)<0?n.map(x=>-x):n},V=(u,v,z)=>{const g=pt(u,v,z);return[...g.p,...nm(u,v,z),g.a,g.b-h/2,.75+.25*Math.min(1,g.e*1.3)]};
 for(let i=0;i<N;i++){const u0=i/N*2-1,u1=(i+1)/N*2-1,y=(u,j)=>1-(1-vb(u))*j/K;for(let j=0;j<K;j++)quad('f'+L.f,V(u0,y(u0,j+1),.5),V(u1,y(u1,j+1),.5),V(u1,y(u1,j),.5),V(u0,y(u0,j),.5))}
 const F=60,tl=7/h*2;for(let i=0;i<F;i++){const u0=i/F*2-1,u1=(i+.72)/F*2-1,ur=(i+1)/F*2-1,f=u=>Math.max(-1,vb(u)-tl*(i%2?1:.86));quad('fgold',V(u0,f(u0),.9),V(u1,f(u1),.9),V(u1,vb(u1),1.1),V(u0,vb(u0),1.1));const e=u=>vb(u)-tl*.22;quad('fgold',V(u0,e(u0),1.3),V(ur,e(ur),1.3),V(ur,vb(ur)+.03,1.3),V(u0,vb(u0)+.03,1.3))}}
/* soft cushion w×h×t; its face is made of the pieces P = [{f, net}], left to right as seen from the room */
/* ml, mr: an end cut along the joint of two sides (polygon), as thick as the cushion itself */
/* 21/12 بليزة / شنطة: the large cushions and the small oblong ones get flat ends (the gusset, in سامبل or the small one's own plain) and a gold cord round them */
const blOf=(pick,P)=>!swBl(it)||!pick?'':pick.t==='cu'||pick.t==='co'?'fC':pick.t==='sc'&&pick.key[0]==='m'?'f'+(P[0].f[0]==='z'||P[0].f==='C'?P[0].f:'C'):'';
/* 21/12 (asked): stuffed, a بليزة cushion loses about 2–3 cm of length and its face swells between the flat ends: a small gap shows between the cushions */
function pillow(P,o,ux,nx,w,h,t,lean,pick,ml=0,mr=0){const BL=blOf(pick,P),KB=BL?Math.min(1,swG(it)/t):0;if(BL)w-=2.5;
 const c=Math.cos(lean),s=Math.sin(lean),up=[-nx[0]*s,c,-nx[2]*s],fr=[nx[0]*c,s,nx[2]*c],WK=RQ&&!(pick&&pick.t==='sc')?1:0,N=WK?24:14,sd=(o[0]*.013+o[2]*.017)%6.283,tot=P.reduce((a,p)=>a+p.net,0);OB.push({o,ux,up,fr,w,h,t});
 const cutU=[];let acc=0;P.slice(0,-1).forEach(p=>{acc+=p.net;cutU.push(acc/tot*2-1)});
 const us=[...Array((WK?22:14)+1)].map((_,i,A)=>i/(A.length-1)*2-1).filter(u=>!cutU.some(q=>Math.abs(q-u)<.06&&Math.abs(u)<1));cutU.forEach(q=>us.push(q-.016,q,q+.016));us.sort((a,b)=>a-b);
 const pt=(u,v,g)=>{const U=u<0&&ml||u>0&&mr?0:Math.abs(u),e=BL?Math.pow(Math.max(0,1-Math.pow(Math.abs(v),3.2)),.42)*(KB+(1-KB)*Math.pow(Math.max(0,1-Math.pow(U,3.2)),.42)):Math.pow(Math.max(0,(1-Math.pow(U,3.2))*(1-Math.pow(Math.abs(v),3.2))),.42),q=cutU.reduce((m,x)=>Math.min(m,Math.abs(x-u)),9)<.004?.94:1;
  let a=u*w/2*(Math.abs(u)>.6&&!(u<0?ml:mr)&&!BL?1-.045*(1-v*v)*(Math.abs(u)-.6)/.4:1),b=h/2+v*h/2*(Math.abs(v)>.6?1-.05*(1-u*u)*(Math.abs(v)-.6)/.4:1),d=g*t/2*e*q*(1+WK*(.16*Math.sin(v*8.5+u*2.6+sd)*Math.pow(Math.abs(u),3)*(1-.5*v*v)+.03*Math.sin(u*9.+v*3.1+sd*2.)*(1-v*v)+.02*Math.sin(v*5.3-u*4.7+sd)));if(ml&&u<0)a-=(d*c-b*s)*ml*u;if(mr&&u>0)a-=(d*c-b*s)*mr*u;
  return{p:[0,1,2].map(k=>o[k]+ux[k]*a+up[k]*b+fr[k]*d),a,b,e,q}};
 for(const[m,u]of[[ml,-1],[mr,1]])if(m||BL)for(let j=0;j<N;j++){const A=(v,g)=>{const q=pt(u,v,g);return[...q.p,ux[0]*u,0,ux[2]*u,q.d||0,q.b,.8]},v0=j/N*2-1,v1=(j+1)/N*2-1;quad(BL||'f'+P[u<0?0:P.length-1].f,A(v0,-1),A(v0,1),A(v1,1),A(v1,-1))}
 if(BL){const cw=Math.max(.5,num(swOf(it).cord)||1)/2;for(const u of[-1,1])for(const g of[1,-1])for(let j=0;j<N;j++){const v0=j/N*2-1,v1=(j+1)/N*2-1,P0=pt(u,v0,g).p,P1=pt(u,v1,g).p,n=fr.map(x=>x*g),C=(p,s)=>[...p.map((x,k)=>x+ux[k]*u*s*cw+n[k]*cw*.6),...n,0,0,1];quad('fgold',C(P0,-1),C(P1,-1),C(P1,1),C(P0,1))}}
 const M=us.length;for(const g of[1,-1]){const G=[];for(let j=0;j<=N;j++)for(let i=0;i<M;i++){const v=j/N*2-1,dv=2/N,q=pt(us[i],v,g),A=pt(Math.min(1,us[i]+.1),v,g).p,A0=pt(Math.max(-1,us[i]-.1),v,g).p,Z=pt(us[i],Math.min(1,v+dv),g).p,Z0=pt(us[i],Math.max(-1,v-dv),g).p;let n=nrm(crs(sub(A,A0),sub(Z,Z0)));if(dot(n,fr)*g<0)n=n.map(x=>-x);G.push([...q.p,...n,q.a,q.b-h/2,(.72+.28*Math.min(1,q.e*1.3))*(q.q<1?.5:1)])}
  for(let i=0;i<M-1;i++){const um=(us[i]+us[i+1])/2,m=g>0?'f'+P[cutU.filter(x=>x<um).length].f:'fC';for(let j=0;j<N;j++){const k=j*M+i;quad(m,G[k],G[k+1],G[k+M+1],G[k+M])}}}
 if(pick){const x={...pick,o:[0,1,2].map(k=>o[k]+up[k]*h/2),ax:[ux,up,fr],h:[w/2,h/2,t/2]};PK.push(x);if(isSel(pick)){for(const g of[-1,1])for(const[a,b,ha,hb]of[[0,g*(h/2+1),w/2+2,1],[g*(w/2+1),0,1,h/2+2]]){const V=(i,j)=>[...[0,1,2].map(k=>x.o[k]+ux[k]*(a+i*ha)+up[k]*(b+j*hb)+fr[k]*3),...fr,0,0,1];quad('sel',V(-1,-1),V(1,-1),V(1,1),V(-1,1))}}}
}
/* carved front between two plan points: frame rails and a pattern panel; n = outward direction */
/* ms, me (19/12, asked): 1 = this end is cut at 45° and meets the next front, so that the two look like one piece turning the corner;
   u0: where the pattern starts, so that it runs on around the corner */
function front(p,q,n,y0,y1,seat,ms=0,me=0,u0,np){if(oF)return;
 const l=Math.hypot(q[0]-p[0],q[1]-p[1]),u=[(q[0]-p[0])/l,(q[1]-p[1])/l],at=(a,o)=>{const c=a<=0?a-o*ms:a>=l?a+o*me:a;return[p[0]+u[0]*c+n[0]*o,p[1]+u[1]*c+n[1]*o]},k=Math.max(1,Math.round(l/95)),w=l/k,b=4,R=ms||me?.04:.5,su=u0??-l/2;
 const V=(a,y,o)=>{const s=at(a,o),c=a<=0?a-o*ms:a>=l?a+o*me:a;return[s[0],y,s[1],n[0],0,n[1],su+c,y-(y0+y1)/2,1]};
 const bar=(a0,a1,h0,h1)=>loaf('wood',[at(a0,-.5),at(a1,-.5),at(a1,1.6),at(a0,1.6)],h0,h1,R,R);
 if(seat&&ph.W){bar(0,l,y0,y1);quad('cfp',V(0,y0,1.7),V(l,y0,1.7),V(l,y1,1.7),V(0,y1,1.7));return}
 bar(0,l,y0,y0+b);bar(0,l,y1-b,y1);if(!np)for(let i=0;i<=k;i++){const a=Math.min(l-b/2,Math.max(b/2,i*w));bar(a-b/2,a+b/2,y0+b,y1-b)}
 quad(seat?S.fr===3?'wood':'cfr':'carve',V(0,y0+b,.3),V(l,y0+b,.3),V(l,y1-b,.3),V(0,y1-b,.3));
}
/* side frames: o = wall corner where the side starts, u = along the wall, n = into the room */
let FR={};
/* where two sides of a polygon meet, both are cut along the line that halves the angle: f.js / f.je = the slope of that cut at the start / end */
const ca=(f,a,q)=>{if(f.js)a=a<.01?q*f.js:Math.max(a,q*f.js);if(f.je)a=a>f.w-.01?f.w-q*f.je:Math.min(a,f.w-q*f.je);return a};
const at=(k,a,q)=>{const f=FR[k];if(f.arc){const t=f.a0+a/f.R,r=f.R-q;return[f.c[0]+r*Math.cos(t),f.c[1]+r*Math.sin(t)]}a=ca(f,a,q);return[f.o[0]+f.u[0]*a+f.n[0]*q,f.o[1]+f.u[1]*a+f.n[1]*q]};
const sq=(k,a,b,q0,q1)=>[at(k,a,q0),at(k,b,q0),at(k,b,q1),at(k,a,q1)];
/* armrest standing on the main wood between a and b along side k. Its shape is the one chosen in the order (the owner's four pictures):
   straight = a full panel · slant = the front top corner cut · curve = the front rounded · steps = three rising columns and a half panel.
   A model he added himself has only a picture, so it is drawn straight unless it was made from one of the four */
const armKind=id=>{if(!id)return'straight';if(ARMSH[id])return id;const m=typeof abModel==='function'?abModel(id):null,q=m&&String(m.ic||'').split(':')[1];return ARMSH[q]?q:'straight'};
const ARMP={straight:[[1,0],[1,1],[0,1],[0,0]],slant:[[1,0],[1,.6],[.74,1],[0,1],[0,0]],curve:[[1,0],[1,.42],...Array.from({length:11},(_,i)=>{const t=(i+1)/12*Math.PI/2;return[.5+.5*Math.cos(t),.42+.58*Math.sin(t)]}),[.5,1],[0,1],[0,0]],steps:[[.5,0],[.5,1],[0,1],[0,0]]};
function arm(k,a,b,kind,hh=AH){const f=FR[k],W=D-2,y0=H-.3,Y=h=>y0+h*hh,P=ARMP[kind].map(([q,h])=>[q*W+1,Y(h)]),n=P.length,
  V=(al,p,N)=>{const c=at(k,al,p[0]);return[c[0],p[1],c[1],...N,p[0],p[1],1]},cen=Q=>[0,1].map(i=>Q.reduce((t,q)=>t+q[i],0)/Q.length),
  /* the outline moved in by d (it is convex) */
  ins=(Q,d)=>{const m=cen(Q),L=Q.map((p,i)=>{const q=Q[(i+1)%Q.length],l=Math.hypot(q[0]-p[0],q[1]-p[1])||1;let N=[(q[1]-p[1])/l,-(q[0]-p[0])/l];if(N[0]*(m[0]-p[0])+N[1]*(m[1]-p[1])<0)N=[-N[0],-N[1]];return{N,c:N[0]*p[0]+N[1]*p[1]+d}});return Q.map((_,i)=>{const g=L[(i+Q.length-1)%Q.length],h=L[i],t=g.N[0]*h.N[1]-g.N[1]*h.N[0];return Math.abs(t)<.02?[Q[i][0]+h.N[0]*d,Q[i][1]+h.N[1]*d]:[(g.c*h.N[1]-h.c*g.N[1])/t,(g.N[0]*h.c-h.N[0]*g.c)/t]})};
 const face=(m,Q,al,N)=>{const c=cen(Q);Q.forEach((p,i)=>put(m,V(al,c,N),V(al,p,N),V(al,Q[(i+1)%Q.length],N)))};
 for(const[al,sg]of[[a,-1],[b,1]]){const N=[f.u[0]*sg,0,f.u[1]*sg];face('wood',P,al,N);face('dark',ins(P,4.2),al+sg*.08,N);face('wood',ins(P,4.9),al+sg*.16,N)}
 const c=cen(P);P.forEach((p,i)=>{const q=P[(i+1)%n],l=Math.hypot(q[0]-p[0],q[1]-p[1])||1;let N=[(q[1]-p[1])/l,-(q[0]-p[0])/l];if(N[0]*(p[0]-c[0])+N[1]*(p[1]-c[1])<0)N=[-N[0],-N[1]];const M=[f.n[0]*N[0],N[1],f.n[1]*N[0]];quad('wood',V(a,p,M),V(b,p,M),V(b,q,M),V(a,q,M))});
 if(kind==='steps'){const R=Math.max(1.5,Math.min(4.2,(b-a)/2-.2));[[.93,.5],[.785,.73],[.64,.96]].forEach(([q,h])=>{const m=at(k,(a+b)/2,q*W+1);loaf('wood',[...Array(16)].map((_,i)=>[m[0]+Math.cos(i*Math.PI/8)*R,m[1]+Math.sin(i*Math.PI/8)*R]),y0,Y(h),.4,.4)})}}
/* foam piece a..b of side k, covered in C; the pieces of A / B (extensions, مضمة) run over its top and front */
function foam(k,a,b,L,abs){const f=FR[k],sm=abs!=null&&f.sm,R=4.5,pr=[[0,SY,0,1]];for(let i=0;i<=6;i++){const t=i/6*Math.PI/2;pr.push([D-R+R*Math.sin(t),SY-R+R*Math.cos(t),Math.sin(t),Math.cos(t)])}pr.push([D,H+5,1,0],[D,H,1,0]);
 if(!(f.js&&a<.01))a+=.4;if(!(f.je&&b>f.w-.01))b-=.4;const X=[[a,'C'],...L.flatMap(p=>[[Math.max(a,p.a),p.f],[Math.min(b,p.b),'C']]),[b,'C']].sort((p,q)=>p[0]-q[0]);
 const seg=(x,y,m,mid,o0,o1)=>{let s=0;for(let i=0;i<pr.length-1;i++){const p=pr[i],q=pr[i+1],s1=s+Math.hypot(q[0]-p[0],q[1]-p[1]),V=(al,r,sv,o)=>{const c=at(k,al,r[0]);return[c[0],r[1],c[1],f.n[0]*r[2],r[3],f.n[1]*r[2],ca(f,al,r[0])-mid,sv,o*(r[1]<=H?.6:1)]};quad(m,V(x,p,s,o0),V(y,p,s,o1),V(y,q,s1,o1),V(x,q,s1,o0));s=s1}};
 const cov=[];let c0=a;L.slice().sort((p,q)=>p.a-q.a).forEach(p=>{const x=Math.max(a,p.a),y=Math.min(b,p.b);if(y<=x)return;if(x>c0+.01)cov.push([c0,x,'fC']);cov.push([x,y,'f'+p.f]);c0=Math.max(c0,y)});if(b>c0+.01)cov.push([c0,b,'fC']);
 cov.forEach(([x,y,m])=>{const e=Math.min(1.2,(y-x)/3),mid=sm?-abs:(x+y)/2;if(sm){seg(x,y,m,mid,1,1);return}seg(x,x+e,m,mid,.5,1);seg(x+e,y-e,m,mid,1,1);seg(y-e,y,m,mid,1,.5)});
 {/* its back, seen from outside a closed salon */const V=(al,y)=>{const c=at(k,al,0);return[c[0],y,c[1],-f.n[0],0,-f.n[1],al,y,.8]};quad('fC',V(a,H),V(b,H),V(b,SY),V(a,SY))}
 for(const[al,sg]of[[a,-1],[b,1]]){if(sg<0?f.js&&a<.01:f.je&&b>f.w-.01)continue;const n=[f.u[0]*sg,0,f.u[1]*sg],c=at(k,al,D/2),V=r=>{const p=at(k,al,r[0]);return[p[0],r[1],p[1],...n,r[0],r[1],.8]},o=[c[0],(SY+H)/2,c[1],...n,0,0,.8],q=[...pr,[0,H,0,0],pr[0]];for(let i=0;i<q.length-1;i++)put('fC',o,V(q[i]),V(q[i+1]))}}
/* a box standing on the main wood, its front towards the room */
function chest(k,a,b,hh=BH){loaf('wood',sq(k,a+.3,b-.3,0,D-1.5),H-.3,H+hh,.8,.8);front(at(k,a+1,D-1.5),at(k,b-1,D-1.5),[FR[k].n[0],FR[k].n[1]],Math.max(HT,H)+1,H+hh-1)}
/* the piece of a round salon under the point a (a straight, uncut frame of its own), and how far its own zero is from the side's */
const near=(k,a)=>{const f=FR[k];if(!f.arc)return[k,0];const M=f.ws.length,i=Math.min(M-1,Math.max(0,Math.floor(a/f.w*M)));return[f.ws[i]+'n',i*f.w/M]};
/* frames of a G-lounge, a polygon or a round salon, taken from the plan of the app itself; the middle of the free floor and where one walks in */
function frames3(c,SD,bk,CR){const G=frames(it),T=it.shape==='P'?Math.tan(Math.PI/pN(it)):0;FR={};
 SD.forEach((k,i)=>{const f=G.F[k];if(!f.arc){FR[k]={o:f.o.slice(),u:f.u,n:f.n,w:c[k].wood,js:T&&i>0?T:0,je:T&&i<SD.length-1?T:0};return}
  const g=rGeo(it),w=c[k].wood,A=FR[k]={arc:1,R:f.R,c:f.c.slice(),a0:f.a0,w};for(const[nm,m]of[['ws',RD.wf],['fs',RD.ff]]){const M=m||Math.max(24,Math.round(w/16));A[nm]=[];for(let j=0;j<M;j++){const t0=f.a0+j*w/M/f.R,t1=f.a0+(j+1)*w/M/f.R,p=[f.c[0]+f.R*Math.cos(t0),f.c[1]+f.R*Math.sin(t0)],q=[f.c[0]+f.R*Math.cos(t1),f.c[1]+f.R*Math.sin(t1)],l=Math.hypot(q[0]-p[0],q[1]-p[1]),u=[(q[0]-p[0])/l,(q[1]-p[1])/l],t=Math.tan((t1-t0)/2),key=k+nm+j;
   FR[key]={o:p,u,n:[-u[1],u[0]],w:l,js:j?t:0,je:j<M-1?t:0,sm:!m,s0:j*w/M,len:w/M};FR[key+'n']={o:p,u,n:[-u[1],u[0]],w:l};A[nm].push(key)}}});
 const pts=()=>SD.flatMap(k=>FR[k].arc?FR[k].ws.flatMap(q=>[at(q,0,0),at(q,FR[q].w,0)]):[at(k,0,-bk(k)),at(k,FR[k].w,-bk(k)),at(k,0,D),at(k,FR[k].w,D)]);
 let P=pts();const mn=[0,1].map(i=>Math.min(...P.map(p=>p[i])));Object.values(FR).forEach(f=>{const o=f.arc?f.c:f.o;if(o.mv)return;o[0]-=mn[0];o[1]-=mn[1];o.mv=1});P=pts();W0=Math.max(...P.map(p=>p[0]));ZM=Math.max(...P.map(p=>p[1]));
 /* LF: seen from the open bottom, not from the opening on top */const E=(endsOf(it)||[]).filter(([k])=>!isLF(it)||k==='B'||k==='D').map(([k,p])=>at(k,p==='s'?0:FR[k].w,D/2)),e=[0,1].map(i=>E.reduce((t,p)=>t+p[i],0)/E.length);let cx,cz,rw,rl,n=0,rot=0;
 if(it.shape==='O'){let x0=0,x1=W0,z0=0,z1=ZM;SD.forEach(k=>{const n=FR[k].n,q=at(k,0,D);if(n[0]>.5)x0=Math.max(x0,q[0]);if(n[0]<-.5)x1=Math.min(x1,q[0]);if(n[1]>.5)z0=Math.max(z0,q[1]);if(n[1]<-.5)z1=Math.min(z1,q[1])});cx=(x0+x1)/2;cz=(z0+z1)/2;rw=Math.max(50,(x1-x0)/2-30);rl=Math.max(50,(z1-z0)/2-30)}
 else if(it.shape==='R'){const f=FR.A;[cx,cz]=f.c;n=8;rot=Math.PI/8;rw=rl=Math.max(40,f.R-D-28)/Math.cos(Math.PI/8)}
 else{const V=[...SD.map(k=>at(k,0,0)),at(SD[SD.length-1],FR[SD[SD.length-1]].w,0)];n=pN(it);cx=V.reduce((t,p)=>t+p[0],0)/V.length;cz=V.reduce((t,p)=>t+p[1],0)/V.length;const ap=Math.min(...SD.map(k=>{const f=FR[k];return Math.abs((cx-f.o[0])*f.n[0]+(cz-f.o[1])*f.n[1])-D}));rot=Math.atan2(V[0][1]-cz,V[0][0]-cx);rw=rl=Math.max(40,ap-28)/Math.cos(Math.PI/n)}
 return BBX={P,ent:e,cx,cz,rw,rl,n,rot}}
/* one side of those salons: wood, carved front, end panels and foam. Sides that meet at an angle are cut along the joint, and the pattern runs on */
function sideG(k,a,b,w,cl,pass,c,ME){const f=FR[k],X=ENDP-1.6,run=(key,x,y,s,e,u0,np)=>{const g=FR[key],p=at(key,s?-X:x,D),q=at(key,e?y+X:y,D),js=!s&&g.js&&x<.01?-g.js:s?1:0,je=!e&&g.je&&y>g.w-.01?-g.je:e?1:0,l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(l>1)front(p,q,g.n,GP+.2,HT,1,js,je,u0,np);
   for(const z of['s','e'])if(z==='s'?s:e){const nk=FR[key+'n']?key+'n':key,o=z==='s'?-X:y+X,N=g.u.map(v=>z==='s'?-v:v);loaf('wood',sq(nk,...(z==='s'?[o,.2]:[y-.2,o]),0,D),GP,HT,.05,.05);if(z==='s')front(at(nk,o,0),at(nk,o,D),N,GP+.2,HT,1,0,1,u0-D);else front(at(nk,o,D),at(nk,o,0),N,GP+.2,HT,1,1,0,u0+l);EF.push({e:k+z,len:D+1.6,out:2,m:1})}
   const m=at(key,(x+y)/2,D),pk={t:'fr',key:'f',o:[m[0],(GP+HT)/2,m[1]],ax:[[g.u[0],0,g.u[1]],[0,1,0],[g.n[0],0,g.n[1]]],h:[l/2,(HT-GP)/2+1.5,3]};if(!oF)PK.push(pk);if(isSel(pk))loaf('sel',sq(key,x,y,D-1,D+2.6),HT-.2,HT+1,.04,.4);return l},
  wood=P=>{loaf('wood',P,GP,H-.2,.05,.05);if(GP>0){const m=[0,1].map(i=>P.reduce((t,q)=>t+q[i],0)/4);loaf('dark',P.map(q=>q.map((v,i)=>m[i]+(v-m[i])*.93)),0,GP+.5,.05,.05)}},
  fo=(key,x,y,L,gk,abs)=>{foam(key,x,y,L,abs);const g=FR[key],m=at(key,(x+y)/2,D/2),pk={t:'fo',key:gk,o:[m[0],(H+SY)/2,m[1]],ax:[[g.u[0],0,g.u[1]],[0,1,0],[g.n[0],0,g.n[1]]],h:[(y-x)/2,F/2,D/2]};PK.push(pk);if(isSel(pk))loaf('sel',sq(key,x,y,0,D+2.5),H-1.5,H+1,.04,.5)};
 if(!f.arc){wood(sq(k,a,b,0,D));const fa=pass[k+'s']&&a<1?D:a,fb=pass[k+'e']&&b>w-1?w-D:b;f.u0=BBX.u||0;BBX.u=f.u0+run(k,fa,fb,cl.s&&fa<1,cl.e&&fb>w-1,f.u0)}
 else{let u0=0;f.ws.forEach((q,i)=>{const g=FR[q],z=g.w/g.len;wood(sq(q,0,g.w,0,D));u0+=run(q,0,g.w,cl.s&&!i,cl.e&&i===f.ws.length-1,u0,g.sm)})}
 if(S.lay>0)c[k].segs.forEach(sg=>{const L=ME.filter(m=>m.side===k&&m.a<sg.b&&m.b>sg.a);if(!f.arc){fo(k,sg.a,sg.b,L,sg.key);return}
  f.fs.forEach(q=>{const g=FR[q],z=g.w/g.len,x=Math.max(sg.a,g.s0),y=Math.min(sg.b,g.s0+g.len);if(y-x<.5)return;const v=t=>(t-g.s0)*z;fo(q,v(x),v(y),L.filter(m=>m.a<y&&m.b>x).map(m=>({...m,a:v(Math.max(m.a,x)),b:v(Math.min(m.b,y))})),sg.key,g.s0)})})}
const isSel=p=>!!sel&&sel.t===p.t&&sel.key===p.key;
let Q={},PK=[],EP=[],EF=[];
function build(){
 B={};PK=[];OB=[];EP=[];EF=[];const c=Cc=calc(it),SD=sidesOf(it),CR=cornersOf(it)||[],EN=endsOf(it)||[],full=S.lay===2;D=num(it.depth)||75;{const v=(x,d)=>x==null||x===''?d:Math.max(0,num(x));F=num(it.height)||27;GP=Math.min(30,v(it.fgap,FRONT_GAP));HT=GP+Math.max(4,v(it.front,FRONT_H));if(oF)GP=HT=0;H=HT;SY=H+F}
 const open=(k,p)=>EN.some(([q,r])=>q===k&&r===p),fc=e=>(it.etype[e]||'arm')==='none'?0:ENDP,W=num(it.wood.A);W0=W;
 const aS=open('A','s')?fc('As'):0,bk=k=>c[k]&&hasBack(it,k)?backTk(it,k):0,tA=bk('A'),tB=bk('B'),tC=bk('C');FR={A:{o:[c.C?tC:aS,tA],u:[1,0],n:[0,1]}};if(c.B)FR.B={o:[W-tB,tA],u:[0,1],n:[-1,0]};if(c.C)FR.C={o:[tC,c.C.wood+tA],u:[0,-1],n:[1,0]};GN=!['I','L','U'].includes(it.shape);let GC=null;if(GN)GC=frames3(c,SD,bk,CR);
 if(GN){const h=num((it.back||{}).h)||78;SD.forEach(k=>{const t=bk(k),w=c[k].wood;if(!t||FR[k].arc)return;const x=CR.find(q=>q[0]===k),y=CR.find(q=>q[1]===k);loaf('wood',sq(k,y?-bk(y[0]):0,w+(x?bk(x[1]):0),-t,0),0,h,.1,.3)})}else{const h=num((it.back||{}).h)||78;if(tA)loaf('wood',rect(0,0,W,tA),0,h,.5,.5);if(tB)loaf('wood',rect(W-tB,0,W,num(it.wood.B)),0,h,.5,.5);if(tC)loaf('wood',rect(0,0,tC,num(it.wood.C)),0,h,.5,.5)}
 const L3=k=>[FR[k].n[0],FR[k].n[1]],ME=[...cdExt(it,c),...cdMads(it,c)],pass={};
 CR.forEach(([p,n],i)=>{const cn=it.corners[i];if(cn.type==='pass')pass[(cn.over||n)===n?n+'s':p+'e']=1});
 const base=(P,r)=>{loaf('wood',P,GP,H-.2,r||.6,r||.6);if(GP>0){const m=[0,1].map(i=>P.reduce((t,q)=>t+q[i],0)/P.length);loaf('dark',P.map(q=>q.map((v,i)=>{const d=v-m[i];return m[i]+Math.sign(d)*Math.max(0,Math.abs(d)-5)})),0,GP+.5,.5,.2)}},
  board=(p,q,n)=>{if(Math.hypot(q[0]-p[0],q[1]-p[1])>6)front(p,q,n,GP+.2,HT,1)};
 SD.forEach(k=>{const o=c[k],w=o.wood,cl={};let a=0,b=w;
  for(const p of['s','e'])if(open(k,p)){const e=k+p,t=eKind(it,e),dl=eDecor(it,e),al=t==='none'?0:num(it.ends[e]),G=(x,y)=>p==='s'?[x,y]:[w-y,w-x];
   /* 19/12 (corrected): as in the plan — the foam, then the armrest / box, then the decoration piece at the very end */
   if(al){const[x,y]=G(dl,dl+al);EP.push({k,p,t,a:x,b:y})}if(dl){const[x,y]=G(0,dl);EP.push({k,p,t:'decor',a:x,b:y})}
   if(t==='arm'&&al){const[x0,y0]=G(dl,dl+al),[kk,sh]=near(k,(x0+y0)/2),x=x0-sh,y=y0-sh,hh=hOf((it.eshape||{})[e],AH),m=at(kk,(x+y)/2,D/2),f=FR[kk],pk={t:'ar',key:e,o:[m[0],H+hh/2,m[1]],ax:[[f.u[0],0,f.u[1]],[0,1,0],[f.n[0],0,f.n[1]]],h:[Math.max(5,(y-x)/2),hh/2,D/2]};arm(kk,x,y,armKind((it.eshape||{})[e]),hh);PK.push(pk);if(isSel(pk))loaf('sel',sq(kk,x-2,y+2,0,D+2),H-.2,H+1.2,.5,.5)}if(t==='box'){const[x,y]=G(dl,dl+al),[kk,sh]=near(k,(x+y)/2);chest(kk,x-sh,y-sh,hOf((it.bstyle||{})[e],BH))}
   if((it.etype[e]||'arm')!=='none')cl[p]=1
   }else{const v=pass[k+p]?0:p==='s'?o.s:o.e;if(p==='s')a=v;else b=w-v}
  if(GN)sideG(k,a,b,w,cl,pass,c,ME);else{base(sq(k,a,b,0,D));{const fa=pass[k+'s']&&a<1?D:a,fb=pass[k+'e']&&b>w-1?w-D:b;const X=ENDP-1.6,ga=cl.s&&fa<1?-X:fa,gb=cl.e&&fb>w-1?w+X:fb,ms=ga<0?1:0,me=gb>w?1:0,l=gb-ga;if(l>6)front(at(k,ga,D),at(k,gb,D),L3(k),GP+.2,HT,1,ms,me);
   /* 19/12 (asked): the 2 cm panel closing the end of the wood, under the armrest, box or decoration, is the same carved front; mitred with the long one */
   for(const p of['s','e'])if(cl[p]){const x=p==='s'?-X:w+X,m=p==='s'?ms:me,N=FR[k].u.map(v=>p==='s'?-v:v);loaf('wood',sq(k,...(p==='s'?[x,.2]:[w-.2,x]),0,D),GP,HT,.05,.05);if(p==='s')front(at(k,x,0),at(k,x,D),N,GP+.2,HT,1,0,m,-l/2-D);else front(at(k,x,D),at(k,x,0),N,GP+.2,HT,1,m,0,l/2);EF.push({e:k+p,len:D+1.6,out:(p==='s'?-x:x-w)+1.6,m})}const m=at(k,(fa+fb)/2,D),f=FR[k],pk={t:'fr',key:'f',o:[m[0],(GP+HT)/2,m[1]],ax:[[f.u[0],0,f.u[1]],[0,1,0],[f.n[0],0,f.n[1]]],h:[(fb-fa)/2,(HT-GP)/2+1.5,3]};if(!oF)PK.push(pk);if(isSel(pk))loaf('sel',sq(k,fa,fb,D-1,D+2.6),HT-.2,HT+1,.4,.4)}}
  o.boxes.forEach(([p,q],j)=>{const[kk,sh]=near(k,(p+q)/2);chest(kk,p-sh,q-sh,hOf((((it.mids||{})[k]||[])[j]||{}).style,BH))});
  if(S.lay>0&&!GN)o.segs.forEach(g=>{foam(k,g.a,g.b,ME.filter(m=>m.side===k&&m.a<g.b&&m.b>g.a));const m=at(k,(g.a+g.b)/2,D/2),f=FR[k],pk={t:'fo',key:g.key,o:[m[0],(H+SY)/2,m[1]],ax:[[f.u[0],0,f.u[1]],[0,1,0],[f.n[0],0,f.n[1]]],h:[(g.b-g.a)/2,F/2,D/2]};PK.push(pk);if(isSel(pk))loaf('sel',sq(k,g.a-.5,g.b+.5,0,D+2.5),H-1.5,H+1,.5,.5)});
 });
 DY=SY+CH+Math.max(9,...CR.map((_,i)=>({tri:TB.up,table:TQ.up}[it.corners[i].type]||0)+6));
 const T=19,le=.17,off=T/2+9.5,v3=q=>[q[0],0,q[1]],neg=q=>[-q[0],-q[1]];
 const CC=cdCorners(it);
 CR.forEach(([p,n],i)=>{const cn=it.corners[i],a=num(cn.a),b=num(cn.b),X=at(p,c[p].wood,0),U=neg(FR[p].u),V=FR[n].u,w=(x,y)=>[X[0]+U[0]*x+V[0]*y,X[1]+U[1]*x+V[1]*y],z=CC.find(q=>q.i===i);
  if(cn.type==='table'){const Q=[w(0,0),w(a,0),w(a,b),w(0,b)],y1=SY+CH+TQ.up,yl=y1-TQ.lt,y0=yl-TQ.fh,th=Math.max(0,TQ.ft-1.6);base(Q);loaf('wood',Q,H,yl,.3,.1);
   if(th>0)loaf('wood',[w(0,0),w(a+th,0),w(a+th,b+th),w(0,b+th)],y0,yl,.05,.05);{const f1=w(a+th,b+th);front(w(a+th,0),f1,U,y0,yl,1,0,1,-b-th);front(f1,w(0,b+th),V,y0,yl,1,1,0,0)}loaf('wood',[w(0,0),w(a+TQ.lo,0),w(a+TQ.lo,b+TQ.lo),w(0,b+TQ.lo)],yl,y1,.4,.5);return}
  if(cn.type==='pass'||!z){return}
  const t=z.g.c,tri=cn.type==='tri',pen=[w(0,0),w(a,0),w(a,D),w(D,a),w(0,a)];base(pen);{const d=Math.SQRT1_2;board(w(a,D),w(D,a),[(U[0]+V[0])*d,(U[1]+V[1])*d])}
  if(tri){const d=Math.SQRT1_2,n=[(U[0]+V[0])*d,(U[1]+V[1])*d],y1=tbTop(),yl=y1-TB.lt,y0=yl-tbF(),o=(p,k)=>[p[0]+n[0]*k,p[1]+n[1]*k],A=w(t,0),B=w(0,t),e=t+TB.lo*Math.SQRT2,b=Math.max(0,TB.ft-1.6);
   loaf('wood',[w(0,0),A,B],H,yl,.3,.1);if(b>0)loaf('wood',[A,B,o(B,b),o(A,b)],y0,yl,.05,.05);front(o(A,b),o(B,b),n,y0,yl,1);loaf('wood',[w(0,0),w(e,0),w(0,e)],yl,y1,.4,.5)}
  if(S.lay>0){const P=tri?[w(t,0),w(a,0),w(a,D),w(D,a),w(0,a),w(0,t)]:pen;loaf('f'+z.f,P,H,SY,4.5,4.5);const m=w(a*.5,a*.5),pk={t:'co',key:i,o:[m[0],(H+SY)/2,m[1]],ax:[[1,0,0],[0,1,0],[0,0,1]],h:[a*.5,F/2,a*.5]};PK.push(pk);if(isSel(pk))loaf('sel',P.map(q=>[m[0]+(q[0]-m[0])*1.05,m[1]+(q[1]-m[1])*1.05]),H-1.5,H+1,.5,.5)}
  if(full&&tri){const L=z.cush[0].len,d=Math.SQRT1_2,nx=[(U[0]+V[0])*d,0,(U[1]+V[1])*d],m=w(t/2,t/2),ux=crs([0,1,0],nx);pillow([{f:z.f,net:L}],[m[0]+nx[0]*off,SY-1,m[1]+nx[2]*off],ux,nx,L-.6,CH,T,le,{t:'co',key:i})}
 });
 if(full){const cushAt=(k,a,len,P,pick)=>{const f=FR[k];if(f.arc){const[kk,sh]=[k,0],t=f.a0+(a+len/2)/f.R,n=[-Math.cos(t),-Math.sin(t)],r=f.R-off;pillow(P,[f.c[0]-n[0]*r,SY-1,f.c[1]-n[1]*r],[-Math.sin(t),0,Math.cos(t)],[n[0],0,n[1]],2*r*Math.sin(len/f.R/2)-.6,CH,T,le,pick);return}
   if(f.js||f.je){/* the row stands 19 cm off the wall, where the side is shorter by the cut at each joint: the cushions share that length */const g=c[k].segs.find(g=>a>=g.a-.5&&a<=g.b),s=f.js&&g.a<.01?off*f.js:0,e=f.je&&g.b>f.w-.01?off*f.je:0,z=(g.b-g.a-s-e)/(g.b-g.a),x=g.a+s+(a-g.a)*z,l=len*z,m=at(k,x+l/2,off);pillow(P,[m[0],SY-1,m[1]],v3(f.u),v3(f.n),l-(RD.cu?.2:.6),CH,T,le,pick,RD.cu&&s&&a-g.a<1?f.js:0,RD.cu&&e&&g.b-a-len<1.5?f.je:0);return}
   const m=at(k,a+len/2,off);pillow(P,[m[0],SY-1,m[1]],v3(f.u),v3(f.n),len-.6,CH,T,le,pick)};
  cdList(it,c).forEach(q=>{const a=q.seg.a+SIDEC*(q.seg.sdS||0)+q.i*q.seg.cs,d=cdModel(it,cdIdOf(it,q.key))||{t:1,f:['C']};cushAt(q.side,a,q.len,cdParts(d,q.len),{t:'cu',key:q.key,side:q.side,i:q.i,len:q.len})});
  SD.forEach(k=>c[k].segs.forEach(g=>{for(const[v,al,sg]of[[g.sdS,g.a+SIDEC/2,1],[g.sdE,g.b-SIDEC/2,-1]])if(v){const[kk,sh]=near(k,al),f=FR[kk],m=at(kk,al-sg*2-sh,D/2);pillow([{f:'C',net:1}],[m[0],SY-1,m[1]],v3(f.n),[f.u[0]*sg,0,f.u[1]*sg],D-6,42,SIDEC-7,.1)}}));
  CC.forEach(z=>{if(z.type==='cushion'){const[p,n]=CR[z.i];cushAt(p,c[p].wood-10-z.cush[0].len,z.cush[0].len,[{f:z.f,net:1}],{t:'co',key:z.i});cushAt(n,10,z.cush[1].len,[{f:z.f,net:1}],{t:'co',key:z.i})}else if(z.type==='pass')cushAt(z.k,z.a0,z.cush[0].len,[{f:z.f,net:1}],{t:'co',key:z.i})});
  if(scShow()){scMid(c).forEach(q=>{if(scOff(q.key)||FR[q.side].arc)return;const m=at(q.side,q.x,off),o=[m[0],SY-.5,m[1]],n=v3(FR[q.side].n),f=rest(o,n,SC_M.m);small(q.key,[o[0]+n[0]*f,o[1],o[2]+n[2]*f],n)});
   CR.forEach(([p,n],i)=>{const cn=it.corners[i];if(cn.type!=='tri')return;const z=CC.find(q=>q.i===i);if(!z)return;const X=at(p,c[p].wood,0),U=neg(FR[p].u),V=FR[n].u,w=(x,y)=>[X[0]+U[0]*x+V[0]*y,X[1]+U[1]*x+V[1]*y],t=z.g.c,d=Math.SQRT1_2,nd=[(U[0]+V[0])*d,(U[1]+V[1])*d];
    /* 21/12 (asked): each pair stands in the middle of the gap between the end of the corner cushion (P0) and the end of the large one beside it (P1), turned half-way between the two */
    const L=z.cush[0].len;for(const e of['p','n']){const A=e==='p'?U:V,B=e==='p'?V:U,xd=[(A[0]-B[0])*d,(A[1]-B[1])*d],m0=w(t/2,t/2),P0=[0,1].map(j=>m0[j]+nd[j]*off+xd[j]*(L/2-2)),P1=e==='p'?w(num(cn.a)+2,off):w(off,num(cn.b)+2),E=[(P0[0]+P1[0])/2,(P0[1]+P1[1])/2],g=nrm([nd[0]+B[0],0,nd[1]+B[1]]);
     const fb=rest([E[0],SY-.5,E[1]],g,SC_M.b),pr=(E[0]+g[0]*(fb+13)-X[0])*xd[0]+(E[1]+g[2]*(fb+13)-X[1])*xd[1]-22.5*Math.abs(g[0]*nd[0]+g[2]*nd[1]),sl=Math.max(0,(3-pr)/d);/* a very small corner: both pairs slide outwards so that they do not meet in the middle */
     for(const q of['b','f']){const key=`c:${i}:${e}:${q}`;if(scOff(key))continue;const o=[E[0]+A[0]*sl,SY-.5,E[1]+A[1]*sl],f=rest(o,g,SC_M[q]);small(key,[o[0]+g[0]*f,o[1],o[2]+g[2]*f],g)}}})}}
 const zB=c.B?num(it.wood.B):D,zC=c.C?num(it.wood.C):D,zm=GN?ZM:ZM=Math.max(zB,zC,D),x0=c.C?D:0,x1=c.B?W-D:W;let cx=(x0+x1)/2,rw=Math.max(50,Math.min(170,(x1-x0)/2-30)),rl=zm>D+60?Math.max(80,(zm-D)/2-28):95,ZC=D+30+rl,mz=D+Math.max(80,Math.min(rl,120)+10);if(GN){cx=GC.cx;mz=ZC=GC.cz;rw=Math.min(200,GC.rw);rl=Math.min(260,GC.rl)}
 {let hw=RG.w?RG.w/2:rw+8,hl=RG.l?RG.l/2:rl+8;if(RG.s&&!RG.w)hw=hl=Math.min(hw,hl);const sh3=RG.s===2||RG.s==null&&GN&&GC.n;if(GN&&GC.n&&!RG.w)hw=hl=sh3?Math.min(200,GC.rw):Math.min(200,GC.rw)*(RG.s===1?Math.cos(Math.PI/GC.n):.7);rugS=sh3?2:RG.s?1:0;rugN=GN&&GC.n||8;rugRot=GN&&GC.n?GC.rot:Math.PI/8;const zc=GN?ZC:RG.l||RG.w||RG.s?Math.max(ZC-rl-8+hl,zm>D+60&&!RG.l?ZC:0):ZC;rugD=GN?[2*(GC.n?GC.rw*Math.cos(Math.PI/GC.n):GC.rw)+56,0,2*hw,2*hl]:[c.C||c.B?x1-x0:W,zm>D+60?zm-D:0,2*hw,2*hl];
  if(RG.on){const g=(u,v)=>[cx+u*hw,.9,zc+v*hl,0,1,0,u*hw,v*hl,1],P=rugS?[...Array(rugS===2?rugN:48)].map((_,i,A)=>{const t=(rugS===2?rugRot:0)+i*2*Math.PI/A.length;return[Math.cos(t),Math.sin(t)]}):[[-1,-1],[1,-1],[1,1],[-1,1]];loaf('rugb',P.map(([u,v])=>[cx+u*hw,zc+v*hl]),0,.8,.5,.2);P.forEach((p,i)=>put('rug',g(0,0),g(...P[(i+1)%P.length]),g(...p)))}}
{const t=tbList(it).find(x=>x.type==='tbig');if(t){const sh=tbSh(t)||'oct',d=t.dims||{},l0=num(d.l)||num(d.w)||100,w0=num(d.w)||num(d.l)||100,h=num(d.h)||45,sw=l0>rw*2-20&&l0>w0,l=(sw?w0:l0)/2,w=(sw?l0:w0)/2;
  const poly=q=>{const a=l*q,b=w*q,e=Math.min(a,b)*.5858;return(sh==='round'||sh==='oval'?[...Array(28)].map((_,i)=>[Math.cos(i*Math.PI/14)*a,Math.sin(i*Math.PI/14)*b]):sh==='oct'||sh==='octl'?[[a,-b+e],[a,b-e],[a-e,b],[-a+e,b],[-a,b-e],[-a,-b+e],[-a+e,-b],[a-e,-b]]:[[-a,-b],[a,-b],[a,b],[-a,b]]).map(p=>[cx+p[0],mz+p[1]])};
  loaf('wood',poly(.52),0,5,1,1);loaf('wood',poly(.44),5,h-8,.6,.6);loaf('wood',poly(.93),h-10,h-3,1,.8);loaf('wood',poly(1),h-3.5,h,1.5,1.5);
  const side=(q,y0,y1)=>{const p=poly(q);p.forEach((a,i)=>{const b=p[(i+1)%p.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<14)return;const u=[(b[0]-a[0])/L,(b[1]-a[1])/L];let n=[u[1],-u[0]];if(n[0]*(a[0]-cx)+n[1]*(a[1]-mz)<0)n=[-n[0],-n[1]];const V=(f,y)=>[a[0]+(b[0]-a[0])*f+n[0]*.3,y,a[1]+(b[1]-a[1])*f+n[1]*.3,n[0],0,n[1],(f-.5)*L,y-(y0+y1)/2,1];quad('carve',V(.08,y0),V(.92,y0),V(.92,y1),V(.08,y1))})};if(h>24){side(.44,8,h-12);side(.93,h-8.5,h-4.5)}}}
 {const w=900,f=(x,z)=>[x,0,z,0,1,0,x,z,1];quad('floor',f(cx-w,0),f(cx-w,1500),f(cx+w,1500),f(cx+w,0));WL=[];
  if(S.wal){/* 19/12 (asked): no wall behind a side that has a back; otherwise one 30 cm above the cushions, 15 thick, sand (20/12, chosen on the trial; the one 10 cm under the cushions was hidden by them) */const h=SY+CH+30,th=15,v=(p,n,y,u)=>[p[0],y,p[1],...n,u,y,y<1?.8:1],t=(p,q,n,vis)=>{const F=(a,b,n,y0,y1)=>{const u=(a,y)=>v(a,n,y,a[0]+a[1]);quad('wall',u(a,y0),u(b,y0),u(b,y1),u(a,y1));WL.push(vis)};F(p,q,n,0,h);{const d=[q[0]-p[0],q[1]-p[1]],l=Math.hypot(...d),e=[d[0]/l*th,d[1]/l*th],ex=(p[0]===0&&p[1]===0&&n[2]===1&&c.C&&!tC)?1:0,ey=(n[2]===1&&c.B&&!tB)?1:0,P=[p[0]-e[0]*ex,p[1]-e[1]*ex],Q=[q[0]+e[0]*ey,q[1]+e[1]*ey],o=a=>[a[0]-n[0]*th,a[1]-n[2]*th],U=[0,1,0],w=a=>v(a,U,h,a[0]+a[1]);quad('wall',w(P),w(Q),w(o(Q)),w(o(P)));WL.push(vis);const m=[-e[0]/th,0,-e[1]/th];F(p,o(p),m,0,h);F(q,o(q),m.map(x=>-x),0,h)}};if(GN)SD.forEach(k=>(FR[k].arc?FR[k].ws:[k]).forEach(q=>{const f=FR[q];if(!bk(k))t(at(q,0,0),at(q,f.w,0),[f.n[0],0,f.n[1]],()=>(eye[0]-f.o[0])*f.n[0]+(eye[2]-f.o[1])*f.n[1]>0)}));if(!GN&&!tA)t([0,0],[W,0],[0,0,1],()=>eye[2]>0);if(!GN&&c.C&&!tC)t([0,0],[0,zC],[1,0,0],()=>eye[0]>0);if(!GN&&c.B&&!tB)t([W,0],[W,zB],[-1,0,0],()=>eye[0]<W0)}}
 if(S.dim&&!GN){const y=DY,ln=(x0,z0,x1,z1)=>loaf('ink',rect(x0,z0,x1,z1),y,y+1.2,.3,.3);ln(2,3,W-2,4.5);ln(1,0,2.5,8);ln(W-2.5,0,W-1,8);if(c.B){ln(W-4.5,2,W-3,zB);ln(W-8,zB-1.5,W,zB)}if(c.C){ln(3,2,4.5,zC);ln(0,zC-1.5,8,zC)}}
 upload();labels();dirty=1;
}
let WL=[];

/* textures drawn once on a canvas */
function tex(size,fn,img){const c=img||document.createElement('canvas');if(!img){c.width=c.height=size;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,size,size);fn(x,size)}gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,8);return t}
function damask(x,n){const m=(cx,cy)=>{x.save();x.translate(cx,cy);x.strokeStyle=x.fillStyle='#fff';x.lineCap='round';x.lineWidth=n*.011;
  for(const s of[1,-1]){x.beginPath();x.moveTo(0,-n*.25);x.bezierCurveTo(s*n*.05,-n*.17,s*n*.25,-n*.11,s*n*.235,0);x.bezierCurveTo(s*n*.25,n*.11,s*n*.05,n*.17,0,n*.25);x.stroke()}
  for(let k=0;k<8;k++){x.save();x.rotate(k*Math.PI/4);x.beginPath();x.moveTo(0,-n*.03);x.quadraticCurveTo(n*.036,-n*.07,0,-n*.12);x.quadraticCurveTo(-n*.036,-n*.07,0,-n*.03);x.fill();x.restore()}
  x.beginPath();x.arc(0,0,n*.022,0,7);x.fill();for(const s of[1,-1])for(const v of[1,-1]){x.beginPath();x.arc(s*n*.115,v*n*.105,n*.027,0,7);x.lineWidth=n*.009;x.stroke();x.beginPath();x.ellipse(0,v*n*.175,n*.014,n*.034,0,0,7);x.fill()}x.restore()};
 for(const[a,b]of[[.25,.25],[.75,.25],[.25,.75],[.75,.75],[0,0],[1,0],[0,1],[1,1],[.5,0],[.5,1],[0,.5],[1,.5],[.5,.5]])m(a*n,b*n)}
function trellis(x,n){const q=n/4;x.strokeStyle=x.fillStyle='#fff';for(let i=-1;i<5;i++)for(let j=-1;j<5;j++){const cx=(i+(j&1?.5:0))*q,cy=j*q/1;x.lineWidth=n*.008;x.beginPath();x.moveTo(cx,cy-q);x.lineTo(cx+q/2,cy);x.lineTo(cx,cy+q);x.lineTo(cx-q/2,cy);x.closePath();x.stroke();for(let k=0;k<4;k++){x.beginPath();x.ellipse(cx,cy,q*.06,q*.2,k*Math.PI/4,0,7);x.fill()}}}
function star(x,n){x.lineJoin='round';const st=(cx,cy,r,w,c)=>{x.strokeStyle=c;x.lineWidth=w;for(const k of[0,1]){x.save();x.translate(cx,cy);x.rotate(k*Math.PI/4);x.strokeRect(-r,-r,2*r,2*r);x.restore()}};
 for(const[w,c]of[[n*.075,'#777'],[n*.045,'#fff']]){for(const[a,b]of[[.5,.5],[0,0],[1,0],[0,1],[1,1]])st(a*n,b*n,n*.2,w,c);x.strokeStyle=c;x.lineWidth=w;x.beginPath();for(const[a,b,e,f]of[[.5,0,.5,.22],[.5,.78,.5,1],[0,.5,.22,.5],[.78,.5,1,.5]]){x.moveTo(a*n,b*n);x.lineTo(e*n,f*n)}x.stroke()}
 x.fillStyle='#ccc';for(const[a,b]of[[.5,.5],[0,0],[1,0],[0,1],[1,1]]){x.beginPath();x.arc(a*n,b*n,n*.06,0,7);x.fill()}}

const VS=`#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 u;layout(location=3)in float o;uniform mat4 M,L;out vec3 P,N;out vec2 U;out float O;out vec4 Z;
void main(){P=p;N=n;U=u;O=o;Z=L*vec4(p+n*1.2,1);gl_Position=M*vec4(p,1);}`;
const FS=`#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 P,N;in vec2 U;in float O;in vec4 Z;uniform vec3 E,D,c1,c2;uniform vec4 k;uniform vec2 of;uniform float mid,sheen,gloss,rq,st;uniform int ty;uniform sampler2D T;uniform sampler2DShadow S;uniform highp sampler2DArrayShadow SA;uniform mat4 LA[6];uniform vec3 DA[6];uniform vec2 RS,WC,WS;out vec4 f;
float h(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 v){vec2 i=floor(v),g=fract(v);g=g*g*(3.-2.*g);return mix(mix(h(i),h(i+vec2(1,0)),g.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),g.x),g.y);}
void main(){vec3 n=normalize(N),V=normalize(E-P),a=c1;float spec=gloss,ao=O;
 vec2 q=U/vec2(k.x,k.y>0.?k.y:k.x)+of;
 if(ty==1||ty==4){float m=texture(T,q).r;if(mid>0.&&abs(U.x)>mid)m=0.;a=mix(c1,c2,m*k.z);if(mid>0.)a*=1.-.45*smoothstep(.5,.0,abs(abs(U.x)-mid));if(ty==1||ty==8)a*=.93+.07*sin(U.x*9.)*sin(U.y*9.);spec+=m*(rq>0.?.55:.12);}
 if(ty==6){a=pow(texture(T,q).rgb,vec3(2.2));/* the photo of the front keeps its carving and takes the colour of the wood */if(k.z>0.)a=c1*clamp(dot(a,vec3(.3,.6,.1))/k.w,.12,2.4);}
 if(ty==7){a=c1*2.;}
 if(ty==2){vec3 dx=dFdx(P),dy=dFdy(P);vec2 ux=dFdx(U),uy=dFdy(U);float dt=ux.x*uy.y-ux.y*uy.x;float e=.35;float h0=texture(T,q).r,hx=texture(T,(U+vec2(e,0))/k.x).r-h0,hy=texture(T,(U+vec2(0,e))/k.x).r-h0;if(abs(dt)>1e-9){vec3 t=normalize((dx*uy.y-dy*ux.y)/dt),b=normalize((dy*ux.x-dx*uy.x)/dt);n=normalize(n-(t*hx+b*hy)*1.5);}a=c1*mix(k.w,1.12,h0);}
 if(ty==3){float g=ns(vec2(U.x*.05,U.y*.9))*.6+ns(vec2(U.x*.16,U.y*3.))*.4;a=c1*(.84+.3*g);if(rq>0.){float gr=ns(vec2(U.x*.02+ns(U*.05)*2.,U.y*1.6));a*=.86+.26*smoothstep(.3,.7,gr);spec+=.12;}}
 if(ty==5){vec2 t=abs(fract(U/60.)-.5);float l=smoothstep(.492,.498,max(t.x,t.y));a=c1*(.96+.07*ns(U*.03)+.03*h(floor(U/60.)));a=mix(a,c1*.8,l);}
 float nl=max(dot(n,D),0.);vec3 s=Z.xyz/Z.w*.5+.5;float sh=0.;if(s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.){float r=h(gl_FragCoord.xy)*6.283;for(int i=0;i<16;i++){float t=r+float(i)*2.4,d=sqrt((float(i)+.5)/16.)*(rq>0.?.0062:.0034);sh+=texture(S,vec3(s.xy+vec2(cos(t),sin(t))*d,s.z-.0012));}sh/=16.;}else sh=1.;
 vec3 am=mix(vec3(.40,.36,.32),vec3(.74,.77,.80),n.y*.5+.5);vec3 H=normalize(D+V);float fr=pow(1.-max(dot(n,V),0.),3.);
 float fill=max(dot(n,normalize(vec3(.35,.25,.9))),0.)*.28;
 vec3 c;
 if(rq>0.){
  /* light from the sky that the salon itself hides: six soft shadow maps from above */
  float sk=0.,sw=0.,r=h(gl_FragCoord.yx)*6.283;int NT=st>1.?10:4;
  for(int j=0;j<6;j++){vec4 z=LA[j]*vec4(P+n*.8,1.);vec3 q=z.xyz/z.w*.5+.5;float w=.35+max(dot(n,DA[j]),0.),v=0.;
   for(int i=0;i<10;i++){if(i>=NT)break;float t=r+float(i)*2.4,d=sqrt((float(i)+.5)/float(NT))*.012;v+=texture(SA,vec4(q.xy+vec2(cos(t),sin(t))*d,float(j),q.z-.0004));}
   sk+=w*v/float(NT);sw+=w;}
  sk=sk/sw;float occ=mix(.22,1.,pow(sk,1.6))*ao;
  if(ty==1||ty==4||ty==8){float wv=sin(U.x*3.1)*sin(U.y*3.1);n=normalize(n+.05*vec3(wv,0.,-wv));a*=.97+.03*wv;}
  vec3 bounce=vec3(.30,.25,.19)*max(-n.y,0.)*.5+vec3(.18,.15,.12)*(1.-abs(n.y))*.35;
  float vel=(ty==1||ty==4||ty==8)?1.:0.;
  float wd=(ty==2||ty==3||ty==6)?1.:0.;
  /* the floor: sun through a window, a soft bright patch */
  float win=0.;if(P.y<3.){vec2 wp=P.xz-vec2(RS.x*0.,0.);vec2 cen=WC;vec2 dd=abs(wp-cen)/WS;win=(1.-smoothstep(.75,1.,max(dd.x,dd.y)))*(.55+.45*smoothstep(.0,.2,abs(fract((wp.x-cen.x)/WS.x*1.5+.5)-.5)));}
  /* the walls darken a little toward the floor and the top */
  if(ty==0)a*=.82+.18*smoothstep(0.,120.,P.y)-.08*smoothstep(160.,260.,P.y);
  c=a*(am*.95*occ+bounce*occ+fill*.8*occ+vec3(1.,.93,.82)*1.55*nl*sh*mix(.55,1.,occ)+vec3(1.,.88,.68)*win*1.6*sh)+spec*pow(max(dot(n,H),0.),48.)*sh*nl*vec3(1.,.94,.84)+wd*(.06+.5*fr)*am*occ*.35+wd*.25*pow(max(dot(n,H),0.),90.)*sh*nl+a*(sheen*1.2+vel*.55)*fr*occ*(.6+.4*sh);
  vec2 g=gl_FragCoord.xy/RS-.5;c*=1.-.32*dot(g,g)*1.6;c*=.6;
 }else c=a*(am*.62*ao+fill*ao+vec3(1.,.95,.87)*1.75*nl*sh)+spec*pow(max(dot(n,H),0.),38.)*sh*nl*vec3(1.,.95,.85)+a*sheen*fr*1.4*ao;
 if(rq<=0.)c*=.56;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);f=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1);}`;
const mkp=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));gl.attachShader(p,o)}gl.linkProgram(p);return p};
let pr,ps,TD,TS,TT,fb,dt,G={},dirty=1,sdirty=1,ST=1,adt,afb=[],adirty=1,LAm=[];const un={},SM=2048,SMA=1024;
/* six directions of the sky (light that is hidden in the creases) */
const DA=[[0,1,0],...[0,1,2,3,4].map(i=>{const a=i/5*6.283+.4;return nrm([Math.cos(a),.62,Math.sin(a)])})];
const U=n=>un[n]??(un[n]=gl.getUniformLocation(pr,n));
function setup(){pr=mkp(VS,FS);ps=mkp(`#version 300 es
layout(location=0)in vec3 p;uniform mat4 L;void main(){gl_Position=L*vec4(p,1);}`,`#version 300 es
precision mediump float;void main(){}`);
 TD=tex(1024,damask);TS=tex(512,star);TT=tex(512,trellis);dt=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,dt);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,SM,SM);
 for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);
 adt=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D_ARRAY,adt);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.DEPTH_COMPONENT24,SMA,SMA,6);
 for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D_ARRAY,a,b);
 for(let j=0;j<6;j++){const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,adt,0,j);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);afb.push(f)}
 fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,dt,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)}
function upload(){for(const m in G){gl.deleteBuffer(G[m].b);gl.deleteVertexArray(G[m].v)}G={};
 for(const m in B){const v=gl.createVertexArray(),b=gl.createBuffer();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(B[m]),gl.STATIC_DRAW);[[3,0],[3,12],[2,24],[1,32]].forEach(([n,o],i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,36,o)});G[m]={v,b,n:B[m].length/9}}sdirty=1;adirty=1}
const cam={y:.62,p:.5,d:900,t:[247,40,220]},LD=nrm([-.42,1,.62]);let VP,eye;
function mats(){const a=cv.clientWidth/Math.max(1,cv.clientHeight),c=Math.cos(cam.p);eye=[cam.t[0]+cam.d*c*Math.sin(cam.y),cam.t[1]+cam.d*Math.sin(cam.p),cam.t[2]+cam.d*c*Math.cos(cam.y)];VP=mul(persp(.62,a,20,6000),look(eye,cam.t,[0,1,0]))}
const proj=p=>{const w=VP[3]*p[0]+VP[7]*p[1]+VP[11]*p[2]+VP[15];return[(VP[0]*p[0]+VP[4]*p[1]+VP[8]*p[2]+VP[12])/w,(VP[1]*p[0]+VP[5]*p[1]+VP[9]*p[2]+VP[13])/w]};
function fit(){const z=Math.max(ZM,170),e=x=>x?(Cc.B?num(it.wood.B):D):(Cc.C?num(it.wood.C):D);cam.t=GN?[W0/2,38,ZM/2]:[W0/2,38,ZM>D?z*.46:60];const P=GN?BBX.P.flatMap(p=>[[p[0],0,p[1]],[p[0],DY+4,p[1]]]):[];if(!GN)for(const x of[0,W0])for(const y of[0,DY+4])for(const q of[0,e(x)])P.push([x,y,q]);let lo=300,hi=4000;for(let i=0;i<22;i++){cam.d=(lo+hi)/2;mats();P.every(p=>{const q=proj(p);return Math.abs(q[0])<.93&&q[1]<.9&&q[1]>-.72})?hi=cam.d:lo=cam.d}cam.d=hi;dirty=1}
const VW={f:[-.5,.5],s:[0,.36],t:[0,1.5]};
function go(k){[cam.y,cam.p]=VW[k];/* a closed salon is looked at from where one walks in, and from higher */if(GN){const y=Math.atan2(BBX.ent[0]-BBX.cx,BBX.ent[1]-BBX.cz);[cam.y,cam.p]=k==='t'?[y,1.5]:k==='s'?[y,.62]:[y-.42,.72]}cam.own=0;fit()}
const LB=[];let LP=[];function labels(){const y=DY+7,w=it.wood;LP=GN?sidesOf(it).map(k=>{const p=at(k,FR[k].w/2,-6);return{p:[p[0],y,p[1]],t:FR[k].arc?`${w[k]} cm`:`${k}  ${w[k]} cm`}}):[[W0/2,y,4],Cc.B?[W0-4,y,num(w.B)*.6]:null,Cc.C?[4,y,num(w.C)*.6]:null].map((p,i)=>p&&{p,t:`${'ABC'[i]}  ${w['ABC'[i]]} cm`});
 while(LB.length<LP.length){const e=document.createElement('span');e.className='s3lb';$('stage').append(e);LB.push(e)}LB.forEach((e,i)=>{const q=LP[i];e.hidden=!S.dim||!q;if(q)e.textContent=q.t})}
let fT=0,fN=0,fS=0;const weak=t=>{if(!opt.client||!RQ||SHOT||!t)return;const d=t-fT,on=fT&&d<3000;fT=t;if(!on){fN=fS=0;return}if(++fN<=4)return;fS+=Math.min(d,250);if(fN<16)return;if(fS/(fN-4)>70){window.__s3weak=1;RQ=0;build();dirty=1}fN=4;fS=0};
let SHOT=0;function draw(t){if(!alive)return;if(SHOT!==2)requestAnimationFrame(draw);if(SHOT===1){fT=0;return}const r=Math.min(2,devicePixelRatio||1),w=SHOT===2?cv.width:Math.round(cv.clientWidth*r),h=SHOT===2?cv.height:Math.round(cv.clientHeight*r);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;if(cam.own)dirty=1;else fit()}
 if(!dirty||!w||!h){fT=0;return}dirty=0;weak(t);if(!alive)return;mats();
 const c=[W0/2,40,ZM/2],R=Math.hypot(W0,ZM)/2+80,L=mul(ortho(R,R,10,2400),look(c.map((v,i)=>v+LD[i]*1200),c,[0,0,-1]));
 gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
 if(sdirty){sdirty=0;gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,SM,SM);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(ps);gl.uniformMatrix4fv(gl.getUniformLocation(ps,'L'),false,L);for(const m in G)if(!/floor|wall|rug|ink|sel/.test(m)){gl.bindVertexArray(G[m].v);gl.drawArrays(gl.TRIANGLES,0,G[m].n)}}
 if(RQ&&adirty){adirty=0;gl.useProgram(ps);LAm=DA.map((d,j)=>{const m=mul(ortho(R,R,10,2400),look(c.map((v,i)=>v+d[i]*1200),c,Math.abs(d[1])>.99?[0,0,-1]:[0,1,0]));gl.bindFramebuffer(gl.FRAMEBUFFER,afb[j]);gl.viewport(0,0,SMA,SMA);gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(gl.getUniformLocation(ps,'L'),false,m);for(const k in G)if(!/floor|wall|rug|ink|sel/.test(k)){gl.bindVertexArray(G[k].v);gl.drawArrays(gl.TRIANGLES,0,G[k].n)}return m})}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.clearColor(.86,.83,.78,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(pr);
 gl.uniformMatrix4fv(U('M'),false,VP);gl.uniformMatrix4fv(U('L'),false,L);gl.uniform3fv(U('E'),eye);gl.uniform3fv(U('D'),LD);gl.uniform1i(U('T'),0);gl.uniform1i(U('S'),1);gl.uniform1i(U('SA'),2);gl.uniform1f(U('rq'),RQ);gl.uniform1f(U('st'),ST);gl.uniform2f(U('RS'),w,h);gl.uniform2f(U('WC'),W0*.68,ZM*.9);gl.uniform2f(U('WS'),Math.max(80,W0*.2),Math.max(60,ZM*.16));if(LAm.length){LAm.forEach((m,j)=>gl.uniformMatrix4fv(U('LA['+j+']'),false,m));DA.forEach((d,j)=>gl.uniform3fv(U('DA['+j+']'),d))}gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D_ARRAY,adt);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,dt);gl.activeTexture(gl.TEXTURE0);
 const W0c=woodC(),fm=k=>{const p=palOf(k);return ph[k]?[6,[1,1,1],[1,1,1],0,0,0,k==='W'?0:.35,k==='W'?.12:.03,phk(k)]:[k==='C'?8:1,hex(p[1]),hex(p[2]||p[1]),k==='B'||k==='D'?34:46,k==='C'?0:.9,0,.5,.04,k==='B'||k==='D'?TT:TD]},f=hex(palOf('A')[1]),g=hex(palOf('A')[2]||'#eadfc8'),dk=f.map(v=>v*.55);
 const M={wood:[3,W0c,W0c,30,0,0,0,.14],dark:[0,W0c.map(v=>v*.18),W0c,30,0,0,0,0],carve:[2,W0c,W0c,17,0,0,0,.18,TS],cfr:[2,W0c,W0c,[17,26,24][S.fr]||17,0,0,0,.18,[TS,TT,TD][S.fr]||TS],cfp:ph.W?(q=>{q=q.slice();q[1]=W0c;q[4]=1;return q})(fm('W')):0,fA:fm('A'),fB:fm('B'),fD:fm('D'),fC:fm('C'),...Object.fromEntries(SC_Z.map((z,i)=>['fz'+i,[8,hex(z[1]),hex(z[1]),46,0,0,.5,.05,TD]])),fgold:[8,hex('#cfb27e'),hex('#cfb27e'),46,0,0,.4,.1,TD],sel:[7,hex('#e8602c'),f,60,0,0,0,0],floor:[5,hex('#d9d0c1'),f,60,0,0,0,.1],wall:[0,hex('#c7b08c'),f,60,0,0,0,0],rugb:[0,hex(rugCol()[1]),g,60,0,0,.2,0],rug:G.rug?[6,[1,1,1],g,0,0,0,.1,0,rugTx()]:0,ink:[0,[.01,.04,.04],f,60,0,0,0,0]};
 for(const m in G){const[ty,a,b,k,z,mid,sh,gs,tx]=M[m];gl.uniform1i(U('ty'),ty);gl.uniform3fv(U('c1'),a);gl.uniform3fv(U('c2'),b);gl.uniform4f(U('k'),ty===6?tx.w:k,ty===6?tx.h:0,z,ty===6?tx.lum||1:.74);gl.uniform2f(U('of'),ty===6?tx.ox:0,ty===6?tx.oy:0);gl.uniform1f(U('mid'),mid);gl.uniform1f(U('sheen'),sh);gl.uniform1f(U('gloss'),gs);gl.bindTexture(gl.TEXTURE_2D,ty===6?tx.t:tx||TD);
  if(m==='wall'){gl.bindVertexArray(G[m].v);WL.forEach((v,i)=>{if(v())gl.drawArrays(gl.TRIANGLES,i*6,6)});continue}
  gl.bindVertexArray(G[m].v);gl.drawArrays(gl.TRIANGLES,0,G[m].n)}
 if(S.dim)LP.forEach((p,i)=>{if(!p)return;const q=proj(p.p),e=LB[i],x=Math.min(cv.clientWidth-e.offsetWidth/2-4,Math.max(e.offsetWidth/2+4,(q[0]*.5+.5)*cv.clientWidth));e.style.transform=`translate(${x}px,${(.5-q[1]*.5)*cv.clientHeight}px) translate(-50%,-50%)`})}
/* touch, mouse, wheel and arrow keys */
const pt=new Map();
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);pt.set(e.pointerId,[e.clientX,e.clientY]);dn=pt.size===1?[e.clientX,e.clientY,performance.now()]:null});let dn=null;cv.addEventListener('pointerup',e=>{if(dn&&Math.hypot(e.clientX-dn[0],e.clientY-dn[1])<8&&performance.now()-dn[2]<600)tap(e.clientX,e.clientY);dn=null});
for(const n of['pointerup','pointercancel'])cv.addEventListener(n,e=>{pt.delete(e.pointerId)});
/* 19/12 (asked): the view slides up, down, right and left: the point looked at moves in the plane of the screen, never far from the salon */
const pan=(x,y)=>{const cp=Math.cos(cam.p),f=[-cp*Math.sin(cam.y),-Math.sin(cam.p),-cp*Math.cos(cam.y)],r=nrm(crs(f,[0,1,0])),u=crs(r,f),k=2*cam.d*Math.tan(.31)/Math.max(1,cv.clientHeight);cam.t=cam.t.map((v,i)=>v-r[i]*x*k+u[i]*y*k);cam.t=[[-120,W0+120],[-60,260],[-120,Math.max(ZM,170)+160]].map(([a,b],i)=>Math.min(b,Math.max(a,cam.t[i])))};
cv.addEventListener('contextmenu',e=>e.preventDefault());
const clamp=()=>{cam.p=Math.min(1.5,Math.max(.06,cam.p));cam.d=Math.min(4000,Math.max(260,cam.d));dirty=1};
cv.addEventListener('pointermove',e=>{const o=pt.get(e.pointerId);if(!o)return;pt.set(e.pointerId,[e.clientX,e.clientY]);if(pt.size===1&&(e.buttons===2||e.shiftKey))pan(e.clientX-o[0],e.clientY-o[1]);else if(pt.size===1){cam.y-=(e.clientX-o[0])*.008;cam.p+=(e.clientY-o[1])*.006}else{/* two fingers: move with them, and pinch to zoom */pan((e.clientX-o[0])/2,(e.clientY-o[1])/2);const q=[...pt].find(v=>v[0]!==e.pointerId)[1],d0=Math.hypot(o[0]-q[0],o[1]-q[1]),d1=Math.hypot(e.clientX-q[0],e.clientY-q[1]);if(d0>1&&d1>1)cam.d*=d0/d1}cam.own=1;clamp()});
cv.addEventListener('wheel',e=>{e.preventDefault();cam.d*=Math.exp(e.deltaY*.001);cam.own=1;clamp()},{passive:false});
cv.addEventListener('keydown',e=>{const k={ArrowLeft:[-.1,0],ArrowRight:[.1,0],ArrowUp:[0,.08],ArrowDown:[0,-.08]}[e.key];if(k){e.preventDefault();cam.y+=k[0];cam.p+=k[1];clamp()}});
/* a tap: the nearest cushion, corner or foam under the finger */
function tap(x,y){const r=cv.getBoundingClientRect(),a=r.width/r.height,fw=nrm(sub(cam.t,eye)),rt=nrm(crs(fw,[0,1,0])),up=crs(rt,fw),t=Math.tan(.31),nx=((x-r.left)/r.width*2-1)*t*a,ny=(1-(y-r.top)/r.height*2)*t,d=nrm([0,1,2].map(i=>fw[i]+rt[i]*nx+up[i]*ny));let best=null;
 PK.forEach(p=>{let t0=0,t1=1e9;const v=sub(p.o,eye);for(let i=0;i<3;i++){const e=dot(p.ax[i],v),f=dot(p.ax[i],d);if(Math.abs(f)<1e-6){if(Math.abs(e)>p.h[i])return;continue}let q=(e-p.h[i])/f,s=(e+p.h[i])/f;if(q>s)[q,s]=[s,q];t0=Math.max(t0,q);t1=Math.min(t1,s);if(t0>t1)return}if(!best||t0<best.t)best={t:t0,p}});
 if(ro||S.lay<2&&!best)return;sel=best?{t:best.p.t,key:best.p.key,side:best.p.side,i:best.p.i,len:best.p.len}:null;shp=null;build();ui()}
const n1=x=>Math.round(x*10)/10,colr=palOf,FN=k=>`${cdFN(k,cdTwo(it))}${(it.cfab||{})[k]?' · '+esc(it.cfab[k]):''}`;
const bg=k=>{if(ph[k]&&ED[k])return`url(${ED[k].url}) center/30px`;const p=colr(k);return p[2]?`repeating-linear-gradient(45deg,${p[1]} 0 5px,${p[2]} 5px 7px)`:p[1]};
const bt=(c,t,on,x='')=>`<button data-s3="${c}"${on==null?'':` aria-pressed="${!!on}"`} ${x}>${t}</button>`;
/* ---- photos (19/12): a fabric photo for A, B, C and a photo of the wooden front (W). it.s3f = {A:{id,c,w,mode,rot,cen}}: id the photo
   (a document s3ph/<id>, read only when a view needs it, so the order itself stays small),
   c the frame of ONE repeat in it, w its real width in cm. The front needs no size: one repeat is as high as the front itself */
const NEWPH={},ED={},ph={A:null,B:null,C:null,W:null,R:null};let edk='',fbk='',fber='',xt=false;const EDT=new Set();
/* a library fabric (or none) for one place of the order */
const putF=(k,x)=>{fbPut(it,k,x);if(x)HX[k]=fbHex(x.h);else delete HX[k];const r=(it.s3f||{})[k];if(ED[k]&&(!r||ED[k].id!==r.id))dropPh(k)};
/* mkc and findRepeat: see 25b-fabrics */
const turn=q=>q.rot%2===1;
const repSize=(k,q)=>{const r=turn(q)?q.c[2]/q.c[3]:q.c[3]/q.c[2];if(k==='W'){const h=HT-GP;return[h/r,h]}return[q.w,q.w*r]};
function unit(q){const[x,y,w,h]=q.c,M=Math.max(w,h),z=Math.min(2,512/M),W=Math.max(4,Math.round(w*z)),H=Math.max(4,Math.round(h*z)),u=mkc(W,H),g=u.getContext('2d');g.drawImage(q.im,x,y,w,h,0,0,W,H);
 /* soft joint: the end of the repeat fades into what comes just before its start in the photo */
 for(const v of[0,1]){const L=v?h:w,bf=v?y:x,m=Math.min(L*.12,bf);if(m*z<2)continue;const n=Math.round(m*z),t=mkc(v?W:n,v?n:H),k=t.getContext('2d');v?k.drawImage(q.im,x,y-m,w,m,0,0,W,n):k.drawImage(q.im,x-m,y,m,h,0,0,n,H);k.globalCompositeOperation='destination-in';const l=v?k.createLinearGradient(0,0,0,n):k.createLinearGradient(0,0,n,0);l.addColorStop(0,'#0000');l.addColorStop(1,'#000');k.fillStyle=l;k.fillRect(0,0,t.width,t.height);g.drawImage(t,v?0:W-n,v?H-n:0)}
 if(!q.rot)return u;const o=turn(q)?mkc(H,W):mkc(W,H),p=o.getContext('2d');p.translate(o.width/2,o.height/2);p.rotate(q.rot*Math.PI/2);p.drawImage(u,-W/2,-H/2);return o}
/* s: straight · h: half drop · b: brick · m: mirrored */
function tile(q){const u=unit(q),w=u.width,h=u.height,nx=q.mode==='h'||q.mode==='m'?2:1,ny=q.mode==='b'||q.mode==='m'?2:1,c=mkc(w*nx,h*ny),g=c.getContext('2d'),B=(ny-1)*h,d=(x,y,fx,fy)=>{g.save();g.translate(x+(fx?w:0),y+(fy?h:0));g.scale(fx?-1:1,fy?-1:1);g.drawImage(u,0,0);g.restore()};
 d(0,B);if(q.mode==='h'){d(w,-h/2);d(w,h/2)}if(q.mode==='b'){d(-w/2,0);d(w/2,0)}if(q.mode==='m'){d(w,B,1);d(0,0,0,1);d(w,0,1,1)}return{c,nx,ny}}
/* the photo of a rug, straightened from the four corners shown on it (q.p) */
function warp(q){const[A,B,C,E]=q.p,W=384,H=512,o=mkc(W,H),x=o.getContext('2d'),m=x.createImageData(W,H),s=q.d||(q.d=(()=>{const c=mkc(q.im.width,q.im.height).getContext('2d');c.drawImage(q.im,0,0);return c.getImageData(0,0,q.im.width,q.im.height)})()),dx1=B[0]-C[0],dx2=E[0]-C[0],sx=A[0]-B[0]+C[0]-E[0],dy1=B[1]-C[1],dy2=E[1]-C[1],sy=A[1]-B[1]+C[1]-E[1],t=dx1*dy2-dx2*dy1||1,g=(sx*dy2-dx2*sy)/t,h=(dx1*sy-sx*dy1)/t,a=B[0]-A[0]+g*B[0],b=E[0]-A[0]+h*E[0],d=B[1]-A[1]+g*B[1],e=E[1]-A[1]+h*E[1];
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const u=(i+.5)/W,v=(j+.5)/H,k=g*u+h*v+1,X=Math.min(s.width-1,Math.max(0,Math.round((a*u+b*v+A[0])/k)))||0,Y=Math.min(s.height-1,Math.max(0,Math.round((d*u+e*v+A[1])/k)))||0,n=(Y*s.width+X)*4,r=(j*W+i)*4;m.data[r]=s.data[n];m.data[r+1]=s.data[n+1];m.data[r+2]=s.data[n+2];m.data[r+3]=255}x.putImageData(m,0,0);return o}
const lumOf=c=>{const x=mkc(24,24).getContext('2d');x.drawImage(c,0,0,24,24);const d=x.getImageData(0,0,24,24).data;let s=0;for(let i=0;i<d.length;i+=4)s+=(.3*Math.pow(d[i]/255,2.2)+.6*Math.pow(d[i+1]/255,2.2)+.1*Math.pow(d[i+2]/255,2.2))*4/d.length;return Math.max(.01,s)};
function bake(k){if(k==='R'){const q=ED.R;RG.im=warp(q);RG.n++;const m=mkc(56,56);m.getContext('2d').drawImage(RG.im,0,0,56,56);q.url=m.toDataURL('image/jpeg',.8);dirty=1;return}const q=ED[k],t=tile(q);if(ph[k])gl.deleteTexture(ph[k].t);q.tile=t;const m=mkc(56,56);m.getContext('2d').drawImage(t.c,0,0,56,56);q.url=m.toDataURL('image/jpeg',.8);ph[k]={t:tex(0,0,t.c),nx:t.nx,ny:t.ny,lum:k==='W'?lumOf(t.c):1};dirty=1}
const phk=k=>{const q=ED[k],p=ph[k],[w,h]=repSize(k,q),c=k==='W'||q.cen;return{t:p.t,lum:p.lum,w:w*p.nx,h:h*p.ny,ox:c?.5/p.nx:0,oy:c?.5/p.ny:0}};
/* written to the copy of the product, so that save, undo and «unsaved changes» see the photos like everything else */
const keepPh=k=>{const q=ED[k];it.s3f=it.s3f||{};it.s3f[k]=k==='R'?{id:q.id,p:q.p.map(a=>a.map(v=>Math.round(v)))}:{id:q.id,c:q.c.map(v=>Math.round(v*10)/10),w:n1(q.w),mode:q.mode,rot:q.rot,cen:q.cen?1:0};EDT.add(k);dirtyO=isDirty()};
const dropPh=k=>{if(k==='R')RG.im=null;if(ph[k]){gl.deleteTexture(ph[k].t);ph[k]=null}delete ED[k]};
async function loadPh(){for(const k of'ABCDWR'){const r=(it.s3f||{})[k];if(!r){dropPh(k);continue}if(k==='R'&&ED.R&&ED.R.id===r.id){ED.R.p=r.p.map(a=>a.slice());bake(k);continue}if(ED[k]&&ED[k].id===r.id){Object.assign(ED[k],{c:r.c.slice(),w:r.w,mode:r.mode,rot:r.rot,cen:!!r.cen});bake(k);continue}
 try{const u=r.u||await s3get(r.id);if(!alive)return;if(!u)continue;const im=new Image();im.src=u;await im.decode();if(!alive)return;const c=mkc(im.naturalWidth,im.naturalHeight);c.getContext('2d').drawImage(im,0,0);ED[k]=k==='R'?{im:c,id:r.id,p:r.p.map(a=>a.slice())}:{im:c,id:r.id,c:r.c.slice(),w:r.w,mode:r.mode,rot:r.rot,cen:!!r.cen};bake(k)}catch(e){}}if(alive){build();ui()}}
el.addEventListener('change',async e=>{const k=e.target.dataset&&e.target.dataset.s3f,f=e.target.files&&e.target.files[0];if(!k||!f)return;try{const u=URL.createObjectURL(f),im=new Image();im.src=u;await im.decode();const z=Math.min(1,900/Math.max(im.naturalWidth,im.naturalHeight)),c=mkc(im.naturalWidth*z,im.naturalHeight*z);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);if(!alive)return;
  if('ABCD'.includes(k)&&((it.fsel||{}).f||{})[k])putF(k,null);const a=k==='W'||k==='R'?null:findRepeat(c);let ju=c.toDataURL('image/jpeg',.8);if(ju.length>260000)ju=c.toDataURL('image/jpeg',.55);const id='p'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);NEWPH[id]=ju;ED[k]={im:c,id,auto:a,c:a||[0,0,c.width,c.height],w:30,mode:'s',rot:0,cen:true};ED[k].zoom=!!a&&a[2]<c.width*.4;if(k==='R')ED[k]={im:c,id,p:[[.04,.04],[.96,.04],[.96,.96],[.04,.96]].map(([x,y])=>[x*c.width,y*c.height])};edk=k;bake(k);keepPh(k);build();ui();$('sel').scrollTop=0}catch(x){const t=$('tag');t.hidden=false;t.textContent='تعذّر قراءة الصورة، جرّب صورة JPG أو PNG'}});
const MD=[['s','مستقيم','وردة بجانب وردة',[[0,0],[1,0],[2,0],[0,1],[1,1],[2,1]]],['h','نصف نزلة','العمود الثاني ينزل نصف وردة',[[0,0],[1,.5],[2,0],[0,1],[1,-.5],[1,1.5],[2,1]]],['b','نصف إزاحة','الصف الثاني يتحرك نصف وردة',[[0,0],[1,0],[2,0],[-.5,1],[.5,1],[1.5,1],[2.5,1]]],['m','معكوس','كل وردة تقابل صورتها',[[0,0],[1,0,1],[2,0],[0,1],[1,1,1],[2,1]]]];
const mdSvg=P=>`<svg viewBox="0 0 72 40" aria-hidden="true">${P.map(([x,y,f])=>`<g transform="translate(${x*24+12} ${y*20+10})${f?' scale(-1 1)':''}" fill="#0A4040"><circle r="3.6"/><path d="M0 0L9-6L7 2Z"/></g>`).join('')}</svg>`;
const upBtn=(k,t)=>`<label class="s3up">${t}<input type="file" accept="image/*" data-s3f="${k}"></label>`;
function edHtml(){if(edk==='R')return`<h3><span>صورة السجادة</span>${bt('eddone','تم')}</h3><p class="s3st"><b>ضع النقاط الأربع على زوايا السجادة</b>، فتستقيم حتى لو صُوّرت من الجانب.</p><canvas class="s3cr" data-i="edc" aria-label="صورة السجادة وزواياها الأربع"></canvas><div class="s3tg">${bt('edr','تدوير 90°')}</div>`;
 const k=edk,q=ED[k],W=k==='W',[w,h]=repSize(k,q);return`<h3><span>${W?'صورة الواجهة':'تكرار القماش · '+cdFN(k,cdTwo(it))}</span>${bt('eddone','تم')}</h3>
 <p class="s3st"><b>1. ${W?'حدّد قطعة تتكرر من الواجهة':'حدّد وردة واحدة كاملة'}</b> ${W?'من أعلى الخشب إلى أسفله، واسحب الزوايا.':q.auto?'وجدت التكرار تلقائياً، صحّحه بسحب الزوايا إن لزم.':'اسحب الزوايا حتى بداية الوردة المجاورة.'}</p><canvas class="s3cr" data-i="edc" aria-label="الصورة وإطار التكرار"></canvas>
 <div class="s3tg">${q.auto?bt('edf:1','الإطار التلقائي'):''}${bt('edf:0','الصورة كاملة')}${W?'':bt('edz','تكبير',q.zoom)}${bt('edr','تدوير 90°')}</div>
 ${W?`<p class="note">ارتفاع القطعة هو ارتفاع الواجهة نفسه (${n1(HT-GP)} cm)، فلا حاجة لكتابة مقاس.</p>`:`<div class="s3num"><b>2. عرض الوردة الحقيقي</b>${bt('edw:-1','−',null,'aria-label="أقل"')}<input data-s3w inputmode="decimal" aria-label="عرض التكرار بالسنتيمتر" value="${n1(q.w)}">${bt('edw:1','+',null,'aria-label="أكثر"')}</div><p class="note">قِس بالمتر من وسط وردة إلى وسط الوردة التي بجانبها. التكرار: <b><bdi dir="ltr" data-i="edi">${n1(w)} × ${n1(h)} cm</bdi></b></p>
 <b>3. طريقة التكرار</b><div class="s3md">${MD.map(([v,n,t,P])=>bt('edm:'+v,`${mdSvg(P)}<b>${n}</b><small>${t}</small>`,q.mode===v)).join('')}</div><div class="s3tg">${bt('edc','الوردة في وسط المخدة',q.cen)}</div>`}`}
const edView=q=>{const[x,y,w,h]=q.c,W=q.im.width,H=q.im.height;if(!q.zoom)return[0,0,W,H];if(q.vz)return q.vz;const s=Math.min(1,Math.max(w/W,h/H)*2.4),a=W*s,b=H*s;return q.vz=[Math.min(W-a,Math.max(0,x+w/2-a/2)),Math.min(H-b,Math.max(0,y+h/2-b/2)),a,b]};
function rDraw(q,c){const mw=c.parentElement.clientWidth-28,W=Math.min(mw,280*q.im.width/q.im.height),z=W/q.im.width,H=q.im.height*z,r=Math.min(2,devicePixelRatio||1);c.style.width=W+'px';c.style.height=H+'px';c.width=W*r;c.height=H*r;const g=c.getContext('2d');g.scale(r,r);g.drawImage(q.im,0,0,W,H);g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();q.p.forEach((p,i)=>g[i?'lineTo':'moveTo'](p[0]*z,p[1]*z));g.closePath();g.stroke();g.fillStyle='#e8602c';q.p.forEach(p=>{g.beginPath();g.arc(Math.min(W-9,Math.max(9,p[0]*z)),Math.min(H-9,Math.max(9,p[1]*z)),9,0,7);g.fill();g.stroke()})}
function edDraw(){const q=ED[edk],c=$('edc');if(!q||!c)return;if(edk==='R'){rDraw(q,c);return}const V=edView(q),mw=c.parentElement.clientWidth-28,W=Math.min(mw,260*V[2]/V[3]),z=W/V[2],H=V[3]*z,r=Math.min(2,devicePixelRatio||1);c.style.width=W+'px';c.style.height=H+'px';c.width=W*r;c.height=H*r;const g=c.getContext('2d');g.scale(r,r);g.drawImage(q.im,...V,0,0,W,H);const x=(q.c[0]-V[0])*z,y=(q.c[1]-V[1])*z,w=q.c[2]*z,h=q.c[3]*z;g.fillStyle='#0009';g.beginPath();g.rect(0,0,W,H);g.rect(x,y,w,h);g.fill('evenodd');g.strokeStyle='#fff';g.lineWidth=2;g.strokeRect(x,y,w,h);g.fillStyle='#e8602c';for(const[a,b]of[[x,y],[x+w,y],[x,y+h],[x+w,y+h]]){g.beginPath();g.arc(Math.min(W-9,Math.max(9,a)),Math.min(H-9,Math.max(9,b)),8,0,7);g.fill();g.stroke()}}
const edLive=()=>{bake(edk);const e=$('edi');if(e){const[w,h]=repSize(edk,ED[edk]);e.textContent=`${n1(w)} × ${n1(h)} cm`}};
function edBind(){const c=$('edc'),q=ED[edk];if(!c)return;
 if(edk==='R'){let k=-1;const P=e=>{const r=c.getBoundingClientRect(),z=q.im.width/r.width;return[(e.clientX-r.left)*z,(e.clientY-r.top)*z,z]};c.onpointerdown=e=>{const p=P(e),L=q.p.map(a=>Math.hypot(a[0]-p[0],a[1]-p[1]));k=L.indexOf(Math.min(...L));if(L[k]>44*p[2]){k=-1;return}c.setPointerCapture(e.pointerId);e.preventDefault()};c.onpointermove=e=>{if(k<0)return;const p=P(e);q.p[k]=[Math.min(q.im.width,Math.max(0,p[0])),Math.min(q.im.height,Math.max(0,p[1]))];rDraw(q,c)};c.onpointerup=c.onpointercancel=()=>{if(k<0)return;k=-1;bake('R');keepPh('R')};return}let g=null,raf=0;const P=e=>{const r=c.getBoundingClientRect(),V=edView(q),z=V[2]/r.width;return[V[0]+(e.clientX-r.left)*z,V[1]+(e.clientY-r.top)*z,z]};
 c.onpointerdown=e=>{const[x,y,z]=P(e),[a,b,w,h]=q.c;let s=null;[[0,0],[1,0],[0,1],[1,1]].forEach(([i,j])=>{const d=Math.hypot(x-a-i*w,y-b-j*h);if(d<28*z&&(!s||d<s.d))s={d,i,j}});const ins=x>a&&x<a+w&&y>b&&y<b+h,mid=Math.hypot(x-a-w/2,y-b-h/2)<Math.min(w,h)*.25;if(s&&!mid)g={...s,c:q.c.slice(),x,y};else if(ins)g={mv:1,c:q.c.slice(),x,y};else return;c.setPointerCapture(e.pointerId);e.preventDefault()};
 c.onpointermove=e=>{if(!g)return;const[x,y]=P(e),dx=x-g.x,dy=y-g.y,[a,b,w,h]=g.c,W=q.im.width,H=q.im.height,m=Math.max(10,W*.02);if(g.mv)q.c=[Math.min(W-w,Math.max(0,a+dx)),Math.min(H-h,Math.max(0,b+dy)),w,h];else{let x0=a,x1=a+w,y0=b,y1=b+h;if(g.i)x1=Math.min(W,Math.max(x0+m,x1+dx));else x0=Math.max(0,Math.min(x1-m,x0+dx));if(g.j)y1=Math.min(H,Math.max(y0+m,y1+dy));else y0=Math.max(0,Math.min(y1-m,y0+dy));q.c=[x0,y0,x1-x0,y1-y0]}edDraw();if(!raf)raf=requestAnimationFrame(()=>{raf=0;if(g&&edk)edLive()})};
 c.onpointerup=c.onpointercancel=()=>{if(!g)return;g=null;edLive();keepPh(edk)}}
el.addEventListener('input',e=>{if(!edk||!e.target.matches('[data-s3w]'))return;const v=num(e.target.value);if(v>=2&&v<=300){ED[edk].w=v;edLive();keepPh(edk)}});
let pal=false,dirtyO=false,tab=oW?'wood':'fab',armK='';
const armEnds=()=>(endsOf(it)||[]).map(([k,p])=>k+p).filter(e=>eKind(it,e)==='arm'&&num(it.ends[e]));
const aKey=()=>sel&&sel.t==='ar'?sel.key:armEnds().includes(armK)?armK:armEnds()[0];
const armHtml=()=>{const key=aKey(),cur=(it.eshape||{})[key]||'';return`<div class="s3mod s3arm">${abPicks('arm',cur).map(m=>{const u=tbImgSrc(m);return bt('arm:'+esc(m.id),(u?`<img src="${u}" alt="">`:'')+esc(m.name),cur===m.id)}).join('')}</div>${armEnds().length>1&&cur?`<div class="s3tg">${bt('armall','طبّق على كل المساند')}</div>`:''}<p class="note">يتغير الشكل فقط، وتبقى مقاسات المسند كما هي في الطلبية.</p>`};
const frontHtml=()=>`<b>نقش الواجهة</b>${ph.W?`<div class="s3ph"><i style="background:${bg('W')}"></i><div class="s3tg">${bt('ed:W','ضبط الصورة')}${upBtn('W','تغيير')}${bt('phx:W','حذف الصورة')}</div></div>`:`<div class="s3seg">${FRN.map((n,i)=>bt('fr:'+i,n,S.fr===i)).join('')}</div><div class="s3tg">${upBtn('W','أضف صورة الواجهة')}</div>`}
 ${[['front','ارتفاع الواجهة',fr()[0]],['fgap','ارتفاعها عن الأرض',fr()[1]]].map(([k,n,v])=>`<div class="s3num"><b>${n}</b>${bt(k+':-1','−',null,'aria-label="أقل"')}<output><bdi dir="ltr">${n1(v)} cm</bdi></output>${bt(k+':1','+',null,'aria-label="أكثر"')}</div>`).join('')}<p class="note">ارتفاع الجلوس: <b><bdi dir="ltr">${n1(SY)} cm</bdi></b>. يُكتب الرقمان في ورقة التصنيع.</p>`;
const woodHtml=()=>`<div class="s3r"><b>لون الخشب${it.color?' · '+esc(it.color):''}</b><div class="s3wd">${woodAll().map(w=>bt('wood:'+esc(w.id),`<i style="background:${w.h}"></i>${esc(w.n)}`,w.n===String(it.color||'').trim()||!woodAll().some(x=>x.n===String(it.color||'').trim())&&w.id===(woodFind(it.color)||{}).id)).join('')}</div>${ro?'':'<p class="note">يتغير اللون في الطلبية وورقة التصنيع أيضاً.</p>'}</div>`;
const ownHtml=()=>CD_FORD.filter(k=>k!=='D'||cdTwo(it)).map(k=>`<div class="s3r"><b>${FN(k)}</b>${ph[k]?`<div class="s3ph"><i style="background:${bg(k)}"></i>${ro?'<span>قماش الطلبية</span>':`<div class="s3tg">${bt('ed:'+k,'ضبط التكرار')}${upBtn(k,'تغيير')}${bt('phx:'+k,'حذف الصورة')}</div>`}</div>`:`<div class="s3sw">${PAL[k].map((p,i)=>bt(`p${k}:${i}`,'',!HX[k]&&S['p'+k]===i,`aria-label="${p[0]}" style="background:${p[2]?`linear-gradient(90deg,${p[1]} 68%,${p[2]} 68%)`:p[1]}"`)).join('')}</div>${ro?'':`<div class="s3tg">${upBtn(k,'أضف صورة القماش')}</div>`}`}</div>`).join('');
/* 20/12: the final fabrics — a set in one tap, one fabric changed from the library if needed, then the approval (saved at once). The colours and photos
   of before stay for an order without the library, and under «ألوان أو صورة لهذه الطلبية فقط» */
const fabHtml=()=>{const s=it.fsel,L=fbAll();if(ro?!s:!s&&!L.length)return ownHtml()+(ro?'':'<p class="note">لاختيار الأقمشة بمجموعات جاهزة، أدخلها في الإعدادات ← المقاسات الافتراضية ← مكتبة الأقمشة.</p>');
 const f=(s||{}).f||{},N=fsNeed(it),two=N.includes('D'),okd=fsOk(it),nm=s&&s.n?esc(s.n)+(fsMod(it)?' (معدّلة)':''):'';
 return (ro?`<p class="note">${nm?'المجموعة: <b>'+nm+'</b> · ':''}${okd?'الأقمشة معتمدة':'الأقمشة غير معتمدة بعد'}</p>`:fsAll().length?`<div class="s3fs">${fsAll().map(q=>bt('fs:'+esc(q.id),fbStrip(q)+esc(q.n)+(s&&s.set===q.id&&fsMod(it)?' (معدّلة)':''),!!s&&s.set===q.id)).join('')}</div>`:'<p class="note">لا توجد مجموعات بعد. تضيفها من الإعدادات، أو اختر كل قماش من المكتبة.</p>')
 +N.map(k=>{const x=f[k];return `<div class="fbrow"><i class="fbd${x?'':' none'}" style="${x?'background:'+bg(k):''}"></i><span class="grow"><b>${cdFN(k,two)}</b><small>${x?fbInfo(x):'لم يُختر من المكتبة'}</small></span>${ro?'':(x&&ph[k]?bt('ed:'+k,'التكرار'):'')+bt('fk:'+k,x?'تغيير':'اختيار',fbk===k)}</div>${!ro&&fbk===k?fbPicks(k,(x||{}).id,v=>`data-s3="fb:${v}"`):''}`}).join('')
 +(ro?'':`${fber?`<p class="note fberr" role="alert">${esc(fber)}</p>`:''}<button class="s3ok${okd?' done':''}" data-s3="fok">${okd?'الأقمشة معتمدة نهائياً · اضغط للتعديل':'اعتماد الأقمشة النهائية وحفظها'}</button><div class="s3tg">${bt('xt','ألوان أو صورة لهذه الطلبية فقط',xt)}</div>${xt?ownHtml():''}`)};
/* 21/12: a realistic still, drawn once at about 3× the screen with more samples */
function shot(){const w0=cv.clientWidth,h0=cv.clientHeight,k=Math.min(3,2600/Math.max(w0,h0));SHOT=1;const rq0=RQ;RQ=1;ST=2;if(!rq0)build();cv.style.width=w0+'px';cv.style.height=h0+'px';cv.width=Math.round(w0*k);cv.height=Math.round(h0*k);dirty=1;
 const go=()=>{SHOT=2;draw();const W=cv.width,Hh=cv.height,cc=document.createElement('canvas');cc.width=W;cc.height=Hh;const x=cc.getContext('2d');x.drawImage(cv,0,0);const bl=document.createElement('canvas');bl.width=W;bl.height=Hh;const y=bl.getContext('2d');y.filter=`blur(${Math.round(W/260)}px)`;y.drawImage(cv,0,0);y.filter='none';y.globalCompositeOperation='destination-in';const gd=y.createLinearGradient(0,0,0,Hh);gd.addColorStop(0,'#000');gd.addColorStop(.22,'#0000');gd.addColorStop(.72,'#0000');gd.addColorStop(1,'#000');y.fillStyle=gd;y.fillRect(0,0,W,Hh);x.drawImage(bl,0,0);const u=cc.toDataURL('image/jpeg',.92);ST=1;RQ=rq0;if(!rq0)build();cv.style.width=cv.style.height='';SHOT=0;dirty=1;sdirty=1;adirty=1;
  const b=$('shot');b.hidden=false;b.innerHTML=`<div class="s3shb"><b>صورة واقعية</b><button data-s3="shx">إغلاق</button></div><img src="${u}" alt="صورة واقعية للصالون"><p>اضغط على الصورة مطوّلًا لحفظها أو مشاركتها</p>`};
 setTimeout(go,60)}
/* 21/12: the sewing set of this salon (a copy kept in the order) */
const sewHtml=()=>{const w=swOf(it),on=q=>it.sew?it.sew.id===q.id:q.k==='n'&&q.id===(swAll().find(x=>x.k==='n')||{}).id;return ro?`<p class="note">الخياطة: <b>${esc(w.n)}</b></p>`:`<span class="s3l">الخياطة</span><div class="s3fs">${swAll().map(q=>bt('sw:'+esc(q.id),esc(q.n),on(q))).join('')}</div><p class="note">${esc(swDesc(w))}</p>`};
/* free floor between the two sides (or along the only one); a wider rug would lie under the seats */
const rugHtml=()=>{const[fw,fl,w,l]=rugD.map(Math.round),sz=(a,b)=>bt(`rsz:${a}x${b}`,`<bdi dir="ltr">${a} × ${b}</bdi>`,RG.w===a&&RG.l===b);return`<div class="s3seg">${bt('rg:on=0','بدون سجاد',!RG.on)}${bt('rg:on=1','مع سجاد',RG.on)}</div>${RG.on?`${RG.im?`<div class="s3ph"><i style="background:url(${ED.R.url}) center/cover"></i><div class="s3tg">${bt('ed:R','ضبط الزوايا')}${upBtn('R','تغيير')}${bt('phx:R','حذف الصورة')}</div></div>`:`<div class="s3mod s3rg">${RGN.map((n,i)=>bt('rg:d='+i,n,RG.d===i)).join('')}</div><div class="s3sw">${RGC.map((p,i)=>bt('rg:c='+i,'',RG.c===i,`aria-label="${p?p[0]:'مثل قماش الوردة'}" style="background:${p?`linear-gradient(90deg,${p[1]} 60%,${p[2]} 60%)`:bg('A')}"`)).join('')}</div><div class="s3tg">${upBtn('R','أضف صورة سجادة')}</div>`}
 <div class="s3seg">${bt('rg:s=0','مستطيل',!RG.s)}${bt('rg:s=1','دائري',RG.s===1)}${GN&&BBX.n?bt('rg:s=2','مضلع',RG.s===2):''}</div><p class="note">المقاس: <b><bdi dir="ltr">${w} × ${l} cm</bdi></b> · الفراغ: <b><bdi dir="ltr">${fw} cm</bdi></b>${w>fw?' · <b style="color:#b3261e">السجادة أعرض من الفراغ</b>':''}${fl&&l>fl+40?' · <b style="color:#b3261e">السجادة أطول من الجلسة</b>':''}</p>
 <div class="s3tg">${bt('rsz:0x0','تلقائي',!RG.w&&!RG.l)}${RGS.map(([a,b])=>sz(a,RG.s?a:b)).join('')}</div>${[['w','العرض',w],['l','الطول',l]].map(([k,n,v])=>`<div class="s3num"><b>${n}</b>${bt('rs'+k+':-10','−',null,'aria-label="أقل"')}<output><bdi dir="ltr">${v} cm</bdi></output>${bt('rs'+k+':10','+',null,'aria-label="أكثر"')}</div>`).join('')}`:''}`};
const viewHtml=()=>`${it.sv?'':`<div class="s3seg">${[[2,'كامل'],[1,'خشب وإسفنج'],[0,'الخشب فقط']].map(([v,n])=>bt('lay:'+v,n,S.lay===v)).join('')}</div>`}<div class="s3tg">${bt('dim','المقاسات',S.dim)}${sidesOf(it).some(k=>!hasBack(it,k)||!backTk(it,k))?bt('wal','الجدران',S.wal):''}</div>`;
const scBg=b=>b[0]==='z'?SC_Z[+b.slice(1)][1]:bg(b),scIc=(s,L)=>{const f=`background:${scBg(L.f)}`,b=`background:${scBg(L.b)}`;return `<span class="scic" style="${b}">${s==='h'?`<i style="${f};height:54%"></i><u style="top:54%"></u>`:s==='v'?`<i style="${f};height:74%;clip-path:polygon(0 0,100% 0,100% 18%,50% 100%,0 18%)"></i>`:''}</span>`};
const scHtml=()=>{const L=scLook(sel.key),k=scKind(sel.key),two=cdTwo(it),N={m:'مخدة صغيرة مستطيلة',f:'مربعة الزاوية · الأمامية',b:'مربعة الزاوية · الخلفية'}[k],F=['A','B',...(two?['D']:[])];
 return `<h3><span>${N}</span>${bt('x','إغلاق')}</h3><span class="s3l">الشكل</span><div class="s3sh sc3">${Object.keys(SC_S).map(q=>bt('ss:'+q,scIc(q,L)+SC_S[q],L.s===q)).join('')}</div>
 ${L.s==='p'?'':`<span class="s3l">${L.s==='v'?'قماش الغطاء':'القماش العلوي'}</span><div class="cdfb">${F.map(q=>bt('sf:'+q,`<i style="background:${bg(q)}"></i>${cdFN(q,two)}`,L.f===q)).join('')}</div>`}
 <span class="s3l">${L.s==='p'?'القماش':L.s==='v'?'قماش المخدة':'القماش السفلي'}</span><div class="scz">${[...F,'C',...SC_Z.map((_,i)=>'z'+i)].map(q=>bt('sb:'+q,`<i style="background:${scBg(q)}"></i>`,L.b===q,`aria-label="${q[0]==='z'?SC_Z[+q.slice(1)][0]:cdFN(q,two)}"`)).join('')}</div>
 <div class="s3ft">${bt('sa',{m:'تطبيق على كل المستطيلات',f:'تطبيق على كل الأمامية',b:'تطبيق على كل الخلفية'}[k])}${bt('x','تم',null,'class="s3ok"')}</div><div class="s3tg">${bt('sx','حذف هذه المخدة')}</div>`};
const scView=()=>{const K=scKeys(Cc),on=K.filter(k=>!scOff(k)),n=k=>on.filter(q=>scKind(q)===k).length;return ro||!K.length?'':`<div class="s3tg">${bt('stg','المخدات الصغيرة',!(it.scu||{}).hide)}${K.length>on.length?bt('sre',`إرجاع المحذوفة (${K.length-on.length})`):''}</div>${(it.scu||{}).hide?'':`<p class="note">مستطيلة: ${n('m')} · مربعة أمامية: ${n('f')} · مربعة خلفية: ${n('b')}</p>`}`};
let shp=null;const fabRow=(cur,at,L)=>`<div class="cdfb">${L.map(F=>bt(at+':'+F,`<i${F?` style="background:${bg(F)}"`:' class="none"'}></i>${F?cdFN(F,true):'بدون'}`,cur===F)).join('')}</div>`;
function sheet(){const E=$('sel');E.classList.toggle('s3big',!!edk);if(edk){E.hidden=false;const y=E.scrollTop;E.innerHTML=edHtml();edDraw();edBind();E.scrollTop=y;return}
 if(pal){E.hidden=false;const T=ro?[['fab','الأقمشة'],['wood','الخشب'],['view','العرض']]:[['fab','الأقمشة'],['wood','الخشب والواجهة'],['arm','المسند'],['rug','السجاد'],['view','العرض']];if(it.sv){const no=oW?['fab']:['wood','arm'];for(let i=T.length-1;i>=0;i--)if(no.includes(T[i][0]))T.splice(i,1)}
  E.innerHTML=`<h3><span>${ro?'الألوان والعرض':'تعديل الصالون'}</span>${bt('x','إغلاق')}</h3><div class="s3seg">${T.map(([v,n])=>bt('tab:'+v,n,tab===v)).join('')}</div>${tab==='fab'?fabHtml()+sewHtml():tab==='wood'?woodHtml()+(ro?'':frontHtml()):tab==='arm'?(armEnds().length?(armEnds().length>1?`<div class="s3seg">${armEnds().map(e=>bt('ak:'+e,'الجهة '+esc(e.slice(0,-1))+(armEnds().filter(q=>q.slice(0,-1)===e.slice(0,-1)).length>1?e.endsWith('s')?' · البداية':' · النهاية':''),e===aKey())).join('')}</div>`:'')+armHtml():'<p class="note">لا يوجد مسند في هذا الصالون.</p>'):tab==='rug'&&!ro?rugHtml():viewHtml()+(oW?'':scView())}
  ${ro?'<p class="note">الألوان هنا للتجربة ولا تُحفظ.</p>':''}`;return}
 E.hidden=!sel;if(!sel)return;const x=cdState(it);
 /* 20/12: the same window as the order's stage «تصاميم المخدات» (layout 1): the fabrics in one row, the shapes in one row, both from the start, in the real fabrics; no sizes */
 if(sel.t==='cu'){const id=cdIdOf(it,sel.key),m=id&&cdModel(it,id),g=m?cdGrp(m):'',okD=cdHasD(m),G=okD?cdShapes(it,g,id):cdShapes(it,'A'),pl=!!m&&!okD;E.innerHTML=`<h3><span>مخدة ${sel.i+1} · الجهة ${esc(sel.key.split(':')[0])}</span>${bt('x','إغلاق')}</h3>
  <span class="s3l">القماش</span>${fabRow(g,'mf',CD_FORD)}
  <span class="s3l">الشكل</span><div class="s3sh${pl?' off':''}">${G.map(q=>bt((okD?'mo:':'ms:')+esc(q.id),`<span class="s3cu">${cdParts(q,sel.len).map(p=>`<i style="flex:${p.net};background:${okD||p.f==='C'?bg(p.f):CD_NEU}"></i>`).join('')}</span>${esc(cdShort(q))}`,okD?id===q.id:!m&&shp===q.id,`aria-label="${esc(okD?cdN(q):cdShort(q))}"${pl?' disabled':''}`)).join('')}</div>${!m&&shp?'<p class="note fberr">اختر القماش ليُحفظ هذا الشكل</p>':''}
  ${bt('ext','امتداد التصميم على الإسفنج',!!x.ext[sel.key],`class="s3w"${okD?'':' disabled'}`)}<div class="s3ft">${m?bt('all','تطبيق على كل المخدات'):''}${bt('x','تم',null,'class="s3ok"')}</div><div class="s3tg">${bt('gofab','الأقمشة النهائية والمجموعات')}</div>`}
 else if(sel.t==='sc')E.innerHTML=scHtml();
 else if(sel.t==='fo')E.innerHTML=`<h3><span>مضمة الإسفنج ${esc(sel.key)}</span>${bt('x','إغلاق')}</h3>${fabRow(x.mad[sel.key]||'','mad',['','A','B','D'])}<div class="s3ft">${bt('x','تم',null,'class="s3ok"')}</div>`;
 else if(sel.t==='ar')E.innerHTML=`<h3><span>شكل المسند · الجهة ${esc(sel.key.slice(0,-1))}</span>${bt('x','إغلاق')}</h3>${armHtml()}`;
 else if(sel.t==='fr')E.innerHTML=`<h3><span>واجهة الخشب</span>${bt('x','إغلاق')}</h3>${frontHtml()}`;
 else E.innerHTML=`<h3><span>قماش الزاوية ${sel.key+1}</span>${bt('x','إغلاق')}</h3>${fabRow(cdCF(it,sel.key),'cf',CD_FORD)}<div class="s3ft">${bt('x','تم',null,'class="s3ok"')}</div>`}
function ui(){sheet();$('save').hidden=!dirtyO||!!edk;$('cams').hidden=!!sel||pal;if(sel||pal)$('hint').hidden=true;{const t=$('tag');t.hidden=ro||dirtyO||!!sel||pal;if(!t.hidden)t.textContent=TAG}}
const val=(x,d)=>x==null||x===''?d:num(x),fr=()=>[val(it.front,FRONT_H),val(it.fgap,FRONT_GAP)];
/* what this view may change in the product besides the fabric: the armrest shape and the two heights of the front */
const woodSig=()=>JSON.stringify([it.color||'',woodHex(it)]);
const extra=()=>JSON.stringify([Object.entries(it.eshape||{}).filter(x=>x[1]).sort(),fr()]);let base4=extra(),base5=JSON.stringify(it.s3f||null);let base6=woodSig();const orig={color:it.color,wcol:it.wcol,eshape:JSON.stringify(it.eshape||null),front:it.front,fgap:it.fgap};
/* 20/12: the final fabrics, saved and undone like the rest */
const FK=['fsel','cfab','cfws','scu','sew'],fsig=()=>JSON.stringify(FK.map(k=>it[k]||null));let base7=fsig();
const keepView=()=>store('asalat-s3dv2',{dim:S.dim,wal:S.wal});
const isDirty=()=>JSON.stringify(it.cdes)!==JSON.stringify(base)||JSON.stringify(cols())!==JSON.stringify(base3)||extra()!==base4||JSON.stringify(it.s3f||null)!==base5||woodSig()!==base6||fsig()!==base7;
function close(){alive=false;removeEventListener('keydown',esck);const x=gl&&gl.getExtension('WEBGL_lose_context');if(x)x.loseContext();el.remove();document.body.classList.remove('s3open');S3D=null}
async function tryClose(){if(dirtyO){const y=await askDlg({title:'حفظ التغييرات؟',msg:'غيّرت الصالون في عرض 3D ولم تحفظ التغييرات في الطلبية.',ok:'حفظ',cancel:'خروج بدون حفظ'});if(!alive)return;if(y&&!save3())return}close()}
/* the repeat of a library photo, adjusted here: kept with the fabric, for the next orders */
function fbSync(){let n=0;EDT.forEach(k=>{const f=((it.fsel||{}).f||{})[k],x=f&&fbGet(f.id),r=(it.s3f||{})[k];if(x&&x.ph&&r&&x.ph.id===r.id&&JSON.stringify(x.ph)!==JSON.stringify(r)){x.ph=JSON.parse(JSON.stringify(r));n=1}});EDT.clear();if(n)saveCompany()}
/* only the fabric choices of this product are written, and only if nobody changed the product meanwhile */
function save3(){const o=orders.find(q=>q.id===oid),i=o?o.items.findIndex(q=>itemUid(q)===uid):-1;if(i<0||canon(o.items[i])!==sig){askDlg({title:'تغيّرت الطلبية',msg:'عُدّل هذا المنتج من مكان آخر أثناء العرض. أغلق العرض وافتحه من جديد ثم أعد الاختيار.',ok:'حسناً',cancel:''});return false}
 ntSnap(o);const c=JSON.parse(JSON.stringify(o));c.items[i].cdes=JSON.parse(JSON.stringify(it.cdes));c.items[i].s3c=cols();if(fsig()!==base7)FK.forEach(k=>{if(it[k]===undefined)delete c.items[i][k];else c.items[i][k]=JSON.parse(JSON.stringify(it[k]))});fbSync();if(woodSig()!==base6){c.items[i].color=it.color;c.items[i].wcol=JSON.parse(JSON.stringify(it.wcol||null))}if(it.s3f){c.items[i].s3f=JSON.parse(JSON.stringify(it.s3f));Object.values(it.s3f).forEach(r=>{if(NEWPH[r.id]){s3put(r.id,oid,NEWPH[r.id]);delete NEWPH[r.id]}})}else delete c.items[i].s3f;if(extra()!==base4){if(it.eshape)c.items[i].eshape=JSON.parse(JSON.stringify(it.eshape));c.items[i].front=String(fr()[0]);c.items[i].fgap=String(fr()[1])}refreshMissing(c);saveOrderObj(c);ntEdited(c);const n=orders.find(q=>q.id===oid);sig=canon(n.items[i]);Object.assign(base,JSON.parse(JSON.stringify(it.cdes)));Object.keys(base).forEach(k=>{if(!(k in it.cdes))delete base[k]});Object.keys(base3).forEach(k=>delete base3[k]);Object.assign(base3,cols());base4=extra();base7=fsig();base6=woodSig();orig.color=it.color;orig.wcol=it.wcol;base5=JSON.stringify(it.s3f||null);orig.eshape=JSON.stringify(it.eshape||null);orig.front=it.front;orig.fgap=it.fgap;dirtyO=false;render(true);ui();return true}
const esck=e=>{if(e.key==='Escape'){{const q=document.getElementById('v6dlg');if(q&&!q.hidden)return}if(edk){edk='';ui()}else if(sel||pal){sel=null;pal=false;build();ui()}else tryClose()}};addEventListener('keydown',esck);
el.addEventListener('click',e=>{const b=e.target.closest('[data-s3]');if(!b)return;const[c,v]=b.dataset.s3.split(':');let re=1,ch=0;
 if(c==='close'){tryClose();return}if(c==='cam'){go(v);el.querySelectorAll('[data-s3^="cam:"]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));return}if(c==='save'){if(save3()){const t=$('tag');t.textContent='تم الحفظ في الطلبية';t.hidden=false;setTimeout(()=>{if(alive)t.textContent=TAG},2200)}return}
 if(c==='undo'){it.cdes=JSON.parse(JSON.stringify(base));cdState(it);CK.forEach(k=>S[k]=base3[k]||0);Object.assign(RG,base3.rug);hxSet(base3.h);EDT.clear();fbk=fber='';JSON.parse(base7).forEach((v,i)=>{if(v)it[FK[i]]=v;else delete it[FK[i]]});const q=JSON.parse(orig.eshape);if(q)it.eshape=q;else delete it.eshape;for(const k of['front','fgap','color','wcol'])if(orig[k]===undefined)delete it[k];else it[k]=orig[k];const f=JSON.parse(base5);if(f)it.s3f=f;else delete it.s3f;dirtyO=false;sel=null;pal=false;loadPh()}
 else if(c==='x'){sel=null;pal=false;shp=null}else if(c==='pal'){pal=!!edk||!pal;sel=null;edk=''}
 else if(c==='tab'){tab=v;$('sel').scrollTop=0}else if(c==='ak')armK=v;else if(c==='gofab'){sel=null;pal=true;tab='fab'}
 else if(ro&&/^(ed|phx|ak)/.test(c))return;else if(c==='ed'){edk=v;ui();$('sel').scrollTop=0;return}else if(c==='eddone'){edk='';if(!sel)pal=true}
 else if(c==='rg'&&!ro){const[k,n]=v.split('=');RG[k]=+n;if(k==='s')RG.w=RG.l=0;ch=1}else if(c==='rsz'&&!ro){[RG.w,RG.l]=v.split('x').map(Number);ch=1}
 else if((c==='rsw'||c==='rsl')&&!ro){const k=c[2],[,,w,l]=rugD.map(Math.round),n=Math.min(700,Math.max(80,Math.round((k==='w'?w:l)/10)*10+ +v));if(RG.s)RG.w=RG.l=n;else{RG.w=RG.w||w;RG.l=RG.l||l;RG[k]=n}ch=1}
 else if(/^(fs|fk|fb|fok|xt)$/.test(c)){if(ro)return;fber='';if(c==='xt')xt=!xt;else if(c==='fk')fbk=fbk===v?'':v;
  else if(c==='fs'){const q=fsAll().find(x=>x.id===v);if(!q)return;const N=fsNeed(it);for(const k of CD_FORD){const x=k==='D'&&!N.includes('D')?null:fbGet(q[k]);if(x||((it.fsel||{}).f||{})[k])putF(k,x)}it.fsel.set=q.id;it.fsel.n=q.n;it.fsel.o=Object.fromEntries(CD_FORD.filter(k=>q[k]).map(k=>[k,q[k]]));fbk='';if(N.includes('D')&&!q.D){fbk='D';fber='هذه المجموعة ليس فيها اكسسوار 2، اختره من المكتبة'}ch=1;loadPh()}
  else if(c==='fb'){const x=fbGet(v);if(!x||!fbk)return;putF(fbk,x);fbk='';ch=1;loadPh()}
  else if(fsOk(it)){delete it.fsel.ok;ch=1}
  else{const m=fsNeed(it).filter(k=>!((it.fsel||{}).f||{})[k]);if(m.length){fbk=m[0];fber='اختر قماش '+cdFN(m[0],fsNeed(it).includes('D'))+' قبل الاعتماد'}else{it.fsel.ok=Date.now();dirtyO=true;if(!save3())delete it.fsel.ok;dirtyO=isDirty()}}}
 else if(c==='rq'){RQ=RQ?0:1;try{localStorage.setItem('asalat-s3rq',String(RQ))}catch(e){}ST=1;build();dirty=1;adirty=1;b.setAttribute('aria-pressed',String(!!RQ));return}
 else if(c==='full'){const on=el.classList.toggle('s3full');b.setAttribute('aria-pressed',String(on));dirty=1;return}
 else if(c==='shot'){shot();return}
 else if(c==='shx'){$('shot').hidden=true;$('shot').innerHTML='';return}
 else if(c==='sw'){if(ro)return;const q=swAll().find(x=>x.id===v);if(!q)return;it.sew=swCopy(q);ch=1}
 else if(c==='phx'){if('ABCD'.includes(v)&&((it.fsel||{}).f||{})[v])putF(v,null);dropPh(v);if(it.s3f){delete it.s3f[v];if(!Object.keys(it.s3f).length)delete it.s3f}ch=1}
 else if(/^ed./.test(c)){const q=ED[edk];if(c==='edf'){q.c=v==='1'?q.auto.slice():[0,0,q.im.width,q.im.height];q.vz=null}if(c==='edz'){q.zoom=!q.zoom;q.vz=null}if(c==='edr'){if(edk==='R')q.p.push(q.p.shift());else q.rot=(q.rot+1)%4}if(c==='edm')q.mode=v;if(c==='edc')q.cen=!q.cen;if(c==='edw')q.w=Math.min(300,Math.max(2,Math.round(q.w)+ +v));if(c!=='edz'){bake(edk);keepPh(edk)}ui();return}
 else if(/^p[ABCD]$/.test(c)||c==='fr'||c==='lay'){if(c[0]==='p'){if(!ro&&((it.fsel||{}).f||{})[c[1]])putF(c[1],null);delete HX[c[1]]}S[c]=+v;if(c==='fr'&&!ro)FKF=true;ch=ro||c==='lay'?0:1}else if(c==='wood'){const w=woodAll().find(x=>x.id===v);if(w){it.color=w.n;it.wcol={n:w.n,h:w.h};ch=ro?0:1}}else if(c==='dim'||c==='wal'){S[c]=S[c]?0:1;keepView()}
 else if(!ro&&(sel||pal)){const x=cdState(it);ch=1;
  if(/^s[sfbax]$|^stg$|^sre$/.test(c)){const q=it.scu=it.scu||{};if(c==='stg'){if(q.hide)delete q.hide;else q.hide=1}else if(c==='sre')delete q.off;else if(c==='sx'){(q.off=q.off||{})[sel.key]=1;sel=null}
   else if(c==='sa'){const L=scLook(sel.key),k=scKind(sel.key);(q.k=q.k||{})[k]=L;for(const z in q.o||{})if(scKind(z)===k)delete q.o[z]}else{const L=scLook(sel.key);L[c[1]]=v;(q.o=q.o||{})[sel.key]=L}if(!Object.keys(q).length)delete it.scu;dirtyO=isDirty();build();ui();return}
  if(c==='ms'){shp=shp===v?null:v;ch=0;ui();return}
  if(c==='mf'){const m=cdSwap(it,cdIdOf(it,sel.key)||shp,v);if(!m)return;shp=null;x.ov[sel.key]=m.id;cdKeep(it,m.id);if(!cdHasD(m))delete x.ext[sel.key]}
  else if(c==='mo'){x.ov[sel.key]=v;cdKeep(it,v);if(!cdHasD(cdModel(it,v)))delete x.ext[sel.key]}
  else if(c==='ext')x.ext[sel.key]?delete x.ext[sel.key]:x.ext[sel.key]=1;
  else if(c==='all'){const id=cdIdOf(it,sel.key),ex=x.ext[sel.key];cdList(it,Cc).forEach(q=>{x.ov[q.key]=id;ex?x.ext[q.key]=1:delete x.ext[q.key]});cdKeep(it,id)}
  else if(c==='arm')(it.eshape=it.eshape||{})[aKey()]=v;
  else if(c==='armall'){const id=it.eshape[aKey()];endsOf(it).forEach(([k,p])=>{if(eKind(it,k+p)==='arm')it.eshape[k+p]=id})}
  else if(c==='front')it.front=String(Math.min(60,Math.max(5,fr()[0]+ +v)));else if(c==='fgap')it.fgap=String(Math.min(30,Math.max(0,fr()[1]+ +v)));
  else if(c==='mad')v?x.mad[sel.key]=v:delete x.mad[sel.key];else if(c==='cf')x.cf[sel.key]=v}
 if(ch)dirtyO=isDirty();build();ui()});
try{if(!gl)throw 0;setup();/* the client's page hands the photos over already decoded */if(opt.im)for(const k in opt.im){const r=it.s3f[k];ED[k]=k==='R'?{im:opt.im[k],id:r.id,p:r.p}:{im:opt.im[k],id:r.id,c:r.c,w:r.w,mode:r.mode,rot:r.rot,cen:!!r.cen};bake(k)}build();ui();go('f');draw();if(it.s3f&&!opt.im)loadPh();if(!opt.shot){const h=$('hint');h.hidden=false;const off=()=>{h.hidden=true};setTimeout(off,5000);cv.addEventListener('pointerdown',()=>setTimeout(off,900),{once:true})}if(opt.shot){const u=cv.toDataURL('image/jpeg',.86);close();return u}}catch(x){if(opt.shot){close();return''}console.warn('3d',x);$('tag').hidden=false;$('tag').textContent='هذا الهاتف لا يدعم عرض 3D'}
return{close:tryClose,hd:()=>RQ,get dirty(){return dirtyO},get it(){return it},PK:()=>PK,sel:()=>sel,arms:()=>Object.fromEntries((endsOf(it)||[]).filter(([k,p])=>eKind(it,k+p)==='arm').map(([k,p])=>[k+p,armKind((it.eshape||{})[k+p])])),at:(p,a,b)=>{mats();const q=proj([0,1,2].map(i=>p.o[i]+p.ax[0][i]*p.h[0]*a+p.ax[1][i]*p.h[1]*b+p.ax[2][i]*p.h[2])),r=cv.getBoundingClientRect();return[r.left+(q[0]*.5+.5)*r.width,r.top+(.5-q[1]*.5)*r.height]},H:()=>({gap:GP,wood:H,seat:SY,arm:H+AH,box:H+BH}),small:()=>PK.filter(p=>p.t==='sc').map(p=>p.key),walls:()=>({n:WL.length/4,h:SY+CH+30}),cam,TB,RD,S,RG,cu:()=>PK.filter(p=>p.t==='cu').map(p=>({key:p.key,len:p.len,w:p.h[0]*2})),seatR:()=>FR.A&&FR.A.R,RGC,rug:()=>rugD,top:()=>({cush:SY+CH,box:tbTop(),front:tbF(),sq:SY+CH+TQ.up,sqf:TQ.fh}),set:o=>{Object.assign(it,o);build();ui()},EP:()=>EP,ends:()=>EF}}
window.SALON3D={miss:g=>{try{SV(g);if(sidesOf(g).some(k=>!(num((g.wood||{})[k])>60)))return 1;const c=calc(g);return sidesOf(g).some(k=>c[k].mat<=0)?1:0}catch(e){console.warn(e);return 0}},open:(g,im)=>S3D||(S3D=s3dRun({id:"",items:[g]},0,true,{client:1,im:im||{}})),shot:(g,w,h,im)=>s3dRun({id:"",items:[g]},0,true,{client:1,shot:[w,h],im:im||{}}),photos:async(g,get)=>{const o={};for(const k in g.s3f||{})try{let u=g.s3f[k].u,w=0,h=0;if(!u&&get){const r=await get(g.s3f[k].id);if(r){u=r.u;w=+r.w||0;h=+r.h||0}}if(!u)continue;const i=new Image();i.src=u;await i.decode();if(w&&h&&(i.naturalWidth!==w||i.naturalHeight!==h)){const c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d").drawImage(i,0,0,w,h);o[k]=c}else o[k]=i}catch(e){}return o},_calc:calc,_pieces:it=>[cdList(it,calc(it)),cdExt(it,calc(it)),cdMads(it,calc(it)),cdCorners(it)]}
})();
