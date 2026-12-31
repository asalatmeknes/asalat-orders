/* ---- logo image (original file, not redrawn) ---- */
async function pImg(src){const im=new Image();im.src=src;await (im.decode?im.decode().catch(()=>new Promise(r=>{im.onload=im.onerror=r})):new Promise(r=>{im.onload=im.onerror=r}));const w=im.naturalWidth,h=im.naturalHeight;if(!w)return null;
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;const cx=cv.getContext('2d');cx.drawImage(im,0,0);const d=cx.getImageData(0,0,w,h).data,rgb=new Uint8Array(w*h*3),a=new Uint8Array(w*h);
 for(let i=0,j=0,k=0;i<d.length;i+=4){rgb[j++]=d[i];rgb[j++]=d[i+1];rgb[j++]=d[i+2];a[k++]=d[i+3]}return{w,h,rgb,a}}
async function zDeflate(u){if(typeof CompressionStream==='undefined')return null;try{const cs=new CompressionStream('deflate'),wr=cs.writable.getWriter();wr.write(u);wr.close();return new Uint8Array(await new Response(cs.readable).arrayBuffer())}catch(e){return null}}
/* ---- assemble the PDF file ---- */
async function pdfBytes(P,meta={}){const enc=new TextEncoder(),objs=[null],add=o=>{objs.push(o);return objs.length-1};
 const stream=async(dict,data,raw)=>{let u=typeof data==='string'?enc.encode(data):data;const z=raw?null:await zDeflate(u);return[`<< ${dict} /Length ${(z||u).length}${z?' /Filter /FlateDecode':''} >>\nstream\n`,z||u,'\nendstream']};
 const F=pfLoad(),fontRef={};
 for(const k of['r','b']){const fm=P.fm[k];if(!fm.size)continue;const f=F[k],sc=1000/f.upm,name=k==='r'?'/ASLTMA+DejaVuSans':'/ASLTMB+DejaVuSans-Bold',gl=[...fm.keys()].sort((a,b)=>a-b);
  const ff=add(await stream(`/Length1 ${f.u.length}`,f.u));
  const fd=add(`<< /Type /FontDescriptor /FontName ${name} /Flags 4 /FontBBox [${f.bb.map(v=>Math.round(v*sc)).join(' ')}] /ItalicAngle 0 /Ascent ${Math.round(f.asc*sc)} /Descent ${Math.round(f.dsc*sc)} /CapHeight ${Math.round(f.asc*sc)} /StemV ${k==='b'?120:80} /FontFile2 ${ff} 0 R >>`);
  const lig=new Set(Array.from({length:8},(_,j)=>f.map.get(0xFEF5+j))),Wd=gl.map(g=>`${g} [${g>=f.ng?Math.round(f.adv[f.map.get(0xFEF5+g-f.ng)]*sc/2):lig.has(g)?Math.round(f.adv[g]*sc/2):Math.round(f.adv[g]*sc)}]`).join(' '),mx=gl[gl.length-1],c2g=new Uint8Array((mx+1)*2),sp=f.map.get(32)||3;for(let c=0;c<=mx;c++){const g=c>=f.ng?sp:c;c2g[c*2]=g>>8;c2g[c*2+1]=g&255}const cg=add(await stream('',c2g));
  const cid=add(`<< /Type /Font /Subtype /CIDFontType2 /BaseFont ${name} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${fd} 0 R /DW 1000 /W [${Wd}] /CIDToGIDMap ${cg} 0 R >>`);
  let cm='/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n';
  for(let i=0;i<gl.length;i+=100){const ch=gl.slice(i,i+100);cm+=`${ch.length} beginbfchar\n`+ch.map(g=>`<${g.toString(16).padStart(4,'0')}> <${u16(fm.get(g))}>`).join('\n')+'\nendbfchar\n'}
  cm+='endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend';const tu=add(await stream('',cm));
  fontRef[k]=add(`<< /Type /Font /Subtype /Type0 /BaseFont ${name} /Encoding /Identity-H /DescendantFonts [${cid} 0 R] /ToUnicode ${tu} 0 R >>`)}
 let imRef=0,im2=0;if(P.img){const I=P.img,sm=add(await stream(`/Type /XObject /Subtype /Image /Width ${I.w} /Height ${I.h} /ColorSpace /DeviceGray /BitsPerComponent 8`,I.a));imRef=add(await stream(`/Type /XObject /Subtype /Image /Width ${I.w} /Height ${I.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /SMask ${sm} 0 R`,I.rgb));
  if(P.gold){const g=new Uint8Array(I.rgb.length);for(let i=0;i<g.length;i+=3){g[i]=0xD1;g[i+1]=0xAF;g[i+2]=0x82}im2=add(await stream(`/Type /XObject /Subtype /Image /Width ${I.w} /Height ${I.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /SMask ${sm} 0 R`,g))}}
 /* photos of a follow-up sheet (JPEG as is) */
 const phR=[];for(const ph of P.photos||[])phR.push(add(await stream(`/Type /XObject /Subtype /Image /Width ${ph.w} /Height ${ph.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`,ph.jpg,true)));
 const gsD=[...P.gs.entries()].map(([k,n])=>{if(k==='sat')return `/${n} << /Type /ExtGState /BM /Saturation >>`;const[ca,CA]=k.split('_');return `/${n} << /Type /ExtGState /ca ${ca} /CA ${CA} >>`}).join(' ');
 const res=`<< /Font << ${Object.entries(fontRef).map(([k,r])=>`/F${k} ${r} 0 R`).join(' ')} >>${imRef||phR.length?` /XObject << ${imRef?`/Im1 ${imRef} 0 R`:''}${im2?` /Im2 ${im2} 0 R`:''}${phR.map((r,i)=>` /Ph${i} ${r} 0 R`).join('')} >>`:''}${gsD?` /ExtGState << ${gsD} >>`:''} >>`,resRef=add(res);
 const pagesRef=add(null),kids=[];
 for(const pg of P.pages){const ct=add(await stream('',pg.ops.join('')));const an=pg.links.map(l=>add(`<< /Type /Annot /Subtype /Link /Rect [${[l.x1,l.y1,l.x2,l.y2].map(nf).join(' ')}] /Border [0 0 0] /A << /Type /Action /S /URI /URI (${String(l.url).replace(/[\\()]/g,'\\$&').replace(/[^\x20-\x7e]/g,'')}) >> >>`));
  kids.push(add(`<< /Type /Page /Parent ${pagesRef} 0 R /MediaBox [0 0 ${nf(P.pw||PW)} ${nf(P.ph||PH)}] /Resources ${resRef} 0 R /Contents ${ct} 0 R${an.length?` /Annots [${an.map(a=>a+' 0 R').join(' ')}]`:''} >>`))}
 objs[pagesRef]=`<< /Type /Pages /Kids [${kids.map(k=>k+' 0 R').join(' ')}] /Count ${kids.length} >>`;
 const info=add(`<< /Title <FEFF${u16(meta.title||'')}> /Author <FEFF${u16('أصالة مكناس')}> /Producer (Asalat orders V5) >>`);
 const cat=add(`<< /Type /Catalog /Pages ${pagesRef} 0 R /Lang (ar) /ViewerPreferences << /Direction /R2L /DisplayDocTitle true >> >>`);
 const chunks=[],offs=[];let len=0;const put=x=>{const b=typeof x==='string'?enc.encode(x):x;chunks.push(b);len+=b.length};
 put('%PDF-1.7\n');put(new Uint8Array([37,226,227,207,211,10]));
 for(let n=1;n<objs.length;n++){offs[n]=len;put(`${n} 0 obj\n`);[].concat(objs[n]).forEach(put);put('\nendobj\n')}
 const xr=len;put(`xref\n0 ${objs.length}\n0000000000 65535 f \n`);for(let n=1;n<objs.length;n++)put(String(offs[n]).padStart(10,'0')+' 00000 n \n');
 put(`trailer\n<< /Size ${objs.length} /Root ${cat} 0 R /Info ${info} 0 R >>\nstartxref\n${xr}\n%%EOF`);
 const out=new Uint8Array(len);let o=0;chunks.forEach(c=>{out.set(c,o);o+=c.length});return out}
