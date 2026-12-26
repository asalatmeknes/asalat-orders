/* ---- pagination: A4, no forced shrinking, header + page numbers on every page (PDF02/03/05/06) ---- */
/* decision of 10/12: the header only on the first page (its height: P.h1); the other pages start at the top; a footer on every page */
function paginate(P,prods){let pg=null,y=0,T=PTOP,avail=PTOP-PBOT;
 const np=hd=>{const first=!P.pages.length;T=!P.head?PTOP:first?PH-PMG-P.h1:PH-PMG-6;avail=T-PBOT;pg={ops:[],links:[],hd};P.pages.push(pg);y=T};
 for(const pr of prods){np(pr.hd);const B=pr.blocks.slice();
  for(let i=0;i<B.length;i++){const b=B[i];
   if(b.gap!=null){if(y<T)y-=b.gap;continue}
   if(b.brk){if(y<T-140)np(pr.hd);continue}
   /* decision of 11/12: a «bottom» block sits at the foot of the page (the delivery signatures) */
   if(b.bottom){if(y-b.h<PBOT&&y<T)np(pr.hd);b.draw(P,pg,PBOT+b.h);y=PBOT;continue}
   {const hOf=x=>x.group?x.items.reduce((t,z)=>t+(z.gap!=null?z.gap:z.h),0):x.h;let nk=hOf(b);if(b.keep){let j=i+1;while(j<B.length&&B[j].gap!=null)j++;if(B[j])nk+=Math.min(hOf(B[j]),B[j].group?120:hOf(B[j]))}if(y<T&&y-nk<PBOT){let mv=-1;for(let k=i+1;k<B.length;k++){const f=B[k];if(f.float&&y-hOf(f)>=PBOT){mv=k;break}}if(mv>0){const f=B.splice(mv,1)[0];B.splice(i,0,f);i--;continue}}}
   if(b.group){const H=b.items.reduce((t,x)=>t+(x.gap!=null?x.gap:x.h),0);if(H<=avail&&y-H<PBOT&&y<T)np(pr.hd);B.splice(i,1,...b.items.filter((x,k)=>!(k===0&&x.gap!=null&&y===T)));i--;continue}
   let need=b.h;if(b.keep){let j=i+1;while(j<B.length&&B[j].gap!=null)j++;const nx=B[j];if(nx)need+=nx.group?Math.min(nx.items.filter(x=>x.gap==null).slice(0,3).reduce((t,x)=>t+x.h,0),avail-b.h):nx.keep?nx.h+((B[j+1]&&B[j+1].h)||0)+((B[j+1]&&B[j+1].tbl&&B[j+2]&&B[j+2].tbl&&B[j+2].h)||0):nx.h}
   if(y-need<PBOT&&y<T){np(pr.hd);if(b.tbl){if(b.tbl.title){const c=bCont(b.tbl.title);c.draw(P,pg,y);y-=c.h}if(b.tbl.head){b.tbl.head.draw(P,pg,y);y-=b.tbl.head.h}}}
   if(b.diag)(P.dbg=P.dbg||[]).push({pg:P.pages.length,top:y,bot:y-Math.min(b.h,avail),bt:PBOT,tp:T});
   if(b.diag&&b.h>avail){b.draw(P,pg,y,(avail-30)/(b.h-30));y-=avail;continue}
   b.draw(P,pg,y);y-=b.h}}}
