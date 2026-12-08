/* ---- what a worker sees about the client (decision of 09/12), chosen by the manager for each department ----
   Screen-only protection (the manager's choice): the hidden details are removed from the worker's copy of orders
   and clients as they arrive, so every page, search and sheet on his phone works without them. */
const CINFO=[['name','الاسم واللقب'],['phone','الهاتف وواتساب'],['loc','الموقع والإمارة'],['file','البريد وملف الزبون ومرفقاته']];
function myCinfo(){if(typeof CANW==='function'&&CANW())return null;const me=(window.AUTH&&AUTH.profile&&AUTH.profile.worker_id)||'',w=staff.workers.find(x=>x.id===me),d=w&&staff.depts.find(x=>x.id===w.dept),c=(d&&d.cinfo)||{};
 return {name:c.name!==false,phone:c.phone!==false,loc:c.loc!==false,file:c.file!==false}}
const cCan=k=>{const c=myCinfo();return !c||!!c[k]};
function cMaskClient(c){if(!c||typeof c!=='object')return c;const k=myCinfo();if(!k)return c;c=Object.assign({},c);
 if(!k.name){c.nick='زبون';c.name=''}if(!k.phone){c.phone='';c.phone2=''}if(!k.loc){c.emirate='';c.address='';c.map=''}if(!k.file){c.email='';c.notes='';c.media=[];c.files=[]}return c}
function cMaskOrders(list,raw){if(raw)CRAW.o=list;if(!myCinfo())return list;return list.map(o=>o&&o.client?Object.assign({},o,{client:cMaskClient(o.client)}):o)}
function cMaskClients(list,raw){if(raw)CRAW.c=list;const k=myCinfo();if(!k)return list;return k.file?list.map(cMaskClient):[]}
/* the last copies received, so a wider permission shows the details again without waiting for a change */
const CRAW={o:null,c:null};
function cMaskAll(){if(!myCinfo())return;orders=cMaskOrders(CRAW.o||orders);clients=cMaskClients(CRAW.c||clients);store('asalat-orders',orders);store('asalat-clients',clients)}
function stCiHtml(d,i){const c=d.cinfo||{};return `<div class="stnt"><b>ما يراه عمال ${esc(d.name||'القسم')} عن الزبون</b>${CINFO.map(([k,n])=>`<label class="aopt"><input type="checkbox" data-stcik="${i}:${k}" ${c[k]===false?'':'checked'}><span><b>${n}</b></span></label>`).join('')}<p class="note">اضغط «حفظ» لاعتماد التغيير.</p></div>`}
let STCI=null;