/* ---- layout blocks ---- */
const XR=PW-PMG;
function bGap(h){return{gap:h}}
function bHead(t,o={}){return{h:28,keep:true,head:t,draw:(P,pg,y)=>{pText(P,pg,t,XR,y-17,{size:PFS.h,bold:true,color:PC.g,align:'r'});pLine(pg,PMG,y-24,XR,y-24,PC.go,1)}}}
function bCont(t){return{h:20,draw:(P,pg,y)=>pText(P,pg,t+' (تابع)',XR,y-13,{size:PFS.sm,bold:true,color:PC.m,align:'r'})}}
/* cell: string | {t,b,c,link,sub,swatch,box} */
function tblBlocks(title,cols,head,rows,o={}){const xs=[];let x=XR;cols.forEach(c=>{const w=c*PCW;xs.push([x-w,x]);x-=w});
 const cellLines=(c,i)=>{const cc=typeof c==='object'&&c?c:{t:c};if(cc.box)return{cc,ls:[],sub:[]};const pad=(cc.swatch?18:0)+8;return{cc,ls:tWrap(cc.t,cc.b,cc.size||PFS.body,xs[i][1]-xs[i][0]-pad),sub:cc.sub?tWrap(cc.sub,false,PFS.sm,xs[i][1]-xs[i][0]-8):[]}};
 const mk=(cells,isHead)=>{const L=cells.map(cellLines),fz=isHead?PFS.th:PFS.body,lh=fz*1.3,h=Math.max(...L.map(l=>l.ls.length*((l.cc.size||fz)*1.3)+l.sub.length*PFS.sm*1.3),lh)+12;
  return{h,keep:!!isHead,draw:(P,pg,y)=>{if(isHead)pRect(pg,PMG,y-h,PCW,h,{fill:PC.iv});
   L.forEach((l,i)=>{const[x0,x1]=xs[i],z=isHead?PFS.th:(l.cc.size||PFS.body);let yy=y-6-z*.95;
    if(l.cc.box){pRect(pg,(x0+x1)/2-6,y-h/2-6,12,12,{stroke:PC.g,lw:1});return}
    let xr=x1-4;if(l.cc.swatch){const hk=l.cc.hatch;/* 18/12: fabric squares drawn like the plans — A diagonal lines, B cross, C light grey */if(hk){const bx0=xr-12,bx=MIR()?PW-bx0-12:bx0,by=yy-1,ln=(a,b,c,e)=>`${nf(a)} ${nf(b)} m ${nf(c)} ${nf(e)} l S `;let o=`q ${hk==='C'?hx('#E4E4E4'):'1 1 1'} rg ${nf(bx)} ${nf(by)} 12 12 re f ${nf(bx)} ${nf(by)} 12 12 re W n ${hx('#111111')} RG .45 w `;if(hk==='D')for(let t=2;t<12;t+=3)o+=ln(bx,by+t,bx+12,by+t);else if(hk!=='C')for(let t=-12;t<=12;t+=hk==='B'?4:3){o+=ln(bx+t,by,bx+t+12,by+12);if(hk==='B')o+=ln(bx+t,by+12,bx+t+12,by)}pg.ops.push(o+'Q\n');pRect(pg,bx0,by,12,12,{stroke:'#111111',lw:.7})}else pRect(pg,xr-12,yy-1,12,12,{fill:l.cc.swatch,stroke:'#6f5a35',lw:.6});xr-=18}
    l.ls.forEach(t=>{pText(P,pg,t,xr,yy,{size:z,bold:isHead?false:l.cc.b,color:isHead?PC.m:(l.cc.c||PC.t),align:'r',link:l.cc.link});if(l.cc.link)pLine(pg,xr-tW(t,l.cc.b,z),yy-2,xr,yy-2,l.cc.c||PC.g,.6);yy-=z*1.3});
    l.sub.forEach(t=>{pText(P,pg,t,xr,yy,{size:PFS.sm,color:PC.m,align:'r'});yy-=PFS.sm*1.3})});
   pLine(pg,PMG,y-h,XR,y-h,PC.l,.7)}}};
 const out=[];if(title)out.push(bHead(title));const hb=head?mk(head,true):null;if(hb)out.push(hb);
 rows.forEach(r=>{const b=mk(r,false);b.tbl={head:hb,title};out.push(b)});return out}
