/* =====================================================================
   23/12 (asked) — the price offer, the contract and the payments of an order, sent to the client's own page.
   The client's page: the offer only → agreed, the contract → signed, the first payment → received, everything.
   Agreed on WhatsApp: the offer is still sent through the app, then «اتفقنا عبر واتساب»; the contract can be left out.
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
/* the same steps as deal_phase on the server */
function dlPhase(d){if(!d)return'';if(d.lost)return'closed';if(d.force)return'open';const c=d.c||{},q=d.q||{};if(c.st==='signed'||c.st==='skip')return dlGot(d)>0&&dlGot(d)>=+((c.pays||[])[0]||{}).a?'open':'pay';return c.st==='sent'?'contract':q.st==='ok'?'agreed':q.st==='sent'||q.st==='no'?'offer':'none'}
const DL_PH={closed:'لم يتم الاتفاق','':'لا يوجد عرض بعد',none:'العرض لم يُرسل بعد',offer:'بانتظار رد الزبون على العرض',agreed:'اتفقتما. حضّر العقد',contract:'بانتظار توقيع الزبون',pay:'بانتظار الدفعة الأولى',open:'صفحة الزبون كاملة'};
function dlSub(o){const d=dealOf(o.id),q=d&&d.q,r=dlRem(d);if(r)return r.late?'دفعة متأخرة':r.n===0?'اليوم موعد دفعة':'دفعة بعد '+(r.n===1?'يوم':'يومين');return q&&q.chg&&q.st==='sent'?'الزبون يريد تعديل العرض':q&&q.st==='no'?'الزبون يريد تعديل العرض':DL_PH[dlPhase(d)]}

/* ---------- the button in the order's page ---------- */
function dlBtn(o){if(!CANW()||o.status==='canceled'&&!dealOf(o.id))return'';const d=dealOf(o.id),c=d&&d.c;
 return `<button class="dlbtn" data-dlopen="${esc(o.id)}"><i data-lucide="file-text"></i><span class="grow"><b>عرض السعر والعقد</b><small>${dlSub(o)}</small></span>${d&&c&&(c.st==='signed'||c.st==='skip')?`<span class="dlq">${dlF(dlGot(d))} / ${dlF(d.q.total)}</span>`:''}<i data-lucide="chevron-left"></i></button>`}

/* 25/12 (his choices on the models): the order's page shows the whole way, the same seven steps as the client's page, and under it ONE green button: what he
   has to do now (offer → contract → first payment → approve). While the client is awaited: a sentence and a WhatsApp reminder. Once confirmed nothing is shown but a late
   payment; the offer, the contract and the payments are in ⋮ */
const DL_STEPS=['أخذ القياس','التصميم','عرض السعر','مؤكدة','قيد التنفيذ','جاهزة','مُسلّمة'];
const dlK=o=>{const s=o.stage,p=dlPhase(dealOf(o.id));return o.status==='saved'&&s==='done'?7:o.status==='saved'&&s==='ready'?5:o.status==='saved'&&(s==='work'||s==='paused')?4:p==='open'?3:p?2:VISITS.some(v=>v.oid===o.id&&vsLive(v))?0:1};
/* what comes next: {a: the button, go: the form it opens, ed: approve the order} or {w: whom we wait for, m: the reminder}; l = what is wrong */
function dlNext(o){const d=dealOf(o.id),q=d&&d.q,c=d&&d.c,p=dlPhase(d),k=dlK(o);if(!d)return k>=4||oArc(o)?null:{a:'إعداد عرض السعر',go:'q'};
 if(p==='none')return{a:'متابعة عرض السعر وإرساله'};
 if(p==='offer')return q.st==='no'||q.chg?{l:'الزبون يريد تعديل العرض',a:'رؤية طلبه وتعديل العرض'}:{w:'بانتظار رد الزبون على العرض',m:'هل اطلعت على عرض السعر؟ نحن جاهزون لأي سؤال:'};
 if(p==='agreed')return c&&c.st==='draft'?{a:'متابعة العقد وإرساله'}:{a:'تحضير العقد',go:'c'};
 if(p==='contract')return{w:'بانتظار توقيع الزبون على العقد',m:'العقد بانتظار توقيعك. يمكنك الاطلاع عليه وتوقيعه من هنا:'};
 if(p==='pay'){const R=dlRem(d);return{a:'تسجيل الدفعة الأولى',go:'p',...(R?{pr:1,due:!R.late,l:R.late?`الدفعة الأولى متأخرة منذ ${dlD(R.d)}`:R.n===0?'اليوم موعد الدفعة الأولى':`الدفعة الأولى يوم ${dlD(R.d)}`}:{})}}
 const R=dlRem(d);if(R&&R.late)return{pr:1,l:`الدفعة ${DL_ORD[R.i]} متأخرة منذ ${dlD(R.d)}`,a:`تسجيل الدفعة ${DL_ORD[R.i]}`,go:'p'};
 return p==='open'&&isDraft(o)?{a:'مراجعة الطلبية واعتمادها',ed:1}:null}
/* the reminder: the link of his page in WhatsApp; nothing without a link or a phone («إخبار الزبون» then says what is missing) */
function dlNudge(o,x){const L=CL[o.id];if(L===undefined){clLoad(o.id);return''}const c=dtClient(o),ph=waNum((c&&c.phone)||o.client.phone||''),t=ctCur(o);if(!L||!L.token||ph.length<8||!t)return'';const told=ctRow(o.id,t.s);
 if(t.k==='payrem'&&ctSub(o.id))return ctNeed(o)?`<button class="btn" data-ctpush="${esc(t.s)}" data-cto="${esc(o.id)}"><i data-lucide="bell-ring"></i>تذكير</button>`:'';
 return `<a class="btn" data-ctwa="${t.k}" data-cts="${esc(t.s)}" data-dlwa data-cto="${esc(o.id)}" target="_blank" rel="noopener" href="https://wa.me/${ph}?text=${encodeURIComponent(`السلام عليكم ${clName(o)}، ${told&&x.m?x.m:t.m}\n${clUrl(L.token)}`)}"><i data-lucide="send"></i>${told?'تذكير':'إخباره'}</a>`}
const dlPaid=o=>{const d=dealOf(o.id),c=d&&d.c;return c&&(c.st==='signed'||c.st==='skip')?`${dlF(dlGot(d))} من ${dlF(d.q.total)}`:''};
function dlBar(o){if(!CANW()||o.status==='canceled')return'';const d=dealOf(o.id);if(d&&d.lost)return dlBtn(o);const k=dlK(o),x=dlNext(o),nd=x&&(x.w||x.pr)?dlNudge(o,x):'',t=x&&x.w?ctCur(o):null,rw=t&&ctRow(o.id,t.s);
 return `<section class="osg" aria-label="مراحل الطلبية"><ol class="osr">${DL_STEPS.map((n,i)=>{const m=i<k?'✓':i+1;return `<li class="${i<k?'ok':i===k?'cur':''}"${i===k?' aria-current="step"':''}>${i===2&&d?`<button data-dlopen="${esc(o.id)}" aria-label="فتح عرض السعر والعقد">${m}</button>`:`<i>${m}</i>`}${n}</li>`}).join('')}</ol>
 ${x&&x.l?`<div class="oslate${x.due?' due':''}"><span>${x.l}</span>${x.pr?nd:''}</div>`:''}${x&&x.a?`<button class="btn main dlwide osgo" ${x.ed?`data-editorder="${esc(o.id)}"`:`data-dlopen="${esc(o.id)}"${x.go?` data-dlnext="${x.go}"`:''}`}><i data-lucide="${x.go==='p'?'circle-plus':x.ed?'clipboard-check':'file-text'}"></i>${x.a}</button>`:''}
 ${x&&x.w?`<div class="oswait"><button data-dlopen="${esc(o.id)}"><b>${t&&t.nudge?t.t.replace(/\.$/,''):x.w}</b>${rw?`<small>${ctLine(rw)}</small>`:''}</button>${nd}</div>`:''}</section>`}
