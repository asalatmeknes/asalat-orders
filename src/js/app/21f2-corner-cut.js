/* ======================================================================
   The cover of a corner foam (01/01, his rules, worked out with him on the interactive model).
   أ (the top) and ب (the front) are one piece, with an extra that opens like أ to be tucked under: the seat depth + the front + the extra + one seam = 120
   (without a box the top reaches the wall corner, so the piece is as much longer as its top is). Its head looks to the back, like the cushion.
   What passes the width of the cloth is added on the two sides as small triangles. ج and د (the ends, against the seats) come out of the waste beside ب:
   whole when they fit, else each one patched from two pieces; the cloth is made longer only when the waste cannot give them.
   The back is one plain strip, folded at the corners, with a seam only at its two ends.
   ====================================================================== */
const ccR2=Math.SQRT2,
 ccClip=(P,x,right)=>{const O=[];P.forEach((a,i)=>{const b=P[(i+1)%P.length],A=right?a[0]>=x:a[0]<=x,B=right?b[0]>=x:b[0]<=x;if(A)O.push(a);if(A!==B)O.push([x,a[1]+(x-a[0])*(b[1]-a[1])/(b[0]-a[0])])});return O},
 ccBB=P=>P.bb||(P.bb=[0,1].map(k=>[Math.min(...P.map(q=>q[k])),Math.max(...P.map(q=>q[k]))])),
 ccHit=(A,B)=>{const a=ccBB(A),b=ccBB(B);if([0,1].some(k=>a[k][1]<=b[k][0]+.05||b[k][1]<=a[k][0]+.05))return false;for(const P of[A,B])for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],n=[q[1]-p[1],p[0]-q[0]],l=Math.hypot(...n);if(l<1e-6)continue;const f=Z=>Z.map(z=>(z[0]*n[0]+z[1]*n[1])/l),u=f(A),v=f(B);if(Math.max(...u)<=Math.min(...v)+.05||Math.max(...v)<=Math.min(...u)+.05)return false}return true},
 ccBox=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],CC_M=new Map();
