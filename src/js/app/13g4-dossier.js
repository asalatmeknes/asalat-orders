/* =====================================================================
   25/12 (his choices on the model «ملف التوثيق عند النزاع») — everything about one order in one file, for a dispute: ⋮ in the order and at the end of
   «عرض السعر والعقد». Every stage always (a file with a part missing looks as if something was hidden); what is missing is said before; the WhatsApp
   conversation he exports from his phone is added to it; one PDF, and a ZIP with the originals. The manager only. Nothing here changes the order.
   ===================================================================== */
const DOS={oid:'',busy:'',back:'order'};
const dosDt=t=>{const n=+t;if(!n)return'';const d=new Date(n);return d.toLocaleDateString('en-GB',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Asia/Dubai'})+' '+d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Dubai'})};
/* every offer sent (the replaced ones too) and every contract signed or sent */
const dosQ=d=>[...(d.oq||[]),...(d.q&&d.q.st!=='draft'?[d.q]:[])],dosC=d=>[...(d.old||[]),...(d.c&&['sent','signed'].includes(d.c.st)?[d.c]:[])];
const dosAsk=o=>CREQ.filter(r=>r.order===o.id).sort((a,b)=>(a.created||0)-(b.created||0));
const dosPh=o=>allMedia(o).filter(m=>m.kind==='image');
/* the messages: what the app prepared, and when the manager confirmed them */
function dosMsgs(o,d){const L=[];const add=(k,x)=>{if(!x||!x.rcv)return;const dd={...d,[k==='d'?'dl':k]:x};if(x.rcv.how==='wa'){L.push({at:x.rcv.at,w:'الزبون',t:prMsg(o,dd,k)});if(x.rcv.rep)L.push({at:x.rcv.rep,w:'الشركة',t:prRep(o,dd,k)})}else L.push({at:x.rcv.at,w:'أُكملت دون رسالة',t:PR_W[k][0]+'. السبب: '+x.rcv.why})};
 [...(d.oq||[]),d.q].forEach(q=>add('q',q));[...(d.old||[]),d.c].forEach(c=>add('c',c));add('d',d.dl);(d.rc||[]).forEach(x=>{if(x.msg)L.push({at:x.msg,w:'الشركة',t:`إيصال دفعة ${dlF(x.a)} درهم (${DL_HOW[x.how]}) بتاريخ ${dlD(x.d)}`})});return L.sort((a,b)=>a.at-b.at)}
/* what happened, in order */
function dosLine(o,d){const L=[],p=(at,t)=>at&&L.push({at:+at,t});(VISITS||[]).filter(v=>v.oid===o.id&&v.st==='ok').forEach(v=>p(v.okAt||v.at||Date.parse(v.d+'T'+(v.t||'12:00')+':00+04:00'),'أُخذت المقاسات'));
 dosQ(d).forEach(q=>{const n=q.no?' '+q.no:'';p(q.at,`أُرسل عرض السعر${n}: ${dlF(q.total)} درهم`);if(q.st==='ok')p(q.okAt,q.okBy==='mgr'?`سُجّل الاتفاق على العرض${n} عبر واتساب`:`وافق الزبون على العرض${n} من صفحته`);if(q.rcv)p(q.rcv.at,q.rcv.how==='wa'?`وصلت رسالة الموافقة عبر واتساب، رمز ${q.code||'—'}`:`أُكملت الموافقة دون رسالة: ${q.rcv.why}`)});
 dosC(d).forEach(c=>{p(c.at,`أُرسل العقد ${c.no}`);if(c.sig)p(c.sig.at,`وقّع ${c.sig.n} العقد ${c.no}`);if(c.rcv)p(c.rcv.at,c.rcv.how==='wa'?`وصل العقد الموقّع عبر واتساب، رمز ${c.code||'—'}`:`أُكمل التوقيع دون رسالة: ${c.rcv.why}`);if(c.voidAt)p(c.voidAt,`أُلغي العقد ${c.no}: ${c.voidWhy}`)});
 (d.hist||[]).forEach(h=>{if(h.k==='cl_no')p(h.at,'طلب الزبون تعديل العرض');if(h.k==='cl_ask')p(h.at,'تواصل الزبون لتعديل العرض');if(h.k==='skip')p(h.at,'خطة دفعات بدون عقد');if(h.k==='lost')p(h.at,'لم يتم الاتفاق: '+h.why)});
 (d.rc||[]).forEach(x=>{p(x.at,`دفعة ${dlF(x.a)} درهم · ${DL_HOW[x.how]}${x.x?' (أُلغيت: '+x.xwhy+')':''}`)});(d.chq||[]).forEach(x=>{p(x.at,`شيك ${dlF(x.a)} درهم بتاريخ ${dlD(x.d)}: استُلم`);if(x.rat)p(x.rat,`رجع الشيك: ${x.why}${+x.fine||x.fp?' · غرامة '+dlF(x.fine||x.fp)+' درهم':''}`)});const D=o.dates||{};p(D.work,'بدأ العمل');p(D.ready,'الطلبية جاهزة');p(D.done,'سُلّمت الطلبية');if(d.dl){p(d.dl.at,'أكّد الزبون الاستلام من صفحته');if(d.dl.rcv)p(d.dl.rcv.at,d.dl.rcv.how==='wa'?`وصلت رسالة الاستلام عبر واتساب، رمز ${d.dl.code}`:`أُكمل الاستلام دون رسالة: ${d.dl.rcv.why}`)}
 (o.ulog||[]).forEach(u=>{if(u.a==='open')p(u.at,'فُتحت الطلبية للتعديل بعد التسليم: '+(u.why||''))});return L.sort((a,b)=>a.at-b.at)}
