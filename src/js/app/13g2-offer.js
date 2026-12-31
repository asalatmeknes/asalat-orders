/* =====================================================================
   25/12 (his rules, chosen on the model «عرض السعر بالقطع والأمتار») — the price offer in its own page, three steps: the pieces and their prices → the details → the paper.
   Each product is split into its pieces, each with its own price:
   · salon: the seat by the metre of the wall, whole walls with a triangular or a foam corner; the seat's depth comes off once for a passing corner,
     twice (both walls) for a square box. The back by the metre, as in the plan. Boxes, armrests and tables by the piece (the wall is counted whole beside them).
     A decoration piece has no line of its own: it is inside the metres of the wall (his answer, 25/12).
   · curtain: the fabric of each layer = 2 m for each metre of width; sewing and rail = width × layers; 2 tie-backs and one installation a curtain.
   Default prices and the delivery of each emirate: deals/_prices, read by the manager only (never in meta/settings, which the workers' phones hold).
   A piece without a price stays red and stops «التالي»; 0 written by hand = free.
   26/12 (his remarks): the number, the validity (counted from the day it is sent) and the greeting (settings, «العقود والدفعات») are not asked here any more.
   The discount in three ways: n = the price agreed with the client, delivery and tax inside: the discount is what is missing from it; f = an amount; t = a percentage
   of everything. The server receives an amount (dt f) each time; «p» (a percentage of the pieces) lives only in the offers made before. A price or a delivery changed
   after the agreement asks: keep the price or keep the discount (fb, fd = the total before the discount and the discount, the day it was agreed).
   ===================================================================== */
const OQ_P={seat:['الجلسة','متر'],back:['الظهر','متر'],arm:['مسند','قطعة'],box:['بوكس مسند','قطعة'],tri:['بوكس مثلث','قطعة'],sq:['بوكس مربع','قطعة'],mid:['بوكس وسط','قطعة'],tb:['طاولة كبيرة','قطعة'],gb:['زجاج الطاولة الكبيرة','قطعة'],ts:['طاولة صغيرة','قطعة'],gs:['زجاج الطاولة الصغيرة','قطعة'],gt:['زجاج الطاولات',''],
 f1:['قماش الستارة','متر'],sew:['التفصيل والخياطة','متر'],rail:['الحديد','متر'],tie:['المرابط','قطعة'],inst:['التركيب','ستارة']};
const OQ_G=[['الصالون',['seat','back','arm','box','tri','sq','mid','tb','gb','ts','gs']],['الستائر',['f1','sew','rail','tie','inst']]],OQ_FAB=2;
/* 26/12 (asked): the glass of each table is a line of its own, 180 for a big one and 60 for a small one until he writes another price */
const OQ_GL={gb:180,gs:60};
/* 01/01/2027 (asked): each table has the price of its own glass, and the client reads one line for all of them: «زجاج الطاولات», their sum.
   Line k 'gt': q 1, p the sum, T the glasses (i which table, d its name, n its size, q how many, p the price of one, b a big one, s inside a salon). The server keeps the sum in the line and T in ms, which the client never receives. */
const oqTd=(t,rd)=>tbSetDims(t,t.dims||{}).map(d=>tbD1Txt(d,rd)),oqTs=T=>(T||[]).map(t=>[t.i,t.n,t.q].join('~')).join('|'),oqTp=T=>T.some(t=>!(dlN(t.p)>=0))?'':String(dlR(T.reduce((s,t)=>s+dlR(dlN(t.p)*(+t.q||1)),0))),oqTc=T=>{const n=T.reduce((s,t)=>s+(+t.q||1),0);return n===1?'زجاجة واحدة':n===2?'زجاجتان':n<11?n+' زجاجات':n+' زجاجة'};
function oqTs1(t,o,P){const n=tbN(t),D=oqTd(t,t.rd||tbSh(t)==='round'),nm=tbModelName(t);return D.map((d,j)=>{const b=t.type==='tbig'&&!j;return{i:[o.id,t.type,t.model||'',n,j].join('~'),d:[TBT[t.type]||'طاولة',nm,o.t].filter(Boolean).join(' · '),n:[tbSetLbl(n,j),d].filter(Boolean).join(' · '),q:String(o.q),p:oqV(P[b?'gb':'gs']),...(b?{b:1}:{}),...(o.s?{s:1}:{})}})}
const oqGl=L=>{let b=0,s=0;L.forEach(t=>{const q=+t.qty||1;if(t.type==='tbig'){b+=q;s+=q*(tbN(t)-1)}else s+=q*tbN(t)});return[b,s]};/* a set of nested tables: a glass for each, one big and the others small */
const oqPr=()=>{const d=DEALS._prices||{};return{pr:{...OQ_GL,...(d.pr||{})},em:d.em||{}}},oqV=v=>v==null||v===''?'':String(v);
const oqM=cm=>dlR(cm/100),oqF=n=>String(dlR(+n||0)),oqL=t=>'\u2066'+t+'\u2069';
/* the seat: [metres, how it was counted] */
function oqSeat(it){const w=sidesOf(it).map(k=>num((it.wood||{})[k])).filter(x=>x>0),d=num(it.depth)||75;if(!w.length)return[0,''];
 const cut=(cornersOf(it)||[]).reduce((t,_,i)=>{const c=(it.corners||[])[i]||{};return t+(c.type==='pass'?1:c.type==='table'?2:0)},0);
 return[Math.max(0,oqM(w.reduce((a,b)=>a+b,0)-cut*d)),w.length>1||cut?oqL(w.map(x=>oqF(oqM(x))).join(' + ')+(cut?' − '+(cut>1?cut+' × ':'')+oqF(oqM(d)):''))+(cut?' (عرض الجلسة)':' م'):'']}
