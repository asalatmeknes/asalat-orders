/* =====================================================================
   02/01/2027 (asked, chosen on the model «المخدات والأكسسوارات والواجهة»): one way to edit the things of the library — the cushion designs, the small cushions,
   the rugs, chandeliers and accessories, the fronts and the photo of a fabric. Nothing is written before «حفظ»; «تراجع» goes back one step at a time;
   the way back always works and asks when something is not saved. The salon in 3D stays on top and follows every change.
   EDX = {k: what, d: the draft, o: it as it was, h: the steps back, er, at: the page it belongs to, ok(d): checks and writes, '' or the reason, out(): what closes with it}
   ===================================================================== */
let EDX=null;const edCp=x=>JSON.parse(JSON.stringify(x)),edAt=()=>view==='settings'?SET_SEC+'/'+DFT+'/'+(SET_SEC==='lib'?LBX.t:''):'',edNow=k=>EDX&&EDX.at===edAt()&&(!k||EDX.k===k)?EDX:null;
const edTop=()=>{render(true);scrollTo(0,0)};
function edOpen(k,d,f={}){EDX={k,d:edCp(d),o:JSON.stringify(d),h:[],er:'',at:edAt(),...f};edTop()}
const edDirty=()=>{const e=edNow();return !!e&&JSON.stringify(e.d)!==e.o};
const edStep=()=>{const s=JSON.stringify(EDX.d),h=EDX.h;if(h[h.length-1]!==s)h.push(s);if(h.length>60)h.shift();EDX.er=''};
const edChg=f=>{edStep();f(EDX.d);render(true)};
function edSave(){const e=edNow();if(!e)return true;const r=e.ok(e.d);if(r){e.er=r;render(true);const p=document.querySelector('.ederr');if(p)p.scrollIntoView({block:'center'});return false}if(EDX===e)EDX=null;edTop();return true}
EDITS.push({dirty:edDirty,save:edSave,discard:()=>{const e=EDX;EDX=null;if(e&&e.out)e.out()}});
async function edBack(){if(edDirty()){const r=await ask3({title:'تغييرات غير محفوظة',msg:'هل تريد حفظ التغييرات قبل الرجوع؟'});if(r==='stay')return;if(r==='save'){edSave();return}}const e=EDX;EDX=null;if(e&&e.out)e.out();edTop()}
const edHead=(t,h)=>`<div class="srow"><button class="nav prev" data-ed="back"><i data-lucide="chevron-right"></i>${t}</button></div><h3 class="dfh">${h}</h3>`,
 edEr=()=>`<p class="note ederr" role="alert">${esc(EDX.er)}</p>`,
 edBar=(dis,t='حفظ')=>dis?'':`<div class="stg-bar edb"><button class="btn${edDirty()?' main':''}" data-ed="save" ${edDirty()?'':'disabled'}><i data-lucide="check"></i>${t}</button><button class="btn" data-ed="undo" ${EDX.h.length?'':'disabled'}>تراجع</button></div>`,
 edBtn=()=>{const s=document.querySelector('[data-ed=save]'),u=document.querySelector('[data-ed=undo]'),d=edDirty();if(s){s.disabled=!d;s.classList.toggle('main',d)}if(u)u.disabled=!EDX||!EDX.h.length},
 edRng=(f,t,a,b,s,u,v=EDX.d[f])=>`<div class="edr"><label for="edr_${f}">${t}</label><output id="edo_${f}"><bdi dir="ltr">${v} ${u}</bdi></output></div><input type="range" class="edrg" dir="ltr" id="edr_${f}" data-edr="${f}" data-u="${u}" min="${a}" max="${b}" step="${s}" value="${v}">`,
 edSw=(f,t,dis)=>`<div class="dfrow"><span>${t}</span><button class="lksw" role="switch" aria-checked="${!!EDX.d[f]}" aria-label="${t}" data-edt="${f}" ${dis}></button></div>`;
