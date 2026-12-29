/* =====================================================================
   29/12 (his remarks): the assistant could not record the order, and saw nothing of the 3D page.
   · after the last question: what is missing, then «نسجلها؟» once; «نعم» records it (the workers still see nothing before he confirms the order).
   · then «ندخلو لـ3D؟», and in the 3D page question by question: the catalogue, its colour, the front of the wood, its colour, the cushions, the accessories, «نحفظ؟».
   The answers are the page's own buttons, read from the screen, so what is added to the page later is understood here too.
   ===================================================================== */
let V3=null;const v3Q=s=>[...document.querySelectorAll('#s3d '+s)].filter(x=>x.getClientRects().length),v3B=c=>v3Q('[data-pt="'+c+'"]')[0],v3On=(c)=>{const b=v3B(c);return !!b&&b.getAttribute('aria-pressed')==='true'},v3Hit=b=>{if(b){V3.own=1;b.click();V3.own=0}},v3T=b=>{const e=b.querySelector('em'),t=(e?e.textContent:'').trim();return t||(b.getAttribute('aria-label')||b.textContent||'').replace(/^الكتالوج /,'').trim()};
const v3Sec=(s,w,p)=>{if(!v3On('sec:'+s))v3Hit(v3B('sec:'+s));if(w&&!v3Q(`[data-pt^="${p}:"]`).length)v3Hit(v3B('wt:'+w))};
/* one step: k its name, q the question, p the buttons of its answers, go opens the place of them */
const V3S=[
 {k:'cat',q:'شنو الكتالوج ديال الثوب؟',p:'cat',go:()=>v3Sec('fab','k','cat')},
 {k:'set',q:'شنو لون الثوب؟',p:'set',go:()=>v3Sec('fab','l','set')},
 {k:'fr',q:'شنو نقش الواجهة؟',p:'fr',go:()=>v3Sec('wood','f','fr')},
 {k:'wd',q:'شنو لون الخشب؟',p:'wd',go:()=>v3Sec('wood','c','wd')},
 /* 30/12 (his remark: «one fabric and one shape for all, not each cushion by itself, and nothing about the foam»): all alike, or one by one; then the extension, the band of each foam, the corners */
 {k:'cuq',q:'المخدات كاملين بحال بحال، ولا كل وحدة بوحدها؟',on:()=>VPO.cu&&S3D&&S3D.cuL().length>1,ops:()=>[['بحال بحال','1'],['كل وحدة بوحدها','']],set:v=>{V3.a.each=v?'':'1';v3Go('cu')}},
 {k:'cu',on:()=>VPO.cu&&S3D&&S3D.cuL().length>0,each:()=>V3.a.each?S3D.cuL().map(q=>({...q,K:[q.key]})):[{K:S3D.cuL().map(q=>q.key),all:1}],q:x=>V3.f?'شنو الشكل؟':x.all?'المخدات، شنو الثوب والشكل؟':`المخدة ${x.i+1} فـ ${x.seg}؟`,sub:x=>'دابا: '+v3Cu(S3D.cuId(x.K[0])),pick:x=>S3D.pick('cu',x.K[0]),ops:x=>v3CuOps(x),say:(t,x)=>v3CuSay(t,x)},
 {k:'ext',q:'نديرو الامتداد على الإسفنج؟',on:()=>VPO.cu&&S3D&&S3D.cuL().some(q=>S3D.hasD(q.key)),ops:()=>[['كاملين','1'],['بلاش','']],set:v=>{const K=S3D.cuL().map(q=>q.key);S3D.ext(K.filter(k=>S3D.hasD(k)),!!v);v3Go(v3I()+1)}},
 {k:'fo',on:()=>VPO.fo&&S3D&&S3D.foL().length>0,each:()=>S3D.foL(),q:x=>`الإسفنج ${x.name}، شنو المضمة؟`,sub:x=>'دابا: '+v3Mad(S3D.mad(x.key)),pick:x=>S3D.pick('fo',x.key),ops:x=>[['بلا مضمة',''],...S3D.fL().filter(f=>f[1]!=='C').map(f=>['مضمة '+f[0],f[1]]),...(V3.i<S3D.foL().length-1?[['نفسها للباقي','*']]:[])],set:(v,x)=>{const L=S3D.foL();if(v==='*'){S3D.madSet(L.slice(V3.i).map(z=>z.key),V3.i?S3D.mad(L[V3.i-1].key):S3D.mad(x.key));v3Go(v3I()+1);return}S3D.madSet([x.key],v);v3Nx()}},
 {k:'co',on:()=>VPO.fo&&S3D&&S3D.coL().length>0,each:()=>S3D.coL().map(i=>({key:i})),q:x=>S3D.coL().length>1?`ثوب الزاوية ${x.key+1}؟`:'ثوب الزاوية؟',sub:x=>'دابا: '+v3F(S3D.cf(x.key)),pick:x=>S3D.pick('co',x.key),ops:()=>[...S3D.fL(),...(V3.i<S3D.coL().length-1?[['نفسها للباقي','*']]:[])],set:(v,x)=>{const L=S3D.coL();if(v==='*'){S3D.cfSet(L.slice(V3.i),S3D.cf(V3.i?L[V3.i-1]:x.key));v3Go(v3I()+1);return}S3D.cfSet([x.key],v);v3Nx()}},
 {k:'sc',q:'المخدات الصغار، بأي ثوب؟',on:()=>V3.a.sc,ops:()=>S3D.fL(),set:v=>{S3D.scAll(v);V3.a.sc=0;const b=V3.bk;V3.bk='';if(b)v3Go(b);else v3Go(v3I()+1)}},
 {k:'dk',q:'المساحة 28، مخدة ناعسة ولا 2 صغار؟',p:'dk',on:()=>!!(S3D&&S3D.n28&&S3D.n28()),go:()=>S3D.sec('sd')},
 {k:'df',q:'المخدة الناعسة، بأي ثوب؟',p:'df',on:()=>!!S3D&&!!S3D.n28&&S3D.n28()==='z',go:()=>S3D.sec('sd')},
 {k:'acc',q:'تبغي تبدل الأكسسوارات؟',on:()=>VPO.acc,yn:1},
 {k:'at',q:'أي أكسسوار؟',p:'at',on:()=>V3.a.acc==='1',go:()=>v3Sec('acc')},
 {k:'ax',q:'شنو نختار؟',p:'ax',on:()=>V3.a.acc==='1',go:()=>{v3Sec('acc');if(V3.at&&!v3Q('[data-pt^="ax:"]').length)v3Hit(v3B('at:'+V3.at))}},
 {k:'more',q:'أكسسوار آخر؟',on:()=>V3.a.acc==='1',yn:1},
 {k:'save',q:'نحفظ التصميم؟',yn:1}];
