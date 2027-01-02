/* =====================================================================
   THE ACCESSORIES (01/01/2027, asked): their page in «المزيد». Those of the app can be hidden from the lists of the 3D; his own are added from a photo.
   settings.accs = {hid: {id: 1}, L: [{id, n, h: height in cm, r: width ÷ height, p: places 'tb co dc', u: the picture}]}
   The picture is one small JPEG, twice as wide as the thing: on the left the thing on white, on the right its outline (white = the thing), so that it works
   on every phone without a transparent format. An order keeps its own copy (it.s3acc.x[id]), so the client sees it and a later deletion changes nothing.
   ===================================================================== */
const AXB=[['stand','فوق الطاولة والبوكس والديكور',[['tea','صينية أتاي'],['flw','فازة ورد'],['bow','صحن فواكه'],['cnd','شموع'],['oud','مبخرة'],['fes','خابية فاسية'],['pam','فازة بامباس'],['lan','فانوس واقف'],['duo','جوج فازات'],['plt','نبتة'],['lmp','أباجورة']]],
 ['lamp','الثريات',[['lamp1','نحاسية بالشموع'],['lamp2','فانوس مغربي'],['lamp3','كريستال'],['lamp4','مغربية كبيرة'],['lamp5','حلقات عصرية']]],
 ['rug','السجاد',[['rug0','مثل الثوب'],['rug1','كلاسيكي كريمي'],['rug2','كلاسيكي أحمر'],['rug3','كلاسيكي أزرق'],['rug4','منقوش بيج'],['rug5','منقوش أحمر'],['rug6','أمازيغي كريمي'],['rug7','أمازيغي رمادي'],['rug8','سادة رمادي'],['rug9','سادة بيج']]]],
 AXP={tb:'الطاولة',co:'البوكس',dc:'قطعة الديكور'},AX_MAX=40;
const axS=()=>{const s=settings.accs;return{hid:(s&&s.hid)||{},L:s&&Array.isArray(s.L)?s.L.filter(x=>x&&x.id&&axU(x.u)&&(x.k!=='rug'||x.ph)):[]}},axU=u=>/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(u||'')?u:'',axHid=id=>!!axS().hid[id];
/* the thing alone in a box of its own shape; axFit: as large as a square of that size allows, in % of it */
const axFit=x=>`<u class="axf" style="background-image:url(${axU(x.u)});width:${Math.round(92*Math.min(1,x.r))}%;height:${Math.round(92*Math.min(1,1/x.r))}%"></u>`;
const axPic=(x,h)=>`<i class="axp" style="height:${h}px;width:${Math.round(h*x.r)}px;background-image:url(${axU(x.u)})"></i>`;
/* 02/01/2027 (asked): three kinds, each with its own list — rugs, chandeliers, and what stands on a table, a box or a decoration. All of them can be added and deleted.
   An entry: k 'rug' {w, l: cm, ph: the photo with its four corners} · 'lamp' | nothing {h: cm, u: the picture, g: {id, tri}: its 3D file, see 21l-glb.js}. One of the app that is deleted only leaves the lists (hid) and can come back. */
