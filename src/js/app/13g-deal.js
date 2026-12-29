/* =====================================================================
   23/12 (asked) — the price offer, the contract and the payments of an order, sent to the client's own page.
   The client's page: the offer only → agreed, the contract → signed, the first payment → received, everything.
   27/12 (his rule): every agreement and signature comes from the client's own page: «اتفقنا عبر واتساب», «بدون عقد» and «فتح الصفحة كاملة» are gone (deals that used them stay as they are).
   Data: deals/<order id>, read by the manager only, changed only by deal_set / client_deal (supabase/deals.sql).
   The contract is the manager's own text, word for word; what is sent is kept as it was sent. No warranty document (his decision).
   ===================================================================== */
let DEALS=load('asalat-deals',{});
const DLV={oid:'',f:null,busy:false,err:''};
const DL_HOW={cash:'نقداً',bank:'تحويل بنكي',cheque:'شيك',card:'بطاقة'};
const DL_ORD=['الأولى','الثانية','الثالثة','الرابعة','الخامسة','السادسة','السابعة','الثامنة','التاسعة','العاشرة','الحادية عشرة','الثانية عشرة'];
const DL_TERMS=["لا يحق للطرف الثاني مطالبة الطرف الأول بتفكيك الأثاث القديم أو نقله، لذلك يرجى التأكد من خلو المكان المراد وضع الأثاث فيه من الأثاث القديم وتنظيفه قبل وصول العمال.",
 "في حال التوصيل للمجمعات السكنية التي تحتاج إلى ترخيص للدخول، لا يتحمل الطرف الأول أي مسؤولية عن عدم السماح له بالتوصيل ولا يلتزم بأي مواقيت معمول بها بالمجمع السكني، ويلتزم الطرف الثاني باستخراج التراخيص اللازمة والاتفاق مع الجهة المسؤولة.",
 "في حال عدم توفر مصعد خدمات في البنايات السكنية يمكّن الطرف الأول من توصيل الأغراض، يحق له المطالبة برسوم إضافية للتوصيل إلى محل السكن.",
 "يتم تأجيل توصيل الطلبيات في الحالات التالية: المطر والكوارث الطبيعية وأيام الاحتفالات الوطنية وانقطاع الطرق الناتج عنها. ولا يتم احتساب أيام العطل والأعياد ضمن مدة الإنجاز.",
 "في حال امتناع أو عدم تمكن الطرف الثاني من استلام التوريدات تحت أي ظرف كان عند موعد التسليم، يتم احتساب رسوم التخزين {storage} درهم إماراتي عن كل يوم تأخير.",
 "الطرف الأول غير مسؤول عن أي ضرر في البضاعة غير عيوب التصنيع بعد معاينتها أثناء التسليم.",
 "في حال وجود عيب في التصنيع يجب أن تكون جميع البضائع المرتجعة في حالتها الأصلية وغير مستخدمة ولم يحدث لها أي ضرر، وسيحتفظ الطرف الأول بالحق في فحص البضاعة قبل قبول إرجاعها.",
 "في حال الإرجاع وعندما يتعين على فريق التسليم العودة لأخذ القطع المراد إرجاعها، يتكبد الطرف الثاني رسوم التوصيل التي سيتم إبلاغه بها قبل وصول الفريق لأخذ القطع، وسيتم خصم هذه الرسوم من المبلغ المراد استرداده.",
 "لا يقبل أي طلب للإرجاع بالنسبة للإسفنج والمراتب والأقمشة والقطع التي تم تفصيلها على الطلب.",
 "لا يمكن طلب إعادة جدولة التوصيل والتركيب إلا باتصال مسبق خلال 48 ساعة قبل موعد التسليم، وسيحدد الموعد الجديد حسب المواعيد المتاحة.",
 "الجزء المدفوع كعربون لا يسترد في أي حال من الأحوال، وإذا طلب الطرف الثاني إلغاء الطلبية يحق للطرف الأول المطالبة بتعويض عن الضرر الناجم عن ذلك.",
 "في حال رجوع أي من الشيكات المستلمة بخصوص الدفعات لأي سبب كان، يتم دفع غرامة مالية وقدرها {fine} درهم.",
 "في حال طلب الطرف الثاني إلغاء الطلبية أو رفض استلام الطلبية في الموعد المحدد، يحق للطرف الأول المطالبة بقيمة العقد كاملة.",
 "تبقى ملكية الأغراض للطرف الأول حتى يتم تسديد المبالغ المستحقة بموجب هذا العقد، وفي حال عدم دفع أي دفعة يحق للطرف الأول استرداد الأغراض واتخاذ الإجراءات القانونية اللازمة.",
 "في حال المنازعات القضائية يتحمل الطرف الثاني جميع الرسوم وأتعاب المحاماة الخاصة بالقضية.",
 "في حال رغبة الطرف الثاني في إلغاء الطلب بعد مرور يومين على الطلب، يحق للطرف الأول المطالبة بمبلغ تعويض عن الأضرار الناجمة عن ذلك.",
 "لا يحق للطرف الثاني مطالبة الطرف الأول بأي تعديلات أو إصلاحات في القطع بعد استلامها، وإذا لزم ذلك يحق للطرف الأول المطالبة برسوم إضافية لذلك.",
 "في حال طلب الزبون تغييرات في المواصفات غير المتفق عليها في العقد، يحق للطرف الأول المطالبة برسوم إضافية حسب ما سيتم الاتفاق عليه كملحق للعقد.",
 "في حال التوصيل وعدم تمكن الطرف الثاني من استلام الطلب أو عدم تواجده بمكان التوصيل لأي سبب كان، يتم إرجاع الطلبية وجدولة موعد آخر للتسليم حسب المواعيد المتاحة، ويتحمل الطرف الثاني رسوم التوصيل والتركيب، وسيتم احتساب المبلغ حسب مكان التوصيل."];
function dealOf(oid){return DEALS[oid]||null}
function dlPut(d){if(d&&d.id){DEALS[d.id]=d;store('asalat-deals',DEALS)}}
function subDeals(){if(!DB||subDeals.on||!window.AUTH||!AUTH.active()||!CANW())return;subDeals.on=1;
 try{DB.collection('deals').onSnapshot(s=>{const M={};s.docs.forEach(d=>{const x=d.data();if(x&&x.id)M[x.id]=x});DEALS=M;store('asalat-deals',DEALS);
  if((view==='deal'&&!(document.activeElement&&document.activeElement.matches('input,textarea,select')))||view==='order')render(true)},()=>{})}catch(e){}}
if(window.AUTH&&AUTH.ready)AUTH.ready.then(()=>{let n=0;const go=()=>{if(DB&&AUTH.active()&&CANW())subDeals();else if(++n<120)setTimeout(go,700)};go()});

/* ---------- numbers and dates ---------- */
const dlN=v=>{const s=String(v==null?'':v).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g,'.').replace(/[,\s،٬]/g,'');return /^\d+(\.\d{1,2})?$/.test(s)?+s:NaN};
const dlR=n=>Math.round(n*100)/100,dlF=n=>(+n||0).toLocaleString('en-US',{minimumFractionDigits:(+n||0)%1?2:0,maximumFractionDigits:2});
const dlDh=n=>`<bdi>${dlF(n)}</bdi> <span>درهم</span>`,dlD=d=>d?d.split('-').reverse().join('/'):'';
const dlMon=(d,m)=>{const p=d.split('-').map(Number),x=new Date(Date.UTC(p[0],p[1]-1+m,p[2]));if(x.getUTCDate()!==p[2])x.setUTCDate(0);return x.toISOString().slice(0,10)};
/* the amount in words (from the manager's contract) */
function dlWords(n){const U=['','واحد','اثنان','ثلاثة','أربعة','خمسة','ستة','سبعة','ثمانية','تسعة','عشرة','أحد عشر','اثنا عشر','ثلاثة عشر','أربعة عشر','خمسة عشر','ستة عشر','سبعة عشر','ثمانية عشر','تسعة عشر'],T=['','','عشرون','ثلاثون','أربعون','خمسون','ستون','سبعون','ثمانون','تسعون'],H=['','مائة','مائتان','ثلاثمائة','أربعمائة','خمسمائة','ستمائة','سبعمائة','ثمانمائة','تسعمائة'];
 const w3=n=>{const h=Math.floor(n/100),r=n%100,p=[];if(h)p.push(H[h]);if(r)p.push(r<20?U[r]:(r%10?U[r%10]+' و':'')+T[Math.floor(r/10)]);return p.join(' و')};
 const sc=(n,a,b,c,d)=>n===1?a:n===2?b:n<=10?w3(n)+' '+c:n%100===0?(n===200?'مائتا':w3(n))+' '+a:w3(n)+' '+d;
 const w=n=>{const m=Math.floor(n/1e6),k=Math.floor(n%1e6/1e3),r=n%1e3,p=[];if(m)p.push(sc(m,'مليون','مليونان','ملايين','مليونًا'));if(k)p.push(sc(k,'ألف','ألفان','آلاف','ألفًا'));if(r)p.push(w3(r));return p.join(' و')};
 const i=Math.floor(n+1e-9),f=Math.round((n-i)*100);return (i?w(i)+' درهم':'')+(f?(i?' و':'')+w(f)+' فلسًا':'')}