window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ed],[data-edt],[data-edv]');if(!b||!b.closest('#app')||!edNow())return;e.stopPropagation();e.preventDefault();if(b.disabled)return;const D=b.dataset;
 if(D.ed==='back'){edBack();return}if(!CANW())return;if(D.ed==='save'){edSave();return}
 if(D.ed==='undo'){const o=EDX.h.pop();if(o){EDX.d=JSON.parse(o);EDX.er='';render(true)}return}
 if(D.edt)edChg(d=>{if(d[D.edt])delete d[D.edt];else d[D.edt]=1});else if(D.edv){const i=D.edv.indexOf(':');edChg(d=>{d[D.edv.slice(0,i)]=D.edv.slice(i+1)})}},true);
/* a slider or a field: one step back for the whole movement, and the page is not drawn again under the finger */
let edTyp='';document.addEventListener('input',e=>{const t=e.target,D=t.dataset||{},k=D.edr||D.edf;if(!k||!edNow()||!CANW())return;if(edTyp!==k){edStep();edTyp=k}EDX.d[k]=D.edr?+t.value:t.value;if(D.edr){const o=document.getElementById('edo_'+k);if(o)o.innerHTML=`<bdi dir="ltr">${+t.value} ${esc(D.u||'')}</bdi>`}
 EDX.er='';const p=document.querySelector('.ederr');if(p)p.textContent='';if(EDX.live)EDX.live(k);edBtn();pvSync()});
for(const n of['change','focusout'])document.addEventListener(n,()=>{edTyp=''});

/* ---------- the salon on top of the page ---------- */
const LPV={h:null,v:null,k:'',t:0,ck:''};
const pvHtml=()=>s3dCan()?'<div class="pvw" id="pvw"></div>':'',s3dCan=()=>{if(LPV.no==null){try{LPV.no=!document.createElement('canvas').getContext('webgl2')}catch(e){LPV.no=true}}return !LPV.no};
/* a small salon of two sides, with everything that may be looked at: corner, small cushions, table, rug */
function pvItem(){const it=newSalon();delete it.sv;delete it.d3w;it.shape='L';it.wood={...it.wood,A:'400',B:'300'};if(!it.color)Object.assign(it,wdDef());ensure(it);it.etype=it.etype||{};it.eshape=it.eshape||{};it.corners.forEach(c=>{c.type='tri';c.a=c.b='110'});(endsOf(it)||[]).forEach(([a,b])=>{it.etype[a+b]='arm';it.ends[a+b]='10';it.eshape[a+b]='curve'});ensure(it);
 it.tables=[{type:'tbig',qty:'1',dims:{l:'100',w:'100',h:'45'}}];it.cush={};const c=calc(it);sidesOf(it).forEach(k=>c[k].segs.forEach(g=>{const m=g.ns&&g.len>200?1:0;it.cush[g.key]={n:String(Math.max(1,Math.round((g.len-28*m)/84))),at:g.len,sd:m}}));
 const s=fsAll().find(x=>x.A&&x.B&&x.C);if(s){for(const k of['A','B','C'])fbPut(it,k,fbGet(s[k]));it.s3c={...(it.s3c||{}),h:Object.fromEntries(['A','B','C'].map(k=>[k,fbHex((fbGet(s[k])||{}).h)]))}}
 it.cdes={all:'m1',ov:{},lib:{},ext:{},mad:{},cf:{}};cdList(it,calc(it)).forEach(q=>{it.cdes.ov[q.key]='m1'});it.scu={};it.uid='pv';return it}
