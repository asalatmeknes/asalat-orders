/* ======================================================================
   27/12 (asked) — المزيد → «الموردين», the manager only: the suppliers by what they sell (wood, foam, fabric, paint, glass, other) and «إضافة مورد».
   31/12 (asked) — the kinds are on the first page at once, without the button that opened them; a search by name, number or note over all of them.
   settings.sup.L = [{id, k: what he sells, n: name, p: WhatsApp number, o: a note}]. The one foam number written before (settings.sup.tel) is read as a foam supplier until the list is saved.
   ====================================================================== */
const SUP=(()=>{
/* simple drawings, black and white, like the services */
const sv=b=>`<svg viewBox="0 0 64 44" aria-hidden="true" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round">${b}</svg>`;
const K={wood:['الخشب',sv('<path class="g" d="M6 32l34-12 18 6-34 12z"/><path d="M6 20L40 8l18 6-34 12z"/><path class="g" d="M6 20v5l18 6v-5zM24 26v5l34-12v-5z"/><path fill="none" d="M18 21l22-8"/>')],
 foam:['الإسفنج',sv('<path d="M5 18L38 6l21 8-33 12z"/><path class="g" d="M5 18v13l21 8V26zM26 26v13l33-12V14z"/><path fill="none" d="M12 26h.01M19 31h.01M34 29h.01M43 27h.01M51 21h.01"/>')],
 fab:['الثوب',sv('<path class="g" d="M8 7h38v24H8z"/><ellipse cx="46" cy="19" rx="7" ry="12"/><ellipse cx="46" cy="19" rx="2.200" ry="4.500"/><path class="g" d="M8 31v7h28q4 0 4-4v-3"/>')],
 paint:['الصباغة',sv('<path class="g" d="M10 16v20q0 4 14 4t14-4V16z"/><ellipse cx="24" cy="16" rx="14" ry="5"/><path fill="none" d="M10 16Q11 3 24 3t14 13"/><path class="g" d="M52 5v13M47 18h10v6l-2 15h-6l-2-15zM47 24h10"/>')],
 glass:['الزجاج',sv('<path class="g" d="M14 6h36v32H14z"/><path d="M18 10h28v24H18z"/><path fill="none" d="M23 24l9-9M23 30l15-15M31 30l9-9"/>')],
 other:['آخر',sv('<path d="M10 13l22-8 22 8-22 8z"/><path class="g" d="M10 13v18l22 9V21zM32 21v19l22-9V13z"/>')]};
let at='',Q=null,F=null,er='',sure=0,from='';const $=i=>document.getElementById(i);
const raw=()=>settings.sup||{},list=()=>Array.isArray(raw().L)?raw().L.filter(x=>x&&K[x.k]):raw().tel?[{id:'f0',k:'foam',n:'مورد الإسفنج',p:raw().tel,o:''}]:[],of=k=>list().filter(x=>x.k===k);
const save=L=>{const{tel,...s}=raw();settings.sup={...s,L};queueCompany()},go=p=>{at=p==='types'?'':p;er='';sure=0;render();scrollTo(0,0)};
const bk=(p,t)=>p==null?`<div class="srow"><button class="nav prev" data-view="more"><i data-lucide="chevron-right"></i>${t}</button></div>`:`<div class="srow"><button class="nav prev" data-su="at:${p}"><i data-lucide="chevron-right"></i>${t}</button></div>`;
const lat=p=>String(p||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)),tel=p=>{p=digits(p);return /^05\d{8}$/.test(p)?p.replace(/(\d{3})(\d{3})(\d{4})/,'$1 $2 $3'):p},cnt=k=>{const n=of(k).length;return n===1?'مورد واحد':n===2?'موردان':n>10?n+' مورداً':n?n+' موردين':'لا يوجد بعد'};
const SC='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h4l2 5-2.500 1.500a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/></svg>',SW='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1.300-4A8.500 8.500 0 1 1 8.500 19z"/></svg>';
const card=(x,k)=>{const n=waNum(x.p);return `<article class="su-c"><div><b>${esc(x.n)}${k===1?` <small>${K[x.k][0]}</small>`:''}</b><button data-su="ed:${esc(x.id)}" aria-label="تعديل ${esc(x.n)}">تعديل</button></div><p dir="ltr">${esc(tel(x.p))}</p>${x.o?`<small>${esc(x.o)}</small>`:''}<div class="su-go"><a href="tel:+${esc(n)}">${SC}اتصال</a><a class="w" target="_blank" rel="noopener" href="https://wa.me/${esc(n)}">${SW}واتساب</a></div></article>`};
function page(){const wt=wtx();
 if(F)return bk(from,'رجوع')+`<h2>${F.id?'تعديل المورد':'إضافة مورد'}</h2><h3 id="sukl">ماذا يبيع؟</h3><div class="su-k" role="group" aria-labelledby="sukl">${Object.keys(K).map(k=>`<button data-su="k:${k}" aria-pressed="${F.k===k}">${K[k][1]}${K[k][0]}</button>`).join('')}</div><label for="sun">الاسم</label><input id="sun" data-sui="n" value="${esc(F.n)}" maxlength="60" autocomplete="off" placeholder="المورد أو المحل"><label for="sup0">رقم واتساب</label><input id="sup0" data-sui="p" inputmode="tel" dir="ltr" value="${esc(F.p)}" placeholder="050 000 0000" autocomplete="off"><label for="suo">ملاحظة (اختياري)</label><textarea id="suo" data-sui="o" rows="2" maxlength="200">${esc(F.o)}</textarea>${er?`<p class="su-er" role="alert">${er}</p>`:''}<button class="fm-b1" data-su="save">حفظ</button>${F.id?`<button class="su-dl" data-su="del">${sure?'اضغط مرة ثانية لتأكيد الحذف':'حذف المورد'}</button>`:''}`;
 if(K[at])return bk('','الموردين')+`<h2>${at==='other'?'موردون آخرون':'موردين '+K[at][0]}</h2>${of(at).map(x=>card(x)).join('')||'<div class="empty">لا يوجد مورد هنا بعد.</div>'}<button class="su-ad" data-su="add">+ إضافة مورد</button>${at==='foam'?FM.page():''}`;
 return bk(null,'المزيد')+`<div class="su-h"><h2>الموردين</h2><button data-su="q" aria-expanded="${Q!=null}" aria-label="${Q!=null?'إغلاق البحث':'بحث'}">${Q!=null?'<span aria-hidden="true">×</span>':'<i data-lucide="search"></i>بحث'}</button></div>${Q!=null?`<input id="suq" type="text" enterkeyhint="search" autocomplete="off" maxlength="40" aria-label="بحث عن مورد" placeholder="اسم المورد أو رقمه" value="${esc(Q)}">`:''}<div id="suR">${body(wt)}</div>`}
const nq=t=>lat(t).replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[\s\-_.+]/g,'').toLowerCase(),hit=()=>{const q=nq(Q);return!q?[]:list().filter(x=>[x.n,x.o,K[x.k][0]].some(v=>nq(v).includes(q))||/^\d+$/.test(q)&&(digits(lat(x.p)).includes(q)||waNum(x.p).includes(q.replace(/^0/,''))))};
/* under the title: what is found, or the kinds */
function body(wt){if(Q!=null&&nq(Q)){const R=hit();return `<div class="su-r">${R.map(x=>card(x,1)).join('')||'<div class="empty">لا يوجد مورد بهذا الاسم أو الرقم.</div>'}</div>`}
 return `<div class="su-g">${Object.keys(K).map(k=>`<button data-su="at:${k}">${K[k][1]}<b>${K[k][0]}</b><small>${cnt(k)}</small>${k==='foam'?wt:''}</button>`).join('')}</div><button class="su-ad" data-su="add">+ إضافة مورد</button>`}
