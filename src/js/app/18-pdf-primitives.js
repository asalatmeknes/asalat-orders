/* ---- PDF primitives ---- */
const PW=595.28,PH=841.89,PMG=28,PCW=PW-2*PMG,PHDR=98,PFTR=26,PTOP=PH-PMG-PHDR,PBOT=PMG+PFTR;
/* decision of 10/12: sheet colours chosen by the manager — calm green headings, black text */
const PC={g:'#3E5C55',go:'#D1AF82',iv:'#F7F6F2',t:'#000000',m:'#5C6B69',l:'#E3DCCB',dgo:'#8A6420'};
const PFS={body:13.5,th:10.5,h:15,sm:10.5,cap:11.5};
const nf=v=>{const s=(Math.round(v*100)/100).toString();return s==='-0'?'0':s};
const hx0=c=>{c=String(c).replace('#','');if(c.length===3)c=c.split('').map(x=>x+x).join('');return[0,2,4].map(i=>nf(parseInt(c.substr(i,2),16)/255)).join(' ')};
/* decision of 18/12: every sheet page in black and white — all cards, bars, chips, tables and texts. Every colour written to the PDF goes through here:
   a dark colour becomes black, a light one its grey. PCOLOR>0 keeps the real colours (only the fabric cutting layout, which the manager wants coloured). */
let PCOLOR=0;
const hx=c=>{const v=hx0(c);if(PCOLOR>0)return v;const[r,g,b]=v.split(' ').map(Number),L=.299*r+.587*g+.114*b;if(L<.5)return L<.08?'0 0 0':'.067 .067 .067';const k=nf(L>.93?(L>.985?1:.95):L);return`${k} ${k} ${k}`};
const u16=s=>{let h='';for(const ch of s){const c=ch.codePointAt(0);if(c>0xFFFF){const v=c-0x10000;h+=(0xD800+(v>>10)).toString(16).padStart(4,'0')+(0xDC00+(v&1023)).toString(16).padStart(4,'0')}else h+=c.toString(16).padStart(4,'0')}return h.toUpperCase()};
/* decision of 08/12: documents in French/English are laid out left-to-right (mirror of the Arabic layout).
   Diagrams are never mirrored: only their place on the page moves. */
let PMIR=false,PMIR_OFF=0;const MIR=()=>PMIR&&!PMIR_OFF;
function pdfNew(){PMIR=!isRTL(pdfLang());PMIR_OFF=0;return{pages:[],fm:{r:new Map(),b:new Map()},gs:new Map(),img:null}}
function pText(P,pg,str,x,y,o={}){str=unitText(trText(str,pdfLang()));if(MIR()){x=PW-x;o=Object.assign({},o,{align:o.align==='c'?'c':o.align==='r'?'l':'r'})}if(pdfLang()!=='ar'&&!/[\u0600-\u06FF]/.test(str)&&o.rtl!==false)o=Object.assign({},o,{rtl:false});const r=tRun(str,o.bold,o.size||PFS.body,o.rtl!==false);if(!r.g.length)return r;
 const fm=P.fm[r.f];r.g.forEach((g,i)=>{if(!fm.has(g))fm.set(g,r.u[i])});
 const m=o.mat||[1,0,0,1],dx=o.align==='r'?-r.w:o.align==='c'?-r.w/2:0,X=x+m[0]*dx,Y=y+m[1]*dx,hex=r.g.map(g=>g.toString(16).padStart(4,'0')).join('');
 const tm=`${nf(m[0])} ${nf(m[1])} ${nf(m[2])} ${nf(m[3])} ${nf(X)} ${nf(Y)} Tm`,tf=`/F${r.f} ${nf(r.size)} Tf`;
 let s='';
 if(o.halo){const p=o.hw||1.5,a=-p,b=r.w+p,c=-r.size*.28-p*.4,d=r.size*.78+p*.4,C=(s,t)=>[X+m[0]*s+m[2]*t,Y+m[1]*s+m[3]*t],q=[C(a,c),C(b,c),C(b,d),C(a,d)];s+=`q ${o.hop<1?`/${pGS(P,o.hop,1)} gs `:''}${hx(o.halo)} rg ${q.map((z,i)=>nf(z[0])+' '+nf(z[1])+(i?' l':' m')).join(' ')} h f Q `}
 s+=`BT ${tf} ${hx(o.color||PC.t)} rg ${tm} <${hex}> Tj ET\n`;pg.ops.push(s);
 if(o.link)pg.links.push({x1:Math.min(X,X+r.w),y1:Y-r.size*.3,x2:Math.max(X,X+r.w),y2:Y+r.size*.95,url:o.link});return{...r,x:X}}