/* the bar already tells him about the offer or the contract sent: no second card for it */
const dlTells=o=>{const x=dlNext(o);const t=ctCur(o);return !!(x&&(x.w||x.pr&&t&&t.k==='payrem')&&CL[o.id]&&CL[o.id].token&&waNum((dtClient(o)||{}).phone||o.client.phone||'').length>7)};

/* ---------- the forms ---------- */
const dlKey=()=>'asalat-dlf-'+DLV.oid,dlKeep=()=>store(dlKey(),DLV.f),dlDrop=()=>{DLV.f=null;DLV.err='';try{localStorage.removeItem(dlKey())}catch(e){}};
function dlNewQ(o){const q=(dealOf(o.id)||{}).q;return{k:'q',L:q?q.lines.map(x=>({d:x.d,q:String(x.q),p:String(x.p)})):o.items.filter(it=>itStage(o,it)!=='canceled').map(it=>({d:itemTitle(it)+(it.room&&!itemTitle(it).includes(it.room)?' - '+it.room:''),q:String(qtyOf(it)),p:''})).concat(o.items.length?[]:[{d:'',q:'1',p:''}]),
  vat:!!(q&&q.vat),until:q&&q.until>=atToday()?q.until:atAdd(atToday(),Math.max(1,+settings.lDays||15)),note:q?q.note:''}}
function dlNewC(o){const d=dealOf(o.id),c=d.c||{},cl=dtClient(o)||{},s=o.items.find(it=>it.type==='salon')||{},sp=c.sp||{},pays=c.pays||[];
 return{k:'c',skip:false,name:c.name||String(cl.name||o.client.name||'').trim(),idn:c.idn!=null?c.idn:String((typeof cidOf==='function'&&o.clientId?cidOf(o.clientId).num:'')||''),phone:c.phone!=null?c.phone:cl.phone||o.client.phone||'',email:c.email!=null?c.email:cl.email||'',
  days:c.days?String(c.days):'',n:pays.length||4,first:pays.length?String(pays[0].a):'',D:pays.map(x=>x.d),sptype:sp.sptype||'',dens:sp.dens||'',w:sp.w||String(s.depth||''),h:sp.h||String(s.height||''),fabric:sp.fabric||['fab','cur'].map(k=>chNeed(o).some(x=>x[0]===k)&&choOf(o,k).s!=='n'?choOf(o,k).v:'').filter(Boolean).join('، '),notes:c.notes||['wood','corn','arm'].filter(k=>chNeed(o).some(x=>x[0]===k)&&choOf(o,k).s).map(k=>CHK.find(x=>x[0]===k)[1]+': '+(choOf(o,k).s==='n'?'بدون':choOf(o,k).v)).join('. '),storage:String(c.storage!=null?c.storage:settings.lStorage),fine:String(c.fine!=null?c.fine:settings.lFine)}}
/* first amount + equal rest, one month apart (the manager's own way); the last one takes the remainder */
function dlPlan(f,total){const n=+f.n,a=n>1?dlN(f.first):total,rest=dlR(total-a),e=n>1?Math.floor(rest*100/(n-1))/100:0;
 return Array.from({length:n},(_,i)=>({a:i===0?a:i===n-1?dlR(rest-e*(n-2)):e,d:(f.D||[])[i]||dlMon(atToday(),i)}))}
/* the visit's fee, already paid, is taken off (the server counts it again) */
const dlFee=oid=>VISITS.filter(v=>v.oid===oid&&vsPaid(v)).reduce((t,v)=>t+(+v.fee||0),0);
/* the payment to remind of: from two days before its date */
function dlRem(d){if(!d||d.lost||!d.c||!['signed','skip'].includes(d.c.st))return null;const i=dlDue(d).findIndex(x=>x.left>0);if(i<0)return null;const x=dlDue(d)[i],n=atDiff(x.d,atToday());return n>2?null:{i,n,late:n<0,a:x.left,d:x.d}}
function dlSum(f){const s=dlR(f.L.reduce((t,x)=>t+dlR((dlN(x.q)||0)*(dlN(x.p)||0)),0)),v=f.vat&&settings.lTrn?dlR(s*.05):0;const w=dlFee(DLV.oid);return{s,v,w,t:dlR(s+v-w)}}
const dlIn=(k,l,v,o={})=>`<label class="lbl" for="dl_${k}">${l}</label>${o.area?`<textarea id="dl_${k}" data-dlf="${k}" rows="2" maxlength="1000">${esc(v)}</textarea>`:`<input id="dl_${k}" data-dlf="${k}" value="${esc(v)}" ${o.a||'autocomplete="off"'}>`}`;
const DL_NUM='inputmode="decimal" dir="ltr" autocomplete="off"';
function dlFormQ(){const f=DLV.f,S=dlSum(f);return `<section class="card dlc"><h3>عرض السعر</h3>
 ${f.L.map((x,i)=>`<div class="dll"><div class="dll1"><input data-dll="${i}:d" value="${esc(x.d)}" placeholder="المنتج أو الخدمة" aria-label="الوصف ${i+1}" maxlength="200">${f.L.length>1?`<button class="dlx" data-dlrm="${i}" aria-label="حذف السطر ${i+1}"><i data-lucide="trash-2"></i></button>`:''}</div>
  <div class="grid2"><label><span class="lbl">العدد</span><input data-dll="${i}:q" value="${esc(x.q)}" ${DL_NUM}></label><label><span class="lbl">سعر الوحدة (درهم)</span><input data-dll="${i}:p" value="${esc(x.p)}" ${DL_NUM}></label></div></div>`).join('')}
 <button class="btn" style="width:100%" data-dladd><i data-lucide="circle-plus"></i>إضافة سطر</button>
 ${settings.lTrn?`<label class="aopt"><input type="checkbox" data-dlvat ${f.vat?'checked':''}><span><b>إضافة ضريبة القيمة المضافة 5%</b></span></label>`:''}
 <div class="dltot" data-dltot>${dlTot(S)}</div>
 ${dlIn('until','العرض صالح حتى',f.until,{a:`type="date" min="${atToday()}"`})}${dlIn('note','ملاحظة تظهر للزبون (اختياري)',f.note,{area:1})}
 <p class="crerr" aria-live="polite">${esc(DLV.err)}</p>
 <div class="grid2"><button class="btn" data-dlpv="q"><i data-lucide="eye"></i>معاينة</button><button class="btn" data-dlgo="q0" ${DLV.busy?'disabled':''}>حفظ دون إرسال</button></div>
 <button class="btn main dlwide" data-dlgo="q1" ${DLV.busy?'disabled':''}><i data-lucide="send"></i>إرسال العرض للزبون</button><button class="btn dlwide" data-dlcancel>إلغاء</button></section>`}