const V3J=[['wd',/لون (ال)?خشب|خشب/],['fr',/نقش|واجه/],['set',/لون (الثوب|القماش)/],['set',/لون (ال)?ثوب/],['cat',/كتالوج|ثوب|قماش/],['sc',/(مخد|مساند).*صغ/],['fo',/مضمه|اسفنج/],['ext',/امتداد/],['co',/زاوي/],['cuq',/مخد|مسند|مساند/],['dk',/28|ناعسه|شراشيف|شربوش/],['at',/اكسسوار|ثري|زربي|طابل|لمبه|مزهري/],['save',/^(حفظ|احفظ|سجل|سالينا)/]];
const v3F=k=>({D:'C',C:'أوني'}[k]||k),v3Cu=id=>(f=>f==='C'?'أوني':v3F(f)+' '+(S3D.cuN(id)||''))(S3D.cuF(id)),v3Mad=v=>v?'مضمة '+v3F(v):'بلا مضمة';
/* one cushion: its fabric and its shape in one answer («B نصف يمين»), or in two */
const v3CuDone=()=>V3.f?[]:S3D.cuL().slice(0,V3.i),v3Side=x=>{if(x.all||x.i)return'';const L=S3D.cuL(),n=L.filter(q=>q.side===x.side).length;return[...new Set(L.slice(0,V3.i).map(q=>q.side))].filter(s=>s!==x.side&&L.filter(q=>q.side===s).length===n).pop()||''};
function v3CuOps(x){if(V3.f)return S3D.cuSh(x.K[0],V3.f);const n=V3.i,s=x.all?'':v3Side(x);return[...S3D.fL(),...(!x.all&&n?[['بحال اللي قبلها','=1'],['الباقي كامل بحالها','=*']]:[]),...(!x.all&&n>1?[['وحدة ووحدة','=2']]:[]),...(s?[[`بحال الجهة ${s}`,'=m'+s]]:[])]}
function v3CuPut(K,f,t){const L=S3D.cuSh(K[0],f);if(!L.length)return 0;if(f==='C'||L.length===1){S3D.cuSet(K,L[0][1]);return 1}const i=t?vxPick(t,L.map(z=>z[0])):-1;if(i<0)return 2;S3D.cuSet(K,L[i][1]);return 1}
/* the side copied as in a mirror: the order turned round, right half for left half */
const v3Mir=(to,from)=>{const L=S3D.cuL(),A=L.filter(q=>q.side===from),B=L.filter(q=>q.side===to);if(!A.length||A.length!==B.length)return false;const X=A.map(q=>S3D.cuId(q.key));B.forEach((q,i)=>{const id=X[X.length-1-i],n=S3D.cuN(id)||'',m=/يمين/.test(n)?n.replace('يمين','يسار'):/يسار/.test(n)?n.replace('يسار','يمين'):'',z=m&&S3D.cuSh(q.key,S3D.cuF(id)).find(w=>w[0]===m);S3D.cuSet([q.key],z?z[1]:id)});return true};
const v3Fab=n=>{const m=/(?:^| )(?:ثوب |قماش )?([abcd])(?= |$)/.exec(n);if(m){const f=S3D.fL().find(z=>z[0].toLowerCase()===m[1]);return f?f[1]:''}return /(اوني|يوني|ساده|سامبل)/.test(n)?'C':''};
function v3CuSay(t,x){const n=lvNorm(t),L=S3D.cuL(),pv=V3.i?S3D.cuId(L[V3.i-1].key):'';if(!x.all&&!V3.f){
  if(/(الباقي|كامل|كلشي).*(بحال|نفس)|(بحال|نفس).*(للباقي|كامل)/.test(n)){S3D.cuSet(L.slice(V3.i).map(q=>q.key),V3.i?pv:S3D.cuId(x.key));v3Go(v3I()+1);return 1}
  if(V3.i>1&&/(وحده و ?وحده|تناوب)/.test(n)){const a=S3D.cuId(L[V3.i-2].key);L.slice(V3.i).forEach((q,i)=>S3D.cuSet([q.key],i%2?pv:a));v3Go(v3I()+1);return 1}
  if(V3.i&&/(قبلها|لي قبل|السابقه|بحالها|نفسها)/.test(n)){S3D.cuSet([x.key],pv);v3Nx();return 1}
  const m=/بحال (?:ال)?(?:جهه |جدار )?([a-d]\d?)$/.exec(n);if(m){const s=m[1].toUpperCase();if(v3Mir(x.side,s)){V3.i+=L.filter(q=>q.side===x.side).length-1-x.i;v3Nx()}else v3Say1('الجهة '+s+' ما عندهاش نفس العدد.');return 1}}
 const f=V3.f||v3Fab(n);if(!f)return 0;const r=v3CuPut(x.K,f,t);if(r===1){V3.f='';v3Nx();return 1}if(r===2){if(V3.f)return 0;const b=S3D.cuSh(x.K[0],f)[0];S3D.cuSet(x.K,b[1]);V3.f=f;v3Say1();return 1}return 0}