/* first-page header: logo on the right, «ورقة تصنيع #no» in the middle; under it the client (right) and the date (left); then the numbered product list */
function sheetHeadH(H){return H.cover?62:50+22+(H.list||[]).length*17+12}
function sheetHeaderFooter(P){const n=P.pages.length,d=new Date(),date=`${d.getDate()}/${d.getMonth()+1}/${d.getFullYear()}`,H=P.head||{};
 P.pages.forEach((pg,k)=>{const o=[];const sav=pg.ops;pg.ops=o;const top=PH-PMG;
  if(k===0){
   if(P.img){const lh=40,lw=lh*P.img.w/P.img.h,lx=MIR()?PMG:XR-lw;o.push(`q ${nf(lw)} 0 0 ${nf(lh)} ${nf(lx)} ${nf(top-lh)} cm /Im1 Do Q\n`)}
   pText(P,pg,'ورقة تصنيع '+(H.no||'رقم مؤقت'),PW/2,top-26,{size:19,bold:true,color:PC.g,align:'c'});
   const y2=top-50;if(H.cover)pText(P,pg,'تاريخ الإصدار: '+date,PMG,y2+4,{size:11.5,color:PC.m,align:'l'});else{pText(P,pg,'الزبون: '+(H.client||''),XR,y2-12,{size:12.5,bold:true,color:PC.t,align:'r'});pText(P,pg,'تاريخ الإصدار: '+date,PMG,y2-12,{size:11.5,color:PC.m,align:'l'});
   let y3=y2-22;(H.list||[]).forEach(([t,q],j)=>{const yy=y3-13-j*17;pText(P,pg,t,XR,yy,{size:11.5,color:PC.t,align:'r'});pText(P,pg,'العدد '+q,PMG,yy,{size:10.5,color:PC.m,align:'l'});pLine(pg,PMG,yy-4,XR,yy-4,PC.l,.4)});}
   const yl=top-sheetHeadH(H)+4;pLine(pg,PMG,yl,XR,yl,PC.go,1.3)}
  pLine(pg,PMG,PMG+16,XR,PMG+16,PC.l,.6);pText(P,pg,`صفحة ${k+1} من ${n}`,PW/2,PMG+4,{size:9.5,color:PC.m,align:'c'});pText(P,pg,[H.no,H.client].filter(Boolean).join(' · '),XR,PMG+4,{size:8.5,color:PC.m,align:'r'});
  pg.ops=o.concat(sav)})}
function pHeaderFooter(P,title){const n=P.pages.length,d=new Date(),date=`${d.getDate()}/${d.getMonth()+1}/${d.getFullYear()}`;
 if(P.img&&!('gold' in P)){let t=0;for(let i=0;i<P.img.a.length;i+=7)if(P.img.a[i]<200)t++;P.gold=t>P.img.a.length/7*.2}
 P.pages.forEach((pg,k)=>{const h=pg.hd,o=[];const sav=pg.ops;pg.ops=o;const top=PH-PMG,bh=42;
  pRect(pg,PMG,top-bh,PCW,bh,{fill:PC.g,r:6});
  if(P.img){const lh=34,lw=lh*P.img.w/P.img.h;const lx=X=>MIR()?PW-X-lw:X;if(P.gold)o.push(`q ${nf(lw)} 0 0 ${nf(lh)} ${nf(lx(PMG+12))} ${nf(top-bh/2-lh/2)} cm /Im2 Do Q\n`);else{pRect(pg,PMG+8,top-bh+5,lw+10,bh-10,{fill:'#FFFFFF',r:5});o.push(`q ${nf(lw*.85)} 0 0 ${nf(lh*.85)} ${nf(MIR()?PW-PMG-13-lw*.85:PMG+13)} ${nf(top-bh/2-lh*.425)} cm /Im1 Do Q\n`)}}
  if(!h.title&&pdfLang()!=='ar'){const t1=pText(P,pg,trText('ورقة تصنيع '+(h.kind||'').trim(),pdfLang())+' · ',XR-14,top-bh/2-6,{size:17,bold:true,color:'#FFFFFF',align:'r'});pText(P,pg,h.client||'',XR-14-t1.w,top-bh/2-6,{size:17,bold:true,color:'#FFFFFF',align:'r'})}else{const ttl=h.title||(trText('ورقة تصنيع '+(h.kind||'').trim())+' '+(h.client||''));pText(P,pg,ttl,XR-14,top-bh/2-6,{size:17,bold:true,color:'#FFFFFF',align:'r'})}
  const parts=h.title?[h.l2,h.l3,'تاريخ الإصدار: '+date].filter(Boolean):['رقم الطلبية: '+(h.no||'رقم مؤقت'),'الزبون: '+h.client,'المنتج: '+h.product,'القسم: '+h.aud,'تاريخ الإصدار: '+date];if(!h.title&&parts[0].length+parts[1].length<70){}
  const z=12.5,lines=[[]];let w=0;parts.forEach(t=>{const tw=tW(t,false,z)+22;if(w+tw>PCW-16&&lines[lines.length-1].length&&lines.length<3){lines.push([]);w=0}lines[lines.length-1].push(t);w+=tw});
  const ih=lines.length*21+8;pRect(pg,PMG,top-bh-ih,PCW,ih,{fill:PC.iv});lines.forEach((L,li)=>{let x=XR-10;const yy=top-bh-19-li*21;L.forEach((t,q)=>{if(q){pLine(pg,x-5,yy-3,x-5,yy+12,PC.m,.7);x-=14}const k=t.indexOf(':');if(prefs.lang!=='ar'){const lb=trText(t.slice(0,k)).trim(),a=pText(P,pg,lb+': ',x,yy,{size:z,color:PC.m,align:'r'}),r=pText(P,pg,t.slice(k+1).trim(),x-a.w,yy,{size:z,bold:true,color:PC.t,align:'r'});x-=a.w+r.w+4}else{const a=pText(P,pg,t.slice(0,k+1),x,yy,{size:z,color:PC.m,align:'r'});const r=pText(P,pg,t.slice(k+1),x-a.w,yy,{size:z,bold:true,color:PC.t,align:'r'});x-=a.w+r.w+4}})});
  pLine(pg,PMG,PMG+16,XR,PMG+16,PC.l,.6);pText(P,pg,`صفحة ${k+1} من ${n}`,PW/2,PMG+4,{size:9.5,color:PC.m,align:'c'});pText(P,pg,'أصالة مكناس',XR,PMG+4,{size:8.5,color:PC.m,align:'r'});
  pg.ops=o.concat(sav)})}
