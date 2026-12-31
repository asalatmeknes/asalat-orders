/* =====================================================================
   THE ENDS OF THE SALON (01/01/2027, asked): the page shows only the kinds (مسند، بوكس، بدون، قطعة ديكور), so that «وسط الإسفنج» under them is seen.
   A kind pressed opens a window in the middle of the screen with the pictures (the width too; the length of a decoration piece and what comes after it).
   A picture pressed closes the window, and only the chosen picture stays on the page; pressed, it opens the window again. The boxes of the middle work the same way.
   ===================================================================== */
/* ABD: {u: the product, e: 'As'} an end, or {u, m: ['A',0]} a piece of the middle; w: he wrote a width, the one of the model does not replace it */
let ABD=null;
const abW=v=>num(v)?`<bdi dir="ltr">${f1(num(v))} cm</bdi>`:'';
const abImg=(id)=>{const m=abModel(id);return{n:m?m.name:'',s:m?tbImgSrc(m):''}};
/* the chosen picture on the page, or the button that asks for it */
const abCard=(at,kind,id,sub)=>{const x=id?abImg(id):null,nm=kind==='box'?'البوكس':'المسند';return x?`<button class="abp" data-abp="${at}" aria-label="${nm}: ${esc(x.n)}. اضغط للتغيير">${x.s?`<img src="${x.s}" alt="">`:`<b>${esc(x.n)}</b>`}${sub?`<span>${sub}</span>`:''}</button>`:`<button class="abp no" data-abp="${at}">اختر شكل ${nm}${sub?`<span>${sub}</span>`:''}</button>`};
const abPics=(kind,cur,attr)=>`<div class="armpics abg">${abPicks(kind,cur).map(m=>{const src=tbImgSrc(m),n=esc(m.name);return `<button class="armpic ${cur===m.id?'on':''}" ${attr(m.id)} aria-pressed="${cur===m.id}" aria-label="${n}">${src?`<img src="${src}" alt="">`:`<span>${n}</span>`}</button>`}).join('')||'<p class="note">لا توجد أشكال بعد. أضفها من المزيد ← موديلات الخشب.</p>'}</div>`;
const endNm=e=>(e.slice(-1)==='s'?'بداية ':'نهاية ')+e.slice(0,-1);
function armsUI(it){const E=(endsOf(it)||[]).map(([a,b])=>a+b);if(!E.length)return'';
 /* 01/01 (asked): one button for each end, and the kinds once, for the end that is chosen */
 const K={arm:'مسند',box:'بوكس',none:'بدون',decor:'قطعة ديكور'},cur=E.includes(selE)?selE:E[0],T0=it.etype[cur]||'arm';
 return `<div class="earm"><div class="abe${E.length===1?' one':''}" role="group" aria-label="اختر الجهة">${E.map(e=>{const t0=it.etype[e]||'arm',t=eKind(it,e),dl=(it.dlen||{})[e],id=t==='box'?(it.bstyle||{})[e]:t==='arm'?(it.eshape||{})[e]:'',x=id?abImg(id):null,bad=t!=='none'&&!id||t0==='decor'&&!num(dl);
  return `<button data-esel="${e}" class="${e===cur?'on':''}" aria-pressed="${e===cur}"><b>${endNm(e)}</b>${x?(x.s?`<img src="${x.s}" alt="${esc(x.n)}">`:`<span>${esc(x.n)}</span>`):''}<span>${K[t0]}${t0==='decor'&&num(dl)?' '+abW(dl):''}${t!=='none'&&id?(t0==='decor'?' + '+K[t]:'')+' · '+abW(it.ends[e]):''}</span>${bad?`<em>${t0==='decor'&&!num(dl)?'اكتب الطول':'اختر الشكل'}</em>`:''}</button>`}).join('')}</div>
 <div class="abt" role="group" aria-label="${endNm(cur)}">${Object.entries(K).map(([v,n])=>`<button class="${T0===v?'on':''}" data-etype="${cur}:${v}" aria-pressed="${T0===v}">${n}</button>`).join('')}</div></div>`}