/* a correction at any moment: «المخدة 2 فـ A ديرها C كاملة», «الإسفنج C مضمة A», «الجهة B بحال C» */
function v3Fix(t){const n=lvNorm(t).replace(/ف(?=[a-d]\d?( |$))/g,'ف ');let m;if(m=/مخده (?:رقم )?(\d+) (?:في |ف |من )?(?:ال)?(?:جهه |جدار )?([a-d]\d?) (.+)$/.exec(n)){const q=S3D.cuL().find(z=>z.i+1===+m[1]&&(z.seg.toLowerCase()===m[2]||z.side.toLowerCase()===m[2]));if(!q)return 'ما كايناش هاد المخدة.';if(/امتداد/.test(m[3])){S3D.ext([q.key],!/بلا|حيد/.test(m[3]));return 'صافي.'}const f=v3Fab(m[3])||S3D.cuF(S3D.cuId(q.key)),no=/(?:^| )(?:ثوب )?([abcd])(?= |$)/.exec(m[3]);if(no&&!v3Fab(m[3]))return 'الثوب '+no[1].toUpperCase()+' ما كاينش فهاد الكتالوج.';if(v3CuPut([q.key],f,m[3])===2)S3D.cuSet([q.key],S3D.cuSh(q.key,f)[0][1]);return 'تبدلات المخدة '+m[1]+'.'}
 if(m=/(?:اسفنج|اسفنجه|بونج|بونجه) ([a-d]\d?)(?: ديرها| دير لها| ديرو)? (.*(?:مضمه|بلا|حيد).*)$/.exec(n)){const q=S3D.foL().find(z=>z.name.toLowerCase()===m[1]);if(!q)return 'ما كايناش هاد الإسفنجة.';S3D.madSet([q.key],/بلا|حيد/.test(m[2])?'':v3Fab(m[2]));return 'تبدلات المضمة.'}
 if(m=/^(?:ال)?(?:جهه|جدار) ([a-d]\d?) بحال (?:ال)?(?:جهه |جدار )?([a-d]\d?)$/.exec(n))return v3Mir(m[1].toUpperCase(),m[2].toUpperCase())?'صافي.':'الجهات ما عندهمش نفس العدد.';return ''}
