/* =====================================================================
   The client's tracking link (decision of 13/12). The manager makes a secret link for one approved order
   and sends it by WhatsApp; the client opens docs/t/ (no app, no account). Server: supabase/client_link.sql.
   The manager is told each time the client opens it (k='cview', each time; the page loaded again within a minute = the same visit).
   ===================================================================== */
const CL={};   /* order id → {token, opens, last} | null (no link) ; undefined = not loaded yet */
const clUrl=t=>ASALAT_CFG.shortUrl?ASALAT_CFG.shortUrl+t:(ASALAT_CFG.appUrl||location.href.replace(/[#?].*$/,'').replace(/[^/]*$/,'')).replace(/\/?$/,'/')+'t/#'+t;
function clLoad(oid){if(CL[oid]!==undefined||clLoad.busy[oid]||!(window.AUTH&&AUTH.sb)||!navigator.onLine)return;clLoad.busy[oid]=1;
 AUTH.sb.rpc('admin_client_link_info',{p_order:oid}).then(r=>{delete clLoad.busy[oid];if(r.error)return;CL[oid]=r.data&&r.data.token?r.data:null;if((view==='order'&&curOrder===oid)||['creq','deal','visit'].includes(view))render(true);if(clAuto.want[oid]&&DT.cl&&curOrder===oid)clAuto(oid)},()=>{delete clLoad.busy[oid]})}
clLoad.busy={};
/* 19/12: the client is addressed by the full name entered, never the nickname; none → «زبوننا العزيز» (same in client_link.sql) */
function clName(o){const c=dtClient(o);return String((c&&c.name)||(o.client&&o.client.name)||'').trim()||'زبوننا العزيز'}
function clCard(o){if(!CANW()||o.status!=='saved')return'';const L=CL[o.id];if(L===undefined)clLoad(o.id);
 const c=dtClient(o),ph=waNum((c&&c.phone)||o.client.phone||''),nm=clName(o);
 const info=L===undefined?'…':!L?'لم يُرسل بعد':L.opens?`فتحه الزبون ${L.opens} ${L.opens===1?'مرة':L.opens<11?'مرات':'مرة'}، آخرها ${dtDay(L.last_open)} ${new Date(L.last_open).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}`:'لم يفتحه الزبون بعد';
 const txt=L&&L.token?`السلام عليكم ${nm}، يمكنك متابعة طلبيتك من هنا:\n${clUrl(L.token)}`:'';
 /* 21/12 (model هـ): the numbers, then square buttons: واتساب · نسخ · معاينة · إيقاف. The 3D is always shown to the client (no switch). */
 return `<div class="clk"><span class="clic"><i data-lucide="link"></i></span><span class="grow"><b>رابط المتابعة للزبون</b><small data-clinfo>${esc(L&&L.opens?'الرابط يعمل · '+L.opens+' '+(L.opens===1?'مرة':L.opens<11?'مرات':'مرة'):info)}</small></span>
 ${L&&L.token?`${L.opens?`<div class="clst"><div><b>${L.opens}</b><small>${L.opens===1?'مرة':L.opens<11?'مرات':'مرة'} فتحه</small></div><div><b>${new Date(L.last_open).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}</b><small>آخر فتح · ${dtDay(L.last_open)}</small></div></div>`:''}
 <div class="cltl">${ctHas(o)?'':`<a class="cltile wa" href="https://wa.me/${esc(ph)}?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener"><i data-lucide="send"></i>واتساب</a>`}<button class="cltile" data-clcopy="${esc(o.id)}"><i data-lucide="copy"></i>نسخ</button><a class="cltile" data-clpv href="${esc(clUrl(L.token))}&pv" target="_blank" rel="noopener"><i data-lucide="eye"></i>معاينة</a><button class="cltile red" data-clstop="${esc(o.id)}" aria-label="إيقاف الرابط"><i data-lucide="circle-x"></i>إيقاف</button></div>`
  :L===null?`<button class="btn" data-clmake="${esc(o.id)}"><i data-lucide="link"></i>إنشاء رابط جديد</button>`:''}</div>`}
/* 21/12: «إنشاء رابط الزبون» (the button at the top) makes the link straight away when there is none */
function clAuto(oid){if(!CANW())return;if(CL[oid]===undefined){clAuto.want[oid]=1;return}delete clAuto.want[oid];if(CL[oid]===null){const b=document.querySelector(`[data-clmake="${oid}"]`);if(b)b.click()}}
clAuto.want={};
window.addEventListener('click',e=>{const b=e.target.closest('[data-clcopy]');if(!b||!b.closest('#app'))return;e.stopPropagation();const L=CL[b.dataset.clcopy];if(!L||!L.token)return;
 const u=clUrl(L.token);(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>toast('نُسخ الرابط'),()=>{prompt('انسخ الرابط',u)})},true);
window.addEventListener('click',async e=>{const b=e.target.closest('[data-clmake],[data-clstop]');if(!b||!b.closest('#app'))return;e.stopPropagation();const d=b.dataset;
 if(!navigator.onLine){toast('يحتاج اتصالاً بالإنترنت');return}
 if(d.clmake){b.disabled=true;const r=await AUTH.sb.rpc('admin_client_link',{p_order:d.clmake});if(r.error){b.disabled=false;toast(String(r.error.message||'').includes('not_approved')?'اعتمد الطلبية أولاً':'تعذّر إنشاء الرابط الآن');return}
  CL[d.clmake]={token:r.data.token,opens:r.data.opens||0,last_open:r.data.last_open||null};render(true);toast('الرابط جاهز. اضغط «واتساب»');return}
 if(d.clstop){const y=await askDlg({title:'إيقاف رابط المتابعة؟',msg:'لن يفتح الرابط الذي أرسلته للزبون بعد الآن. يمكنك إنشاء رابط جديد لاحقاً.',ok:'إيقاف الرابط',danger:true});if(!y)return;
  const r=await AUTH.sb.rpc('admin_client_unlink',{p_order:d.clstop});if(r.error){toast('تعذّر الإيقاف الآن');return}CL[d.clstop]=null;render(true);toast('أُوقف الرابط')}});

/* 24/12: the preview of the client's page opens inside the app, in the viewer of the sheets, with a back button (from the
   appointments, the order and the offer): opened as a page of its own, an installed app has no way back from it */
function clPreview(tok){const el=$('#pdfv');el.innerHTML=`<div class="pdfv-bar"><button class="btn" data-pvx><i data-lucide="arrow-right"></i>رجوع</button><b class="grow">معاينة صفحة الزبون</b></div><iframe class="clpvf" title="معاينة صفحة الزبون" src="t/#${esc(encodeURIComponent(tok))}&pv"></iframe>`;el.hidden=false;document.body.classList.add('pvopen');icons()}
window.addEventListener('click',e=>{const a=e.target.closest('a[href$="&pv"]');if(!a||!a.closest('#app,#v6dlg'))return;const t=a.getAttribute('href').split('#').pop().replace(/&pv$/,'');if(!t)return;e.preventDefault();e.stopPropagation();clPreview(decodeURIComponent(t))},true);

/* decision of 13/12 (trial): right after an order is approved for the first time, offer once to send the link.
   The link is made first (waiting for the order to reach the server), so «إرسال بواتساب» is a plain link: no pop-up blocker.
   «لاحقاً» sends nothing; the card in the order stays. No phone, offline, or an error: nothing is shown. */
const clWaHref=(o,tok)=>{const c=dtClient(o),ph=waNum((c&&c.phone)||o.client.phone||''),nm=clName(o);
 return `https://wa.me/${ph}?text=${encodeURIComponent(`السلام عليكم ${nm}، يمكنك متابعة طلبيتك من هنا:\n${clUrl(tok)}`)}`};
async function clOffer(oid){if(dealOf(oid)||VISITS.some(v=>v.oid===oid&&v.lk))return;const o0=orders.find(x=>x.id===oid);if(!o0||!CANW()||!navigator.onLine||!(window.AUTH&&AUTH.sb))return;
 const c=dtClient(o0);if(waNum((c&&c.phone)||o0.client.phone||'').length<8)return;
 let r=null;for(let i=0;i<8;i++){await new Promise(z=>setTimeout(z,i?1500:600));r=await AUTH.sb.rpc('admin_client_link',{p_order:oid});if(!r.error)break;const m=String(r.error.message||'');if(!/not_found|not_approved/.test(m))return}
 if(!r||r.error||!r.data||!r.data.token)return;CL[oid]={token:r.data.token,opens:r.data.opens||0,last_open:r.data.last_open||null};
 const o=orders.find(x=>x.id===oid)||o0;if(view==='order'&&curOrder===oid)render(true);if($('#v6dlg')&&!$('#v6dlg').hidden)return;
 const nm=String(dn(o.client)||'').trim();
 const p=askDlg({title:'اعتُمدت الطلبية',msg:`إرسال رابط المتابعة إلى ${nm&&nm!=='بدون اسم'?nm:'الزبون'}؟ يرى حالة طلبيته ومنتجاته، بدون أسعار.`,
  html:`<a class="btn wa clsendnow" href="${esc(clWaHref(o,r.data.token))}" target="_blank" rel="noopener"><i data-lucide="send"></i>إرسال بواتساب</a>`,ok:'لاحقاً',cancel:''});
 const a=document.querySelector('#v6dlg .clsendnow'),k0=document.querySelector('#v6dlg [data-v6ok]');if(k0)k0.className='btn';if(window.lucide)try{lucide.createIcons()}catch(e){}
 if(a)a.addEventListener('click',()=>setTimeout(()=>{const k=document.querySelector('#v6dlg [data-v6ok]');if(k)k.click()},50));await p}