const pvKind=()=>{if(view!=='settings')return'';const e=edNow();return e?e.k:SET_SEC==='accs'?AXK:SET_SEC==='lib'?'front':DFT==='small'?'small':'cush'};
/* what this page puts on the salon: fields of the product, and the size of the rug */
function pvPatch(b){const k=pvKind(),e=edNow(),d=e&&e.d,o=edCp(b);o.s3f=o.s3f||{};
 if(d&&d.id)LPV[k]=d.id;if(k==='cush'&&!d){const m=cdAll().find(x=>x.id===LPV.cush)||cdAll()[0];if(m)Object.keys(o.cdes.ov).forEach(q=>{o.cdes.ov[q]=m.id});o.scu={hide:1}}if(k==='cush'&&d){o.cdes.lib={pv:{...d,id:'pv'}};Object.keys(o.cdes.ov).forEach(q=>{o.cdes.ov[q]='pv'});o.scu={hide:1}}
 if(k==='small'&&d){const L=smLook(d);o.scu={k:{}};if(d.p==='s')o.s3acc={...(o.s3acc||{}),s28:{d:{k:'s'}}};else o.scu.k[d.p]=L;if(d.p==='s'){const q={};sdPos(calc(o)).forEach(p=>['b','f'].forEach(z=>{q[`n:${p}:${z}`]=L}));o.scu.o=q}}
 if(k==='front'&&d&&(d.ph||d.b!=null))frOn(o,d);
 if(k==='photo'&&d&&d.ph){const F=e.f;o.s3f[F]=edCp(d.ph);if(F!=='C'){const q=Object.keys(o.cdes.ov);o.cdes.lib={pv:{t:1,f:[F],id:'pv'}};q.forEach(z=>{o.cdes.ov[z]='pv'})}o.scu={hide:1}}
 const A=o.s3acc=o.s3acc||{},x=d||(AXE0[AXK]||{}),id=d?d.id||'pv':AXSEL[AXK];
 if(k==='lamp'||k==='stand'||k==='rug'){const q=d||axS().L.find(z=>z.id===id);if(q&&q.u){A.x={pv:{n:q.n,h:num(q.h)||(k==='lamp'?90:35),r:q.r,u:q.u,...(q.g?{g:q.g}:{})}}}
  if(k==='lamp')A.lamp=q?q.u?'pv':0:+String(id||'').replace('lamp','')||0;if(k==='stand'){A.tb=q?q.u?'pv':'':id||'';if(!q&&id&&!/tb/.test(AXTB[id]||''))A.tb=''}
  if(k==='rug'){o.rugq=q?{w:num(q.w),l:num(q.l),ph:q.ph}:{b:+String(id||'').replace('rug','')};if(q&&q.ph)o.s3f.R=edCp(q.ph)}}
 return o}
const pvLook=(v,k)=>{const c=v.cam,g=(y,p,d,t)=>{Object.assign(c,{y,p,d,t,own:1})};const[lx,lz]=v.lx();if(k==='lamp')g(.35,.03,520,[lx,262,lz]);else if(k==='stand')g(.35,.34,300,[lx,62,lz]);else if(k==='rug')v.look('f'),g(-.35,.85,c.d*.95,[200,0,170]);else if(k==='front')g(-.42,.2,430,[200,34,70]);else if(k==='small')g(-.3,.36,400,[250,70,40]);else g(-.25,.22,470,[190,66,40])};
function pvSync(){clearTimeout(LPV.t);LPV.t=setTimeout(()=>{const v=LPV.v;if(!v||!document.getElementById('pvw'))return;let o;try{o=pvPatch(LPV.b)}catch(x){console.warn('pv',x);return}const s=JSON.stringify([o.s3f,o.s3c,o.color,o.wcol,o.cdes,o.scu,o.s3acc,o.rugq]),k=pvKind();if(s!==LPV.ck){LPV.ck=s;const R=o.rugq;delete o.rugq;v.S.fr=(o.s3c||{}).fr||0;if(R){if(R.w){v.RG.on=1;v.RG.s=0;v.RG.w=R.w;v.RG.l=R.l}else{v.RG.w=v.RG.l=0;v.rugB(R.b)}}v.set({s3f:o.s3f,s3c:o.s3c,color:o.color,wcol:o.wcol,cdes:o.cdes,scu:o.scu,s3acc:o.s3acc});v.load()}if(LPV.k!==k){LPV.k=k;pvLook(v,k);v.re()}},LPV.ck?40:0)}
function pvOff(){if(LPV.v){try{LPV.v.kill()}catch(e){}LPV.v=null}if(LPV.h)LPV.h.remove();LPV.h=null;LPV.k=LPV.ck=''}
/* the page is drawn again at every press: the same 3D goes back to its place, it does not start again */
function pvMount(){const h=document.getElementById('pvw');if(!h){if(LPV.h)pvOff();return}if(!LPV.h){LPV.h=document.createElement('div');LPV.h.className='pvh';h.append(LPV.h);/* the sample fills in the usual models the first time: that is not a change of his */const cl=SET_HOLD&&!setDirty();try{LPV.b=pvItem();LPV.v=s3dRun({id:'',items:[LPV.b]},0,true,{client:1,host:LPV.h,lib:1})}catch(e){console.warn('pv',e);pvOff();h.remove();return}finally{if(cl)holdStart()}}else if(LPV.h.parentNode!==h)h.append(LPV.h);pvSync()}
{const a=document.getElementById('app');if(a)new MutationObserver(pvMount).observe(a,{childList:true})}

