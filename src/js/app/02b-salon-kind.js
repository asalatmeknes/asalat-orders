
/* =====================================================================
   24/12 (asked; chosen on the model «ثلاث نسخ للصالون»): three versions of the salon, chosen once in the settings.
   it.sv: 'w' wood only · 'f' foam only · absent = the whole salon (every order from before).
   · wood: no foam, no cushions, no tables. The walls are measured as always.
   · foam: the lengths are the foam itself, edge to edge with its corners; no back, no armrests, no wood colour. The cushions stay.
   · a foam salon can become a whole one: THE FOAM KEEPS ITS SIZE and the wood grows around it. it.fx = the foam lengths;
     the wall lengths follow by themselves (fxSync, called from syncR) whenever an armrest, a box, a back or a decoration changes.
   ===================================================================== */
const SVN={full:['صالون كامل','خشب وإسفنج ومخدات وطاولات'],wood:['خشب فقط','للنجار: بدون إسفنج ولا مخدات'],foam:['إسفنج فقط','القياس مباشرة على الإسفنج']};
const svTail=it=>sW(it)?' · خشب فقط':sF(it)?' · إسفنج فقط':'';
const sstN=(it,i)=>i===4&&sF(it)?'قياس الإسفنج':i===7&&sF(it)?'المخدات':i===10&&!sW(it)&&!s3dOk(it)?(sF(it)?'الأقمشة':'الخشب والأقمشة'):SST[i]||'',sstL=it=>SST.map((_,i)=>sstN(it,i));
/* a corner by its name in this version: the carpenter has no foam corner, the foam order no triangular box */
const ctN=(it,k)=>sW(it)&&k==='cushion'?'خشب الزاوية':(CTYPE[k]||{}).n||'',ctD=(it,k)=>sW(it)?({cushion:'قطعة خشب كاملة',tri:'بوكس مثلث + خشب مقصوص',pass:'ضلع يمر حتى الجدار'}[k]||CTYPE[k].d):sF(it)&&k==='tri'?'إسفنج مقصوص، بدون البوكس':(CTYPE[k]||{}).d||'';
const svTri=(it,s)=>sF(it)?s.replace(/fill="#6b4a2b"/g,'fill="#ffffff"').replace(/<text[^>]*>بوكس مثلث<\/text>/,''):s;
/* what comes on top of the foam on one side: armrests, boxes, decoration, front panels, the backs that meet it */
function fxAdd(it,k){const c=backCut(it,k),f=endCut(it,k);let v=c.s+c.e+f.s+f.e;(endsOf(it)||[]).forEach(([q,p])=>{if(q===k)v+=eDecor(it,k+p)+eW(it,k+p)});((it.mids||{})[k]||[]).forEach(m=>{v+=num(m.w)||40});return v}
function fxSync(it){if(!it.fx)return;sidesOf(it).forEach(k=>{const b=num(it.fx[k]);if(!b)return;const v=String(Math.round((b+fxAdd(it,k))*100)/100);it.wood[k]=v;if(it.shape==='R')it.ra=v})}
/* a wall typed by hand after the change: the foam becomes what is left of it */
const fxBack=(it,k,v)=>{if(it.fx)it.fx[k]=Math.max(0,num(v)-fxAdd(it,k))};
const svNets=it=>{const c=calc(it)||{};return Object.fromEntries(sidesOf(it).map(k=>[k,c[k]?c[k].mat:0]))};

/* ---------- the settings page ---------- */
/* 25/12 (his choices on the second model): on the account page, under the name: one small line with an arrow, no picture; it opens the
   choices in a sheet from the bottom, the chosen one with a frame only. The three are named after who works with the app; the names of
   the products («خشب فقط», «إسفنج فقط») stay as they are. The manager chooses for the whole company */
const SVA={full:['صانع الأثاث','خشب وإسفنج ومخدات وطاولات'],wood:['النجار','خشب فقط، بدون إسفنج ولا مخدات'],foam:['خياط الأفرشة','إسفنج فقط، القياس مباشرة على الإسفنج']};
const svNow=()=>SVA[settings.salonV]?settings.salonV:'full';
function svAcc(){const v=svNow();return `<div class="side svacc"><h3>نسخة عمل التطبيق</h3><button class="svone" data-svopen aria-haspopup="dialog"><b>${SVA[v][0]}</b><i data-lucide="chevron-down"></i></button><p class="note">تُطبَّق على كل صالون جديد عند الجميع. الطلبيات المسجّلة من قبل تبقى كما هي.</p>${v==='foam'?'<p class="note">من مراجعة الصالون يمكن تحويل طلبية الإسفنج إلى صالون كامل: يبقى الإسفنج كما هو، ويُحسب الخشب حوله.</p>':''}</div>`}
const svSheet=()=>cncSheet(`<h3 id="shtt">نسخة عمل التطبيق</h3><div class="shb svset" role="group" aria-label="نسخة عمل التطبيق">${Object.entries(SVA).map(([k,[n,d]])=>`<button class="svcard" data-svset="${k}" aria-pressed="${svNow()===k}"><span><b>${n}</b><small>${d}</small></span><i class="svck"></i></button>`).join('')}</div><button class="btn cancel" data-cncx>إغلاق</button>`);
const svIco=v=>`<svg viewBox="0 0 84 62" aria-hidden="true">${v!=='foam'?'<path d="M4 4h76v54H54V30H4z" fill="#E3CFA6" stroke="#4a3520" stroke-width="2"/><path d="M4 4h8v26H4zM54 50h26v8H54z" fill="#6b4a2b"/>':''}${v!=='wood'?`<path d="${v==='foam'?'M4 4h76v54H54V30H4z':'M15 8h61v39H58V26H15z'}" fill="#5a6fd6" stroke="#16203a" stroke-width="2"/>`:''}</svg>`;