const dlTot=S=>`${S.w&&!S.v?`<div><span>المجموع</span><b>${dlDh(S.s)}</b></div>`:''}${S.v?`<div><span>المجموع</span><b>${dlDh(S.s)}</b></div><div><span>الضريبة 5%</span><b>${dlDh(S.v)}</b></div>`:''}${S.w?`<div><span>رسوم الزيارة المدفوعة</span><b>- ${dlDh(S.w)}</b></div>`:''}<div class="big"><span>الإجمالي</span><b>${dlDh(S.t)}</b></div>`;
function dlPaysHtml(f,total){const P=dlPlan(f,total),bad=!(P[0].a>0)||P.some(x=>!(x.a>0));return `${bad?'<p class="note">اكتب مبلغ الدفعة الأولى، ويُقسَّم الباقي بالتساوي.</p>':''}${P.map((x,i)=>`<div class="dlp"><span>الدفعة ${DL_ORD[i]}</span><b>${x.a>0?dlF(x.a):'—'}</b><input type="date" data-dld="${i}" value="${x.d}" aria-label="تاريخ الدفعة ${DL_ORD[i]}"></div>`).join('')}`}
function dlFormC(o){const f=DLV.f,T=+dealOf(o.id).q.total;return `<section class="card dlc"><h3>العقد</h3>
 <div class="segc" role="group"><button data-dlskip="0" aria-pressed="${!f.skip}">عقد يوقّعه الزبون</button><button data-dlskip="1" aria-pressed="${f.skip}">بدون عقد</button></div>
 ${f.skip?'<p class="note">يرى الزبون الدفعات مباشرة، دون عقد ولا توقيع.</p>':`<h4>الزبون</h4>${dlIn('name','الاسم الكامل',f.name)}${dlIn('idn','رقم الهوية (اختياري)',f.idn,{a:'dir="ltr" autocomplete="off"'})}<div class="grid2"><div>${dlIn('phone','الهاتف',f.phone,{a:'dir="ltr" inputmode="tel" autocomplete="off"'})}</div><div>${dlIn('email','الإيميل (اختياري)',f.email,{a:'dir="ltr" inputmode="email" autocomplete="off"'})}</div></div>
 ${dlIn('days','مدة الإنجاز (أيام عمل)',f.days,{a:DL_NUM})}`}
 <h4>الدفعات · <span>${dlDh(T)}</span></h4><div class="grid2"><div><label class="lbl" for="dl_n">عدد الدفعات</label><select id="dl_n" data-dlf="n">${DL_ORD.map((_,i)=>`<option${+f.n===i+1?' selected':''}>${i+1}</option>`).join('')}</select></div>${+f.n>1?`<div>${dlIn('first','الدفعة الأولى (درهم)',f.first,{a:DL_NUM})}</div>`:''}</div>
 <div data-dlpays>${dlPaysHtml(f,T)}</div>
 ${f.skip?'':`<h4>المواصفات</h4><div class="grid2"><div>${dlIn('sptype','نوع الإسفنج',f.sptype)}</div><div>${dlIn('dens','الكثافة',f.dens,{a:'dir="ltr" autocomplete="off"'})}</div><div>${dlIn('w','العرض',f.w,{a:DL_NUM})}</div><div>${dlIn('h','الارتفاع',f.h,{a:DL_NUM})}</div></div>${dlIn('fabric','القماش والخياطة (اختياري)',f.fabric,{area:1})}${dlIn('notes','ملاحظات (اختياري)',f.notes,{area:1})}
 <h4>رسوم متغيرة (درهم)</h4><div class="grid2"><div>${dlIn('storage','التخزين عن كل يوم',f.storage,{a:DL_NUM})}</div><div>${dlIn('fine','رجوع الشيك',f.fine,{a:DL_NUM})}</div></div>`}
 <p class="crerr" aria-live="polite">${esc(DLV.err)}</p>
 ${f.skip?`<button class="btn main dlwide" data-dlgo="skip" ${DLV.busy?'disabled':''}><i data-lucide="check"></i>حفظ الدفعات</button>`:`<div class="grid2"><button class="btn" data-dlpv="c"><i data-lucide="eye"></i>معاينة</button><button class="btn" data-dlgo="c0" ${DLV.busy?'disabled':''}>حفظ دون إرسال</button></div><button class="btn main dlwide" data-dlgo="c1" ${DLV.busy?'disabled':''}><i data-lucide="send"></i>إرسال العقد للتوقيع</button>`}<button class="btn dlwide" data-dlcancel>إلغاء</button></section>`}
function dlFormP(o){const f=DLV.f,d=dealOf(o.id),left=dlR(d.q.total-dlGot(d));return `<section class="card dlc"><h3>تسجيل دفعة</h3><p class="note">الباقي على الزبون: ${dlDh(left)}</p>${dlIn('a','المبلغ المستلم (درهم)',f.a,{a:DL_NUM})}${dlIn('d','تاريخ الاستلام',f.d,{a:`type="date" max="${atToday()}"`})}
 <span class="lbl">طريقة الدفع</span><div class="segc dlhow" role="group">${Object.entries(DL_HOW).map(([k,t])=>`<button data-dlhow="${k}" aria-pressed="${f.how===k}">${t}</button>`).join('')}</div>${dlIn('note','ملاحظة لك فقط (اختياري)',f.note)}
 <p class="crerr" aria-live="polite">${esc(DLV.err)}</p><button class="btn main dlwide" data-dlgo="p" ${DLV.busy?'disabled':''}><i data-lucide="check"></i>حفظ الدفعة</button><button class="btn dlwide" data-dlcancel>إلغاء</button></section>`}

/* ---------- the page ---------- */
function dlGo(oid){DLV.oid=oid;DLV.err='';DLV.busy=false;DLV.f=null;const s=load(dlKey(),null),d=dealOf(oid),q=d&&d.q,c=d&&d.c;
 if(s&&s.k==='q'&&!(c&&['sent','signed','skip'].includes(c.st)))DLV.f=s;else if(s&&s.k==='c'&&q&&q.st==='ok'&&!(c&&['signed','skip'].includes(c.st)))DLV.f=s;
 view='deal';render();window.scrollTo(0,0)}