let AXK='rug';const AXSEL={rug:'rug1',lamp:'lamp1',stand:'flw'},AXE0={},AXTB={tea:'tb',flw:'tb co dc',bow:'tb',cnd:'tb co dc',oud:'tb co dc',fes:'co dc',pam:'co dc',lan:'co dc',duo:'co dc',plt:'co dc',lmp:'co dc'},AXN={rug:['الزرابي','زربية'],lamp:['الثريات','ثريا'],stand:['الفازات وغيرها','قطعة']},axKd=x=>x.k||'stand';
const axLib=()=>{if(window.ACCPIC||document.getElementById('accpic'))return;const q=document.createElement('script');q.id='accpic';q.src='js/accpic.js?v='+(window.ASALAT_BUILD||'');q.onload=()=>{if(view==='settings'&&SET_SEC==='accs')render(true)};document.head.appendChild(q)};
const axBg=x=>axKd(x)==='rug'?`<i class="axi" style="background:url(${axU(x.u)}) center/cover"></i>`:`<i class="axi own">${axFit(x)}</i>`;
function axHtml(dis){axLib();const A=axS(),pic=k=>(window.ACCPIC||{})[k]?`background:url(${window.ACCPIC[k]}) center/cover`:'',e=edNow('rug')||edNow('lamp')||edNow('stand');
 if(e){const d=e.d,k=e.k,N=AXN[k];let h='';
  if(k==='rug')h=`<div class="axph">${axFile('صورة')}</div>${d.src?phCropHtml('حدود الزربية: ضع كل نقطة على زاوية'):d.ph?'':'<p class="note">صوّرها كاملة، من فوق قدر الإمكان.</p>'}${d.ph?edRng('w','العرض',60,500,5,'cm')+edRng('l','الطول',60,700,5,'cm'):''}`;
  else h=`<div class="segc"><button data-edv="how:p" aria-pressed="${d.how!=='g'}" ${dis}>صورة</button><button data-edv="how:g" aria-pressed="${d.how==='g'}" ${dis}>ملف 3D</button></div>${d.how==='g'?`<label class="btn axgl"><i data-lucide="box"></i>${d.g?'تغيير الملف':'اختيار ملف GLB'}<input type="file" data-axgl ${dis}></label>${e.busy?'<p class="note">جارٍ قراءة الملف…</p>':e.inf?`<dl class="axinf">${e.inf.map(([a,b,ok])=>`<div><dt>${a}</dt><dd${ok?'':' class="no"'}><bdi>${esc(b)}</bdi></dd></div>`).join('')}</dl>`:d.g?'':'<p class="note">النوع المقبول: <b>GLB</b>، ملف واحد فيه الشكل والألوان.</p>'}`
   :`<div class="axph">${axFile(e.busy?'لحظة…':'صورة')}</div>${e.src?edRng('tol','قوة حذف الخلفية',6,90,1,''):d.u?'':'<p class="note">من الأمام كاملة، أمام حائط بلون واحد. الخلفية تُحذف وحدها.</p>'}`}${d.u?edRng('h','الارتفاع الحقيقي',k==='lamp'?20:5,k==='lamp'?200:120,1,'cm'):''}
   ${k==='stand'?`<span class="lbl">أين توضع؟</span><div class="segc">${Object.entries(AXP).map(([p,n])=>`<button data-ax="p:${p}" aria-pressed="${d.p.split(' ').includes(p)}" ${dis}>${n}</button>`).join('')}</div>`:''}`;
  return edHead(N[0],d.id?'تعديل '+esc(JSON.parse(e.o).n):'إضافة '+N[1])+pvHtml()+`<div class="side">${h}<label class="lbl" for="axn">الاسم</label><input id="axn" data-edf="n" maxlength="24" value="${esc(d.n)}" placeholder="مثال: ${{rug:'زربية رباطية',lamp:'ثريا نحاسية',stand:'فازة زرقاء'}[k]}" ${dis}>${edEr()}</div>${d.id&&!dis?'<div class="row"><button class="btn" data-ax="del" style="color:var(--bad)"><i data-lucide="trash-2"></i>حذف</button></div>':''}${edBar(dis)}`}
 const k=AXK,own=A.L.filter(x=>axKd(x)===k),B=AXB.find(x=>x[0]===k)[2],on=B.filter(x=>!A.hid[x[0]]),off=B.filter(x=>A.hid[x[0]]);if(!own.some(x=>x.id===AXSEL[k])&&!on.some(x=>x[0]===AXSEL[k]))AXSEL[k]=(own[0]||{}).id||(on[0]||[])[0]||'';
 const tile=(id,n,p)=>`<div class="axt${AXSEL[k]===id?' on':''}"><button class="axm" data-ax="sel:${esc(id)}" aria-pressed="${AXSEL[k]===id}">${p}<b>${esc(n)}</b></button>${dis?'':`<button class="axx" data-ax="rm:${esc(id)}" aria-label="حذف ${esc(n)}"><span>×</span></button>`}</div>`;
 return `${pvHtml()}<div class="segc axk">${Object.entries(AXN).map(([q,n])=>`<button data-ax="k:${q}" aria-pressed="${k===q}">${n[0]}</button>`).join('')}</div>
 <div class="axg">${own.map(x=>tile(x.id,x.n,axBg(x))).join('')}${on.map(([id,n])=>tile(id,n,`<i class="axi" style="${pic(id)}"></i>`)).join('')}${dis?'':`<button class="axt add" data-ax="new"><i data-lucide="plus"></i><b>إضافة ${AXN[k][1]}</b></button>`}</div>
 ${own.some(x=>x.id===AXSEL[k])&&!dis?'<div class="row"><button class="btn" data-ax="ed"><i data-lucide="pencil"></i>تعديل المختارة</button></div>':''}
 ${off.length?`<h3 class="axh">المحذوفة</h3><p class="note">اضغط على واحدة لاسترجاعها.</p><div class="axg">${off.map(([id,n])=>`<button class="axt off" data-ax="back:${id}"><i class="axi" style="${pic(id)}"></i><b>${esc(n)}</b></button>`).join('')}</div>`:''}
 <p class="note">الطلبيات المسجّلة لا تتغير.</p>`}