/* the pieces of a product: k, quantity, n = a word the client sees too, m = for the manager only */
function oqPcs(it){const L=[],add=(k,q,n,m)=>{if(q>0||k==='seat'||k==='f1')L.push({k,q,n:n||'',m:m||''})};
 if(it.type==='salon'){const[s,how]=oqSeat(it);add('seat',s,'',how);
  add('back',oqM((BC=>Object.entries(backPanels(it)).reduce((t,[k,x])=>t+(midCol(it,k)?bkCols(it,BC,k,x.a,x.b).reduce((s,[a,b])=>s+b-a,0):x.len),0))(calc(it))+backExtra(it).reduce((t,x)=>t+num(x.len),0)),'','حسب المخطط');
  const cs=cornersOf(it)||[],ct=t=>cs.filter((_,i)=>((it.corners||[])[i]||{}).type===t).length;if(!sF(it)){add('tri',ct('tri'))}add('sq',ct('table'));
  const E=sF(it)?[]:(endsOf(it)||[]).map(([a,b])=>a+b),en=k=>E.filter(e=>eKind(it,e)===k).length;const MI=sF(it)?[]:midItems(it),mn=k=>MI.filter(z=>z.m.t==='dec'&&z.k===k).length;add('arm',en('arm')+mn('arm'));add('box',en('box')+mn('box'));
  if(!sF(it))add('mid',MI.filter(z=>z.m.t!=='dec').length);
  if(!it.sv){const T=tbList(it),n=ty=>T.filter(t=>t.type===ty).reduce((s,t)=>s+(+t.qty||1),0),[gb,gs]=oqGl(T);add('tb',n('tbig'));add('ts',n('tsmall'));if(gb+gs)add('gt',1)}return L}
 if(it.type==='curtain'){const w=oqM(cTotal(it)),n=Math.min(3,+it.layers||1),how=`العرض ${oqF(w)}${n>1?' × '+(n===2?'طبقتان':n+' طبقات'):''}`;
  for(let i=0;i<n;i++)add('f1',dlR(w*OQ_FAB),[n>1?'الطبقة '+(i+1):'',String((it.fabrics||[])[i]||'').trim()].filter(Boolean).join(': '));add('sew',dlR(w*n),'',how);add('rail',dlR(w*n),'',how);add('tie',2,'','2 لكل ستارة');add('inst',1);return L}
 return null}
const oqSub=it=>it.type==='salon'?[...sidesOf(it).filter(k=>num((it.wood||{})[k])).map(k=>oqL(k+' '+oqF(oqM(num(it.wood[k]))))+' م'),'عرض الجلسة '+f1(num(it.depth)||75)+' سم'].join(' · '):it.type==='curtain'?`العرض ${oqF(oqM(cTotal(it)))} م · ${['','طبقة واحدة','طبقتان','3 طبقات'][Math.min(3,+it.layers||1)]}`:'';
function oqAll(o){const P=oqPr().pr,L=[],seen={},GT=[],GG=new Set(),many=(o.items||[]).filter(it=>it.type==='salon'&&itStage(o,it)!=='canceled').length>1;(o.items||[]).filter(it=>itStage(o,it)!=='canceled').forEach(it=>{const n=qtyOf(it);let t=itemTitle(it)+(it.room&&!itemTitle(it).includes(it.room)?' - '+it.room:'')+(n>1?' × '+n:'');seen[t]=(seen[t]||0)+1;if(seen[t]>1)t+=' ('+seen[t]+')';
  const pc=oqPcs(it),sk={tbig:'tb',tsmall:'ts',arm:'arm'}[it.type];
  if(!pc)L.push({k:sk||'x',d:t,q:String(n),p:sk?oqV(P[sk]):'',u:sk?'قطعة':'',n:'',m:'',g:''}),sk==='tb'||sk==='ts'?(GG.add(''),GT.push(...oqTs1(it,{id:it.id||'',q:n},P))):0;
  else{if(pc.some(x=>x.k==='gt')){GG.add(t);tbList(it).forEach(y=>GT.push(...oqTs1(y,{id:it.id||'',q:(+y.qty||1)*n,t:many?t:'',s:1},P)))}pc.filter(x=>x.k!=='gt').forEach(x=>L.push({k:x.k,d:OQ_P[x.k][0],u:OQ_P[x.k][1],q:x.q>0?String(dlR(x.q*n)):'',p:oqV(P[x.k]),n:x.n,m:x.m+(n>1?(x.m?' · ':'')+n+' قطع من المنتج':''),g:t,s:oqSub(it)}))}});
 if(GT.length){const c={},g=GG.size===1?[...GG][0]:'';GT.forEach(x=>{c[x.i]=(c[x.i]||0)+1;if(c[x.i]>1)x.i+='~'+c[x.i]});const x={k:'gt',d:OQ_P.gt[0],u:'',q:'1',p:oqTp(GT),n:'',m:'',g,T:GT},j=g?L.map(y=>y.g).lastIndexOf(g):-1;if(j>=0){x.s=L[j].s;L.splice(j+1,0,x)}else L.push(x)}return L}