/* PDF19: each salon diagram on its own full-width row — dark-green title bar, diagram on the left,
   measurement table on the right; never split between pages, never shrunk to fit */
function bPlanSec(title,mk,rows,badge,big){rows=rows.slice().sort((p,q)=>String(p[0]).localeCompare(String(q[0]),'en',{numeric:true}));const m0=mk();let cr=null;try{cr=svgCrop(m0.sv,10)}finally{m0.done()}const barH=30,gap=12,dw=rows.length?PCW*.58:PCW-16,tw=PCW-dw-gap-14,dh=Math.min(dw*(cr?cr.h/cr.w:290/360),big?520:330),cz=16,vz=17,sz=10,rg=7,cw=Math.max(46,tw*.28);
 const R=rows.map(r=>{const sub=r[2]?tWrap(r[2],false,sz,tw-cw-16):[],code=tWrap(r[0],true,r[0].length>4?12:cz,cw-8);return{r,sub,code,h:Math.max(32,Math.max(code.length,1)*16+10,vz*1.25+12+sub.length*sz*1.3)}});
 const th=R.reduce((t,r)=>t+r.h+rg,0)-rg,bodyH=Math.max(dh,th)+16,h=barH+bodyH+4;
 return{h,diag:true,draw:(P,pg,y,sc=1)=>{const bh=bodyH*sc;pRect(pg,PMG,y-barH-bh,PCW,barH+bh,{stroke:PC.l,lw:1,r:8});pRect(pg,PMG,y-barH,PCW,barH,{fill:PC.g,r:8});pRect(pg,PMG,y-barH,PCW,10,{fill:PC.g});
  pText(P,pg,title,PW/2,y-20,{size:16,bold:true,color:'#FFFFFF',align:'c'});
  /* decision of 10/12: the wood width as a badge in the title bar */
  if(badge){const bw=tW(badge,true,12)+22;pRect(pg,PMG+10,y-barH+6,bw,barH-12,{fill:'#FAF3E3',r:9});pText(P,pg,badge,PMG+10+bw/2,y-19,{size:12,bold:true,color:'#4A3520',align:'c'})}
  const top=y-barH-8,dhh=Math.min(dh,bh-16),m=mk();try{svgDraw(P,pg,m.sv,PMG+8,top-Math.max(0,(bh-16-dhh)/2),dw,dhh,cr)}finally{m.done()}
  const t1=XR-10,t0=t1-tw;let yy=top-Math.max(0,(bh-16-th)/2);
  R.forEach(({r,sub,code,h:rh})=>{pRect(pg,t0,yy-rh,tw,rh,{fill:'#F1E9DA',stroke:'#E2D6BF',lw:.6,r:7});pRect(pg,t1-cw,yy-rh,cw,rh,{fill:PC.g,r:7});
   const cs=r[0].length>4?12:cz;code.forEach((t,q)=>pText(P,pg,t,t1-cw/2,yy-rh/2-cs*.35+(code.length-1)*8-q*16,{size:cs,bold:true,color:'#FFFFFF',align:'c',rtl:!/^[A-Z0-9-]+$/.test(r[0])}));
   const vx=t0+(tw-cw)/2;pText(P,pg,r[1],vx,yy-(sub.length?vz+4:rh/2+vz*.35),{size:vz,bold:true,color:PC.t,align:'c',rtl:false});
   sub.forEach((t,q)=>pText(P,pg,t,vx,yy-vz-8-sz*1.3*(q+1),{size:sz,color:PC.m,align:'c'}));yy-=rh+rg})}}}