const axFile=t=>[[t==='صورة'?'التقاط':t,'camera',' capture="environment"'],['من الصور','image','']].map(([t,i,c])=>`<label class="btn"><i data-lucide="${i}"></i>${t}<input type="file" accept="image/*"${c} data-axim></label>`).join('');
const axSave=()=>{/* what nobody uses is not kept */const s=settings.accs;if(s&&!Object.keys(s.hid||{}).length&&!(s.L||[]).length)delete settings.accs;fbSave()};
const axW=()=>{const a=axS();settings.accs={hid:{...a.hid},L:a.L.slice()};return settings.accs};

/* ---------- the photo: the background taken away ---------- */
async function axLoad(f){const u=URL.createObjectURL(f);try{const im=new Image();im.src=u;await im.decode();const s=Math.min(1,520/Math.max(im.naturalWidth,im.naturalHeight)),w=Math.max(1,Math.round(im.naturalWidth*s)),h=Math.max(1,Math.round(im.naturalHeight*s)),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,w,h);return x.getImageData(0,0,w,h)}finally{URL.revokeObjectURL(u)}}
/* the outline: 0–255 for each point. From every edge of the photo, whatever looks like the background and touches it goes */
function axMask(d,tol,rm){const{width:w,height:h,data:p}=d,n=w*h,M=new Uint8ClampedArray(n).fill(255);let tr=0;for(let i=0;i<n;i++)if(p[i*4+3]<128)tr++;if(tr>n*.02){for(let i=0;i<n;i++)M[i]=p[i*4+3];return M}if(!rm)return M;
 /* the colour of the background near each point: the edges left and right of its row, and the top of its column */
 const B=(x,y)=>{const o=[0,0,0],t=x/(w-1||1);for(let k=0;k<3;k++){let a=0,b=0,c=0;for(let j=0;j<4;j++){const yy=Math.min(h-1,Math.max(0,y+j-2));a+=p[(yy*w+Math.min(w-1,j))*4+k];b+=p[(yy*w+Math.max(0,w-1-j))*4+k]}o[k]=(a*(1-t)+b*t)/4}return o};
 const D=new Float32Array(n);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,b=B(x,y),r=p[i*4]-b[0],g=p[i*4+1]-b[1],l=p[i*4+2]-b[2];/* a shadow on the same wall is darker, not another colour: it counts for half */const m=(r+g+l)/3,cr=Math.hypot(r-m,g-m,l-m);D[i]=cr*1.5+Math.abs(m)*(m<0?.55:1)*1.2}
 const Q=new Int32Array(n);let a=0,z=0;const S=new Uint8Array(n),go=i=>{if(!S[i]&&D[i]<tol){S[i]=1;Q[z++]=i}};for(let x=0;x<w;x++){go(x);go((h-1)*w+x)}for(let y=0;y<h;y++){go(y*w);go(y*w+w-1)}
 while(a<z){const i=Q[a++],x=i%w;if(x)go(i-1);if(x<w-1)go(i+1);if(i>=w)go(i-w);if(i<n-w)go(i+w)}
 for(let i=0;i<n;i++)if(S[i])M[i]=0;
 /* the wall seen between the stems or through a handle: closed in, but exactly of its colour */
 for(let s=0;s<n;s++)if(!S[s]&&D[s]<tol*.5){let q=0,e=0,m=0;Q[e++]=s;S[s]=2;while(q<e){const i=Q[q++],x=i%w;m+=D[i];for(const j of[x?i-1:-1,x<w-1?i+1:-1,i-w,i+w])if(j>=0&&j<n&&!S[j]&&D[j]<tol*.5){S[j]=2;Q[e++]=j}}if(e>n*.0006&&m/e<tol*.3)for(let k=0;k<e;k++)M[Q[k]]=0}
 /* specks left behind: only the pieces of some size stay */
 const C=new Int32Array(n).fill(-1),Z=[];for(let s=0;s<n;s++)if(M[s]&&C[s]<0){const id=Z.length;let q=0,e=0;Q[e++]=s;C[s]=id;while(q<e){const i=Q[q++],x=i%w;for(const j of[x?i-1:-1,x<w-1?i+1:-1,i-w,i+w])if(j>=0&&j<n&&M[j]&&C[j]<0){C[j]=id;Q[e++]=j}}Z.push(e)}const big=Math.max(0,...Z);for(let i=0;i<n;i++)if(M[i]&&Z[C[i]]<big*.04)M[i]=0;
 /* a soft edge, one point wide */
 const O=M.slice();for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;let s=0;for(let b=-1;b<2;b++)for(let c=-1;c<2;c++)s+=M[i+b*w+c];O[i]=M[i]?s/9:0}return O}
