/* =====================================================================
   29/12 (his remarks): «the stages of the voice assistant are not those of the app» and «he repeats the same sentence at the end of each stage».
   The new order by voice is filled in THE ORDER'S OWN PAGE: same stages, pictures and fields. The questions stay those of 24e-vorder.js;
   VD.items IS order.items (VD.pg), so a touch and a spoken answer change the same thing.
   · no «كملنا… ندوزو؟»: the last answer of a stage opens the next one.
   · the usual sizes of a stage (depth 75…) are asked together, once for the whole salon (VPO.grp 1) or once in each stage (2); «لا» asks them one by one.
   · what he does by hand is recognised: that question is not asked again, and the page does not run away under his finger.
   ===================================================================== */
const VPO={page:1,grp:1,echo:1,auto:1,top:0},VPG={snap:'',me:'',say:'',cb:null,ec:'',pan:0};
const vpOn=()=>!!(VD&&VD.pg),vpK=q=>q.id.split('|')[1]||'',vpSt=(it,s)=>it&&it.type==='salon'?Math.max(0,sstL(it).indexOf(s)):0;
const vpSrt=x=>JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort()):v);
const vpFlat=(x,p='',O={})=>{if(x&&typeof x==='object')Object.keys(x).forEach(k=>vpFlat(x[k],p+'/'+k,O));else O[p]=x;return O};
function vpList(L){const O=[];[...new Set(L.map(q=>q.s))].forEach(s=>{const A=L.filter(q=>q.s===s&&!q.go),Z=L.filter(q=>q.s===s&&q.go),D=A.filter(q=>q.def),R=D.filter(q=>!VD.a[q.id]);O.push(...A.filter(q=>!q.def));if(!D.length){O.push(...Z);return}
  const id=D[0].id.split('|')[0]+'|std'+(VPO.grp===1?'':s);if(VPO.grp===1&&(VD.a[id]||{}).v==='نعم'){O.push(...D.map(q=>({...q,have:1})),...Z);return}
  if(VPO.grp&&R.length>1&&!VD.a[id])O.push({id,s,q:'القياسات العادية، نخليهم؟',sub:R.map(q=>q.n+' '+q.def).join(' · ')+(VPO.grp===1?' · والباقي بحال ديما':''),t:'opt',o:[['نعم','1'],['لا','0']],n:'',std:R,set:v=>{if(v==='1'&&VPO.grp!==1)R.forEach(q=>{q.set(q.def);VD.a[q.id]={v:q.def,n:q.n,s:q.s}})}});
  O.push(...D,...Z)});return O}
/* the next question: from the stage he is on; what was left behind comes back at the end */
const vpPick=(it,P)=>P.find(q=>vpSt(it,q.s)>=(VD.st||0))||P[0];
/* the place of a question on the page */
function vpEl(q){const k=vpK(q),A=s=>[...document.querySelectorAll('#app '+s)],up=(s,p)=>[...new Set(A(s).map(x=>x.closest(p)||x))];let m;
 if(q.std)return q.std.flatMap(vpEl);
 const F={sh:()=>up('[data-shape],#app [data-cshape]','.tiles'),gv:()=>up('[data-gvar]','.tiles'),pn:()=>up('[data-pn],#app [data-cpn]','.tiles'),bk:()=>up("[data-bside]",".srow,.tiles"),bt:()=>up('#bkt','.unit'),bh:()=>up('#bkh','.unit'),dp:()=>up('#dp','.unit'),ht:()=>up('#ht','.unit'),fr:()=>up('#fh','.unit'),fg:()=>up('#fg','.unit'),md:()=>up('[data-addmid]','.srow'),ms:()=>up('[data-mbs]','.tiles,.armpics,.srow'),mw:()=>A('[data-mid$=":w"]'),wwidth:()=>A('#cw'),wheight:()=>A('#ch'),mt:()=>up('[data-mount]','.tiles'),hw:()=>up('[data-hw]','.tiles'),ly:()=>up('[data-layers]','.tiles'),room:()=>A('#rm'),note:()=>A('#nt'),wra:()=>up('#rd','.unit'),wro:()=>up('#ro','.unit'),wgap:()=>up('#lfg','.unit')}[k];
 if(F)return F();if(m=/^wcs(.+)$/.exec(k))return A('#cs'+m[1]);if(m=/^w([A-Z]\d?)$/.exec(k))return A(`label.dimin[data-k="${m[1]}"]`);if(m=/^ct(\d+)$/.exec(k))return up(`[data-ctype^="${m[1]}:"]`,'.side');if(m=/^(?:ov|ca|cb)(\d+)/.exec(k))return A(`.crow[data-csel="${m[1]}"]`);
 if(m=/^cn(.+):/.exec(k))return A('#cseg'+m[1]);if(m=/^(?:et|es|bs|ew|dl|da)([A-Z]\d?[se])/.exec(k))return up(`[data-etype^="${m[1]}:"]`,'.earm');
 if(m=/^(sp|fb|fc|le|lg|ld)(\d)$/.exec(k)){const j=m[2];return {sp:()=>up(`[data-csplit^="${j}:"]`,'.tiles'),fb:()=>A('#fb'+j),fc:()=>A('#fc'+j),le:()=>up(`[data-lend^="${j}:"]`,'.tiles'),lg:()=>A(`[data-lgap="${j}"]`),ld:()=>up(`[data-ldir^="${j}:"]`,'.tiles')}[m[1]]()}
 return []}
