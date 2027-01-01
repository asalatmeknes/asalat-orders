/* ======================================================================
   Fabric library and sets; the final fabrics of an order (20/12, chosen on the interactive models).
   Settings: settings.fabs = [{id, t:'R' flower | 'X' accessory | 'S' plain, no, w (cm), h colour, th small picture, ph:{id,c,w,mode,rot,cen}}] — a fabric is
   entered once; settings.fsets = [{id, n, A, B, D, C}] (ids; D, the second accessory, is optional).
   Order (salon), written from the 3D page by the manager only: it.fsel = {set, n, o:{A,B,D,C} ids of the set, f:{A:{id,no,w,h}…}, ok: time of the final approval};
   a copy, so editing the library never changes a recorded order. it.cfab / it.cfws = number and width of each fabric (read by the sheet),
   it.s3f / it.s3c.h = its photo and colour (read by the 3D view). Any change takes the approval away.
   The client's page gets the photos and colours only, never the numbers or the library.
   ====================================================================== */
const FB_T={R:'وردة',X:'اكسسوار',S:'سامبل'},FB_OF={A:'R',B:'X',D:'X',C:'S'};
const mkc=(a,b)=>{const c=document.createElement('canvas');c.width=Math.max(2,Math.round(a));c.height=Math.max(2,Math.round(b));return c};
/* looks for the distance after which the picture looks the same, across and down, and frames the strongest motif */
function findRepeat(c){const z=Math.min(1,220/Math.max(c.width,c.height)),w=Math.round(c.width*z),h=Math.round(c.height*z),x=mkc(w,h).getContext('2d',{willReadFrequently:true});x.drawImage(c,0,0,w,h);const d=x.getImageData(0,0,w,h).data,g=new Float32Array(w*h);for(let i=0;i<w*h;i++)g[i]=d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11;
 const R=Math.max(6,Math.round(Math.min(w,h)/5)),I=new Float64Array((w+1)*(h+1));for(let j=0;j<h;j++){let q=0;for(let i=0;i<w;i++){q+=g[j*w+i];I[(j+1)*(w+1)+i+1]=I[j*(w+1)+i+1]+q}}
 const o=new Float32Array(w*h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const a=Math.max(0,i-R),b=Math.min(w,i+R+1),p=Math.max(0,j-R),q=Math.min(h,j+R+1);o[j*w+i]=g[j*w+i]-(I[q*(w+1)+b]-I[p*(w+1)+b]-I[q*(w+1)+a]+I[p*(w+1)+a])/((b-a)*(q-p))}
 const per=(n,m,at)=>{const r=[0,0,0];for(let s=3;s<=n*.55;s++){let ab=0,aa=0,bb=0;for(let i=0;i+s<n;i++)for(let j=0;j<m;j+=2){const a=at(i,j),b=at(i+s,j);ab+=a*b;aa+=a*a;bb+=b*b}r[s]=ab/(Math.sqrt(aa*bb)||1)}
  const P=[];for(let s=5;s<r.length-1;s++)if(r[s]>=r[s-1]&&r[s]>r[s+1]&&r[s]>.4)P.push(s);if(!P.length)return 0;const mx=Math.max(...P.map(s=>r[s])),s=P.find(s=>r[s]>=mx*.88),a=r[s-1],b=r[s],e=r[s+1];return s+(a-e)/(2*(a-2*b+e)||1)};
 const pw=per(w,h,(i,j)=>o[j*w+i]),q=per(h,w,(i,j)=>o[i*w+j]);if(!pw||!q)return null;const W=pw/z,H=q/z,m=new Float32Array(w*h);let mean=0;for(let i=0;i<w*h;i++)mean+=Math.abs(o[i]);mean/=w*h;for(let i=0;i<w*h;i++)m[i]=Math.abs(o[i])-mean;let B=null;const x0=(w-pw)/2,y0=(h-q)/2,N=14;
 for(let a=0;a<N;a++)for(let b=0;b<N;b++){const X=x0+(a/N-.5)*pw,Y=y0+(b/N-.5)*q;if(X<0||Y<0||X+pw>w||Y+q>h)continue;let sc=0;for(let j=0;j<q;j++)for(let i=0;i<pw;i++){const u=(i/pw-.5)*3.2,v=(j/q-.5)*3.2;sc+=(m[Math.min(h-1,Y+j|0)*w+Math.min(w-1,X+i|0)])*Math.exp(-u*u-v*v)}if(!B||sc>B[0])B=[sc,X,Y]}
 return[Math.max(0,B?B[1]/z:(c.width-W)/2),Math.max(0,B?B[2]/z:(c.height-H)/2),W,H].map(v=>Math.round(v*10)/10)}