const v3St=()=>V3&&V3.k?V3S.find(s=>s.k===V3.k):null,v3L=()=>{const s=v3St();return s&&s.p?v3Q(`[data-pt^="${s.p}:"]`):[]};
/* the question of now, in the shape of the others (24e) */
function v3Now(){if(!V3)return null;if(V3.end)return null;if(!V3.k)return {id:'3d',q:'ندخلو لـ3D؟',o:[['نعم','1'],['لا','']],s:''};const s=v3St();if(s.ops){const x=v3X();return {id:'3d'+s.k,q:typeof s.q==='function'?s.q(x):s.q,sub:s.sub?s.sub(x):'',o:s.ops(x),s:''}}if(s.yn)return {id:'3d'+s.k,q:s.q,o:[['نعم','1'],['لا','']],s:''};const L=v3L(),c=L.find(b=>b.getAttribute('aria-pressed')==='true');return {id:'3d'+s.k,q:s.q,sub:c?'دابا: '+v3T(c):'',o:L.map((b,i)=>[v3T(b),String(i)]),s:''}}
/* the piece asked about, in the steps that go piece by piece */
const v3X=()=>{const s=v3St();return s&&s.each?s.each()[V3.i]:null};
function v3Nx(d=1){const s=v3St(),L=s.each();V3.f='';if(V3.i+d<0||V3.i+d>=L.length){v3Go(v3I()+d,d);return}V3.i+=d;s.pick(L[V3.i]);v3Say1()}
/* go to a step; a step without answers on this salon is passed over */
function v3Go(k,d=1){let i=typeof k==='number'?k:V3S.findIndex(s=>s.k===k);for(;i>=0&&i<V3S.length;i+=d){const s=V3S[i];if(s.on&&!s.on())continue;V3.k=s.k;V3.f='';if(s.each){V3.i=d<0?s.each().length-1:0;s.pick(v3X());break}if(S3D&&S3D.vk&&S3D.vk())S3D.pick('');if(s.go)s.go();if(s.yn||s.ops||v3L().length)break}
 if(i<0)return v3Go(0);if(i>=V3S.length)V3.k='save';if(V3.k==='save'||V3.k==='acc'){const o=v3Q('[data-pt^="sec:"][aria-pressed=true]')[0];if(o)v3Hit(o);else if(v3B('up'))v3Hit(v3B('up'))}v3Say1()}