const vpNext=()=>{const b=document.querySelector('.wnav [data-next]');return b?b.textContent.trim():'حفظ'},vpCalm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth';
/* what is free of the page: under the stages (they stay on top), above the question */
function vpRoom(){const s=document.querySelector('#app .stage'),b=$('#vpbar')||$('#lvbar'),w=document.querySelector('.wnav'),B=b&&b.getBoundingClientRect(),T=s?s.getBoundingClientRect():null;let lo=T?T.height:0,hi=w?w.getBoundingClientRect().top:innerHeight-80;if(B&&B.height){if(B.top<innerHeight/2)lo=Math.max(lo,B.bottom);else hi=Math.min(hi,B.top)}return [lo+10,hi-10]}
/* 29/12 (his remark: «sometimes the page is not all seen, and I cannot move it by voice»): the field of the question comes wholly into the free part by itself.
   When it is taller than that part: its top first, then, after three seconds, the rest, once. A touch stops it. «هبط» and «طلع» move any page */
function vpMark(q){clearTimeout(VPG.pan);document.querySelectorAll('.vpq').forEach(x=>x.classList.remove('vpq'));if(!q)return;const E=vpEl(q);E.forEach(x=>x.classList.add('vpq'));const box=()=>{const R=E.filter(x=>x.isConnected).map(x=>x.getBoundingClientRect()).filter(x=>x.height);return R.length?[Math.min(...R.map(x=>x.top)),Math.max(...R.map(x=>x.bottom))]:null},go=d=>{if(Math.abs(d)>3)window.scrollBy({top:d,behavior:vpCalm()})};let b=box();if(!b)return;const [lo,hi]=vpRoom(),H=hi-lo;
 if(b[1]-b[0]<=H){if(b[0]<lo||b[1]>hi)go((b[0]+b[1])/2-(lo+hi)/2)}else{go(b[0]-lo);VPG.pan=setTimeout(()=>{b=box();const [l,h]=vpRoom();if(b&&b[1]>h)go(Math.min(b[1]-h,(h-l)*.9))},3000)}}