const oqNo=o=>{const n=String(oNo(o)||'').replace(/\D/g,'');return n?n+'-1':''};
const oqUntil=()=>atAdd(atToday(),Math.max(1,+settings.lDays||15)),oqHi=()=>String(settings.lHi||'').trim();
/* the glass line of a saved offer, with its glasses; a sum changed alone (by voice) no longer belongs to them: their prices are asked again */
function oqGtOf(x,q,now){const T=((q.ms||[]).find(y=>y.k==='gt')||{}).T,r={k:'gt',d:x.d,u:'',n:'',g:x.g||'',s:'',m:'',w:'',q:String(x.q),p:String(x.p)};if(!Array.isArray(T)||!T.length)return r;r.T=T.map(t=>({...t}));if(dlR(+oqTp(r.T))!==dlR(+x.p))r.T.forEach(t=>{t.p=r.T.length===1&&+t.q===1?String(x.p):''});
 const c=now.find(y=>y.k==='gt');if(c&&oqTs(c.T)!==oqTs(T))r.w='تغيّرت الطاولات في الطلبية';return r}
function dlNewQ(o){const q=(dealOf(o.id)||{}).q,now=oqAll(o),E=EMIRATES.includes((dtClient(o)||{}).emirate||o.client.emirate)?(dtClient(o)||{}).emirate||o.client.emirate:'',D=oqPr().em,key=x=>[x.g,x.k,x.n].join('|');
 /* an offer already saved keeps its figures; a measure changed since then is said beside its piece */
 const L=q?q.lines.map(x=>{if(x.k==='gt')return oqGtOf(x,q,now);const c=x.k&&x.k!=='x'&&x.g?now.find(y=>key(y)===key({g:x.g,k:x.k,n:x.n||''})):null,ch=c&&(q.ms||[]).find(y=>key({...y,n:y.n||''})===key(c)),df=ch&&c.q&&dlR(+c.q)!==dlR(+x.q)&&dlR(+ch.q)!==dlR(+c.q);return{k:x.k||'x',d:x.d,u:x.u||'',n:x.n||'',g:x.g||'',s:c?c.s:'',m:df?'':c?c.m:'',w:df?'القياس الآن: '+oqF(c.q)+' '+c.u:'',q:String(x.q),p:String(x.p)}}):now.length?now:[];
 return{k:'q',st:0,L,op:{},er:0,ms:q?q.ms||[]:oqMs(o),vat:q?!!q.vat:!!settings.lTrn,until:oqUntil(),note:q?q.note||'':'',hi:oqHi(),
  no:q&&q.no?(q.st==='draft'?q.no:q.no.replace(/-(\d+)$/,(m,n)=>'-'+(+n+1))):oqNo(o),em:q&&q.em!=null?q.em:E,sh:q&&q.em!=null?(+q.ship?String(q.ship):''):oqV(D[E]),...(q&&+q.disc>0?{dt:'n',dv:String(+q.total),fd:+q.disc,fb:dlR(+q.sub+(+q.ship||0)+(+q.tax?oqTax(+q.sub+(+q.ship||0)):0)-(+q.fee||0))}:{dt:'n',dv:'',fd:null,fb:null})}}
/* a form kept on the phone since before 25/12 has only its lines */
const oqOld=f=>{if(f.k==='q'&&f.st==null)Object.assign(f,{st:0,op:{},er:0,hi:'',no:'',em:'',sh:'',dt:'n',dv:'',L:f.L.map(x=>({k:'x',u:'',n:'',m:'',g:'',...x}))});if(f.k==='q'){if(f.dt==='p')f.dt=dlN(f.dv)>0?'t':'n';f.until=oqUntil();f.hi=oqHi()}return f};