/* decision of 10/12: one diagram per page — the plan as large as the page allows, its table under it in rows of three */
/* 18/12: cards=true — «سطور معنونة» cards under the plan, up to 4 in a row: rows are [title,[[label,value,bold],…]] */
function bPlanPage(title,mk,rows,cards){if(!cards)rows=rows.slice().sort((p,q)=>String(p[0]).localeCompare(String(q[0]),'en',{numeric:true}));const m0=mk();let cr=null;try{cr=svgCrop(m0.sv,10)}finally{m0.done()}
 const barH=30,cols=cards?4:3,gx=8,gy=6,cw=(PCW-16-gx*(cols-1))/cols,kw=Math.min(64,cw*.36),vz=15,sz=9,R=rows.map(r=>{const code=tWrap(r[0],true,r[0].length>4?11:14,kw-6),sub=r[2]?tWrap(r[2],false,sz,cw-kw-10):[];return{r,code,sub,h:cards?18+r[1].length*16.5:Math.max(30,code.length*14+10,vz*1.25+12+sub.length*sz*1.3)}}),
  lines=[];for(let k=0;k<R.length;k+=cols)lines.push(R.slice(k,k+cols));const tH=lines.reduce((t,l)=>t+Math.max(...l.map(x=>x.h))+gy,0),avail=PH-PMG-6-PBOT,dw=PCW-16,dh=Math.max(200,Math.min(dw*(cr?cr.h/cr.w:290/360),avail-barH-tH-36)),h=barH+dh+tH+30;
 return{h,diag:true,draw:(P,pg,y,sc=1)=>{const H=(h-barH)*sc;pRect(pg,PMG,y-barH-H,PCW,barH+H,{stroke:PC.l,lw:1,r:8});pRect(pg,PMG,y-barH,PCW,barH,{fill:PC.g,r:8});pRect(pg,PMG,y-barH,PCW,10,{fill:PC.g});
  pText(P,pg,title,PW/2,y-20,{size:16,bold:true,color:'#FFFFFF',align:'c'});const dhh=dh*sc,top=y-barH-10,m=mk();try{svgDraw(P,pg,m.sv,PMG+8,top,dw,dhh,cr)}finally{m.done()}
  let yy=top-dhh-12;lines.forEach(l=>{const lh=Math.max(...l.map(x=>x.h));l.forEach(({r,code,sub},i)=>{const x1=XR-8-i*(cw+gx),x0=x1-cw;if(cards){/* decision of 18/12 (model 4 «سطور معنونة»): the place in a black head, then a named line each for length, height, thickness and count */
     const HH=18,RH=16.5;pRect(pg,x0,yy-lh,cw,lh,{fill:'#FFFFFF',stroke:'#111111',lw:1.4,r:6});pRect(pg,x0,yy-HH,cw,HH,{fill:'#111111',r:6});pRect(pg,x0,yy-HH,cw,HH/2,{fill:'#111111'});pText(P,pg,r[0],x0+cw/2,yy-13.5,{size:12.5,bold:true,color:'#FFFFFF',align:'c',rtl:false});
     r[1].forEach(([l,v,b],q)=>{const ty=yy-HH-q*RH;if(q)pg.ops.push(`q ${hx('#BBBBBB')} RG .5 w ${nf(MIR()?PW-x0-cw:x0)} ${nf(ty)} m ${nf(MIR()?PW-x0:x0+cw)} ${nf(ty)} l S Q\n`);pText(P,pg,l,x1-7,ty-RH/2-3.5,{size:10.5,color:'#111111',align:'r'});pText(P,pg,v,x0+7,ty-RH/2-(b?4.5:3.5),{size:b?(String(v).length>14?9.5:String(v).length>12?10.5:String(v).length>8?11.5:13):10.5,bold:!!b,color:'#111111',align:'l',rtl:false})});
     return}pRect(pg,x0,yy-lh,cw,lh,{fill:'#F1E9DA',stroke:'#E2D6BF',lw:.6,r:7});pRect(pg,x1-kw,yy-lh,kw,lh,{fill:PC.g,r:7});
   const cs=r[0].length>4?11:14;code.forEach((t,q)=>pText(P,pg,t,x1-kw/2,yy-lh/2-cs*.35+(code.length-1)*7-q*14,{size:cs,bold:true,color:'#FFFFFF',align:'c',rtl:!/^[A-Z0-9-]+$/.test(r[0])}));
   const vx=x0+(cw-kw)/2;pText(P,pg,r[1],vx,yy-(sub.length?vz+4:lh/2+vz*.35),{size:vz,bold:true,color:PC.t,align:'c',rtl:false});sub.forEach((t,q)=>pText(P,pg,t,vx,yy-vz-8-sz*1.3*(q+1),{size:sz,color:PC.m,align:'c'}))});yy-=lh+gy})}}}
