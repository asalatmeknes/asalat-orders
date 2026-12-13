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
function clCard(o){if(!CANW()||o.status!=='saved')return'';const L=CL[o.id];if(L===undefined)clLoad(o.id);
 const c=dtClient(o),ph=waNum((c&&c.phone)||o.client.phone||''),nm=String(dn(o.client)||'').trim();
 const info=L===undefined?'…':!L?'لم يُرسل بعد':L.opens?`فتحه الزبون ${L.opens} ${L.opens===1?'مرة':L.opens<11?'مرات':'مرة'}، آخرها ${dtDay(L.last_open)} ${new Date(L.last_open).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}`:'لم يفتحه الزبون بعد';
 const txt=L&&L.token?`السلام عليكم${nm&&nm!=='بدون اسم'?' '+nm:''}، يمكنك متابعة طلبيتك من هنا:\n${clUrl(L.token)}`:'';
 return `<div class="clk"><span class="clic"><i data-lucide="link"></i></span><span class="grow"><b>رابط المتابعة للزبون</b><small data-clinfo>${esc(info)}</small></span>
 ${L&&L.token?`<a class="btn wa" href="https://wa.me/${esc(ph)}?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener"><i data-lucide="send"></i>إرسال بواتساب</a><button class="btn sm" data-clstop="${esc(o.id)}" aria-label="إيقاف الرابط">إيقاف</button>`
  :L===null?`<button class="btn" data-clmake="${esc(o.id)}"><i data-lucide="link"></i>إنشاء الرابط</button>`:''}</div>`}
window.addEventListener('click',async e=>{const b=e.target.closest('[data-clmake],[data-clstop]');if(!b||!b.closest('#app'))return;e.stopPropagation();const d=b.dataset;
 if(!navigator.onLine){toast('يحتاج اتصالاً بالإنترنت');return}
 if(d.clmake){b.disabled=true;const r=await AUTH.sb.rpc('admin_client_link',{p_order:d.clmake});if(r.error){b.disabled=false;toast(String(r.error.message||'').includes('not_approved')?'اعتمد الطلبية أولاً':'تعذّر إنشاء الرابط الآن');return}
  CL[d.clmake]={token:r.data.token,opens:r.data.opens||0,last_open:r.data.last_open||null};render(true);toast('الرابط جاهز. اضغط «إرسال بواتساب»');return}
 if(d.clstop){const y=await askDlg({title:'إيقاف رابط المتابعة؟',msg:'لن يفتح الرابط الذي أرسلته للزبون بعد الآن. يمكنك إنشاء رابط جديد لاحقاً.',ok:'إيقاف الرابط',danger:true});if(!y)return;
  const r=await AUTH.sb.rpc('admin_client_unlink',{p_order:d.clstop});if(r.error){toast('تعذّر الإيقاف الآن');return}CL[d.clstop]=null;render(true);toast('أُوقف الرابط')}});