function pRect(pg,x,y,w,h,o={}){if(MIR())x=PW-x-w;const r=o.r||0;let p;if(r){const k=r*.5523;p=`${nf(x+r)} ${nf(y)} m ${nf(x+w-r)} ${nf(y)} l ${nf(x+w-r+k)} ${nf(y)} ${nf(x+w)} ${nf(y+r-k)} ${nf(x+w)} ${nf(y+r)} c ${nf(x+w)} ${nf(y+h-r)} l ${nf(x+w)} ${nf(y+h-r+k)} ${nf(x+w-r+k)} ${nf(y+h)} ${nf(x+w-r)} ${nf(y+h)} c ${nf(x+r)} ${nf(y+h)} l ${nf(x+r-k)} ${nf(y+h)} ${nf(x)} ${nf(y+h-r+k)} ${nf(x)} ${nf(y+h-r)} c ${nf(x)} ${nf(y+r)} l ${nf(x)} ${nf(y+r-k)} ${nf(x+r-k)} ${nf(y)} ${nf(x+r)} ${nf(y)} c h`}else p=`${nf(x)} ${nf(y)} ${nf(w)} ${nf(h)} re`;
 pg.ops.push(`q ${o.fill?hx(o.fill)+' rg ':''}${o.stroke?hx(o.stroke)+' RG '+nf(o.lw||.8)+' w ':''}${o.dash?'['+o.dash.join(' ')+'] 0 d ':''}${p} ${o.fill&&o.stroke?'B':o.fill?'f':'S'} Q\n`)}
const pLine=(pg,x1,y1,x2,y2,c,w=.8)=>(MIR()&&(x1=PW-x1,x2=PW-x2),pg.ops).push(`q ${hx(c)} RG ${nf(w)} w ${nf(x1)} ${nf(y1)} m ${nf(x2)} ${nf(y2)} l S Q\n`);
function pGS(P,ca,CA){const k=nf(ca)+'_'+nf(CA);if(!P.gs.has(k))P.gs.set(k,'G'+P.gs.size);return P.gs.get(k)}
/* ---- SVG (DOM) → vector PDF ---- */
const mMul=(A,B)=>[A[0]*B[0]+A[2]*B[1],A[1]*B[0]+A[3]*B[1],A[0]*B[2]+A[2]*B[3],A[1]*B[2]+A[3]*B[3],A[0]*B[4]+A[2]*B[5]+A[4],A[1]*B[4]+A[3]*B[5]+A[5]];
const mAp=(M,x,y)=>[M[0]*x+M[2]*y+M[4],M[1]*x+M[3]*y+M[5]];
const mOf=m=>m?[m.a,m.b,m.c,m.d,m.e,m.f]:[1,0,0,1,0,0];
/* brand palette for diagrams (PDF04): wood → gold + hatching, sponge → green, others neutral */
/* decision of 10/12 (sheet colours): foam #A8C3B6, cushions #F4F7F5, wood #F2E8D5 flat with no coloured outline, box #C9AE86,
arms #6E7B78, back #E3CFA6, measuring lines and text black */
const PMAP={'#8b6b4a':'#F2E8D5','#4a3520':'#ffffff','#6b4a2b':'#000000','#5a6fd6':'#A8C3B6','#3e4fb8':'#000000','#d9603b':'#000000','#16203a':'#000000','#262b3d':'#6E7B78','#c9a46a':'#E3CFA6','#e39b5b':'#D9B98A','#b9a27a':'#d1af82','#e6dfcc':'#efe4cf','#9fb3c8':'#9dbdb8','#5d6680':'#5c6b69','#1f2d96':'#000000','#7a6a50':'#6f5a35','#0a4040':'#3E5C55'};
/* wood and back outlines become a thin white gap (pieces stay apart, no coloured frame) */
const WOODLINE={'#4a3520':1,'#6b4a2b':1};
const rgbHex=s=>{const m=String(s).match(/rgba?\(([^)]+)\)/);if(!m)return null;const p=m[1].split(/[ ,/]+/).filter(Boolean).map(Number);if(p.length>3&&p[3]===0)return null;return'#'+p.slice(0,3).map(v=>Math.round(v).toString(16).padStart(2,'0')).join('')};
function svgPath(d){const tk=String(d).match(/[a-zA-Z]|-?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?/gi)||[];let i=0,cmd='',x=0,y=0,sx=0,sy=0,cx=0,cy=0,pc='';const S=[],N=()=>+tk[i++];
 const arc=(x1,y1,rx,ry,ph,fa,fs,x2,y2)=>{if(!rx||!ry){S.push(['L',x2,y2]);return}rx=Math.abs(rx);ry=Math.abs(ry);const r=ph*Math.PI/180,co=Math.cos(r),si=Math.sin(r),dx=(x1-x2)/2,dy=(y1-y2)/2,xp=co*dx+si*dy,yp=-si*dx+co*dy;let L=xp*xp/(rx*rx)+yp*yp/(ry*ry);if(L>1){rx*=Math.sqrt(L);ry*=Math.sqrt(L)}
  const sg=fa===fs?-1:1,num=rx*rx*ry*ry-rx*rx*yp*yp-ry*ry*xp*xp,c0=sg*Math.sqrt(Math.max(0,num/(rx*rx*yp*yp+ry*ry*xp*xp))),cxp=c0*rx*yp/ry,cyp=-c0*ry*xp/rx,ccx=co*cxp-si*cyp+(x1+x2)/2,ccy=si*cxp+co*cyp+(y1+y2)/2;
  const an=(ux,uy,vx,vy)=>{const a=Math.atan2(ux*vy-uy*vx,ux*vx+uy*vy);return a};let t1=an(1,0,(xp-cxp)/rx,(yp-cyp)/ry),dt=an((xp-cxp)/rx,(yp-cyp)/ry,(-xp-cxp)/rx,(-yp-cyp)/ry);if(!fs&&dt>0)dt-=2*Math.PI;if(fs&&dt<0)dt+=2*Math.PI;
  const n=Math.ceil(Math.abs(dt)/(Math.PI/2)),h=dt/n,k=4/3*Math.tan(h/4),P=t=>[ccx+rx*Math.cos(t)*co-ry*Math.sin(t)*si,ccy+rx*Math.cos(t)*si+ry*Math.sin(t)*co],D=t=>[-rx*Math.sin(t)*co-ry*Math.cos(t)*si,-rx*Math.sin(t)*si+ry*Math.cos(t)*co];
  for(let j=0;j<n;j++){const a=t1+j*h,b=a+h,p1=P(a),p2=P(b),d1=D(a),d2=D(b);S.push(['C',p1[0]+k*d1[0],p1[1]+k*d1[1],p2[0]-k*d2[0],p2[1]-k*d2[1],p2[0],p2[1]])}};
 while(i<tk.length){if(/[a-z]/i.test(tk[i]))cmd=tk[i++];const rel=cmd===cmd.toLowerCase(),C=cmd.toUpperCase(),ox=rel?x:0,oy=rel?y:0;
  if(C==='M'){x=ox+N();y=oy+N();sx=x;sy=y;S.push(['M',x,y]);cmd=rel?'l':'L'}
  else if(C==='L'){x=ox+N();y=oy+N();S.push(['L',x,y])}
  else if(C==='H'){x=(rel?x:0)+N();S.push(['L',x,y])}else if(C==='V'){y=(rel?y:0)+N();S.push(['L',x,y])}
  else if(C==='C'){const a=[ox+N(),oy+N(),ox+N(),oy+N(),ox+N(),oy+N()];S.push(['C',...a]);cx=a[2];cy=a[3];x=a[4];y=a[5]}
  else if(C==='S'){const r1=/[CS]/.test(pc)?[2*x-cx,2*y-cy]:[x,y],a=[ox+N(),oy+N(),ox+N(),oy+N()];S.push(['C',r1[0],r1[1],...a]);cx=a[0];cy=a[1];x=a[2];y=a[3]}
  else if(C==='Q'||C==='T'){let q1;if(C==='Q')q1=[ox+N(),oy+N()];else q1=/[QT]/.test(pc)?[2*x-cx,2*y-cy]:[x,y];const e=[ox+N(),oy+N()];S.push(['C',x+2/3*(q1[0]-x),y+2/3*(q1[1]-y),e[0]+2/3*(q1[0]-e[0]),e[1]+2/3*(q1[1]-e[1]),e[0],e[1]]);cx=q1[0];cy=q1[1];x=e[0];y=e[1]}
  else if(C==='A'){const rx=N(),ry=N(),ph=N(),fa=N(),fs=N(),ex=ox+N(),ey=oy+N();arc(x,y,rx,ry,ph,fa,fs,ex,ey);x=ex;y=ey}
  else if(C==='Z'){S.push(['Z']);x=sx;y=sy}else{i++;continue}pc=C}
 return S}
