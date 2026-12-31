/* decision of 11/12: cushions 78–90 cm; over 90 at an open end, a 28 cm side cushion; only if nothing fits, up to 100 with the side cushion */
const SIDEC=28,CUSH_MIN=78,CUSH_MAX=90,CUSH_X=100,CUSH_MIN2=75;
/* 18/12: a count is recorded with the foam length it was chosen for (cush.at); if that length changes, the count is dropped and asked again.
   A cushion under 75 or over 100 cm is refused: red card, listed in the missing items, asked before going on (old orders without «at» keep their count). */
const cushLenOf=(it,k)=>{const c=calc(it);for(const s of sidesOf(it)){const g=c&&c[s]&&(c[s].segs||[]).find(x=>x.key===k);if(g)return g.len}return null};
const cushBadSegs=it=>{const c=calc(it);return c?sidesOf(it).flatMap(k=>c[k]&&c[k].wood?c[k].segs.filter(g=>g.bad):[]):[]};
/* ---------- calculation ---------- */
/* back panel (الظهر) — decision of 10/12: on the walls the manager chooses, one thickness (default 4) and height (default 78) for the order.
   Lengths are wall lengths: a back on wall n shortens the side that meets it (wood, foam, cushions…) by its thickness.
   A panel runs 20 cm behind a corner piece, and behind an armrest/box up to the end of the wall. Extra pieces (it.back.extra) are separate. */
const BACK_OVER=20,BACKC='#C9A46A';
const backOK=it=>!sF(it)&&(['I','L','U','O','P'].includes(it.shape)||it.shape==='X'&&!!it.odd);/* X: 31/12, 26d-odd.js */
const hasBack=(it,k)=>backOK(it)&&!!(it.back&&Array.isArray(it.back.sides)&&it.back.sides.includes(k)&&sidesOf(it).includes(k));
/* decision of 17/12: the back may have a different thickness per wall (back.diff + back.ts[k]); an empty value = the default back.t */
const backTk=(it,k)=>{const b=it.back||{},v=b.diff&&b.ts?num(b.ts[k]):0;return v||num(b.t)||0};
const backDiff=it=>{const b=it.back||{};return !!(b.diff&&(b.sides||[]).some(k=>sidesOf(it).includes(k)&&backTk(it,k)!==(num(b.t)||0)))};
const backT=it=>backOK(it)&&it.back&&Array.isArray(it.back.sides)&&it.back.sides.some(k=>sidesOf(it).includes(k))?Math.max(0,...it.back.sides.filter(k=>sidesOf(it).includes(k)).map(k=>backTk(it,k))):0;
function backCut(it,k){if(it.shape==='X')return{s:0,e:backT(it)?ODX.cut(it,k):0};const t=backT(it);let s=0,e=0;if(t&&it.shape!=='P')(cornersOf(it)||[]).forEach(([p,n])=>{if(p===k&&hasBack(it,n))e+=backTk(it,n);if(n===k&&hasBack(it,p))s+=backTk(it,p)});return{s,e}}
/* front panel (لوح الواجهة) — decision of 10/12: an open end with an armrest or a box has a 2 cm panel on its face; its thickness comes off
   the side (wood, foam, cushions). An end with nothing ("بدون") loses nothing. The panel is not listed as a piece. */
const ENDP=2;
function endCut(it,k){let s=0,e=0;if(sF(it))return{s,e};(endsOf(it)||[]).forEach(([q,p])=>{if(q!==k)return;const t=(it.etype||{})[q+p]||'arm';if(t==='none')return;if(p==='s')s+=ENDP;else e+=ENDP});return{s,e}}
function woodEff(it,k){const w=num((it.wood||{})[k]);if(!w)return w;const c=backCut(it,k),f=endCut(it,k);return Math.max(0,w-c.s-c.e-f.s-f.e)}
/* the back strip of each wall, as drawn in the plans: the same extents as backPieces (10/12) */
/* polygon salon (10/12): each back piece = the seat length on the wall side (the wall length), straight cuts, no mitre,
   no overlap; the wood keeps its length */
function backPanels(it){const P={};if(!backT(it))return P;if(it.shape==='X')return ODX.backs(it);if(it.shape==='P'){sidesOf(it).forEach(k=>{const w=num(it.wood[k]);if(hasBack(it,k)&&w)P[k]={a:0,b:w,len:w}});return P}const{IW,ext,cp}=backExt(it);sidesOf(it).forEach(k=>{const pc=IW[k]||[];if(!hasBack(it,k)||!num(it.wood[k])||!pc.length)return;const a=pc[0].a-ext[k].s-cp[k].s,b=pc[pc.length-1].b+ext[k].e+cp[k].e;P[k]={a,b,len:b-a}});return P}
const backExtra=it=>sF(it)?[]:((it.back||{}).extra||[]).filter(x=>x&&(num(x.len)||num(x.h)));
/* back pieces — decision of 10/12: one back piece per inner-wood piece (مقاسات تفصيل الخشب); the piece at a corner gets longer:
   triangular corner + its adjacent side d(√2−1) + 20; wood box + 20; cushion corner: up to the wall end (with backs on both walls the
   longer one runs to the end, the other stops at its thickness); pass: the side next to the entering piece + the seat depth.
   At an armrest/box end the back runs to the wall end. Whole cm; any piece over 244 is split in equal parts. */
function backExt(it){const d=num(it.depth)||75,t=backT(it),IW=innerWood(it,true),ext={},cp={};sidesOf(it).forEach(k=>{ext[k]={s:0,e:0};cp[k]={s:0,e:0}});
 (cornersOf(it)||[]).forEach(([p,n],i)=>{const c=it.corners[i]||{},a=num(c.a)||d,b=num(c.b)||d,both=hasBack(it,p)&&hasBack(it,n);
  const add=(k,pos,cut,typ)=>{let v=0;if(typ==='tri'){const g=triGeom(pos==='e'?a:b,d);v=Math.min(cut,(g.ok?g.back:0)+BACK_OVER)}else if(typ==='table')v=Math.min(cut,BACK_OVER);else v=cut;ext[k][pos]=v};
  if(c.type==='pass'){if(c.over===n)add(p,'e',d,'pass');else add(n,'s',d,'pass')}
  /* cushion corner (10/12): a separate back piece of the corner's own size on each wall (with backs on both walls a t×t square stays open) */
  else if(c.type==='cushion'){cp[p].e=a;cp[n].s=b}
  else{add(p,'e',a,c.type==='table'?'table':'tri');add(n,'s',b,c.type==='table'?'table':'tri')}});
 /* the back runs to the wall end: over the front panel too */
 sidesOf(it).forEach(k=>{const f=endCut(it,k);ext[k].s+=f.s;ext[k].e+=f.e});
 return{IW,ext,cp}}
function backPieces(it){const out=[];if(!backT(it))return out;if(it.shape==='X'){const B=ODX.backs(it);sidesOf(it).forEach(k=>{if(!B[k])return;const w=backFit([Math.round(B[k].len)])[0],n=Math.ceil(w/SHEET);for(let r=0;r<n;r++)out.push({k,place:n>1?k+'-'+(r+1):k,len:Math.round(w/n),t:backTk(it,k)})});return out}if(it.shape==='P'){sidesOf(it).forEach(k=>{const w=Math.round(num(it.wood[k]));if(!hasBack(it,k)||!w)return;const n=Math.ceil(w/SHEET);for(let r=0;r<n;r++)out.push({k,place:n>1?k+'-'+(r+1):k,len:Math.round(w/n),t:backTk(it,k)})});return out}const{IW,ext,cp}=backExt(it);
 /* decision of 10/12: pieces split over 244 get their own numbers along the side (D-1, D-2 …), never the same name twice */
sidesOf(it).forEach(k=>{if(!hasBack(it,k)||!num(it.wood[k]))return;let seq=0;const pc=IW[k]||[],corner=v=>{if(v)out.push({k,place:'زاوية '+k,len:Math.round(v),corner:true,t:backTk(it,k)})};corner(cp[k].s);
  const co=((it.mids||{})[k]||[]).some(m=>m.t==='col')&&pc.length,L=co?bkCols(it,calc(it),k,pc[0].a-ext[k].s,pc[pc.length-1].b+ext[k].e).map(([x,y])=>Math.round(y-x)):pc.map((q,j)=>Math.round(q.len+(j===0?ext[k].s:0)+(j===pc.length-1?ext[k].e:0)));if(!co)backFit(L);
  L.forEach(len=>{const n=Math.ceil(len/SHEET);for(let r=0;r<n;r++)out.push({k,place:`${k}-${++seq}`,len:Math.round(len/n),t:backTk(it,k)})});corner(cp[k].e)});return out}