['pointerdown','wheel','touchstart'].forEach(e=>window.addEventListener(e,()=>clearTimeout(VPG.pan),{passive:true,capture:true}));
function vpMove(t){const n=lvNorm(t).replace(/^(ال)?صفحه |( شويه| شوي| عافاك| الصفحه)+$/g,''),d=/^(هبط|هبطي|هبطها|هبط لتحت|انزل|نزل|لتحت|التحت|تحت)$/.test(n)?1:/^(طلع|طلعي|طلعها|طلع لفوق|اطلع|لفوق|الفوق|فوق)$/.test(n)?-1:0;if(!d)return null;clearTimeout(VPG.pan);const [lo,hi]=vpRoom(),r=typeof hvRoot==='function'&&hvRoot(),box=r&&r.id!=='app'?[r,...r.querySelectorAll('*')].find(x=>x.scrollHeight>x.clientHeight+20&&/auto|scroll/.test(getComputedStyle(x).overflowY)):null,D=d*(box?box.clientHeight*.7:(hi-lo)*.8);(box||window).scrollBy({top:D,behavior:vpCalm()});return {moved:d>0?'down':'up',scheduling:'SILENT'}}
function vpOff(){VD=null;vdKeep();vpMark(null);vpBar()}
/* the bar: the question, and while he talks the two buttons of the conversation; after it, the microphone to go on */
function vpBar(){let b=$('#vpbar');if(VD&&VD.pg&&order.id===VD.oid&&order.status!=='draft'){VD=null;vdKeep();if(window.LV_ON)lvTell('سجّل المدير الطلبية بيده. لا تقل شيئاً.')}
 if(!vpOn()||!vdOn()){if(b){b.remove();vpMark(null)}document.body.classList.remove('vpg','vptop');return}
 if(!b){b=document.createElement('div');b.id='vpbar';document.body.appendChild(b)}document.body.classList.add('vpg');document.body.classList.toggle('vptop',!!VPO.top);if(!VPG.say)vpTell();const q=vqNow(),on=window.LV_ON,ic=(d,l,i,c)=>`<button data-${d} aria-label="${l}" class="${c||''}"${/mute/.test(d)?` aria-pressed="${!!LV.mute}"`:''}><i data-lucide="${i}"></i></button>`,say=q?VPG.say:'سالينا. راجع واضغط «'+vpNext()+'»',me=on?LV.me:VPG.me;b.dataset.s=on?($('#lvbar')||{dataset:{}}).dataset.s||'':'';VPG.say=say;
 const h=`<span class="lvorb" aria-hidden="true"><i></i></span><span class="grow"><b role="status">${esc(say)}</b>${q&&q.sub?`<small>${esc(q.sub)}</small>`:me?`<small>أنت: ${esc(me)}</small>`:''}</span>${VPG.cb?'':on?ic('lv="mute"','كتم الميكروفون','mic-off')+ic('lv="end"','إنهاء المحادثة','x','end'):ic('vd="mic"','تكلّم','mic')+ic('vd="off"','إغلاق المساعد','x','end')}`;if(b.dataset.h!==h){b.dataset.h=h;b.innerHTML=h;icons()}}
const vpTell=x=>{const q=vqNow(),t=q?q.q:'';VPG.say=(x?x+'. ':'')+t};
const vpSync=()=>{if(VD&&order.id===VD.oid&&order.items!==VD.items)VD.items=order.items};
/* stay: he is working by hand, the page is his */
function vpShow(stay){const q=vqNow(),n=VD.items.length-1,it=VD.items[n];if(!stay){view='new';adding=false;pickT=null;step=1;
  if(!q){edit=null;step=2}else if(q.end){edit=null;adding=q.id[0]==='p'&&n>=0}else{edit=n;if(it.type==='salon'){sstep=vpSt(it,q.s);const k=vpK(q);let m;if(m=/^(?:ct|ov|ca|cb)(\d+)/.exec(k))selC=+m[1];if(m=/^(?:et|es|bs|ew|dl|da)([A-Z]\d?[se])/.exec(k))selE=m[1];if(q.ck)CDSEL=q.ck}}
  VD.st=0;save();const p=VPG.pos,z=[step,edit,sstep].join();VPG.pos=z;render(p===z)}
 VPG.snap=it?vpSrt(it):'';VPG.n=VD.items.length;VPG.w=[view,step,edit,sstep].join();vpBar();const here=!q||!it||q.end||(edit===n&&(it.type!=='salon'||vpSt(it,q.s)===sstep));requestAnimationFrame(()=>vpMark(here&&q?q:null));if(VPG.cb)VPG.cb()}
/* what he touched or typed: which question does it answer? each open question is tried on a copy, until all that changes in the copy is also what the page holds now */
function vpHand(val){if(!vpOn())return;if(!vdOn()){vpBar();return}vpSync();const it=VD.items[VD.items.length-1],w=[view,step,edit,sstep].join();if(VD.items.length!==VPG.n){VD.nx=0;VD.fin=VD.items.length?VD.fin:0;VPG.me='بيدك';vpTell();vpShow(1);vpSaid('أضاف أو حذف منتجاً');return}
 if(!it)return;const now=vpSrt(it),moved=w!==VPG.w;let hit=null;if(VPG.snap&&VPG.snap!==now){const Q=vqList(JSON.parse(VPG.snap)).filter(q=>!VD.a[q.id]&&!q.have&&!q.std),F0=vpFlat(JSON.parse(VPG.snap)),F1=vpFlat(JSON.parse(now));
  out:for(const q of Q)for(const v of [...q.o.map(x=>x[1]),...(val!=null&&q.t!=='opt'?[String(val)]:[])]){const c=JSON.parse(VPG.snap),z=vqList(c).find(x=>x.id===q.id);if(!z)continue;try{z.set(v);ensure(c)}catch(e){continue}const f=vpFlat(c),K=[...new Set([...Object.keys(f),...Object.keys(F0)])].filter(k=>f[k]!==F0[k]);if(K.length&&K.every(k=>f[k]===F1[k])){hit=[q,(q.o.find(x=>x[1]===v)||[v])[0]];break out}}
  if(hit){vqKeep();VD.h[VD.h.length-1]=JSON.stringify({i:[...VD.items.slice(0,-1),JSON.parse(VPG.snap)],a:VD.a,k:VD.ok,x:VD.nx||0});VD.a[hit[0].id]={v:hit[1],n:hit[0].n,s:hit[0].s}}}
 if(!hit&&!moved&&VPG.snap===now)return;if(moved&&it.type==='salon'&&edit===VD.items.length-1)VD.st=sstep;if(hit)VPG.me=hit[1]+' (بيدك)';vpTell();vpShow(1);if(hit)vpSaid(hit[1])}