function svgSegs(el){const t=el.tagName.toLowerCase(),A=k=>parseFloat(el.getAttribute(k))||0;
 if(t==='path')return svgPath(el.getAttribute('d'));
 if(t==='line')return[['M',A('x1'),A('y1')],['L',A('x2'),A('y2')]];
 if(t==='polygon'||t==='polyline'){const n=(el.getAttribute('points')||'').trim().split(/[\s,]+/).map(Number),S=[];for(let i=0;i+1<n.length;i+=2)S.push([i?'L':'M',n[i],n[i+1]]);if(t==='polygon')S.push(['Z']);return S}
 if(t==='rect'){const x=A('x'),y=A('y'),w=A('width'),h=A('height');return[['M',x,y],['L',x+w,y],['L',x+w,y+h],['L',x,y+h],['Z']]}
 if(t==='circle'||t==='ellipse'){const cx=A('cx'),cy=A('cy'),rx=t==='circle'?A('r'):A('rx'),ry=t==='circle'?A('r'):A('ry'),k=.5523;return[['M',cx+rx,cy],['C',cx+rx,cy+k*ry,cx+k*rx,cy+ry,cx,cy+ry],['C',cx-k*rx,cy+ry,cx-rx,cy+k*ry,cx-rx,cy],['C',cx-rx,cy-k*ry,cx-k*rx,cy-ry,cx,cy-ry],['C',cx+k*rx,cy-ry,cx+rx,cy-k*ry,cx+rx,cy],['Z']]}
 return null}