/* build the manufacturing sheet PDF for an order (all products or one) for one audience */
async function sheetPDF(o,idxs,aud,shares,secs){const P=pdfNew(),prods=[];secs=secs||secsFor(aud);
 for(const i of idxs){const b=prodBlocks(o,i,aud,shares[i],secs);if(b&&b.length){if(idxs.length>1)b.unshift(bHead(itemName(o.items[i],i),{big:true}),bGap(4));prods.push({hd:{},blocks:b})}}
 if(!prods.length)return null;
 /* decision of 17/12: a cover page first (client, item names, tables, foam, wood colour, design, delivery place) */
 if(OVS.dept!=='sew')prods.unshift({hd:{},blocks:coverBlocks(o,idxs)});else prods[0].blocks.unshift(...finHead(o,idxs,'ورقة الخياطة'));{const dv=OVS.dept?finBlocks(o,idxs,OVS.dept):delivBlocks(o,idxs);if(dv.length)prods.push({hd:{},blocks:dv})}try{P.img=await pImg(logoDoc())}catch(e){P.img=null}
 /* the numbered product list of the header (a salon's tables are listed after it) */
 const list=[];idxs.forEach(i=>{const it=o.items[i];list.push([itemName(it,i),String(isSimple(it)?qtyOf(it):1)]);if(it.type==='salon')tbList(it).forEach(t=>list.push(['    '+(TBT[t.type]||'طاولة')+(tbModelName(t)?' · '+tbModelName(t):''),String(Math.max(1,+t.qty||1))]))});
 /* decision of 11/12: a sheet for one curtain → no product line under the client (its place is in the details) */
 P.head={no:oNo(o),client:dn(o.client),cover:true,list:[]};P.h1=sheetHeadH(P.head);
 paginate(P,prods);sheetHeaderFooter(P);const bytes=await pdfBytes(P,{title:'ورقة تصنيع · '+dn(o.client)});return{bytes,pages:P.pages.length,dbg:P.dbg||[]}}