/* the parts, and what is not there */
function dosParts(o,d){const Q=dosQ(d),C=dosC(d),sg=C.filter(c=>c.sig).length,M=dosMsgs(o,d),W=prWait(d),R=(d.rc||[]).filter(x=>!x.x),A=dosAsk(o),dn2=stageOf(o)==='done',ph=dosPh(o).length,wx=d.wx||[];return[
 ['عروض السعر',Q.length?`${Q.length===1?'نسخة واحدة':Q.length===2?'نسختان':Q.length+' نسخ'}${Q.some(q=>q.no)?': '+[...new Set(Q.map(q=>q.no).filter(Boolean))].join('، '):''}`:'لم يُرسل أي عرض',!!Q.length],
 ['العقد',d.c&&d.c.st==='skip'?'بدون عقد مكتوب':sg?`${sg===1?'موقّع':sg+' عقود موقّعة'} · مع التوقيع والشروط`:'لا يوجد عقد موقّع',!!sg||!!(d.c&&d.c.st==='skip')],
 ['رسائل واتساب المؤكدة',M.length?`${M.length} · مع رموز التحقق${W?' · تنقص '+PR_W[W][2]:''}`:W?'تنقص '+PR_W[W][2]:'لا توجد رسائل مؤكدة',!!M.length&&!W],
 ['الدفعات',R.length?`${R.length} · ${dlF(dlGot(d))} من ${dlF(d.q?d.q.total:0)} درهم`:'لم تُسجّل أي دفعة',!!R.length],
 ['المقاسات والتعديلات','مقاسات المنتجات كما كانت مع كل عرض',true],['الاستفسارات والطلبات',A.length?String(A.length):'لا يوجد',true],
 ['التسليم',dn2?`سُلّمت${ph?` · الصور: ${ph}`:''}${d.dl&&dlOK(d.dl)?' · وصلت رسالة الاستلام':' · بدون رسالة استلام'}`:'لم تُسلّم بعد',!dn2||!!(d.dl&&dlOK(d.dl))],
 ['محادثة واتساب الأصلية',wx.length?wx.map(x=>x.name).join('، '):'لم تُضف بعد',!!wx.length]]}