/* decision of 14/12: an end piece up to 30 cm over the sheet is cut to the sheet; its extra goes into the next piece on the wall
   (corner or not) when that one stays within the sheet; a wall of one piece is just cut to the sheet. Otherwise: equal parts. */
const BACK_FIT=30;
function backFit(L){const n=L.length;[0,n-1].filter((v,i,a)=>a.indexOf(v)===i).forEach(i=>{const o=L[i]-SHEET;if(o<=0||o>BACK_FIT)return;
  if(n===1){L[i]=SHEET;return}const j=i===0?1:n-2;if(L[j]+o<=SHEET){L[i]=SHEET;L[j]+=o}});return L}
function triGeom(S,d){const r2=Math.SQRT2,c=S+d-d*r2;return{S,d,c,ok:S>d&&c>0,side:d,back:d*(r2-1),diag:c*r2,chamfer:(S-d)*r2}}
/* decision of 10/12: pass corner card — a simple top view: the passing side runs to the wall, the other stops at it, with a red arrow */
function passSVG(ov,st,W=300,H=270,flip){const k=1.25,d=75*k,x0=40,y0=H-36,X=x=>flip?W-x:x,R=(x,y,w,h,f)=>`<rect x="${flip?W-x-w:x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`,FO='#5a6fd6',WO='#8b6b4a',CU='#ffffff';
 const tag=(x,y,t)=>`<rect x="${X(x)-14}" y="${y-12}" width="28" height="24" rx="4" fill="#0a4040"/><text x="${X(x)}" y="${y+5}" text-anchor="middle" font-size="15" font-weight="700" fill="#ffffff">${esc(t)}</text>`;
 let s=R(x0,30,d,y0-d-30,WO)+R(x0,y0-d,W-x0-40,d,WO)+R(x0+4,34,d-8,y0-d-38,FO)+R(x0+4,y0-d+4,W-x0-48,d-8,FO)+R(x0+6,38,20,y0-d-46,CU)+R(x0+6,y0-26,W-x0-52,20,CU);
 s+=tag(x0+d/2+8,(y0-d+30)/2+10,st)+tag(x0+d+60,y0-d/2,ov);const ax1=X(W-50),ax2=X(x0+14),ay=y0-d/2;
 s+=`<defs><marker id="pr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c0392b"/></marker></defs><line x1="${ax1}" y1="${ay}" x2="${ax2}" y2="${ay}" stroke="#c0392b" stroke-width="3" stroke-dasharray="7 5" marker-end="url(#pr)"/>`;
 s+=`<text x="${X(x0+d+(W-x0-d-40)/2)}" y="${y0-d-14}" text-anchor="middle" font-size="15" font-weight="700" fill="#c0392b">يمر ${esc(ov)} حتى الجدار</text>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Tajawal, Arial, sans-serif">${s}</svg>`}