function vDeal(){const o=orders.find(x=>x.id===DLV.oid);if(!o||!CANW())return `${back('orders','الطلبيات')}<div class="empty">الطلبية غير موجودة.</div>`;
 const d=dealOf(o.id),q=d&&d.q,c=d&&d.c,ph=dlPhase(d),f=DLV.f,cx=o.status==='canceled',i=ph==='open'?3:ph==='pay'?2:ph==='contract'||ph==='agreed'?1:0,L=CL[o.id];if(q&&q.st!=='draft'&&L===undefined)clLoad(o.id);
 const head=`<div class="srow"><button class="nav prev" data-dlback><i data-lucide="chevron-right"></i>الطلبية</button></div><h2 class="dlh">عرض السعر والعقد</h2><p class="note" style="margin:0">${oNo(o)?oNo(o)+' · ':''}${esc(dn(o.client))}</p>
 <ol class="dlst">${['العرض','العقد','الدفعة الأولى','الصفحة كاملة'].map((t,k)=>`<li class="${k<i||ph==='open'?'on':k===i?'cur':''}"><i></i>${t}</li>`).join('')}</ol>`;
 if(f&&f.k==='q')return head+chCard(o)+dlFormQ();if(f&&f.k==='c'&&q)return head+chCard(o)+dlFormC(o);if(f&&f.k==='p'&&c)return head+dlFormP(o);
 if(d&&d.lost)return head+`<section class="card dlc"><h3>لم يتم الاتفاق</h3><p class="atwhy"><span>السبب: </span><b translate="no">${esc(d.lost.why)}</b></p><p class="note">${dtDay(d.lost.at)} · المقاسات والاختيارات والأسعار محفوظة.</p><button class="btn main dlwide" data-dlre><i data-lucide="rotate-ccw"></i>رجع الزبون: إعادة فتح الطلبية</button></section>`;
 if(!d)return head+chCard(o)+`<section class="card dlc"><p style="margin:0 0 12px">اكتب الأسعار، ثم أرسل العرض. تفتح للزبون صفحة فيها العرض فقط.</p><button class="btn main dlwide" data-dled="q"><i data-lucide="file-text"></i>إنشاء عرض السعر</button></section>`;
 const sent=q.st!=='draft',chip=(t,k)=>`<span class="stc ${k}">${t}</span>`,late=q.st==='sent'&&q.until<atToday();
 const qc=`<section class="card dlc"><div class="dlhd"><h3>عرض السعر</h3>${q.st==='draft'?chip('لم يُرسل','cx'):q.st==='sent'?late?chip('انتهت صلاحيته','late'):chip(q.chg?'يريد تعديلاً':'أُرسل','hot'):q.st==='ok'?chip('موافق عليه','ok'):chip('يريد تعديلاً','late')}</div>
  ${q.lines.map(x=>`<div class="frow"><span translate="no">${esc(x.d)}${x.q!=1?` × ${dlF(x.q)}`:''}</span><b>${dlF(x.q*x.p)}</b></div>`).join('')}<div class="dltot">${dlTot({s:+q.sub,v:+q.tax,w:+q.fee||0,t:+q.total})}</div>
  ${q.st==='no'?`<p class="atwhy"><span>طلب الزبون: </span><b translate="no">${esc(q.why)}</b></p>`:''}${q.st==='ok'?`<p class="note">${q.okBy==='mgr'?'سجّلتَ الاتفاق عبر واتساب':'وافق الزبون من صفحته'} · ${dtDay(q.okAt)}</p>`:q.st==='sent'?`<p class="note">صالح حتى ${dlD(q.until)}</p>`:''}
  ${q.st==='sent'||q.st==='no'?`<button class="btn main dlwide" data-dlagreed><i data-lucide="check"></i>اتفقنا عبر واتساب</button>`:''}
  <div class="grid2"><button class="btn" data-dlpdf="q"><i data-lucide="file-text"></i>PDF</button>${!c||c.st==='draft'?`<button class="btn${q.st==='no'||!sent?' main':''}" data-dled="q"><i data-lucide="pencil"></i>${sent?'تعديل':'متابعة'}</button>`:''}</div>${sent&&(!c||c.st!=='signed'&&c.st!=='skip')&&!cx?'<button class="btn dlwide vsx" data-dllost><i data-lucide="archive"></i>لم يتم الاتفاق</button>':''}</section>`;
 const done=c&&(c.st==='signed'||c.st==='skip');
 const cc=q.st!=='ok'?'':!c?`<section class="card dlc"><h3>العقد</h3><p class="note">بعد الاتفاق، راجع بيانات العقد ثم أرسله ليوقّعه الزبون.</p><button class="btn main dlwide" data-dled="c"><i data-lucide="file-text"></i>تحضير العقد</button></section>`
  :`<section class="card dlc"><div class="dlhd"><h3>${c.st==='skip'?'بدون عقد':`العقد <bdi>${esc(c.no)}</bdi>`}</h3>${c.st==='draft'?chip('لم يُرسل','cx'):c.st==='sent'?chip('بانتظار التوقيع','hot'):c.st==='signed'?chip('موقّع','ok'):''}</div>
  ${c.st==='signed'?`<div class="dlsig">${dlSvg(c.sig.p)}<small>وقّعه <b translate="no">${esc(c.sig.n)}</b> · ${dlAt(c.sig.at)}</small><small>${c.doc?'فتح واتساب لإرسال العقد إليك · '+dlAt(c.doc):'لم يرسل العقد عبر واتساب بعد'}</small></div>`:''}
  ${c.st==='skip'?'':`<div class="grid2"><button class="btn" data-dlpdf="c"><i data-lucide="file-text"></i>PDF</button>${c.st!=='signed'?`<button class="btn${c.st==='draft'?' main':''}" data-dled="c"><i data-lucide="pencil"></i>${c.st==='draft'?'متابعة':'تعديل العقد'}</button>`:''}</div>`}
  ${c.st!=='draft'&&!dlGot(d)&&!cx?`<button class="btn dlwide" data-dlvoid><i data-lucide="ban"></i>${c.st==='skip'?'إلغاء خطة الدفعات':'إلغاء العقد'}</button>`:''}</section>`;
 const got=dlGot(d),left=dlR(q.total-got),pc=!done?'':`<section class="card dlc"><div class="dlhd"><h3>الدفعات</h3>${left<=0?chip('مدفوعة كاملة','ok'):''}</div>
  <div class="dlbar"><i style="width:${Math.min(100,got/q.total*100)}%"></i></div><div class="dl2"><div><small>المدفوع</small><b>${dlF(got)}</b></div><div><small>الباقي</small><b>${dlF(left)}</b></div></div>
  ${dlDue(d).map((x,k)=>`<div class="dlp ro"><span>الدفعة ${DL_ORD[k]}<small>${dlD(x.d)}</small></span><b>${dlF(x.a)}</b>${x.left<=0?chip('مدفوعة','ok'):x.d<atToday()?chip(x.left<x.a?'باقي '+dlF(x.left):'متأخرة','late'):x.left<x.a?chip('باقي '+dlF(x.left),'hot'):chip('قادمة','cx')}</div>`).join('')}
  ${left>0&&!cx?`<button class="btn main dlwide" data-dled="p"><i data-lucide="circle-plus"></i>تسجيل دفعة</button>`:''}
  ${(d.rc||[]).length?`<h4>المبالغ المستلمة</h4>${d.rc.slice().reverse().map(x=>`<div class="dlr${x.x?' x':''}"><span class="grow"><b>${dlF(x.a)}</b> <small>${dlD(x.d)} · ${DL_HOW[x.how]}${x.note?` · <span translate="no">${esc(x.note)}</span>`:''}${x.x?` · ملغاة: <span translate="no">${esc(x.xwhy)}</span>`:''}</small></span>${x.x?'':`<button class="btn" data-dlunpay="${esc(x.id)}">إلغاء</button>`}</div>`).join('')}`:''}</section>`;
 const lk=!sent||cx?'':`<section class="card dlc"><h3>صفحة الزبون</h3><p class="note">${ph==='open'?'يرى كل شيء: حالة الطلبية والدفعات والعقد والعرض.':ph==='pay'?'يرى العقد والدفعة الأولى المطلوبة.':ph==='contract'?'يرى العقد ليوقّعه، والعرض.':ph==='none'?'يرى أنك تحضّر له عرضاً جديداً.':'يرى عرض السعر فقط.'}${L&&L.opens?` فتحها ${L.opens} ${L.opens>2&&L.opens<11?'مرات':'مرة'}، آخرها ${dlAt(L.last_open)}.`:''}</p>
  ${L&&L.token?`<div class="cltl"><button class="cltile" data-clcopy="${esc(o.id)}"><i data-lucide="copy"></i>نسخ</button><a class="cltile" href="${esc(clUrl(L.token))}&pv" target="_blank" rel="noopener"><i data-lucide="eye"></i>معاينة</a></div>`:L===null?`<button class="btn dlwide" data-dllink><i data-lucide="link"></i>إنشاء رابط الزبون</button>`:''}
  ${ph!=='open'?`<label class="dtpz dlforce${d.d3?' on':''}"><span>إظهار الـ3D مع العرض<small>الـ3D وحده، وبقية الصفحة مغلقة</small></span><button class="tgl" role="switch" data-dl3 aria-checked="${!!d.d3}" aria-label="إظهار الـ3D مع العرض"></button></label>`:''}
  ${ph!=='open'||d.force?`<label class="dtpz dlforce${d.force?' on':''}"><span>فتح الصفحة كاملة الآن<small>${d.force?'مفتوحة يدوياً، دون انتظار المراحل':'تخطي المراحل الباقية لهذا الزبون'}</small></span><button class="tgl" role="switch" data-dlforce aria-checked="${!!d.force}" aria-label="فتح الصفحة كاملة الآن"></button></label>`:''}</section>`;
 const appr=ph==='open'&&isDraft(o)?`<div class="warn">الطلبية ما زالت مسودة، ولا يراها العمال. راجعها ثم اعتمدها ليبدأ العمل.<button class="btn main dlwide" data-editorder="${esc(o.id)}"><i data-lucide="clipboard-check"></i>مراجعة الطلبية واعتمادها</button></div>`:'';
 return head+ctCard(o)+appr+(!done?chCard(o):'')+(done?pc+lk+cc+qc:lk&&c&&c.st==='sent'?lk+cc+qc:cc+qc+lk)}