/* decision of 10/12: arms and boxes page — the seating plan, a circle on each arm/box (ends and middle), an arrow to a card
   with the piece's picture, its kind and its width, the card placed on the side of the plan nearest to the piece */
/* decision of 17/12 (variant «أ»): the plan takes the whole page width and the cards sit in a row under it, each with an arrow from its circle */
let ARMSLAY='below';
/* decision of 18/12: an optional «foot» block (the corners) at the bottom of the same page, under the arms and boxes */
function bArmsPage(title,mk,items,foot){const NUM=ARMSLAY==='num',BEL=ARMSLAY==='below';const m0=mk();let cr=null,mk0=[];try{cr=svgCrop(m0.sv,10);mk0=(m0.sv.__marks||[]).slice()}finally{m0.done()}if(!cr||!items.length)return{h:0,draw:()=>{}};
 const avail=PH-PMG-6-PBOT,h=avail-4,barH=30,cw=140,ch=150,gap=26,cx0=cr.x+cr.w/2,cy0=cr.y+cr.h/2;
 const S=items.map((o,i)=>{const p=mk0[i]||[cx0,cy0],dx=(p[0]-cx0)/cr.w,dy=(p[1]-cy0)/cr.h;return{o,p,n:i+1,sd:NUM?'N':BEL?'B':Math.abs(dx)>=Math.abs(dy)?(dx<0?'L':'R'):(dy<0?'T':'B')}}),has=k=>S.some(x=>x.sd===k),per=BEL?(S.length===4&&S.some(x=>x.o.mid)?4:Math.min(3,Math.max(2,S.length))):4,gw=BEL?Math.min(160,(PCW-20-(per-1)*14)/per):(PCW-20-(per-1)*10)/per,rowsN=Math.ceil(S.length/per);
 return{h,diag:true,draw:(P,pg,y)=>{PMIR_OFF++;try{const FH=foot?foot.h+10:0,x0=PMG,x1=PMG+PCW,yb=y-h+FH;pRect(pg,x0,yb,PCW,h-FH,{stroke:PC.l,lw:1,r:8});pRect(pg,x0,y-barH,PCW,barH,{fill:PC.g,r:8});pRect(pg,x0,y-barH,PCW,10,{fill:PC.g});
  pText(P,pg,title,PW/2,y-20,{size:16,bold:true,color:'#FFFFFF',align:'c'});
  const bx0=x0+10+(has('L')?cw+gap:0),bx1=x1-10-(has('R')?cw+gap:0),by1=y-barH-10-(has('T')?ch+gap:0),by0=yb+10+(BEL?rowsN*(ch+12)+gap:(has('B')?ch+gap:0)+(NUM?rowsN*(ch+10)+6:0)),bw=bx1-bx0,bh=by1-by0;
  const sc=Math.min(bw/cr.w,bh/cr.h),ox=bx0+(bw-cr.w*sc)/2-cr.x*sc,oy=by1-(bh-cr.h*sc)/2+cr.y*sc,T=p=>[ox+p[0]*sc,oy-p[1]*sc];
  const m=mk();try{svgDraw0(P,pg,m.sv,bx0,by1,bw,bh,cr)}finally{m.done()}
  const place=(L,axis,lo,hi,size)=>{L.sort((a,b)=>a.q[axis]-b.q[axis]);let last=lo-1e9;L.forEach(z=>{let v=Math.max(lo,Math.min(hi-size,z.q[axis]-size/2));if(v<last+size+8)v=last+size+8;z.v=v;last=v});const over=last+size-hi;if(over>0)L.forEach(z=>z.v-=over)};
  S.forEach(z=>z.q=T(z.p));const qx0=ox+cr.x*sc,qx1=ox+(cr.x+cr.w)*sc,qy1=oy-cr.y*sc,qy0=oy-(cr.y+cr.h)*sc;
  /* cards sit right next to the drawn plan, not at the page edge */
  if(BEL){const O=S.slice().sort((a,b)=>a.q[0]-b.q[0]);O.forEach((z,i)=>{const r=Math.floor(i/per),c=i%per,inRow=Math.min(per,O.length-r*per),w0=inRow*gw+(inRow-1)*14,start=PW/2-w0/2;z.cw=gw;z.cx=start+c*(gw+14);z.cy=by0-gap-(r+1)*(ch+12)+12})}
  else ['T','B'].forEach(k=>{const L=S.filter(z=>z.sd===k);place(L,0,x0+10,x1-10,cw);L.forEach(z=>{z.cx=z.v;z.cy=k==='T'?Math.min(y-barH-10-ch,qy1+gap):Math.max(yb+10,qy0-gap-ch)})});
  ['L','R'].forEach(k=>{const L=S.filter(z=>z.sd===k);place(L,1,Math.max(by0,qy0),Math.min(by1,qy1),ch);L.forEach(z=>{z.cy=z.v;z.cx=k==='L'?Math.max(x0+10,qx0-gap-cw):Math.min(x1-10-cw,qx1+gap)})});
  if(NUM)S.forEach((z,i)=>{const r=Math.floor(i/per),c=i%per,inRow=Math.min(per,S.length-r*per),w0=inRow*gw+(inRow-1)*10,start=PW/2+w0/2;z.cw=gw;z.cx=start-(c+1)*gw-c*10;z.cy=by0-6-(r+1)*(ch+10)+10});
  /* 18/12: the arms page is not coloured — circles and arrows black, pictures grey, card rows grey/black like the plan */
  const RED='#111111',circ=(x,yy,r)=>{const k=r*.5523;return `${nf(x+r)} ${nf(yy)} m ${nf(x+r)} ${nf(yy+k)} ${nf(x+k)} ${nf(yy+r)} ${nf(x)} ${nf(yy+r)} c ${nf(x-k)} ${nf(yy+r)} ${nf(x-r)} ${nf(yy+k)} ${nf(x-r)} ${nf(yy)} c ${nf(x-r)} ${nf(yy-k)} ${nf(x-k)} ${nf(yy-r)} ${nf(x)} ${nf(yy-r)} c ${nf(x+k)} ${nf(yy-r)} ${nf(x+r)} ${nf(yy-k)} ${nf(x+r)} ${nf(yy)} c`};
  S.forEach(z=>{const[px,py]=z.q,r=z.p[2]?Math.max(13,z.p[2]*sc+4):13,tx=z.sd==='L'?z.cx+cw:z.sd==='R'?z.cx:z.cx+(z.cw||cw)/2,ty=z.sd==='T'?z.cy:z.sd==='B'?z.cy+ch:z.cy+ch/2,dx=tx-px,dy=ty-py,dl=Math.hypot(dx,dy)||1,ux=dx/dl,uy=dy/dl,sx=px+ux*r,sy=py+uy*r,ex=tx-ux*3,ey=ty-uy*3,ah=8;
   pg.ops.push(`q ${hx(RED)} RG 2.2 w ${circ(px,py,r)} S Q\n`);if(NUM){pg.ops.push(`q ${hx(RED)} rg ${circ(px+r,py+r,8)} f Q\n`);pText(P,pg,String(z.n),px+r,py+r-3.5,{size:10,bold:true,color:'#FFFFFF',align:'c',rtl:false});return}pg.ops.push(`q ${hx(RED)} RG 1.6 w ${nf(sx)} ${nf(sy)} m ${nf(ex-ux*ah)} ${nf(ey-uy*ah)} l S Q\n`);
   pg.ops.push(`q ${hx(RED)} rg ${nf(ex)} ${nf(ey)} m ${nf(ex-ux*ah-uy*ah*.5)} ${nf(ey-uy*ah+ux*ah*.5)} l ${nf(ex-ux*ah+uy*ah*.5)} ${nf(ey-uy*ah-ux*ah*.5)} l f Q\n`)});
  S.forEach(z=>{const{o}=z,x=z.cx,yy=z.cy,cw=z.cw||140;pRect(pg,x,yy,cw,ch,{fill:'#FFFFFF',stroke:'#D9C9A8',lw:1.2,r:8});const ps=86,ix=x+(cw-ps)/2,iy=yy+ch-10-ps;
   if(o.ph){P.photos=P.photos||[];let k=P.photos.indexOf(o.ph);if(k<0){P.photos.push(o.ph);k=P.photos.length-1}/* 18/12: the picture was mirrored the wrong way (a right armrest shown as a left one) */const fl=!(z.q[0]>(ox+(cr.x+cr.w/2)*sc));pg.ops.push(fl?`q ${nf(-ps)} 0 0 ${nf(ps)} ${nf(ix+ps)} ${nf(iy)} cm /Ph${k} Do Q\n`:`q ${nf(ps)} 0 0 ${nf(ps)} ${nf(ix)} ${nf(iy)} cm /Ph${k} Do Q\n`);P.gs.set('sat','GSAT');pg.ops.push(`q /GSAT gs .5 g ${nf(ix)} ${nf(iy)} ${nf(ps)} ${nf(ps)} re f Q\n`)}
   else if(o.decor){pRect(pg,ix,iy+ps*.3,ps,ps*.4,{fill:'#F2E8D5',stroke:'#B39B76',lw:1.2,r:3});pText(P,pg,'فارغ',x+cw/2,iy+ps/2-4,{size:11,bold:true,color:'#8a6f45',align:'c'})}
   else{pRect(pg,ix,iy,ps,ps,{fill:'#FBF1E4',stroke:PC.dgo,lw:1,r:6});tWrap(o.warn||'',true,10,ps-8).forEach((t,q)=>pText(P,pg,t,x+cw/2,iy+ps/2+6-q*13,{size:10,bold:true,color:PC.dgo,align:'c'}))}
   if(NUM){pg.ops.push(`q ${hx(RED)} rg ${circ(x+cw-14,yy+ch-14,10)} f Q\n`);pText(P,pg,String(z.n),x+cw-14,yy+ch-18.5,{size:12,bold:true,color:'#FFFFFF',align:'c',rtl:false})}
   if(o.dc){const rw=cw-16,rx=x+8,row=(y0,bg,fg,lb,v)=>{pRect(pg,rx,y0,rw,19,{fill:bg,r:4});pText(P,pg,lb,rx+rw-6,y0+5.5,{size:lb.length>6?9.5:11.5,bold:true,color:fg,align:'r'});pText(P,pg,v,rx+5,y0+5,{size:lb.length>6?12:13.5,bold:true,color:fg,rtl:false})};row(yy+28,'#E4E4E4','#111111','الديكور',o.dc);row(yy+6,'#111111','#FFFFFF',o.an,o.aw)}else {const nl=o.name.startsWith('قطعة ديكور + ')&&o.name.includes(' · ')?o.name.split(' · '):[o.name];nl.forEach((t,q)=>pText(P,pg,t,x+cw/2,yy+30+(nl.length-1-q)*13+(o.nt?7:0),{size:12,bold:true,color:PC.g,align:'c'}))}if(o.nt)pText(P,pg,o.nt,x+cw/2,yy+6,{size:Math.min(9.5,9.5*(cw-8)/Math.max(1,tW(trText(o.nt,pdfLang()),true,9.5))),bold:true,color:PC.t,align:'c'});if(!o.dc)pText(P,pg,o.w,x+cw/2,yy+12+(o.nt?9:0),{size:15,bold:true,color:PC.t,align:'c',rtl:false})})}finally{PMIR_OFF--}if(foot)foot.draw(P,pg,y-h+foot.h)}}}