let SHQ=Promise.resolve();
function makeSheet(o,only,aud,opt={}){const p=SHQ.then(()=>{ovsSet(opt.secs?'':audDp(aud));return makeSheet0(o,only,aud,opt).finally(()=>ovsSet(''))});SHQ=p.catch(()=>{});return p}
async function makeSheet0(o,only,aud,opt={}){const idxs=o.items.map((_,i)=>i).filter(i=>only==null||i===only);const shares={},secs=opt.secs||secsFor(aud);
 if(!opt.noShare&&secs.includes('recs'))for(const i of idxs){const it=o.items[i],{mine,gen}=shareRecs(o,it,aud);if([...mine,...gen].some(mDone)){try{shares[i]=await ensureShare(o,i,aud)}catch(e){shares[i]=null}}}
 if(Object.values(shares).some(Boolean))saveOrderObj(o);
 const r=await sheetPDF(o,idxs,aud,shares,secs);if(!r)throw Object.assign(new Error('empty'),{code:idxs.some(i=>prodBlocks(o,i,aud,null,TPLS.all))?'nosec':'empty'});
 const nm=dn(o.client).replace(/[^\p{L}\p{N} _-]/gu,'').trim()||'بدون اسم',dd=new Date(),kind=only==null?'طلبية':o.items[only].type==='curtain'?'ستارة':'صالون',who=aud&&aud.startsWith('dp:')?' - '+DP_N[aud.slice(3)]:aud&&aud!=='all'?' - '+audName(aud):'';
 return{bytes:r.bytes,pages:r.pages,dbg:r.dbg,filename:`ورقة تصنيع ${kind} ${nm}${who} ${dd.getDate()}-${dd.getMonth()+1}-${dd.getFullYear()}.pdf`.replace(/[^\p{L}\p{N} ._-]/gu,''),shares}}
/* ---------- department sheet contents: interactive model (PDF09) ---------- */
let TP=null;
function openTpl(i){const d=staff.depts[i];if(!d)return;TP={i,sec:(Array.isArray(d.sec)&&d.sec.length?d.sec:TPLS[tplGuess(d.name||'')]).slice()};drawTpl();$('#tpsheet').hidden=false}
function drawTpl(){const d=staff.depts[TP.i],g=tplGuess(d.name||''),grp=[['salon','الصالون'],['curtain','الستائر'],['common','عام']];
 $('#tpbox').innerHTML=`<h3 id="tptt">محتوى ورقة التصنيع · ${esc(d.name||'قسم')}</h3><div class="shb"><p class="note">النموذج المقترح لهذا القسم: <b>${TPLN[g]}</b>${Array.isArray(d.sec)&&d.sec.length?' · معدَّل':''}. اختر ما يظهر في أوراق هذا القسم وعماله. لا تظهر الأسعار أو المعلومات المالية في أي ورقة.</p>
 ${grp.map(([k,n])=>`<div class="agrp">${n}</div>${SECS.filter(x=>x[0]===k).map(([,id,t])=>`<label class="aopt"><input type="checkbox" data-tpc="${id}" ${TP.sec.includes(id)?'checked':''}><span><b>${t}</b></span></label>`).join('')}`).join('')}
 <div class="row"><button class="btn" data-tpreset><i data-lucide="rotate-ccw"></i>النموذج المقترح</button>${DL?'<button class="btn" data-tpdemo><i data-lucide="file-down"></i>PDF تجريبي</button>':''}</div></div>
 <div class="row" style="margin:12px 16px 0"><button class="btn main" data-tpok>اعتماد المحتوى</button><button class="btn" data-tpx>إلغاء</button></div>`;icons()}
async function tplDemo(btn){const d=staff.depts[TP.i],o=orders.find(x=>x.items&&x.items.some(it=>prodBlocks(x,x.items.indexOf(it),'d:'+d.id,null,TPLS.all)));if(!o){toast('لا توجد طلبية فيها مقاسات لعرضها');return}
 btn.disabled=true;try{const c=JSON.parse(JSON.stringify(o)),r=await makeSheet(c,null,'d:'+d.id,{secs:TP.sec});await DL.save({filename:'نموذج ورقة '+(d.name||'قسم').replace(/[^\p{L}\p{N} _-]/gu,'')+'.pdf',data:r.bytes})}catch(e){toast(e&&e.code==='nosec'?'لا يوجد محتوى لهذا الاختيار في الطلبية':e&&e.code==='declined'?'تم الإلغاء':'تعذّر إنشاء PDF')}btn.disabled=false}