/* what each payment still waits for: the money received fills them in order */
function dlDue(d){let g=dlGot(d);return d.c.pays.map(x=>{const p=Math.min(g,+x.a);g=dlR(g-p);return{a:+x.a,d:x.d,left:dlR(x.a-p)}})}
const dlAt=t=>{const d=new Date(+t);return `${d.toLocaleDateString('en-GB',{day:'2-digit',month:'2-digit',timeZone:'Asia/Dubai'})} ${d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Dubai'})}`};
const dlSvg=p=>`<svg viewBox="0 0 300 120" role="img" aria-label="توقيع الزبون">${(p||[]).map(q=>`<polyline points="${esc(q)}" fill="none" stroke="#111" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}</svg>`;

/* ---------- the contract: his text, word for word ---------- */
const dlParty=()=>({n:settings.lName,lic:settings.lLic,ph:settings.lPhone,ad:settings.lAddr});
function dlParts(f,total,P){const m=dlF(total);return[
 {h:'تمهيد',p:['فإنه ولما كان الطرف الثاني يرغب في تصنيع وتوريد أعمال أثاث مغربي، وحيث إن الطرف الأول مختص في هذا النوع من الأعمال، فقد اتفق الطرفان على ما يلي:']},
 {h:'البند الأول',p:['تعتبر المقدمة وموضوع العقد جزءًا لا يتجزأ من هذا العقد.']},
 {h:'البند الثاني',p:['يتعهد الطرف الأول بتوريد الأغراض حسب المتفق عليه في العقد.']},
 {h:'البند الثالث: قيمة العقد',p:['اتفق الطرفان على أن يقوم الطرف الأول بتصنيع وتوريد الأثاث طبقًا للأسعار التالية ذكرها، حسب ما هو موضح تفصيلًا في عرض السعر، بمبلغ إجمالي وقدره:'],b:`${m} درهم (فقط ${dlWords(total)} لا غير)`,q:['على أن يلتزم الطرف الثاني بتواريخ الدفع المذكورة في العقد، وفي حال تخلفه عن السداد في التواريخ المذكورة سلفًا يحق للطرف الأول اتخاذ كافة الإجراءات القانونية التي تضمن حقه.']},
 {h:'البند الرابع: الدفعات',p:[`تم الاتفاق بين الطرفين على أن تتم المحاسبة ودفع المبلغ على عدد ${P.length} دفعات حسب جدول التواريخ التالية ذكرها:`],t:P.map((x,i)=>[`الدفعة ${DL_ORD[i]}`,`${dlF(x.a)} درهم`,dlD(x.d),dlWords(x.a)])},
 {h:'البند الخامس: مدة الإنجاز',p:[`يتعهد الطرف الأول بإنجاز الأعمال وتسليمها خلال ${f.days} يوم عمل ابتداءً من تاريخ أول دفعة السابق ذكره في البند الرابع.`]},
 {h:'البند السادس: المواصفات',p:['نوع الإسفنج: اتفق الطرفان استخدام الإسفنج طبقًا للمواصفات التالية:'],b:[f.sptype,f.dens&&'الكثافة '+f.dens,f.w&&'عرض '+f.w,f.h&&'ارتفاع '+f.h].filter(Boolean).join(' · ')||'—',
  q:['نوع القماش والخياطة: اتفق الطرفان على استخدام القماش الذي تم اختياره وتم إرسال الصور عبر منصة واتساب وتمت الموافقة عليها.'+(f.fabric.trim()?' '+f.fabric.trim():''),'شكل وتصميم الخشب: اتفق الطرفان على التصميم حسب ما تم اختياره من النماذج المتوفرة بالمعرض والتي تم إرسال صورها عبر منصة واتساب وتمت الموافقة عليها.',...(f.notes.trim()?['ملاحظات: '+f.notes.trim()]:[]),
   'تنويه: تعتبر المحادثات بين الطرفين عبر منصة واتساب، والتي يوضح فيها الطرف الأول للطرف الثاني تفاصيل عن الأعمال المتفق عليها، جزءًا لا يتجزأ من العقد، حيث إنها توضح وتبين بوضوح ما تم ذكره بالعقد، إما عن طريق فيديوهات أو صور لما تم اختياره والموافقة عليه.']},
 {h:'البند السابع: الإقرارات',p:['أقر الطرفان بأنهما اطلعا ووافقا على بنود هذا العقد، وحُرر من نسختين بعد أن تم توقيعه من الطرفين.']},
 {h:'الشروط والأحكام',l:DL_TERMS.map(x=>x.replace('{storage}',f.storage).replace('{fine}',f.fine))}]}

/* ---------- the PDF (always in Arabic, whatever the language of the screen) ---------- */
async function dlPdf(kind,q,c,o){const L=prefs.lang,P=pdfNew(),pt=(c&&c.party&&c.party.n?c.party:dlParty()),B=[],cName=c?c.name:clName(o),no=c&&c.no||'';let bytes;
 try{prefs.lang='ar';PMIR=false;
  if(kind==='q'){B.push(...bPara('إلى: '+cName,{b:true}),bGap(6),...tblBlocks('',[.46,.12,.2,.22],['الوصف','العدد','سعر الوحدة','المجموع'],q.lines.map(x=>[{t:x.d,b:true},dlF(x.q),dlF(x.p),{t:dlF(x.q*x.p),b:true}])),bGap(10));
   if(+q.tax)B.push(...bPara(`المجموع: ${dlF(q.sub)} درهم`),...bPara(`ضريبة القيمة المضافة 5%: ${dlF(q.tax)} درهم`),...bPara(`الرقم الضريبي: ${q.trn||settings.lTrn}`));
   if(+q.fee)B.push(...(+q.tax?[]:bPara(`المجموع: ${dlF(q.sub)} درهم`)),...bPara(`رسوم الزيارة المدفوعة: - ${dlF(q.fee)} درهم`));
   B.push(...bPara(`الإجمالي: ${dlF(q.total)} درهم`,{b:true,size:17}),...bPara(`(${dlWords(+q.total)})`,{size:11.5,c:PC.m}),bGap(8),...bPara('العرض صالح حتى '+dlD(q.until)));if(q.note)B.push(bGap(6),...bPara('ملاحظة: '+q.note))}
  else{B.push(...bPara(`إنه في تاريخ ${dlD(c.date)} وبعون من الله تعالى تم الاتفاق بين كل من:`),bGap(6),
   ...tblBlocks('',[.5,.5],['الطرف الأول','الطرف الثاني'],[[{t:[pt.n,'رخصة رقم '+pt.lic,'هاتف: '+pt.ph,'مقرها ب'+pt.ad].join('\n'),size:12},{t:[c.name,c.idn&&'رقم الهوية: '+c.idn,c.phone&&'هاتف: '+c.phone,c.email&&'الإيميل: '+c.email].filter(Boolean).join('\n'),size:12}]]),bGap(6));
   c.terms.forEach(x=>{B.push(bHead(x.h));(x.p||[]).forEach(t=>B.push(...bPara(t,{size:12})));if(x.b)B.push(...bPara(x.b,{b:true}));if(x.t)B.push(...tblBlocks('',[.2,.2,.18,.42],['الدفعة','المبلغ','التاريخ','كتابةً'],x.t.map(r=>[r[0],{t:r[1],b:true},r[2],{t:r[3],size:10.5}])),bGap(4));(x.q||[]).forEach(t=>B.push(...bPara(t,{size:12}),bGap(2)));
    (x.l||[]).forEach((t,i)=>B.push({group:true,items:[...bPara(`${i+1}. ${t}`,{size:11}),bGap(3)]}));B.push(bGap(6))});
   B.push({h:104,draw:(P,pg,y)=>{const m=PW/2;pText(P,pg,'الطرف الأول',XR-4,y-16,{size:12,bold:true,align:'r'});pText(P,pg,pt.n,XR-4,y-34,{size:11,align:'r'});pText(P,pg,'الطرف الثاني',m-10,y-16,{size:12,bold:true,align:'r'});pText(P,pg,c.sig?c.sig.n:c.name,m-10,y-34,{size:11,align:'r'});
    if(c.sig){const k=.45,x0=m-150,y0=y-40;c.sig.p.forEach(s=>{const a=s.split(' ').map(z=>z.split(',').map(Number));if(a.length===1)a.push([a[0][0]+.6,a[0][1]+.6]);for(let i=1;i<a.length;i++)pLine(pg,x0+a[i-1][0]*k,y0-a[i-1][1]*k,x0+a[i][0]*k,y0-a[i][1]*k,'#111111',1.2)});pText(P,pg,'وُقّع إلكترونيًا بتاريخ '+dlD(new Date(+c.sig.at).toLocaleDateString('en-CA',{timeZone:'Asia/Dubai'}))+' '+dlAt(c.sig.at).slice(-5),m-10,y-101,{size:9,color:PC.m,align:'r'})}else pLine(pg,m-150,y-80,m-10,y-80,PC.m,.6);pLine(pg,XR-144,y-80,XR-4,y-80,PC.m,.6)}})}
  P.head={};P.h1=78;paginate(P,[{hd:{},blocks:B}]);
  const n=P.pages.length,ttl=kind==='q'?'عرض سعر':'عقد تصنيع وتوريد أثاث',sub=kind==='q'?[oNo(o)&&'طلبية '+oNo(o).replace(/[\u2066\u2069]/g,''),'التاريخ: '+dlD(new Date(q.at||Date.now()).toLocaleDateString('en-CA',{timeZone:'Asia/Dubai'}))].filter(Boolean).join(' · '):no?'رقم العقد: '+no:'مسودة للمعاينة';
  P.pages.forEach((pg,k)=>{const sv=pg.ops,t=PH-PMG;pg.ops=[];if(!k){pText(P,pg,pt.n,XR,t-14,{size:13,bold:true,align:'r'});pText(P,pg,`رخصة رقم ${pt.lic} · هاتف ${pt.ph} · ${pt.ad}`,XR,t-30,{size:10,color:PC.m,align:'r'});pText(P,pg,ttl,PW/2,t-56,{size:19,bold:true,align:'c'});pText(P,pg,sub,PMG,t-14,{size:10.5,color:PC.m,align:'l'});pLine(pg,PMG,t-68,XR,t-68,PC.go,1.2)}
   pLine(pg,PMG,PMG+16,XR,PMG+16,PC.l,.6);pText(P,pg,`صفحة ${k+1} من ${n}`,PW/2,PMG+4,{size:9.5,color:PC.m,align:'c'});pText(P,pg,ttl+(no?' '+no:''),XR,PMG+4,{size:8.5,color:PC.m,align:'r'});pg.ops=pg.ops.concat(sv)});
  bytes=await pdfBytes(P,{title:ttl+' '+(no||cName)})}finally{prefs.lang=L;PMIR=!isRTL(pdfLang())}
 return{bytes,filename:`${kind==='q'?'عرض سعر':'عقد'} ${String(no||cName).replace(/[^\p{L}\p{N} _-]/gu,'').trim()}.pdf`}}
async function dlShow(kind,q,c,o){pvOpen({title:kind==='q'?'عرض السعر':'العقد'});try{const r=await dlPdf(kind,q,c,o);pvSet(r.bytes,r.filename)}catch(e){console.warn(e);pvClose();toast('تعذّر إنشاء الورقة')}}

/* ---------- checks, saving ---------- */
function dlCheckQ(f){for(const x of f.L){if(!x.d.trim())return'اكتب وصف كل سطر';if(!(dlN(x.q)>0))return'العدد غير صحيح: '+x.d;if(!(dlN(x.p)>=0))return'اكتب سعر: '+x.d}if(!(dlSum(f).t>0))return'اكتب الأسعار أولاً';if(!f.until||f.until<atToday())return'تاريخ صلاحية العرض مضى';return''}
function dlCheckC(f,total){const P=dlPlan(f,total);if(!f.skip){if(!f.name.trim())return'اكتب الاسم الكامل للزبون';if(!(Number.isInteger(dlN(f.days))&&dlN(f.days)>0&&dlN(f.days)<1000))return'اكتب مدة الإنجاز بالأيام';if(isNaN(dlN(f.storage))||isNaN(dlN(f.fine)))return'الرسوم المتغيرة غير صحيحة'}
 if(+f.n>1&&!(dlN(f.first)>0))return'اكتب مبلغ الدفعة الأولى';if(P.some(x=>!(x.a>0)))return'الدفعة الأولى أكبر من المبلغ الإجمالي';if(P.some((x,i)=>i&&x.d<P[i-1].d))return'تواريخ الدفعات غير مرتبة';return''}
const dlQof=f=>{const S=dlSum(f);return{lines:f.L.map(x=>({d:x.d.trim(),q:dlN(x.q),p:dlN(x.p)})),sub:S.s,tax:S.v,fee:S.w,total:S.t,until:f.until,note:f.note.trim(),at:Date.now()}};
const dlCof=(f,total)=>{const P=dlPlan(f,total),g={...f,days:String(dlN(f.days)),storage:dlF(dlN(f.storage)),fine:dlF(dlN(f.fine))};return{name:f.name.trim(),idn:f.idn,phone:f.phone,email:f.email,days:String(dlN(f.days)),storage:String(dlN(f.storage)),fine:String(dlN(f.fine)),notes:f.notes,date:atToday(),sp:{sptype:f.sptype,dens:f.dens,w:f.w,h:f.h,fabric:f.fabric},pays:P,party:dlParty(),terms:dlParts(g,total,P)}};
const dlErr=e=>{const m=(e&&e.message)||'';return /^offline$|fetch|network/i.test(m)?'يحتاج اتصالاً بالإنترنت':/step/.test(m)?'تغيّرت المرحلة. راجع الصفحة ثم أعد المحاولة':/much/.test(m)?'المبلغ أكبر من الباقي على الزبون':/pays/.test(m)?'مجموع الدفعات لا يساوي الإجمالي':/dates/.test(m)?'التاريخ غير صحيح':/trn/.test(m)?'أضف الرقم الضريبي في الإعدادات أولاً':/paid/.test(m)?'توجد دفعة مسجلة. ألغِها أولاً':/not_found/.test(m)?'لم تصل الطلبية إلى الخادم بعد. حاول بعد لحظات':/forbidden/.test(m)?'هذا الإجراء للمدير فقط':'تعذّر الحفظ. حاول مرة أخرى'};
async function dlSet(act,p){if(DLV.busy)return null;DLV.busy=true;DLV.err='';render(true);const oid=DLV.oid,k=act+JSON.stringify(p);if(!dlSet.k||dlSet.k!==k){dlSet.k=k;dlSet.e='d'+Date.now().toString(36)+rid(10)}
 try{const r=await crRpc('deal_set',{p_order:oid,p_act:act,p:p||{},p_eid:dlSet.e});dlSet.k=null;dlPut(r.deal);return r.deal}catch(e){console.warn(e);DLV.err=dlErr(e);toast(DLV.err);return null}finally{DLV.busy=false}}
/* the link is made with the first offer sent */
async function dlLink(oid){if(CL[oid]&&CL[oid].token)return;try{const r=await crRpc('admin_client_link',{p_order:oid});CL[oid]={token:r.token,opens:r.opens||0,last_open:r.last_open||null}}catch(e){console.warn(e)}}
async function dlSave(k){const f=DLV.f,o=orders.find(x=>x.id===DLV.oid),oid=DLV.oid;if(!f||!o)return;let e,d;
 if(k[0]==='q'){e=dlCheckQ(f)||(k==='q1'&&choMiss(o).length?'ضع اختياراً لـ: '+choMiss(o).map(x=>x[1]).join('، '):'');if(!e){if(k==='q1'&&!(await askDlg({title:'إرسال العرض للزبون؟',msg:`الإجمالي ${dlF(dlSum(f).t)} درهم. يظهر العرض في صفحته، ثم ترسل له الرابط بواتساب.`,ok:'إرسال'})))return;d=await dlSet('offer',{lines:f.L.map(x=>({d:x.d.trim(),q:String(dlN(x.q)),p:String(dlN(x.p))})),vat:!!(f.vat&&settings.lTrn),until:f.until,note:f.note,co:settings.lName,wa:waNum(settings.lPhone||settings.cPhone||''),ch:chRows(o),send:k==='q1'})}}
 else if(k==='p'){const a=dlN(f.a);e=!(a>0)?'اكتب المبلغ المستلم':a>dlR(dealOf(oid).q.total-dlGot(dealOf(oid)))?'المبلغ أكبر من الباقي على الزبون':!f.d||f.d>atToday()?'التاريخ غير صحيح':!f.how?'اختر طريقة الدفع':'';if(!e){const was=dlPhase(dealOf(oid));d=await dlSet('pay',{a:String(a),d:f.d,how:f.how,note:f.note});if(d)toast(was==='pay'&&dlPhase(d)==='open'?'سُجّلت الدفعة. صفحة الزبون مفتوحة كاملة':'سُجّلت الدفعة')}}
 else{const T=+dealOf(oid).q.total;e=dlCheckC(f,T)||(k==='c1'&&(choMiss(o).length||chApx(o).length)?'حدّد نهائياً قبل العقد: '+[...choMiss(o),...chApx(o)].map(x=>x[1]).join('، '):'');if(!e){const C=dlCof(f,T),P=C.pays.map(x=>({a:String(x.a),d:x.d}));
  if(k==='skip')d=await dlSet('skip',{pays:P});else{if(k==='c1'&&!(await askDlg({title:'إرسال العقد للتوقيع؟',msg:'راجعه في «معاينة» أولاً. بعد توقيع الزبون لا يتغير العقد.',ok:'إرسال'})))return;d=await dlSet('contract',{...C,pays:P,send:k==='c1'})}}}
 if(e){DLV.err=e;render(true);toast(e);return}if(!d){render(true);return}
 dlDrop();if(k==='q1'||k==='c1'||k==='skip')await dlLink(oid);if(view==='deal'){render(true);window.scrollTo(0,0)}if(k!=='p')toast(k==='q1'?'العرض في صفحة الزبون. أرسل له الرابط بواتساب':k==='c1'?'العقد في صفحة الزبون. أخبره بواتساب':'تم الحفظ')}

window.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-dlopen],[data-dlback],[data-dled],[data-dlcancel],[data-dladd],[data-dlrm],[data-dlgo],[data-dlpv],[data-dlpdf],[data-dlagreed],[data-dlvoid],[data-dlunpay],[data-dlforce],[data-dlskip],[data-dlhow],[data-dllink],[data-dlvat],[data-dl3],[data-dllost],[data-dlre]');
 if(!b||!b.closest('#app')||!CANW())return;const d=b.dataset;e.stopPropagation();
 if(d.dlopen){DT.menu=false;dlGo(d.dlopen);if(d.dlnext&&!DLV.f){const n=document.querySelector(`#app .btn[data-dled="${d.dlnext}"]`);if(n)n.click()}return}
 const o=orders.find(x=>x.id===DLV.oid),D=dealOf(DLV.oid),f=DLV.f;if(!o)return;
 if(d.dlback!=null){curOrder=DLV.oid;view='order';render();return}
 if(d.dlvat!=null){f.vat=b.checked;dlKeep();render(true);return}
 e.preventDefault();
 if(d.dled){if(d.dled==='c'&&D.c&&D.c.st==='sent'&&!(await askDlg({title:'تعديل العقد المرسل؟',msg:'يبقى العقد الحالي في صفحة الزبون إلى أن ترسل المعدّل.',ok:'تعديل'})))return;
  if(d.dled==='q')await vsClaim(o);const nx=D&&D.c&&D.c.pays?dlDue(D).find(x=>x.left>0):null;DLV.err='';DLV.f=d.dled==='q'?dlNewQ(o):d.dled==='c'?dlNewC(o):{k:'p',a:nx?String(nx.left):'',d:atToday(),how:'',note:''};render(true);window.scrollTo(0,0);return}
 if(d.dlcancel!=null){dlDrop();render(true);window.scrollTo(0,0);return}
 if(d.dladd!=null){f.L.push({d:'',q:'1',p:''});dlKeep();render(true);const x=document.querySelector(`[data-dll="${f.L.length-1}:d"]`);if(x)x.focus();return}
 if(d.dlrm!=null){f.L.splice(+d.dlrm,1);dlKeep();render(true);return}
 if(d.dlskip!=null){f.skip=d.dlskip==='1';DLV.err='';dlKeep();render(true);return}
 if(d.dlhow){f.how=d.dlhow;render(true);return}
 if(d.dlgo){dlSave(d.dlgo);return}
 if(d.dlpv){const T=d.dlpv==='c'?+D.q.total:0,er=d.dlpv==='q'?dlCheckQ(f):dlCheckC(f,T);if(er){DLV.err=er;render(true);toast(er);return}dlShow(d.dlpv,d.dlpv==='q'?dlQof(f):D.q,d.dlpv==='c'?{...dlCof(f,T),no:D.c&&D.c.no}:null,o);return}
 if(d.dlpdf){dlShow(d.dlpdf,D.q,d.dlpdf==='c'?D.c:null,o);return}
 if(d.dllink!=null){await dlLink(DLV.oid);render(true);return}
 if(d.dlagreed!=null){if(!(await askDlg({title:'اتفقت مع الزبون عبر واتساب؟',msg:`تُسجَّل موافقته على العرض: ${dlF(D.q.total)} درهم، وتنتقل إلى العقد.`,ok:'نعم، اتفقنا'})))return;if(await dlSet('agreed',{}))toast('سُجّل الاتفاق');render(true);return}
 if(d.dlvoid!=null){const w=await askDlg({title:D.c.st==='skip'?'إلغاء خطة الدفعات؟':'إلغاء العقد؟',msg:'يبقى محفوظاً في السجل، ويمكنك تعديل العرض أو تحضير عقد جديد. اكتب السبب:',input:'text',ok:'إلغاء العقد',cancel:'رجوع',danger:true});if(w==null)return;if(!w.trim()){toast('اكتب السبب');return}await dlSet('cvoid',{why:w});render(true);return}
 if(d.dlunpay){const w=await askDlg({title:'إلغاء هذه الدفعة؟',msg:'تبقى ظاهرة عندك كملغاة، ولا تُحسب. اكتب السبب:',input:'text',ok:'إلغاء الدفعة',cancel:'رجوع',danger:true});if(w==null)return;if(!w.trim()){toast('اكتب السبب');return}await dlSet('unpay',{id:d.dlunpay,why:w});render(true);return}
 if(d.dl3!=null){await dlSet('d3',{on:!D.d3});render(true);return}
 if(d.dllost!=null){const y=await dlWhy();if(!y)return;if(await dlSet('lost',{why:y})){dlDrop();arcSet(DLV.oid,true);toast('أُرشفت الطلبية')}render(true);return}
 if(d.dlre!=null){if(await dlSet('back',{})){arcSet(DLV.oid,false);toast('أُعيد فتح الطلبية')}render(true);return}
 if(d.dlforce!=null){const on=!D.force;if(on&&!(await askDlg({title:'فتح الصفحة كاملة؟',msg:'يرى الزبون حالة الطلبية ومنتجاتها الآن، دون انتظار العقد أو الدفعة الأولى.',ok:'فتح الصفحة'})))return;await dlSet('open',{on});render(true)}},true);
