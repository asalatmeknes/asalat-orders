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
const axS=()=>{const s=settings.accs;return{hid:(s&&s.hid)||{},L:s&&Array.isArray(s.L)?s.L.filter(x=>x&&x.id&&axU(x.u)):[]}},axU=u=>/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(u||'')?u:'',axHid=id=>!!axS().hid[id];
/* the thing alone in a box of its own shape; axFit: as large as a square of that size allows, in % of it */
const axFit=x=>`<u class="axf" style="background-image:url(${axU(x.u)});width:${Math.round(92*Math.min(1,x.r))}%;height:${Math.round(92*Math.min(1,1/x.r))}%"></u>`;
const axPic=(x,h)=>`<i class="axp" style="height:${h}px;width:${Math.round(h*x.r)}px;background-image:url(${axU(x.u)})"></i>`;
let AXE=null;
const axLib=()=>{if(window.ACCPIC||document.getElementById('accpic'))return;const q=document.createElement('script');q.id='accpic';q.src='js/accpic.js?v='+(window.ASALAT_BUILD||'');q.onload=()=>{if(view==='settings'&&SET_SEC==='accs')render(true)};document.head.appendChild(q)};
function axHtml(dis){axLib();const A=axS(),pic=k=>(window.ACCPIC||{})[k]?`background:url(${window.ACCPIC[k]}) center/cover`:'';
 if(AXE){const e=AXE;return `<div class="srow"><button class="nav prev" data-ax="back"><i data-lucide="chevron-right"></i>الأكسسوارات</button></div><h3 class="dfh">${e.id?'تعديل أكسسوار':'أكسسوار جديد'}</h3>
  <div class="axst">${e.u?`<div class="axsc">${axPic(e,150)}<s></s></div>`:`<div class="axsc"><p>${e.busy?'جارٍ تجهيز الصورة…':'الصورة تظهر هنا'}</p><s></s></div>`}</div>
  <div class="side"><div class="axph">${[['التقاط','camera',' capture="environment"'],['من الصور','image','']].map(([t,i,c])=>`<label class="btn"><i data-lucide="${i}"></i>${t}<input type="file" accept="image/*"${c} data-axim ${dis}></label>`).join('')}</div>
  <p class="note">صوّره من الأمام كاملاً، أمام حائط أو ورقة بلون واحد. الخلفية تُحذف وحدها.</p>
  ${e.src?`<div class="dfrow"><span>حذف الخلفية</span><button class="lksw" role="switch" aria-checked="${!!e.rm}" aria-label="حذف الخلفية" data-ax="rm"></button></div>${e.rm?`<label class="lbl" for="axtol">قوة الحذف</label><input id="axtol" type="range" min="6" max="90" value="${e.tol}" data-axf="tol"><div class="axr"><span>أقل</span><span>أكثر</span></div>`:''}`:''}
  <label class="lbl" for="axn">الاسم</label><input id="axn" data-axf="n" maxlength="24" value="${esc(e.n)}" placeholder="مثال: فازة زرقاء" ${dis}>
  <label class="lbl" for="axh">الارتفاع</label><div class="unit"><input id="axh" data-axf="h" inputmode="decimal" lang="en" dir="ltr" value="${esc(e.h)}" placeholder="35" ${dis}><span>cm</span></div>
  <span class="lbl">أين يوضع؟</span><div class="abt c3">${Object.entries(AXP).map(([k,n])=>`<button data-ax="p:${k}" class="${e.p.includes(k)?'on':''}" aria-pressed="${e.p.includes(k)}" ${dis}>${n}</button>`).join('')}</div>
  ${e.id?`<div class="dfrow"><span>يظهر في 3D</span><button class="lksw" role="switch" aria-checked="${!e.hid}" aria-label="يظهر في 3D" data-ax="vis"></button></div>`:''}<p class="note fberr" aria-live="polite">${esc(e.er||'')}</p></div>
  <div class="row"><button class="btn pri" data-ax="save" ${dis||(e.busy?'disabled':'')}><i data-lucide="check"></i>حفظ</button>${e.id?`<button class="btn" data-ax="del" style="color:var(--bad)" ${dis}><i data-lucide="trash-2"></i>حذف</button>`:''}</div>`}
 const tile=(id,n,p,own)=>{const h=!!A.hid[id];return `<button class="axt${h?' off':''}" data-ax="${own?'ed':'tg'}:${esc(id)}" ${own?'':`aria-pressed="${!h}"`}>${p}<b>${esc(n)}</b>${h?'<small>مخفي</small>':''}</button>`};
 return `<h3 class="axh">من عندك</h3><div class="axg">${A.L.map(x=>tile(x.id,x.n,`<i class="axi own">${axFit(x)}</i>`,1)).join('')}<button class="axt add" data-ax="new" ${dis}><i data-lucide="plus"></i><b>إضافة أكسسوار</b></button></div>
 <p class="note">اضغط على أي صورة من صور التطبيق لإخفائها من 3D أو إظهارها. الطلبيات المسجّلة لا تتغير.</p>
 ${AXB.map(([,t,L])=>`<h3 class="axh">${t}</h3><div class="axg">${L.map(([id,n])=>tile(id,n,`<i class="axi" style="${pic(id)}"></i>`)).join('')}</div>`).join('')}`}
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

