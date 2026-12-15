/* ======================================================================
   15/12: measurement arrows drawn on the built-in pictures (tables, armrests, boxes) in the manufacturing sheet.
   Each picture has its arrows placed by hand, in picture units (0..1 from the top-left; a little outside the picture is allowed):
   [x1,y1,x2,y2,side of the number]. Keys: L length · W width · H height · D diameter · T thickness.
   A picture taken with the phone has no arrows (its angle is unknown); the sizes stay written under it.
   ====================================================================== */
const ICAR={
 t1:{D:[.03,.1,.96,.1,'t'],H:[-.05,.17,-.05,.82,'l']},
 t2:{L:[.03,.97,.97,.97,'b'],H:[-.05,.08,-.05,.9,'l']},
 t3:{L:[.04,.86,.93,.86,'b'],W:[1.03,.42,.98,.27,'r'],H:[-.04,.28,-.04,.8,'l']},
 t5:{L:[.03,.84,.97,.84,'b'],W:[1.03,.39,.98,.23,'r'],H:[-.04,.24,-.04,.77,'l']},
 t6:{L:[.03,.85,.97,.85,'b'],W:[1.03,.4,.98,.25,'r'],H:[-.04,.26,-.04,.8,'l']},
 t7:{L:[.03,.91,.97,.91,'b'],H:[-.04,.13,-.04,.86,'l']},
 t8:{D:[.03,.05,.97,.05,'t'],H:[-.04,.1,-.04,.85,'l']},
 t9:{L:[.03,.88,.97,.88,'b'],H:[-.04,.12,-.04,.84,'l']},
 'a:steps':{W:[.03,.96,.96,.96,'b'],H:[1.04,.03,1.04,.86,'r'],T:[.9,.075,.99,0,'t']},
 'a:straight':{W:[.02,.97,.97,.97,'b'],H:[1.04,.03,1.04,.88,'r'],T:[.9,.08,.99,.01,'t']},
 'a:slant':{W:[.02,1,.97,1,'b'],H:[1.04,.01,1.04,.95,'r'],T:[.88,.05,.97,-.01,'t']},
 'a:curve':{W:[.02,1,.95,1,'b'],H:[1.04,.01,1.04,.95,'r'],T:[.86,.06,.95,0,'t']},
 'b:closed':{L:[.02,.99,.93,.99,'b'],W:[1,.38,1.04,.13,'r'],H:[-.04,.36,-.04,.93,'l']},
 'b:drawer':{L:[.02,.99,.93,.99,'b'],W:[1,.38,1.04,.13,'r'],H:[-.04,.36,-.04,.93,'l']}};
const ICAR_C='#D9603B';
/* the picture key of an armrest / box choice and of a table (null = no arrows: phone picture, decoration, nested set) */
const icKeyAB=(s,kind)=>{if(!s)return null;if(kind==='arm'&&ARMIMG[s])return 'a:'+s;if(kind==='box'&&BOXIMG[s])return 'b:'+s;const m=abModel(s);return m&&!m.pic&&ICAR[m.ic]?m.ic:null};
const icKeyTb=t=>{const m=tbModelOf(t);return m&&!m.pic&&tbN(t)===1&&ICAR[m.ic]?m.ic:null};
const icValsTb=t=>{const d=t.dims||{},sh=tbSh(t)||'rect',l=num(d.l),w=num(d.w),h=num(d.h);return{L:sh==='square'||sh==='oct'?(w||l):l,W:sh==='square'||sh==='oct'?0:w,D:l||w,H:h}};
/* draws the arrows over a picture placed at (x, y bottom) with side s; flip = picture drawn mirrored. Coordinates already final (no page mirroring). */
function icArrows(P,pg,key,vals,x,y,s,flip,fs){const A=ICAR[key];if(!A)return;fs=fs||9;PMIR_OFF++;try{
 Object.entries(A).forEach(([k,[u1,v1,u2,v2,sd]])=>{const v=num(vals[k]);if(!v)return;const X=u=>x+s*(flip?1-u:u),Y=q=>y+s*(1-q),x1=X(u1),y1=Y(v1),x2=X(u2),y2=Y(v2),dx=x2-x1,dy=y2-y1,dl=Math.hypot(dx,dy)||1,ux=dx/dl,uy=dy/dl,ah=Math.min(5,dl/3);
  pg.ops.push(`q ${hx(ICAR_C)} RG 1.1 w ${nf(x1+ux*ah*.6)} ${nf(y1+uy*ah*.6)} m ${nf(x2-ux*ah*.6)} ${nf(y2-uy*ah*.6)} l S Q\n`);
  [[x1,y1,-1],[x2,y2,1]].forEach(([ex,ey,sg])=>{const bx=ex-sg*ux*ah,by=ey-sg*uy*ah;pg.ops.push(`q ${hx(ICAR_C)} rg ${nf(ex)} ${nf(ey)} m ${nf(bx-uy*ah*.5)} ${nf(by+ux*ah*.5)} l ${nf(bx+uy*ah*.5)} ${nf(by-ux*ah*.5)} l f Q\n`)});
  const side=flip&&(sd==='l'||sd==='r')?(sd==='l'?'r':'l'):sd,mx=(x1+x2)/2,my=(y1+y2)/2,t=f1(v);
  if(side==='b')pText(P,pg,t,mx,my-fs-2,{size:fs,bold:true,color:ICAR_C,align:'c',rtl:false});
  else if(side==='t')pText(P,pg,t,mx,my+3,{size:fs,bold:true,color:ICAR_C,align:'c',rtl:false});
  else if(side==='l')pText(P,pg,t,Math.min(x1,x2)-3,my-fs*.35,{size:fs,bold:true,color:ICAR_C,align:'r',rtl:false});
  else pText(P,pg,t,Math.max(x1,x2)+3,my-fs*.35,{size:fs,bold:true,color:ICAR_C,align:'l',rtl:false})})}finally{PMIR_OFF--}}