function vDos(){const o=orders.find(x=>x.id===DOS.oid),d=o&&dealOf(o.id);if(!o||!d||!CANW())return `${back('orders','الطلبيات')}<div class="empty">لا يوجد ملف لهذه الطلبية.</div>`;
 const P=dosParts(o,d),b=DOS.busy?' disabled':'',wx=(d.wx||[]).length;
 return `<div class="srow"><button class="nav prev" data-dosback><i data-lucide="chevron-right"></i>${DOS.back==='deal'?'السعر والعقد':'الطلبية'}</button></div><h2 class="dlh">ملف التوثيق</h2><p class="note" style="margin:0">${oNo(o)?oNo(o)+' · ':''}${esc(dn(o.client))}</p>
 ${wx?'':`<div class="prw"><b>قبل أن تنشئ الملف</b><small>محادثة واتساب الأصلية غير مضافة. افتح المحادثة في واتساب، ثم اسم الزبون، ثم «تصدير الدردشة»، واحفظ الملف، ثم ارفعه هنا.</small></div>`}
 <div class="oqg dosl">${P.map(([t,s,ok])=>`<div class="dosr"><i class="${ok?'':'q'}" aria-label="${ok?'موجود':'ناقص'}">${ok?'✓':'!'}</i><span class="grow"><b>${t}</b><small translate="no">${esc(s)}</small></span></div>`).join('')}</div>
 <button class="btn dlwide" data-dosup${b}><i data-lucide="upload"></i>${DOS.busy==='up'?'جارٍ الرفع…':wx?'إضافة محادثة أخرى':'رفع محادثة واتساب'}</button>
 <button class="btn main dlwide" data-dospdf${b}><i data-lucide="file-text"></i>${DOS.busy==='pdf'?'جارٍ إنشاء الملف…':'إنشاء ملف PDF'}</button>
 <button class="btn dlwide" data-doszip${b}><i data-lucide="folder-archive"></i>${DOS.busy==='zip'?'جارٍ تجهيز الملف…':'ملف مضغوط مع الأصول'}</button>
 <p class="note">الملف يجمع ما سُجّل في التطبيق. احتفظ بمحادثة واتساب في هاتفك أيضاً، ولا تحذفها.</p>`}

