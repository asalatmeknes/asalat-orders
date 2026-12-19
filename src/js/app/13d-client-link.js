/* =====================================================================
   The client's tracking link (decision of 13/12). The manager makes a secret link for one approved order
   and sends it by WhatsApp; the client opens docs/t/ (no app, no account). Server: supabase/client_link.sql.
   The manager is told each time the client opens it (k='cview', at most once in 30 minutes per order).
   ===================================================================== */
const CL={};   /* order id → {token, opens, last} | null (no link) ; undefined = not loaded yet */
const clUrl=t=>(ASALAT_CFG.appUrl||location.href.replace(/[#?].*$/,'').replace(/[^/]*$/,'')).replace(/\/?$/,'/')+'t/#'+t;
function clLoad(oid){if(CL[oid]!==undefined||clLoad.busy[oid]||!(window.AUTH&&AUTH.sb)||!navigator.onLine)return;clLoad.busy[oid]=1;
 AUTH.sb.rpc('admin_client_link_info',{p_order:oid}).then(r=>{delete clLoad.busy[oid];if(r.error)return;CL[oid]=r.data&&r.data.token?r.data:null;if(view==='order'&&curOrder===oid)render(true)},()=>{delete clLoad.busy[oid]})}
clLoad.busy={};
/* 19/12: the client is addressed by the full name entered, never the nickname; none → «زبوننا العزيز» (same in client_link.sql) */
function clName(o){const c=dtClient(o);return String((c&&c.name)||(o.client&&o.client.name)||'').trim()||'زبوننا العزيز'}
function clCard(o){if(!CANW()||o.status!=='saved')return'';const L=CL[o.id];if(L===undefined)clLoad(o.id);
 const c=dtClient(o),ph=waNum((c&&c.phone)||o.client.phone||''),nm=clName(o);
 const info=L===undefined?'…':!L?'لم يُرسل بعد':L.opens?`فتحه الزبون ${L.opens} ${L.opens===1?'مرة':L.opens<11?'مرات':'مرة'}، آخرها ${dtDay(L.last_open)} ${new Date(L.last_open).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}`:'لم يفتحه الزبون بعد';
 const txt=L&&L.token?`السلام عليكم ${nm}، يمكنك متابعة طلبيتك من هنا:\n${clUrl(L.token)}`:'';
 return `<div class="clk"><span class="clic"><i data-lucide="link"></i></span><span class="grow"><b>رابط المتابعة للزبون</b><small data-clinfo>${esc(info)}</small></span>
 ${L&&L.token?`<a class="btn wa" href="https://wa.me/${esc(ph)}?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener"><i data-lucide="send"></i>إرسال بواتساب</a><button class="btn sm" data-clstop="${esc(o.id)}" aria-label="إيقاف الرابط">إيقاف</button>`
  :L===null?`<button class="btn" data-clmake="${esc(o.id)}"><i data-lucide="link"></i>إنشاء الرابط</button>`:''}${(o.items||[]).some(s3dOk)?`<div class="cl3d"><span class="grow"><b>إظهار الصالون 3D للزبون</b><small>${o.c3d?'يراه الزبون في الرابط، للمعاينة فقط':'مخفي عن الزبون'}</small></span><button class="lksw" role="switch" aria-checked="${!!o.c3d}" aria-label="إظهار الصالون 3D للزبون" data-cl3d="${esc(o.id)}"></button></div>`:''}</div>`}
/* 19/12 (chosen): the manager decides for each order whether the client sees his salon in 3D on the tracking page (o.c3d; read by client_view) */
window.addEventListener('click',e=>{const b=e.target.closest('[data-cl3d]');if(!b||!b.closest('#app')||!CANW())return;e.stopPropagation();const o=orders.find(x=>x.id===b.dataset.cl3d);if(!o)return;
 if(!o.c3d){const bad=o.items.filter(s3dOk).find(it=>s3dMiss(it));if(bad){toast('أكمل قياسات الصالون أولاً، ثم أظهره للزبون');return}}
 const c=JSON.parse(JSON.stringify(o));if(c.c3d)delete c.c3d;else c.c3d=1;if(order.id===c.id){if(c.c3d)order.c3d=1;else delete order.c3d}saveOrderObj(c);render(true)},true);
window.addEventListener('click',async e=>{const b=e.target.closest('[data-clmake],[data-clstop]');if(!b||!b.closest('#app'))return;e.stopPropagation();const d=b.dataset;
 if(!navigator.onLine){toast('يحتاج اتصالاً بالإنترنت');return}
 if(d.clmake){b.disabled=true;const r=await AUTH.sb.rpc('admin_client_link',{p_order:d.clmake});if(r.error){b.disabled=false;toast(String(r.error.message||'').includes('not_approved')?'اعتمد الطلبية أولاً':'تعذّر إنشاء الرابط الآن');return}
  CL[d.clmake]={token:r.data.token,opens:r.data.opens||0,last_open:r.data.last_open||null};render(true);toast('الرابط جاهز. اضغط «إرسال بواتساب»');return}
 if(d.clstop){const y=await askDlg({title:'إيقاف رابط المتابعة؟',msg:'لن يفتح الرابط الذي أرسلته للزبون بعد الآن. يمكنك إنشاء رابط جديد لاحقاً.',ok:'إيقاف الرابط',danger:true});if(!y)return;
  const r=await AUTH.sb.rpc('admin_client_unlink',{p_order:d.clstop});if(r.error){toast('تعذّر الإيقاف الآن');return}CL[d.clstop]=null;render(true);toast('أُوقف الرابط')}});

/* decision of 13/12 (trial): right after an order is approved for the first time, offer once to send the link.
   The link is made first (waiting for the order to reach the server), so «إرسال بواتساب» is a plain link: no pop-up blocker.
   «لاحقاً» sends nothing; the card in the order stays. No phone, offline, or an error: nothing is shown. */
const clWaHref=(o,tok)=>{const c=dtClient(o),ph=waNum((c&&c.phone)||o.client.phone||''),nm=clName(o);
 return `https://wa.me/${ph}?text=${encodeURIComponent(`السلام عليكم ${nm}، يمكنك متابعة طلبيتك من هنا:\n${clUrl(tok)}`)}`};
async function clOffer(oid){const o0=orders.find(x=>x.id===oid);if(!o0||!CANW()||!navigator.onLine||!(window.AUTH&&AUTH.sb))return;
 const c=dtClient(o0);if(waNum((c&&c.phone)||o0.client.phone||'').length<8)return;
 let r=null;for(let i=0;i<8;i++){await new Promise(z=>setTimeout(z,i?1500:600));r=await AUTH.sb.rpc('admin_client_link',{p_order:oid});if(!r.error)break;const m=String(r.error.message||'');if(!/not_found|not_approved/.test(m))return}
 if(!r||r.error||!r.data||!r.data.token)return;CL[oid]={token:r.data.token,opens:r.data.opens||0,last_open:r.data.last_open||null};
 const o=orders.find(x=>x.id===oid)||o0;if(view==='order'&&curOrder===oid)render(true);if($('#v6dlg')&&!$('#v6dlg').hidden)return;
 const nm=String(dn(o.client)||'').trim();
 const p=askDlg({title:'اعتُمدت الطلبية',msg:`إرسال رابط المتابعة إلى ${nm&&nm!=='بدون اسم'?nm:'الزبون'}؟ يرى حالة طلبيته ومنتجاته، بدون أسعار.`,
  html:`<a class="btn wa clsendnow" href="${esc(clWaHref(o,r.data.token))}" target="_blank" rel="noopener"><i data-lucide="send"></i>إرسال بواتساب</a>`,ok:'لاحقاً',cancel:''});
 const a=document.querySelector('#v6dlg .clsendnow'),k0=document.querySelector('#v6dlg [data-v6ok]');if(k0)k0.className='btn';if(window.lucide)try{lucide.createIcons()}catch(e){}
 if(a)a.addEventListener('click',()=>setTimeout(()=>{const k=document.querySelector('#v6dlg [data-v6ok]');if(k)k.click()},50));await p}