const dlGot=d=>dlR(((d&&d.rc)||[]).filter(x=>!x.x).reduce((t,x)=>t+(+x.a||0),0));
/* 25/12: complete only when his WhatsApp message has arrived (13g3-proof.js); the same rule as deal_ok on the server */
const dlOK=x=>!!x&&!!(x.rcv||!x.code||x.okBy==='mgr');
/* the same steps as deal_phase on the server */
function dlPhase(d){if(!d)return'';if(d.lost)return'closed';if(d.force)return'open';const c=d.c||{},q=d.q||{};if(c.st==='signed'&&!dlOK(c))return'signwa';if(c.st==='signed'||c.st==='skip')return dlFirst(d)?'open':'pay';return c.st==='sent'?'contract':q.st==='ok'?(dlOK(q)?'agreed':'okwa'):q.st==='sent'||q.st==='no'?'offer':'none'}
const DL_C3=['contract','signwa','pay'];
const DL_PH={closed:'لم يتم الاتفاق','':'لا يوجد عرض بعد',none:'العرض لم يُرسل بعد',offer:'بانتظار رد الزبون على العرض',agreed:'اتفقتما. حضّر العقد',okwa:'وافق الزبون، بانتظار رسالته',signwa:'وقّع الزبون، بانتظار رسالته',contract:'بانتظار توقيع الزبون',pay:'بانتظار الدفعة الأولى',open:'صفحة الزبون كاملة'};
function dlSub(o){const d=dealOf(o.id),q=d&&d.q,r=dlRem(d);if(r)return r.late?'دفعة متأخرة':r.n===0?'اليوم موعد دفعة':'دفعة بعد '+(r.n===1?'يوم':'يومين');return q&&q.chg&&q.st==='sent'?'الزبون يريد تعديل العرض':q&&q.st==='no'?'الزبون يريد تعديل العرض':DL_PH[dlPhase(d)]}

/* ---------- the button in the order's page ---------- */
function dlBtn(o){if(!CANW()||o.status==='canceled'&&!dealOf(o.id))return'';const d=dealOf(o.id),c=d&&d.c;
 return `<button class="dlbtn" data-dlopen="${esc(o.id)}"><i data-lucide="file-text"></i><span class="grow"><b>عرض السعر والعقد</b><small>${dlSub(o)}</small></span>${d&&c&&(c.st==='signed'||c.st==='skip')?`<span class="dlq">${dlF(dlGot(d))} / ${dlF(d.q.total)}</span>`:''}<i data-lucide="chevron-left"></i></button>`}

/* 25/12 (his choices on the models): the order's page shows the whole way, the same seven steps as the client's page, and under it ONE green button: what he
   has to do now (offer → contract → first payment → approve). While the client is awaited: a sentence and a WhatsApp reminder. Once confirmed nothing is shown but a late
   payment; the offer, the contract and the payments are in ⋮ */
const DL_STEPS=['أخذ القياس','التصميم','عرض السعر','مؤكدة','قيد التنفيذ','جاهزة','مُسلّمة'];
const dlK=o=>{const s=stageOf(o),p=dlPhase(dealOf(o.id));return o.status==='saved'&&s==='done'?7:o.status==='saved'&&s==='ready'?5:o.status==='saved'&&(s==='work'||s==='paused')?4:p==='open'||(o.status==='saved'&&o.conf&&!['old','sign'].includes(o.conf.by))?3:p||dzOK(o)&&!isDraft(o)?2:isDraft(o)||VISITS.some(v=>v.oid===o.id&&vsLive(v))?0:1};
/* what comes next: {a: the button, go: the form it opens, ed: approve the order} or {w: whom we wait for, m: the reminder}; l = what is wrong */
function dlNext(o){const d=dealOf(o.id),q=d&&d.q,c=d&&d.c,p=dlPhase(d),k=dlK(o);
 if(dzPend(o))return o.dz&&o.dz.st==='chg'&&dzSame(o)?{dz:2}:{dz:1,w:o.dz&&o.dz.st==='chg'?'عُدّل التصميم. في انتظار موافقة الزبون عليه':o.dz?'تغيّر التصميم. في انتظار موافقة الزبون عليه من جديد':'في انتظار موافقة الزبون على التصميم',m:o.dz?'عدّلنا تصميم صالونكم. نرجو الاطلاع عليه والموافقة من هنا:':'تصميم صالونكم جاهز. نرجو الاطلاع عليه والموافقة من هنا:'};
 if(dzNew(o))return{re:1,a:'عرض السعر'};
 /* 28/12 (asked): an order not finished yet: what comes next is to finish recording it, not the offer (the order of the steps: record → design → offer) */
 if(!d&&isDraft(o)&&!oArc(o))return{a:'متابعة تسجيل الطلبية',ed:1};
 if(!d)return k>=4||oArc(o)?null:{a:'إعداد عرض السعر',go:'q'};
 if(p==='none')return{a:'متابعة عرض السعر وإرساله'};
 if(p==='offer')return q.st==='no'||q.chg?{l:'الزبون يريد تعديل العرض',a:'رؤية طلبه وتعديل العرض'}:{w:'في انتظار موافقة الزبون على السعر',m:'هل اطلعت على عرض السعر؟ نحن جاهزون لأي سؤال:'};
 if(p==='okwa'||p==='signwa')return{ack:p==='okwa'?'q':'c'};
 if(inNeed(d))return d.inf&&d.inf.st==='sent'?{inf:2,a:'مراجعة معلومات الزبون'}:{inf:1,w:d.inf?'في انتظار تصحيح معلومات الزبون':'في انتظار معلومات الزبون للعقد',m:d.inf?'نحتاج تصحيح بعض المعلومات لتجهيز العقد. من هنا:':'لتجهيز العقد نحتاج معلوماتكم وصورة الهوية. نرجو إرسالها من هنا:'};
 if(p==='agreed')return c&&c.st==='draft'?{a:'متابعة العقد وإرساله'}:{a:'تحضير العقد',go:'c'};
 if(p==='contract')return{w:'في انتظار توقيع الزبون على العقد',m:'العقد بانتظار توقيعك. يمكنك الاطلاع عليه وتوقيعه من هنا:'};
 if(pfWait(d))return{pf:1,a:'تأكيد الدفعة'};
 if(['pay','open'].includes(p)&&!(p==='open'&&!d.c)){const z=chqDue(d),N=chqNeed(d).length,r=chqL(d).find(x=>x.st==='ret');if(r)return{l:`رجع شيك الدفعة ${DL_ORD[r.i]}`,a:'متابعة الشيك',chq:1};if(z)return{l:chqDueT(z)+` · ${dlF(z.a)}`,a:'الشيكات',chq:1,due:1};if(N&&(p==='pay'&&d.c.pays[0].h==='chq'||p==='open'&&!cfNeed(o)))return{a:N===1?'استلام الشيك':'استلام الشيكات',go:'h',chq:1}}
 if(cfReady(o))return{cf:1,a:'تأكيد الطلبية'};
 if(p==='pay'&&isDraft(o))return{a:'مراجعة الطلبية وتسجيلها',ed:1};
 if(p==='pay'){const R=dlRem(d);return{a:'تسجيل الدفعة الأولى',go:'p',...(R?{pr:1,due:!R.late,l:R.late?`الدفعة الأولى متأخرة منذ ${dlD(R.d)}`:R.n===0?'اليوم موعد الدفعة الأولى':`الدفعة الأولى يوم ${dlD(R.d)}`}:{})}}
 if(prWait(d)==='d')return{ack:'d'};
 const R=dlRem(d);if(R&&R.late)return{pr:1,l:`الدفعة ${DL_ORD[R.i]} متأخرة منذ ${dlD(R.d)}`,a:`تسجيل الدفعة ${DL_ORD[R.i]}`,go:'p'};
 return p==='open'&&isDraft(o)?{a:'مراجعة الطلبية وتسجيلها',ed:1}:null}
/* the reminder: the link of his page in WhatsApp; nothing without a link */
function dlNudge(o,x){const L=CL[o.id];if(L===undefined){clLoad(o.id);return''}const c=dtClient(o),ph=waNum((c&&c.phone)||o.client.phone||''),t=ctCur(o);
 const to=ph.length>7?ph:'';/* no number yet: WhatsApp asks whom to send it to */
 if(x.dz||x.inf)return L&&L.token?`<a class="btn"${x.dz&&o.dz?` data-ctwa="design" data-cts="${esc(dzS(o))}" data-cto="${esc(o.id)}"`:''} data-dlwa target="_blank" rel="noopener" href="https://wa.me/${to}?text=${encodeURIComponent(`السلام عليكم ${clName(o)}، ${x.m}\n${clUrl(L.token)}`)}"><i data-lucide="send"></i>${x.dz&&o.dz&&!ctRow(o.id,dzS(o))?'إخباره':'تذكير'}</a>`:'';
 if(!L||!L.token||!t)return'';const told=ctRow(o.id,t.s);
 if(t.k==='payrem'&&ctSub(o.id))return ctNeed(o)?`<button class="btn" data-ctpush="${esc(t.s)}" data-cto="${esc(o.id)}"><i data-lucide="bell-ring"></i>تذكير</button>`:'';
 return `<a class="btn" data-ctwa="${t.k}" data-cts="${esc(t.s)}" data-dlwa data-cto="${esc(o.id)}" target="_blank" rel="noopener" href="https://wa.me/${to}?text=${encodeURIComponent(`السلام عليكم ${clName(o)}، ${told&&x.m?x.m:t.m}\n${clUrl(L.token)}`)}"><i data-lucide="send"></i>${told?'تذكير':'إخباره'}</a>`}