/* ---------- sums: the same as deal_set on the server ---------- */
const oqTax=n=>Math.floor((Math.round(n*100)*5+50)/100)/100;
/* what is left before the tax, so that the client pays exactly g (one figure in 21 does not exist with a 5% tax: then one fils less) */
function oqNet(g,vat){if(!vat)return dlR(g);let n=dlR(g/1.05)+.01;for(let i=0;i<4;i++){n=dlR(n);if(dlR(n+oqTax(n))<=g)return n;n-=.01}return dlR(n)}
function oqCalc(L,x){const s=dlR(L.reduce((t,y)=>t+dlR((dlN(y.q)||0)*(dlN(y.p)||0)),0)),dv=dlN(x.dv)||0,h=dlN(x.sh)||0,w=x.fee||0,vt=!!(x.vat&&settings.lTrn),d=Math.min(s,Math.max(0,dlR(x.dt==='n'?(dv>0?s+h-oqNet(dv+w,vt):0):x.dt==='f'?dv:(x.dt==='t'?s+h:s)*Math.min(100,dv)/100))),v=vt?oqTax(dlR(s-d+h)):0;return{s,d,h,em:x.em||'',v,w,t:dlR(s-d+h+v-w)}}
const dlSum=f=>oqCalc(f.L,{...f,fee:dlFee(DLV.oid)}),oqQS=q=>({s:+q.sub,d:+q.disc||0,h:+q.ship||0,em:q.em||'',v:+q.tax||0,w:+q.fee||0,t:+q.total});
const oqRows=S=>[...(S.d||S.h||S.v||S.w?[['المجموع',S.s]]:[]),...(S.h?[['التوصيل'+(S.em?' · '+S.em:''),S.h]]:[]),...(S.d&&S.h?[['قبل الخصم',dlR(S.s+S.h)]]:[]),...(S.d?[['الخصم',-S.d]]:[]),...(S.v?[['ضريبة القيمة المضافة 5%',S.v]]:[]),...(S.w?[['رسوم الزيارة المدفوعة',-S.w]]:[])];
const dlTot=S=>oqRows(S).map(([t,n])=>`<div><span>${esc(t)}</span><b>${n<0?'\u200e-':''}${dlDh(Math.abs(n))}</b></div>`).join('')+`<div class="big"><span>الإجمالي</span><b>${dlDh(S.t)}</b></div>`;
/* the discount of the form: the total before it, the moment it is agreed, what changed since */
const oqBase=f=>dlSum({...f,dt:'f',dv:''}).t,OQ_DT={n:['السعر النهائي','السعر المتفق عليه، شامل التوصيل والضريبة (درهم)'],f:['مبلغ الخصم','الخصم (درهم)'],t:['نسبة %','الخصم (%)']};
function oqDvErr(f){const t=String(f.dv||'').trim();if(!t)return'';const v=dlN(t),b=oqBase(f);if(!(v>=0)||f.dt==='n'&&!v)return f.dt==='n'?'السعر النهائي غير صحيح':'الخصم غير صحيح';
 if(f.dt==='n')return v>b?`السعر النهائي أعلى من السعر الأصلي (${dlF(b)} درهم)`:dlSum(f).t-v>.011?'الخصم أكبر من مجموع القطع':'';
 return f.dt==='f'?v>dlSum(f).s?'الخصم أكبر من مجموع القطع':'':v>100?'الخصم غير صحيح':''}
const oqAgr=f=>{const on=f.dt==='n'&&dlN(f.dv)>0&&!oqDvErr(f);f.fb=on?oqBase(f):null;f.fd=on?dlSum(f).d:null};
const oqMoved=f=>f.dt==='n'&&f.fb!=null&&dlN(f.dv)>0&&Math.abs(oqBase(f)-f.fb)>.004;
const oqHint=f=>{const S=dlSum(f);if(!S.d||oqDvErr(f))return'';const p=dlF(dlR(S.d/(S.s+S.h)*100))+'%';return(f.dt==='t'?`الخصم ${dlF(S.d)} درهم`:f.dt==='f'?`يعادل ${p}`:`الخصم ${dlF(S.d)} درهم · ${p}`)+(f.dt==='t'?'':' (النسبة لك فقط)')};
const oqAskKeep=f=>oqMoved(f)?`<div class="prw bad"><b>تغيّر العرض بعد الاتفاق</b><span>السعر قبل الخصم كان ${dlF(f.fb)} وأصبح ${dlF(oqBase(f))} درهم. ماذا تريد؟</span><div class="grid2"><button class="btn" data-oqkeep="n">يبقى السعر ${dlF(dlN(f.dv))}</button><button class="btn" data-oqkeep="f">${f.fd?`يبقى الخصم ${dlF(f.fd)}`:'بدون خصم'}</button></div></div>`:'';
const oqLive=f=>{[['[data-dltot]',()=>dlTot(dlSum(f))],['[data-oqhint]',()=>esc(oqHint(f))],['[data-oqwarn]',()=>oqAskKeep(f)]].forEach(([s,h])=>{const x=document.querySelector(s);if(x)x.innerHTML=h()})};
const oqVal=x=>dlR((dlN(x.q)||0)*(dlN(x.p)||0)),oqBad=x=>!(dlN(x.q)>0)||!(dlN(x.p)>=0);
const oqGrp=L=>{const G=[];L.forEach((x,i)=>{const g=x.g||'';let y=G.find(z=>z.g===g);if(!y)G.push(y={g,s:'',L:[]});y.s=y.s||x.s||'';y.L.push([x,i])});return G.sort((a,b)=>!a.g-!b.g)};
const oqQty=x=>`<bdi>${oqF(dlN(x.q))}${x.u?' '+esc(x.u):''}</bdi> × ${dlF(dlN(x.p))}`;
/* the lines as the client reads them: the table of the paper (13g5-paper.js); the name of a product only when there are several */
const oqTable=L=>`<table class="oqt"><thead><tr><th>العمل</th><th>الكمية</th><th>سعر الوحدة</th><th>المجموع</th></tr></thead><tbody>${oqGrp(L).map(G=>`${G.g&&oqMulti(L)?`<tr class="gh"><td colspan="4" translate="no">${esc(G.g)}</td></tr>`:''}${G.L.map(([x])=>`<tr><td translate="no">${esc(x.d)}${x.n?`<small>${esc(x.n)}</small>`:''}</td><td><bdi>${oqF(dlN(x.q))}${x.u?' '+esc(x.u):''}</bdi></td><td>${dlF(dlN(x.p))}</td><td>${dlF(oqVal(x))}</td></tr>`).join('')}`).join('')}</tbody></table>`;

