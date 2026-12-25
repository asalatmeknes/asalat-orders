/* =====================================================================
   26/12 (chosen on the model «عرض السعر عند الزبون») — the paper of the price offer: a green band with the logo, a table (the work, the quantity, the unit price,
   the sum) and the sums. The same drawing for the manager and for the client's «تحميل PDF»: build.py copies this file and what it needs into docs/js/offerpdf.js.
   One product: its pieces without a name over them. Two or more: the name of each one, without an amount.
   ===================================================================== */
const OQC={g:'#0A4040',go:'#D1AF82',iv:'#F4EFE4',l:'#E6DFD2',m:'#5C6B69'};
const oqMulti=L=>new Set(L.map(x=>x.g||'')).size>1;
function oqTb(q){const W=[.07,.41,.17,.16,.19],xs=[];let x=XR;W.forEach(w=>{xs.push([x-w*PCW,x]);x-=w*PCW});const mid=i=>(xs[i][0]+xs[i][1])/2,out=[];
 const head={h:27,keep:true,draw:(P,pg,y)=>{pRect(pg,PMG,y-27,PCW,27,{fill:OQC.g});['#','العمل','الكمية','سعر الوحدة','المجموع'].forEach((t,i)=>pText(P,pg,t,i===1?xs[1][1]-6:mid(i),y-18,{size:11.5,bold:true,color:'#FFFFFF',align:i===1?'r':'c'}))}};out.push(head);const T={head,title:''};
 let n=0;const many=oqMulti(q.lines);oqGrp(q.lines).forEach(G=>{if(many&&G.g){const ls=tWrap(G.g,true,12.5,PCW-16),h=ls.length*16+10;out.push({h,keep:true,tbl:T,draw:(P,pg,y)=>{pRect(pg,PMG,y-h,PCW,h,{fill:OQC.iv});ls.forEach((t,j)=>pText(P,pg,t,XR-8,y-17-j*16,{size:12.5,bold:true,align:'r'}))}})}
  G.L.forEach(([r])=>{const k=++n,a=tWrap(r.d,false,12.5,W[1]*PCW-12),b=r.n?tWrap(r.n,false,10.5,W[1]*PCW-12):[],h=a.length*15+b.length*12+8;out.push({h,tbl:T,draw:(P,pg,y)=>{a.forEach((t,j)=>pText(P,pg,t,xs[1][1]-6,y-15-j*15,{size:12.5,align:'r'}));b.forEach((t,j)=>pText(P,pg,t,xs[1][1]-6,y-12-a.length*15-j*12,{size:10.5,color:OQC.m,align:'r'}));
    [String(k),null,oqF(dlN(r.q))+(r.u?' '+r.u:''),dlF(dlN(r.p)),dlF(oqVal(r))].forEach((t,i)=>{if(t!=null)pText(P,pg,t,mid(i),y-h/2-4,{size:12.5,bold:i===4,align:'c'})});pLine(pg,PMG,y-h,XR,y-h,OQC.l,.7)}})})});
 const S=oqQS(q),R=oqRows(S),w=PCW*.56,x0=PMG,x1=PMG+w,rh=21,H=R.length*rh+36;out.push(bGap(10),{h:H,draw:(P,pg,y)=>{R.forEach(([t,v],i)=>{const yy=y-15-i*rh;pText(P,pg,t,x1-10,yy,{size:12.5,align:'r'});pText(P,pg,'\u2066'+(v<0?'-':'')+dlF(Math.abs(v))+'\u2069',x0+10,yy,{size:12.5,bold:true,align:'l'});pLine(pg,x0,yy-7,x1,yy-7,OQC.l,.6)});
  const b=y-R.length*rh-4;pRect(pg,x0,b-30,w,30,{fill:OQC.g,r:5});pText(P,pg,'الإجمالي',x1-10,b-20,{size:14.5,bold:true,color:'#FFFFFF',align:'r'});pText(P,pg,dlF(S.t)+' درهم',x0+10,b-20,{size:14.5,bold:true,color:'#FFFFFF',align:'l'})}});
 out.push(bGap(6),...bPara(`(${dlWords(+q.total)})`,{size:11.5,c:OQC.m}));if(q.note)out.push(bGap(8),...bPara('ملاحظة: '+q.note,{size:12}));if(q.code)out.push(bGap(6),...bPara('رمز التحقق: '+q.code,{size:11,c:OQC.m}));return out}