const v3I=()=>V3S.findIndex(s=>s.k===V3.k);
function v3Say1(e){V3.msg=e||'';V3.qt=Date.now();const q=v3Now();VPG.say=(e?e+' ':'')+(q?q.q:V3&&V3.end||'');vpBar();document.querySelectorAll('.vpq').forEach(x=>x.classList.remove('vpq'));const mk=()=>{const L=v3L();if(L[0]&&L[0].closest('.prow'))L[0].closest('.prow').classList.add('vpq')};mk();[80,400,1200].forEach(t=>setTimeout(mk,t));if(VPG.cb)VPG.cb()}
/* the order is recorded: on its page, with the question about 3D */
function v3Rec(){const id=order.id;VD=null;vdKeep();if(oConf(order)){vpBar();approveOrder();return}recordOrder(orderMissing(order));v3After(id)}
function v3After(id){const o=orders.find(x=>x.id===id),I=(o?o.items:[]).map((x,i)=>i).filter(i=>s3dOk(o.items[i])&&!s3dMiss(o.items[i]));goOrder(id);V3={oid:id,I,n:0,k:'',a:{},h:[],end:I.length?'':'تسجلات الطلبية.'};if(I.length&&VPO.d3===2){v3Open();return}if(VPO.d3===0)V3.end='تسجلات الطلبية.';v3Say1(V3.end?'':'تسجلات.')}
function v3Open(){V3.wt=1;s3dOpen(V3.oid,V3.I[V3.n]);let n=0;const go=()=>{if(!V3)return;const b=v3B('ed');if(S3D&&b){v3Hit(b);V3.a={};setTimeout(()=>{if(V3){v3Go(0);V3.wt=0}},250)}else if(++n<60)setTimeout(go,150);else{V3.end='ما تفتحاتش صفحة 3D.';V3.wt=0;v3Say1()}};go()}
function v3Done(){V3.wt=1;setTimeout(()=>{if(!V3)return;V3.wt=0;const x=document.querySelector('#s3d [data-s3="close"]');if(x)v3Hit(x);if(++V3.n<V3.I.length){V3.k='';v3Say1('تحفظ التصميم. الصالون الثاني:')}else{V3.k='';V3.end='سالينا. الطلبية مسجلة والتصميم محفوظ.';v3Say1()}},900)}
/* what he said */
function v3Say(t){const n=lvNorm(t),Y=VQ_YES.some(x=>n===x||n.startsWith(x+' ')),N=VQ_NO.some(x=>n===x||n.startsWith(x+' '));VPG.me=t;if(V3.end)return v3Say1();
 if(!V3.k){if(Y)return v3Open();if(N){V3.end='واخا. الطلبية مسجلة، و3D من بعد.';return v3Say1()}return v3Say1('نعم ولا لا؟')}
 const s=v3St(),L=v3L(),X=v3X(),fx=s.k==='cu'&&V3.f?'':v3Fix(t);if(fx){if(X)s.pick(X);return v3Say1(fx)}if(/^(رجع|رجوع|ارجع)/.test(n)){if(V3.f){V3.f='';return v3Say1()}if(s.each)return v3Nx(-1);v3Go(v3I()-1,-1);return}if(/^(من بعد|خليه|خليها|خليهم|دوز|التالي)( |$)/.test(n)||n==='بلاش'&&!s.ops){if(s.each)return v3Nx();v3Go(v3I()+1);return}
 if(s.ops){if(s.say&&s.say(t,X))return;if(/(مخد|مساند).*صغ/.test(n)){V3.a.sc=1;V3.bk=s.k;return v3Go('sc')}const O=s.ops(X),T=O.map(o=>lvNorm(o[0]));let i=T.indexOf(n);if(i<0&&s.k!=='cu'){const f=v3Fab(n);if(f)i=O.findIndex(o=>o[1]===f)}if(i<0&&s.k==='ext')i=Y?0:N?1:-1;if(i<0&&s.k==='fo'&&/بلا|بدون|والو/.test(n))i=0;if(i<0&&/(الباقي|كامل).*|نفسها/.test(n))i=O.findIndex(o=>o[1]==='*');if(i<0)i=vxPick(t,O.map(o=>o[0]));if(i>=0&&!(s.k==='cu'&&!V3.f)){V3.a[s.k]=O[i][1];s.set?s.set(O[i][1],X):v3CuSay(O[i][0],X);return}}
 if(s.yn){if(Y||N){V3.a[s.k]=Y?'1':'';if(s.k==='save'){if(Y){v3Hit(v3B('save'));V3.end='';VPG.say='تحفظ.';vpBar();return v3Done()}return v3Say1('واخا، شنو نبدلو؟ قول مثلا «لون الخشب».')}if(s.k==='more'){if(Y)return v3Go('at');return v3Go('save')}return v3Go(v3I()+1)}}
 else{const T=L.map(b=>lvNorm(v3T(b))),w=n.split(' ').filter(x=>x.length>1||/\d/.test(x)),ex=T.findIndex(x=>x===n),H=ex>=0?[ex]:T.map((x,i)=>i).filter(i=>T[i]&&(T[i].includes(n)||(' '+n+' ').includes(' '+T[i]+' ')||w.some(z=>T[i].split(/[ -]/).includes(z)||T[i].split(' ').includes(z.replace(/^ال/,'')))));if(H.length===1){v3Pick(L[H[0]]);return}{const p=vxPick(t,L.map(v3T));if(p>=0){v3Pick(L[p]);return}}if(H.length>1)return v3Say1('كاين أكثر من واحد: '+H.slice(0,3).map(i=>v3T(L[i])).join('، ')+'.')}
 const j=V3J.find(x=>x[1].test(n))||(z=>z&&V3J.find(x=>x[1].test(z)))(vxT(t).map(w=>w[0]==='§'?lvNorm(VX_W[+w.slice(1)][0]):w).join(' '));if(j){if(j[0]==='sc'){V3.a.sc=1;V3.bk=s.k}v3Go(j[0]);return}v3Say1('ما لقيتش «'+t.slice(0,30)+'».')}