/* a = corner size, D = seat depth, H = foam height, W = cloth width; the axis runs from the back (0) to the front, the piece is the same on both sides of it */
function ccPlan(tri,a,D,H,W){const key=[tri,a,D,H,W].join();if(CC_M.has(key))return CC_M.get(key);const sm=CD_SA,c=a+D-D*ccR2,s=tri?c*ccR2/2:0,wd=a*ccR2/2,off=tri?c/ccR2:0,wy=a/ccR2-off,yf=(a+D)/ccR2-off,f=(a-D)/ccR2,x=Math.max(0,120-D-H-sm),fl=Math.min(x,Math.max(0,W/2-H-3.6*sm-f-.4)),yb=yf+H,ye=yb+x;
 const N=[...(tri?[[-s,0],[s,0]]:[[0,0]]),[wd,wy],[f,yf],[f,yb],...(x>.5?[[f+fl,ye],[-f-fl,ye],[-f,yb]]:[[-f,yb]]),[-f,yf],[-wd,wy]],n=N.length,
  E=N.map((p,i)=>{const q=N[(i+1)%n],l=Math.hypot(q[0]-p[0],q[1]-p[1])||1,end=Math.abs(p[1]-(x>.5?ye:yb))<.01&&Math.abs(q[1]-p[1])<.01;return{n:[(q[1]-p[1])/l,-(q[0]-p[0])/l],o:end?0:sm}}),
  C=N.map((p,i)=>{const A=E[(i+n-1)%n],B=E[i],d=A.n[0]*B.n[1]-A.n[1]*B.n[0];if(Math.abs(d)<1e-6)return[p[0]+B.n[0]*B.o,p[1]+B.n[1]*B.o];const u=A.n[0]*p[0]+A.n[1]*p[1]+A.o,v=B.n[0]*p[0]+B.n[1]*p[1]+B.o;return[(u*B.n[1]-v*A.n[1])/d,(A.n[0]*v-B.n[0]*u)/d]}),
  w=2*Math.max(...C.map(q=>q[0])),y0=Math.min(...C.map(q=>q[1])),L=Math.max(...C.map(q=>q[1]))-y0,h=W/2,ov=w>W+.01,M=ov?ccClip(ccClip(C,h,false),-h,true):C,t2=2*sm,tip=ov?ccClip(C,h-t2,true):null,hh=H+t2,
  rot=(P,dx,dy)=>P.map(q=>[q[1]+dx,dy-q[0]]),body=[q=>q[1]<=yf+1.5,q=>q[1]>=yf-1.5&&q[1]<=yb+1.5,q=>q[1]>=yb-1.5].map(g=>rot(M.filter(g),-y0,h)).filter(P=>P.length>2);
 let x9=wy-y0,m=L;const fr=(P,X)=>P.every(q=>q[1]>=-.05&&q[1]<=h+.05&&q[0]>=-.05&&q[0]<=m+.05)&&!X.some(b=>ccHit(b,P)),
  find=(ww,dh,X)=>{for(let y=0;y+dh<=h;y+=1)for(let u=x9;u+ww<=m;u+=1){const P=ccBox(u,y,ww,dh);if(fr(P,X))return P}return null},
  tipAt=X=>{if(!tip)return[];const ty=Math.min(...tip.map(q=>q[1])),tx=Math.max(...tip.map(q=>q[0])),td=tx-Math.min(...tip.map(q=>q[0]));for(let u=x9+1;u<m;u+=1)for(let y=0;y+td<=h;y+=1){const P=rot(tip,u-ty,y+tx);if(fr(P,X))return P}return null},
  solve=lo=>{let left=6;for(let l=D;l>=lo-.01&&left;l-=1){const cu=l+t2;let P1=null;for(let u=m-cu;u>=Math.max(0,m-cu-8);u-=.5){const P=ccBox(u,0,cu,hh);if(fr(P,body)){P1=P;break}}if(!P1)continue;left--;const X=[...body,P1],r=D-l;let P2=null;if(r>.1){P2=find(r+t2,hh,X)||find(hh,r+t2,X);if(!P2)continue;X.push(P2)}const T=tipAt(X);if(T)return{l,P1,P2,T:T.length?T:null}}return null};
 let sol=null;for(const z of[wy-y0,0]){if(sol)break;x9=z;sol=!tip||tipAt(body)?solve(D/2):null}for(m=Math.ceil(L)+1;!sol&&m<600;m+=3)sol=solve(D);if(!sol)sol={l:D,P1:ccBox(L,0,D+t2,hh),P2:null,T:null};
 const mir=P=>P.map(q=>[q[0],W-q[1]]).reverse(),put=[['د',0],['ج',1]].flatMap(([k,i])=>[sol.P1,sol.P2].filter(Boolean).map((P,j)=>({k:k+(sol.P2?j+1:''),P:i?mir(P):P}))),T=sol.T?[sol.T,mir(sol.T)]:[],len=Math.max(L,...[...put.map(q=>q.P),...T].flatMap(P=>P.map(q=>q[0]))),
  R={tri,a,D,H,W,sm,s,wd,wy,yf,f,x,fl,yb,ye,N,C,w,L,ov,cut:h-sm,l:sol.l,put,T,len,body:rot(M,-y0,h),tw:ov?[(w-W)/2+t2,Math.max(...tip.map(q=>q[1]))-Math.min(...tip.map(q=>q[1]))]:null,back:tri?[(a-c),c*ccR2,(a-c)]:[a,a]};CC_M.set(key,R);return R}
const ccOf=(it,c)=>cdGroups(it,c).length?cdCorners(it).filter(z=>(z.type==='tri'||z.type==='cushion')&&z.a>0&&z.a>(num(it.depth)||75)):[],ccList=(it,c)=>ccOf(it,c).map(z=>({z,f:z.f,p:ccPlan(z.type==='tri',z.a,num(it.depth)||75,num(it.height)||27,cdFW(it,z.f))}));
/* the pieces: `set` = the whole layout of a corner, one block of the cloth; `in` = a piece of that block, listed for the cutter but not laid again */
/* fo: only which fabrics are used (asked by the pages, without working out the layout) */
function ccPieces(it,c,fo){if(fo)return ccOf(it,c).map(z=>({f:z.f}));return ccList(it,c).flatMap(({f,p})=>{const t=2*CD_SA,h=p.H+t,I=(name,cut,hh)=>({f,name,cut,h:hh,in:1}),two=n=>[n,{...n}],O=[{f,name:'رسمة الزاوية',cut:p.W,h:Math.ceil(p.len-.01),set:1},I('زاوية أ + ب',+cdR(Math.min(p.w,p.W)),+cdR(p.L))];
 O.push(...two(I('زاوية ج و د'+(p.l<p.D-.1?' (1)':''),p.l+t,h)));if(p.l<p.D-.1)O.push(...two(I('زاوية ج و د (2)',p.D-p.l+t,h)));if(p.ov)O.push(...two(I('زاوية مثلث',+cdR(p.tw[0]),+cdR(p.tw[1]))));O.push({f:'C',name:'ظهر الزاوية',cut:p.back.reduce((x,y)=>x+y,0)+t,h});return O})}