/* ---------- from foam to the whole salon ---------- */
let CONV=null;const cvOn=it=>!!CONV&&CONV.uid===itemUid(it);
function cvStart(it){if(!sF(it))return;if(!sidesOf(it).some(k=>num(it.wood[k]))){toast('أدخل قياس الإسفنج أولاً');return}
 CONV={uid:itemUid(it),snap:JSON.stringify(it),net:svNets(it)};it.fx={};sidesOf(it).forEach(k=>{it.fx[k]=num(it.shape==='R'?it.ra:it.wood[k])});delete it.sv;if(!String(it.color||'').trim())Object.assign(it,{...wdDef(),s3c:{...wdDef().s3c,...(it.s3c||{})}});
 Object.assign(it,{etype:{},ends:{},eshape:{},bstyle:{},dlen:{},dafter:{},mids:{},back:{}});ensure(it);save();render();window.scrollTo(0,0)}
function vConv(it){const o=calc(it),B=CONV.net,cs=cornersOf(it)||[],ch=(a,b)=>Math.abs(a-b)>.05?' chg':'';
 const T=[['arm','مسند'],['box','بوكس'],['none','بدون'],['decor','قطعة ديكور']];
 return `<div class="wnav"><button class="btn wprev" data-cvx>إلغاء</button><button class="btn main wnext" data-cvok>تأكيد التحويل</button></div>
 <div class="cvs"><h2>التحويل إلى صالون كامل</h2><p class="note">الإسفنج يبقى كما هو، والخشب يكبر حوله.</p><div class="plan"><svg data-plan="plan" role="img" aria-label="مخطط الجلسة"></svg></div>
 <div class="sheet"><table class="cvt"><tr><th>الجهة</th><th>الإسفنج قبل</th><th>الإسفنج بعد</th><th>الخشب</th><th>الجدار</th></tr>${sidesOf(it).map(k=>`<tr><td>${k}</td><td class="n">${f1(B[k])}</td><td class="n${ch(B[k],o[k].mat)}">${f1(o[k].mat)}</td><td class="n">${f1(o[k].wood)}</td><td class="n">${f1(num(it.wood[k]))}</td></tr>`).join('')}</table></div>
 ${(endsOf(it)||[]).map(([k,p])=>{const e=k+p,t=(it.etype||{})[e]||'arm';return `<div class="side"><h3>${p==='s'?'بداية':'نهاية'} ${k}</h3><div class="srow">${T.map(([v,n])=>`<button class="pill ${t===v?'on':''}" data-etype="${e}:${v}" aria-pressed="${t===v}">${n}</button>`).join('')}</div>${t==='decor'?`<label class="lbl" for="dlen${e}">طول قطعة الديكور</label><div class="unit"><input id="dlen${e}" data-dlen="${e}" inputmode="decimal" lang="en" dir="ltr" value="${esc((it.dlen||{})[e]||'')}"><span>cm</span></div>`:''}</div>`}).join('')}
 ${cs.map(([p,n],i)=>`<div class="side"><h3>الزاوية ${i+1} (${p}-${n})</h3><div class="srow">${[['cushion','إسفنج زاوية'],['tri','بوكس مثلث'],['pass','تداخل']].map(([v,t])=>`<button class="pill ${it.corners[i].type===v?'on':''}" data-cvc="${i}:${v}" aria-pressed="${it.corners[i].type===v}">${t}</button>`).join('')}</div></div>`).join('')}
 ${backOK(it)?`<div class="side"><h3>الظهر</h3><div class="srow">${sidesOf(it).map(k=>{const on=hasBack(it,k);return `<button class="pill ${on?'on':''}" data-bside="${k}" aria-pressed="${on}">${on?'✓ ':''}ظهر ${k}</button>`}).join('')}</div></div>`:''}
 <p class="note">بعد التأكيد تختار أشكال المساند، ثم الخشب في المرحلة الأخيرة.</p></div>`}
window.addEventListener('click',async e=>{const b=e.target.closest('[data-svset],[data-svopen],[data-cvgo],[data-cvx],[data-cvok],[data-cvc],[data-cvord]');if(!b||!b.closest('#app,#shsheet'))return;const d=b.dataset;e.stopPropagation();
 if(d.svopen!=null){svSheet();return}
 if(d.svset){if(!(await needAdmin()))return;settings.salonV=d.svset;$('#shsheet').hidden=true;await saveCompany();render(true);return}
 if(d.cvord){const[id,i]=d.cvord.split(':');dtEditItem(id,+i,SLAST);const it=edit!=null&&order.id===id&&order.items[edit];if(it&&sF(it))cvStart(it);return}
 const it=edit!=null&&order.items[edit];if(!it||it.type!=='salon')return;
 if(d.cvgo!=null)return cvStart(it);
 if(d.cvc){/* the corner keeps its size: only what is made of changes */const[i,v]=d.cvc.split(':'),c=it.corners[i],s=CONV&&JSON.parse(CONV.snap).corners[i];c.type=v;if(v!=='pass'){const z=s&&s.type!=='pass'&&num(s.a)||100;c.a=c.b=String(z)}save();render(true);return}
 if(d.cvx!=null){if(CONV&&cvOn(it)){order.items[edit]=JSON.parse(CONV.snap);CONV=null;sstep=SLAST;save();render();window.scrollTo(0,0)}return}
 if(d.cvok!=null){CONV=null;sstep=(endsOf(it)||[]).some(([k,p])=>eKind(it,k+p)!=='none')?6:7;tab='arms';save();render();window.scrollTo(0,0);toast('تحوّلت الطلبية إلى صالون كامل. اختر أشكال المساند، ثم الخشب في المرحلة الأخيرة.')}},true);
