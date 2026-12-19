/* ======================================================================
   One wood colour for every wooden piece (19/12). A library in Settings (name + colour); the order keeps the name in it.color, as before
   (the carpenter's sheet prints it), and it.wcol = {n,h}: the colour it had the day it was chosen, so editing the library never changes an
   order already recorded. 3D draws the wood, the carved front, the armrests, the boxes, the back and the table with that one colour.
   ====================================================================== */
const WD_SEED=()=>[['w1','جوزي','#6a4328'],['w2','بني فاتح','#a9744a'],['w3','زان طبيعي','#c99a66'],['w4','ماهوجني','#5a2318'],['w5','ذهبي','#b5883e'],['w6','أسود','#2b2523'],['w7','كريمي','#d9c7a3'],['w8','أبيض','#e8e2d6']].map(([id,n,h])=>({id,n,h}));
const woodAll=()=>{const L=Array.isArray(settings.woods)?settings.woods.filter(w=>w&&w.n&&/^#[0-9a-f]{6}$/i.test(w.h||'')):[];return L.length?L:WD_SEED()};
const woodNorm=s=>String(s||'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/\s+/g,' ').trim();
/* an exact name first, then the longest name found in what was written («بني جوزي» → جوزي) */
const woodFind=t=>{const x=woodNorm(t);if(!x)return null;const L=woodAll();return L.find(w=>woodNorm(w.n)===x)||L.filter(w=>x.includes(woodNorm(w.n))).sort((a,b)=>b.n.length-a.n.length)[0]||null};
const woodHex=it=>{const t=String(it.color||'').trim(),c=it.wcol;if(c&&c.n===t&&/^#[0-9a-f]{6}$/i.test(c.h||''))return c.h;const w=woodFind(t);if(w)return w.h;const x=woodNorm(t);return/اسود/.test(x)?'#2b2523':/ابيض/.test(x)?'#e8e2d6':/كريم|بيج/.test(x)?'#d9c7a3':/فاتح|طبيعي|زان/.test(x)?'#a9744a':/ذهب/.test(x)?'#b5883e':'#6a4328'};
function woodSet(it,w){it.color=w.n;it.wcol={n:w.n,h:w.h}}
/* the stage «لون الخشب» of the order */
function sColor(it){const cur=String(it.color||'').trim(),L=woodAll(),used=woodColors().filter(x=>!L.some(w=>w.n===x));return `<h2>لون الخشب</h2><p class="note">لون واحد لكل القطع الخشبية: خشب الصالون والواجهة والزوايا والمساند والبوكسات والطاولات. يظهر في أوراق التصنيع وفي عرض 3D.</p>
 <div class="side"><div class="wdlib">${L.map(w=>`<button data-wd="${esc(w.id)}" aria-pressed="${cur===w.n}"><i style="background:${w.h}"></i>${esc(w.n)}</button>`).join('')}</div>
 ${used.length?`<h3>ألوان مكتوبة سابقاً</h3><div class="wclrs">${used.map(x=>`<button class="pill ${x===cur?'on':''}" data-wclr="${esc(x)}">${esc(x)}</button>`).join('')}</div>`:''}
 <label class="lbl" for="wclr">أو اكتب لوناً آخر</label><input id="wclr" data-f="color" value="${esc(it.color||'')}" placeholder="مثال: بني جوزي" aria-label="لون الخشب"></div>`}
/* Settings → المقاسات والقيم الافتراضية → ألوان الخشب */
function wdEditor(dis){const L=woodAll();return `<div class="srow"><button class="nav prev" data-dft="home"><i data-lucide="chevron-right"></i>المقاسات الافتراضية</button></div><h3 class="dfh">ألوان الخشب</h3>
 <p class="note">يظهر اللون في الطلبية وورقة التصنيع وعرض 3D. تعديل لون هنا لا يغيّر الطلبيات التي اختير فيها من قبل.</p>
 <div class="side dfl">${L.map((w,i)=>`<div class="wdrow"><input type="color" data-wdh="${i}" value="${w.h}" aria-label="لون ${esc(w.n)}" ${dis}><input data-wdn="${i}" value="${esc(w.n)}" aria-label="اسم اللون" maxlength="40" ${dis}><button class="kebab" data-wdx="${i}" aria-label="حذف ${esc(w.n)}" ${dis||L.length<2?'disabled':''}><i data-lucide="trash-2"></i></button></div>`).join('')}</div>
 ${dis?'':`<div class="row"><button class="btn" data-wdadd><i data-lucide="plus"></i>لون جديد</button></div>`}`}
function woodMat(){settings.woods=woodAll().map(w=>({...w}))}
document.addEventListener('change',e=>{const d=(e.target&&e.target.dataset)||{};if(d.wdh==null&&d.wdn==null||!CANW())return;woodMat();const w=settings.woods[+(d.wdh??d.wdn)];if(!w)return;
 if(d.wdh!=null)w.h=e.target.value;else{const n=e.target.value.trim();if(!n||settings.woods.some(x=>x!==w&&x.n===n)){toast(n?'هذا الاسم موجود من قبل':'اكتب اسم اللون');e.target.value=w.n;return}w.n=n}saveCompany()});
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-wd],[data-wdx],[data-wdadd]');if(!b)return;const d=b.dataset;
 if(d.wd){const w=woodAll().find(x=>x.id===d.wd),it=edit!=null&&order.items[edit];if(w&&it){woodSet(it,w);save();render(true)}return}
 if(!CANW())return;woodMat();if(d.wdadd!=null){let n='لون جديد',i=2;while(settings.woods.some(x=>x.n===n))n='لون جديد '+i++;settings.woods.push({id:'w'+rid(6),n,h:'#8a5a34'});saveCompany();render(true);const q=document.querySelectorAll('[data-wdn]');const l=q[q.length-1];if(l){l.focus();l.select()}return}
 const w=settings.woods[+d.wdx];if(!w||settings.woods.length<2)return;if(!(await askDlg({title:'حذف اللون؟',msg:`يُحذف «${w.n}» من القائمة. الطلبيات التي اختير فيها لا تتغير.`,ok:'حذف',danger:1})))return;settings.woods=settings.woods.filter(x=>x.id!==w.id);saveCompany();render(true)});