const fbAll=()=>(Array.isArray(settings.fabs)?settings.fabs:[]).filter(x=>x&&x.id&&FB_T[x.t]);
const fbGet=id=>id?fbAll().find(x=>x.id===id)||null:null;
const fsAll=()=>(Array.isArray(settings.fsets)?settings.fsets:[]).filter(s=>s&&s.id);
const fbHex=h=>/^#[0-9a-f]{6}$/i.test(h||'')?h:'#d6d2c8';
const fbBg=x=>!x?'background:none':/^data:image\/[a-z]+;base64,[A-Za-z0-9+/=]+$/.test(x.th||'')?`background:url(${x.th}) center/cover`:`background:${fbHex(x.h)}`;
const fbInfo=x=>x.w?`<bdi dir="ltr">${esc(x.no)} · ${esc(x.w)} cm</bdi>`:`<bdi>${esc(x.no)}</bdi>`;
const fbNo=s=>String(s||'').replace(/\s+/g,' ').trim().toLowerCase();
/* the fabrics a salon needs: those of its cut pieces (before any design: flower, accessory, plain) */
function fsNeed(it){try{const u=new Set(cdPieces(it,calc(it),1).map(p=>p.f));if(u.size)return CD_FORD.filter(f=>u.has(f))}catch(e){}return['A','B','C']}
const fsOk=it=>!!(it.fsel&&it.fsel.ok&&it.fsel.f)&&fsNeed(it).every(f=>it.fsel.f[f]);
/* orders recorded before 20/12 with their fabric numbers written by hand: nothing to warn about */
const fsOld=it=>!it.fsel&&fsNeed(it).every(f=>(it.cfab||{})[f]);
function fbPut(it,k,x){const s=it.fsel=it.fsel&&typeof it.fsel==='object'?it.fsel:{};s.f=s.f||{};delete s.ok;it.cfab=it.cfab&&typeof it.cfab==='object'?it.cfab:{};it.cfws=it.cfws||{};
 if(x){s.f[k]={id:x.id,no:String(x.no),w:String(x.w),h:fbHex(x.h)};it.cfab[k]=String(x.no);it.cfws[k]=String(x.w)}else{delete s.f[k];delete it.cfab[k];delete it.cfws[k]}
 if(x&&x.ph&&x.ph.id)(it.s3f=it.s3f||{})[k]=JSON.parse(JSON.stringify(x.ph));else if(it.s3f){delete it.s3f[k];if(!Object.keys(it.s3f).length)delete it.s3f}}