const dlPaid=o=>{const d=dealOf(o.id),c=d&&d.c;return c&&(c.st==='signed'||c.st==='skip')?`${dlF(dlGot(d))} من ${dlF(d.q.total)}`:''};
/* 27/12 (his choice on the model): before the order is confirmed, the line under the name has what comes next in green (offer → contract → confirmation) and the questions. While the client is awaited there is no green
   button: the line «في انتظار…» with «تذكير». Before the design is agreed the offer can be prepared (white), not sent */
const cfTop=o=>CANW()&&cfNeed(o)&&!oArc(o);
const dlGoBtn=(o,x,c)=>`<button class="btn ${c} osgo" ${x.ed?`data-editorder="${esc(o.id)}"`:`data-dlopen="${esc(o.id)}"${x.go?` data-dlnext="${x.go}"`:''}`}><i data-lucide="${x.go==='p'?'circle-plus':x.ed?'clipboard-check':'file-text'}"></i><span>${x.a}</span></button>`;
const DL_TOP={q:'عرض السعر',c:'العقد'};
const dlTop=o=>{const d=dealOf(o.id),x=d&&d.lost?null:dlNext(o),w=(t,g)=>`<button class="btn" data-dlopen="${esc(o.id)}"${g?` data-dlnext="${g}"`:''}><i data-lucide="file-text"></i><span>${t}</span></button>`;
 if(!x||x.ack)return w('عرض السعر');if(x.cf)return cfBtn(o);if(x.re)return `<button class="btn main" data-dlre2="${esc(o.id)}"><i data-lucide="file-text"></i><span>عرض السعر</span></button>`;
 if(x.dz)return dlSent(d)?'':w('عرض السعر',d?'':'q');if(x.w)return'';const p=dlPhase(d);
 return dlGoBtn(o,{...x,a:x.ed||x.pf||x.chq||x.go==='p'?x.a:x.inf?'معلومات الزبون':p==='agreed'?DL_TOP.c:x.l?'تعديل العرض':DL_TOP.q},'main')};
function dlBar(o){if(!CANW()||o.status==='canceled')return'';const d=dealOf(o.id);if(d&&d.lost)return dlBtn(o);const k=dlK(o),x=dlNext(o),nd=x&&(x.w||x.pr)?dlNudge(o,x):'',t=x&&x.w?ctCur(o):null,rw=t&&ctRow(o.id,t.s);
 return `<section class="osg" aria-label="مراحل الطلبية"><ol class="osr">${DL_STEPS.map((n,i)=>{const m=i<k?'✓':i+1;return `<li class="${i<k?'ok':i===k?'cur':''}"${i===k?' aria-current="step"':''}>${i===2&&d?`<button data-dlopen="${esc(o.id)}" aria-label="فتح عرض السعر والعقد">${m}</button>`:`<i>${m}</i>`}${n}</li>`}).join('')}</ol>
 ${wdHtml(o)}${dzHtml(o)}${dzPend(o)||dzNew(o)?'':oqWarn(o)}${x&&x.ack?prBox(o,x.ack,1):''}${d&&!(x&&x.ack)&&d.c&&d.c.rcv&&!d.c.rcv.rep&&d.c.rcv.how==='wa'?prBox(o,'c'):d&&!(x&&x.ack)&&d.q.rcv&&!d.q.rcv.rep&&d.q.rcv.how==='wa'&&!(d.c&&d.c.st!=='draft')?prBox(o,'q'):''}${prPay(o)}
 ${x&&x.l?`<div class="oslate${x.due?' due':''}"><span>${x.l}</span>${x.pr?nd:''}</div>`:''}${x&&x.a&&!cfTop(o)?dlGoBtn(o,x,'main dlwide'):''}
 ${x&&x.dz===1&&d3Wait(o).length?'':x&&x.dz===1?`<div class="oswait"><span class="osw">${x.w}${(r=>r?`<small>${ctLine(r)}</small>`:'')(o.dz&&ctRow(o.id,dzS(o)))}</span>${nd}</div>`:x&&x.w?`<div class="oswait"><button data-dlopen="${esc(o.id)}"><b>${t&&t.nudge?t.t.replace(/\.$/,''):x.w}</b>${rw?`<small>${ctLine(rw)}</small>`:''}</button>${nd}</div>`:''}${cfHtml(o)}</section>`}
/* the bar already tells him about the offer or the contract sent: no second card for it */
const dlTells=o=>{const x=dlNext(o);const t=ctCur(o);return !!(x&&(x.w||x.pr&&t&&t.k==='payrem')&&CL[o.id]&&CL[o.id].token)};

/* ---------- the forms ---------- */
const dlKey=()=>'asalat-dlf-'+DLV.oid,dlKeep=()=>store(dlKey(),DLV.f),dlDrop=()=>{DLV.f=null;DLV.err='';try{localStorage.removeItem(dlKey())}catch(e){}};
function dlNewC(o){const d=dealOf(o.id),c=d.c||{},cl=dtClient(o)||{},s=o.items.find(it=>it.type==='salon')||{},sp=c.sp||{},pays=c.pays||[];
 const I=inOK(d)?d.inf:{};return{k:'c',skip:false,name:c.name||I.name||String(cl.name||o.client.name||'').trim(),idn:c.idn!=null?c.idn:I.idn||String((typeof cidOf==='function'&&o.clientId?cidOf(o.clientId).num:'')||''),phone:c.phone!=null?c.phone:I.phone||cl.phone||o.client.phone||'',email:c.email!=null?c.email:I.email||cl.email||'',
  days:c.days?String(c.days):'',n:pays.length||4,first:pays.length&&dlPT(pays)!=='C'?String(pays[0].a):'',pt:dlPT(pays),H:pays.map(x=>x.h||''),cn:(k=>k||3)(pays.filter(x=>x.h==='chq').length),cf:(pays.find(x=>x.h==='chq')||{}).d||'',D:pays.map(x=>x.d),sptype:sp.sptype||'',dens:sp.dens||'',w:sp.w||String(s.depth||''),h:sp.h||String(s.height||''),fabric:sp.fabric||['fab','cur'].map(k=>chNeed(o).some(x=>x[0]===k)&&choOf(o,k).s!=='n'?choOf(o,k).v:'').filter(Boolean).join('، '),notes:c.notes||['wood','corn','arm'].filter(k=>chNeed(o).some(x=>x[0]===k)&&choOf(o,k).s).map(k=>CHK.find(x=>x[0]===k)[1]+': '+(choOf(o,k).s==='n'?'بدون':choOf(o,k).v)).join('. '),storage:String(c.storage!=null?c.storage:settings.lStorage),fine:String(c.fine!=null?c.fine:settings.lFine)}}
/* first amount + equal rest, one month apart (the manager's own way); the last one takes the remainder */
function dlPlan(f,total){if(f.pt)return dlPlanK(f,total);const n=+f.n,a=n>1?dlN(f.first):total,rest=dlR(total-a),e=n>1?Math.floor(rest*100/(n-1))/100:0;
 return Array.from({length:n},(_,i)=>({a:i===0?a:i===n-1?dlR(rest-e*(n-2)):e,d:(f.D||[])[i]||dlMon(atToday(),i),...((f.H||[])[i]==='chq'?{h:'chq'}:{})}))}