/* 18/12 (sheet): the pass corner drawn as it lies on the salon plan — same directions, not a fixed picture — so the worker reads it without turning it */
function passPlanSVG(it,i,W=300,H=270){const{F}=frames(it),[p,n]=cornersOf(it)[i],cn=it.corners[i]||{},ov=cn.over||n,st=ov===n?p:n,dir=k=>k===n?F[n].u:[-F[p].u[0],-F[p].u[1]],d=75,LO=d*2.7,LS=d*1.5;
 const uo=dir(ov),no=F[ov].n,us=dir(st),ns=F[st].n,pt=(u,a,nn,q)=>[u[0]*a+nn[0]*q,u[1]*a+nn[1]*q],RO=[pt(uo,0,no,0),pt(uo,LO,no,0),pt(uo,LO,no,d),pt(uo,0,no,d)],RS=[pt(us,d,ns,0),pt(us,d+LS,ns,0),pt(us,d+LS,ns,d),pt(us,d,ns,d)];
 const all=RO.concat(RS),xs=all.map(q=>q[0]),ys=all.map(q=>q[1]),x0=Math.min(...xs),y0=Math.min(...ys),bw=Math.max(...xs)-x0,bh=Math.max(...ys)-y0,sc=Math.min((W-50)/bw,(H-80)/bh),ox=(W-bw*sc)/2,oy=(H-34-bh*sc)/2,X=q=>[(q[0]-x0)*sc+ox,(q[1]-y0)*sc+oy],PT=A=>A.map(q=>X(q).map(v=>v.toFixed(1)).join(',')).join(' ');
 const tag=(q,t)=>{const[x,y]=X(q);return `<rect x="${x-13}" y="${y-12}" width="26" height="24" rx="4" fill="#0a4040"/><text x="${x}" y="${y+5}" text-anchor="middle" font-size="15" font-weight="700" fill="#ffffff">${esc(t)}</text>`},a1=X(pt(uo,LO-14,no,d/2)),a2=X(pt(uo,10,no,d/2));
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Tajawal, Arial, sans-serif"><defs><marker id="pr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#111111"/></marker></defs><polygon points="${PT(RS)}" fill="#8b6b4a"/><polygon points="${PT(RO)}" fill="#8b6b4a"/><line x1="${a1[0].toFixed(1)}" y1="${a1[1].toFixed(1)}" x2="${a2[0].toFixed(1)}" y2="${a2[1].toFixed(1)}" stroke="#111111" stroke-width="2.4" stroke-dasharray="7 5" marker-end="url(#pr)"/>${tag(pt(uo,LO*.62,no,d/2),ov)}${tag(pt(us,d+LS/2,ns,d/2),st)}<text x="${W/2}" y="${H-12}" text-anchor="middle" font-size="15" font-weight="700" fill="#111111">يمر ${esc(ov)} حتى الجدار</text></svg>`}
function triSVG(S,d,W=340,H=300,full,flip,nolab){const g=triGeom(S,d);if(!g.ok)return'';const pad=56,R=Math.max(S,130),sc=Math.min((W-pad*2)/R,(H-pad*2)/R),fx=flip?-1:1,X=x=>flip?W-pad-x*sc:pad+x*sc,Y=y=>pad+y*sc,pt=(x,y)=>`${X(x).toFixed(1)},${Y(y).toFixed(1)}`;
 const hex=full?[[0,0],[S,0],[S,d],[d,S],[0,S]]:[[g.c,0],[S,0],[S,d],[d,S],[0,S],[0,g.c]],lab=(x1,y1,x2,y2,t,ox,oy)=>{const mx=(X(x1)+X(x2))/2+ox*fx,my=(Y(y1)+Y(y2))/2+oy;return `<text x="${mx}" y="${my}" text-anchor="middle" dominant-baseline="middle" font-size="14" font-weight="700" fill="#d9603b" paint-order="stroke" stroke="#ffffff" stroke-width="4">${t}</text>`};
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Tajawal, Arial, sans-serif"><rect x="${Math.min(X(0),X(S))}" y="${Y(0)}" width="${S*sc}" height="${S*sc}" fill="none" stroke="#9aa0b4" stroke-dasharray="5 4"/>
 ${full?'':`<polygon points="${pt(0,0)} ${pt(g.c,0)} ${pt(0,g.c)}" fill="#6b4a2b"/>`}<polygon points="${hex.map(p=>pt(...p)).join(' ')}" fill="#5a6fd6" fill-opacity=".85"/>
 ${full?lab(0,0,S,0,fU(S),0,-14)+lab(0,S,0,0,fU(S),-24,0):lab(g.c,0,S,0,fU(g.back),0,-14)+lab(0,S,0,g.c,fU(g.back),-24,0)+lab(0,g.c,g.c,0,fU(g.diag),14,14)+(nolab?'':`<text x="${X(g.c/3)}" y="${Y(g.c/3)+4}" text-anchor="middle" font-size="11" fill="#ffffff">بوكس مثلث</text>`)}${lab(S,0,S,d,fU(g.side),24,0)}${lab(S,d,d,S,fU(g.chamfer),18,18)}${lab(d,S,0,S,fU(g.side),0,16)}
 <text x="${W/2}" y="${Y(S)+38}" text-anchor="middle" font-size="14" fill="#5d6680">الزاوية ${fU(S)}</text></svg>`}
/* 31/12 (asked): what stands in the middle of a side: a box as before; m.t 'dec' = a decoration piece (w = its length) with an armrest or a box beside it (sd: '' | 's' | 'e' | 'b', ar, aw);
   m.t 'col' = a box in front of a column of the wall: as wide as the column (w), as deep as the seat less what the column comes out (out). The foam stops on both sides of each */
const midN=m=>m.t==='dec'?(m.sd==='b'?2:m.sd?1:0):0,midW=m=>(num(m.w)||(m.t==='dec'?60:40))+midN(m)*(num(m.aw)||(m.ar==='box'?40:10)),midNm=m=>m.t==='dec'?'ديكور وسط':m.t==='col'?'بوكس السارية':'بوكس وسط';
/* 31/12 (asked): a back never covers a column of the wall: it stops on both sides of it. colIn = how far the column comes over the seat (its
   projection less the back in front of the wall; below 0 = the back is thicker than the column: the box, and the wood under it, run back to the column); bkCols = the stretch a–b of a side without its columns */
const colIn=(it,k,m)=>Math.min((num(it.depth)||75)-10,(num(m.out)||20)-(hasBack(it,k)?backTk(it,k):0));
const bkCols=(it,c,k,a,b)=>{let R=[[a,b]];((c[k]||{}).boxes||[]).forEach(([p,q],j)=>{const m=((it.mids||{})[k]||[])[j]||{};if(m.t!=='col'||(num(m.out)||20)<=0)return;R=R.flatMap(([x,y])=>q<=x||p>=y?[[x,y]]:[[x,p],[q,y]].filter(([u,v])=>v-u>.5))});return R};
/* where the next back piece starts: past the column when the last one ended at it */
const bkSkip=(it,c,k,p)=>{((c[k]||{}).boxes||[]).forEach(([x,y],j)=>{const m=((it.mids||{})[k]||[])[j]||{};if(m.t==='col'&&p>x-1.5&&p<y-.5)p=y});return p};
const midParts=(m,p)=>{const w=midW(m);if(m.t!=='dec')return[{k:m.t==='col'?'col':'box',a:p,b:p+w}];const a=num(m.aw)||(m.ar==='box'?40:10),k=m.ar==='box'?'box':'arm',s=m.sd==='s'||m.sd==='b',e=m.sd==='e'||m.sd==='b';return[...(s?[{k,a:p,b:p+a,z:'s'}]:[]),{k:'dec',a:p+(s?a:0),b:p+w-(e?a:0)},...(e?[{k,a:p+w-a,b:p+w,z:'e'}]:[])]};
function calc(it){if(it.shape==='X')return ODX.calc(it);syncR(it);const sh=SHAPES[it.shape];if(!sh)return null;const d=num(it.depth)||75,out={};
 sidesOf(it).forEach(k=>{out[k]={wood:woodEff(it,k),s:0,e:0,ded:[]}});
 const ded=(k,pos,v,lab)=>{out[k][pos]+=v;if(v)out[k].ded.push(`${f1(v)} (${lab})`)};
 (cornersOf(it)||[]).forEach(([p,n],i)=>{const c=it.corners[i]||{};
  if(c.type==='pass'){if(c.over===n)ded(p,'e',d,'يمر عليه '+n);else ded(n,'s',d,'يمر عليه '+p)}
  else{ded(p,'e',num(c.a),'زاوية');ded(n,'s',num(c.b),'زاوية')}});
 (endsOf(it)||[]).forEach(([k,p])=>{const e=k+p,t=eKind(it,e);ded(k,p,eDecor(it,e),'قطعة ديكور');if(t!=='none')ded(k,p,num(it.ends[e]),t==='box'?'بوكس':'مسند')});
 sidesOf(it).forEach(k=>{const o=out[k],A=o.s,B=Math.max(A,o.wood-o.e);let segs=[[A,B]];o.boxes=[];
  ((it.mids||{})[k]||[]).forEach(m=>{const w=midW(m),p0=m.pos===''||m.pos==null?A+(B-A-w)/2:num(m.pos);o.boxes.push([p0,p0+w]);o.ded.push(`${f1(w)} (${midNm(m)})`);
   segs=segs.flatMap(([x,y])=>p0+w<=x||p0>=y?[[x,y]]:[[x,Math.min(p0,y)],[Math.max(p0+w,x),y]].filter(([u,v])=>v-u>0.5))});
  /* decision of 11/12: a 28 cm side cushion may lie across the foam at an open end (armrest, box, none) or next to a middle box — never at a corner */
  const eS=(endsOf(it)||[]).some(([q,p])=>q===k&&p==='s'),eE=(endsOf(it)||[]).some(([q,p])=>q===k&&p==='e');
  const multi=segs.length>1;o.segs=segs.map(([x,y],j)=>{const key=multi?k+(j+1):k,c=it.cush[key]||{},len=y-x,okS=j>0||eS,okE=j<segs.length-1||eE,ns=(okS?1:0)+(okE?1:0),cn0=Math.round(num(c.n)),chg=cn0&&c.at!=null&&c.at!==''&&Math.abs(num(c.at)-len)>.01?num(c.at):0,cn=chg?0:cn0,sd=Math.min(ns,Math.round(num(c.sd))||0),sdS=sd&&okS&&!(sd===1&&okE&&c.sde)?1:0,sdE=sd-sdS,net=len-SIDEC*sd,cs=cn&&len?rc(net/cn):0;return{key,name:multi?k+(j+1):k,a:x,b:y,len,cn,cs,ctot:cn*cs,ns,sd,sdS,sdE,chg,bad:!!(cn&&cs&&(cs<CUSH_MIN2||cs>CUSH_X&&!c.big))}});
  o.mat=o.segs.reduce((t,g)=>t+g.len,0);o.ccush=[]});
/* decision of 10/12: where one side passes over the other, the side that stops gets one corner cushion across the seat width (depth − 10) */
(cornersOf(it)||[]).forEach(([p,n],i)=>{const c=it.corners[i]||{};if(c.type!=='pass')return;const k=c.over===n?p:n,o=out[k];if(!o||!o.wood||d<=10)return;const len=d-10,a=k===p?o.wood-d:10;o.ccush.push({name:'زاوية '+k,a,b:a+len,len})});
 return out}
function options(L){if(L<40)return[];const r=[];for(let n=1;n<=20;n++){const sz=L/n;if(sz>=70&&sz<=110)r.push({n,s:rc(sz)})}return r}
function issues(it){if(isSimple(it))return issuesSimple(it);const out=[];
 if(backOK(it)&&it.back&&(it.back.sides||[]).some(k=>sidesOf(it).includes(k))){if(!num(it.back.t))out.push('الظهر: السمك ناقص.');else if(it.back.diff)(it.back.sides||[]).filter(k=>sidesOf(it).includes(k)).forEach(k=>{const v=(it.back.ts||{})[k];if(v!=null&&v!==''&&!num(v))out.push(`الظهر: سمك الجهة ${k} غير صحيح.`)});if(!num(it.back.h))out.push('الظهر: الارتفاع ناقص.')}
 if(it.type!=='salon'){ensureC(it);if(!cTotal(it)||!num(it.height))out.push(cshape(it)==='R'?'أدخل طول القوس والارتفاع.':'أدخل العرض والارتفاع.');for(let i=0;i<Math.min(3,+it.layers||1);i++)if(!it.fabrics[i])out.push(`قماش ${layerName(i)} غير محدد.`);return out}
 const sh=SHAPES[it.shape];if(!sh||it.shape==='X'&&!it.odd)return['اختر شكل الجلسة.'];const c=calc(it);if(it.shape==='X'&&!ODX.ok(it))out.push('الشكل الخاص: القياسات لا تعطي جلسة صحيحة. عدّل الشكل.');
 if(!sF(it)&&!s3dOk(it)&&!String(it.color||'').trim())out.push('لون الخشب غير محدد.');
 (endsOf(it)||[]).forEach(([k,p])=>{const t=eKind(it,k+p);if((it.etype||{})[k+p]==='decor'&&!eDecor(it,k+p))out.push(`طول قطعة الديكور (${p==='s'?'بداية':'نهاية'} ${k}) غير محدد.`);if(t==='arm'&&!(it.eshape||{})[k+p])out.push(`شكل المسند (${p==='s'?'بداية':'نهاية'} ${k}) غير محدد.`);if(t==='box'&&!(it.bstyle||{})[k+p])out.push(`نوع البوكس (${p==='s'?'بداية':'نهاية'} ${k}) غير محدد.`)});
 sidesOf(it).forEach(k=>((it.mids||{})[k]||[]).forEach(m=>{if(!m.t){if(!m.style)out.push(`نوع البوكس (وسط ${k}) غير محدد.`)}else midMiss(k,m).forEach(x=>out.push(x+' غير محدد.'))}));
 sidesOf(it).forEach(k=>{const w=num(it.wood[k]);if(!w){out.push(sF(it)?`الضلع ${k}: قياس الإسفنج ناقص.`:`الضلع ${k}: قياس الجدار ناقص.`);return}
  if(it.shape==='X'){/* a step can be short, and a wall can have no foam of its own */}else if(w<20)out.push(`الضلع ${k}: ${w} صغير جداً، هل هو بالمتر؟`);else if(w<60||w>2000)out.push(`الضلع ${k}: ${w}‎ cm غير معتاد.`);
  if(c[k].mat<=0){if(it.shape!=='X')out.push(`الضلع ${k}: لا يبقى طول للإسفنج بعد الزوايا والمساند.`)}
  else if(!sW(it))c[k].segs.forEach(g=>{if(!g.cn)out.push(g.chg?`الإسفنج ${g.name}: تغيّر الطول من ${f1(g.chg)} إلى ${f1(g.len)}‎ cm، اختر عدد المخدات من جديد.`:`الإسفنج ${g.name}: اختر عدد المخدات (${f1(g.len)}‎ cm).`);else if(g.bad)out.push(`الإسفنج ${g.name}: مقاس المخدة ${f1(g.cs)}‎ cm خارج الحد 75–100.`);/* 12/12: a count written by hand is accepted; an unusual size is only a warning on the card, not a missing item */});
  c[k].boxes.forEach(([x,y],j)=>{if(((it.mids||{})[k]||[])[j]&&!it.mids[k][j].t&&(x<0||y>c[k].wood))out.push(`بوكس وسط ${k} يخرج عن طول الخشب.`)});out.push(...midBad(it,c,k))});
 /* 16/12: a new salon needs a design for each cushion (old orders are not asked; 26/12: nor a salon with a 3D, where they are chosen) */
 if(it.cdreq&&!sW(it)&&!s3dOk(it)){const n=cdMissing(it).length;if(n)out.push(`تصميم المخدات: ${n} ${n===1?'مخدة':'مخدات'} بدون تصميم.`)}
 /* entrance right/left (10/12): C is shorter by nature (the entrance), so no A–C check; only warn when the open wall (B for right, D for left)
is longer than the wall facing it */
if(it.shape==='O'){const a=num(it.wood.A),cc=num(it.wood.C),b=num(it.wood.B),dd=num(it.wood.D),g=cjoin(it);
if(g==='D'||g==='B'){const op=g==='D'?'B':'D',cl=g==='D'?'D':'B',vo=num(it.wood[op]),vc=num(it.wood[cl]);if(vo&&vc&&vo-vc>5)out.push(`${op} (طرف المدخل) أطول من ${cl} بـ ${f1(vo-vc)}‎ cm.`)}
else{if(g==='LF'&&!num(it.wood.gap))out.push('الفتحة بين الجهتين: القياس ناقص.');if(g!=='LF'&&a&&cc&&Math.abs(a-cc)>5)out.push(`A و C متقابلان ويختلفان بـ ${f1(Math.abs(a-cc))}‎ cm.`);if(b&&dd&&Math.abs(b-dd)>5)out.push(`B و D متقابلان ويختلفان بـ ${f1(Math.abs(b-dd))}‎ cm.`)}}
 it.corners.forEach((cn,i)=>{if(cn.type!=='pass'&&(!num(cn.a)||!num(cn.b)))out.push(`الزاوية ${i+1}: المقاس ناقص.`);else if(cn.type==='poly'){const t=Math.tan(polyAng(it)/2*Math.PI/180),mn=(num(it.depth)||75)/t;if(num(cn.a)<=mn)out.push(`الزاوية ${i+1}: مقاس الزاوية يجب أن يكون أكبر من ${f1(mn)}.`)}else if((cn.type==='tri'||cn.type==='cushion')&&!triGeom(num(cn.a),num(it.depth)||75).ok)out.push(`الزاوية ${i+1}: مقاس الزاوية يجب أن يكون أكبر من عمق الإسفنج.`)});
 return out}

/* ---------- 2D plan ---------- */
function frames(it){if(it.shape==='X')return ODX.frames(it);syncR(it);const d=num(it.depth)||75,L=k=>woodEff(it,k)||(k==='A'?400:/\d/.test(k)?150:300),sh=it.shape,gv=sh==='O'?cjoin(it):'';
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
const SHEET=244,rnd5=x=>x-Math.floor(x)>0.5?Math.ceil(x):Math.floor(x),rndH=x=>Math.round(x*2)/2;
/* decision of 17/12: the inner wood pieces are split in equal parts to the half cm (152.5 + 152.5); whole=true keeps the old
   whole-cm split, which the back pieces still follow (the back is unchanged) */
function innerWood(it,whole){const R=whole?rnd5:rndH;const d=num(it.depth)||75,{L}=frames(it),sides=sidesOf(it),st={},en={};sides.forEach(k=>{st[k]=0;en[k]=0});
 (cornersOf(it)||[]).forEach(([p,n],i)=>{const cn=it.corners[i]||{},a=num(cn.a)||d,b=num(cn.b)||d;if(cn.type==='pass'){if(cn.over===n)en[p]=d;else st[n]=d}else{en[p]=a;st[n]=b}});
 const out={};if(it.shape==='X')return Object.fromEntries(sides.map(k=>[k,[]]));sides.forEach(k=>{const s0=st[k],e0=L(k)-en[k],len=e0-s0;if(!(len>0)){out[k]=[];return}const nP=Math.ceil(len/SHEET),pc=[];let p=s0;for(let i=0;i<nP;i++){const sz=i<nP-1?R(len/nP):R(e0-p);pc.push({a:p,b:i<nP-1?p+sz:e0,len:sz});p+=sz}out[k]=pc});return out}
function drawPlan(svg,it,hi,mode){
 if(!svg||!SHAPES[it.shape])return;
 const{d,W,H,L,F}=frames(it),c=calc(it),sides=sidesOf(it),mini=mode==='mini',wood=mode==='wood';
 const at=(k,p,q)=>{const f=F[k];if(f.arc){const ph=f.a0+p/f.R,r=f.R-q;return[f.c[0]+r*Math.cos(ph),f.c[1]+r*Math.sin(ph)]}return[f.o[0]+f.u[0]*p+f.n[0]*q,f.o[1]+f.u[1]*p+f.n[1]*q]};
 const samp=(k,a,b,q)=>{const n=Math.max(2,Math.ceil(Math.abs(b-a)/8)),o=[];for(let i=0;i<=n;i++)o.push(at(k,a+(b-a)*i/n,q));return o},tang=(k,p)=>{const e1=at(k,p-1,0),e2=at(k,p+1,0);let g=Math.atan2(e2[1]-e1[1],e2[0]-e1[0])*180/Math.PI;if(g>90)g-=180;if(g<=-90)g+=180;return g},paths=[];
 const LN=(k,a,b,q,t)=>{if(F[k].arc)paths.push({pts:samp(k,a,b,q),t});else lines.push([at(k,a,q),at(k,b,q),t])};
 const PM=it.shape==='P'?Math.tan(Math.PI/pN(it)):0,PS=it.shape==='P'?sidesOf(it):[],mj=(k,p,q)=>{if(!PM)return p;const i=PS.indexOf(k),len=L(k);if(i>0&&p<8)return p+q*PM;if(i<PS.length-1&&p>len-8)return p-q*PM;return p};
 const quad=(k,p1,p2,q1,q2)=>F[k].arc?[...samp(k,p1,p2,q1),...samp(k,p1,p2,q2).reverse()]:[at(k,mj(k,p1,q1),q1),at(k,mj(k,p2,q1),q1),at(k,mj(k,p2,q2),q2),at(k,mj(k,p1,q2),q2)];
 const pts=[[0,0],[W,0],[W,H],[0,H]],shapes=[],labels=[],lines=[],rings=[];
 const P=(arr,attr)=>{arr.forEach(p=>pts.push(p));shapes.push({arr,attr})};
 /* decision of 12/12: cushions (side cushions included) are drawn after all the foam, so no foam of another side covers them */
 const LATE=[],PL=(arr,attr)=>{arr.forEach(p=>pts.push(p));LATE.push({arr,attr})};
 const MAT=sW(it)?(mini?'#b3a184':'#b08a5e'):mini?'#9aa0b4':'#5a6fd6',DARK='#262b3d',BOX='#6b4a2b';
 /* 18/12 (sheet plans, technical style): the base wood of a side stops at its corner — a passing side runs to the wall and the other stops at it,
   and a corner piece is drawn in its own shape — so no crossing lines at the corners */
 const TK=!!(svg.dataset&&svg.dataset.tech),TS={},TE={};if(TK&&mode!=='inner')(cornersOf(it)||[]).forEach(([p,n],i)=>{const cn=it.corners[i]||{},a=num(cn.a)||d,b=num(cn.b)||d;if(cn.type==='poly')return;if(cn.type==='pass'){if(cn.over===n)TE[p]=d;else TS[n]=d}else{TE[p]=a;TS[n]=b}});
 /* 18/12 (sheet, inner wood plan): no faint wall frame behind the pieces and no gap between two pieces — they only added useless lines */
 const XS=it.shape==='X'?[]:sides;if(it.shape==='X')ODX.plan(it,{mode,mini,TK,P,PL,labels,lines,quad,at,F,L,hi,svg,MAT,BOX,pts,d});
 const inner0=mode==='inner';if(!(TK&&inner0)&&!sF(it))XS.forEach(k=>P(quad(k,TS[k]||0,L(k)-(TE[k]||0),0,d),`fill="${mini?'#c9ccd8':'#8b6b4a'}" fill-opacity="${mini?1:inner0?.12:.55}"`));
 const inner=mode==='inner',IW=inner?innerWood(it):null;
 XS.forEach(k=>{const len=L(k),o=c[k];
  if(inner){const e1=at(k,0,0),e2=at(k,len,0);let ang=Math.atan2(e2[1]-e1[1],e2[0]-e1[0])*180/Math.PI;if(ang>90)ang-=180;if(ang<=-90)ang+=180;pts.push(at(k,len/2,-44));
   IW[k].forEach((g,j)=>{P(quad(k,g.a+(TK?0:1),g.b-(TK?0:1),0,d),'fill="#8b6b4a" stroke="#4a3520" stroke-width="1"');const m=at(k,(g.a+g.b)/2,d/2);labels.push({x:m[0],y:m[1],t:IW[k].length>1?k+'-'+(j+1):k,cls:'side'});const mp=at(k,(g.a+g.b)/2,-26);labels.push({x:mp[0],y:mp[1],t:f1(g.len)+'‎ cm',cls:'wdim',deg:F[k].arc?tang(k,(g.a+g.b)/2):ang});LN(k,g.a,g.b,-9,'w');lines.push([at(k,g.a,0),at(k,g.a,-15),'t']);lines.push([at(k,g.b,0),at(k,g.b,-15),'t'])});/* 31/12: the cut of the wood at a column (or what it runs further back) */o.boxes.forEach(([x,y],j)=>{const m=((it.mids||{})[k]||[])[j]||{},q=m.t==='col'?colIn(it,k,m):0;if(!q)return;P(quad(k,x,y,Math.min(0,q),Math.max(0,q)),'fill="#cfcfca" stroke="#555555" stroke-width="1"');const mm=at(k,(x+y)/2,d*.6);labels.push({x:mm[0],y:mm[1],t:`${f1(y-x)} × ${f1(Math.abs(q))}`,cls:'side'})});return}
  const ms=o.s,me=len-o.e;
  const ins=mini||sF(it)?0:Math.min(6,d*.08);
  const gsg=o.wood?o.segs:[{a:ms,b:me,len:me-ms,cn:0,cs:0,name:k}];
  gsg.forEach(g=>{if(g.b<=g.a)return;if(!sW(it)||hi===k)P(quad(k,g.a+ins,g.b-ins,ins,d-ins),`fill="${hi===k?HOT:MAT}" fill-opacity="${mini?1:.85}"`);
   if(!mini&&!sW(it)&&!(svg.dataset&&(svg.dataset.bpieces||svg.dataset.noside))&&g.cn&&g.cs){const sq=(x)=>PL(quad(k,x+2,x+SIDEC-2,3,d*.85),'fill="#e0643a" fill-opacity=".8"');if(g.sdS)sq(g.a);if(g.sdE)sq(g.b-SIDEC);let p=g.a+SIDEC*(g.sdS||0);for(let i=0;i<g.cn&&p<g.b-1;i++){const q=Math.min(p+g.cs,g.b);PL(quad(k,p+3,q-3,3,d*.3),'fill="#ffffff" fill-opacity=".85"');p=q}}
   if(!mini){const m=at(k,(g.a+g.b)/2,d*.65);labels.push({x:m[0],y:m[1],t:g.name,cls:'side'});if(mode==='mat'&&o.wood){const e1=at(k,0,0),e2=at(k,len,0);let ang=Math.atan2(e2[1]-e1[1],e2[0]-e1[0])*180/Math.PI;if(ang>90)ang-=180;if(ang<=-90)ang+=180;const mp=at(k,(g.a+g.b)/2,-26);labels.push({x:mp[0],y:mp[1],t:f1(g.len)+'‎ cm',cls:'mdim',deg:F[k].arc?tang(k,(g.a+g.b)/2):ang});LN(k,g.a,g.b,-9,'m');lines.push([at(k,g.a,-2),at(k,g.a,-15),'t']);lines.push([at(k,g.b,-2),at(k,g.b,-15),'t'])}}});
  /* 31/12: the pieces in the middle: a box, a decoration with its armrests, a column with the box in front of it */
  (o.boxes||[]).forEach(([x],j)=>{const m=((it.mids||{})[k]||[])[j]||{},PT=midParts(m,x),two=!!(svg.dataset&&svg.dataset.bare)&&m.t==='dec'&&PT.length>1;PT.forEach(z=>{const q=z.k==='col'?colIn(it,k,m):0;
   if(z.k==='col')P(quad(k,z.a,z.b,hasBack(it,k)?-Math.max(backTk(it,k),6):0,q),'fill="#cfcfca" stroke="#555555" stroke-width="1"');
   P(quad(k,z.a,z.b,q,d),z.k==='dec'?(two?'fill="#9FE1CB" stroke="#0F6E56" stroke-width="1.5"':'fill="#fbf7ee" stroke="#b39b76" stroke-width="1.2" stroke-dasharray="5 4"'):two?'fill="#FAC775" stroke="#854F0B" stroke-width="1.5"':`fill="${z.k==='arm'?DARK:BOX}"`)})});
/* back plan (10/12): no cushions drawn */
if(!mini&&!sW(it)&&!(svg.dataset&&(svg.dataset.bpieces||svg.dataset.noside)))(o.ccush||[]).forEach(g=>PL(quad(k,g.a+3,g.b-3,3,d*.3),'fill="#ffffff" fill-opacity=".85"'));
  if(!mini){const bx=hasBack(it,k)?14:0,off=(wood?-30:(mode==='plan'||mode==='arms'||mode==='back')?-26:-24)-bx,e1=at(k,0,0),e2=at(k,len,0);let ang=Math.atan2(e2[1]-e1[1],e2[0]-e1[0])*180/Math.PI;if(ang>90)ang-=180;if(ang<=-90)ang+=180;
   const vert=Math.abs(e2[0]-e1[0])<1,lp=at(k,len/2,off);if(!wood)pts.push(at(k,len/2,-44-bx));
   /* decision of 10/12 (sheet wood plan): where the back shortens a wall, two lines — «خشب» inside, «جدار» thin and grey outside it */
/* which side of the number is away from the plan, in the text's own up direction (1 = above, −1 = below) */
const wsOf=(n,deg)=>{const t=deg*Math.PI/180,ux=Math.sin(t),uy=-Math.cos(t);return(ux*-n[0]+uy*-n[1])>=0?1:-1};
const two=!wood&&mode==='plan'&&svg.dataset&&svg.dataset.noside&&num(it.wood[k])&&woodEff(it,k)!==num(it.wood[k]),G2=60;
/* decision of 10/12 («قياسات الصالة»): the number alone on the line, and above it, away from the plan, a small «قياس الخشب» / «قياس الجدار» */
if(mode!=='mat')labels.push({x:lp[0],y:lp[1],t:num(it.wood[k])?(wood?num(it.wood[k]):woodEff(it,k))+'‎ cm':'',cls:'dim',deg:F[k].arc?tang(k,len/2):ang,key:k,mid:at(k,len/2,0),n:F[k].n,vert,word:two?'قياس الخشب':'',ws:wsOf(F[k].n,ang)});
if(two&&!F[k].arc){const lq=at(k,len/2,off-G2);labels.push({x:lq[0],y:lq[1],t:f1(num(it.wood[k]))+'‎ cm',cls:'wallg',deg:ang,word:'قياس الجدار',ws:wsOf(F[k].n,ang)});pts.push(at(k,len/2,-62-bx-G2));/* 18/12: the wall line runs over the back thickness and the end pieces — longer than the wood line by what was deducted */
const bc=backCut(it,k),ec=endCut(it,k),w0=-(bc.s+ec.s),w1=len+bc.e+ec.e;LN(k,w0,w1,-9-bx-G2,'g');lines.push([at(k,w0,-15-bx),at(k,w0,-15-bx-G2),'t']);lines.push([at(k,w1,-15-bx),at(k,w1,-15-bx-G2),'t']);pts.push(at(k,w0,-9-bx-G2),at(k,w1,-9-bx-G2));pts.push(at(k,len/2,-44-bx-G2))}
   if(wood)LN(k,0,len,-14-bx);else if((mode==='plan'||mode==='arms'||mode==='back')){LN(k,0,len,-9-bx,'w');lines.push([at(k,0,0),at(k,0,-15-bx),'t']);lines.push([at(k,len,0),at(k,len,-15-bx),'t'])}}});
 if(!mini&&isLF(it)&&num(it.wood.gap)){const p1=at('C',L('C'),d/2),p2=at('A',0,d/2),y=d+(wood?50:22);pts.push([p1[0],y+14]);lines.push([p1,p2,'e']);labels.push({x:(p1[0]+p2[0])/2,y,t:(wood?'':'الفتحة ')+f1(num(it.wood.gap))+'‎ cm',cls:'edim'})}
 if(!mini&&it.shape==='R'){const len=L('A'),p1=at('A',0,0),p2=at('A',len,0),g=rGeo(it);lines.push([p1,p2,'e']);const m=[(p1[0]+p2[0])/2,(p1[1]+p2[1])/2+22];pts.push([m[0],m[1]+14]);labels.push({x:m[0],y:m[1],t:'المدخل '+f1(g.c)+'‎ cm',cls:'edim'})}
 /* decision of 17/12 (sheet, arms page): a decoration piece with an armrest/box — teal decoration and amber armrest/box, colours only: the numbers are on the card rows in the same colours (numbers in the small plan collided with the red circle) */
 const ECOL=!!(svg.dataset&&svg.dataset.bare);
 if(!inner)(endsOf(it)||[]).forEach(([k,p])=>{const t=eKind(it,k+p),v=t==='none'?0:num(it.ends[k+p]),dc=eDecor(it,k+p);const len=L(k),tap=mode==='arms'?` data-esel="${k}${p}" style="cursor:pointer"`:'',w=Math.max(v,mini&&!dc?8:0);
  /* decoration space: wood colour, dashed edge, no foam; the armrest/box (if any) comes after it */
  const col=ECOL&&dc&&w;if(dc)P(p==='s'?quad(k,0,dc,0,d):quad(k,len-dc,len,0,d),col?`fill="#9FE1CB" stroke="#0F6E56" stroke-width="1.5"`:`fill="${hi==='e'+k+p?HOT:"#fbf7ee"}" stroke="#b39b76" stroke-width="1.2" stroke-dasharray="5 4"${tap}`);
  if(!w){if(dc)return;if(tap){const g=Math.min(25,len/4);P(p==='s'?quad(k,0,g,0,d):quad(k,len-g,len,0,d),`fill="${hi==='e'+k+p?HOT:'#888'}" fill-opacity="${hi==='e'+k+p?.6:.15}" stroke="${DARK}" stroke-dasharray="4 3"${tap}`)}return}P(p==='s'?quad(k,dc,dc+w,0,d):quad(k,len-dc-w,len-dc,0,d),col?`fill="#FAC775" stroke="#854F0B" stroke-width="1.5"`:`fill="${hi==='e'+k+p?HOT:t==='box'?BOX:DARK}"${tap}`)});
 if(!inner&&!mini&&it.shape!=='X'){const BP=backPanels(it),bmin=svg.dataset&&svg.dataset.bpieces?24:mode==='back'?10:6,bt0=backT(it),bt=Math.max(bt0,bmin),btk=k=>backDiff(it)?Math.max(bmin*.6,bmin*backTk(it,k)/Math.max(1,bt0)):Math.max(bt0,bmin);Object.keys(BP).forEach(k=>bkCols(it,c,k,BP[k].a,BP[k].b).forEach(([x,y])=>P(quad(k,x,y,-btk(k),0),`fill="${BACKC}" stroke="#6b4a2b" stroke-width="1"`)));
  /* sheet (10/12): the back plan — each back piece with its length outside the wall and its name inside */
  if(svg.dataset&&svg.dataset.bpieces){const PC=backPieces(it);Object.keys(BP).forEach(k=>{if(F[k].arc)return;let p=BP[k].a;const e1=at(k,0,0),e2=at(k,1,0);let ang=Math.atan2(e2[1]-e1[1],e2[0]-e1[0])*180/Math.PI;if(ang>90)ang-=180;if(ang<=-90)ang+=180;
   PC.filter(q=>q.k===k).forEach(q=>{const a=bkSkip(it,c,k,p),b=Math.min(BP[k].b,a+q.len);P(quad(k,a,b,-bt,0),`fill="${q.corner?'#E39B5B':BACKC}" stroke="#6b4a2b" stroke-width="1.2"`);/* decision of 10/12: the back strip is drawn wider and each piece's name is written on it, in the middle of the piece */
const G=0;lines.push([at(k,a,-bt-18-G),at(k,b,-bt-18-G),'w',1]);lines.push([at(k,a,-bt),at(k,a,-bt-26-G),'t',1]);lines.push([at(k,b,-bt),at(k,b,-bt-26-G),'t',1]);pts.push(at(k,(a+b)/2,-bt-60-G));
    const m=at(k,(a+b)/2,-bt-34-G),n=at(k,(a+b)/2,-bt/2);labels.push({x:m[0],y:m[1],t:f1(q.len)+'‎ cm',short:String(q.len),plen:b-a,cls:'bplen',deg:ang,bp:1});if(!q.corner&&q.place.replace(/ ÷ \d+$/,'')!==k)labels.push({x:n[0],y:n[1],t:q.place.replace(/ ÷ \d+$/,''),cls:'bpid',deg:ang});p=b})})}}
 if(mode==='back'&&it.shape!=='X'&&!(svg.dataset&&svg.dataset.bpieces))sidesOf(it).forEach(k=>{const len=L(k);P(quad(k,0,len,-24,d),`fill="${hasBack(it,k)?BACKC:'#000'}" fill-opacity="${hasBack(it,k)?.18:0}" data-bside="${k}" style="cursor:pointer"`)});
 if(mode==='arms')(endsOf(it)||[]).forEach(([k,p])=>{const len=L(k),g=Math.min(45,len/3);P(p==='s'?quad(k,0,g,-20,d+10):quad(k,len-g,len,-20,d+10),`fill="#000" fill-opacity="0" data-esel="${k}${p}" style="cursor:pointer"`)});
 (cornersOf(it)||[]).forEach(([p,n],i)=>{const cn=it.corners[i]||{},C=at(n,0,0),up=F[p].u,un=F[n].u,a=num(cn.a)||d,b=num(cn.b)||d;
  const on=hi==='c'+i,fillOn=on&&mini,q=[C,[C[0]+un[0]*b,C[1]+un[1]*b],[C[0]+un[0]*b-up[0]*a,C[1]+un[1]*b-up[1]*a],[C[0]-up[0]*a,C[1]-up[1]*a]];
  const box=cn.type==='pass'?[C,[C[0]+un[0]*d,C[1]+un[1]*d],[C[0]+un[0]*d-up[0]*d,C[1]+un[1]*d-up[1]*d],[C[0]-up[0]*d,C[1]-up[1]*d]]:q;
  if(on&&!mini)rings.push(box);
  if(cn.type==='poly'){const u1=[-up[0],-up[1]],u2=un,n1=F[p].n,n2=F[n].n,cs=u1[0]*u2[0]+u1[1]*u2[1],ct=Math.sqrt((1+cs)/(1-cs)),S=a,V=C,pt=(o,u,t,nn,dd)=>[o[0]+u[0]*t+nn[0]*dd,o[1]+u[1]*t+nn[1]*dd];
   const poly=[V,pt(V,u1,S,n1,0),pt(V,u1,S,n1,d),pt(V,u1,d*ct,n1,d),pt(V,u2,S,n2,d),pt(V,u2,S,n2,0)];P(poly,inner?'fill="#dfe2ec" stroke="#b8bdcf" stroke-dasharray="4 3"':`fill="${fillOn?HOT:MAT}" fill-opacity="${mini?1:.9}" stroke="#16203a" stroke-width="1"`);return}
  /* decision of 10/12 (inner wood plan): each corner in its real shape, very light wood, with its number as on the corners page;
   a pass corner is not drawn (the passing piece runs to the wall, separated from the other side by the usual gap) */
if(inner){if(cn.type==='pass')return;const LW='#faf6ee',LS='#d9c9a8',L2=(u,v)=>[C[0]+un[0]*u-up[0]*v,C[1]+un[1]*u-up[1]*v];let cen;
 if(cn.type==='tri'||cn.type==='cushion'){const g=triGeom(a,d);if(g.ok){if(cn.type==='tri')P([L2(0,0),L2(g.c,0),L2(0,g.c)],'fill="#efe4cf"');P((cn.type==='tri'?[[g.c,0],[a,0],[a,d],[d,a],[0,a],[0,g.c]]:[[0,0],[a,0],[a,d],[d,a],[0,a]]).map(([u,v])=>L2(u,v)),`fill="${LW}" stroke="${LS}" stroke-width="1"`);cen=L2(a*.6,a*.6)}}
 if(!cen){P(q,`fill="${LW}" stroke="${LS}" stroke-width="1"`);cen=L2(b/2,a/2)}
 if(!TK){labels.push({x:cen[0],y:cen[1],t:'زاوية '+(i+1),cls:'cnr'});return}
 /* 18/12 (sheet): the corner's size on its two wall sides, like the other pieces — no «زاوية N» */
 [[n,0,b,1],[p,L(p)-a,L(p),0]].forEach(([k,x0,x1])=>{const e1=at(k,0,0),e2=at(k,1,0);let ang=Math.atan2(e2[1]-e1[1],e2[0]-e1[0])*180/Math.PI;if(ang>90)ang-=180;if(ang<=-90)ang+=180;const mp=at(k,(x0+x1)/2,-26);labels.push({x:mp[0],y:mp[1],t:f1(x1-x0)+'‎ cm',cls:'wdim',deg:ang});LN(k,x0,x1,-9,'w');lines.push([at(k,x0,0),at(k,x0,-15),'t']);lines.push([at(k,x1,0),at(k,x1,-15),'t']);pts.push(at(k,(x0+x1)/2,-44))});return}
  if(cn.type==='pass'){if(fillOn)P(box,`fill="${HOT}"`);return}
  if(cn.type==='tri'){const g=triGeom(a,d),L2=(u,v)=>[C[0]+un[0]*u-up[0]*v,C[1]+un[1]*u-up[1]*v];if(g.ok){P([L2(0,0),L2(g.c,0),L2(0,g.c)],sF(it)&&!fillOn?'fill="#ffffff" stroke="#9aa0b4" stroke-dasharray="4 3"':`fill="${fillOn?HOT:BOX}"`);P([[g.c,0],[a,0],[a,d],[d,a],[0,a],[0,g.c]].map(([u,v])=>L2(u,v)),`fill="${fillOn?HOT:MAT}" fill-opacity="${mini?1:.9}" stroke="#16203a" stroke-width="1" data-crn="1"`)}else P(q,`fill="${DARK}"`)}
  else if(cn.type==='cushion'&&a>d){const L2=(u,v)=>[C[0]+un[0]*u-up[0]*v,C[1]+un[1]*u-up[1]*v];P([[0,0],[a,0],[a,d],[d,a],[0,a]].map(([u,v])=>L2(u,v)),`fill="${fillOn?HOT:MAT}" fill-opacity="${mini?1:.9}" stroke="#16203a" stroke-width="1" data-crn="1"`)}
  else P(q,`fill="${fillOn?HOT:cn.type==='table'?DARK:mini?DARK:'#3e4fb8'}" data-crn="1"`)});
 const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x0=Math.min(...xs),y0=Math.min(...ys),x1=Math.max(...xs),y1=Math.max(...ys);
 const bw=svg.clientWidth||600,bh=svg.clientHeight||300,hasV=sides.some(k=>F[k].u[0]===0),px=mini?10:wood?(hasV?112:24):22,py=mini?10:wood?46:22,sc=Math.min((bw-px*2)/(x1-x0||1),(bh-py*2)/(y1-y0||1));
 const ox=(bw-(x1-x0)*sc)/2-x0*sc,oy=(bh-(y1-y0)*sc)/2-y0*sc,X=p=>[p[0]*sc+ox,p[1]*sc+oy],T=p=>X(p).map(v=>v.toFixed(1)).join(',');
 let s=`<defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${HOT}"/></marker><marker id="arw" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#6b4a2b"/></marker><marker id="arg" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#8d9391"/></marker><marker id="arm" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#3e4fb8"/></marker></defs>`;
 shapes.push(...LATE);
 s+=shapes.map(z=>`<polygon points="${z.arr.map(T).join(' ')}" ${z.attr}/>`).join('');
 s+=rings.map(r=>{const c=r.map(X),cx=c.reduce((t,p)=>t+p[0],0)/4,cy=c.reduce((t,p)=>t+p[1],0)/4,g=c.map(([x,y])=>[x+(x-cx)*.25,y+(y-cy)*.25]);return `<polygon points="${g.map(p=>p.map(v=>v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="${HOT}" stroke-width="3" stroke-dasharray="6 4"/>`}).join('');
 /* decision of 10/12: no measuring arrows or numbers on the back stage */
 /* decision of 10/12 (sheet, arms page): a bare plan — no measuring lines or labels */