/* → {u, r} or null when nothing is left */
function axPack(d,tol,rm){const M=axMask(d,tol,rm),{width:w,height:h}=d;let x0=w,x1=-1,y0=h,y1=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(M[y*w+x]>40){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
 const cw=x1-x0+1,ch=y1-y0+1;if(cw<12||ch<12)return null;const H=Math.round(Math.min(280,ch,280*ch/cw*1)),W=Math.max(8,Math.round(H*cw/ch)),mk=(a,b)=>{const c=document.createElement('canvas');c.width=a;c.height=b;return c};
 const A=mk(w,h),B=mk(w,h),I=new ImageData(w,h),J=new ImageData(w,h);for(let i=0;i<w*h;i++){const a=M[i]/255;for(let k=0;k<3;k++){I.data[i*4+k]=a>.6?d.data[i*4+k]:d.data[i*4+k]*a+255*(1-a);J.data[i*4+k]=M[i]}I.data[i*4+3]=J.data[i*4+3]=255}A.getContext('2d').putImageData(I,0,0);B.getContext('2d').putImageData(J,0,0);
 const O=mk(W*2,H),x=O.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(A,x0,y0,cw,ch,0,0,W,H);x.drawImage(B,x0,y0,cw,ch,W,0,W,H);let q=.86,u=O.toDataURL('image/jpeg',q);while(u.length>34000&&q>.4){q-=.08;u=O.toDataURL('image/jpeg',q)}return{u,r:Math.round(W/H*1000)/1000}}
/* in the 3D: the two halves together again, with a real transparency */
async function axTex(u){const im=new Image();im.src=u;await im.decode();const w=im.naturalWidth>>1,h=im.naturalHeight,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,-w,0);const m=x.getImageData(0,0,w,h);x.drawImage(im,0,0);const d=x.getImageData(0,0,w,h);for(let i=0;i<w*h;i++){const a=m.data[i*4];d.data[i*4+3]=a<24?0:a>232?255:a}x.putImageData(d,0,0);return c}

/* ---------- the editor ---------- */
const AXF={rug:{live(k){const d=EDX.d;if(d.src&&PHS[d.src.id]&&(k==='q'||!d.ph)){const s=d.src;d.ph={id:s.id,p:d.q.map(p=>[Math.round(p[0]*s.W),Math.round(p[1]*s.H)])}}},moved(){},ok:axOk},lamp:{live:axLive,ok:axOk},stand:{live:axLive,ok:axOk}};
/* the strength of the cleaning: done again a moment after the finger moves */
function axLive(k){const e=EDX;if(k==='tol'&&e.src){clearTimeout(e.tm);e.tm=setTimeout(()=>{if(EDX!==e)return;axCut();edBtn();pvSync();const p=document.querySelector('.ederr');if(p)p.textContent=e.er},70)}}
function axCut(){const e=EDX;if(!e||!e.src)return;const r=axPack(e.src,+e.d.tol,1);if(r){e.d.u=r.u;e.d.r=r.r;delete e.d.g;e.er=''}else e.er='لم يبقَ شيء من الصورة. خفّف «قوة حذف الخلفية»'}
function axOk(d){const k=EDX.k,s=axW(),n=String(d.n||'').trim()||AXN[k][1]+' '+(s.L.filter(x=>axKd(x)===k).length+1),x={id:d.id||'x'+rid(8),n};
 if(k==='rug'){if(!d.ph)return'أضف صورة الزربية';const src=d.src&&PHS[d.src.id];x.k='rug';x.w=num(d.w);x.l=num(d.l);x.p='rug';
  if(src){const o=phWarp(src,d.q,900),id=phId(),t=mkc(150,150),z=Math.max(150/o.width,150/o.height);t.getContext('2d').drawImage(o,(150-o.width*z)/2,(150-o.height*z)/2,o.width*z,o.height*z);s3put(id,'lib',phJpg(o));x.ph={id,p:[[0,0],[o.width,0],[o.width,o.height],[0,o.height]]};x.u=t.toDataURL('image/jpeg',.8);x.r=1}else{x.ph=d.ph;x.u=d.u;x.r=1}}
 else{if(!d.u)return d.how==='g'?'اختر ملف GLB':'أضف الصورة';if(k==='stand'&&!d.p)return'اختر مكاناً واحداً على الأقل';if(k==='lamp')x.k='lamp';x.p=k==='lamp'?'lamp':Object.keys(AXP).filter(p=>d.p.split(' ').includes(p)).join(' ');x.h=num(d.h);x.r=d.r;x.u=d.u;
  if(d.g){x.g={id:d.g.id};if(EDX.glb&&EDX.glb.id===d.g.id)s3put(d.g.id,'lib',EDX.glb.u)}}
 const i=s.L.findIndex(z=>z.id===x.id);if(i<0)s.L.unshift(x);else s.L[i]=x;AXSEL[k]=x.id;axSave();return''}