const fsMod=it=>{const s=it.fsel||{},o=s.o||{};return Object.keys(o).some(k=>fsNeed(it).includes(k)&&((s.f||{})[k]||{}).id!==o[k])};
/* the line under the order's 3D button */
const fsLine=it=>fsOk(it)?`<p class="fbline ok"><i data-lucide="check"></i>الأقمشة معتمدة${it.fsel.n?' · '+esc(it.fsel.n)+(fsMod(it)?' (معدّلة)':''):''}</p>`:(it.fsel||fbAll().length)&&!fsOld(it)?'<p class="fbline">الأقمشة غير معتمدة بعد</p>':'';
/* a photo: at most 900 px, its repeat looked for, a small picture and its average colour */
async function fbPhoto(f){const u=URL.createObjectURL(f);try{const im=new Image();im.src=u;await im.decode();const z=Math.min(1,900/Math.max(im.naturalWidth,im.naturalHeight)),c=mkc(im.naturalWidth*z,im.naturalHeight*z);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
 let ju=c.toDataURL('image/jpeg',.8);if(ju.length>260000)ju=c.toDataURL('image/jpeg',.55);const a=findRepeat(c),q=Math.min(c.width,c.height),t=mkc(56,56);t.getContext('2d').drawImage(c,(c.width-q)/2,(c.height-q)/2,q,q,0,0,56,56);
 const o=mkc(8,8).getContext('2d');o.drawImage(c,0,0,8,8);const d=o.getImageData(0,0,8,8).data,s=[0,0,0];for(let i=0;i<d.length;i+=4)for(let j=0;j<3;j++)s[j]+=d[i+j]/64;
 return{u:ju,th:t.toDataURL('image/jpeg',.7),h:'#'+s.map(v=>Math.round(v).toString(16).padStart(2,'0')).join(''),ph:{id:'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,8),c:a||[0,0,c.width,c.height],w:30,mode:'s',rot:0,cen:1}}}finally{URL.revokeObjectURL(u)}}

/* ---- Settings → المقاسات الافتراضية → «مكتبة الأقمشة» and «مجموعات الأقمشة» (saved at once with the page's own button, not held) ---- */
function fbSave(){const h=SET_HOLD;SET_HOLD=null;saveCompany();if(h)holdStart();toast('تم الحفظ')}
const fbBack=(t,a)=>`<div class="srow"><button class="nav prev" ${a}><i data-lucide="chevron-right"></i>${t}</button></div>`;
/* the library fabrics for one place (at: the data attribute of the buttons) */
const fbPicks=(k,cur,at,none)=>{const L=fbAll().filter(x=>x.t===FB_OF[k]);return `<div class="fbpk">${none?`<button ${at(' ')} aria-pressed="${!cur}"><i class="fbd none"></i>بدون</button>`:''}${L.map(x=>`<button ${at(esc(x.id))} aria-pressed="${cur===x.id}"><i class="fbd" style="${fbBg(x)}"></i><bdi dir="ltr">${esc(x.no)}</bdi></button>`).join('')}${L.length?'':`<p class="note">لا يوجد ${FB_T[FB_OF[k]]} في مكتبة الأقمشة بعد.</p>`}</div>`};

/* ---- Settings → المقاسات الافتراضية → «موديلات الخياطة» (21/12): the sets, one of them the default of the new salons; chosen in the 3D page ---- */
let SWED=null,SWERR='';
function swEditor(dis){if(SWED){const s=SWED,bl=s.k==='bl';return fbBack('موديلات الخياطة','data-swback')+`<h3 class="dfh">${s.id?'تعديل الموديل':'موديل جديد'}</h3><div class="side">
  <label class="lbl" for="swn" style="margin-top:0">اسم الموديل</label><input id="swn" data-swn maxlength="40" value="${esc(s.n||'')}" ${dis}>
  <span class="lbl">طريقة الخياطة</span><div class="segc">${Object.keys(SEW_K).map(k=>`<button data-swk="${k}" aria-pressed="${s.k===k}" ${dis}>${SEW_K[k]}</button>`).join('')}</div>
  ${bl?`<label class="lbl" for="swg">عرض الجنب</label><div class="unit"><input id="swg" data-swg inputmode="decimal" lang="en" dir="ltr" value="${esc(s.g??6)}" ${dis}><span>cm</span></div>
  <label class="lbl" for="swc">سُمك الحبل</label><div class="unit"><input id="swc" data-swc inputmode="decimal" lang="en" dir="ltr" value="${esc(s.cord??1)}" ${dis}><span>cm</span></div>`:''}
  <p class="note">${esc(swDesc(s))}</p>
  <label class="dfrow"><span>الموديل الافتراضي للصالونات الجديدة</span><input type="checkbox" data-swdef ${s.def?'checked':''} ${dis}></label>
  <p class="note fberr" aria-live="polite">${esc(SWERR)}</p></div><div class="row"><button class="btn pri" data-swok ${dis}><i data-lucide="check"></i>حفظ الموديل</button>${s.id&&swAll().length>1?`<button class="btn" data-swdel style="color:var(--bad)" ${dis}><i data-lucide="trash-2"></i>حذف الموديل</button>`:''}</div>`}
 const D=swDef();return fbBack('الخياطة والمخدات','data-dft="home"')+`<h3 class="dfh">موديلات الخياطة</h3><p class="note">تختار الموديل لكل صالون في صفحة 3D ← تخصيص ← الخياطة. الافتراضي يُختار تلقائيًا لكل صالون جديد. تعديل موديل هنا لا يغيّر الطلبيات المسجّلة.</p>
 <div class="side dfl">${swAll().map(s=>`<button class="tmrow" data-swed="${esc(s.id)}"><span class="grow"><b>${esc(s.n)}${s.id===D.id?' <small class="swdf">افتراضي</small>':''}</b><small>${esc(swDesc(s))}</small></span><i data-lucide="chevron-left"></i></button>`).join('')}</div>
 ${dis?'':'<div class="row"><button class="btn" data-swadd><i data-lucide="plus"></i>موديل جديد</button></div>'}`}
function swCheck(s){if(!fbNo(s.n))return'اكتب اسم الموديل';if(swAll().some(y=>y.id!==s.id&&fbNo(y.n)===fbNo(s.n)))return'هذا الاسم موجود في موديل آخر';if(s.k==='bl'){const g=num(s.g),c=num(s.cord);if(!(g>=1&&g<=30))return'اكتب عرض الجنب بين 1 و30 cm';if(!(c>0&&c<=5))return'اكتب سُمك الحبل بين 0.5 و5 cm'}return''}
window.addEventListener('click',async e=>{const b=e.target.closest('[data-swback],[data-swed],[data-swadd],[data-swk],[data-swok],[data-swdel]');if(!b||!b.closest('#app'))return;e.stopPropagation();const d=b.dataset,top=()=>{render(true);scrollTo(0,0)};
 if(d.swback!=null){SWED=null;SWERR='';top();return}
 if(d.swed){const s=swAll().find(x=>x.id===d.swed);SWED={...JSON.parse(JSON.stringify(s)),def:swDef().id===s.id};SWERR='';top();return}
 if(!CANW()||b.disabled)return;
 if(d.swadd!=null){SWED={n:'',k:'bl',g:6,cord:1};SWERR='';top();return}
 if(d.swk){SWED.k=d.swk;SWERR=''}
 else if(d.swok!=null){SWERR=swCheck(SWED);if(!SWERR){const s=SWED,L=swAll().map(x=>({...x})),def=s.def;delete s.def;s.n=s.n.trim();if(s.k==='bl'){s.g=num(s.g);s.cord=num(s.cord)}else{delete s.g;delete s.cord}
  if(s.id)L[L.findIndex(y=>y.id===s.id)]=s;else{s.id='w'+rid(8);L.push(s)}settings.sews=L;if(def)settings.sewDef=s.id;else if(settings.sewDef===s.id||!settings.sewDef)settings.sewDef=(L.find(x=>x.id!==s.id)||s).id;SWED=null;fbSave();top();return}}
 else if(d.swdel!=null){if(!(await askDlg({title:'حذف الموديل؟',msg:'الطلبيات التي اختيرت فيها لا تتغير.',ok:'حذف',danger:1})))return;const L=swAll().filter(s=>s.id!==SWED.id);settings.sews=L;if(!L.some(s=>s.id===settings.sewDef))settings.sewDef=L[0].id;SWED=null;fbSave();top();return}
 render(true)},true);
document.addEventListener('input',e=>{const d=(e.target&&e.target.dataset)||{},v=e.target.value;if(!SWED)return;if(d.swn!=null)SWED.n=v;else if(d.swg!=null)SWED.g=v;else if(d.swc!=null)SWED.cord=v;else return;SWERR='';const p=document.querySelector('.fberr');if(p)p.textContent=''});
document.addEventListener('change',e=>{const t=e.target;if(SWED&&t.dataset&&t.dataset.swdef!=null)SWED.def=t.checked});