const segOps=(S,M)=>S.map(s=>s[0]==='Z'?'h':s[0]==='C'?[0,2,4].map(j=>mAp(M,s[j+1],s[j+2]).map(nf).join(' ')).join(' ')+' c':mAp(M,s[1],s[2]).map(nf).join(' ')+(s[0]==='M'?' m':' l')).join(' ');
function segEnds(S){const pts=[];S.forEach(s=>{if(s[0]==='M'||s[0]==='L')pts.push([s[1],s[2]]);else if(s[0]==='C')pts.push([s[1],s[2]],[s[3],s[4]],[s[5],s[6]])});if(pts.length<2)return null;
 let a=1;while(a<pts.length-1&&pts[a][0]===pts[0][0]&&pts[a][1]===pts[0][1])a++;let b=pts.length-2;while(b>0&&pts[b][0]===pts[pts.length-1][0]&&pts[b][1]===pts[pts.length-1][1])b--;
 return{s:pts[0],sd:[pts[a][0]-pts[0][0],pts[a][1]-pts[0][1]],e:pts[pts.length-1],ed:[pts[pts.length-1][0]-pts[b][0],pts[pts.length-1][1]-pts[b][1]]}}
function hatch(pg,S,M,col,cross,sp0){if(MIR())M=mMul([-1,0,0,1,PW,0],M);const P=[];S.forEach(s=>{if(s[0]!=='Z')for(let j=1;j<s.length;j+=2)P.push(mAp(M,s[j],s[j+1]))});const xs=P.map(p=>p[0]),ys=P.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),sp=sp0||4.2;
 let l='';if(cross==='h'){for(let c=y0+sp/2;c<y1;c+=sp)l+=`${nf(x0)} ${nf(c)} m ${nf(x1)} ${nf(c)} l `}else for(let c=x0-(y1-y0);c<x1;c+=sp)l+=`${nf(c)} ${nf(y0)} m ${nf(c+(y1-y0))} ${nf(y1)} l `;if(cross===true)for(let c=x0;c<x1+(y1-y0);c+=sp)l+=`${nf(c)} ${nf(y0)} m ${nf(c-(y1-y0))} ${nf(y1)} l `;
 pg.ops.push(`q ${segOps(S,M)} W n ${hx(col)} RG .55 w ${l}S Q\n`)}
function svgCrop(svg,pad=8){const R=svg.getBoundingClientRect();let a=1e9,b=1e9,c=-1e9,d=-1e9;svg.querySelectorAll('path,rect,line,polygon,polyline,circle,ellipse,text').forEach(e=>{const r=e.getBoundingClientRect();if(!r.width&&!r.height)return;a=Math.min(a,r.left-R.left);b=Math.min(b,r.top-R.top);c=Math.max(c,r.right-R.left);d=Math.max(d,r.bottom-R.top)});return c>a?{x:a-pad,y:b-pad,w:c-a+2*pad,h:d-b+2*pad}:null}
function svgDraw(P,pg,svg,bx,by,bw,bh,cr){if(MIR())bx=PW-bx-bw;PMIR_OFF++;const col=svg.dataset&&svg.dataset.color==='1';if(col)PCOLOR++;try{return svgDraw0(P,pg,svg,bx,by,bw,bh,cr)}finally{PMIR_OFF--;if(col)PCOLOR--}}
/* decision of 18/12 (model «خطوط تقنية», all the sheet plans): black lines on white, no colour fills.
   Materials: light pieces (wood, foam, back, cushions) white with a black outline; dark/earthy pieces (box, arm, corner box) hatched;
   fabrics A diagonal lines, B cross, C white; dark labels black; strong signal colours (red, orange) kept. Marked by data-tech on the plan. */
/* decision of 18/12 (double lines): foam has the wood's size, so plans draw one line — foam left out of the wood plans,
   wood a thin grey line in the foam plan, back a grey fill with no outline */
/* decision of 18/12: each sheet page has its own line and fill for each piece, chosen by the manager on the interactive model.
   [line, colour, fill]; 0 = the piece is not drawn on that page. Pages without an entry keep the general technical rules below. */
