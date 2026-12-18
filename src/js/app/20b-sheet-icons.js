/* ---- technical sheet icons: one small drawing per table, armrest and box, with its measurements ----
   Pure drawing helpers (data in → SVG text out), used by the department sheets. Print colours only. */
const SIC={line:'#16203a',wood:'#c9a27a',woodD:'#8a6a4a',dim:'#d9603b',mute:'#6b7280',bg:'#ffffff'};
const sicTxt=(x,y,t,o={})=>`<text x="${x}" y="${y}" text-anchor="${o.a||'middle'}" dominant-baseline="middle" font-size="${o.s||14}" font-weight="${o.w||700}" fill="${o.c||SIC.dim}" ${o.ns?'':`paint-order="stroke" stroke="${SIC.bg}" stroke-width="4"`}>${esc(String(t))}</text>`;
const sicSvg=(W,H,body)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Tajawal, Arial, sans-serif">${body}</svg>`;
/* a measurement line with ticks and its value */
function sicDim(x1,y1,x2,y2,t,off=0){const v=x1===x2,tk=6;
 return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${SIC.dim}" stroke-width="1.2"/>`
  +(v?`<line x1="${x1-tk}" y1="${y1}" x2="${x1+tk}" y2="${y1}" stroke="${SIC.dim}"/><line x1="${x2-tk}" y1="${y2}" x2="${x2+tk}" y2="${y2}" stroke="${SIC.dim}"/>`
     :`<line x1="${x1}" y1="${y1-tk}" x2="${x1}" y2="${y1+tk}" stroke="${SIC.dim}"/><line x1="${x2}" y1="${y2-tk}" x2="${x2}" y2="${y2+tk}" stroke="${SIC.dim}"/>`)
  +(t?sicTxt((x1+x2)/2+(v?off:0),(y1+y2)/2+(v?0:off),t):'')}
const sicCm=v=>num(v)?'\u2066'+f1(num(v))+' cm\u2069':'—';

/* table seen from above, with length / width (or diameter) and height */
function tableIconSVG(t,W=260,H=220,noq){const d=t.dims||{},L=num(d.l),Wd=num(d.w),Hh=num(d.h),sh=t.shape||(t.rd?'round':'rect');
 /* 15/12: octagons are measured between opposite sides; the regular one is drawn square */
 const cx=W/2,cy=H/2-14,maxW=W-90,maxH=H-110;let r=[maxW,maxH];
 if(sh==='round'||sh==='square'||sh==='oct')r=[Math.min(maxW,maxH),Math.min(maxW,maxH)];
 else if(L&&Wd){const k=Math.min(maxW/L,maxH/Wd);r=[L*k,Wd*k]}else r=[maxW,maxH*.62];
 const [w,h]=r,x0=cx-w/2,y0=cy-h/2,st=`fill="${SIC.wood}" stroke="${SIC.line}" stroke-width="1.6"`;
 let g='',dims='';
 if(sh==='round'){g=`<circle cx="${cx}" cy="${cy}" r="${w/2}" ${st}/>`;dims=sicDim(x0,cy,x0+w,cy,'القطر '+sicCm(L||Wd),-12)}
 else if(sh==='oval'){g=`<ellipse cx="${cx}" cy="${cy}" rx="${w/2}" ry="${h/2}" ${st}/>`;dims=sicDim(x0,y0-12,x0+w,y0-12,sicCm(L),-10)+sicDim(x0+w+14,y0,x0+w+14,y0+h,sicCm(Wd),28)}
 else if(sh==='oct'||sh==='octl'){const c=Math.min(w,h)*.2929,P=[[x0+c,y0],[x0+w-c,y0],[x0+w,y0+c],[x0+w,y0+h-c],[x0+w-c,y0+h],[x0+c,y0+h],[x0,y0+h-c],[x0,y0+c]].map(p=>p.map(n=>n.toFixed(1)).join(',')).join(' ');
  g=`<polygon points="${P}" ${st}/>`;
  dims=sh==='oct'?sicDim(x0,cy,x0+w,cy,sicCm(Wd||L),-12):sicDim(x0,y0-12,x0+w,y0-12,sicCm(L),-10)+sicDim(x0+w+14,y0,x0+w+14,y0+h,sicCm(Wd),28);
  if(num(t.cut))dims+=sicTxt(cx,y0+h+14,'قص الزوايا: '+sicCm(t.cut),{c:SIC.line,s:12,w:400})}
 else{g=`<rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="${sh?3:0}" ${st}${sh?'':' stroke-dasharray="6 4"'}/>`;
  dims=sicDim(x0,y0-12,x0+w,y0-12,sicCm(L),-10)+(sh==='square'?'':sicDim(x0+w+14,y0,x0+w+14,y0+h,sicCm(Wd),28))}
 const hl=Hh?sicTxt(cx,H-34,'الارتفاع: '+sicCm(Hh),{c:SIC.line,s:13}):'';
 const q=!noq&&(tbN(t)>1||+t.qty>1)?sicTxt(cx,H-14,[tbN(t)>1?tbSetTxt(t):'',+t.qty>1?'العدد: '+(+t.qty):''].filter(Boolean).join(' · '),{c:SIC.mute,s:12,w:400}):'';
 return sicSvg(W,H,g+dims+hl+q)}

/* armrest seen from the side, by its shape (straight / slant / curve), with its width */
function armIconSVG(shape,width,W=200,H=200){const x0=W/2-48,x1=W/2+48,yb=H-46,yt=22,st=`fill="${SIC.wood}" stroke="${SIC.line}" stroke-width="1.6"`;
 const p=shape==='slant'?`<path d="M${x0} ${yb} L${x0} ${yt+16} L${x1} ${yt} L${x1} ${yb} Z" ${st}/>`
  :shape==='curve'?`<path d="M${x0} ${yb} L${x0} ${yt+26} Q${x0} ${yt-6} ${W/2} ${yt} Q${x1} ${yt-6} ${x1} ${yt+26} L${x1} ${yb} Z" ${st}/>`
  :`<rect x="${x0}" y="${yt}" width="${x1-x0}" height="${yb-yt}" ${st}/>`;
 return sicSvg(W,H,`<line x1="18" y1="${yb}" x2="${W-18}" y2="${yb}" stroke="${SIC.mute}" stroke-dasharray="4 4"/>`+p+sicDim(x0,yb+16,x1,yb+16,sicCm(width),14))}

/* box (wooden storage block), seen from above, with its width */
function boxIconSVG(width,W=200,H=200){const x0=W/2-56,x1=W/2+56,y0=26,y1=H-50,st=`fill="${SIC.woodD}" stroke="${SIC.line}" stroke-width="1.6"`;
 return sicSvg(W,H,`<rect x="${x0}" y="${y0}" width="${x1-x0}" height="${y1-y0}" rx="3" ${st}/><line x1="${x0+8}" y1="${y0+10}" x2="${x1-8}" y2="${y0+10}" stroke="${SIC.bg}" stroke-width="1.4"/>`
  +sicTxt(W/2,(y0+y1)/2+4,'بوكس',{c:SIC.bg,s:13,w:700,ns:1})+sicDim(x0,y1+16,x1,y1+16,sicCm(width),14))}