function bWoodBox(lines){const z=20,h=24+lines.length*30;return{h,keep:false,draw:(P,pg,y)=>{pRect(pg,PMG,y-h+6,PCW,h-6,{fill:'#F3F3F1',stroke:PC.l,lw:.8,r:8});
  lines.forEach(([k,v],q)=>{const yy=y-26-q*30;pText(P,pg,k,PW/2+30,yy,{size:17,bold:true,color:PC.g,align:'l',rtl:true});pText(P,pg,v,PW/2-10,yy,{size:k==='عرض الخشب:'?24:16,bold:true,color:PC.g,align:'r',rtl:false})})}}}
/* diagrams side by side (never split between pages) */
function bDiag(items,cols){const n=cols||items.length,gap=12,w=(PCW-gap*(n-1))/n,hs=items.map(d=>d.blank?0:d.text?(n>3?40:52):w*(d.h/d.w)),capH=items.some(d=>d.cap)?20:0,h=capH+Math.max(...hs)+10;
 return{h,diag:true,draw:(P,pg,y,sc=1)=>{items.forEach((d,i)=>{const x1=XR-i*(w+gap),x0=x1-w;if(d.blank)return;
  if(d.cap){let fs=n>3?PFS.cap-1.5:PFS.cap;/* 18/12: a long caption gets smaller instead of being cut */while(fs>7.5&&tW(trText(d.cap,pdfLang()),true,fs)>w-4)fs-=.5;const ls=tWrap(d.cap,true,fs,w-4);pText(P,pg,ls[0],x1-2,y-13,{size:fs,bold:true,color:PC.g,align:'r'})}
  const top=y-capH,bh=(h-capH-10)*sc;pRect(pg,x0,top-bh-6,w,bh+6,{stroke:PC.l,lw:.8,r:6});
  if(d.text){const fz=n>3?PFS.sm:PFS.body;if(d.warn)pRect(pg,x0,top-bh-6,w,bh+6,{fill:'#FBF1E4',stroke:PC.dgo,lw:1,r:6});const tl=tWrap(d.text,true,fz,w-12);tl.forEach((l,j)=>pText(P,pg,l,(x0+x1)/2,top-bh/2-8+(tl.length-1)*fz*.65-j*fz*1.3,{size:fz,bold:true,color:d.warn?PC.dgo:PC.t,align:'c'}));return}
  if(d.ph){P.photos=P.photos||[];let k=P.photos.indexOf(d.ph);if(k<0){P.photos.push(d.ph);k=P.photos.length-1}const s=Math.min(w-16,bh-30),ix=(x0+x1)/2-s/2,xx=MIR()?PW-ix-s:ix;pg.ops.push(d.flip?`q ${nf(-s)} 0 0 ${nf(s)} ${nf(xx+s)} ${nf(top-6-s)} cm /Ph${k} Do Q\n`:`q ${nf(s)} 0 0 ${nf(s)} ${nf(xx)} ${nf(top-6-s)} cm /Ph${k} Do Q\n`);if(d.sub)pText(P,pg,d.sub,(x0+x1)/2,top-bh+4,{size:PFS.body,bold:true,color:PC.t,align:'c'});return}
  const m=d.mk();try{svgDraw(P,pg,m.sv,x0+3,top-3,w-6,bh)}finally{m.done()}})}}}