/* ---------- manufacturing sheet + WhatsApp flow (M03) ---------- */
let SH=null;
async function openSheet(o,only){if(!CANW())return openSheet0(o,only);const miss=(o.items||[]).map((it,i)=>[i,issues(it)]).filter(([i,x])=>x.length&&(only==null||i===only));if(miss.length&&!(await askDlg({title:'معلومات ناقصة',msg:`ورقة التصنيع ستتضمن ${miss.reduce((t,[,x])=>t+x.length,0)} معلومات ناقصة (${miss.map(([i])=>itemTitle(o.items[i])).join('، ')}). المتابعة؟`,ok:'متابعة رغم النقص'})))return;openSheet0(o,only)}
/* decision of 09/12: one complete sheet (all the recordings links inside), opened in the app.
   The worker gets his department's sheet at once; the manager still chooses the department (it assigns the order and notifies it). */
const shTitle=o=>`ورقة التصنيع ${oNo(o)||''}`.trim();
async function openSheet0(o,only){
 if(!CANW()){const me=fMe(),aud=me?'w:'+me:'all';SH={o,only,aud};pvOpen({title:shTitle(o)});
  try{const r=await makeSheet(JSON.parse(JSON.stringify(o)),only,aud,{noShare:true});pvSet(r.bytes,r.filename,shFileName(r.filename,0))}
  catch(e){pvClose();toast(e&&e.code==='nosec'?'لا يوجد في هذا المنتج محتوى خاص بقسمك':e&&e.code==='empty'?'لا توجد مقاسات بعد':'تعذّر إنشاء الورقة')}finally{SH=null}return}
 /* decision of 09/12 (2): the manager's sheet opens at once (complete, all departments); «إرسال للعمال» in the viewer notifies */
 SH={o,only,aud:'all'};pvOpen({title:shTitle(o),send:{oid:o.id,only},dp:''});
 try{const r=await makeSheet(o,only,'all');pvSet(r.bytes,r.filename,shFileName(r.filename,0))}
 catch(e){pvClose();toast(e&&e.code==='empty'?'أدخل المقاسات أولاً':'تعذّر إنشاء الورقة، حاول مرة أخرى');console.error(e)}finally{SH=null}}
/* the manager: the complete sheet or the one of a department */
async function pvDept(k){const P0=PV,s=P0&&P0.send,o=s&&orders.find(x=>x.id===s.oid);if(!o||P0.dp===k)return;pvOpen({title:shTitle(o),send:s,dp:k});const me=PV;try{const r=await makeSheet(o,s.only,k?'dp:'+k:'all',{noShare:!!k});if(PV===me){SH={o,only:s.only,aud:'all'};const f=shFileName(r.filename,0);SH=null;pvSet(r.bytes,r.filename,f)}}catch(e){SH=null;console.warn("sheet",e);if(PV===me){const b=$('#pdfvp');if(b)b.innerHTML=`<p class="note pdfv-wait">${e&&(e.code==='nosec'||e.code==='empty')?'لا يوجد في هذه الطلبية عمل لهذا القسم':'تعذّر إنشاء الورقة، حاول مرة أخرى'}</p>`}}}
async function pvSendWorkers(){const s=PV&&PV.send,o=s&&orders.find(x=>x.id===s.oid);if(!o)return;if(cfNeed(o)){toast('أكّد الطلبية أولاً: العمال لا يرونها بعد');return}
 const auds=[['all','جميع الأقسام'],...staff.depts.filter(d=>d.name).map(d=>['d:'+d.id,d.name]),...staff.workers.filter(w=>w.name).map(w=>['w:'+w.id,w.name+(w.dept?' · '+audName('d:'+w.dept):'')])];
 const ok=await askDlg({title:'إرسال الورقة للعمال',msg:'يصل إشعار للعمال المختارين، وتظهر لهم الطلبية وورقة قسمهم.',html:`<select id="pvaud" style="margin-top:10px">${auds.map(([v,t])=>`<option value="${esc(v)}">${esc(t)}</option>`).join('')}</select>`,ok:'إرسال'});
 if(!ok)return;const aud=($('#pvaud')||{}).value||'all';ntOrder('sheet',o.id,[aud],s.only!=null&&o.items[s.only]?[itemUid(o.items[s.only])]:[]);toast('أُرسلت إلى: '+audName(aud))}