/* ---------- a photo and its borders: four corners q, in parts of the photo (top-left, top-right, bottom-right, bottom-left). free: each corner alone, for a photo taken from the side ---------- */
const PHS={};/* id → the photo as large as it was given (at most 2000), until the page is closed */
const phAvg=(c,q)=>{const s=mkc(40,40),x=s.getContext('2d'),X=q.map(p=>p[0]*c.width),Y=q.map(p=>p[1]*c.height),a=Math.min(...X),b=Math.min(...Y);x.drawImage(c,a,b,Math.max(2,Math.max(...X)-a),Math.max(2,Math.max(...Y)-b),0,0,40,40);const d=x.getImageData(0,0,40,40).data,P=[];for(let i=0;i<d.length;i+=4)P.push([d[i],d[i+1],d[i+2]]);P.sort((u,v)=>u[0]+u[1]+u[2]-v[0]-v[1]-v[2]);const M=P.slice(400,1200);return'#'+[0,1,2].map(k=>Math.round(M.reduce((t,p)=>t+p[k],0)/M.length).toString(16).padStart(2,'0')).join('')};
const phId=()=>'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const phJpg=c=>{let u=c.toDataURL('image/jpeg',.84);if(u.length>300000)u=c.toDataURL('image/jpeg',.68);if(u.length>300000)u=c.toDataURL('image/jpeg',.5);return u};
const phTh=c=>{const q=Math.min(c.width,c.height),t=mkc(56,56);t.getContext('2d').drawImage(c,(c.width-q)/2,(c.height-q)/2,q,q,0,0,56,56);return t.toDataURL('image/jpeg',.7)};
async function phLoad(f){const u=URL.createObjectURL(f);try{const im=new Image();im.src=u;await im.decode();return phPut(im,im.naturalWidth,im.naturalHeight)}finally{URL.revokeObjectURL(u)}}
function phPut(im,w,h){const z=Math.min(1,2000/Math.max(w,h)),c=mkc(w*z,h*z);c.getContext('2d').drawImage(im,0,0,c.width,c.height);const y=Math.min(1,900/Math.max(c.width,c.height)),s=mkc(c.width*y,c.height*y),id=phId();s.getContext('2d').drawImage(c,0,0,s.width,s.height);PHS[id]=c;S3IMG[id]=phJpg(s);return{id,W:s.width,H:s.height}}
/* an older photo, read again from where it is kept */
async function phOld(id){if(PHS[id])return PHS[id];const u=await s3get(id);if(!u)return null;const im=new Image();im.src=u;await im.decode();const c=mkc(im.naturalWidth,im.naturalHeight);c.getContext('2d').drawImage(im,0,0);return PHS[id]=c}
function phWarp(c,q,max){const W=c.width,H=c.height,P=q.map(p=>[p[0]*W,p[1]*H]),L=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),w0=Math.max(4,(L(P[0],P[1])+L(P[3],P[2]))/2),h0=Math.max(4,(L(P[0],P[3])+L(P[1],P[2]))/2),z=Math.min(1.5,max/Math.max(w0,h0)),w=Math.max(8,Math.round(w0*z)),h=Math.max(8,Math.round(h0*z)),o=mkc(w,h),x=o.getContext('2d'),m=x.createImageData(w,h),s=c.getContext('2d').getImageData(0,0,W,H).data;
 const[A,B,C,E]=P,dx1=B[0]-C[0],dx2=E[0]-C[0],sx=A[0]-B[0]+C[0]-E[0],dy1=B[1]-C[1],dy2=E[1]-C[1],sy=A[1]-B[1]+C[1]-E[1],t=dx1*dy2-dx2*dy1||1,g=(sx*dy2-dx2*sy)/t,k=(dx1*sy-sx*dy1)/t,a=B[0]-A[0]+g*B[0],b=E[0]-A[0]+k*E[0],d=B[1]-A[1]+g*B[1],e=E[1]-A[1]+k*E[1];
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const u=(i+.5)/w,v=(j+.5)/h,n=g*u+k*v+1,X=Math.min(W-1.01,Math.max(0,(a*u+b*v+A[0])/n-.5)),Y=Math.min(H-1.01,Math.max(0,(d*u+e*v+A[1])/n-.5)),x0=X|0,y0=Y|0,fx=X-x0,fy=Y-y0,p=(y0*W+x0)*4,r=(j*w+i)*4;for(let l=0;l<3;l++)m.data[r+l]=(s[p+l]*(1-fx)+s[p+4+l]*fx)*(1-fy)+(s[p+W*4+l]*(1-fx)+s[p+W*4+4+l]*fx)*fy;m.data[r+3]=255}
 x.putImageData(m,0,0);return o}