function bLegend(bk){const it=[['wood','الخشب'],['sponge','الإسفنج'],['arm','مسند / زاوية خشبية'],['box','بوكس']];if(bk)it.push(['back','الظهر']);return{h:24,draw:(P,pg,y)=>{let x=XR;it.forEach(([k,t])=>{const yy=y-17;
  if(k==='wood'){pRect(pg,x-14,yy-2,14,12,{fill:'#e6d1b0'});hatch(pg,[['M',x-14,yy-2],['L',x,yy-2],['L',x,yy+10],['L',x-14,yy+10],['Z']],[1,0,0,1,0,0],'#9c7a45')}
  else if(k==='box'){pRect(pg,x-14,yy-2,14,12,{fill:'#a88552'});hatch(pg,[['M',x-14,yy-2],['L',x,yy-2],['L',x,yy+10],['L',x-14,yy+10],['Z']],[1,0,0,1,0,0],'#5e4520',true)}
  else pRect(pg,x-14,yy-2,14,12,{fill:k==='sponge'?'#2e6b66':k==='back'?'#C9A46A':'#1b1f1f'});pRect(pg,x-14,yy-2,14,12,{stroke:'#1e2b2b',lw:.5});
  const r=pText(P,pg,t,x-19,yy,{size:PFS.sm+1,color:PC.t,align:'r'});x-=19+r.w+14;if(k!=='box'){pLine(pg,x+6,yy-3,x+6,yy+11,PC.m,.6);x-=10}})}}}