document.addEventListener('input',e=>{const t=e.target,d=t.dataset||{},f=DLV.f;if(view!=='deal'||!f)return;if(DLV.err){DLV.err='';const x=document.querySelector('.dlc .crerr');if(x)x.textContent=''}
 if(d.dll){const[i,k]=d.dll.split(':');f.L[+i][k]=t.value;dlKeep();const x=document.querySelector('[data-dltot]');if(x)x.innerHTML=dlTot(dlSum(f));return}
 if(d.dlf){f[d.dlf]=t.value;dlKeep();if(d.dlf==='n'){render(true);return}if(d.dlf==='first'){const x=document.querySelector('[data-dlpays]');if(x)x.innerHTML=dlPaysHtml(f,+dealOf(DLV.oid).q.total)}return}
 if(d.dld!=null&&t.value){f.D=dlPlan(f,1).map(x=>x.d);f.D[+d.dld]=t.value;dlKeep()}});
/* why there was no agreement: one press */
function dlWhy(){return new Promise(res=>{const el=$('#v6dlg');el.innerHTML=`<div class="v6box" role="alertdialog" aria-modal="true" aria-labelledby="dwt"><h3 id="dwt">لم يتم الاتفاق: ما السبب؟</h3><p>تُؤرشف الطلبية، ويمكنك إعادة فتحها إذا رجع الزبون.</p><div style="display:grid;gap:8px">${['السعر','وجد غيرنا','أجّل المشروع','سبب آخر'].map(x=>`<button class="btn" data-dw="${x}">${x}</button>`).join('')}<button class="btn" data-dw="">رجوع</button></div></div>`;el.hidden=false;const h=e=>{const b=e.target.closest('[data-dw]');if(!b)return;e.stopPropagation();el.removeEventListener('click',h,true);el.hidden=true;res(b.dataset.dw||null)};el.addEventListener('click',h,true)})}
/* the settings row «العقود والدفعات» */
function dlSetHtml(dis){return `<p class="note">تظهر في عرض السعر والعقد وصفحة الزبون.</p>${[['lName','اسم الشركة القانوني'],['lLic','رقم الرخصة','dir="ltr"'],['lPhone','الهاتف','dir="ltr" inputmode="tel"'],['lAddr','المقر'],['lTrn','الرقم الضريبي TRN (اختياري، 15 رقماً)','dir="ltr" inputmode="numeric" maxlength="15"'],['lDays','مدة صلاحية العرض (أيام)','dir="ltr" inputmode="numeric"'],['lStorage','رسوم التخزين اليومية (درهم)','dir="ltr" inputmode="decimal"'],['lFine','غرامة رجوع الشيك (درهم)','dir="ltr" inputmode="decimal"']].map(([k,t,a])=>`<label class="lbl" for="cs_${k}">${t}</label><input id="cs_${k}" data-cset="${k}" value="${esc(settings[k]||'')}" ${a||''} ${dis}>`).join('')}<p class="note">اترك الرقم الضريبي فارغاً إذا لم تكن الشركة مسجلة. عندها لا تظهر الضريبة في أي مكان.</p>`}