/* the visit's fee, already paid, is taken off (the server counts it again) */
const dlFee=oid=>VISITS.filter(v=>v.oid===oid&&vsPaid(v)).reduce((t,v)=>t+(+v.fee||0),0);
/* the payment to remind of: from two days before its date */
function dlRem(d){if(!d||d.lost||!d.c||!['signed','skip'].includes(d.c.st))return null;const i=dlDue(d).findIndex(x=>x.left>0&&x.h!=='chq'&&!(x.w&&!x.r));if(i<0)return null;const x=dlDue(d)[i],n=atDiff(x.d,atToday());return n>2?null:{i,n,late:n<0,a:x.left,d:x.d}}
const dlIn=(k,l,v,o={})=>`<label class="lbl" for="dl_${k}">${l}</label>${o.area?`<textarea id="dl_${k}" data-dlf="${k}" rows="2" maxlength="1000">${esc(v)}</textarea>`:`<input id="dl_${k}" data-dlf="${k}" value="${esc(v)}" ${o.a||'autocomplete="off"'}>`}`;
const DL_NUM='inputmode="decimal" dir="ltr" autocomplete="off"';
function dlPaysHtml(f,total){const P=dlPlan(f,total),bad=!(P[0].a>0)||P.some(x=>!(x.a>0)),pick=f.pt==='A'||f.pt==='';return `${bad?`<p class="note">اكتب مبلغ ${f.pt==='B'?'العربون':'الدفعة الأولى'}، ويُقسَّم الباقي بالتساوي.</p>`:''}${P.map((x,i)=>`<div class="dlp"><span>الدفعة ${DL_ORD[i]}${x.dep||x.h==='chq'&&!pick?`<small>${x.dep?'عربون':'شيك'}</small>`:''}</span><b>${x.a>0?dlF(x.a):'—'}</b>${x.w?`<em class="dlw">${DL_W[x.w]}</em>`:f.pt==='A'||x.dep?'<em class="dlw">عند التوقيع</em>':f.pt&&i===P.findIndex(z=>z.h==='chq')?`<em class="dlw">${dlD(x.d)}</em>`:`<input type="date" data-dld="${i}" value="${x.d}" aria-label="تاريخ الدفعة ${DL_ORD[i]}">`}</div>${pick?`<div class="dlhm"><button class="btn" data-dlhm="${i}" aria-pressed="${x.h!=='chq'}"${x.h!=='chq'?' disabled':''}>نقداً أو تحويل</button><button class="btn" data-dlhm="${i}" aria-pressed="${x.h==='chq'}"${x.h==='chq'?' disabled':''}>شيك</button></div>`:''}`).join('')}`}
function dlFormC(o){const f=DLV.f,T=+dealOf(o.id).q.total;return `<section class="card dlc"><h3>العقد</h3>
 ${`<h4>الزبون</h4>${dlIn('name','الاسم الكامل',f.name)}${dlIn('idn','رقم الهوية (اختياري)',f.idn,{a:'dir="ltr" autocomplete="off"'})}<div class="grid2"><div>${dlIn('phone','الهاتف',f.phone,{a:'dir="ltr" inputmode="tel" autocomplete="off"'})}</div><div>${dlIn('email','الإيميل (اختياري)',f.email,{a:'dir="ltr" inputmode="email" autocomplete="off"'})}</div></div>
 ${dlIn('days','مدة الإنجاز (أيام عمل)',f.days,{a:DL_NUM})}`}
 <h4>الدفعات · <span>${dlDh(T)}</span></h4>${dlPlanUi(f)}
 <div data-dlpays>${dlPaysHtml(f,T)}</div>
 ${`<h4>المواصفات</h4><div class="grid2"><div>${dlIn('sptype','نوع الإسفنج',f.sptype)}</div><div>${dlIn('dens','الكثافة',f.dens,{a:'dir="ltr" autocomplete="off"'})}</div><div>${dlIn('w','العرض',f.w,{a:DL_NUM})}</div><div>${dlIn('h','الارتفاع',f.h,{a:DL_NUM})}</div></div>${dlIn('fabric','القماش والخياطة (اختياري)',f.fabric,{area:1})}${dlIn('notes','ملاحظات (اختياري)',f.notes,{area:1})}
 <h4>رسوم متغيرة (درهم)</h4><div class="grid2"><div>${dlIn('storage','التخزين عن كل يوم',f.storage,{a:DL_NUM})}</div><div>${dlIn('fine','رجوع الشيك',f.fine,{a:DL_NUM})}</div></div>`}
 <p class="crerr" aria-live="polite">${esc(DLV.err)}</p>
 ${`<div class="grid2"><button class="btn" data-dlpv="c"><i data-lucide="eye"></i>معاينة</button><button class="btn" data-dlgo="c0" ${DLV.busy?'disabled':''}>حفظ دون إرسال</button></div><button class="btn main dlwide" data-dlgo="c1" ${DLV.busy?'disabled':''}><i data-lucide="send"></i>إرسال العقد للتوقيع</button>`}<button class="btn dlwide" data-dlcancel>إلغاء</button></section>`}
function dlFormP(o){const f=DLV.f,d=dealOf(o.id),left=dlR(d.q.total-dlGot(d));return `<section class="card dlc"><h3>تسجيل دفعة</h3><p class="note">الباقي على الزبون: ${dlDh(left)}</p>${dlIn('a','المبلغ المستلم (درهم)',f.a,{a:DL_NUM})}${dlIn('d','تاريخ الاستلام',f.d,{a:`type="date" max="${atToday()}"`})}
 <span class="lbl">طريقة الدفع</span><div class="segc dlhow" role="group">${Object.entries(DL_HOW).map(([k,t])=>`<button data-dlhow="${k}" aria-pressed="${f.how===k}">${t}</button>`).join('')}</div>${dlIn('note','ملاحظة لك فقط (اختياري)',f.note)}
 <p class="crerr" aria-live="polite">${esc(DLV.err)}</p><button class="btn main dlwide" data-dlgo="p" ${DLV.busy?'disabled':''}><i data-lucide="check"></i>حفظ الدفعة</button><button class="btn dlwide" data-dlcancel>إلغاء</button></section>`}

/* ---------- the page ---------- */
function dlGo(oid){DLV.oid=oid;DLV.err='';DLV.busy=false;DLV.f=null;OQS=null;const s=load(dlKey(),null),d=dealOf(oid),q=d&&d.q,c=d&&d.c;
 if(s&&s.k==='q'&&!(c&&['sent','signed','skip'].includes(c.st)))DLV.f=oqOld(s);else if(s&&s.k==='c'&&q&&q.st==='ok'&&(c||inOK(d))&&!(c&&['signed','skip'].includes(c.st)))DLV.f=Object.assign(s,{skip:false});
 view='deal';render();window.scrollTo(0,0)}