const TECH_LW={thin:.6,norm:1.1,thick:2,dash:1.1,dot:1.2},TECH_DA={dash:'5 3',dot:'1 2.4'},TECH_COL={k:'#111111',g:'#777777',l:'#B5B5B5'},TECH_FILL={w:'#FFFFFF',lg:'#E4E4E4',dg:'#9A9A9A',k:'#111111'};
const TECH_PAGE={
 plan:{wood:['norm','k','w'],foam:0,back:['thin','k','dg'],box:['thin','k','k'],arm:['norm','k','k'],decor:['norm','k','lg'],dim:['thin','k','k']},
 inner:{wood:['norm','k','w'],foam:['norm','k','w'],corner:['norm','k','none'],dim:['thin','k','none']},
 /* 18/12: the foam page shows the cushions' division on the foam (thin lines), the corner cushion of a pass corner and the corner foam */
 mat:{wood:['thin','l','w'],foam:['norm','k','w'],back:0,/* 18/12: no back on the foam page */box:['thin','k','k'],arm:['norm','k','k'],decor:['thin','k','lg'],cushion:['thin','k','none'],dim:['thin','k','none']},
 bpieces:{wood:['norm','k','w'],foam:0,back:['thick','k','dg'],box:['norm','k','k'],arm:['norm','k','k'],decor:['norm','k','lg'],dim:['thin','k','none']},
 armsmap:{wood:['norm','k','w'],foam:0,back:['thin','k','lg'],box:['norm','k','k'],arm:['norm','k','k'],decor:['norm','k','lg'],cushion:['none','k','none']},
 /* 18/12: the corner cards (triangle corner, pass corner): black box, white wood and foam, no colours */
 crn:{wood:['norm','k','w'],foam:['norm','k','w'],box:['norm','k','k'],dim:['thin','k','none']},
 cush:{wood:['none','l','none'],box:['norm','k','k'],cushion:['norm','k','w'],fabA:['norm','k','diag'],fabB:['norm','k','cross'],/* 20/12: the second accessory — level lines, on trial */fabD:['norm','k','level'],fabC:['norm','k','lg'],dim:['thin','k','k']}};
function techRole(el,pm){const t=el.tagName.toLowerCase(),f=(el.getAttribute('fill')||'').toLowerCase(),s=(el.getAttribute('stroke')||'').toLowerCase(),closed=!/^(line|polyline)$/.test(t);
 if(el.dataset&&el.dataset.crn)return pm==='mat'?'foam':'corner';if(f==='#9fe1cb')return'decor';if(f==='#fac775')return'arm';
 if(f==='#8b6b4a')return'wood';if(f==='#5a6fd6'||(!f&&s==='#5a6fd6'))return'foam';if(f==='#c9a46a')return'back';if(closed&&(f==='#6b4a2b'||f==='#c9ae86'))return'box';if(f==='#262b3d')return'arm';
 if(f==='#fbf7ee')return'decor';if(f==='#efe4cf'||f==='#faf6ee')return'corner';if(f==='#e3cfa7')return'fabA';if(f==='#a8c3b7')return'fabB';if(f==='#b9a3c5')return'fabD';if(f==='#f4f7f6')return'fabC';
 if(f==='#e0643a')return pm==='cush'?null:'cushion';if(f==='#ffffff'&&closed&&pm!=='inner')return'cushion';if(f==='none'&&s==='#3e5c55')return'cushion';if(!closed||!f||f==='none')return'dim';return null}
const TECH_INK='#111111',TECH_FAB={'#e3cfa7':'A','#a8c3b7':'B','#b9a3c5':'D','#f4f7f6':'C'};
function techKind(c){c=String(c||'').toLowerCase();if(TECH_FAB[c])return'f'+TECH_FAB[c];const v=hx0(c).split(' ').map(Number),mx=Math.max(...v),mn=Math.min(...v),L=(mx+mn)/2,S=mx===mn?0:(mx-mn)/(1-Math.abs(2*L-1));
 if(L>.8&&L<.93&&S<.17)return'g';if(L>.68)return'w';if(S>.55)return'keep';if(L<.32||(L<.42&&S<.2))return'k';return'h'}