if(svg.dataset&&svg.dataset.bare){lines.length=0;labels.length=0}
/* decision of 10/12 (sheet, back plan): only the back pieces' names, not the foam names */
if(svg.dataset&&svg.dataset.bpieces)for(let i=labels.length-1;i>=0;i--)if(labels[i].cls==='side')labels.splice(i,1);
/* decision of 10/12 (sheet): the wood plan without side letters */
if(svg.dataset&&svg.dataset.noside)for(let i=labels.length-1;i>=0;i--)if(labels[i].cls==='side')labels.splice(i,1);
if(mode==='back'){for(let i=lines.length-1;i>=0;i--)if(!lines[i][3])lines.splice(i,1);for(let i=labels.length-1;i>=0;i--)if(labels[i].cls!=='side'&&labels[i].cls!=='bpid'&&!labels[i].bp)labels.splice(i,1)}
 s+=lines.map(([a,b,t])=>{const A=X(a),B=X(b);if(t==='e')return `<line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="${HOT}" stroke-width="2" stroke-dasharray="6 4" marker-start="url(#ar)" marker-end="url(#ar)"/>`;if(t==='t')return `<line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="#9aa0b4" stroke-width="1"/>`;if(t==='g')return `<line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="#8d9391" stroke-width="1" marker-start="url(#arg)" marker-end="url(#arg)"/>`;if(t)return `<line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="${t==='w'?'#6b4a2b':'#3e4fb8'}" stroke-width="1.3" marker-start="url(#ar${t})" marker-end="url(#ar${t})"/>`;return `<line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="${HOT}" stroke-width="3" marker-start="url(#ar)" marker-end="url(#ar)"/>`}).join('');
 s+=paths.map(z=>{const d='M'+z.pts.map(p=>X(p).map(v=>v.toFixed(1)).join(' ')).join('L');return z.t?`<path d="${d}" fill="none" stroke="${z.t==='w'?'#6b4a2b':'#3e4fb8'}" stroke-width="1.3" marker-start="url(#ar${z.t})" marker-end="url(#ar${z.t})"/>`:`<path d="${d}" fill="none" stroke="${HOT}" stroke-width="3" marker-start="url(#ar)" marker-end="url(#ar)"/>`}).join('');
 const dims={};
 s+=labels.map(l=>{const[x,y]=X([l.x,l.y]);
  if(l.cls==='bplen')return `<text x="${x}" y="${y+4}" transform="rotate(${l.deg} ${x} ${y})" text-anchor="middle" font-size="15" font-weight="700" fill="currentColor" paint-order="stroke" stroke="var(--soft)" stroke-width="4">${esc(l.plen*sc<46?l.short:l.t)}</text>`;
  if(l.cls==='wallg')return `<text x="${x}" y="${y+4}" transform="rotate(${l.deg} ${x} ${y})" text-anchor="middle" font-size="13" fill="#6b7472" paint-order="stroke" stroke="var(--soft)" stroke-width="4"${l.word?` data-word="${esc(l.word)}" data-ws="${l.ws}"`:''}>${esc(l.t)}</text>`;
if(l.cls==='cnr')return `<text x="${x}" y="${y+4}" text-anchor="middle" font-size="13" font-weight="700" fill="#8a6a3a">${esc(l.t)}</text>`;
if(l.cls==='bpid')return `<text x="${x}" y="${y+4}" transform="rotate(${l.deg} ${x} ${y})" text-anchor="middle" font-size="13" font-weight="700" fill="#000000">${esc(l.t)}</text>`;
  if(l.cls==='side')return `<text x="${x}" y="${y+6}" text-anchor="middle" font-size="16" font-weight="700" fill="#fff">${l.t}</text>`;
  if(l.cls==='edim')return `<text x="${x}" y="${y+5}" text-anchor="middle" font-size="15" font-weight="700" fill="${HOT}" paint-order="stroke" stroke="var(--soft)" stroke-width="4">${esc(l.t)}</text>`;
  if(l.cls==='wdim')return `<text x="${x}" y="${y+5}" transform="rotate(${l.deg} ${x} ${y})" text-anchor="middle" font-size="15" font-weight="700" fill="#6b4a2b" paint-order="stroke" stroke="var(--soft)" stroke-width="4">${esc(l.t)}</text>`;
  if(l.cls==='mdim')return l.t?`<text x="${x}" y="${y+5}" transform="rotate(${l.deg} ${x} ${y})" text-anchor="middle" font-size="15" font-weight="700" fill="#3e4fb8" paint-order="stroke" stroke="var(--soft)" stroke-width="4">${esc(l.t)}</text>`:'';
  if(l.cls==='dim'){const m=X(l.mid),o=l.vert?62:30;dims[l.key]=[m[0]-l.n[0]*o,m[1]-l.n[1]*o];if(wood||!l.t)return'';return `<text x="${x}" y="${y+5}" transform="rotate(${l.deg} ${x} ${y})" text-anchor="middle" font-size="15" font-weight="700" fill="currentColor" paint-order="stroke" stroke="var(--soft)" stroke-width="4"${l.word?` data-word="${esc(l.word)}" data-ws="${l.ws}"`:''}>${esc(l.t)}</text>`}
  return `<text x="${x}" y="${y+5}" text-anchor="middle" font-size="13" fill="currentColor" paint-order="stroke" stroke="var(--soft)" stroke-width="4">${esc(l.t)}</text>`}).join('');
 /* decision of 10/12 (sheet): the seat depth in a note circle, in the emptiest place of the plan */
 if(svg.dataset&&svg.dataset.wnote&&!mini){const polys=shapes.map(z=>z.arr.map(X)),lp=labels.map(l=>X([l.x,l.y])),inP=(p,q)=>{let c=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const[a,b]=q[i],[e,f]=q[j];if((b>p[1])!==(f>p[1])&&p[0]<(e-a)*(p[1]-b)/(f-b)+a)c=!c}return c},
   dSeg=(p,a,b)=>{const vx=b[0]-a[0],vy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*vx+(p[1]-a[1])*vy)/((vx*vx+vy*vy)||1)));return Math.hypot(p[0]-a[0]-t*vx,p[1]-a[1]-t*vy)};
  const A=X([x0,y0]),Bq=X([x1,y1]),R=36;let best=null;
  for(let gx=0;gx<=24;gx++)for(let gy=0;gy<=24;gy++){const p=[A[0]+(Bq[0]-A[0])*gx/24,A[1]+(Bq[1]-A[1])*gy/24];if(polys.some(q=>inP(p,q)))continue;let m=Math.min(p[0]-6,bw-6-p[0],p[1]-6,bh-6-p[1]);polys.forEach(q=>q.forEach((v,i)=>{m=Math.min(m,dSeg(p,v,q[(i+1)%q.length]))}));lp.forEach(v=>{m=Math.min(m,Math.hypot(p[0]-v[0],p[1]-v[1])-14)});if(!best||m>best.m)best={p,m}}
  if(best){const r=Math.max(24,Math.min(R,best.m-2)),[cx,cy]=best.p;s+=`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="#FAF3E3" stroke="#D1AF82" stroke-width="2"/><text x="${cx.toFixed(1)}" y="${(cy-r*.18).toFixed(1)}" text-anchor="middle" font-size="${(r*.3).toFixed(1)}" fill="#6b5a3a">عرض الخشب</text><text x="${cx.toFixed(1)}" y="${(cy+r*.38).toFixed(1)}" text-anchor="middle" font-size="${(r*.48).toFixed(1)}" font-weight="700" fill="#0A4040">${f1(d)} cm</text>`}}
 /* sheet plans (10/12): measures, piece names and measuring lines get fixed sizes on paper (data-pt / data-ptw, read by svgDraw) */
 if(svg.dataset&&svg.dataset.fixpt){const FP=JSON.parse(svg.dataset.fixpt);s=s.replace(/<text ([^>]*?)font-size="(\d+(?:\.\d+)?)"/g,(m,a,z)=>{const pt=z==='16'?FP.c:z==='13'?(/6b7472/.test(a)?FP.d*.85:FP.c):z==='15'?FP.d:null;return pt?`<text data-pt="${pt}" ${a}font-size="${z}"`:m});
  s=s.replace(/<text ([^>]*)>([^<]*\u200e cm)<\/text>/g,(m,a,t)=>`<text data-unit="1" ${a}>${t}</text>`);
  /* decision of 10/12: corner pieces without the black outline in the sheet plans */
  s=s.replace(/(<polygon [^>]*?) stroke="#16203a" stroke-width="1(?:\.5)?"/g,'$1');
  s=s.replace(/<line /g,`<line data-ptw="${FP.l}" `).replace(/<path d=/g,`<path data-ptw="${FP.l}" d=`).replace(/data-ptw="[\d.]+"( x1="[^"]*" y1="[^"]*" x2="[^"]*" y2="[^"]*" stroke="#9aa0b4")/g,`data-ptw="${FP.l/2}"$1`)}
 /* 17/12: a decoration piece with its armrest/box gets one circle around both — [x, y, radius] (radius 0 = the usual small circle) */
 if(svg.__items)svg.__marks=svg.__items.map(o=>{const c=X(at(o.k,o.p,d/2));if(!o.span)return c;const a=X(at(o.k,o.p-o.span/2,0)),b=X(at(o.k,o.p+o.span/2,d));return [c[0],c[1],Math.hypot(b[0]-a[0],b[1]-a[1])/2]});
 svg.innerHTML=s;
 if(wood){const ov=svg.parentElement.querySelector('.ov');if(isLF(it)&&dims.A&&dims.C&&dims.A[0]-dims.C[0]<112){const m=(dims.A[0]+dims.C[0])/2;dims.A[0]=m+56;dims.C[0]=m-56}if(ov)ov.querySelectorAll('.dimin').forEach(el=>{const p=dims[el.dataset.k];if(p){el.style.left=p[0]+'px';el.style.top=p[1]+'px'}})}}
function drawAll(){const it=edit!=null&&order.items[edit];if(!it||it.type!=='salon')return;document.querySelectorAll('svg[data-plan]').forEach(s=>drawPlan(s,it,s.dataset.hi||null,s.dataset.plan))}
const LEGEND=`<div class="legend"><span><i style="background:#8b6b4a;opacity:.7"></i>الخشب</span><span><i style="background:#5a6fd6"></i>الإسفنج</span><span><i style="background:#262b3d"></i>مسند / زاوية خشبية</span><span><i style="background:#6b4a2b"></i>بوكس</span></div>`;
const legendFor=it=>backT(it)?LEGEND.replace(/<\/div>$/,`<span><i style="background:${BACKC}"></i>الظهر</span></div>`):LEGEND;
const mini=(hi)=>`<div class="mini"><svg data-plan="mini" data-hi="${hi}" aria-hidden="true"></svg></div>`;

