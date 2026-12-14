/* =====================================================================
   App lock with Face ID / fingerprint (decision of 14/12). Not a new way to log in: the account stays
   behind its password. On this device only, the phone checks the face or finger (WebAuthn, platform
   authenticator) before the app shows anything, when it is opened, or again after 5 minutes away.
   Nothing about the face or finger reaches us; free. If it fails: «الدخول بكلمة المرور» signs out.
   ===================================================================== */
const LK_KEY='asalat-lock',LK_AWAY=5*60*1000;
const lkGet=()=>{try{return JSON.parse(localStorage.getItem(LK_KEY)||'null')}catch(e){return null}};
const lkSet=v=>{try{v?localStorage.setItem(LK_KEY,JSON.stringify(v)):localStorage.removeItem(LK_KEY)}catch(e){}};
const lkB64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const lkBin=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const lkRand=n=>crypto.getRandomValues(new Uint8Array(n));
const LK={ok:null,away:0};
async function lkAvail(){if(LK.ok!=null)return LK.ok;try{LK.ok=!!(window.PublicKeyCredential&&await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())}catch(e){LK.ok=false}return LK.ok}
function lkHtml(){if(LK.ok==null){lkAvail().then(()=>{if(view==='account')render(true)});return''}if(!LK.ok)return'';const on=!!lkGet();
 return `<div class="frow lkrow"><span class="grow"><b>قفل التطبيق بـ Face ID أو البصمة</b><small>على هذا الجهاز فقط · يُطلب عند فتح التطبيق، وبعد 5 دقائق من الخروج منه</small></span>
 <button class="lksw" role="switch" aria-checked="${on}" aria-label="قفل التطبيق بـ Face ID أو البصمة" data-lksw></button></div>`}
async function lkEnable(){const nm=(typeof me==='function'&&me()&&me().name)||'أصالة';
 const c=await navigator.credentials.create({publicKey:{challenge:lkRand(32),rp:{name:'أصالة مكناس'},user:{id:lkRand(16),name:nm,displayName:nm},
  pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'discouraged'},timeout:60000,attestation:'none'}});
 lkSet({id:lkB64(c.rawId),at:Date.now()})}
async function lkCheck(){const L=lkGet();if(!L)return true;
 await navigator.credentials.get({publicKey:{challenge:lkRand(32),allowCredentials:[{type:'public-key',id:lkBin(L.id)}],userVerification:'required',timeout:60000}});return true}
function lkShow(){if(!lkGet()||document.getElementById('lkscr'))return;const d=document.createElement('div');d.id='lkscr';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','التطبيق مقفل');
 d.innerHTML=`<div class="lkbox"><img src="icons/icon-192.png" alt="" class="lklogo"><b>أصالة مكناس</b><small>التطبيق مقفل</small><button class="btn main" data-lkopen><i data-lucide="scan-face"></i>فتح بـ Face ID أو البصمة</button><button class="btn lkpw" data-lkpw>الدخول بكلمة المرور</button><p class="lkerr" role="alert"></p></div>`;
 document.body.appendChild(d);if(window.lucide)try{lucide.createIcons()}catch(e){}
 /* 14/12 (أ): ask for Face ID at once; iOS may refuse without a tap, then the «فتح» button stays */
 setTimeout(()=>{if(document.getElementById('lkscr')&&!document.hidden)lkCheck().then(lkHide,()=>{})},300)}
const lkHide=()=>{const d=document.getElementById('lkscr');if(d)d.remove()};
document.addEventListener('click',async e=>{const t=e.target;
 if(t.closest('[data-lksw]')&&t.closest('#app')){e.stopPropagation();if(lkGet()){lkSet(null);toast('أُوقف القفل على هذا الجهاز');render(true);return}
  try{await lkEnable();toast('تم تفعيل القفل على هذا الجهاز');render(true)}catch(x){toast('لم يُفعَّل القفل')}return}
 if(t.closest('[data-lkopen]')){const er=document.querySelector('#lkscr .lkerr');try{await lkCheck();lkHide()}catch(x){if(er)er.textContent='لم يتم التحقق. حاول مرة أخرى.'}return}
 if(t.closest('[data-lkpw]')){lkHide();const out=typeof acLogout==='function'?await acLogout():false;if(!out)lkShow()}},true);
document.addEventListener('visibilitychange',()=>{if(document.hidden){LK.away=Date.now();return}if(lkGet()&&LK.away&&Date.now()-LK.away>=LK_AWAY)lkShow()});
/* opened from scratch: locked at once */
if(lkGet())lkShow();