const axNew=k=>k==='rug'?{n:'',w:200,l:290}:{n:'',how:'p',h:k==='lamp'?90:35,tol:26,p:'tb co dc'};
window.addEventListener('click',async ev=>{const b=ev.target.closest&&ev.target.closest('[data-ax]');if(!b||!b.closest('#app')||view!=='settings'||SET_SEC!=='accs')return;ev.preventDefault();ev.stopPropagation();const i=b.dataset.ax.indexOf(':'),c=i<0?b.dataset.ax:b.dataset.ax.slice(0,i),v=i<0?'':b.dataset.ax.slice(i+1);
 if(c==='k'){AXK=v;render(true);return}if(c==='sel'){AXSEL[AXK]=v;render(true);return}
 if(!CANW()||b.disabled)return;
 if(c==='new'){if(axS().L.length>=AX_MAX){toast(`الحد ${AX_MAX} قطعة. احذف واحدة أولاً`);return}edOpen(AXK,axNew(AXK),AXF[AXK]);return}
 if(c==='ed'){const x=axS().L.find(z=>z.id===AXSEL[AXK]);if(!x)return;const d={...axNew(AXK),...edCp(x)};if(x.g)d.how='g';edOpen(AXK,d,AXF[AXK]);return}
 if(c==='back'){const s=axW();delete s.hid[v];AXSEL[AXK]=v;axSave();render(true);return}
 if(c==='p'){edChg(d=>{const L=d.p.split(' ').filter(Boolean);d.p=(L.includes(v)?L.filter(q=>q!==v):[...L,v]).join(' ')});return}
 if(c==='rm'||c==='del'){const id=c==='rm'?v:EDX.d.id,x=axS().L.find(z=>z.id===id);if(!(await askDlg({title:x?`حذف «${x.n}»؟`:'حذفها من القائمة؟',msg:x?'الطلبيات التي اختيرت فيها تحتفظ بها.':'يمكنك استرجاعها من «المحذوفة» تحت. الطلبيات المسجّلة لا تتغير.',ok:'حذف',danger:1})))return;
  const s=axW();if(x)s.L=s.L.filter(z=>z.id!==id);else s.hid[id]=1;delete(x?s.hid:{})[id];EDX=null;axSave();edTop();return}},true);
document.addEventListener('change',async e=>{const D=(e.target&&e.target.dataset)||{},x=edNow(),f=e.target.files&&e.target.files[0];if(D.axim==null&&D.axgl==null||!x||!f||!CANW())return;e.target.value='';x.busy=1;x.er='';render(true);
 try{if(D.axgl!=null){x.inf=null;const r=await gbImport(f);if(EDX!==x)return;x.inf=r.inf;if(r.u){const p=axPack(r.img,26,0);if(!p)throw 0;edStep();x.src=null;const id='g'+phId();x.glb={id,u:r.u};S3IMG[id]=r.u;Object.assign(x.d,{u:p.u,r:r.r||p.r,g:{id}});if(!x.d.h)x.d.h=35}}
  else if(x.k==='rug'){const s=await phLoad(f);if(EDX!==x)return;edStep();Object.assign(x.d,{src:s,q:PHQ(),free:1});delete x.d.ph;x.live('q')}
  else{const s=await axLoad(f);if(EDX!==x)return;edStep();x.src=s;x.glb=null;x.d.how='p';axCut()}}catch(z){console.warn('acc',z);if(EDX===x)x.er=D.axgl!=null?'تعذّر فتح هذا الملف':'تعذّر فتح هذه الصورة. جرّب صورة أخرى'}
 x.busy=0;if(EDX===x){render(true);const c=document.getElementById('phc');if(c)phSee()}});