/* ---------- the PDF ---------- */
const dosTx=s=>String(s==null?'':s).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g,'').replace(/[\u{10000}-\u{10FFFF}\u2600-\u27BF\uFE0F]/gu,'').replace(/\r/g,'');
async function dosChat(x){const b=mediaMem[x.id]||await IDB.get(x.id).catch(()=>null)||await fetchMedia(x);const u=new Uint8Array(await b.arrayBuffer());let t='';try{if(/\.txt$/i.test(x.name))t=dec8(u);else if(isZip(u)){const e=zipList(u).find(e=>/\.txt$/i.test(e.name));if(e)t=dec8(await zipRead(e))}}catch(e){console.warn(e)}return{u,t}}
const DOS_CHAT=900;
async function dosPdf(o){const d=dealOf(o.id),P=pdfNew(),L=prefs.lang,B=[],cl=CL[o.id],ono=dosTx(oNo(o)),sec=(t,first)=>{if(!first)B.push(bGap(14));B.push(bHead(t))},tx=(t,z)=>dosTx(t).split('\n').forEach(l=>B.push(...bPara(l||' ',z||{size:12})));P.photos=[];const miss=[];
 try{prefs.lang='ar';PMIR=false;
  sec('ملخص الطلبية',1);tx(`الزبون: ${clName(o)}${o.client.phone?' · هاتف '+o.client.phone:''}`,{b:true});tx(`الشركة: ${settings.lName||settings.company} · رخصة رقم ${settings.lLic||'—'}`);if(d.q)tx(`المبلغ: ${dlF(d.q.total)} درهم · المدفوع: ${dlF(dlGot(d))} · الباقي: ${dlF(dlR(d.q.total-dlGot(d)))}`);if(cl&&cl.opens)tx(`فتح الزبون صفحته ${cl.opens} مرة، آخرها ${dosDt(cl.last_open)}`);
  B.push(bGap(6),...tblBlocks('',[.72,.28],['ما حدث','التاريخ والساعة'],dosLine(o,d).map(x=>[dosTx(x.t),dosDt(x.at)])));
  const MP=dosParts(o,d).filter(x=>!x[2]);if(MP.length){B.push(bGap(6));tx('غير موجود في هذا الملف: '+MP.map(x=>x[0]+' ('+x[1]+')').join('، '),{size:11,c:PC.m})}
  for(const q of dosQ(d)){sec(`عرض السعر ${q.no||''}${q.repAt?' (استُبدل)':q.st==='ok'?' (موافق عليه)':''}`);tx([`أُرسل ${dosDt(q.at)}`,q.st==='ok'&&`وافق ${dosDt(q.okAt)}`,q.st==='no'&&'طلب الزبون تعديلاً: '+(q.why||''),q.repAt&&`استُبدل ${dosDt(q.repAt)}`].filter(Boolean).join(' · '),{size:11});B.push(bGap(4),...dlBkQ(q))}
  for(const c of dosC(d)){sec(`العقد ${c.no}${c.voidAt?' (ملغى)':''}`);if(c.voidAt)tx(`أُلغي ${dosDt(c.voidAt)}: ${c.voidWhy}`,{size:11});B.push(...dlBkC(c,c.party&&c.party.n?c.party:dlParty()));if(c.sha)tx('بصمة العقد الموقّع (SHA-256): '+c.sha,{size:8.5,c:PC.m})}
  const M=dosMsgs(o,d);sec('رسائل واتساب المؤكدة');if(!M.length)tx('لا توجد رسائل مؤكدة.');M.forEach(m=>{tx(`${m.w} · ${dosDt(m.at)}`,{size:11,b:true});tx(m.t,{size:11.5});B.push(bGap(5))});if(M.length)tx('هذا نص الرسائل كما جهّزها التطبيق، مع وقت تأكيد المدير لوصولها. المحادثة الأصلية في واتساب.',{size:10,c:PC.m});
  sec('الدفعات');const R=d.rc||[];if(R.length)B.push(...tblBlocks('',[.2,.2,.2,.4],['المبلغ','التاريخ','الطريقة','ملاحظة'],R.map(x=>[{t:dlF(x.a),b:!x.x},dlD(x.d),DL_HOW[x.how],dosTx([x.note,x.x&&'ملغاة: '+x.xwhy].filter(Boolean).join(' · '))||'—'])));else tx('لم تُسجّل أي دفعة.');if(d.c&&d.c.pays)B.push(bGap(6),...tblBlocks('',[.4,.3,.3],['الخطة','المبلغ','الموعد'],d.c.pays.map((x,i)=>['الدفعة '+DL_ORD[i]+(x.h==='chq'?' (شيك)':''),dlF(x.a),dlPD(x)])));
  sec('المقاسات والتعديلات');const ms=(t,A)=>{const G={};A.forEach(x=>{(G[x.g]=G[x.g]||{s:'',L:[]}).L.push(x);if(x.s)G[x.g].s=x.s});tx(t,{size:12,b:true});Object.entries(G).forEach(([g,v])=>{tx(`${g}${v.s?' · '+v.s:''}`,{size:11.5});tx(v.L.filter(x=>['seat','back','f1','sew'].includes(x.k)&&x.q).map(x=>`${(OQ_P[x.k]||[x.k])[0]} ${x.q} متر`).join(' · '),{size:11,c:PC.m})});B.push(bGap(5))};
  dosQ(d).forEach(q=>{if((q.ms||[]).length)ms(`مع العرض ${q.no||''} · ${dosDt(q.at)}`,q.ms)});ms('اليوم في الطلبية',oqMs(o));(o.ulog||[]).filter(u=>u.a==='open').forEach(u=>tx(`فُتحت للتعديل ${dosDt(u.at)} (${u.by||''}): ${u.why||''}`,{size:11}));
  sec('الاستفسارات والطلبات');const A=dosAsk(o);if(!A.length)tx('لا يوجد.');A.forEach(r=>{tx(`${(CRK[r.kind]||['طلب'])[0]} · ${dosDt(r.created)}`,{size:11,b:true});if(r.text)tx('الزبون: '+r.text);if(r.reply)tx(`الشركة${r.replyAt?' ('+dosDt(r.replyAt)+')':''}: ${r.reply}`);B.push(bGap(5))});
  sec('التسليم');const D=o.dates||{};tx(D.done&&stageOf(o)==='done'?`سُلّمت الطلبية ${dosDt(D.done)}`:'لم تُسلّم بعد.');if(d.dl)tx(`أكّد الزبون الاستلام ${dosDt(d.dl.at)} · رمز ${d.dl.code}${d.dl.rcv?' · '+(d.dl.rcv.how==='wa'?'وصلت رسالته '+dosDt(d.dl.rcv.at):'دون رسالة: '+d.dl.rcv.why):' · لم تصل رسالته بعد'}`);
  const ph=[];for(const m of dosPh(o).slice(0,24)){try{const j=await fJpeg(m);j?ph.push(j):miss.push(1)}catch(e){miss.push(1)}}if(ph.length){P.photos=ph;tx('صور الطلبية:',{b:true});B.push(bGap(4),...bPhotos(P,ph))}if(miss.length)tx(`تعذّر تحميل ${miss.length} من الصور.`,{size:11,c:PC.m});
  for(const x of d.wx||[]){sec('محادثة واتساب: '+dosTx(x.name));tx(`أُضيفت ${dosDt(x.at)} (${x.by||''})، كما صُدّرت من الهاتف.`,{size:11,c:PC.m});let t='';try{t=(await dosChat(x)).t}catch(e){}const A=dosTx(t).split('\n').filter(l=>l.trim());if(!A.length)tx('النص الكامل في الملف المضغوط.',{size:11});A.slice(-DOS_CHAT).forEach(l=>tx(l.slice(0,600),{size:10}));if(A.length>DOS_CHAT)tx(`عُرض آخر ${DOS_CHAT} سطر من ${A.length}. المحادثة كاملة في الملف المضغوط.`,{size:11,c:PC.m})}
  P.head={};P.h1=78;paginate(P,[{hd:{},blocks:B}]);const n=P.pages.length,now=dosDt(Date.now());
  P.pages.forEach((pg,k)=>{const sv=pg.ops,t=PH-PMG;pg.ops=[];if(!k){pText(P,pg,settings.lName||settings.company,XR,t-14,{size:13,bold:true,align:'r'});pText(P,pg,`طلبية ${ono} · ${dosTx(clName(o))}`,XR,t-30,{size:10,color:PC.m,align:'r'});pText(P,pg,'ملف التوثيق',PW/2,t-56,{size:19,bold:true,align:'c'});pText(P,pg,'أُنشئ '+now,PMG,t-14,{size:10.5,color:PC.m,align:'l'});pLine(pg,PMG,t-68,XR,t-68,PC.go,1.2)}
   pLine(pg,PMG,PMG+16,XR,PMG+16,PC.l,.6);pText(P,pg,`صفحة ${k+1} من ${n}`,PW/2,PMG+4,{size:9.5,color:PC.m,align:'c'});pText(P,pg,`ملف التوثيق · طلبية ${ono}`,XR,PMG+4,{size:8.5,color:PC.m,align:'r'});pText(P,pg,'أُنشئ '+now,PMG,PMG+4,{size:8.5,color:PC.m,align:'l'});pg.ops=pg.ops.concat(sv)});
  return{bytes:await pdfBytes(P,{title:'ملف التوثيق '+ono}),pages:n}}finally{prefs.lang=L;PMIR=!isRTL(pdfLang())}}
