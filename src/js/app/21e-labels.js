/* ---------- piece labels for a thermal printer (10/12) ----------
   One label per piece (one per cushion), as a PDF whose page is the label (size and direction in the settings).
   Small labels: order, piece, size, n/N. From 15 cm² on: a small plan with the piece in black. Large: product and wood colour too. */
const LBL_SIZES=[[40,30],[50,30],[60,40],[100,50]],MM=72/25.4;
const lblCfg=()=>{const w=Math.min(120,Math.max(30,num(settings.lblW)||60)),h=Math.min(100,Math.max(20,num(settings.lblH)||40));return{w,h,o:settings.lblO==='v'?'v':'h'}};
const LBL_G=[['w','الخشب'],['c','الزوايا'],['e','المساند والبوكس'],['s','الإسفنج'],['p','المخدات'],['b','الظهر'],['t','الطاولات والمنتجات']];
/* every piece of a product: {g:group, name, sub, reg:[{k,a,b,q0,q1}] (where it sits in the plan)} */
function lblPieces(it){const out=[],put=(g,name,sub,reg,n=1)=>{if(it.sv&&(sW(it)?['s','p']:['w','e','b']).includes(g))return;for(let i=0;i<n;i++)out.push({g,name,sub,reg})};
 if(it.type!=='salon'){put('t',itemTitle(it),'',null,isSimple(it)?(qtyOf(it)||1):1);return out}
 const{d,L,F}=frames(it),arc=sidesOf(it).some(k=>F[k]&&F[k].arc),R=(k,a,b,q0=0,q1=d)=>arc?null:[{k,a,b,q0,q1}];
 if(it.shape==='X'){ODX.wood(it).forEach(w=>put('w',w.p.k==='f'?'خشب '+w.nm:w.nm,(w.n>1?rndH(w.p.a/w.n)+' × '+f1(w.p.b):ODX.dimT(w.p))+'‎ cm',null,w.n));ODX.pcs(it).forEach(p=>{if(p.k==='f')put('s','إسفنج '+p.nm+(p.rect?'':' · خاص'),ODX.dimT(p)+'‎ cm',null)})}
 const IW=innerWood(it);sidesOf(it).forEach(k=>(IW[k]||[]).forEach((g,j)=>put('w','خشب '+(IW[k].length>1?k+'-'+(j+1):k),f1(g.len)+'‎ cm',R(k,g.a,g.b))));
 (it.shape==='P'?[]:cornersOf(it)||[]).forEach(([p,n],j)=>{const cn=it.corners[j]||{};if(cn.type==='pass')return;const a=num(cn.a)||d;put('c',`زاوية ${j+1} (${p}-${n})`,CTYPE[cn.type]?ctN(it,cn.type):'',R(p,L(p)-a,L(p)))});
 (endsOf(it)||[]).forEach(([k,p])=>{const e=k+p,t=eKind(it,e);if(t==='none')return;const w=num(it.ends[e])||num(settings[t==='box'?'box':'arm'])||10;put('e',(t==='box'?'بوكس':'مسند')+' · '+(p==='s'?'بداية':'نهاية')+' '+k,Math.round(w)+'‎ cm',R(k,p==='s'?0:L(k)-w,p==='s'?w:L(k)))});
 const c=calc(it)||{};midItems(it).forEach(z=>{if(z.k!=='dec')put('e',z.n+' · '+z.pl,Math.round(z.b-z.a)+(z.k==='col'?' × '+Math.round(colD(it,z.side,z.m)):'')+'‎ cm',R(z.side,z.a,z.b,z.k==='col'?Math.max(0,colIn(it,z.side,z.m)):0))});
 sidesOf(it).forEach(k=>{if(!c[k]||!c[k].wood)return;c[k].segs.forEach(g=>{if(it.shape!=='X')put('s','إسفنج '+g.name,Math.round(g.len)+'‎ cm',R(k,g.a,g.b));
  const n=+g.cn||0,a0=g.a+SIDEC*(g.sdS||0);if(g.sdS)put('p','مخدة جانبية '+g.name,'28‎ cm',R(k,g.a,g.a+SIDEC,d*.05,d*.95));if(g.sdE)put('p','مخدة جانبية '+g.name,'28‎ cm',R(k,g.b-SIDEC,g.b,d*.05,d*.95));for(let i=0;i<n;i++){const a=a0+i*g.cs;put('p','مخدة '+g.name,`${i+1} من ${n} · ${Math.round(g.cs)}‎ cm`,R(k,a,Math.min(a+g.cs,g.b),d*.05,d*.45))}});
  (c[k].ccush||[]).forEach(g=>put('p','مخدة '+g.name,`1 من 1 · ${Math.round(g.len)}‎ cm`,R(k,g.a,g.b,d*.05,d*.45)))});
 const BP=backPanels(it),bt=Math.max(8,d*.16),pos={};backPieces(it).forEach(q=>{const st=bkSkip(it,c,q.k,pos[q.k]!=null?pos[q.k]:(BP[q.k]?BP[q.k].a:0));pos[q.k]=st+q.len;put('b',q.corner?q.place:'ظهر '+q.place.replace(/ ÷ \d+$/,''),q.len+'‎ cm',it.shape==='X'?null:R(q.k,st,st+q.len,-bt,0))});
 backExtra(it).forEach((x,j)=>{const len=Math.round(num(x.len)),n=len>SHEET?Math.ceil(len/SHEET):1;put('b','ظهر منفصل · '+(x.note?String(x.note):'قطعة '+(j+1)),len?Math.round(len/n)+'‎ cm':'',null,Math.max(1,Math.round(num(x.n))||1)*n)});
 tbList(it).forEach(t=>put('t',(TBT[t.type]||'طاولة')+(tbModelName(t)?' · '+tbModelName(t):''),'',null,Math.max(1,+t.qty||1)));
 return out}