const wtx=()=>{const w=FM.wait();return w?`<em>${w===1?'طلبية تنتظر الإسفنج':w+' طلبيات تنتظر الإسفنج'}</em>`:''};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-su]');if(!b||!CANW())return;const i=b.dataset.su.indexOf(':'),a=i<0?b.dataset.su:b.dataset.su.slice(0,i),v=i<0?'':b.dataset.su.slice(i+1);
 if(a==='at'){F=null;go(v)}
 else if(a==='q'){Q=Q==null?'':null;render(true);const i=$('suq');if(i)i.focus({preventScroll:true})}
 else if(a==='add'){from=at;F={id:'',k:K[at]?at:'',n:'',p:'',o:''};go(at)}
 else if(a==='ed'){const x=list().find(z=>z.id===v);if(x){from=at;F={o:'',...x};go(at)}}
 else if(a==='k'){F.k=v;er='';render(true)}
 else if(a==='save'){F.p=lat(F.p);const n=waNum(F.p),bad=!F.k?'اختر ماذا يبيع.':!F.n.trim()?'اكتب الاسم.':n.length<9||n.length>15?'رقم واتساب ناقص أو غير صحيح.':(list().find(x=>x.id!==F.id&&x.k===F.k&&waNum(x.p)===n)||0).n;if(bad){er=/^(اختر|اكتب|رقم)/.test(bad)?bad:'هذا الرقم مسجّل من قبل باسم '+esc(bad)+'.';render(true);return}
  const x={id:F.id||'s'+Date.now(),k:F.k,n:F.n.trim(),p:F.p.trim(),o:F.o.trim()},L=list();save(F.id?L.map(q=>q.id===x.id?x:q):[...L,x]);F=null;go(x.k);toast('حُفظ المورد')}
 else if(a==='del'){if(!sure){sure=1;render(true);return}save(list().filter(x=>x.id!==F.id));F=null;go(from);toast('حُذف المورد')}});
document.addEventListener('input',e=>{const k=e.target.dataset&&e.target.dataset.sui;if(k&&F)F[k]=e.target.value;else if(e.target.id==='suq'){Q=e.target.value;const b=$('suR');if(b)b.innerHTML=body(wtx())}});
return{page,of,list,at:()=>F?'f':at,open(){at='';Q=null;F=null;er='';sure=0;FM.start()}}})();
function vSup(){return `<div id="sup">${CANW()?SUP.page():''}</div>`}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.mtile[data-view="sup"]'))SUP.open()},true);