/* the draft's ph from its photo, borders, size and way of repeating: what the 3D reads. d = {src:{id,W,H}, q, free, w, keep, mir} */
const phBox=q=>{const X=q.map(p=>p[0]),Y=q.map(p=>p[1]),a=Math.min(...X),b=Math.min(...Y);return[a,b,Math.max(...X)-a,Math.max(...Y)-b]},phMode=(d,W)=>W?'w'+(d.keep?'k':'')+(d.mir?'m':''):d.md||'s';
function phDraft(d,W){const s=d.src,r=v=>Math.round(v*10)/10;if(d.free){const c=PHS[s.id];if(!c)return;const k=s.id+JSON.stringify(d.q);if(phDraft.k!==k){const o=phWarp(c,d.q,420),id='t'+rid(8);S3IMG[id]=phJpg(o);phDraft.k=k;phDraft.r={id,c:[0,0,o.width,o.height]}}d.ph={...phDraft.r,w:d.w,mode:phMode(d,W),rot:0,cen:1}}
 else{const b=phBox(d.q);d.ph={id:s.id,c:[r(b[0]*s.W),r(b[1]*s.H),r(b[2]*s.W),r(b[3]*s.H)],w:d.w,mode:phMode(d,W),rot:0,cen:1}}const c=PHS[s.id];if(c)d.h=phAvg(c,d.q)}
/* at «حفظ»: only the part inside the borders is kept, as sharp as the photo allows, with a little around it for the soft joint */
function phFinal(d,W){const s=d.src,c=PHS[s.id];if(!c||!d.nw&&!d.free)return{ph:d.ph,th:d.th,h:d.h};let o,f;if(d.free){o=phWarp(c,d.q,900);f=[0,0,o.width,o.height]}else{const[a,b,w,h]=phBox(d.q),x0=Math.max(0,a-w*.13),y0=Math.max(0,b-h*.13),X=x0*c.width,Y=y0*c.height,w1=(a+w-x0)*c.width,h1=(b+h-y0)*c.height,z=Math.min(1,900/Math.max(w1,h1));o=mkc(w1*z,h1*z);o.getContext('2d').drawImage(c,X,Y,w1,h1,0,0,o.width,o.height);const u=(a-x0)*c.width*z,v=(b-y0)*c.height*z;f=[u,v,o.width-u,o.height-v].map(q=>Math.round(q*10)/10)}
 const id=phId(),t=mkc(f[2],f[3]);t.getContext('2d').drawImage(o,-f[0],-f[1]);return{ph:{id,c:f,w:d.w,mode:phMode(d,W),rot:0,cen:1},th:phTh(t),h:d.h,_u:phJpg(o)}}