function abDlg(it){if(!ABD||ABD.u!==itemUid(it))return'';let ttl,sub,b='',kind='',pic='';const un=(id,l,at,v)=>`<div><label class="lbl" for="${id}">${l}</label><div class="unit"><input id="${id}" ${at} inputmode="decimal" lang="en" dir="ltr" autocomplete="off" value="${esc(v??'')}"><span>cm</span></div></div>`;
 if(ABD.e){const e=ABD.e,t0=it.etype[e]||'arm';if(!(endsOf(it)||[]).some(([a,c])=>a+c===e)||t0==='none'){ABD=null;return''}kind=eKind(it,e);sub=endNm(e);ttl=t0==='decor'?'قطعة ديكور':kind==='box'?'البوكس':'المسند';
  if(t0==='decor')b+=un('dlen'+e,'طول قطعة الديكور',`data-dlen="${e}"`,(it.dlen||{})[e])+`<span class="lbl">بعدها</span><div class="abt c3" role="group" aria-label="بعد قطعة الديكور">${[['none','لا شيء'],['arm','مسند'],['box','بوكس']].map(([v,n])=>`<button class="${kind===v?'on':''}" data-dafter="${e}:${v}" aria-pressed="${kind===v}">${n}</button>`).join('')}</div>`;
  if(kind!=='none'){b+=un('endw'+e,kind==='box'?'عرض البوكس':'عرض المسند',`data-end="${e}"`,it.ends[e]);const c=kind==='box'?(it.bstyle||{})[e]:(it.eshape||{})[e];pic=abPics(kind,c,v=>`data-${kind==='box'?'bstyle':'eshape'}="${e}:${v}"`)}}
 else{const[k,j]=ABD.m,m=((it.mids||{})[k]||[])[j];if(!m){ABD=null;return''}kind=m.t==='dec'&&m.ar!=='box'?'arm':'box';sub=(m.t==='dec'?'بجانب ديكور ':m.t==='col'?'أمام سارية ':'وسط ')+k;ttl=kind==='box'?'البوكس':'المسند';if(m.t!=='col')b+=un('midw'+k+j,kind==='box'?'عرض البوكس':'عرض المسند',`data-mid="${k}:${j}:${m.t==='dec'?'aw':'w'}"`,m[m.t==='dec'?'aw':'w']);pic=abPics(kind,m.style,v=>`data-mbs="${k}:${j}:${v}"`)}
 return `<div class="tbsheet abd" id="abdlg" data-abx><div class="tbsb" role="dialog" aria-modal="true" aria-labelledby="abtt"><div class="abh"><h3 id="abtt">${ttl}<small>${sub}</small></h3><button class="abc" data-abx aria-label="إغلاق"><i data-lucide="x"></i></button></div>${b}${pic?`<span class="lbl">اضغط على الشكل</span>${pic}`:''}${pic?'':'<button class="btn main dlwide" data-abx>تم</button>'}</div></div>`}
window.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-etype],.abe [data-esel],[data-abp],[data-abx],#abdlg [data-eshape],#abdlg [data-bstyle],#abdlg [data-mbs],[data-addmid],[data-next],[data-view]');if(!b||!b.closest('#app')||view!=='new')return;const it=edit!=null&&order.items[edit];if(!it||it.type!=='salon')return;const d=b.dataset,u=itemUid(it),stop=()=>{ev.preventDefault();ev.stopPropagation()},done=()=>{stop();ABD=null;save();render(true)};
 if(d.next!=null||d.view!=null){ABD=null;return}
 if(d.etype){if(typeof cvOn==='function'&&cvOn(it))return;const[e,v]=d.etype.split(':');if(v==='none'){ABD=null;return}ABD={u,e};if((it.etype[e]||'arm')===v){stop();render(true)}return}
 /* the end that is already chosen, pressed again: its window */
 if(d.esel){if(b.getAttribute('aria-pressed')!=='true'||eKind(it,d.esel)==='none'&&it.etype[d.esel]!=='decor')return;stop();ABD={u,e:d.esel};render(true);return}
 if(d.abp){stop();const[w,a,j]=d.abp.split(':');ABD=w==='e'?{u,e:a}:{u,m:[a,+j]};render(true);return}
 if(d.addmid){ABD={u,m:[d.addmid,((it.mids||{})[d.addmid]||[]).length]};return}
 if(d.eshape||d.bstyle){const[e,v]=(d.eshape||d.bstyle).split(':'),K=d.eshape?'eshape':'bstyle',m=abModel(v);(it[K]=it[K]||{})[e]=v;if(m&&m.w&&!(ABD||{}).w)it.ends[e]=String(m.w);return done()}
 if(d.mbs){const[k,j,v]=d.mbs.split(':'),m=it.mids[k][+j],x=abModel(v);m.style=v;if(x&&x.w&&m.t!=='col'&&!(ABD||{}).w)m[m.t==='dec'?'aw':'w']=String(x.w);return done()}
 if(b.id==='abdlg'&&ev.target!==b)return;done()},true);
document.addEventListener('input',e=>{if(ABD&&e.target.closest&&e.target.closest('#abdlg')&&(e.target.dataset.end||e.target.dataset.mid))ABD.w=1});
document.addEventListener('keydown',e=>{if(!ABD||!document.getElementById('abdlg'))return;if(e.key==='Escape'){e.preventDefault();ABD=null;render(true)}});