const vpSaid=t=>{VD.qt=Date.now();vdKeep();if(window.LV_ON)lvTell('جاوب بيده على الشاشة ('+t+'). السؤال الآن: '+((vqNow()||{}).q||'انتهت الأسئلة، يراجع ويسجل الطلبية بيده'))};
/* a new order for a client he named: the order of the page itself. What was open there stays in the drafts */
function vpNew(c,nw){voClose();if(hasContent(order)&&isDraft(order))persist(order,true);order=blank();if(!c){c=newClient(nw);assignCno(c);persistClient(c,true)}Object.assign(order,{clientId:c.id,client:snap(c)});FIX=null;edit=null;sstep=0;VD={pg:1,oid:order.id,at:Date.now(),qt:Date.now(),cid:c.id,nw:null,items:order.items,ok:{},a:{},h:[],st:0};Object.assign(VPG,{me:'',pos:'',ec:''});vpTell();vdKeep();vpShow()}
['click','change'].forEach(ev=>document.addEventListener(ev,e=>{if(!vpOn()||!e.target.closest||!e.target.closest('#app'))return;const v=ev==='change'&&/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)?e.target.value:null;setTimeout(()=>vpHand(v),30)},true));
/* what the conversation calls (the model does it with buttons) */
window.ASL_VP={opt:VPO,start(id){const c=clients.find(x=>x.id===id)||clients.find(x=>!x.mergedInto&&!x.deleted);vpNew(c);return dn(c)},
 now(){if(!vpOn())return null;const q=vqNow();return {say:VPG.say,s:q?q.s:'',t:q?q.t:'',o:q?q.o.map(x=>x[0]):[],list:q&&q.list||[],five:!!(q&&q.five),back:VD.h.length>0,skip:!!q&&!q.ns&&!q.std,done:!q}},
 say(t){if(!vpOn())return;if(vpMove(t))return;vpSync();const q=vqNow(),n=lvNorm(t);VPG.me=t;if(/^(رجع|رجوع|ارجع)/.test(n)){vqBack();return}if(/^من بعد/.test(n)&&q){const r=vqSkip(q);if(r.error){VPG.say=r.error;vpBar();VPG.cb&&VPG.cb()}return}
  /* a correction by name, at any moment: «العمق 80» */
  const m=q&&/^(.{3,}?)\s+(\d+(?:\.\d+)?)$/.exec(t.trim()),it=VD.items[VD.items.length-1];if(m&&it&&!(q.t==='num'&&!q.def)){const f=vqList(it).filter(x=>x.t==='num'&&!x.std),k=lvNorm(m[1]),x=f.filter(y=>lvNorm(y.n).includes(k)||k.includes(lvNorm(y.n)));if(x.length===1){const r=vqVal(x[0],m[2],-1);if(!r.error){vqKeep();x[0].set(r.v);VD.a[x[0].id]={v:r.t,n:x[0].n,s:x[0].s};VPG.ec=VPO.echo?r.t:'';vqDone();return}}}
  const r=vqSet(q,t,-1);if(r.error){VPG.say=r.error+'. '+(q?q.q:'');vpBar();VPG.cb&&VPG.cb()}},
 on(f){VPG.cb=f},ready(){const w=document.querySelector('#wxpop:not([hidden]) [data-wxok]');if(w)w.click();return !!(DB&&dbReady&&AUTH.active()&&CANW()&&clients.length&&!w)},ui(){if(vpOn()){vpBar();vpMark(vqNow())}},refresh(){if(vpOn()){vpTell();vpShow()}}};
window.VP_RDY=1;