/* ---------- the page ---------- */
const OQ_ST=['القطع والأسعار','التفاصيل','الحفظ'];
const oqLine=(x,i,er)=>`<button class="oql${er&&oqBad(x)?' bad':''}" data-oql="${i}"><span class="grow"><span translate="no">${esc(x.d)}</span>${x.n?`<small translate="no">${esc(x.n)}</small>`:''}${x.m?`<small>${esc(x.m)}</small>`:''}<small>${x.T?oqTc(x.T)+(oqBad(x)?' · <em>'+(x.T.length===1?'بدون سعر':'سعر ناقص')+'</em>':' · لكل طاولة سعر زجاجها'):!(dlN(x.q)>0)?'<em>اكتب الكمية</em>':!(dlN(x.p)>=0)?`<bdi>${oqF(dlN(x.q))}${x.u?' '+esc(x.u):''}</bdi> · <em>بدون سعر</em>`:oqQty(x)}</small>${x.w?`<small><em>${esc(x.w)}</em></small>`:''}</span><b>${oqBad(x)?'—':dlF(oqVal(x))}</b></button>`;
function dlFormQ(o){const f=oqOld(DLV.f),S=dlSum(f),G=oqGrp(f.L),st=f.st,er=`<p class="crerr" aria-live="polite">${esc(DLV.err)}</p>`,tot=`<div class="dltot" data-dltot>${dlTot(S)}</div>`,num='inputmode="decimal" dir="ltr" autocomplete="off"';
 const top=`<div class="srow">${st?`<button class="nav prev" data-oqst="${st-1}"><i data-lucide="chevron-right"></i>${OQ_ST[st-1]}</button>`:'<button class="nav prev" data-dlback><i data-lucide="chevron-right"></i>الطلبية</button>'}</div><h2 class="dlh">عرض السعر</h2><p class="note" style="margin:0">${oNo(o)?oNo(o)+' · ':''}${esc(dn(o.client))}</p><ol class="dlst">${OQ_ST.map((t,k)=>`<li class="${k<st?'on':k===st?'cur':''}"${k===st?' aria-current="step"':''}><i></i>${t}</li>`).join('')}</ol>`;
 if(!st)return top+`<section class="dlc oqp">${G.map((g,n)=>{const bad=g.L.filter(([x])=>oqBad(x)).length,on=!g.g||(f.op[g.g]!=null?f.op[g.g]:n===0),sum=dlF(dlR(g.L.reduce((t,[x])=>t+oqVal(x),0)));
   return `<div class="oqg">${g.g?`<button class="oqh" data-oqop="${n}" aria-expanded="${on}"><span class="grow"><b translate="no">${G.length>1?n+1+'. ':''}${esc(g.g)}</b>${g.s?`<small>${esc(g.s)}</small>`:''}${bad?`<small><em>${bad===1?'قطعة واحدة ناقصة':bad===2?'قطعتان ناقصتان':bad+' قطع ناقصة'}</em></small>`:''}</span><b>${sum}</b><i data-lucide="chevron-${on?'up':'down'}"></i></button>`:''}${on?g.L.map(([x,i])=>oqLine(x,i,f.er)).join(''):''}</div>`}).join('')}
  <button class="btn dlwide oqadd" data-dladd><i data-lucide="circle-plus"></i>إضافة عنصر آخر</button>${tot}${er}<button class="btn main dlwide" data-oqst="1">التالي: التفاصيل</button><button class="btn dlwide" data-dlcancel>إلغاء</button></section>`;
 if(st===1)return top+chCard(o)+`<section class="card dlc"><h3>التوصيل</h3><div class="grid2"><div><label class="lbl" for="dl_em">الإمارة</label><select id="dl_em" data-dlf="em"><option value="">بدون</option>${EMIRATES.map(e=>`<option${f.em===e?' selected':''}>${e}</option>`).join('')}</select></div><div>${dlIn('sh','سعر التوصيل (درهم)',f.sh,{a:num+' placeholder="0"'})}</div></div>
  <h4>خصم على العرض كله (اختياري)</h4><div class="oqdt" role="group" aria-label="نوع الخصم">${Object.entries(OQ_DT).map(([k,[t]])=>`<button class="btn" data-oqdt="${k}" aria-pressed="${f.dt===k}">${t}</button>`).join('')}</div>${dlIn('dv',OQ_DT[f.dt][1],f.dv,{a:num+' placeholder="0" aria-describedby="dl_dvh"'})}<p class="note" id="dl_dvh" data-oqhint aria-live="polite">${esc(oqHint(f))}</p><div data-oqwarn aria-live="polite">${oqAskKeep(f)}</div>
  ${settings.lTrn?`<label class="aopt"><input type="checkbox" data-dlvat ${f.vat?'checked':''}><span><b>ضريبة القيمة المضافة 5%</b></span></label>`:''}
  ${f.nt||f.note.trim()?dlIn('note','ملاحظة تظهر للزبون (اختياري)',f.note,{area:1}):'<button class="btn dlwide oqadd" data-oqnt><i data-lucide="circle-plus"></i>إضافة ملاحظة</button>'}${tot}${er}<button class="btn main dlwide" data-oqst="2">حفظ ورؤية الورقة</button></section>`;
 return top+`<section class="card dlc oqpp"><h3>عرض سعر <bdi>${esc(f.no)}</bdi></h3><p style="margin:0">إلى: <b translate="no">${esc(clName(o))}</b></p>${f.hi.trim()?`<p class="oqhi" translate="no">${esc(f.hi.trim())}</p>`:''}${oqTable(f.L)}${tot}<p class="note">صالح حتى ${dlD(f.until)}</p>${f.note.trim()?`<p class="oqhi" translate="no">${esc(f.note.trim())}</p>`:''}</section>
  <section class="dlc">${er}<button class="btn main dlwide" data-dlgo="q1" ${DLV.busy?'disabled':''}><i data-lucide="send"></i>إرسال العرض للزبون</button><div class="grid2"><button class="btn" data-dlpv="q"><i data-lucide="file-text"></i>PDF</button><button class="btn" data-dlgo="q0" ${DLV.busy?'disabled':''}>حفظ دون إرسال</button></div></section>`}