/* o: name (the client), ono (the order), pt (the company), logo (an image), white = a logo of another company: on a white card */
async function oqPaper(q,o){const P=pdfNew(),pt=q.pt&&q.pt.n?q.pt:o.pt||{n:q.co||''},pg1=PH-PMG,BH=92,B=[];try{if(o.logo)P.img=await pImg(o.logo)}catch(e){}PCOLOR++;try{
 if(q.hi)B.push(...bPara(q.hi,{size:12.5}),bGap(8));B.push(...oqTb(q));P.head={};P.h1=170;paginate(P,[{hd:{},blocks:B}]);
 const n=P.pages.length,day=dlD(new Date(+q.at||Date.now()).toLocaleDateString('en-CA',{timeZone:'Asia/Dubai'}));
 P.pages.forEach((pg,k)=>{const sv=pg.ops;pg.ops=[];if(!k){pRect(pg,0,PH-BH,PW,BH,{fill:OQC.g});pRect(pg,0,PH-BH-3,PW,3,{fill:OQC.go});let y=PH-34;tWrap(pt.n,true,14.5,PCW-150).slice(0,2).forEach(t=>{pText(P,pg,t,XR,y,{size:14.5,bold:true,color:'#FFFFFF',align:'r'});y-=18});
   [[pt.lic&&'رخصة رقم '+pt.lic,pt.ph&&'هاتف '+pt.ph,pt.ad].filter(Boolean).join(' · '),q.trn&&+q.tax?'الرقم الضريبي: '+q.trn:''].filter(Boolean).forEach(t=>{pText(P,pg,t,XR,y,{size:10.5,color:'#E6EFEC',align:'r'});y-=15});
   if(P.img){const lh=58,lw=Math.min(130,lh*P.img.w/P.img.h),h=lw*P.img.h/P.img.w;if(o.white)pRect(pg,PMG-4,PH-BH/2-h/2-4,lw+8,h+8,{fill:'#FFFFFF',r:6});pg.ops.push(`q ${nf(lw)} 0 0 ${nf(h)} ${nf(PMG)} ${nf(PH-BH/2-h/2)} cm /Im1 Do Q\n`)}
   pText(P,pg,'عرض سعر',XR,PH-BH-34,{size:21,bold:true,color:OQC.g,align:'r'});pText(P,pg,[q.no&&'رقم '+q.no,o.ono&&'طلبية '+o.ono].filter(Boolean).join(' · '),PMG,PH-BH-24,{size:11.5,align:'l'});pText(P,pg,'التاريخ: '+day,PMG,PH-BH-40,{size:11.5,align:'l'});
   const w=(PCW-10)/2,t=PH-BH-50;[['إلى',o.name],['العرض صالح حتى',dlD(q.until)]].forEach(([a,b],i)=>{const x=XR-w-i*(w+10);pRect(pg,x,t-46,w,46,{stroke:OQC.l,lw:1,r:6});pText(P,pg,a,x+w-10,t-17,{size:10.5,color:OQC.m,align:'r'});pText(P,pg,tWrap(b||'—',true,13,w-20)[0],x+w-10,t-36,{size:13,bold:true,align:'r'})})}
  pLine(pg,PMG,PMG+16,XR,PMG+16,OQC.l,.6);pText(P,pg,`صفحة ${k+1} من ${n}`,PW/2,PMG+4,{size:9.5,color:OQC.m,align:'c'});pText(P,pg,'عرض سعر'+(q.no?' '+q.no:''),XR,PMG+4,{size:9,color:OQC.m,align:'r'});pg.ops=pg.ops.concat(sv)})}finally{PCOLOR--}
 return{bytes:await pdfBytes(P,{title:'عرض سعر '+(q.no||o.name||'')}),filename:`عرض سعر ${String(q.no||o.name||'').replace(/[^\p{L}\p{N} _-]/gu,'').trim()}.pdf`,pages:n0(P)}}
const n0=P=>P.pages.length;