/* the hatch of a fabric inside any polygon (the PDF has no patterns) */
function ccHat(f,P,st){let g='';const dir=(u,v)=>{const D=P.map(q=>q[0]*u+q[1]*v),a=Math.min(...D),b=Math.max(...D);for(let t=a+st/2;t<b;t+=st){const X=[];P.forEach((q,i)=>{const r=P[(i+1)%P.length],d0=D[i]-t,d1=D[(i+1)%P.length]-t;if((d0<0)!==(d1<0)){const k=d0/(d0-d1);X.push([q[0]+(r[0]-q[0])*k,q[1]+(r[1]-q[1])*k])}});X.sort((p,q)=>(q[0]-p[0])*v-(q[1]-p[1])*u);for(let i=0;i+1<X.length;i+=2)g+=`<line x1="${X[i][0].toFixed(1)}" y1="${X[i][1].toFixed(1)}" x2="${X[i+1][0].toFixed(1)}" y2="${X[i+1][1].toFixed(1)}" stroke="#8a8a8a" stroke-width=".8"/>`}};
 const r=Math.SQRT1_2;if(f==='D')dir(0,1);else if(f!=='C'){dir(r,r);if(f==='B')dir(r,-r)}return g}
const ccCards=(it,c)=>{const G=new Map();ccList(it,c).forEach(x=>{const k=[x.z.type,x.z.a,x.f].join();G.has(k)?G.get(k).n++:G.set(k,{...x,n:1})});return[...G.values()]},CC_H=700;
/* its picture on the sheet: sewn, أ + ب with its sizes, then everything as it lies on the cloth, and the plain back */
function ccSVG(it,x,two){const W=700,p=x.p,f=x.f,ink='#111111',F=v=>v.toFixed(1),pt=P=>P.map(q=>F(q[0])+','+F(q[1])).join(' '),col=f==='C'?'#ffffff':'#fefefe',
  tx=(X,Y,t,z,o='')=>`<text x="${F(X)}" y="${F(Y)}" font-size="${F(z)}" font-weight="700" text-anchor="middle" fill="${ink}" ${o}>${t}</text>`,ln=(a,b,c,d,w,o='')=>`<line x1="${F(a)}" y1="${F(b)}" x2="${F(c)}" y2="${F(d)}" stroke="${ink}" stroke-width="${w}" ${o}/>`,
  dash=(a,b,c,d,w=1.1)=>{const l=Math.hypot(c-a,d-b),n=Math.max(1,Math.round(l/9)),g=[];for(let i=0;i<n;i++){const u=(i+.2)/n,v=(i+.8)/n;g.push(ln(a+(c-a)*u,b+(d-b)*u,a+(c-a)*v,b+(d-b)*v,w))}return g.join('')},
  disc=(X,Y,t,r=11)=>`<circle cx="${F(X)}" cy="${F(Y)}" r="${r}" fill="${ink}"/><text x="${F(X)}" y="${F(Y+r*.42)}" font-size="${F(t.length>1?r*.95:r*1.25)}" font-weight="700" text-anchor="middle" fill="#fefefe">${t}</text>`,
  ring=(X,Y,r)=>`<circle cx="${F(X)}" cy="${F(Y)}" r="${F(r)}" fill="none" stroke="${ink}" stroke-width="1.6"/>`,
  sh=(P,c1,w=1.5)=>`<polygon points="${pt(P)}" fill="${c1}" stroke="${ink}" stroke-width="${w}"/>`,
  hd=(a,b,y,t,z=13)=>ln(a,y,b,y,1)+ln(a,y-4,a,y+4,1)+ln(b,y-4,b,y+4,1)+tx((a+b)/2,y-4,t,z),vd=(X,a,b,t,z=13)=>ln(X,a,X,b,1)+ln(X-4,a,X+4,a,1)+ln(X-4,b,X+4,b,1)+`<text x="${F(X-5)}" y="${F((a+b)/2)}" font-size="${z}" font-weight="700" text-anchor="middle" fill="${ink}" transform="rotate(-90 ${F(X-5)} ${F((a+b)/2)})">${t}</text>`,
  flw=(X,Y,k,r)=>f==='C'?'':`<rect x="${F(X-13*k)}" y="${F(Y-13*k)}" width="${F(26*k)}" height="${F(26*k)}" fill="#fefefe"/>`+cdFlw(X,Y,k,r);
 let g=`<rect x="0" y="0" width="${W}" height="${CC_H}" fill="#fefefe" stroke="${ink}" stroke-width="1.6"/><rect x="0" y="0" width="${W}" height="36" fill="${ink}"/><text x="${W-190}" y="25" font-size="19" font-weight="700" text-anchor="middle" fill="#fefefe">${p.tri?'فرماجة ببوكس':'إسفنج زاوية'} ${cdR(p.a)} · ${cdFN(f,two)}</text><text x="70" y="25" font-size="19" font-weight="700" text-anchor="middle" fill="#fefefe">العدد ${x.n}</text>`;
 const half=P=>P.map(q=>[-q[0],q[1]]);
 /* sewn, seen from the room */
 {const k=Math.min(1.5,300/(2*p.wd)),q=.55*k,X0=530,Y0=p.tri?118:70,T=(u,v)=>[X0+u*k,Y0+v*q],top=p.N.filter(z=>z[1]<=p.yf+.01).map(z=>T(...z)),Hh=p.H*k,S=(s)=>{const A=T(s*p.f,p.yf),B=T(s*p.wd,p.wy);return[A,B,[B[0],B[1]+Hh],[A[0],A[1]+Hh]]};
  if(p.tri)g+=`<rect x="${F(X0-p.s*k)}" y="${F(Y0-58)}" width="${F(2*p.s*k)}" height="58" fill="#bdbdbd" stroke="${ink}" stroke-width="1.3"/>`+tx(X0,Y0-24,'بوكس',14);
  g+=sh(top,col)+ccHat(f,top,12);[1,-1].forEach(s=>{const P=S(s);g+=sh(P,'#dddddd');if(p.l<p.D-.1){const u=p.l/p.D,a=[P[0][0]+(P[1][0]-P[0][0])*u,P[0][1]+(P[1][1]-P[0][1])*u];g+=dash(a[0],a[1],a[0],a[1]+Hh,1.6)}g+=disc((P[0][0]+P[1][0])/2,(P[0][1]+P[1][1]+Hh)/2,s>0?'ج':'د');if(p.ov){const y=(p.wy);const A=T(s*p.cut,y-(p.wd-p.cut)),B=T(s*p.cut,y+(p.wd-p.cut));g+=dash(A[0],A[1],B[0],B[1],1.6)}});
  const fr=[T(-p.f,p.yf),T(p.f,p.yf)].concat([[T(p.f,p.yf)[0],T(p.f,p.yf)[1]+Hh],[T(-p.f,p.yf)[0],T(-p.f,p.yf)[1]+Hh]]);g+=sh(fr,col)+ccHat(f,fr,12)+disc(X0,fr[0][1]+Hh/2,'ب')+flw(X0,Y0+p.yf*q*.26,.95,0)+disc(X0,Y0+p.yf*q*.68,'أ',13)}
 /* أ + ب with its sizes */
 {const hgt=p.ye+p.sm,k=Math.min(236/(2*p.wd),238/hgt),X0=182,Y0=74,T=z=>[X0+z[0]*k,Y0+z[1]*k],C=p.C.map(T);g+=tx(X0,56,'أ + ب قطعة وحدة',14)+sh(C,col)+ccHat(f,C,12);const y=v=>Y0+v*k,wh=(X,Y,t,z=12)=>`<rect x="${F(X-t.length*z*.33-2)}" y="${F(Y-z*.85)}" width="${F(t.length*z*.66+4)}" height="${F(z*1.15)}" fill="#fefefe"/>`+tx(X,Y,t,z);
  g+=dash(X0-p.f*k,y(p.yf),X0+p.f*k,y(p.yf))+dash(X0-p.f*k,y(p.yb),X0+p.f*k,y(p.yb));if(p.ov)[1,-1].forEach(s=>{const d=p.wd-p.cut;g+=dash(X0+s*p.cut*k,y(p.wy-d),X0+s*p.cut*k,y(p.wy+d),1.6)+ring(X0+s*(p.wd-d/2)*k,y(p.wy),Math.max(8,d*k+5))});
  if(p.s)g+=wh(X0,y(0)+13,cdR(2*p.s));g+=ln(X0-p.wd*k,y(p.wy),X0+p.wd*k,y(p.wy),.7)+wh(X0+p.wd*k*.45,y(p.wy)+4,cdR(2*p.wd))+wh(X0,y(p.yf)-3,cdR(2*p.f),11)+disc(X0,y((p.wy+p.yf)/2),'أ',12)+disc(X0,y((p.yf+p.yb)/2)+1,'ب',10);
  if(p.x>5)g+=wh(X0,y((p.yb+p.ye)/2)+4,'الزيادة',11);const xr=X0+p.wd*k+22;g+=vd(xr,y(0),y(p.yf),cdR(p.yf),12)+vd(xr,y(p.yf),y(p.yb),cdR(p.H),12)+(p.x>5?vd(xr,y(p.yb),y(p.ye),cdR(p.x),12):'')+vd(X0-p.wd*k-14,y(-p.sm),y(p.ye),cdR(p.ye+p.sm),14)}
 /* on the cloth */
 {const by=640,k=Math.min(236/p.W,400/p.len),X0=52,Y0=372,T=z=>[X0+z[0]*k,Y0+z[1]*k];g+=ln(14,336,W-14,336,.6)+hd(X0,X0+p.len*k,Y0-8,cdR(Math.ceil(p.len-.01)),14)+vd(X0-12,Y0,Y0+p.W*k,cdR(p.W),14)+`<rect x="${X0}" y="${Y0}" width="${F(p.len*k)}" height="${F(p.W*k)}" fill="#D4D4D4" stroke="${ink}" stroke-width="1.2"/>`;
  const B=p.body.map(T);g+=sh(B,col)+ccHat(f,B,12)+flw(X0+p.wy*k+4,Y0+p.W*k*.3,1,1)+disc(X0+p.yf*.55*k,Y0+p.W*k/2,'أ',12)+disc(X0+(p.yf+p.H/2)*k,Y0+p.W*k/2,'ب',11);
  p.put.forEach(q=>{const P=q.P.map(T),b=ccBB(P);g+=sh(P,col)+ccHat(f,P,12)+disc((b[0][0]+b[0][1])/2,(b[1][0]+b[1][1])/2,q.k,11)});p.T.forEach(q=>{const P=q.map(T),b=ccBB(P);g+=sh(P,col)+ring((b[0][0]+b[0][1])/2,(b[1][0]+b[1][1])/2,Math.max(9,p.tw[1]*k*.62))});
  /* the list beside it */
  const t=2*p.sm,R=[['أ + ب',cdR(Math.min(p.w,p.W))+' × '+cdR(p.L),1]];if(p.l<p.D-.1)R.push(['ج1 و د1',cdR(p.l+t)+' × '+cdR(p.H+t),2],['ج2 و د2',cdR(p.D-p.l+t)+' × '+cdR(p.H+t),2]);else R.push(['ج و د',cdR(p.D+t)+' × '+cdR(p.H+t),2]);if(p.ov)R.push(['مثلث الجنب',cdR(p.tw[0])+' × '+cdR(p.tw[1]),2]);
  let y=Y0+8;const xs=[644,556,488];g+=tx(xs[0],y,'القطعة',12)+tx(xs[1],y,'القص',12)+tx(xs[2],y,'العدد',12)+ln(462,y+7,W-16,y+7,1);R.forEach(r=>{y+=27;g+=tx(xs[0],y,r[0],14)+tx(xs[1],y,r[1].replace(/ /g,'\u00a0'),14)+tx(xs[2],y,String(r[2]),14)+ln(462,y+8,W-16,y+8,.5)});
  /* the plain back */
  const bl=p.back.reduce((u,v)=>u+v,0),kb=Math.min(1.6,560/(bl+t));let X=92;g+=tx(W/2,by-7,'الظهر '+cdFN('C',two)+' · '+cdR(bl+t)+' × '+cdR(p.H+t)+' · يُطوى عند الخطوط',13)+`<rect x="${X}" y="${by}" width="${F((bl+t)*kb)}" height="${F(Math.min(46,(p.H+t)*kb))}" fill="#ffffff" stroke="${ink}" stroke-width="1.4"/>`;
  X+=p.sm*kb;p.back.forEach((v,i)=>{g+=tx(X+v*kb/2,by+28,cdR(v),14);X+=v*kb;if(i<p.back.length-1)g+=dash(X,by,X,by+Math.min(46,(p.H+t)*kb))});g+=tx(46,by+28,'مع د',13)+tx(Math.min(W-28,X+34),by+28,'مع ج',13)}
 return`<svg viewBox="0 0 ${W} ${CC_H}" width="${W}" height="${CC_H}">${g}</svg>`}