/* one piece in a window from the bottom */
let OQS=null;
function oqSheet(i){const x=i==null?{k:'x',d:'',q:'1',p:'',u:''}:DLV.f.L[i],num='inputmode="decimal" dir="ltr" autocomplete="off"',own=x.k==='x';OQS={i};
 if(x.T){cncSheet(`<h3 id="shtt">${esc(x.d)}</h3><div class="shb oqs"><p class="note" style="margin:0 0 10px">اكتب سعر زجاج كل طاولة. يظهر للزبون مجموعها في بند واحد.</p><div class="oqg">${x.T.map((t,j)=>`<div class="oqr oqgl"><label for="oq_g${j}"><b translate="no">${esc(t.d)}</b>${t.n?`<small><bdi>${esc(t.n)}</bdi></small>`:''}${+t.q>1?`<small>${esc(t.q)} قطع، السعر للواحدة</small>`:''}</label><input id="oq_g${j}" data-oqg="${j}" value="${esc(t.p)}" ${num} placeholder="—"><span>درهم</span></div>`).join('')}</div><div class="dltot"><div class="big"><span>مجموع الزجاج</span><b id="oq_gs">${oqTp(x.T)===''?'—':dlDh(+oqTp(x.T))}</b></div></div><p class="crerr" id="oq_e" aria-live="polite"></p>
 <button class="btn main dlwide" data-oqs="ok">حفظ</button><button class="btn dlwide vsx" data-oqs="rm">حذف الزجاج من العرض</button><button class="btn dlwide" data-oqs="x">إلغاء</button></div>`);const e=x.T.findIndex(t=>!(dlN(t.p)>=0)),z=$('#oq_g'+Math.max(0,e));if(z){z.focus();try{z.select()}catch(_){}}return}
 cncSheet(`<h3 id="shtt"${own?'':' translate="no"'}>${i==null?'عنصر جديد':esc(x.d)}</h3>${x.n?`<p class="note" style="margin:0" translate="no">${esc(x.n)}</p>`:''}${x.m?`<p class="note" style="margin:0">${esc(x.m)}</p>`:''}<div class="shb oqs">${own?`<label><span class="lbl">اسم العنصر</span><input id="oq_d" value="${esc(x.d)}" maxlength="200" autocomplete="off"></label>`:''}
 <div class="grid2"><label><span class="lbl">الكمية${x.u?` (${esc(x.u)})`:''}</span><input id="oq_q" value="${esc(x.q)}" ${num}></label><label><span class="lbl">السعر (درهم)</span><input id="oq_p" value="${esc(x.p)}" ${num}></label></div><p class="crerr" id="oq_e" aria-live="polite"></p>
 <button class="btn main dlwide" data-oqs="ok">حفظ</button>${i==null?'':'<button class="btn dlwide vsx" data-oqs="rm">حذف القطعة من العرض</button>'}<button class="btn dlwide" data-oqs="x">إلغاء</button></div>`);
 const e=$(i==null?'#oq_d':'#oq_p');if(e){e.focus();try{e.select()}catch(_){}}}
