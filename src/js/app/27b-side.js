/* 29/12 (his choices on the model «التطبيق في آيفون ديو»): iPhone Duo, closed or opened wide, keeps 84 points of ONE side for the camera and the clock, over the whole height.
   They covered the alerts button and whatever passed under them. The strip has the alerts, the search and the account, on every page. */
const SDB=[['notes','bell','الإشعارات'],['find','search','بحث'],['account','user-round','الحساب']];
const sdProbe=document.createElement('div');sdProbe.setAttribute('aria-hidden','true');sdProbe.style.cssText='position:fixed;top:0;left:0;width:0;height:0;visibility:hidden;pointer-events:none;box-sizing:content-box;padding:0 env(safe-area-inset-right,0px) 0 env(safe-area-inset-left,0px)';document.body.append(sdProbe);
const sdBar=document.createElement('nav');sdBar.id='duobar';sdBar.setAttribute('aria-label','أزرار سريعة');sdBar.innerHTML=SDB.map(([k,i,n])=>`<button data-sd="${k}" aria-label="${n}"><i data-lucide="${i}"></i>${k==='notes'?'<em class="bellcnt" data-bellcnt hidden></em>':''}</button>`).join('');document.body.append(sdBar);
function sdMeasure(){const c=getComputedStyle(sdProbe),r=parseFloat(c.paddingRight)||0,l=parseFloat(c.paddingLeft)||0,on=/iPhone/.test(navigator.userAgent)&&Math.max(r,l)>=70&&Math.min(r,l)<20,/* 29/12 (his word): the Duo only. No other iPhone gives up one side alone, and Android is left out */h=document.documentElement;
 h.classList.toggle('duo',on);h.classList.toggle('duol',on&&l>r);h.style.setProperty('--sr',on?r+'px':'0px');h.style.setProperty('--sl',on?l+'px':'0px');sdDraw()}
function sdDraw(){if(!document.documentElement.classList.contains('duo'))return;const w=view==='find'||view==='home'&&HSO;for(const b of sdBar.children)b.setAttribute('aria-pressed',b.dataset.sd==='find'?w:view===b.dataset.sd);icons();ntBadge()}
/* as if pressed in the bar below: what is not saved is asked about there */
function sdGo(v){const b=document.createElement('button');b.hidden=true;b.dataset.view=v;document.querySelector('#tabbar').append(b);b.click();b.remove()}
sdBar.addEventListener('click',e=>{const b=e.target.closest('[data-sd]');if(!b)return;const k=b.dataset.sd;
 if(k!=='find'||CANW()){sdGo(view===k?'home':k);if(k==='find')fndGo();sdDraw();return}
 if(view==='home'){const t=document.createElement('i');t.dataset.hsopen='';t.hidden=true;document.body.append(t);t.click();t.remove()}else{sdGo('home');if(view!=='home')return;if(!HSO){HSO=true;render(true)}}
 sdDraw();if(HSO){scrollTo(0,0);const i=document.querySelector('[data-hsearch]');if(i)i.focus({preventScroll:true})}});
new MutationObserver(sdDraw).observe(document.querySelector('#app'),{childList:true});
addEventListener('resize',sdMeasure);addEventListener('orientationchange',()=>setTimeout(sdMeasure,250));addEventListener('pageshow',sdMeasure);sdMeasure();