function shRecs(){const o=SH.o,idxs=o.items.map((_,i)=>i).filter(i=>SH.only==null||i===SH.only),seen=new Set(),r=[];idxs.forEach(i=>{const {mine,gen}=shareRecs(o,o.items[i],SH.aud);[...mine,...gen].forEach(m=>{if(!seen.has(m.id)){seen.add(m.id);r.push({m,i})}})});return r}
function shSelected(){const r=shRecs();return r.filter(({m})=>SH.mode==='pdf'?false:SH.mode==='audio'?m.kind==='audio':SH.mode==='video'?m.kind!=='audio':SH.mode==='all'?true:!!SH.pick[m.id])}
function drawSheet(){const o=SH.o,r=shRecs(),sel=shSelected(),uns=r.filter(({m})=>!mDone(m)).length,size=sel.reduce((t,{m})=>t+(m.size||0),0);
 const auds=[['all','جميع الأقسام'],...staff.depts.map(d=>['d:'+d.id,d.name]),...staff.workers.map(w=>['w:'+w.id,w.name+(w.dept?' · '+audName('d:'+w.dept):'')])];
 const prod=SH.only==null?'كل منتجات الطلبية':itemName(o.items[SH.only],SH.only);
 let h=`<h3 id="shtt">ورقة التصنيع والإرسال</h3><div class="shb">`;
 if(SH.step===1){h+=`<label class="lbl" for="shaud">لمن هذه الورقة؟</label><select id="shaud" data-shaud>${auds.map(([v,t])=>`<option value="${esc(v)}" ${SH.aud===v?'selected':''}>${esc(t)}</option>`).join('')}</select>
  <div class="shprev"><div><b>المعاينة</b></div><div>الجهة: ${esc(audName(SH.aud))}</div><div>الزبون: ${esc(dn(o.client))}</div><div>رقم الطلبية: ${oNo(o)||'رقم مؤقت'}</div><div>المنتج: ${esc(prod)}</div><div>محتوى الورقة: ${esc(secsFor(SH.aud).filter(k=>k!=='recs').map(k=>(SECS.find(x=>x[1]===k)||[,,k])[2]).join('، '))}</div><div>التسجيلات: ${r.length?`${r.length} · روابطها داخل الورقة`:'لا توجد'}</div></div>
  ${uns?`<div class="warn" role="alert">${uns} من تسجيلات هذه الجهة لم تكتمل مزامنتها: لن يُنشأ لها رابط في PDF.</div>`:''}
  ${!DB||!navigator.onLine?'<div class="warn">غير متصل: سيُنشأ PDF بدون روابط التسجيلات.</div>':''}
  <div class="row"><button class="btn main" data-shgo><i data-lucide="file-text"></i>فتح الورقة</button></div>`}
 else{const canSh=shCanShare();h+=`${canSh?`<button class="btn wa" style="width:100%;margin-top:4px" data-shshare><i data-lucide="share-2"></i>مشاركة الورقة (واتساب…)</button>
  <p class="note" style="margin-top:8px">تفتح قائمة المشاركة في الهاتف: اختر واتساب، ثم العامل، ثم أرسل. تُرسل ورقة PDF وحدها، وروابط التسجيلات موجودة داخلها.</p>
  <details style="margin-top:10px"><summary class="note">أو احفظ الملفات يدوياً</summary>`:''}<p class="note">احفظ الملفات على الهاتف واحداً بعد الآخر، ثم أرسلها من واتساب.</p>${SH.files.map((f,n)=>`<div class="item" style="margin-top:8px"><span class="grow"><b>${esc(f.name)}</b><small>${mb(f.size)}${f.err?' · '+esc(f.err):''}</small></span>${f.done?'<span class="tag">تم الحفظ ✓</span>':`<button class="btn" data-shsave="${n}" ${n!==SH.files.findIndex(x=>!x.done)?'disabled':''}>حفظ</button>`}</div>`).join('')}
  ${SH.files.every(f=>f.done)?`<a class="btn wa" style="width:100%;margin-top:12px" href="https://wa.me/?text=${encodeURIComponent(SH.msg)}" target="_blank" rel="noopener"><i data-lucide="send"></i>فتح واتساب وإرفاق الملفات المحفوظة</a>`:''}
  <p class="note" style="margin-top:10px">في واتساب: اختر العامل، ثم 📎 ← المستند أو الصور، وأرفق الملفات المحفوظة.</p>${canSh?'</details>':''}`}
 h+=`</div><button class="btn cancel" data-shclose>إغلاق</button>`;$('#shbox').innerHTML=h;icons()}
