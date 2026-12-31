/* ======================================================================
   27/12 (asked) — the back button of an Android phone (◁, or the swipe from the edge): it goes back one page inside the app, as in WhatsApp;
   on the home page it leaves the app. The iPhone stays as it was. It presses the app's own buttons, so every «save or not» question is asked as usual.
   Each page opened by a press adds one step to the browser's history; back on the home page the steps left are removed.
   ====================================================================== */
{const bkOn=/Android/i.test(navigator.userAgent)&&self===top;let bkN=0,bkIgn=0,bkSig='';
 const vis=s=>[...document.querySelectorAll(s)].find(x=>!x.hidden&&x.getClientRects().length);
 const LAY=['#v6dlg','#oddpg','#dlg2','#dlg','#abdlg','#cidzoom','#pdfv','#s3d','#srvdg','#supdg','#shsheet','#osheet','#tpsheet','#asheet','#mmsheet','#stsheet'];
 const lay=()=>{for(const s of LAY){const x=vis(s);if(x)return x}return null};
 const root=()=>document.body.classList.contains('gate')||!!vis('#lkscr')||(!lay()&&view==='home');
 const sig=()=>{const l=lay();return (l?l.id:'')+'|'+view+'|'+(view==='new'?step:view==='settings'?(SET_SEC||'')+'/'+DFT:view==='order'?curOrder:view==='sup'?SUP.at():'')};
 const off=()=>{if(bkN>0){bkIgn++;const n=bkN;bkN=0;history.go(-n)}};
 const sync=()=>{const s=sig();if(root())off();else if((s!==bkSig||!bkN)&&bkN<30){history.pushState({asl:1},'');bkN++}bkSig=s};
 /* one step back: the window on top is closed first, then the page's own back button, then the home page */
 const shut=l=>{const q=s=>[...l.querySelectorAll(s)].find(x=>x.getClientRects().length&&!x.disabled);
  const b=q('[data-v6no],[data-csx],[data-pvx],[data-s3x],[data-cncx],[data-shx],[data-abx][aria-label]')||[...l.querySelectorAll('button')].find(x=>x.getClientRects().length&&/^(إلغاء|رجوع|لاحقاً|إغلاق|بقاء|البقاء)/.test((x.getAttribute('aria-label')||x.dataset.t0||x.textContent).trim()));if(b)b.click();else{l.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))}};
 const act=()=>{if(root())return;const l=lay();if(l)return shut(l);const p=vis('#app .nav.prev:not([disabled])');if(p)return p.click();const h=vis('#tabbar [data-view="home"]')||vis('[data-view="home"]');if(h)h.click();else{view='home';render()}};
 if(bkOn){addEventListener('click',()=>setTimeout(sync,90));
  addEventListener('popstate',()=>{if(bkIgn){bkIgn--;return}bkN=Math.max(0,bkN-1);act();setTimeout(()=>{if(root())off();else if(!bkN){history.pushState({asl:1},'');bkN++}bkSig=sig()},260)})}
 window.ASL_BACK=()=>({n:bkN,sig:sig(),root:root()})}