function v3Pick(b){const s=v3St();if(s.k==='at')V3.at=b.dataset.pt.slice(3);if(!(s.k==='at'&&b.getAttribute('aria-pressed')==='true'))v3Hit(b);v3Go(v3I()+1)}
/* by hand: the same button answers the question; saving or closing by hand ends it */
document.addEventListener('click',e=>{if(!V3||V3.own||V3.end||!e.isTrusted||!e.target.closest)return;const b=e.target.closest('#s3d [data-pt],#s3d [data-s3=close]');if(!b)return;const c=b.dataset.pt||'close',s=v3St();setTimeout(()=>{if(!V3)return;if(c==='save'){VPG.me='حفظ (بيدك)';v3Done();return}if(c==='close'||!document.querySelector('#s3d')){V3.k='';V3.end='سالينا.';v3Say1();return}if(s&&s.p&&c.startsWith(s.p+':')){if(s.k==='at')V3.at=c.slice(3);VPG.me=v3T(b)+' (بيدك)';v3Go(v3I()+1)}else v3Say1();if(V3&&window.LV_ON&&c!=='save')v3Hand()},160)},true);
const v3Hand=()=>{const x=v3Tell();lvTell('عمل بيده على الشاشة. '+(x.done?x.say+' لا تقل شيئاً.':'السؤال الآن: '+x.ask))};
/* ---------- the real conversation ---------- */
/* what the model is told: the question and its answers; at the end nothing remains open */
function v3Tell(){const q=v3Now(),m=V3.msg;V3.msg='';V3.qt=Date.now();if(!q){const say=V3.end||'سالينا.';if(!VPG.cb){V3=null;vpBar()}return {done:true,say,where:'الطلبية'}}return {...(m?{note:m}:{}),ask:q.q,...(q.sub?{now:q.sub}:{}),choices:q.o.slice(0,16).map(x=>x[0]),where:V3.k?'صفحة 3D':'صفحة الطلبية'}}
/* opening the page and saving take a moment: the answer waits for the next question */
const v3Wait=()=>new Promise(r=>{const t0=Date.now(),go=()=>!V3?r({done:true,say:'سالينا.'}):!V3.wt||Date.now()-t0>11000?(V3.wt=0,r(v3Tell())):setTimeout(go,120);go()});
function v3Tool(n,a){if(n==='draft_answer'){const r=vpMove(a.value);if(r)return r}if(Date.now()-(V3.qt||0)<1200)return {error:'لم يجب بعد. اسأله هذا السؤال وانتظر جوابه',...v3Tell()};v3Say(n==='draft_back'?'رجع':n==='draft_skip'?(v3St()&&!v3St().yn?'من بعد':'لا'):String(a.value||''));return v3Wait()}
/* the 3D page he opened himself: the assistant goes on from there */
function v3Attach(){const b=v3B('ed'),on=v3B('undo');if(!b&&!on)return false;V3={oid:'',I:[0],n:0,k:'',a:{},h:[],qt:0};if(b)v3Hit(b);v3Go(0);return true}
/* a name or a value given for a place of the 3D page («لون الخشب», «المخدة 2 فـ A» = «C كاملة») */
function v3Page(n,a){if(!V3&&!v3Attach())return {error:'صفحة 3D مفتوحة للمشاهدة فقط'};if(n==='see_page')return v3Tell();V3.qt=0;v3Say([a.name,a.value].filter(Boolean).join(' '));return v3Wait()}
/* he pressed «تسجيل الطلبية» himself during the talk */
function vpRecd(id){if(!VD||!VD.pg||VD.oid!==id)return;VD=null;vdKeep();vpBar();if(!window.LV_ON)return;setTimeout(()=>{if(view!=='home')return;v3After(id);if(V3)v3Hand()},60)}
/* the question that ends the order (24e, vqNow) */
const vqRec=()=>{const M=orderMissing(order);return {id:'rec',s:'',t:'opt',end:1,ns:1,q:(M.length?(M.length===1?'ناقصة معلومة وحدة. ':`ناقصين ${M.length} معلومات. `):'')+'نسجلها؟',sub:M.slice(0,3).map(m=>m.t).join(' · ')||'كلشي كامل',o:[['نعم','1'],['لا','']],set:v=>{if(v)VD.rec=1;else VD.norec=1}}};