const oqGr=T=>T.map((t,j)=>({...t,p:(($('#oq_g'+j)||{}).value||'').trim()}));
document.addEventListener('input',e=>{if(!OQS||!e.target.dataset||e.target.dataset.oqg==null)return;const x=DLV.f.L[OQS.i],s=oqTp(oqGr(x.T));$('#oq_gs').innerHTML=s===''?'—':dlDh(+s);$('#oq_e').textContent=''});
const oqShut=()=>{OQS=null;$('#shsheet').hidden=true};
window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-oql],[data-oqop],[data-oqst],[data-oqs],[data-oqdt],[data-oqkeep],[data-oqnt]');if(!b||!CANW())return;const f=DLV.f,d=b.dataset;if(view!=='deal'||!f||f.k!=='q')return;e.preventDefault();e.stopPropagation();
 if(d.oql!=null)return oqSheet(+d.oql);
 if(d.oqnt!=null){f.nt=1;dlKeep();render(true);const x=$('#dl_note');if(x)x.focus();return}
 if(d.oqdt){if(d.oqdt===f.dt)return;const S=dlSum(f),ok=S.d>0&&!oqDvErr(f);f.dt=d.oqdt;f.dv=!ok?'':String(f.dt==='n'?S.t:f.dt==='f'?S.d:dlR(S.d/(S.s+S.h)*100));oqAgr(f);DLV.err='';dlKeep();return render(true)}
 if(d.oqkeep){if(d.oqkeep==='f')f.dv=f.fd?String(dlSum({...f,dt:'f',dv:String(f.fd)}).t):'';oqAgr(f);DLV.err='';dlKeep();return render(true)}
 if(d.oqop!=null){const g=oqGrp(f.L)[+d.oqop];f.op[g.g]=b.getAttribute('aria-expanded')!=='true';dlKeep();return render(true)}
 if(d.oqs){if(!OQS)return oqShut();const i=OQS.i;if(d.oqs==='x')return oqShut();if(d.oqs==='rm'){f.L.splice(i,1);dlKeep();oqShut();return render(true)}
  if(i!=null&&f.L[i].T){const x=f.L[i],T=oqGr(x.T),j=T.findIndex(t=>!(dlN(t.p)>=0));if(j>=0){$('#oq_e').textContent='اكتب سعر زجاج: '+[T[j].d,T[j].n].filter(Boolean).join(' · ');$('#oq_g'+j).focus();return}T.forEach(t=>{t.p=String(dlN(t.p))});x.T=T;x.p=oqTp(T);DLV.err='';dlKeep();oqShut();return render(true)}
  const q=$('#oq_q').value.trim(),p=$('#oq_p').value.trim(),n=$('#oq_d'),er=n&&!n.value.trim()?'اكتب اسم العنصر':!(dlN(q)>0)?'الكمية غير صحيحة':!(dlN(p)>=0)?'اكتب السعر':'';if(er){$('#oq_e').textContent=er;return}
  const x=i==null?{k:'x',d:'',u:'',n:'',m:'',g:''}:f.L[i];x.q=String(dlN(q));x.p=String(dlN(p));if(n)x.d=n.value.trim();delete x.w;if(i==null)f.L.push(x);DLV.err='';dlKeep();oqShut();return render(true)}
 const to=+d.oqst;if(to>f.st){const er=oqCheck(f,to);if(er){DLV.err=er;if(!f.st){f.er=1;oqGrp(f.L).forEach(g=>{if(g.L.some(([x])=>oqBad(x)))f.op[g.g]=true})}dlKeep();render(true);toast(er);const x=document.querySelector('.oql.bad');if(x)x.scrollIntoView({block:'center'});return}}
 if(!f.no&&to===1){const o=orders.find(x=>x.id===DLV.oid);if(o)f.no=oqNo(o)}
 f.st=to;DLV.err='';dlKeep();render(true);window.scrollTo(0,0)},true);
document.addEventListener('keydown',e=>{if(OQS&&e.key==='Enter'&&e.target.closest&&e.target.closest('.oqs')){e.preventDefault();const b=$('[data-oqs=ok]');if(b)b.click()}});
/* what stops the next step */
function oqCheck(f,to){if(!f.L.length)return'أضف عنصراً واحداً على الأقل';const b=f.L.find(oqBad);if(b)return!b.d.trim()?'اكتب وصف كل سطر':!(dlN(b.q)>0)?'الكمية غير صحيحة: '+b.d:'اكتب سعر: '+b.d;
 if(to>1){if(f.sh.trim()&&!(dlN(f.sh)>=0))return'سعر التوصيل غير صحيح';const e=oqDvErr(f);if(oqMoved(f))return'تغيّر العرض بعد الاتفاق: اختر هل يبقى السعر أم الخصم';if(e)return e}
 return dlSum(f).t>0?'':'اكتب الأسعار أولاً'}