function vDeal(){const o=orders.find(x=>x.id===DLV.oid);if(!o||!CANW())return `${back('orders','الطلبيات')}<div class="empty">الطلبية غير موجودة.</div>`;
 const d=dealOf(o.id),q=d&&d.q,c=d&&d.c,ph=dlPhase(d),f=DLV.f,cx=o.status==='canceled',i=ph==='open'?3:ph==='pay'?2:ph==='contract'||ph==='agreed'||ph==='signwa'?1:0,L=CL[o.id];if(q&&q.st!=='draft'&&L===undefined)clLoad(o.id);
 const head=`<div class="srow"><button class="nav prev" data-dlback><i data-lucide="chevron-right"></i>الطلبية</button></div><h2 class="dlh">عرض السعر والعقد</h2><p class="note" style="margin:0">${oNo(o)?oNo(o)+' · ':''}${esc(dn(o.client))}</p>
 <ol class="dlst">${['العرض','العقد','الدفعة الأولى','الصفحة كاملة'].map((t,k)=>`<li class="${k<i||ph==='open'?'on':k===i?'cur':''}"><i></i>${t}</li>`).join('')}</ol>`;
 if(f&&f.k==='q')return dlFormQ(o);if(f&&f.k==='c'&&q)return head+chCard(o)+dlFormC(o);if(f&&f.k==='p'&&c)return head+dlFormP(o);if(f&&f.k==='h'&&c)return head+dlFormH(o);if(f&&f.k==='t'&&c)return head+dlFormT(o);
 if(d&&d.lost)return head+`<section class="card dlc"><h3>لم يتم الاتفاق</h3><p class="atwhy"><span>السبب: </span><b translate="no">${esc(d.lost.why)}</b></p><p class="note">${dtDay(d.lost.at)} · المقاسات والاختيارات والأسعار محفوظة.</p><button class="btn main dlwide" data-dlre><i data-lucide="rotate-ccw"></i>رجع الزبون: إعادة فتح الطلبية</button></section>`;
 if(!d)return head+chCard(o)+`<section class="card dlc"><p style="margin:0 0 12px">اكتب الأسعار، ثم أرسل العرض. تفتح للزبون صفحة فيها العرض فقط.</p><button class="btn main dlwide" data-dled="q"><i data-lucide="file-text"></i>إنشاء عرض السعر</button></section>`;
 const sent=q.st!=='draft',chip=(t,k)=>`<span class="stc ${k}">${t}</span>`,late=q.st==='sent'&&q.until<atToday();
 const qc=`<section class="card dlc"><div class="dlhd"><h3>عرض السعر</h3>${q.st==='draft'?chip('لم يُرسل','cx'):q.st==='sent'?late?chip('انتهت صلاحيته','late'):chip(q.chg?'يريد تعديلاً':'أُرسل','hot'):q.st==='ok'?dlOK(q)?chip('موافق عليه','ok'):chip('بانتظار الرسالة','hot'):chip('يريد تعديلاً','late')}</div>
  ${q.lines.length>6?`<details class="oqd"><summary>القطع والأسعار (${q.lines.length})</summary>${oqTable(q.lines)}</details>`:oqTable(q.lines)}<div class="dltot">${dlTot(oqQS(q))}</div>
  ${q.st==='no'?`<p class="atwhy"><span>طلب الزبون: </span><b translate="no">${esc(q.why)}</b></p>`:''}${q.st==='ok'?`<p class="note">${q.okBy==='mgr'?'سجّلتَ الاتفاق عبر واتساب':'وافق الزبون من صفحته'} · ${dtDay(q.okAt)}</p>`:q.st==='sent'?`<p class="note">صالح حتى ${dlD(q.until)}</p>`:''}
  ${prBox(o,'q',1)}${(()=>{const x=q.st==='sent'&&!dzPend(o)?dlNext(o):null;return x&&x.w?`<div class="dlnd">${dlNudge(o,x)}</div>`:''})()}
  <div class="grid2"><button class="btn" data-dlpdf="q"><i data-lucide="file-text"></i>PDF</button>${!c||c.st==='draft'?`<button class="btn${q.st==='no'||!sent?' main':''}" data-dled="q"><i data-lucide="pencil"></i>${sent?'تعديل':'متابعة'}</button>`:''}</div>${sent&&(!c||c.st!=='signed'&&c.st!=='skip')&&!cx?'<button class="btn dlwide vsx" data-dllost><i data-lucide="archive"></i>لم يتم الاتفاق</button>':''}</section>`;
 const done=c&&(c.st==='signed'||c.st==='skip');
 const ic=inCard(o),icT=!!(d.inf&&d.inf.st==='sent'),cc=(icT?'':ic)+(q.st!=='ok'||(!c&&(!dlOK(q)||!inOK(d)))?'':!c?`<section class="card dlc"><h3>العقد</h3><p class="note">بعد الاتفاق، راجع بيانات العقد ثم أرسله ليوقّعه الزبون.</p><button class="btn main dlwide" data-dled="c"><i data-lucide="file-text"></i>تحضير العقد</button></section>`
  :`<section class="card dlc"><div class="dlhd"><h3>${c.st==='skip'?'بدون عقد':`العقد <bdi>${esc(c.no)}</bdi>`}</h3>${c.st==='draft'?chip('لم يُرسل','cx'):c.st==='sent'?chip('بانتظار التوقيع','hot'):c.st==='signed'?dlOK(c)?chip('موقّع','ok'):chip('بانتظار الرسالة','hot'):''}</div>
  ${c.st==='signed'?`<div class="dlsig">${dlSvg(c.sig.p)}<small>وقّعه <b translate="no">${esc(c.sig.n)}</b> · ${dlAt(c.sig.at)}</small>${c.code?'':`<small>${c.doc?'فتح واتساب لإرسال العقد إليك · '+dlAt(c.doc):'لم يرسل العقد عبر واتساب بعد'}</small>`}</div>${prBox(o,'c',1)}`:''}
  ${c.st==='skip'?'':`<div class="grid2"><button class="btn" data-dlpdf="c"><i data-lucide="file-text"></i>PDF</button>${c.st!=='signed'?`<button class="btn${c.st==='draft'?' main':''}" data-dled="c"><i data-lucide="pencil"></i>${c.st==='draft'?'متابعة':'تعديل العقد'}</button>`:''}</div>`}
  ${c.st!=='draft'&&!dlGot(d)&&!chqL(d).length&&!cx?`<button class="btn dlwide" data-dlvoid><i data-lucide="ban"></i>${c.st==='skip'?'إلغاء خطة الدفعات':'إلغاء العقد'}</button>`:''}</section>`);
 const got=dlGot(d),left=dlR(q.total-got),pc=!done?'':`<section class="card dlc"><div class="dlhd"><h3>الدفعات</h3>${left<=0?chip('مدفوعة كاملة','ok'):''}</div>
  <div class="dlbar"><i style="width:${Math.min(100,got/q.total*100)}%"></i></div><div class="dl2"><div><small>المدفوع</small><b>${dlF(got)}</b></div><div><small>الباقي</small><b>${dlF(dlR(left+dlFines(d)))}</b></div>${chqL(d).some(x=>x.st==='held')?`<div><small>في الشيكات</small><b>${dlF(chqL(d).reduce((t,x)=>t+(x.st==='held'?+x.a:0),0))}</b></div>`:''}</div>
  ${dlRows(o,d,chip)}
  ${left>0&&!cx&&dlOK(c.st==='skip'?{}:c)?`<button class="btn main dlwide" data-dled="p"><i data-lucide="circle-plus"></i>تسجيل دفعة</button>`:''}
  ${(d.rc||[]).length?`<h4>المبالغ المستلمة</h4>${d.rc.slice().reverse().map(x=>`<div class="dlr${x.x?' x':''}"><span class="grow"><b>${dlF(x.a)}</b> <small>${dlD(x.d)} · ${DL_HOW[x.how]}${x.f?` · ومعها غرامة ${dlF(x.f)}`:''}${x.note?` · <span translate="no">${esc(x.note)}</span>`:''}${x.x?` · ملغاة: <span translate="no">${esc(x.xwhy)}</span>`:''}</small></span>${x.x?'':`${x.pf?`<button class="btn" data-pfrc="${esc(x.id)}">الوصل</button>`:''}<button class="btn" data-dlunpay="${esc(x.id)}">إلغاء</button>`}</div>${x.x?'':`<div class="prrc">${x.msg?`<small>أُرسل الإيصال ${dlAt(x.msg)}</small>`:''}${prRcA(o,x)}</div>`}`).join('')}`:''}</section>`;
 const lk=!sent||cx?'':`<section class="card dlc"><h3>صفحة الزبون</h3><p class="note">${ph==='open'?'يرى كل شيء: حالة الطلبية والدفعات والعقد والعرض.':ph==='pay'?'يرى العقد والدفعة الأولى المطلوبة.':ph==='contract'?'يرى العقد ليوقّعه، والعرض.':ph==='none'?'يرى أنك تحضّر له عرضاً جديداً.':'يرى عرض السعر فقط.'}${L&&L.opens?` فتحها ${L.opens} ${L.opens>2&&L.opens<11?'مرات':'مرة'}، آخرها ${dlAt(L.last_open)}.`:''}</p>
  ${L&&L.token?`<div class="cltl"><button class="cltile" data-clcopy="${esc(o.id)}"><i data-lucide="copy"></i>نسخ</button><a class="cltile" href="${esc(clUrl(L.token))}&pv" target="_blank" rel="noopener"><i data-lucide="eye"></i>معاينة</a></div>`:L===null?`<button class="btn dlwide" data-dllink><i data-lucide="link"></i>إنشاء رابط الزبون</button>`:''}
  ${/* 29/12 (asked): the 3D is always there with the contract, nothing to press; with the offer he can still hide it */ph!=='open'&&!DL_C3.includes(ph)?`<label class="dtpz dlforce${d.d3!==false?' on':''}"><span>إظهار الـ3D مع العرض<small>يظهر دائماً، إلا إذا أوقفته لهذا الزبون</small></span><button class="tgl" role="switch" data-dl3 aria-checked="${d.d3!==false}" aria-label="إظهار الـ3D مع العرض"></button></label>`:''}
  ${d.force?`<label class="dtpz dlforce${d.force?' on':''}"><span>فتح الصفحة كاملة الآن<small>${d.force?'مفتوحة يدوياً، دون انتظار المراحل':'تخطي المراحل الباقية لهذا الزبون'}</small></span><button class="tgl" role="switch" data-dlforce aria-checked="${!!d.force}" aria-label="فتح الصفحة كاملة الآن"></button></label>`:''}</section>`;
 const appr=ph==='open'&&isDraft(o)?`<div class="warn">الطلبية ما زالت مسودة، ولا يراها العمال. راجعها ثم سجّلها ليبدأ العمل.<button class="btn main dlwide" data-editorder="${esc(o.id)}"><i data-lucide="clipboard-check"></i>مراجعة الطلبية وتسجيلها</button></div>`:'';
 const dos=done||(d.old||[]).length||q.st==='ok'?`<section class="card dlc"><h3>عند النزاع</h3><button class="btn dlwide" data-dosopen="${esc(o.id)}"><i data-lucide="folder-archive"></i>ملف التوثيق</button></section>`:'';
 cfPop(o);const dw=dzPend(o)&&sent?`<div class="warn">تغيّر التصميم. يوافق عليه الزبون من جديد، ثم ترسل له عرض السعر.</div>`:dzNew(o)?`<div class="warn">وافق الزبون على التصميم الجديد. أرسل له عرض سعر جديداً.<button class="btn main dlwide" data-dlre2="${esc(o.id)}"><i data-lucide="file-text"></i>عرض السعر</button></div>`:cfReady(o)?`<button class="btn main dlwide" data-cfok="${esc(o.id)}"><i data-lucide="circle-check"></i>تأكيد الطلبية</button>`:'';
 return head+pfCard(o)+chqTop(o)+(icT?ic:'')+dw+(dzPend(o)||dzNew(o)?'':oqWarn(o))+prPay(o)+(d.dl?`<section class="card dlc"><h3>الاستلام</h3>${prBox(o,'d',1)}</section>`:'')+ctCard(o)+appr+(!done?chCard(o):'')+(done?pc+lk+cc+qc:lk&&c&&c.st==='sent'?lk+cc+qc:cc+qc+lk)+dos}