const PHQ=()=>[[.04,.04],[.96,.04],[.96,.96],[.04,.96]];
const phCropHtml=t=>`<span class="lbl">${t}</span><div class="phc" id="phc"><canvas aria-label="اسحب الزوايا لتحديد حدود الصورة"></canvas></div><div class="axph"><button class="btn" data-phq="free" aria-pressed="${!!EDX.d.free}">${EDX.d.free?'✓ ':''}صورة مائلة</button><button class="btn" data-phq="full">الصورة كاملة</button></div><p class="note">${EDX.d.free?'حرّك كل زاوية وحدها إلى زاوية القطعة، فتستقيم الصورة.':'اسحب الزوايا. اسحب من الوسط لنقل الإطار.'}</p>`;
function phDraw(){const h=document.getElementById('phc'),e=edNow();if(!h||!e||!e.d.src)return;const s=PHS[e.d.src.id],c=h.firstElementChild;if(!s){phOld(e.d.src.id).then(x=>{if(x)phDraw();else h.innerHTML='<p class="note">الصورة غير متاحة دون اتصال</p>'}).catch(()=>{});return}
 const M=h.clientWidth,k=Math.min(M/s.width,Math.min(340,innerHeight*.4)/s.height),W=s.width*k,H=s.height*k,r=Math.min(2,devicePixelRatio||1);c.style.width=W+'px';c.style.height=H+'px';c.width=W*r;c.height=H*r;const x=c.getContext('2d');x.scale(r,r);x.imageSmoothingQuality='high';x.drawImage(s,0,0,W,H);const q=e.d.q.map(p=>[p[0]*W,p[1]*H]),pa=()=>{q.forEach((p,i)=>x[i?'lineTo':'moveTo'](p[0],p[1]));x.closePath()};x.fillStyle='rgba(8,24,24,.6)';x.beginPath();x.rect(0,0,W,H);pa();x.fill('evenodd');x.strokeStyle='#fff';x.lineWidth=2;x.beginPath();pa();x.stroke();
 x.fillStyle='#D1AF82';q.forEach(p=>{x.beginPath();x.arc(Math.min(W-9,Math.max(9,p[0])),Math.min(H-9,Math.max(9,p[1])),9,0,7);x.fill();x.stroke()});if(!c.onpointerdown)phBind(c)}
function phBind(c){let g=null;const at=e=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height,r]},cl=v=>Math.min(1,Math.max(0,v));
 c.onpointerdown=e=>{if(!CANW()||!edNow())return;const[x,y,r]=at(e),q=EDX.d.q;let m=36,i=-1;q.forEach((p,j)=>{const d=Math.hypot((p[0]-x)*r.width,(p[1]-y)*r.height);if(d<m){m=d;i=j}});edStep();g={i,x,y,q:edCp(q)};try{c.setPointerCapture(e.pointerId)}catch(z){}e.preventDefault()};
 c.onpointermove=e=>{if(!g||!edNow())return;const[x,y]=at(e),d=EDX.d,q=edCp(g.q),i=g.i;let dx=x-g.x,dy=y-g.y;if(i<0){const X=q.map(p=>p[0]),Y=q.map(p=>p[1]);dx=Math.min(1-Math.max(...X),Math.max(-Math.min(...X),dx));dy=Math.min(1-Math.max(...Y),Math.max(-Math.min(...Y),dy));q.forEach(p=>{p[0]+=dx;p[1]+=dy})}
  else{const L=i===0||i===3,T=i<2,o=q[(i+2)%4],n=.03,X=L?Math.min(o[0]-n,cl(q[i][0]+dx)):Math.max(o[0]+n,cl(q[i][0]+dx)),Y=T?Math.min(o[1]-n,cl(q[i][1]+dy)):Math.max(o[1]+n,cl(q[i][1]+dy));q[i]=[X,Y];if(!d.free){q[[3,2,1,0][i]][0]=X;q[[1,0,3,2][i]][1]=Y}}
  d.q=q;phDraw();if(!d.free){EDX.live('q');pvSync()}};
 c.onpointerup=c.onpointercancel=()=>{if(!g)return;g=null;if(!edNow())return;EDX.live('q');edBtn();pvSync();if(EDX.moved)EDX.moved()}}
window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-phq]');if(!b||!edNow()||!CANW())return;e.stopPropagation();const full=b.dataset.phq==='full';edStep();const d=EDX.d;if(full){d.q=[[0,0],[1,0],[1,1],[0,1]];delete d.free}else if(d.free){delete d.free;const[a,c,w,h]=phBox(d.q);d.q=[[a,c],[a+w,c],[a+w,c+h],[a,c+h]]}else d.free=1;EDX.live('q');render(true)},true);
{const a=document.getElementById('app');if(a)new MutationObserver(()=>phDraw()).observe(a,{childList:true})}
/* after a photo was added: its borders come under the salon, both in sight */
const phSee=()=>{const c=document.getElementById('phc'),p=document.getElementById('pvw');if(c)scrollTo(0,c.getBoundingClientRect().top+scrollY-(p?p.offsetHeight:0)-40)};
