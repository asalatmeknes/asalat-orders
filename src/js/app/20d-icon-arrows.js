/* ======================================================================
   15/12: measurement arrows drawn on the built-in pictures (tables, armrests, boxes) in the manufacturing sheet.
   Each picture has its arrows placed by hand, in picture units (0..1 from the top-left; a little outside the picture is allowed):
   [x1,y1,x2,y2]; the number sits beside the arrow, away from the middle of the picture. Keys: L length · W width · H height · D diameter · T thickness.
   A picture taken with the phone has no arrows (its angle is unknown); the sizes stay written under it.
   ====================================================================== */
const ICAR={
 t1:{D:[.03,.1,.96,.1],H:[-.05,.17,-.05,.82]},
 t2:{L:[.03,.97,.97,.97],H:[-.05,.08,-.05,.9]},
 t3:{L:[.04,.86,.93,.86],W:[1.03,.42,.98,.27],H:[-.04,.28,-.04,.8]},
 t5:{L:[.03,.84,.97,.84],W:[1.03,.39,.98,.23],H:[-.04,.24,-.04,.77]},
 t6:{L:[.03,.85,.97,.85],W:[1.03,.4,.98,.25],H:[-.04,.26,-.04,.8]},
 t7:{L:[.03,.91,.97,.91],H:[-.04,.13,-.04,.86]},
 t8:{D:[.03,.05,.97,.05],H:[-.04,.1,-.04,.85]},
 t9:{L:[.03,.88,.97,.88],H:[-.04,.12,-.04,.84]},
 /* 15/12: armrests and boxes are seen at an angle: each arrow runs beside the edge it measures, in the same direction */
 'a:steps':{W:[.06,.95,.98,.77],H:[1.02,.05,1.02,.72],T:[.875,.015,.925,.005]},
 'a:straight':{W:[.11,.98,.98,.79],H:[1.02,.07,1.02,.74],T:[.88,.035,.925,.02]},
 'a:slant':{W:[.07,1,.98,.77],H:[1.02,.04,1.02,.72],T:[.875,.005,.925,-.005]},
 'a:curve':{W:[.06,1.01,.98,.77],H:[1.02,.04,1.02,.72],T:[.86,.01,.92,0]},
 'b:closed':{L:[-.005,.645,.615,.925],W:[.67,.92,1,.72],H:[-.04,.23,-.04,.59]},
 'b:drawer':{L:[-.005,.645,.615,.925],W:[.67,.92,1,.72],H:[-.04,.23,-.04,.59]}};
const ICAR_C='#D9603B';
/* the picture key of an armrest / box choice and of a table (null = no arrows: phone picture, decoration, nested set) */
const icKeyAB=(s,kind)=>{if(!s)return null;if(kind==='arm'&&ARMIMG[s])return 'a:'+s;if(kind==='box'&&BOXIMG[s])return 'b:'+s;const m=abModel(s);return m&&!m.pic&&ICAR[m.ic]?m.ic:null};
const icKeyTb=t=>{const m=tbModelOf(t);return m&&!m.pic&&tbN(t)===1&&ICAR[m.ic]?m.ic:null};
const icValsTb=t=>{const d=t.dims||{},sh=tbSh(t)||'rect',l=num(d.l),w=num(d.w),h=num(d.h);return{L:sh==='square'||sh==='oct'?(w||l):l,W:sh==='square'||sh==='oct'?0:w,D:l||w,H:h}};
/* draws the arrows over a picture placed at (x, y bottom) with side s; flip = picture drawn mirrored. Coordinates already final (no page mirroring). */
function icArrows(P,pg,key,vals,x,y,s,flip,fs){const A=ICAR[key];if(!A)return;fs=fs||9;PMIR_OFF++;try{
 Object.entries(A).forEach(([k,[u1,v1,u2,v2]])=>{const v=num(vals[k]);if(!v)return;const X=u=>x+s*(flip?1-u:u),Y=q=>y+s*(1-q),x1=X(u1),y1=Y(v1),x2=X(u2),y2=Y(v2),dx=x2-x1,dy=y2-y1,dl=Math.hypot(dx,dy)||1,ux=dx/dl,uy=dy/dl,sh=dl<16,ah=sh?4:Math.min(5,dl/3);
  /* a short size (the armrest thickness) is drawn the way a draughtsman does: arrows from outside pointing in, joined by one line */
  if(sh)pg.ops.push(`q ${hx(ICAR_C)} RG 1 w ${nf(x1-ux*10)} ${nf(y1-uy*10)} m ${nf(x2+ux*10)} ${nf(y2+uy*10)} l S Q\n`);
  else pg.ops.push(`q ${hx(ICAR_C)} RG 1.1 w ${nf(x1+ux*ah*.6)} ${nf(y1+uy*ah*.6)} m ${nf(x2-ux*ah*.6)} ${nf(y2-uy*ah*.6)} l S Q\n`);
  [[x1,y1,sh?1:-1],[x2,y2,sh?-1:1]].forEach(([ex,ey,sg])=>{const bx=ex-sg*ux*ah,by=ey-sg*uy*ah;pg.ops.push(`q ${hx(ICAR_C)} rg ${nf(ex)} ${nf(ey)} m ${nf(bx-uy*ah*.5)} ${nf(by+ux*ah*.5)} l ${nf(bx+uy*ah*.5)} ${nf(by-ux*ah*.5)} l f Q\n`)});
  const t=f1(v),tw=String(t).length*fs*.58,mx=(x1+x2)/2,my=(y1+y2)/2;let nx=-uy,ny=ux;if(nx*(mx-(x+s/2))+ny*(my-(y+s/2))<0){nx=-nx;ny=-ny}
  const off=Math.abs(nx)*tw/2+Math.abs(ny)*fs*.55+3;pText(P,pg,t,mx+nx*off,my+ny*off-fs*.36,{size:fs,bold:true,color:ICAR_C,align:'c',rtl:false})})}finally{PMIR_OFF--}}
