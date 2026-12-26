/* =====================================================================
   26/12 (chosen on the model «الخشب والأقمشة: مرحلة أخيرة») — the last stage of a salon before its review: the carved pattern and the colour of the wood, and
   the fabric of each part, from the library or in words. Nothing is obligatory and nothing is said when it is left empty.
   The same fields as the 3D page: it.s3c.fr (fk:1 = really chosen, not the first one of the list), it.s3f.W = a photo of the front added in the 3D page,
   it.color / it.wcol, it.fsel.f (a fabric in words has no id, no width and no colour), it.cfab.
   ===================================================================== */
const WF_N=['نجوم','معينات','ورود','سادة'];   // the order of FRN in 26-salon3d.js
const WF_G=[[10,30,50].map(x=>`<path d="M${x} 8l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/>`).join(''),`<g fill="none" stroke="#d1a673" stroke-width="2">${[10,30,50].map(x=>`<path d="M${x} 6l9 12-9 12-9-12z"/>`).join('')}</g>`,[10,30,50].map(x=>[0,72,144,216,288].map(a=>`<circle cx="${(x+5*Math.sin(a*Math.PI/180)).toFixed(1)}" cy="${(18-5*Math.cos(a*Math.PI/180)).toFixed(1)}" r="3.6"/>`).join('')).join(''),'<path d="M0 12h60M0 24h60" stroke="#5a3820"/>'];
const wfI=it=>{const c=it.s3c||{};return Number.isInteger(c.fr)&&WF_N[c.fr]&&(c.fk||c.fr)?c.fr:-1};
const wfN=it=>(it.s3f||{}).W?'صورة خاصة':WF_N[wfI(it)]||'';
function wfSet(it,i){const c={...(it.s3c||{})};if(i>=0){c.fr=i;c.fk=1}else{delete c.fr;delete c.fk}if(Object.keys(c).length)it.s3c=c;else delete it.s3c}
const fbTx=v=>String(v||'').replace(/[<>"`]/g,'').replace(/\s+/g,' ').slice(0,40);
/* one fabric: a library one (its plain colour is kept too, as the 3D page does), words, or nothing */
function fbSet(it,k,x){fbPut(it,k,x&&x.id?x:null);const h={...((it.s3c||{}).h||{})};delete h[k];if(x&&x.id)h[k]=fbHex(x.h);const c={...(it.s3c||{})};if(Object.keys(h).length)c.h=h;else delete c.h;if(Object.keys(c).length)it.s3c=c;else delete it.s3c;
 const t=x&&!x.id?fbTx(x.no).trim():'';if(t){it.fsel.f[k]={id:'',no:t,w:'',h:''};it.cfab[k]=t}else if(!x&&!Object.keys(it.fsel.f||{}).length)delete it.fsel}
const fbVal=(it,k)=>String((((it.fsel||{}).f||{})[k]||{}).no||(it.cfab||{})[k]||'').trim();
const fbTwo=it=>fsNeed(it).includes('D');
const fbAllTxt=it=>{const N=fsNeed(it);return N.every(k=>fbVal(it,k))?N.map(k=>cdFN(k,fbTwo(it))+' '+fbVal(it,k)).join('، '):''};
let WFK='';
function sFinal(it){const cur=String(it.color||'').trim(),W=woodAll(),used=woodColors().filter(x=>!W.some(w=>w.n===x)),pi=wfI(it),im=(it.s3f||{}).W,two=fbTwo(it);
 return `<h2>${sstN(it,10)}</h2>${sF(it)?'':`<div class="side wfs"><h3>شكل الخشب</h3>${im?'<p class="note">واجهة هذا الصالون بصورة خاصة. تُغيَّر أو تُحذف من صفحة 3D.</p>':`<div class="wfg">${WF_N.map((n,i)=>`<button data-wf="${i}" aria-pressed="${pi===i}"><svg viewBox="0 0 60 36" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0h60v36H0z" fill="#6a4328"/><g fill="#d1a673">${WF_G[i]}</g></svg>${n}</button>`).join('')}</div>`}
  <h3>لون الخشب</h3><div class="wdlib">${W.map(w=>`<button data-wd="${esc(w.id)}" aria-pressed="${cur===w.n}"><i style="background:${w.h}"></i>${esc(w.n)}</button>`).join('')}</div>
  ${used.length?`<div class="wclrs">${used.map(x=>`<button class="pill ${x===cur?'on':''}" data-wclr="${esc(x)}">${esc(x)}</button>`).join('')}</div>`:''}<input id="wclr" data-f="color" value="${esc(it.color||'')}" placeholder="أو اكتب لوناً آخر" aria-label="لون الخشب"></div>`}
 ${sW(it)||s3dOk(it)?'':`<div class="side wfs"><h3>القماش</h3>${fsNeed(it).map(k=>{const v=fbVal(it,k),f=((it.fsel||{}).f||{})[k]||{},x=fbGet(f.id),n=cdFN(k,two);return `<div class="fbrow"><i class="fbd${f.id?'':' none'}" style="${f.id?(x?fbBg(x):'background:'+fbHex(f.h)):''}"></i><span class="grow"><b>${n}</b><small translate="no">${v?esc(v):'لم يُختر بعد'}</small></span><button class="btn" data-fnk="${k}" aria-expanded="${WFK===k}" aria-label="${v?'تغيير':'اختيار'} ${n}">${v?'تغيير':'اختيار'}</button></div>
  ${WFK===k?`${fbPicks(k,f.id,q=>`data-fnp="${k}:${q}"`)}<input data-fnt="${k}" maxlength="40" value="${f.id?'':esc(v)}" placeholder="أو اكتبه، مثلاً: بيج 214" aria-label="${n}: اكتب القماش" style="margin-bottom:12px">`:''}`}).join('')}</div>`}`}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-wf],[data-fnk],[data-fnp]'),it=b&&edit!=null&&order.items[edit];if(!it)return;const d=b.dataset;
 if(d.wf!=null)wfSet(it,wfI(it)===+d.wf?-1:+d.wf);else if(d.fnk){WFK=WFK===d.fnk?'':d.fnk;render(true);return}
 else{const k=d.fnp[0],id=d.fnp.slice(2),on=(((it.fsel||{}).f||{})[k]||{}).id===id;fbSet(it,k,on?null:fbGet(id));WFK=''}save();render(true)});
document.addEventListener('input',e=>{const k=e.target.dataset&&e.target.dataset.fnt,it=k&&edit!=null&&order.items[edit];if(!it)return;const v=fbTx(e.target.value);if(v!==e.target.value)e.target.value=v;fbSet(it,k,v.trim()?{no:v}:null);save()});
document.addEventListener('change',e=>{if(e.target.dataset&&e.target.dataset.fnt)setTimeout(()=>{if(view==='new'&&sstep===10&&!(document.activeElement&&document.activeElement.matches('input,textarea')))render(true)},250)});