function svgDraw0(P,pg,svg,bx,by,bw,bh,cr){const TECH=svg.dataset&&svg.dataset.tech==='1';const W=parseFloat(svg.getAttribute('width'))||svg.clientWidth||360,H=parseFloat(svg.getAttribute('height'))||svg.clientHeight||290,C=cr||{x:0,y:0,w:W,h:H},s=Math.min(bw/C.w,bh/C.h),ox=bx+(bw-C.w*s)/2-C.x*s,oy=by-(bh-C.h*s)/2+C.y*s,OUT=[s,0,0,-s,ox,oy];
 const vb=svg.viewBox&&svg.viewBox.baseVal&&svg.viewBox.baseVal.width?svg.viewBox.baseVal:null,root=vb?mMul(OUT,[W/vb.width,0,0,H/vb.height,-vb.x*W/vb.width,-vb.y*H/vb.height]):OUT;
 const CTM=el=>{let m=[1,0,0,1,0,0],e=el;while(e&&e!==svg){const tl=e.transform&&e.transform.baseVal;if(tl&&tl.numberOfItems){const c=tl.consolidate();if(c)m=mMul(mOf(c.matrix),m)}e=e.parentNode}return mMul(root,m)};
 const sc=M=>Math.sqrt(Math.abs(M[0]*M[3]-M[1]*M[2]));
 const marker=(el,ref,pt,dir,M,sw,start)=>{const id=(ref.match(/#([^"')]+)/)||[])[1];const mk=id&&svg.querySelector('#'+CSS.escape(id));if(!mk)return;const v=mk.viewBox.baseVal,mw=parseFloat(mk.getAttribute('markerWidth'))||3,rx=parseFloat(mk.getAttribute('refX'))||0,ry=parseFloat(mk.getAttribute('refY'))||0,or=mk.getAttribute('orient')||'0';
  const d=[M[0]*dir[0]+M[2]*dir[1],M[1]*dir[0]+M[3]*dir[1]];let ang=or==='auto'||or==='auto-start-reverse'?Math.atan2(d[1],d[0]):(-parseFloat(or)||0)*Math.PI/180;if(start&&or==='auto-start-reverse')ang+=Math.PI;
  const p=mAp(M,pt[0],pt[1]),k=sw*sc(M)*mw/((v&&v.width)||mw),co=Math.cos(ang),si=Math.sin(ang),fl=(M[0]*M[3]-M[1]*M[2])<0?-1:1,MK=mMul([co,si,-si,co,p[0],p[1]],[k,0,0,k*fl,-rx*k,-ry*k*fl]);
  mk.querySelectorAll('path,polygon,polyline,rect,circle,line').forEach(c=>{const S=svgSegs(c);if(!S)return;const f=c.getAttribute('fill')||'#000';let fc=PMAP[f.toLowerCase()]||f;if(svg.dataset&&svg.dataset.tech==='1'){const k=techKind(fc.startsWith('#')?fc:(rgbHex(getComputedStyle(c).fill)||'#000000'));fc=k==='keep'?fc:k==='w'||k==='g'?'#9A9A9A':TECH_INK}pg.ops.push(`q ${hx(fc)} rg ${segOps(S,MK)} f Q\n`)})};
 const walk=el=>{for(const c of el.children){const t=c.tagName.toLowerCase();if(['defs','marker','title','style','clippath','mask','pattern','lineargradient','radialgradient','metadata'].includes(t))continue;
  const cs=getComputedStyle(c);if(cs.display==='none'||cs.visibility==='hidden')continue;if(t==='g'||t==='svg'||t==='a'){walk(c);continue}
  const M=CTM(c),op=+cs.opacity||1;
  if(t==='text'){const txt=c.textContent.replace(/\s+/g,' ').trim();if(!txt)continue;const x=parseFloat(c.getAttribute('x'))||0,y=parseFloat(c.getAttribute('y'))||0,fs=parseFloat(cs.fontSize)||14,k=Math.hypot(M[0],M[1]),u=[M[0]/k,M[1]/k],up=[-u[1],u[0]],size=c.dataset&&c.dataset.pt?+c.dataset.pt:fs*k;
   let p=mAp(M,x,y);const db=cs.dominantBaseline||c.getAttribute('dominant-baseline')||'';if(/middle|central/.test(db))p=[p[0]-up[0]*.35*size,p[1]-up[1]*.35*size];
   const rtl=cs.direction==='rtl',an=cs.textAnchor||'start',al=an==='middle'?'c':(an==='end')!==rtl?'r':'l';let fill=rgbHex(cs.fill)||'#000000';const fo=(+cs.fillOpacity||1)*op;fill=PMAP[fill]||fill;if(TECH&&fill!=='#ffffff'&&(TECH_PAGE[svg.dataset.pm||'']||techKind(fill)!=='keep'))fill=TECH_INK;let thalo=null;if(TECH)thalo=fill==='#ffffff'?TECH_INK:'#ffffff';
   const st=rgbHex(cs.stroke),halo=thalo||(/stroke/.test(cs.paintOrder||'')&&st&&cs.stroke!=='none'?(PMAP[st]||st):(fill==='#ffffff'?((svg.dataset&&svg.dataset.halo)||PC.g):null)),hw=thalo?Math.min(1.6,size*.13):halo?(fill==='#ffffff'?1.8:Math.max(1.2,(parseFloat(cs.strokeWidth)||1)*k*.5)):0,hop=fill==='#ffffff'?.85:1;
   if(fo<1)pg.ops.push(`q /${pGS(P,fo,1)} gs\n`);const bo=(parseInt(cs.fontWeight)||400)>=600;
   /* decision of 10/12: in the sheet plans the unit «cm» is written at half the size of the number */
   if(c.dataset&&c.dataset.unit&&/\scm$/.test(txt)){const n=txt.replace(/\s*cm$/,'').trim(),s2=size/2,w1=tW(n,bo,size),gp=size*.14,w2=tW('cm',bo,s2),tot=w1+gp+w2,off=al==='c'?-tot/2:al==='r'?-tot:0,sx=p[0]+u[0]*off,sy=p[1]+u[1]*off;
    pText(P,pg,n,sx,sy,{size,bold:bo,color:fill,align:'l',rtl:false,mat:[u[0],u[1],up[0],up[1]],halo,hw,hop});pText(P,pg,'cm',sx+u[0]*(w1+gp),sy+u[1]*(w1+gp),{size:s2,bold:bo,color:fill,align:'l',rtl:false,mat:[u[0],u[1],up[0],up[1]],halo,hw:hw/2,hop});
    /* decision of 10/12: a small word («قياس الخشب» / «قياس الجدار») next to the number, on the side away from the plan */
    if(c.dataset.word){const ws=+c.dataset.ws||1,wz=8.5,dd=ws>0?size*.95:-(wz*1.15),cx=p[0]+up[0]*dd,cy=p[1]+up[1]*dd;pText(P,pg,c.dataset.word,cx,cy,{size:wz,bold:true,color:fill,align:'c',mat:[u[0],u[1],up[0],up[1]],halo,hw:Math.min(hw,1.5),hop})}}
   else pText(P,pg,txt,p[0],p[1],{size,bold:bo,color:fill,align:al,rtl,mat:[u[0],u[1],up[0],up[1]],halo,hw,hop});if(fo<1)pg.ops.push('Q\n');continue}
  const S=svgSegs(c);if(!S||!S.length)continue;const fillRaw=cs.fill&&cs.fill!=='none'?rgbHex(cs.fill):null,strokeRaw=cs.stroke&&cs.stroke!=='none'?rgbHex(cs.stroke):null,fo=(+cs.fillOpacity)*op,so=(+cs.strokeOpacity)*op,sw=c.dataset&&c.dataset.ptw?+c.dataset.ptw/sc(M):(parseFloat(cs.strokeWidth)||1);
  const closed=!/^(line|polyline)$/.test(t),isWood=fillRaw==='#8b6b4a',isBox=fillRaw==='#6b4a2b',fill=fillRaw&&(isWood?'#F2E8D5':isBox?'#C9AE86':fillRaw==='#ffffff'&&closed?'#F4F7F5':(PMAP[fillRaw]||fillRaw)),stroke=strokeRaw&&(closed&&WOODLINE[strokeRaw]?'#ffffff':(PMAP[strokeRaw]||strokeRaw));
  if(TECH){const pm=svg.dataset.pm||'',PS=TECH_PAGE[pm];
   if(PS){const r=techRole(c,pm);
    if(!r){const fr=(c.getAttribute('fill')||'').toLowerCase();if(['#d9603b','#9fe1cb','#fac775','#e0643a'].includes(fr)){if(fill&&closed)pg.ops.push(`q ${hx(fill)} rg ${segOps(S,M)} f Q\n`);if(stroke)pg.ops.push(`q ${hx(stroke)} RG ${nf(sw*sc(M))} w ${segOps(S,M)} S Q\n`);continue}
     if(fill&&closed&&fo>=.3)pg.ops.push(`q ${hx(techKind(fill)==='k'||techKind(fill)==='h'?TECH_INK:'#ffffff')} rg ${segOps(S,M)} f Q\n`);if(stroke)pg.ops.push(`q ${hx(TECH_INK)} RG ${nf(sw*sc(M))} w ${segOps(S,M)} S Q\n`);continue}
    const st=PS[r];if(st===0)continue;const[ln,co,fi]=st||['norm','k','w'],col=TECH_COL[co];
    if(r==='dim'){if(fill&&closed&&fi!=='none')pg.ops.push(`q ${hx(fi==='k'?col:TECH_FILL[fi]||col)} rg ${segOps(S,M)} f Q\n`);if(stroke&&ln!=='none'){const da=cs.strokeDasharray&&cs.strokeDasharray!=='none'?'['+cs.strokeDasharray.split(/[ ,]+/).map(v=>nf(parseFloat(v)*sc(M))).join(' ')+'] 0 d ':'';pg.ops.push(`q ${hx(col)} RG ${nf(sw*sc(M))} w ${da}${segOps(S,M)} S Q\n`)}
     const ms=c.getAttribute('marker-start')||(cs.markerStart!=='none'&&cs.markerStart),me=c.getAttribute('marker-end')||(cs.markerEnd!=='none'&&cs.markerEnd);if(ms||me){const E=segEnds(S);if(E){if(ms)marker(c,ms,E.s,E.sd,M,sw,true);if(me)marker(c,me,E.e,E.ed,M,sw,false)}}continue}
    if(closed&&fi!=='none'&&(c.getAttribute('fill')||'').toLowerCase()!=='none'){if(TECH_FILL[fi])pg.ops.push(`q ${hx(TECH_FILL[fi])} rg ${segOps(S,M)} f Q\n`);else{pg.ops.push(`q 1 1 1 rg ${segOps(S,M)} f Q\n`);hatch(pg,S,M,TECH_INK,fi==='level'?'h':fi==='cross',fi==='cross'?7:fi==='diag2'?2.4:4.6)}}
    if(ln!=='none')pg.ops.push(`q ${hx(col)} RG ${TECH_LW[ln]} w ${TECH_DA[ln]?'['+TECH_DA[ln]+'] 0 d ':''}1 j ${segOps(S,M)} S Q\n`);
    continue}
   const kf=fill&&closed?techKind(fillRaw&&TECH_FAB[fillRaw]?fillRaw:fill):null,ks=stroke?techKind(stroke):null,lw=Math.max(.5,Math.min(1.4,sw*sc(M)));
   if(kf==='keep'){pg.ops.push(`q ${fo<1?`/${pGS(P,fo,1)} gs `:''}${hx(fill)} rg ${segOps(S,M)} f Q\n`)}
   else if(kf==='k'&&fo>=.5)pg.ops.push(`q ${hx(TECH_INK)} rg ${segOps(S,M)} f Q\n`);
   else if(kf==='g')pg.ops.push(`q ${hx('#ECECEC')} rg ${segOps(S,M)} f Q\n`);
   else if(kf){pg.ops.push(`q 1 1 1 rg ${segOps(S,M)} f Q\n`);if(kf==='h'||kf==='fA')hatch(pg,S,M,TECH_INK,false,4.6);else if(kf==='fB')hatch(pg,S,M,TECH_INK,true,7);else if(kf==='fD')hatch(pg,S,M,TECH_INK,'h',4.6)}
   const da=cs.strokeDasharray&&cs.strokeDasharray!=='none'?'['+cs.strokeDasharray.split(/[ ,]+/).map(v=>nf(parseFloat(v)*sc(M))).join(' ')+'] 0 d ':'';
   if(stroke&&!(closed&&kf==='k')){const col=ks==='keep'?stroke:ks==='w'||ks==='g'?'#9A9A9A':TECH_INK,w2=closed&&WOODLINE[strokeRaw]?.6:sw*sc(M);pg.ops.push(`q ${hx(col)} RG ${nf(w2)} w ${da}${cs.strokeLinecap==='round'?'1 J ':''}${cs.strokeLinejoin==='round'?'1 j ':''}${segOps(S,M)} S Q\n`)}
   else if(kf&&kf!=='k'&&kf!=='keep'&&fo>=.3)pg.ops.push(`q ${hx(TECH_INK)} RG .6 w ${segOps(S,M)} S Q\n`);
   const ms=c.getAttribute('marker-start')||(cs.markerStart!=='none'&&cs.markerStart),me=c.getAttribute('marker-end')||(cs.markerEnd!=='none'&&cs.markerEnd);if(ms||me){const E=segEnds(S);if(E){if(ms)marker(c,ms,E.s,E.sd,M,sw,true);if(me)marker(c,me,E.e,E.ed,M,sw,false)}}
   continue}
  if(fill&&closed){const fw=isWood&&fo>=.5?1:fo,g=fw<1?`/${pGS(P,fw,1)} gs `:'';pg.ops.push(`q ${g}${hx(fill)} rg ${segOps(S,M)} f Q\n`)}
  if(stroke){const da=cs.strokeDasharray&&cs.strokeDasharray!=='none'?'['+cs.strokeDasharray.split(/[ ,]+/).map(v=>nf(parseFloat(v)*sc(M))).join(' ')+'] 0 d ':'',g=so<1?`/${pGS(P,1,so)} gs `:'';
   pg.ops.push(`q ${g}${hx(stroke)} RG ${nf(sw*sc(M))} w ${da}${cs.strokeLinecap==='round'?'1 J ':''}${cs.strokeLinejoin==='round'?'1 j ':''}${segOps(S,M)} S Q\n`)}
  const ms=cs.markerStart&&cs.markerStart!=='none'?cs.markerStart:c.getAttribute('marker-start'),me=cs.markerEnd&&cs.markerEnd!=='none'?cs.markerEnd:c.getAttribute('marker-end');
  if(ms||me){const E=segEnds(S);if(E){if(ms)marker(c,ms,E.s,E.sd,M,sw,true);if(me)marker(c,me,E.e,E.ed,M,sw,false)}}}};
 walk(svg)}
/* mount an SVG string/element offscreen so styles & transforms resolve like in the app (rtl, light colours) */
function svgMount(fill){const box=document.createElement('div');box.dir='rtl';box.style.cssText='position:absolute;left:0;top:0;direction:rtl;color:#16203a;--soft:#ffffff;--line:#dde1ee;--bad:#b3261e;--pri:#0A4040';$('#pdfwork').appendChild(box);const sv=fill(box);return{sv,done:()=>box.remove()}}
/* decision of 10/12: text and measuring lines in the sheet plans have fixed sizes on paper (pt), whatever the plan's scale */
const PLAN_PT={d:15.5,c:12.5,l:1.2};
function planSvgEl(it,mode,items){return svgMount(box=>{box.__items=items;const W=360,H=290,sv=document.createElementNS('http://www.w3.org/2000/svg','svg');sv.dataset.fixpt=JSON.stringify(PLAN_PT);sv.dataset.tech='1';sv.setAttribute('width',W);sv.setAttribute('height',H);sv.style.cssText=`width:${W}px;height:${H}px;display:block`;sv.dataset.pm=mode;if(mode==='plan'){sv.dataset.noside='1'}if(mode==='bpieces'){mode='back';sv.dataset.bpieces='1'}if(mode==='armsmap'){mode='plan';sv.dataset.bare='1';sv.__items=box.__items||[]}box.appendChild(sv);drawPlan(sv,it,null,mode);return sv})}
function strSvgEl(s,tech,pm){return svgMount(box=>{box.innerHTML=s;const sv=box.querySelector('svg');if(sv&&tech){sv.dataset.tech='1';if(pm)sv.dataset.pm=pm}return sv})}
/* 18/12: a plan drawn in the technical style (see TECH_INK) */
const planStrEl=(s,pm)=>strSvgEl(s,true,pm);