const dosName=o=>`ملف التوثيق ${dosTx(oNo(o)).replace(/\D/g,'')} ${safeName(dn(o.client))}`.replace(/[^\p{L}\p{N} ._-]/gu,'').trim();
async function dosZip(o){const d=dealOf(o.id),fs=[],miss=[],add=(name,data)=>fs.push({name,data,store:true});add('1 ملف التوثيق.pdf',(await dosPdf(o)).bytes);
 let i=0;for(const q of dosQ(d))add(`2 عروض السعر/${++i} عرض ${safeName(q.no||String(q.v))}${q.repAt?' (استُبدل)':''}.pdf`,(await dlPdf('q',q,null,o)).bytes);
 i=0;for(const c of dosC(d))add(`3 العقود/${++i} عقد ${safeName(c.no)}${c.voidAt?' (ملغى)':''}.pdf`,(await dlPdf('c',d.q,c,o)).bytes);
 for(const x of d.wx||[])try{add(`4 واتساب/${safeName(x.name.replace(/\.[^.]*$/,''))}.${/\.txt$/i.test(x.name)?'txt':'zip'}`,(await dosChat(x)).u)}catch(e){miss.push(x.name)}
 i=0;for(const m of allMedia(o)){i++;try{const u=await mediaBytes(m);u?add(`5 الصور والتسجيلات/${String(i).padStart(2,'0')} ${safeName(m.title||({audio:'تسجيل',image:'صورة',video:'فيديو'}[m.kind]||'ملف'))}.${extOf(m)}`,u):miss.push(m.id)}catch(e){miss.push(m.id)}}
 try{if(o.items.length){const r=await makeSheet(JSON.parse(JSON.stringify(o)),null,'all');add('6 ورقة المقاسات.pdf',r.bytes)}}catch(e){console.warn(e)}
 add('7 البيانات.json',enc8(JSON.stringify({order:o,deal:d,requests:dosAsk(o)},null,1)));return{data:await zipBuild(fs,null),miss,n:fs.length}}