/* what each payment still waits for: the money received fills them in order */
function dlDue(d){const P=d.c.pays,R=((d.rc)||[]).filter(x=>!x.x),g=P.map(()=>0);let pool=0;R.forEach(x=>{const k=x.i,a=+x.a||0;if(k!=null&&P[k]){const p=Math.min(a,dlR(+P[k].a-g[k]));g[k]=dlR(g[k]+p);pool=dlR(pool+a-p)}else pool=dlR(pool+a)});
 return P.map((x,i)=>{const q=chqAt(d,i);if(pool>0&&!(q&&['held','ret'].includes(q.st))){const p=Math.min(pool,dlR(+x.a-g[i]));g[i]=dlR(g[i]+p);pool=dlR(pool-p)}return{...x,a:+x.a,d:x.d,left:dlR(+x.a-g[i]),q}})}
const dlAt=t=>{const d=new Date(+t);return `${d.toLocaleDateString('en-GB',{day:'2-digit',month:'2-digit',timeZone:'Asia/Dubai'})} ${d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Dubai'})}`};
const dlSvg=p=>`<svg viewBox="0 0 300 120" role="img" aria-label="توقيع الزبون">${(p||[]).map(q=>`<polyline points="${esc(q)}" fill="none" stroke="#111" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}</svg>`;

/* ---------- the contract: his text, word for word ---------- */
const dlParty=()=>({n:settings.lName,lic:settings.lLic,ph:settings.lPhone,ad:settings.lAddr});
function dlParts(f,total,P){const m=dlF(total);return[
 {h:'تمهيد',p:['فإنه ولما كان الطرف الثاني يرغب في تصنيع وتوريد أعمال أثاث مغربي، وحيث إن الطرف الأول مختص في هذا النوع من الأعمال، فقد اتفق الطرفان على ما يلي:']},
 {h:'البند الأول',p:['تعتبر المقدمة وموضوع العقد جزءًا لا يتجزأ من هذا العقد.']},
 {h:'البند الثاني',p:['يتعهد الطرف الأول بتوريد الأغراض حسب المتفق عليه في العقد.']},
 {h:'البند الثالث: قيمة العقد',p:['اتفق الطرفان على أن يقوم الطرف الأول بتصنيع وتوريد الأثاث طبقًا للأسعار التالية ذكرها، حسب ما هو موضح تفصيلًا في عرض السعر، بمبلغ إجمالي وقدره:'],b:`${m} درهم (فقط ${dlWords(total)} لا غير)`,q:['على أن يلتزم الطرف الثاني بتواريخ الدفع المذكورة في العقد، وفي حال تخلفه عن السداد في التواريخ المذكورة سلفًا يحق للطرف الأول اتخاذ كافة الإجراءات القانونية التي تضمن حقه.']},
 {h:'البند الرابع: الدفعات',p:[`تم الاتفاق بين الطرفين على أن تتم المحاسبة ودفع المبلغ على عدد ${P.length} دفعات حسب جدول التواريخ التالية ذكرها:`],t:P.map((x,i)=>[`الدفعة ${DL_ORD[i]}${x.dep?' (عربون)':x.h==='chq'?' (شيك)':''}`,`${dlF(x.a)} درهم`,dlPD(x),dlWords(x.a)])},
 {h:'البند الخامس: مدة الإنجاز',p:[`يتعهد الطرف الأول بإنجاز الأعمال وتسليمها خلال ${f.days} يوم عمل ابتداءً من ${P[0]&&P[0].h==='chq'?'تاريخ استلام الشيكات المذكورة':'تاريخ أول دفعة السابق ذكره'} في البند الرابع.`]},
 {h:'البند السادس: المواصفات',p:['نوع الإسفنج: اتفق الطرفان استخدام الإسفنج طبقًا للمواصفات التالية:'],b:[f.sptype,f.dens&&'الكثافة '+f.dens,f.w&&'عرض '+f.w,f.h&&'ارتفاع '+f.h].filter(Boolean).join(' · ')||'—',
  q:['نوع القماش والخياطة: اتفق الطرفان على استخدام القماش الذي تم اختياره وتم إرسال الصور عبر منصة واتساب وتمت الموافقة عليها.'+(f.fabric.trim()?' '+f.fabric.trim():''),'شكل وتصميم الخشب: اتفق الطرفان على التصميم حسب ما تم اختياره من النماذج المتوفرة بالمعرض والتي تم إرسال صورها عبر منصة واتساب وتمت الموافقة عليها.',...(f.notes.trim()?['ملاحظات: '+f.notes.trim()]:[]),
   'تنويه: تعتبر المحادثات بين الطرفين عبر منصة واتساب، والتي يوضح فيها الطرف الأول للطرف الثاني تفاصيل عن الأعمال المتفق عليها، جزءًا لا يتجزأ من العقد، حيث إنها توضح وتبين بوضوح ما تم ذكره بالعقد، إما عن طريق فيديوهات أو صور لما تم اختياره والموافقة عليه.']},
 {h:'البند السابع: الإقرارات',p:['أقر الطرفان بأنهما اطلعا ووافقا على بنود هذا العقد، وحُرر من نسختين بعد أن تم توقيعه من الطرفين.']},
 {h:'الشروط والأحكام',l:DL_TERMS.map(x=>x.replace('{storage}',f.storage).replace('{fine}',f.fine))}]}

/* ---------- the PDF (always in Arabic, whatever the language of the screen) ---------- */
/* the body of the offer and of the contract: used by their own papers and by «ملف التوثيق» */
const dlBkQ=q=>[...(q.hi?bPara(q.hi):[]),bGap(6),...oqTb(q)];
function dlBkC(c,pt){const B=[];B.push(...bPara(`إنه في تاريخ ${dlD(c.date)} وبعون من الله تعالى تم الاتفاق بين كل من:`),bGap(6),
   ...tblBlocks('',[.5,.5],['الطرف الأول','الطرف الثاني'],[[{t:[pt.n,'رخصة رقم '+pt.lic,'هاتف: '+pt.ph,'مقرها ب'+pt.ad].join('\n'),size:12},{t:[c.name,c.idn&&'رقم الهوية: '+c.idn,c.phone&&'هاتف: '+c.phone,c.email&&'الإيميل: '+c.email].filter(Boolean).join('\n'),size:12}]]),bGap(6));
   c.terms.forEach(x=>{B.push(bHead(x.h));(x.p||[]).forEach(t=>B.push(...bPara(t,{size:12})));if(x.b)B.push(...bPara(x.b,{b:true}));if(x.t)B.push(...tblBlocks('',[.2,.2,.18,.42],['الدفعة','المبلغ','التاريخ','كتابةً'],x.t.map(r=>[r[0],{t:r[1],b:true},r[2],{t:r[3],size:10.5}])),bGap(4));(x.q||[]).forEach(t=>B.push(...bPara(t,{size:12}),bGap(2)));
    (x.l||[]).forEach((t,i)=>B.push({group:true,items:[...bPara(`${i+1}. ${t}`,{size:11}),bGap(3)]}));B.push(bGap(6))});
   B.push({h:104,draw:(P,pg,y)=>{const m=PW/2;pText(P,pg,'الطرف الأول',XR-4,y-16,{size:12,bold:true,align:'r'});pText(P,pg,pt.n,XR-4,y-34,{size:11,align:'r'});pText(P,pg,'الطرف الثاني',m-10,y-16,{size:12,bold:true,align:'r'});pText(P,pg,c.sig?c.sig.n:c.name,m-10,y-34,{size:11,align:'r'});
    if(c.sig){const k=.45,x0=m-150,y0=y-40;c.sig.p.forEach(s=>{const a=s.split(' ').map(z=>z.split(',').map(Number));if(a.length===1)a.push([a[0][0]+.6,a[0][1]+.6]);for(let i=1;i<a.length;i++)pLine(pg,x0+a[i-1][0]*k,y0-a[i-1][1]*k,x0+a[i][0]*k,y0-a[i][1]*k,'#111111',1.2)});pText(P,pg,'وُقّع إلكترونيًا بتاريخ '+dlD(new Date(+c.sig.at).toLocaleDateString('en-CA',{timeZone:'Asia/Dubai'}))+' '+dlAt(c.sig.at).slice(-5),m-10,y-101,{size:9,color:PC.m,align:'r'})}else pLine(pg,m-150,y-80,m-10,y-80,PC.m,.6);pLine(pg,XR-144,y-80,XR-4,y-80,PC.m,.6)}});if(c.code)B.push(...bPara('رمز التحقق: '+c.code,{size:11,c:PC.m}));return B}
async function dlPdf(kind,q,c,o){if(kind==='q'){const l=prefs.lang;try{prefs.lang='ar';return await oqPaper({...q,trn:q.trn||settings.lTrn},{name:clName(o),ono:String(oNo(o)||'').replace(/[\u2066\u2069]/g,''),pt:dlParty(),logo:logoHero(),white:!!settings.logo})}finally{prefs.lang=l;PMIR=!isRTL(pdfLang())}}
 const L=prefs.lang,P=pdfNew(),pt=(c&&c.party&&c.party.n?c.party:dlParty()),B=[],cName=c?c.name:clName(o),no=c&&c.no||'';let bytes;
 try{prefs.lang='ar';PMIR=false;
  B.push(...dlBkC(c,pt));
  P.head={};P.h1=78;paginate(P,[{hd:{},blocks:B}]);
  const n=P.pages.length,ttl=kind==='q'?'عرض سعر':'عقد تصنيع وتوريد أثاث',sub=kind==='q'?[q.no&&'رقم '+q.no,oNo(o)&&'طلبية '+oNo(o).replace(/[\u2066\u2069]/g,''),'التاريخ: '+dlD(new Date(q.at||Date.now()).toLocaleDateString('en-CA',{timeZone:'Asia/Dubai'}))].filter(Boolean).join(' · '):no?'رقم العقد: '+no:'مسودة للمعاينة';
  P.pages.forEach((pg,k)=>{const sv=pg.ops,t=PH-PMG;pg.ops=[];if(!k){pText(P,pg,pt.n,XR,t-14,{size:13,bold:true,align:'r'});pText(P,pg,`رخصة رقم ${pt.lic} · هاتف ${pt.ph} · ${pt.ad}`,XR,t-30,{size:10,color:PC.m,align:'r'});pText(P,pg,ttl,PW/2,t-56,{size:19,bold:true,align:'c'});pText(P,pg,sub,PMG,t-14,{size:10.5,color:PC.m,align:'l'});pLine(pg,PMG,t-68,XR,t-68,PC.go,1.2)}
   pLine(pg,PMG,PMG+16,XR,PMG+16,PC.l,.6);pText(P,pg,`صفحة ${k+1} من ${n}`,PW/2,PMG+4,{size:9.5,color:PC.m,align:'c'});pText(P,pg,ttl+(no?' '+no:''),XR,PMG+4,{size:8.5,color:PC.m,align:'r'});pg.ops=pg.ops.concat(sv)});
  bytes=await pdfBytes(P,{title:ttl+' '+(no||cName)})}finally{prefs.lang=L;PMIR=!isRTL(pdfLang())}
 return{bytes,filename:`${kind==='q'?'عرض سعر':'عقد'} ${String(no||cName).replace(/[^\p{L}\p{N} _-]/gu,'').trim()}.pdf`}}
async function dlShow(kind,q,c,o){pvOpen({title:kind==='q'?'عرض السعر':'العقد'});try{const r=await dlPdf(kind,q,c,o);pvSet(r.bytes,r.filename)}catch(e){console.warn(e);pvClose();toast('تعذّر إنشاء الورقة')}}

/* ---------- checks, saving ---------- */
function dlCheckC(f,total){const P=dlPlan(f,total);if(!f.skip){if(!f.name.trim())return'اكتب الاسم الكامل للزبون';if(!(Number.isInteger(dlN(f.days))&&dlN(f.days)>0&&dlN(f.days)<1000))return'اكتب مدة الإنجاز بالأيام';if(isNaN(dlN(f.storage))||isNaN(dlN(f.fine)))return'الرسوم المتغيرة غير صحيحة'}
 if((f.pt==='B'||!f.pt&&+f.n>1)&&!(dlN(f.first)>0))return f.pt==='B'?'اكتب مبلغ العربون':'اكتب مبلغ الدفعة الأولى';if(P.some(x=>!(x.a>0)))return'الدفعة الأولى أكبر من المبلغ الإجمالي';if(P.some((x,i)=>i&&!x.w&&!P[i-1].w&&x.d<P[i-1].d))return'تواريخ الدفعات غير مرتبة';return''}
const dlCof=(f,total)=>{const P=dlPlan(f,total),g={...f,days:String(dlN(f.days)),storage:dlF(dlN(f.storage)),fine:dlF(dlN(f.fine))};return{name:f.name.trim(),idn:f.idn,phone:f.phone,email:f.email,days:String(dlN(f.days)),storage:String(dlN(f.storage)),fine:String(dlN(f.fine)),notes:f.notes,date:atToday(),sp:{sptype:f.sptype,dens:f.dens,w:f.w,h:f.h,fabric:f.fabric},pays:P,party:dlParty(),terms:dlParts(g,total,P)}};
const dlErr=e=>{const m=(e&&e.message)||'';return /\back\b/.test(m)?'بانتظار رسالة الزبون عبر واتساب. اضغط «وصلتني» أولاً':/^offline$|fetch|network/i.test(m)?'يحتاج اتصالاً بالإنترنت':/step/.test(m)?'تغيّرت المرحلة. راجع الصفحة ثم أعد المحاولة':/\binfo\b/.test(m)?'تأكد من معلومات الزبون أولاً':/much/.test(m)?'المبلغ أكبر من الباقي على الزبون':/pays/.test(m)?'مجموع الدفعات لا يساوي الإجمالي':/dates/.test(m)?'التاريخ غير صحيح':/trn/.test(m)?'أضف الرقم الضريبي في الإعدادات أولاً':/paid/.test(m)?'توجد دفعة مسجلة. ألغِها أولاً':/not_found/.test(m)?'لم تصل الطلبية إلى الخادم بعد. حاول بعد لحظات':/forbidden/.test(m)?'هذا الإجراء للمدير فقط':'تعذّر الحفظ. حاول مرة أخرى'};
async function dlSet(act,p){if(DLV.busy)return null;DLV.busy=true;DLV.err='';render(true);const oid=DLV.oid,k=act+JSON.stringify(p);if(!dlSet.k||dlSet.k!==k){dlSet.k=k;dlSet.e='d'+Date.now().toString(36)+rid(10)}
 try{const r=await crRpc('deal_set',{p_order:oid,p_act:act,p:p||{},p_eid:dlSet.e});dlSet.k=null;dlPut(r.deal);return r.deal}catch(e){console.warn(e);DLV.err=dlErr(e);toast(DLV.err);return null}finally{DLV.busy=false}}
/* the link is made with the first offer sent */
async function dlLink(oid){if(CL[oid]&&CL[oid].token)return;try{const r=await crRpc('admin_client_link',{p_order:oid});CL[oid]={token:r.token,opens:r.opens||0,last_open:r.last_open||null}}catch(e){console.warn(e)}}
async function dlSave(k){const f=DLV.f,o=orders.find(x=>x.id===DLV.oid),oid=DLV.oid;if(!f||!o)return;let e,d;
 if(k[0]==='q'){oqOld(f);e=dlCheckQ(f)||(k==='q1'&&dzPend(o)?'الزبون لم يوافق على التصميم بعد. اضغط «حفظ دون إرسال»، وأرسله بعد موافقته':'');if(!e){if(k==='q1'&&!(await askDlg({title:'إرسال العرض للزبون؟',msg:`الإجمالي ${dlF(dlSum(f).t)} درهم. يظهر العرض في صفحته، ثم ترسل له الرابط بواتساب.`,ok:'إرسال'})))return;d=await dlSet('offer',oqPay(f,o,k==='q1'))}}
 else if(k==='p'){const a=dlN(f.a);e=!(a>0)?'اكتب المبلغ المستلم':a>dlR(dealOf(oid).q.total-dlGot(dealOf(oid))+dlFines(dealOf(oid)))?'المبلغ أكبر من الباقي على الزبون':!f.d||f.d>atToday()?'التاريخ غير صحيح':!f.how?'اختر طريقة الدفع':'';if(!e){const was=dlPhase(dealOf(oid));d=await dlSet('pay',{a:String(a),d:f.d,how:f.how,note:f.note,...(f.pf?{pf:f.pf}:{}),...(f.chq?{chq:f.chq}:{})});if(d)toast(was==='pay'&&dlPhase(d)==='open'?'سُجّلت الدفعة. صفحة الزبون مفتوحة كاملة':'سُجّلت الدفعة')}}
 else{const T=+dealOf(oid).q.total;e=dlCheckC(f,T)||(k==='c1'&&(dzPend(o)||dzNew(o))?'تغيّر التصميم. يوافق عليه الزبون أولاً، ثم ترسل له عرضاً جديداً':'')||(k==='c1'&&(choMiss(o).length||chApx(o).length)?'حدّد نهائياً قبل العقد: '+[...choMiss(o),...chApx(o)].map(x=>x[1]).join('، '):'');if(!e){const C=dlCof(f,T),P=C.pays.map(x=>({...x,a:String(x.a)}));
  {if(k==='c1'&&!(await askDlg({title:'إرسال العقد للتوقيع؟',msg:'راجعه في «معاينة» أولاً. بعد توقيع الزبون لا يتغير العقد.',ok:'إرسال'})))return;d=await dlSet('contract',{...C,pays:P,send:k==='c1'})}}}
 if(e){DLV.err=e;render(true);toast(e);return}if(!d){render(true);return}
 dlDrop();if(k==='q1'||k==='c1')await dlLink(oid);if(view==='deal'){render(true);window.scrollTo(0,0)}if(k!=='p')toast(k==='q1'?'العرض في صفحة الزبون. أرسل له الرابط بواتساب':k==='c1'?'العقد في صفحة الزبون. أخبره بواتساب':'تم الحفظ')}

/* the design was agreed again after the offer: a contract sent or signed is cancelled (kept in the record), and the offer is written again with today's figures */
async function dlAgain(oid){const o=orders.find(x=>x.id===oid),d=dealOf(oid);if(!o||!d||!dzNew(o))return;DLV.oid=oid;
 if(d.c&&['sent','signed','skip'].includes(d.c.st)){if(!(await askDlg({title:'عرض سعر جديد؟',msg:'تغيّر التصميم بعد العقد. يُلغى العقد القديم ويبقى محفوظاً، ثم يوافق الزبون على السعر ويوقّع عقداً جديداً.',ok:'متابعة'})))return;if(!(await dlSet('cvoid',{why:'تغيّر التصميم بعد العقد'})))return}
 dlGo(oid);DLV.f=oqUpd(o);dlKeep();render(true);window.scrollTo(0,0)}
window.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-dlopen],[data-dlback],[data-dled],[data-dlcancel],[data-dladd],[data-dlgo],[data-dlpv],[data-dlpdf],[data-dlvoid],[data-dlunpay],[data-dlforce],[data-dlre2],[data-dlhow],[data-dllink],[data-dlvat],[data-dl3],[data-dllost],[data-dlre]');
 if(!b||!b.closest('#app')||!CANW())return;const d=b.dataset;e.stopPropagation();
 if(d.dlopen){DT.menu=false;dlGo(d.dlopen);if(d.dlnext&&!DLV.f){const n=document.querySelector(`#app .btn[data-dled="${d.dlnext}"]`);if(n)n.click()}return}
 if(d.dlre2){dlAgain(d.dlre2);return}
 const o=orders.find(x=>x.id===DLV.oid),D=dealOf(DLV.oid),f=DLV.f;if(!o)return;
 if(d.dlback!=null){curOrder=DLV.oid;view='order';render();return}
 if(d.dlvat!=null){f.vat=b.checked;dlKeep();render(true);return}
 e.preventDefault();
 if(d.dled){if(d.dled==='c'&&D.c&&D.c.st==='sent'&&!(await askDlg({title:'تعديل العقد المرسل؟',msg:'يبقى العقد الحالي في صفحة الزبون إلى أن ترسل المعدّل.',ok:'تعديل'})))return;
  if(d.dled==='q')await vsClaim(o);const nx=D&&D.c&&D.c.pays?dlDue(D).find(x=>x.left>0&&x.h!=='chq')||dlDue(D).find(x=>x.left>0):null;DLV.err='';DLV.f=d.dled==='q'?dlNewQ(o):d.dled==='h'?chqNew(o):d.dled==='c'?dlNewC(o):pfWait(D)?{k:'p',a:String(D.pf.a),d:pfDay(D.pf.at),how:D.pf.how,note:'',pf:D.pf.id}:{k:'p',a:nx?String(nx.left):'',d:atToday(),how:'',note:''};render(true);window.scrollTo(0,0);return}
 if(d.dlcancel!=null){dlDrop();render(true);window.scrollTo(0,0);return}
 if(d.dladd!=null){oqSheet(null);return}
 if(d.dlhow){f.how=d.dlhow;render(true);return}
 if(d.dlgo){dlSave(d.dlgo);return}
 if(d.dlpv){const T=d.dlpv==='c'?+D.q.total:0,er=d.dlpv==='q'?dlCheckQ(f):dlCheckC(f,T);if(er){DLV.err=er;render(true);toast(er);return}dlShow(d.dlpv,d.dlpv==='q'?dlQof(f):D.q,d.dlpv==='c'?{...dlCof(f,T),no:D.c&&D.c.no}:null,o);return}
 if(d.dlpdf){dlShow(d.dlpdf,D.q,d.dlpdf==='c'?D.c:null,o);return}
 if(d.dllink!=null){await dlLink(DLV.oid);render(true);return}
 if(d.dlvoid!=null){const w=await askDlg({title:D.c.st==='skip'?'إلغاء خطة الدفعات؟':'إلغاء العقد؟',msg:'يبقى محفوظاً في السجل، ويمكنك تعديل العرض أو تحضير عقد جديد. اكتب السبب:',input:'text',ok:'إلغاء العقد',cancel:'رجوع',danger:true});if(w==null)return;if(!w.trim()){toast('اكتب السبب');return}await dlSet('cvoid',{why:w});render(true);return}
 if(d.dlunpay){const w=await askDlg({title:'إلغاء هذه الدفعة؟',msg:'تبقى ظاهرة عندك كملغاة، ولا تُحسب. اكتب السبب:',input:'text',ok:'إلغاء الدفعة',cancel:'رجوع',danger:true});if(w==null)return;if(!w.trim()){toast('اكتب السبب');return}await dlSet('unpay',{id:d.dlunpay,why:w});render(true);return}
 if(d.dl3!=null){await dlSet('d3',{on:D.d3===false});render(true);return}
 if(d.dllost!=null){const y=await dlWhy();if(!y)return;if(await dlSet('lost',{why:y})){dlDrop();arcSet(DLV.oid,true);toast('أُرشفت الطلبية')}render(true);return}
 if(d.dlre!=null){if(await dlSet('back',{})){arcSet(DLV.oid,false);toast('أُعيد فتح الطلبية')}render(true);return}
 if(d.dlforce!=null&&D.force){await dlSet('open',{on:false});render(true)}},true);