const axCut=()=>{const e=AXE;if(!e||!e.src)return;const r=axPack(e.src,+e.tol,e.rm);if(r){e.u=r.u;e.r=r.r;e.er=''}else e.er='لم يبقَ شيء من الصورة. خفّف «قوة الحذف»'};
const axShow=()=>{const s=document.querySelector('.axsc');if(s&&AXE&&AXE.u)s.innerHTML=axPic(AXE,150)+'<s></s>';const p=document.querySelector('.fberr');if(p&&AXE)p.textContent=AXE.er||''};
window.addEventListener('click',async ev=>{const b=ev.target.closest&&ev.target.closest('[data-ax]');if(!b||!b.closest('#app')||view!=='settings'||SET_SEC!=='accs')return;ev.preventDefault();ev.stopPropagation();const[c,v]=b.dataset.ax.split(':'),e=AXE,top=()=>{render(true);scrollTo(0,0)},sig=x=>JSON.stringify([x.n,x.h,x.p,x.u,!!x.hid]);
 if(c==='back'){if(e&&sig(e)!==e.o){const y=await askDlg({title:'حفظ التغييرات؟',msg:'غيّرت هذه الصفحة ولم تحفظها.',ok:'رجوع للتعديل',cancel:'خروج بدون حفظ'});if(y)return}AXE=null;return top()}
 if(!CANW()||b.disabled)return;
 if(c==='new'){if(axS().L.length>=AX_MAX){toast(`الحد ${AX_MAX} أكسسواراً. احذف واحداً أولاً`);return}AXE={n:'',h:'',p:['tb','co','dc'],u:'',r:1,tol:26,rm:1};AXE.o=sig(AXE);return top()}
 if(c==='ed'){const x=axS().L.find(z=>z.id===v);if(!x)return;AXE={...x,h:String(x.h),p:x.p.split(' '),hid:axHid(x.id),tol:26,rm:1};AXE.o=sig(AXE);return top()}
 if(c==='tg'){const s=axW();if(s.hid[v])delete s.hid[v];else s.hid[v]=1;axSave();render(true);return}
 if(!e)return;
 if(c==='p'){e.p=e.p.includes(v)?e.p.filter(k=>k!==v):[...e.p,v];e.er='';render(true);return}
 if(c==='rm'){e.rm=e.rm?0:1;axCut();render(true);return}
 if(c==='vis'){e.hid=!e.hid;render(true);return}
 if(c==='del'){if(!(await askDlg({title:'حذف الأكسسوار؟',msg:'الطلبيات التي اختير فيها تحتفظ به.',ok:'حذف',danger:1})))return;const s=axW();s.L=s.L.filter(x=>x.id!==e.id);delete s.hid[e.id];AXE=null;axSave();return top()}
 if(c==='save'){const h=num(e.h);e.er=!e.u?'أضف صورة الأكسسوار':!e.n.trim()?'اكتب الاسم':!(h>=5&&h<=120)?'اكتب الارتفاع بين 5 و120 cm':!e.p.length?'اختر مكاناً واحداً على الأقل':'';if(e.er){render(true);return}
  const s=axW(),id=e.id||'x'+rid(8),x={id,n:e.n.trim(),h,r:e.r,p:Object.keys(AXP).filter(k=>e.p.includes(k)).join(' '),u:e.u},i=s.L.findIndex(z=>z.id===id);if(i<0)s.L.push(x);else s.L[i]=x;if(e.hid)s.hid[id]=1;else delete s.hid[id];AXE=null;axSave();return top()}},true);
document.addEventListener('input',e=>{const k=e.target.dataset&&e.target.dataset.axf;if(!k||!AXE)return;AXE[k]=e.target.value;if(k==='tol'){clearTimeout(AXE.tm);AXE.tm=setTimeout(()=>{axCut();axShow()},60)}else if(AXE.er){AXE.er='';axShow()}});
document.addEventListener('change',async e=>{if(!e.target.dataset||e.target.dataset.axim==null||!AXE)return;const f=e.target.files&&e.target.files[0],a=AXE;e.target.value='';if(!f)return;a.busy=1;a.er='';render(true);try{a.src=await axLoad(f);a.rm=1;a.tol=26;axCut()}catch(x){a.er='تعذّر فتح هذه الصورة. جرّب صورة أخرى'}a.busy=0;if(AXE===a)render(true)});