function dosUp(o){const i=document.createElement('input');i.type='file';i.accept='.zip,.txt,application/zip,text/plain';i.style.display='none';document.body.appendChild(i);i.onchange=async()=>{const f=i.files&&i.files[0];i.remove();if(f)dosAdd(o.id,f)};i.click()}
async function dosAdd(oid,f){if(!/\.(zip|txt)$/i.test(f.name)){toast('اختر الملف الذي صدّرته من واتساب (zip أو txt)');return}if(f.size>25*1048576){toast('الملف أكبر من 25 ميغا. صدّر الدردشة «بدون وسائط»');return}if(!ASSETS||!navigator.onLine){toast('يحتاج اتصالاً بالإنترنت');return}
 DOS.busy='up';render(true);try{const id='wx'+Date.now().toString(36)+rid(6),blob=new Blob([await f.arrayBuffer()],{type:f.type||'application/octet-stream'}),parts=await assetPut(blob,id,f.name);mediaMem[id]=blob;DLV.oid=oid;const d=await dlSet('chat',{f:{id,name:f.name.slice(0,160),type:blob.type,size:blob.size,parts}});if(d)toast('أُضيفت المحادثة إلى الملف')}catch(e){console.warn(e);toast('تعذّر رفع الملف. حاول مرة أخرى')}DOS.busy='';render(true)}
window.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-dosopen],[data-dosback],[data-dosup],[data-dospdf],[data-doszip]');if(!b||!CANW())return;e.preventDefault();e.stopPropagation();const d=b.dataset;
 if(d.dosopen){DT.menu=false;DOS.back=view==='deal'?'deal':'order';DOS.oid=d.dosopen;if(CL[DOS.oid]===undefined)clLoad(DOS.oid);view='dos';render();window.scrollTo(0,0);return}
 const o=orders.find(x=>x.id===DOS.oid);if(!o)return;if(d.dosback!=null){if(DOS.back==='deal')dlGo(o.id);else{curOrder=o.id;view='order';render()}return}
 if(d.dosup!=null)return dosUp(o);if(DOS.busy)return;DOS.busy=d.dospdf!=null?'pdf':'zip';render(true);
 try{if(d.dospdf!=null){pvOpen({title:'ملف التوثيق'});const r=await dosPdf(o);pvSet(r.bytes,dosName(o)+'.pdf')}else{const r=await dosZip(o);await DL.save({filename:dosName(o)+'.zip',data:r.data});toast(r.miss.length?`تم · تعذّر تحميل ${r.miss.length} من الملفات`:'الملف المضغوط جاهز')}}
 catch(x){console.warn(x);if(d.dospdf!=null)pvClose();if(!(x&&x.code==='declined'))toast('تعذّر إنشاء الملف')}DOS.busy='';render(true)},true);