const dlCheckQ=f=>oqCheck(f,2);
const oqNum=x=>({d:x.d.trim(),q:dlN(x.q),p:dlN(x.p),k:x.k||'x',u:x.u||'',n:x.n||'',g:x.g||''});
const dlQof=f=>{const S=dlSum(f);return{lines:f.L.map(oqNum),sub:S.s,disc:S.d,ship:S.h,em:f.em,tax:S.v,fee:S.w,total:S.t,until:f.until,no:f.no.trim(),hi:f.hi.trim(),note:f.note.trim(),at:Date.now()}};
/* what deal_set receives, from the form or from an offer already saved */
const oqPay=(f,o,send)=>({lines:f.L.map(x=>{const y=oqNum(x);return{...y,q:String(y.q),p:String(y.p)}}),vat:!!(f.vat&&settings.lTrn),until:f.until,note:f.note||'',hi:f.hi||'',no:f.no||'',em:f.em||'',ship:String(dlN(f.sh)||0),...(f.dt==='p'?{dt:'p',dv:String(dlN(f.dv)||0)}:{dt:'f',dv:String(dlSum(f).d)}),co:settings.lName,wa:waNum(settings.lPhone||settings.cPhone||''),ch:chRows(o),ms:(f.ms||[]).map(y=>{const x=y.k==='gt'&&f.L.find(z=>z.k==='gt'&&z.T);return x?{...y,T:x.T}:y}),pt:dlParty(),send});
const oqOf=q=>({ms:q.ms||[],L:q.lines.map(x=>({...x,q:String(x.q),p:String(x.p)})),vat:!!q.vat,until:q.until,note:q.note||'',hi:q.hi||'',no:q.no||'',em:q.em||'',sh:String(q.ship||0),dt:q.dt||'p',dv:String(q.dv||0)});
/* the voice asks for the prices still missing, one by one */
const oqAsk=()=>{const f=DLV.f;if(!f||f.k!=='q'||f.st)return null;const i=f.L.findIndex(oqBad);if(i<0)return null;const x=f.L[i];if(x.T){const j=x.T.findIndex(t=>!(dlN(t.p)>=0)),t=x.T[j];if(t)return{id:'oqg'+j,ask:`شحال سعر زجاج ${[t.d,t.n].filter(Boolean).join('، ')}؟`,put:s=>{const m=String(s).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[،٫]/g,'.').replace(/(\d)[ ,](?=\d{3})/g,'$1').match(/\d+(\.\d{1,2})?/);if(!m)return{error:'أحتاج رقماً'};t.p=m[0];x.p=oqTp(x.T);dlKeep();render(true);return{v:m[0]}}}}const qn=!(dlN(x.q)>0),nm=[x.d,x.n,x.g].filter(Boolean).join('، ');
 return{id:'oq'+i+(qn?'q':'p'),ask:qn?`شحال الكمية ديال ${nm}؟`:`شحال سعر ${x.u||'الوحدة'}: ${nm}؟`,put:s=>{const m=String(s).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[،٫]/g,'.').replace(/(\d)[ ,](?=\d{3})/g,'$1').match(/\d+(\.\d{1,2})?/);if(!m||qn&&!(+m[0]>0))return{error:'أحتاج رقماً'};x[qn?'q':'p']=m[0];dlKeep();render(true);return{v:m[0]}}}};

/* ---------- the default prices (settings, the manager only) ---------- */
const OQE={f:null,busy:false};
const oqEd=()=>{if(!OQE.f){const d=oqPr();OQE.f={pr:{...d.pr},em:{...d.em}}}return OQE.f};
function oqSetHtml(){const f=oqEd(),row=(id,t,v,u,k)=>`<div class="oqr"><label for="${id}">${t}</label><input id="${id}" data-oqe="${k}" value="${esc(oqV(v))}" inputmode="decimal" dir="ltr" autocomplete="off" placeholder="—"><span>${u}</span></div>`;
 return `<p class="note">تظهر جاهزة في كل عرض جديد، ويمكنك تغييرها هناك لزبون واحد. لا يراها العمال.</p>${OQ_G.map(([t,K])=>`<h3 class="oqt3">${t}</h3><div class="oqg">${K.map(k=>row('op_'+k,OQ_P[k][0],f.pr[k],'درهم / '+OQ_P[k][1],'pr:'+k)).join('')}</div>`).join('')}<h3 class="oqt3">التوصيل حسب الإمارة</h3><div class="oqg">${EMIRATES.map((e,i)=>row('oe_'+i,e,f.em[e],'درهم','em:'+e)).join('')}</div><button class="btn main dlwide" data-oqsave ${OQE.busy?'disabled':''}><i data-lucide="save"></i>حفظ الأسعار</button>`}
document.addEventListener('input',e=>{const k=e.target.dataset&&e.target.dataset.oqe;if(!k)return;const i=k.indexOf(':');oqEd()[k.slice(0,i)][k.slice(i+1)]=e.target.value});
window.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-oqsave]');if(!b||OQE.busy||!CANW())return;e.stopPropagation();const f=oqEd(),P={pr:{},em:{}};
 for(const s of['pr','em'])for(const[k,v]of Object.entries(f[s])){const t=String(v==null?'':v).trim();if(!t)continue;if(!(dlN(t)>=0)){toast('سعر غير صحيح: '+(s==='pr'?(OQ_P[k]||[k])[0]:k));const x=document.querySelector(`[data-oqe="${s}:${k}"]`);if(x)x.focus();return}P[s][k]=String(dlN(t))}
 OQE.busy=true;render(true);try{const r=await crRpc('deal_prices',{p:P});dlPut(r.prices);OQE.f=null;toast('تم حفظ الأسعار')}catch(x){console.warn(x);toast(dlErr(x))}finally{OQE.busy=false;render(true)}},true);