/* the small plan: every side in grey, the piece in black */
function lblPlan(pg,it,reg,bx,by,bw,bh){const{d,L,F}=frames(it),at=(k,p,q)=>{const f=F[k];return[f.o[0]+f.u[0]*p+f.n[0]*q,f.o[1]+f.u[1]*p+f.n[1]*q]},quad=(k,a,b,q0,q1)=>[at(k,a,q0),at(k,b,q0),at(k,b,q1),at(k,a,q1)];
 const sides=sidesOf(it).filter(k=>F[k]&&L(k)),bt=Math.max(8,d*.16),Q=sides.map(k=>quad(k,0,L(k),0,d)),Bk=it.shape==='X'?(backT(it)?ODX.strips(it,bt).map(b=>b.r):[]):(BC=>Object.entries(backPanels(it)).flatMap(([k,p])=>bkCols(it,BC,k,p.a,p.b).map(([x,y])=>quad(k,x,y,-bt,0))))(calc(it)||{}),H0=reg;
 const all=[...Q,...Bk,...H0.map(r=>quad(r.k,r.a,r.b,r.q0,r.q1))].flat(),x0=Math.min(...all.map(p=>p[0])),x1=Math.max(...all.map(p=>p[0])),y0=Math.min(...all.map(p=>p[1])),y1=Math.max(...all.map(p=>p[1])),s=Math.min(bw/((x1-x0)||1),bh/((y1-y0)||1)),
  ox=bx+(bw-(x1-x0)*s)/2,oy=by-(bh-(y1-y0)*s)/2,T=p=>nf(ox+(p[0]-x0)*s)+' '+nf(oy-(p[1]-y0)*s),poly=(q,g)=>pg.ops.push(`q ${g} g ${T(q[0])} m ${q.slice(1).map(p=>T(p)+' l').join(' ')} h f Q\n`);
 const H=H0.map(r=>{let{a,b}=r;const mn=3.5/s;if(b-a<mn){const c=(a+b)/2;a=c-mn/2;b=c+mn/2}let q0=r.q0,q1=r.q1;if(q1-q0<mn){const c=(q0+q1)/2;q0=c-mn/2;q1=c+mn/2}return quad(r.k,a,b,q0,q1)});
 Q.forEach(q=>poly(q,'0.82'));Bk.forEach(q=>poly(q,'0.62'));H.forEach(q=>poly(q,'0'))}
function lblList(o,idxs,groups){const L=[];idxs.forEach(i=>{const it=o.items[i];if(!it||itStage(o,it)==='canceled')return;lblPieces(it).forEach(p=>{if(!groups||groups.includes(p.g))L.push(Object.assign(p,{it,prod:itemName(it,i)}))})});return L}
async function labelsPDF(o,idxs,groups){const L=lblList(o,idxs,groups);if(!L.length)return null;const C=lblCfg(),P=pdfNew();PMIR=false;
 let W=C.w*MM,H=C.h*MM;if(C.o==='v'){const t=W;W=H;H=t}P.pw=W;P.ph=H;const mm2=C.w*C.h,small=mm2<1500,big=mm2>=4000,m=Math.max(4,Math.min(W,H)*.06),f=Math.max(6.5,Math.min(16,Math.min(H/7.5,W/11))),
  no=oNo(o)||'',nick=dn(o.client)||'',dd=new Date(),date=`${dd.getDate()}/${dd.getMonth()+1}/${dd.getFullYear()}`;
 L.forEach((p,i)=>{const pg={ops:[],links:[]};P.pages.push(pg);const R=W-m,top=H-m;
  pText(P,pg,small?no:[no,nick].filter(Boolean).join(' · '),R,top-f*.7,{size:f*.62,bold:true,color:'#000000',align:'r'});pText(P,pg,`${i+1}/${L.length}`,m,top-f*.7,{size:f*.62,color:'#000000',align:'l'});
  const port=H>W*1.15,plan=!small&&p.reg,pw=plan&&!port?W*.4:0,tw=W-2*m-(pw?pw+m:0),tx=R,ty=top-f*1.05;
  /* each line shrinks (down to 60%) to stay on one line beside the plan */
  const fit=(t,sz,b)=>{let z=sz;while(z>sz*.6&&tWrap(t,b,z,tw).length>1)z*=.92;return z},line=(t,sz,b,yy)=>{const z=fit(t,sz,b);pText(P,pg,t,tx,yy,{size:z,bold:b,color:'#000000',align:'r'});return z};
  line(p.name,f,true,ty-f*1.05);let y=ty-f*1.05-f*.95;if(p.sub){line(p.sub,f*.7,false,y);y-=f*.85}
  if(!small){line(p.prod,f*.6,false,y);y-=f*.75;if(big&&p.it.color){line('لون الخشب: '+p.it.color,f*.58,false,y);y-=f*.75}}
  if(pw)lblPlan(pg,p.it,p.reg,m,top-f*1.1,pw,(H-2*m)-f*2.1);
  else if(plan&&port)lblPlan(pg,p.it,p.reg,m,y-f*.2,W-2*m,Math.max(10,y-f*.2-(m+f*1.2)));
  if(!small){pLine(pg,m,m+f*.75,R,m+f*.75,'#000000',.6);pText(P,pg,settings.company||'أصالة مكناس',R,m+f*.1,{size:f*.5,color:'#000000',align:'r'});pText(P,pg,date,m,m+f*.1,{size:f*.5,color:'#000000',align:'l'})}});
 const bytes=await pdfBytes(P,{title:'ملصقات القطع '+no});PMIR=!isRTL(pdfLang());return{bytes,n:L.length}}