async function shGo(btn){const o=SH.o;btn.disabled=true;btn.textContent='جارٍ إنشاء الورقة…';
 try{const r=await makeSheet(o,SH.only,SH.aud);ntOrder('sheet',o.id,[SH.aud||'all'],SH.only!=null&&o.items[SH.only]?[itemUid(o.items[SH.only])]:[]);
  const share=shFileName(r.filename,0);$('#shsheet').hidden=true;SH=null;pvOpen({title:shTitle(o),bytes:r.bytes,filename:r.filename,share})}
 catch(e){toast(e&&e.code==='empty'?'أدخل المقاسات أولاً':e&&e.code==='nosec'?'لا يوجد في هذا المنتج محتوى خاص بهذا القسم':'تعذّر إنشاء PDF، حاول مرة أخرى');console.error(e);btn.disabled=false;btn.textContent='فتح الورقة'}}
/* direct share (decision of 08/12): PDF (+ chosen recordings) and the message in one step through the phone's share sheet */
/* decision of 08/12: shared file name = company - order number - client nickname.
   WhatsApp (iPhone) refuses files whose name has Arabic letters, so the name is written in Latin letters. */
const TRLA={'ا':'a','أ':'a','إ':'i','آ':'a','ب':'b','ت':'t','ث':'th','ج':'j','ح':'h','خ':'kh','د':'d','ذ':'dh','ر':'r','ز':'z','س':'s','ش':'ch','ص':'s','ض':'d','ط':'t','ظ':'z','ع':'a','غ':'gh','ف':'f','ق':'q','ك':'k','ل':'l','م':'m','ن':'n','ه':'h','و':'ou','ي':'i','ى':'a','ة':'a','ء':'','ئ':'i','ؤ':'ou','پ':'p','ڤ':'v','گ':'g'};
const latin=t=>[...String(t||'').replace(/[\u0610-\u061A\u064B-\u065F\u0670]/g,'')].map(c=>TRLA[c]!=null?TRLA[c]:c).join('').normalize('NFKD').replace(/[^A-Za-z0-9]+/g,'-').replace(/-+/g,'-').replace(/^-|-$/g,'');
const shFileName=(name,i)=>{const o=SH.o||{},ext=(String(name).match(/\.([A-Za-z0-9]+)$/)||[,'pdf'])[1];
 const parts=['Asalat',latin(oNo(o).replace(/[\u2066-\u2069]/g,'')),latin((o.client||{}).nick||dn(o.client||{}))].filter(Boolean);return parts.join('-')+(i?'-'+i:'')+'.'+ext};
function shFiles(){return (SH.files||[]).filter(f=>f.data||f.blob).map((f,i)=>{const type=f.kind==='pdf'?'application/pdf':((f.blob&&f.blob.type)||'application/octet-stream');try{return new File([f.data||f.blob],shFileName(f.name,i),{type})}catch(e){return null}}).filter(Boolean)}
function shCanShare(){try{const fs=shFiles();return !!(fs.length&&navigator.canShare&&navigator.canShare({files:fs}))}catch(e){return false}}
async function shShare(btn){const fs=shFiles();if(!fs.length)return;
 /* decision of 08/12: only the PDF is shared, with no caption — the recordings links are inside the PDF */
 try{await navigator.share({files:fs});SH.files.forEach(f=>f.done=true);toast('تمت المشاركة');drawSheet()}
 catch(e){if(!(e&&e.name==='AbortError'))toast('تعذّرت المشاركة، استعمل الحفظ اليدوي')}}
async function shSave(n){const f=SH.files[n];if(!DL){toast('الحفظ غير متاح هنا');return}if(!f.data&&!f.blob){f.done=true;drawSheet();return}
 try{const data=f.data||new Uint8Array(await f.blob.arrayBuffer());await DL.save({filename:f.name,data});f.done=true;f.err=''}catch(e){f.err=e&&e.code==='declined'?'تم الإلغاء، اضغط حفظ مرة أخرى':'تعذّر الحفظ'}drawSheet()}