document.addEventListener('input',e=>{const t=e.target,d=t.dataset||{},f=DLV.f;if(view!=='deal'||!f)return;if(DLV.err){DLV.err='';const x=document.querySelector('.dlc .crerr');if(x)x.textContent=''}
 if(d.dlf){f[d.dlf]=t.value;if(d.dlf==='em')f.sh=oqV(oqPr().em[t.value]);dlKeep();if(f.k==='q'){if(d.dlf==='dv')oqAgr(f);dlKeep();if(d.dlf==='em'){render(true);return}oqLive(f);return}if(d.dlf==='n'){render(true);return}if(d.dlf==='first'){const x=document.querySelector('[data-dlpays]');if(x)x.innerHTML=dlPaysHtml(f,+dealOf(DLV.oid).q.total)}return}
 if(d.dld!=null&&t.value){f.D=dlPlan(f,1).map(x=>x.d);f.D[+d.dld]=t.value;dlKeep()}});
/* why there was no agreement: one press */
function dlWhy(){return new Promise(res=>{const el=$('#v6dlg');el.innerHTML=`<div class="v6box" role="alertdialog" aria-modal="true" aria-labelledby="dwt"><h3 id="dwt">لم يتم الاتفاق: ما السبب؟</h3><p>تُؤرشف الطلبية، ويمكنك إعادة فتحها إذا رجع الزبون.</p><div style="display:grid;gap:8px">${['السعر','وجد غيرنا','أجّل المشروع','سبب آخر'].map(x=>`<button class="btn" data-dw="${x}">${x}</button>`).join('')}<button class="btn" data-dw="">رجوع</button></div></div>`;el.hidden=false;const h=e=>{const b=e.target.closest('[data-dw]');if(!b)return;e.stopPropagation();el.removeEventListener('click',h,true);el.hidden=true;res(b.dataset.dw||null)};el.addEventListener('click',h,true)})}
/* the settings row «العقود والدفعات» */
function dlSetHtml(dis){return `<p class="note">تظهر في عرض السعر والعقد وصفحة الزبون.</p>${[['lName','اسم الشركة القانوني'],['lLic','رقم الرخصة','dir="ltr"'],['lPhone','الهاتف','dir="ltr" inputmode="tel"'],['lAddr','المقر'],['lTrn','الرقم الضريبي TRN (اختياري، 15 رقماً)','dir="ltr" inputmode="numeric" maxlength="15"'],['lDays','مدة صلاحية العرض (أيام)','dir="ltr" inputmode="numeric"'],['lStorage','رسوم التخزين اليومية (درهم)','dir="ltr" inputmode="decimal"'],['lFine','غرامة رجوع الشيك (درهم)','dir="ltr" inputmode="decimal"']].map(([k,t,a])=>`<label class="lbl" for="cs_${k}">${t}</label><input id="cs_${k}" data-cset="${k}" value="${esc(settings[k]||'')}" ${a||''} ${dis}>`).join('')}<label class="lbl" for="cs_lHi">مقدمة أو تحية عرض السعر (اختياري)</label><textarea id="cs_lHi" data-cset="lHi" rows="3" maxlength="1000" ${dis}>${esc(settings.lHi||'')}</textarea><p class="note">تُكتب هنا مرة واحدة وتظهر في أعلى كل عرض سعر جديد. اتركها فارغة إن لم تردها. مدة الصلاحية تُحسب من يوم إرسال العرض.</p><p class="note">اترك الرقم الضريبي فارغاً إذا لم تكن الشركة مسجلة. عندها لا تظهر الضريبة في أي مكان.</p>`}