/* «ملصقات القطع» in the sheets tab: choose the kinds of pieces, then the PDF opens in the viewer (share to the printer app / download) */
async function openLabels(oid){const o=orders.find(x=>x.id===oid);if(!o)return;const idxs=o.items.map((_,i)=>i),all=lblList(o,idxs,null);if(!all.length){toast('لا توجد قطع بعد');return}
 const cnt=g=>all.filter(p=>p.g===g).length,G=LBL_G.filter(([g])=>cnt(g)),C=lblCfg();
 const ok=await askDlg({title:'ملصقات القطع',msg:`اختر القطع التي تريد ملصقاتها · المقاس ${C.w}×${C.h} مم`,html:`<div class="lblg">${G.map(([g,n])=>`<label class="chk"><input type="checkbox" data-lblg="${g}" checked> ${n} <small>(${cnt(g)})</small></label>`).join('')}</div>`,ok:'إنشاء الملصقات'});
 if(!ok)return;const groups=[...document.querySelectorAll('[data-lblg]')].filter(x=>x.checked).map(x=>x.dataset.lblg);if(!groups.length){toast('اختر نوعاً واحداً على الأقل');return}
 const fn=`ملصقات القطع ${(oNo(o)||'').replace(/[^\w؀-ۿ ]/g,'')}.pdf`;pvOpen({title:'ملصقات القطع'});
 try{const r=await labelsPDF(o,idxs,groups);if(!r){pvClose();toast('لا توجد قطع');return}pvSet(r.bytes,fn,fn)}catch(e){pvClose();console.error(e);toast('تعذّر إنشاء الملصقات')}}
/* the settings card (manager): size and direction, with a live preview of the label frame */
function lblCard(){const C=lblCfg();return `<div class="side"><h3>ملصقات القطع</h3><span class="lbl">المقاس (مم)</span><div class="segc">${LBL_SIZES.map(([w,h])=>`<button data-lblsz="${w}x${h}" aria-pressed="${C.w===w&&C.h===h}">${w}×${h}</button>`).join('')}</div>
 <div class="grid2" style="margin-top:8px"><div><label class="lbl" for="lblw">العرض</label><div class="unit"><input id="lblw" data-set="lblW" inputmode="decimal" lang="en" dir="ltr" value="${esc(String(C.w))}"><span>mm</span></div></div><div><label class="lbl" for="lblh">الارتفاع</label><div class="unit"><input id="lblh" data-set="lblH" inputmode="decimal" lang="en" dir="ltr" value="${esc(String(C.h))}"><span>mm</span></div></div></div>
 <span class="lbl">الاتجاه</span><div class="segc">${[['h','أفقي'],['v','عمودي']].map(([k,n])=>`<button data-lblo="${k}" aria-pressed="${C.o===k}">${n}</button>`).join('')}</div>
 <p class="note">${C.w*C.h<1500?'مقاس صغير: بدون مخطط.':C.w*C.h>=4000?'مقاس كبير: مخطط مكان القطعة، المنتج ولون الخشب.':'مقاس متوسط: مع مخطط مكان القطعة.'} العرض بين 30 و120، والارتفاع بين 20 و100.</p></div>`}
document.addEventListener('click',e=>{const t=e.target.closest('[data-labels],[data-lblsz],[data-lblo]');if(!t)return;
 if(t.dataset.labels){openLabels(t.dataset.labels);return}if(!CANW())return;
 if(t.dataset.lblsz){const[w,h]=t.dataset.lblsz.split('x');settings.lblW=w;settings.lblH=h}else settings.lblO=t.dataset.lblo;store('asalat-settings',settings);queueCompany();render()});