function bPara(t,o={}){const z=o.size||PFS.body;return tWrap(t,o.b,z,PCW-8).map(l=>({h:z*1.45,draw:(P,pg,y)=>pText(P,pg,l,XR-4,y-z*1.05,{size:z,bold:o.b,color:o.c||PC.t,align:'r'})}))}
/* decision of 08/12: no access code on the sheet — the link opens the recordings directly */
function bLinkBox(url){const h=30;return{h,draw:(P,pg,y)=>{pRect(pg,PMG,y-h,PCW,h-4,{stroke:PC.go,lw:1.5,r:6});
  const r=pText(P,pg,'عرض جميع تسجيلات المنتج',XR-10,y-20,{size:13,bold:true,color:PC.g,align:'r',link:url});pLine(pg,r.x,y-22,r.x+r.w,y-22,PC.g,.6)}}}

/* back pieces drawn to real scale (10/12): a rectangle per size, «الطول × الارتفاع» inside and «×N» under it, right to left in rows */
function bBackDraw(G){const ok=G;if(!ok.length)return{h:0,draw:()=>{}};const maxL=Math.max(100,...ok.map(g=>g.len||0)),maxH=Math.max(40,...ok.map(g=>g.h||0)),sc=Math.min(PCW*.46/maxL,70/maxH),gap=14,rows=[];let row=[],w=0;
 ok.forEach(g=>{const gw=Math.max(g.len?56:110,(g.len||100)*sc);if(row.length&&w+gw>PCW){rows.push(row);row=[];w=0}row.push({g,gw,gh:Math.max(26,(g.h||40)*sc)});w+=gw+gap});if(row.length)rows.push(row);
 const rh=r=>Math.max(...r.map(x=>x.gh))+18,h=rows.reduce((t,r)=>t+rh(r)+6,0);
 return{h,keep:true,draw:(P,pg,y)=>{let yy=y;rows.forEach(r=>{let x=XR;const H=rh(r);r.forEach(({g,gw,gh})=>{const top=yy-2;const miss=!g.len||!g.h;pRect(pg,x-gw,top-gh,gw,gh,miss?{fill:'#FFFFFF',stroke:'#B08A4E',lw:1,dash:[4,3]}:{fill:'#F3E6CC',stroke:'#B08A4E',lw:1});pText(P,pg,`${g.len||'الطول ناقص'} × ${g.h||'الارتفاع ناقص'}`,x-gw/2,top-gh/2-4,{size:Math.min(10,gh*.45+3),bold:true,color:miss?PC.dgo:PC.t,align:'c'});pText(P,pg,'العدد '+g.n,x-gw/2,top-gh-13,{size:10,bold:true,color:PC.g,align:'c'});x-=gw+gap});yy-=H+6})}}}
