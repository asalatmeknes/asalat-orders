const $=s=>document.querySelector(s);
function ROLE(){return window.AUTH&&AUTH.role?AUTH.role():null}
function CANW(){return ROLE()==='manager'}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{if(v==null||v==='')return 0;const s=String(v).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(',','.');const x=parseFloat(s);return isFinite(x)&&x>=0?x:0};
const f1=x=>Math.round(x*10)/10;
const rc=x=>{const f=Math.floor(x);return x-f>0.5?f+1:f};

 /* 31/12: createIcons() makes every icon again, the drawn ones too. When the page was drawn during a press, the icon under the finger was replaced and an iPhone dropped the press
   (the + had to be pressed twice). The drawn ones are left alone now */
 const icons=()=>{try{if(!window.lucide||!document.querySelector('i[data-lucide]'))return;const S=[...document.querySelectorAll('svg[data-lucide]')].map(s=>[s,s.getAttribute('data-lucide')]);S.forEach(([s])=>s.removeAttribute('data-lucide'));try{lucide.createIcons()}finally{S.forEach(([s,n])=>s.setAttribute('data-lucide',n))}}catch(e){}};
const HOT='#d9603b';

const SHAPES={I:{n:'مستقيمة',sides:['A']},L:{n:'شكل L',sides:['A','B']},U:{n:'شكل U',sides:['C','A','B']},O:{n:'صالة G',sides:['A','B','C','D']},P:{n:'مضلع',sides:['A','B','C','D','E']},R:{n:'دائرية',sides:['A']},X:{n:'شكل خاص',sides:[]}};
const CORNERS={R:[],X:[],L:[['A','B']],U:[['C','A'],['A','B']],O:[['A','B'],['B','C'],['D','A']],I:[]};
const cjoin=it=>GDEF[it.cjoin]?it.cjoin:'B';
const GDEF={B:{sides:['A','B','C','D'],corners:[['A','B'],['B','C'],['D','A']],ends:[['C','e'],['D','s']]},
 D:{sides:['A','B','C','D'],corners:[['A','B'],['C','D'],['D','A']],ends:[['B','e'],['C','s']]},
 M:{sides:['A','B','C1','C2','D'],corners:[['A','B'],['B','C1'],['C2','D'],['D','A']],ends:[['C1','e'],['C2','s']]},
 AA:{sides:['A1','A2','B','C1','C2','D'],corners:[['A2','B'],['B','C1'],['C2','D'],['D','A1']],ends:[['A1','e'],['A2','s'],['C1','e'],['C2','s']]},
 US:{sides:['D','A','B','C'],corners:[['D','A'],['A','B']],ends:[['D','s'],['B','e'],['C','s'],['C','e']]},
 LS:{sides:['A','B','C'],corners:[['A','B']],ends:[['A','s'],['B','e'],['C','s'],['C','e']]},
 LL:{sides:['A','B','C','D'],corners:[['A','B'],['C','D']],ends:[['A','s'],['B','e'],['C','s'],['D','e']]},
 /* 24/12 (his drawing): two Ls side by side, C-D on the left and A-B on the right, open between C and A; the opening is written (it.wood.gap) */
 LF:{sides:['A','B','C','D'],corners:[['A','B'],['D','C']],ends:[['A','s'],['B','e'],['C','e'],['D','s']]}};
const isLF=it=>it.shape==='O'&&cjoin(it)==='LF';
function rGeo(it){const len=num(it.ra)||900,c=Math.min(Math.max(num(it.ro)||0,1),len*.98),k=c/len;let lo=1e-6,hi=Math.PI-1e-6;for(let i=0;i<60;i++){const m=(lo+hi)/2;if(Math.sin(m)/m>k)lo=m;else hi=m}const th=lo+hi,Rr=len/th;return{len,c,R:Rr,D:2*Rr,th,al:2*Math.PI-th}}
/* 24/12: the version of a salon — 'w' wood only, 'f' foam only (02b-salon-kind.js) */
const sW=it=>!!it&&it.sv==='w',sF=it=>!!it&&it.sv==='f';
function syncR(it){if(it.fx)fxSync(it);if(it.shape==='R'){if(it.ra==null)it.ra='900';if(it.ro==null)it.ro='120';it.wood=it.wood||{};it.wood.A=String(num(it.ra)||900)}}
const LET='ABCDEFGHIJK',pN=it=>Math.min(12,Math.max(3,+it.pn||6));
function polyAng(it){const n=pN(it);return 180-360/n}
function sidesOf(it){if(it.shape==='X')return it.xs||[];/* 30/12: 26d-odd.js */if(it.shape==='P')return LET.slice(0,pN(it)-1).split('');return it.shape==='O'?GDEF[cjoin(it)].sides:(SHAPES[it.shape]||{sides:[]}).sides}
function cornersOf(it){if(it.shape==='P')return[];if(it.shape==='O')return GDEF[cjoin(it)].corners;return CORNERS[it.shape]}
function endsOf(it){if(it.shape==='X')return it.xe||[];if(it.shape==='P'){const sd=sidesOf(it);return[[sd[0],'s'],[sd[sd.length-1],'e']]}if(it.shape==='O')return GDEF[cjoin(it)].ends;return ENDS[it.shape]}
/* decoration space (قطعة ديكور) — decision of 10/12: an empty wooden space at an open end, part of the side's wood, with no foam;
   an armrest or a box may follow it. eKind = the piece at the end (arm, box or none), eDecor = the space length, eW = the piece width */
const eKind=(it,e)=>{if(sF(it))return 'none';const t=(it.etype||{})[e]||'arm';return t==='decor'?((it.dafter||{})[e]||'none'):t};
const eDecor=(it,e)=>!sF(it)&&((it.etype||{})[e]==='decor')?num((it.dlen||{})[e]):0;
const eW=(it,e)=>eKind(it,e)==='none'?0:num((it.ends||{})[e]);
const ENDS={X:[],R:[['A','s'],['A','e']],I:[['A','s'],['A','e']],L:[['A','s'],['B','e']],U:[['C','s'],['B','e']],O:[]};
const CTYPE={
 table:{n:'مربعة خشبية',d:'بوكس في الزاوية',svg:'<rect x="20" y="10" width="34" height="34" fill="currentColor"/>'},
 cushion:{n:'إسفنج زاوية',d:'قطعة إسفنج كاملة بدون بوكس',svg:'<path d="M18 6h38v28l-12 12H18z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>'},
 tri:{n:'مثلثة',d:'بوكس مثلث + إسفنج مقصوص',svg:'<path d="M18 6h22L18 28z" fill="currentColor"/><path d="M40 6h16v28l-12 12H18V28z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>'},
 poly:{n:'مائلة',d:'قطع مائل + إسفنج زاوية',svg:''},
 pass:{n:'تداخل',d:'إسفنج يمر فوق الآخر',svg:'<rect x="6" y="10" width="62" height="14" fill="none" stroke="currentColor" stroke-width="3"/><rect x="54" y="24" width="14" height="26" fill="none" stroke="currentColor" stroke-width="3"/>'}};
const ICON={
 X:'<svg viewBox="0 0 72 56"><path d="M24 5h42v12H36v8H22v14h44v12H8V21h16z" fill="currentColor" opacity=".8"/></svg>',
 R:'<svg viewBox="0 0 72 56"><path d="M24 50A22 22 0 1 1 48 50" fill="none" stroke="currentColor" stroke-width="9" opacity=".8"/></svg>',
 P:'<svg viewBox="0 0 72 56"><path d="M22 48L8 28L22 8H50L64 28L50 48" fill="none" stroke="currentColor" stroke-width="8" stroke-linejoin="round" opacity=".8"/></svg>',
 salon:'<svg viewBox="0 0 72 56" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"><path d="M6 22h60v22H6z"/><path d="M10 22v-8h52v8"/><path d="M12 44v6M60 44v6"/></svg>',
 curtain:'<svg viewBox="0 0 72 56" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6h60"/><path d="M12 6c0 16 6 30 14 44M20 6c0 14 4 28 10 44"/><path d="M60 6c0 16-6 30-14 44M52 6c0 14-4 28-10 44"/></svg>',
 other:'<svg viewBox="0 0 72 56" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"><path d="M36 4l21 11v25L36 52 15 40V15z"/><path d="M15 15l21 11 21-11M36 26v26M46.500 28v11M41.500 36l10-5"/></svg>',
 I:'<svg viewBox="0 0 72 56"><rect x="6" y="20" width="60" height="14" rx="2" fill="currentColor" opacity=".8"/></svg>',
 L:'<svg viewBox="0 0 72 56"><path d="M6 6h60v44H52V20H6z" fill="currentColor" opacity=".8"/></svg>',
 U:'<svg viewBox="0 0 72 56"><path d="M6 6h60v44H52V20H20v30H6z" fill="currentColor" opacity=".8"/></svg>',
 O:'<svg viewBox="0 0 72 56"><path d="M6 6h60v44H6zM20 20v16h32V20z" fill="currentColor" fill-rule="evenodd" opacity=".8"/></svg>'};

/* ---------- storage ---------- */
const load=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v??d}catch(e){return d}};
const store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(k==='asalat-orders'?ordKeep(v):v))}catch(e){}};
/* 22/12: an archived order kept in the phone's big storage (asalatArc, backend.js) and already sent is not written again in the
   small one (localStorage, about 5 MB): opening and saving stay as quick with a thousand archived orders as with none */
function ordKeep(L){try{return L.filter(o=>!(o.arc&&!dirty[keyOf('orders',o.id)]&&window.asalatArc&&asalatArc.has(o.id)))}catch(e){return L}}
let settings=Object.assign({depth:'75',height:'27',corner:'80',arm:'10',box:'40',backT:'4',backH:'78',frontH:'17',frontGap:'3',company:'أصالة مكناس'},load('asalat-settings',{}));
let orders=load('asalat-orders',[]);if(!settings.font)settings.font='l';
const FZ={n:1,l:1.15,xl:1.32};function applyFont(){document.documentElement.style.setProperty('--fs',String(FZ[prefs.font]||1));document.body.style.zoom=''}
const HW={hook:'هوك',wave:'ويفي',other:'أخرى'};
const LCOL=['#b9a27a','#e6dfcc','#9fb3c8'];
const newCurtain=()=>({type:'curtain',room:'',width:'',height:'',mount:'rail',hw:'hook',hwOther:'',splits:['1','1','1'],layers:'1',fabrics:['','',''],note:'',uid:'i'+rid(10)});
const CSH={I:'مستقيمة',L:'شكل L',U:'شكل U',P:'مضلعة',R:'دائرية'};
const cshape=it=>CSH[it.cshape]?it.cshape:'I',cpn=it=>Math.min(8,Math.max(3,+it.cpn||3));
function cSegs(it){const k=cshape(it);return k==='L'?['A','B']:k==='U'?['A','B','C']:k==='P'?'ABCDEFGH'.slice(0,cpn(it)).split(''):k==='R'?['A']:[]}
function cTotal(it){const k=cshape(it);if(k==='I')return num(it.width);return cSegs(it).reduce((t,x)=>t+num((it.cs||{})[x]),0)}
/* decision of 11/12: a round (arc) curtain is entered by its arc length only — no opening width; the top view is illustrative */
function arcCheck(it){return num((it.cs||{}).A)?{ok:true}:{ok:false,msg:'أدخل طول القوس.'}}
function cArc(it){const len=num((it.cs||{}).A)||300,th=2.4;return{len,th,R:len/th}}
function cPlanSVG(it,W,H){const k=cshape(it);if(k==='I')return'';if(k==='R'&&!arcCheck(it).ok)return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Tajawal, Arial, sans-serif"><text x="${W/2}" y="${H/2}" text-anchor="middle" font-size="15" fill="#b3261e">أدخل طول القوس</text></svg>`;const segs=cSegs(it),L=x=>num((it.cs||{})[x])||100,P=[],lab=[];let g='';
 if(k==='R'){const a=cArc(it),n=48;for(let i=0;i<=n;i++){const ph=-Math.PI/2-a.th/2+a.th*i/n;P.push([a.R*Math.cos(ph),a.R*Math.sin(ph)])}lab.push({p:[0,-a.R],t:'طول القوس '+f1(a.len)+'‎ cm',n:[0,-1]})}
 else{const turns={L:[0,90],U:[-90,0,90]}[k];const n=segs.length,t=180/(n+1);let x=0,y=0;P.push([0,0]);segs.forEach((s2,i)=>{const deg=k==='P'?-(n-1)*t/2+i*t:turns[i],r=deg*Math.PI/180,u=[Math.cos(r),Math.sin(r)],l=L(s2),m=[x+u[0]*l/2,y+u[1]*l/2];x+=u[0]*l;y+=u[1]*l;P.push([x,y]);lab.push({p:m,t:s2+' '+(num((it.cs||{})[s2])?f1(num(it.cs[s2]))+'‎ cm':'؟'),n:[u[1],-u[0]]})})}
 const xs=P.map(p=>p[0]),ys=P.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),pad=56,sc=Math.min((W-pad*2)/(x1-x0||1),(H-pad*2)/(y1-y0||1)),ox=(W-(x1-x0)*sc)/2-x0*sc,oy=(H-(y1-y0)*sc)/2-y0*sc,X=p=>[(p[0]*sc+ox).toFixed(1),(p[1]*sc+oy).toFixed(1)];
 g+=`<path d="M${P.map(p=>X(p).join(' ')).join('L')}" fill="none" stroke="#262b3d" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
 g+=lab.map(l=>{const q=X(l.p),an=l.ch?'middle':l.n[0]>.5?'start':l.n[0]<-.5?'end':'middle',x=+q[0]+l.n[0]*(l.ch?0:12),y=+q[1]+l.n[1]*20;return `<text x="${x}" y="${y+5}" text-anchor="${an}" font-size="14" font-weight="700" fill="#d9603b" paint-order="stroke" stroke="#ffffff" stroke-width="4">${esc(l.t)}</text>`}).join('');
 g+=`<text x="${W/2}" y="${H-10}" text-anchor="middle" font-size="12" fill="#5d6680">${k==='R'?'شكل توضيحي · طول القوس '+f1(cTotal(it)||0)+'‎ cm':'منظر من الأعلى · المجموع '+f1(cTotal(it)||0)+'‎ cm'}</text>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Tajawal, Arial, sans-serif"><defs><marker id="cpa" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#d9603b"/></marker></defs>${g}</svg>`}
/* decision of 11/12: each layer is one panel or two (it.splits); an older single «split» becomes the front layer's */
function cSplits(it){if(!Array.isArray(it.splits))it.splits=[it.split==='2'?'2':'1','1','1'];while(it.splits.length<3)it.splits.push('1');return it.splits}
/* curtain icons (style «ستارة مع حلقات»): rings on the rail, the panel(s) below, back layers peeking behind */
function cIco(layers,split,c0){const C=[c0||LCOL[0],LCOL[1],LCOL[2]],K='#3b3b3b';let s='<line x1="4" y1="6" x2="64" y2="6" stroke="'+K+'" stroke-width="2.6" stroke-linecap="round"/>';
 const pan=(x,w,y,h,c)=>{const n=Math.max(3,Math.round(w/8));let r='';for(let i=0;i<n;i++)r+=`<circle cx="${(x+4+i*(w-8)/(n-1)).toFixed(1)}" cy="${y}" r="2.2" fill="none" stroke="${K}" stroke-width="1.3"/>`;r+=`<path d="M${x} ${y+2} H${x+w} L${x+w-2} ${y+h} H${x+2} Z" fill="${c}"/>`;for(let i=1;i<n;i++){const xx=x+i*w/n;r+=`<line x1="${xx.toFixed(1)}" y1="${y+3}" x2="${xx.toFixed(1)}" y2="${y+h-1}" stroke="#fff" stroke-opacity=".45" stroke-width="1"/>`}return r};
 if(split)s+=split==='1'?pan(8,52,9,33,C[0]):pan(4,20,9,33,C[0])+pan(44,20,9,33,C[0]);else for(let i=layers-1;i>=0;i--){const o=i*6;s+=pan(6+o,40,9,32-o*.6,C[i])}
 return `<svg viewBox="0 0 68 48" aria-hidden="true" style="width:68px;height:48px">${s}</svg>`}
/* decision of 11/12: per layer — supplier code, where the layer ends (above the floor by X cm · under the cushions level · none) and the opening side.
   A layer that ends under the cushions level is 85 cm shorter than the curtain; one above the floor is shorter by its gap */
/* «بطول القماش» (none): the fabric keeps its own length, not cut (11/12) */
const LEND={floor:'فوق الأرض',cush:'تحت مستوى المخدات',none:'بطول القماش'},LDIR={mid:'من الوسط',right:'إلى اليمين',left:'إلى اليسار'},CUSH_DROP=85;
function cLay(it,j){const a=k=>{if(!Array.isArray(it[k]))it[k]=['','',''];while(it[k].length<3)it[k].push('');return it[k]};return{code:a('fcode')[j],end:a('lend')[j]||'none',gap:a('lgap')[j],dir:cSplits(it)[j]==='2'?'mid':(a('ldir')[j]||'right')}}
function cLayLen(it,j){const h=num(it.height),l=cLay(it,j);if(!h)return 0;return Math.max(0,h-(l.end==='cush'?CUSH_DROP:l.end==='floor'?num(l.gap):0))}
function ensureC(it){cSplits(it);['fcode','lend','lgap','ldir'].forEach(k=>{if(!Array.isArray(it[k]))it[k]=['','',''];while(it[k].length<3)it[k].push('')});if(!it.hw)it.hw='hook';if(it.hwOther==null)it.hwOther='';if(!Array.isArray(it.fabrics))it.fabrics=['','',''];while(it.fabrics.length<3)it.fabrics.push('')}
const hwName=it=>it.hw==='other'?(it.hwOther||'أخرى'):HW[it.hw]||'—';
const layerName=i=>i===0?'الطبقة 1 (الأمامية)':'الطبقة '+(i+1);
/* decision of 11/12: on the sheet, one small drawing per layer (rail + its panel or its two panels), with the layer's name and split beside it */
function curtainLayersH(it){return Math.min(3,+it.layers||1)*130+12}
function curtainLayersSVG(it,W){ensureC(it);const n=Math.min(3,+it.layers||1),sp=cSplits(it),H=curtainLayersH(it),LW=300,x0=30,dw=W-LW-x0-20;let g='';
 for(let j=0;j<n;j++){const y=14+j*130,hh=100,ly=cLay(it,j),lh=cLayLen(it,j);g+=`<line x1="${x0-8}" y1="${y}" x2="${x0+dw+8}" y2="${y}" stroke="#262b3d" stroke-width="${it.mount==='rod'?6:4}" stroke-linecap="round"/>`;
  const pan=(x,ww)=>{let o=`<rect x="${x}" y="${y+5}" width="${ww}" height="${hh}" fill="${LCOL[j]}" stroke="#7a6a50" stroke-width="1"/>`;for(let px=x+10;px<x+ww-4;px+=14)o+=`<line x1="${px}" y1="${y+7}" x2="${px}" y2="${y+hh+3}" stroke="#ffffff" stroke-opacity=".45"/>`;return o};
  g+=sp[j]==='2'?pan(x0,dw*.42)+pan(x0+dw*.58,dw*.42):pan(x0,dw);
  const lx=W-16;g+=`<rect x="${lx-14}" y="${y+22}" width="14" height="14" rx="3" fill="${LCOL[j]}" stroke="#7a6a50" stroke-width="1"/><text x="${lx-22}" y="${y+34}" text-anchor="start" direction="rtl" font-size="16" font-weight="700" fill="#16203a">${layerName(j)}</text><text x="${lx-22}" y="${y+56}" text-anchor="start" direction="rtl" font-size="15" fill="#16203a">${esc(it.fabrics[j]||'القماش لم يُحدَّد')}${ly.code?' · '+esc(ly.code):''}</text><text x="${lx-22}" y="${y+78}" text-anchor="start" direction="rtl" font-size="15" font-weight="700" fill="#3E5C55">${sp[j]==='2'?'قطعتان':'قطعة واحدة'} · ${LDIR[ly.dir]}</text><text x="${lx-22}" y="${y+100}" text-anchor="start" direction="rtl" font-size="14" fill="#16203a">${ly.end==='none'?'بطول القماش · بدون قص':ly.end==='cush'?'الطول '+f1(lh)+' cm · تحت مستوى المخدات':'الطول '+f1(lh)+' cm · '+f1(num(ly.gap))+' cm فوق الأرض'}</text>`}
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="direction:ltr" font-family="Tajawal, sans-serif">${g}</svg>`}
function curtainSVG(it,W,H){ensureC(it);const w=cTotal(it),h=num(it.height),n=Math.min(3,+it.layers||1);
 const x0=34,x1=W-64,y0=50,y1=H-58,aw=x1-x0,ah=y1-y0,ratio=w&&h?w/h:1.15;let rw,rh;if(aw/ah>ratio){rh=ah;rw=ah*ratio}else{rw=aw;rh=aw/ratio}
 const xL=x0+(aw-rw)/2,yT=y0,R=Math.round;let g='';
 g+=`<defs><marker id="ca" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#d9603b"/></marker></defs>`;
 const yy=yT+8,hh=rh-8,panel=(x,ww,i)=>{let o=`<rect x="${x}" y="${yy}" width="${ww}" height="${hh}" fill="${LCOL[i]}" stroke="#7a6a50" stroke-width="1"/>`;for(let px=x+10;px<x+ww-4;px+=14)o+=`<line x1="${px}" y1="${yy+2}" x2="${px}" y2="${yy+hh-2}" stroke="#ffffff" stroke-opacity=".45"/>`;return o};
 const badge=(cx,i)=>`<circle cx="${cx}" cy="${yy+hh-16}" r="11" fill="#ffffff" stroke="#16203a"/><text x="${cx}" y="${yy+hh-11}" text-anchor="middle" font-size="13" font-weight="700" fill="#16203a">${i+1}</text>`;
 const sp=cSplits(it);for(let i=n-1;i>=0;i--){if(sp[i]!=='2'){g+=panel(xL,rw,i)+badge(xL+rw/2+(i-(n-1)/2)*26,i)}else{const f=(0.2+(n-1-i)*0.1)*rw;g+=panel(xL,f,i)+panel(xL+rw-f,f,i)+badge(xL+f/2,i)+badge(xL+rw-f/2,i)}}
 const rod=it.mount==='rod';g+=`<line x1="${xL-10}" y1="${yT+4}" x2="${xL+rw+10}" y2="${yT+4}" stroke="#262b3d" stroke-width="${rod?6:4}" stroke-linecap="round"/>`;
 if(rod)g+=`<circle cx="${xL-12}" cy="${yT+4}" r="6" fill="#262b3d"/><circle cx="${xL+rw+12}" cy="${yT+4}" r="6" fill="#262b3d"/>`;
 if(it.hw==='hook')for(let px=xL+8;px<xL+rw-4;px+=14)g+=`<circle cx="${px}" cy="${yT+9}" r="2.5" fill="#262b3d"/>`;
 if(it.hw==='wave'){let d=`M${xL} ${yT+10}`;for(let px=xL;px<xL+rw;px+=16)d+=` q8 8 16 0`;g+=`<path d="${d}" fill="none" stroke="#262b3d" stroke-width="2"/>`}
 g+=`<text x="${xL+rw/2}" y="${yT-12}" text-anchor="middle" font-size="14" font-weight="700" fill="#16203a">${rod?'عمود':'سكة'} · ${esc(hwName(it))}</text>`;
 const yb=yT+rh+22;g+=`<line x1="${xL}" y1="${yb}" x2="${xL+rw}" y2="${yb}" stroke="#d9603b" stroke-width="2.5" marker-start="url(#ca)" marker-end="url(#ca)"/><text x="${xL+rw/2}" y="${yb+20}" text-anchor="middle" font-size="15" font-weight="700" fill="#d9603b">العرض ${w?f1(w)+'‎ cm':'؟'}</text>`;
 const xr=xL+rw+26;g+=`<line x1="${xr}" y1="${yT+8}" x2="${xr}" y2="${yT+rh}" stroke="#d9603b" stroke-width="2.5" marker-start="url(#ca)" marker-end="url(#ca)"/><text x="${xr+20}" y="${yT+rh/2}" text-anchor="middle" font-size="15" font-weight="700" fill="#d9603b" transform="rotate(-90 ${xr+20} ${yT+rh/2})">الارتفاع ${h?f1(h)+'‎ cm':'؟'}</text>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Tajawal, Arial, sans-serif">${g}</svg>`}
function curtainSheet(it){ensureC(it);const n=Math.min(3,+it.layers||1);
 return `<div class="sheet"><h3>المقاسات والتركيب</h3><table><tr><td>المكان</td><td>${esc(it.room||'—')}</td></tr><tr><td>الشكل</td><td>${CSH[cshape(it)]}${cshape(it)==='P'?' · '+cpn(it)+' أجزاء':''}</td></tr>${cSegs(it).map(k=>`<tr><td>${cshape(it)==='R'?'طول القوس':'الجزء '+k}</td><td class="n">${num((it.cs||{})[k])?f1(num(it.cs[k]))+'‎ cm':'ناقص'}</td></tr>`).join('')}<tr><td>العرض الكلي</td><td class="n">${cTotal(it)?f1(cTotal(it))+'‎ cm':'ناقص'}</td></tr><tr><td>الارتفاع</td><td class="n">${num(it.height)?f1(num(it.height))+'‎ cm':'ناقص'}</td></tr><tr><td>التركيب</td><td>${it.mount==='rod'?'عمود':'سكة'}</td></tr><tr><td>نوع الحديد</td><td>${esc(hwName(it))}</td></tr><tr><td>عدد الطبقات</td><td>${n}</td></tr></table></div>
 <div class="sheet"><h3>قماش كل طبقة</h3><table>${Array.from({length:n},(_,i)=>`<tr><td><span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:${LCOL[i]};border:1px solid #7a6a50;vertical-align:-2px;margin-inline-end:6px"></span>${layerName(i)}</td><td>${esc(it.fabrics[i]||'لم يُحدَّد')}</td></tr>`).join('')}</table></div>${it.note?`<div class="sheet"><h3>ملاحظات</h3><div>${esc(it.note)}</div></div>`:''}`}
const EMIRATES=['أبوظبي','دبي','الشارقة','عجمان','أم القيوين','رأس الخيمة','الفجيرة'];
const dn=c=>(c&&(c.nick||c.name))||'بدون اسم';
const snap=c=>({nick:c.nick||'',name:c.name||'',phone:c.phone||'',emirate:c.emirate||''});
const waNum=p=>{let d=String(p||'').replace(/\D/g,'');if(d.startsWith('00'))d=d.slice(2);if(d.startsWith('0'))d='971'+d.slice(1);return d};
const blank=()=>({id:'o'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),client:{nick:'',name:'',phone:'',emirate:''},items:[],updated:'',status:'draft',clientId:null});
let order=load('asalat-draft',null)||blank();
let view='home',step=0,edit=null,sstep=0,tab='wood',selC=0,curClient=null;
let clients=load('asalat-clients',[]);let trash=load('asalat-trash',{o:[],c:[]});const DAY=864e5,KEEP=30;
function splitTrash(kind){const arr=kind==='o'?orders:clients,del=arr.filter(x=>x.deleted),live=arr.filter(x=>!x.deleted),ids=new Set(del.map(x=>x.id)),liveIds=new Set(live.map(x=>x.id));trash[kind]=[...del,...trash[kind].filter(x=>!ids.has(x.id)&&!liveIds.has(x.id)&&(!DB||!dbReadyK(kind)))].sort((a,b)=>b.deleted-a.deleted);if(kind==='o')orders=live;else clients=live;store('asalat-trash',trash);purge()}
function dbReadyK(k){return k==='o'?dbReady:cliReady}
function colOf(k){return k==='o'?'orders':'clients'}
function hardDel(k,id){if(k==='o'&&prKeep(id)){toast('هذه الطلبية فيها عقد أو دفعات: تبقى محفوظة ولا تُحذف نهائياً');return}const gone=trash[k].find(x=>x.id===id);if(k==='o'&&gone){allMedia(gone).forEach(m=>dropMedia(m));(gone.shares||[]).forEach(sh=>{if(DB)DB.doc('shares/'+sh.sid).delete().catch(()=>{})})}clearDirty(colOf(k),id);trash[k]=trash[k].filter(x=>x.id!==id);store('asalat-trash',trash);if(DB){const c=colOf(k);inflight++;updSync();writing=writing.then(()=>DB.collection(c).doc(id).delete()).catch(()=>{}).finally(()=>{inflight--;updSync()})}}
/* empty the bin at once: everything leaves the list now, one request per 100 documents, and the server copies still
   on their way out are not merged back meanwhile (they used to come back and leave one by one) */
const GONE=new Set();
function hardDelMany(k,ids){if(k==='o'){const n=ids.length;ids=ids.filter(id=>!prKeep(id));if(ids.length<n)setTimeout(()=>toast('الطلبيات التي فيها عقد أو دفعات بقيت محفوظة'),600)}if(!ids.length)return;const S=new Set(ids),col=colOf(k),paths=[];trash[k].filter(x=>S.has(x.id)).forEach(g=>{if(k==='o'){allMedia(g).forEach(m=>dropMedia(m));(g.shares||[]).forEach(sh=>paths.push('shares/'+sh.sid))}});
 ids.forEach(id=>{clearDirty(col,id);GONE.add(id);paths.push(col+'/'+id)});trash[k]=trash[k].filter(x=>!S.has(x.id));store('asalat-trash',trash);
 if(DB){inflight++;updSync();writing=writing.then(()=>DB.deleteMany?DB.deleteMany(paths):Promise.all(paths.map(p=>DB.doc(p).delete().catch(()=>{})))).catch(()=>{}).finally(()=>{ids.forEach(id=>GONE.delete(id));inflight--;updSync()})}}
function purge(){/* V6: no automatic deletion (TR06 rejected) */}
function trashIt(k,id){const arr=k==='o'?orders:clients,x=arr.find(y=>y.id===id);if(!x)return;x.deleted=Date.now();if(k==='o'){orders=orders.filter(y=>y.id!==id);store('asalat-orders',orders);if(order.id===id){order=blank();store('asalat-draft',order);edit=null;step=0}}else{clients=clients.filter(y=>y.id!==id);store('asalat-clients',clients)}trash[k].unshift(x);store('asalat-trash',trash);writeDoc(colOf(k),x,true)}
setTimeout(()=>{try{purge()}catch(e){}},0);
function untrash(k,id){const x=trash[k].find(y=>y.id===id);if(!x)return;delete x.deleted;delete x.vw;trash[k]=trash[k].filter(y=>y.id!==id);store('asalat-trash',trash);if(k==='o')upsertLocal(x);else{clients.unshift(x);store('asalat-clients',clients)}writeDoc(colOf(k),x,true)}let cdraft=null,cdirty=false,pendingView=null,cedit=false;
function leaveClient(to){if(cedit&&cdirty){pendingView=to;$('#dlg').hidden=false;$('#dlg [data-dlg=save]').focus();return false}cdraft=null;cedit=false;return true}
function commitClient(){if(!cdraft)return;if(cdraft.cno==null)delete cdraft.cno;document.querySelectorAll('[data-cf]').forEach(el=>{cdraft[el.dataset.cf]=el.value});const c=JSON.parse(JSON.stringify(cdraft));persistClient(c,true);syncOrdersFromClient(c);orders.filter(o=>o.clientId===c.id).forEach(o=>writeDoc('orders',o,true));cdraft=null;cdirty=false;cedit=false;toast('تم حفظ ملف الزبون')}
const openClient=c=>{cdraft=null;cdirty=false;cedit=false;curClient=c.id};
const hasContent=o=>o.items.length||o.client.name||o.client.nick||o.client.phone;
let DB=null,dbReady=false,cliReady=false,migrated=false,writing=Promise.resolve();const pends={};
const DEV=(()=>{let d=load('asalat-dev','');if(!d){d='d'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);store('asalat-dev',d)}return d})();
let dirty=load('asalat-dirty',{}),conflicts=load('asalat-conflicts',{}),orphans=load('asalat-orphans',[]);
const keyOf=(col,id)=>col+'/'+id,isDirty=(col,id)=>!!dirty[keyOf(col,id)];
const arcTouch=(col,id)=>{if(col==='orders'&&orders.some(o=>o.id===id&&o.arc))store('asalat-orders',orders)};
function markDirty(col,id){const was=dirty[keyOf(col,id)];dirty[keyOf(col,id)]=1;if(!was)arcTouch(col,id);store('asalat-dirty',dirty)}
function clearDirty(col,id){const was=dirty[keyOf(col,id)];delete dirty[keyOf(col,id)];store('asalat-dirty',dirty);if(was)arcTouch(col,id)}
function upsertLocal(o){const c=JSON.parse(JSON.stringify(o)),i=orders.findIndex(x=>x.id===o.id);if(i>=0){const ex=orders[i];if(ex.noFinal&&!c.noFinal){c.no=ex.no;c.noFinal=true}if((ex.rev||0)>(c.rev||0))c.rev=ex.rev;orders[i]=c}else orders.unshift(c);orders.sort((a,b)=>(b.ts||0)-(a.ts||0));store('asalat-orders',orders)}
function findLocal(col,id){const k=col==='orders'?'o':'c',arr=k==='o'?orders:clients;return arr.find(x=>x.id===id)||trash[k].find(x=>x.id===id)||null}
function setLocal(col,id,f){const k=col==='orders'?'o':'c';[k==='o'?orders:clients,trash[k]].forEach(a=>a.forEach(x=>{if(x.id===id)f(x)}));if(col==='orders'&&order.id===id){f(order);store('asalat-draft',order)}store(k==='o'?'asalat-orders':'asalat-clients',k==='o'?orders:clients);store('asalat-trash',trash)}
let inflight=0,mediaBusy=0,numbering=false;const fails=new Map(),pendGo={},chain={};
function busyKey(col,id){return isDirty(col,id)}
const strip=o=>{const c=JSON.parse(JSON.stringify(o||{}));delete c.rev;delete c.dev;delete c.ts;delete c.updated;delete c.resume;return JSON.stringify(c)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function pushDoc(col,id){const key=keyOf(col,id);if(conflicts[key])return;const local=findLocal(col,id);if(!local){clearDirty(col,id);return}
 const ref=DB.collection(col).doc(id);let lease=typeof ref.acquire==='function'?null:{acquired:true};for(let t=0;t<6&&!lease;t++){lease=await ref.acquire({holder:DEV,ttlMs:3000});if(lease&&lease.acquired)break;lease=null;await sleep(700+Math.random()*600)}
 if(!lease||!lease.acquired)throw Object.assign(new Error('busy'),{code:'busy'});
 const snap=typeof ref.get==='function'?await ref.get():{exists:false},remote=snap.exists?snap.data():null,cur=findLocal(col,id)||local;
 if(remote&&remote.id&&(remote.rev||0)!==(cur.rev||0)&&strip(remote)!==strip(cur)){conflicts[key]={col,id,theirs:JSON.parse(JSON.stringify(remote)),at:Date.now()};store('asalat-conflicts',conflicts);return}
 const c=JSON.parse(JSON.stringify(cur));delete c.resume;c.rev=((remote&&remote.rev)||0)+1;c.dev=DEV;await ref.set(c);setLocal(col,id,x=>{x.rev=c.rev});
 if(strip(findLocal(col,id))===strip(c))clearDirty(col,id)}
function writeDoc(col,o,now){if(!CANW())return;if(o&&o.id)markDirty(col,o.id);if(!DB){updSync();return}const key=keyOf(col,o.id);clearTimeout(pends[key]);
 const go=()=>{delete pendGo[key];delete pends[key];inflight++;updSync();chain[key]=(chain[key]||Promise.resolve()).then(()=>pushDoc(col,o.id)).then(()=>{fails.delete(key)}).catch(e=>{fails.set(key,{col,id:o.id});if(e&&e.code==='quota_exceeded')toast('المساحة ممتلئة، احذف بيانات قديمة')}).finally(()=>{inflight--;updSync()});writing=Promise.all([writing,chain[key]]).then(()=>{},()=>{})};
 if(now)go();else{pendGo[key]=go;pends[key]=setTimeout(go,1200);updSync()}}
function flushWrites(){Object.values(pendGo).forEach(f=>{try{f()}catch(e){}});if(DB)Object.keys(dirty).forEach(k=>{if(pendGo[k]||conflicts[k])return;const i=k.indexOf('/');writeDoc(k.slice(0,i),{id:k.slice(i+1)},true)});return Promise.all(Object.values(chain).map(p=>p.catch(()=>{})))}
/* the archive: ARC_OK = every archived order is here and checked with the server; what needs the whole list (backup, export,
   import, cleaning of old chats) waits for it */
let ARC_OK=false;
async function arcWait(ms=60000){const t=Date.now();while(!ARC_OK){if(!navigator.onLine||Date.now()-t>ms)throw Object.assign(new Error('archive'),{code:'archive'});await sleep(200)}}
function arcCached(){if(ARC_OK||!window.asalatArc||!window.AUTH||!AUTH.active())return;asalatArc.cached().then(L=>{if(ARC_OK||!L.length)return;const M=CANW(),have=new Set([...orders,...trash.o].map(o=>o.id)),raw=L.filter(o=>o&&o.id&&o.client&&Array.isArray(o.items)&&!have.has(o.id));if(!raw.length)return;
 if(!M){const s=new Set((CRAW.o||[]).map(o=>o.id));CRAW.o=[...(CRAW.o||orders),...raw.filter(o=>!s.has(o.id))]}
 raw.forEach(o=>{if(o.deleted)trash.o.push(M?o:cMaskOrders([o])[0])});orders=[...orders,...cMaskOrders(raw.filter(o=>!o.deleted))].sort((a,b)=>(b.ts||0)-(a.ts||0));store('asalat-orders',orders);
 if(['orders','clients','stats'].includes(view)&&!document.querySelector('#v6dlg:not([hidden])'))render(true)}).catch(()=>{})}
if(window.AUTH&&AUTH.ready)AUTH.ready.then(()=>{arcCached();AUTH.onChange(w=>{if(w==='signin')arcCached()})});
function mergeCol(col,remote,partial){const k=col==='orders'?'o':'c',local=[...(k==='o'?orders:clients),...trash[k]],lm=new Map(local.map(x=>[x.id,x])),ids=new Set(),out=[],push=[];
 remote.forEach(r=>{if(GONE.has(r.id))return;ids.add(r.id);const l=lm.get(r.id);out.push(l&&CANW()&&isDirty(col,r.id)?l:JSON.parse(JSON.stringify(r)))});
 local.forEach(l=>{if(ids.has(l.id))return;if(CANW()&&(isDirty(col,l.id)||!l.rev)){/* 27/12: only the manager writes: a worker keeps nothing that the server no longer gives him */out.push(l);push.push(l)}else if(partial&&l.arc)out.push(l)});
 const live=out.filter(x=>!x.deleted),del=out.filter(x=>x.deleted).sort((a,b)=>b.deleted-a.deleted);trash[k]=del;
 if(k==='o'){orders=live.sort((a,b)=>(b.ts||0)-(a.ts||0));store('asalat-orders',orders)}else{clients=live;store('asalat-clients',clients)}store('asalat-trash',trash);try{purge()}catch(e){}return push}
function resolveConflict(key,choice){const cf=conflicts[key];if(!cf)return;delete conflicts[key];store('asalat-conflicts',conflicts);
 if(choice==='mine'){setLocal(cf.col,cf.id,x=>{x.rev=cf.theirs.rev||0});writeDoc(cf.col,{id:cf.id},true);toast('سيتم اعتماد نسختك')}
 else{const t=cf.theirs,k=cf.col==='orders'?'o':'c',rep=a=>a.map(x=>x.id===t.id?JSON.parse(JSON.stringify(t)):x);if(k==='o'){orders=rep(orders);trash.o=rep(trash.o);if(order.id===t.id){order=JSON.parse(JSON.stringify(t));store('asalat-draft',order)}}else{clients=rep(clients);trash.c=rep(trash.c)}clearDirty(cf.col,cf.id);mergeCol(cf.col,[...(k==='o'?orders:clients),...trash[k]]);toast('تم اعتماد النسخة الأخرى')}
 render(true)}
function conflictBox(){const ks=Object.keys(conflicts);if(!ks.length)return'';return ks.map(k=>{const cf=conflicts[k],l=findLocal(cf.col,cf.id),nm=cf.col==='orders'?'طلبية '+dn((l||cf.theirs).client):'زبون '+dn(l||cf.theirs);return `<div class="warn conf" role="alert"><b>تعارض في التعديل: ${esc(nm)}</b><p style="margin:4px 0 8px">عُدّلت من جهاز آخر بعد آخر مزامنة لهذا الجهاز. اختر النسخة المعتمدة:</p><div class="row" style="margin-top:0"><button class="btn" data-conf="${esc(k)}|mine">اعتماد نسختي</button><button class="btn" data-conf="${esc(k)}|theirs">اعتماد النسخة الأخرى</button></div></div>`}).join('')}
async function assignNos(){if(!CANW()||!DB||!navigator.onLine||numbering||!dbReady)return;const need=[...orders,...trash.o].filter(o=>!o.noFinal&&hasContent(o)&&!oWait(o));if(!need.length)return;numbering=true;updSync();let again=false;
 try{const ref=DB.doc('meta/counter'),ls=await ref.acquire({holder:DEV,ttlMs:5000});if(!ls||!ls.acquired){again=true;return}
  const all=(await DB.collection('orders').get()).docs.map(d=>d.data()).filter(o=>o&&o.id),snap=await ref.get();
  const used=new Map();all.filter(o=>o.noFinal&&o.no).forEach(o=>used.set(+o.no,o.id));let next=Math.max(+settings.numStart||1,(snap.exists&&+snap.data().next)||1,...[...used.keys()].map(n=>n+1),1);
  const cand=[...new Map([...all.filter(o=>!o.noFinal&&o.client&&Array.isArray(o.items)&&!oWait(o)),...need].map(o=>[o.id,o])).values()].filter(o=>!o.noFinal&&!(used.size&&[...used.values()].includes(o.id))).sort((a,b)=>(a.ts||0)-(b.ts||0));
  const legacy=new Map();cand.forEach(o=>{if(o.no)legacy.set(+o.no,(legacy.get(+o.no)||[]).concat(o.id))});
  for(const o of cand){let n=+o.no||0;if(!(n&&!used.has(n)&&legacy.get(n)[0]===o.id))n=next++;used.set(n,o.id);next=Math.max(next,n+1);
   if(findLocal('orders',o.id))setLocal('orders',o.id,x=>{x.no=n;x.noFinal=true;x.noFmt={p:settings.numPrefix==null?'#':settings.numPrefix,d:+settings.numPad||3}});else{const c=JSON.parse(JSON.stringify(o));c.no=n;c.noFinal=true;c.noFmt={p:settings.numPrefix==null?'#':settings.numPrefix,d:+settings.numPad||3};mergeCol('orders',[...orders,...trash.o,c])}writeDoc('orders',{id:o.id},true)}
  await ref.set({next,at:Date.now(),by:DEV});await flushWrites()}catch(e){again=true}finally{numbering=false;updSync();if(again)setTimeout(assignNos,3000);if(['home','orders','order'].includes(view))render(true)}}
function syncState(){if(Object.keys(conflicts).length)return['bad','تعارض يحتاج قرارك','triangle-alert'];if(!DB)return['local','محفوظة على هذا الجهاز فقط','hard-drive'];
 const pend=Object.keys(dirty).length||mediaPending();if(!navigator.onLine)return['wait',pend?'محفوظة محلياً · بانتظار الاتصال':'بانتظار الاتصال','wifi-off'];
 if(inflight||Object.keys(pendGo).length||mediaBusy||numbering)return['save','جارٍ الحفظ والمزامنة…','loader'];if(fails.size||mediaFailed()||(dbReady&&pend))return['bad','فشل المزامنة · ستُعاد المحاولة','cloud-alert'];
 if(!dbReady||!cliReady)return['save','جارٍ الاتصال…','loader'];return['ok','محفوظة ومتزامنة','cloud-check']}
function updSync(){const el=document.getElementById('syncb');if(!el)return;const[k,t,ic]=syncState(),pend=Object.keys(dirty).length||mediaPending();if(k==='ok'&&Date.now()-(prefs.lastSync||0)>30000){prefs.lastSync=Date.now();savePrefs()}
 const ua=document.getElementById('ualert');if(ua){const h=unsyncAlert();if(ua.innerHTML!==h){ua.innerHTML=h;icons()}}
 const st=k+(bkBusy?'b':'');if(el.dataset.k===st&&el.textContent===t)return;el.dataset.k=st;el.hidden=!Object.keys(conflicts).length;/* decision of 11/12: sync works in the background — no floating banner; only a conflict (it needs the manager's choice) shows here. The order header still shows its own sync state *//* decision of 09/12: no banner while saving normally, only when something is wrong */el.className='syncb '+k+((k==='bad'||(k==='wait'&&pend))?' alert':'');el.innerHTML=`<i data-lucide="${bkBusy&&k==='ok'?'archive':ic}"></i><span></span>`;el.querySelector('span').textContent=bkBusy&&k==='ok'?'جارٍ النسخ الاحتياطي…':t;icons()}
addEventListener('online',()=>{fails.clear();flushWrites();retryMedia();cleanOrphans();assignNos();updSync()});addEventListener('offline',updSync);setInterval(()=>{if(navigator.onLine&&DB&&(fails.size||Object.keys(dirty).length||mediaFailed()||orphans.length)){fails.clear();flushWrites();retryMedia();cleanOrphans()}updSync()},20000);
function persist(o,now){if(o&&o.visit_){vsKeep(o);return}if(!hasContent(o))return;upsertLocal(o);writeDoc('orders',o,now);if(!o.noFinal){clearTimeout(persist.t);persist.t=setTimeout(assignNos,1500)}}
function upsertClient(c){const i=clients.findIndex(x=>x.id===c.id);if(i>=0)clients[i]=c;else clients.unshift(c);store('asalat-clients',clients)}
function persistClient(c,now){if(!c.cno&&!c.mergedInto)assignCno(c);c.ts=Date.now();upsertClient(c);writeDoc('clients',c,now)}
const digits=x=>String(x||'').replace(/\D/g,'');
const newClient=src=>({id:'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),nick:src.nick||'',name:src.name||'',phone:src.phone||'',phone2:'',emirate:src.emirate||'',address:'',map:'',note:'',ts:Date.now()});
function findClient(src){const ph=digits(src.phone);if(ph.length>=8){const m=clients.find(c=>digits(c.phone)===ph||digits(c.phone2)===ph);if(m)return m}if(src.name||src.nick){const n=(src.name||'').trim(),k=(src.nick||'').trim();return clients.find(c=>((n&&(c.name||'').trim()===n)||(!n&&k&&(c.nick||'').trim()===k))&&(!ph||!digits(c.phone)))}return null}
function linkClient(){const oc=order.client;if(!oc.name&&!oc.nick&&!oc.phone)return;let c=order.clientId&&clients.find(x=>x.id===order.clientId);
 if(!c){c=findClient(oc)||newClient(oc);order.clientId=c.id}
 c.nick=oc.nick||'';c.name=oc.name||'';c.phone=oc.phone||'';c.emirate=oc.emirate||'';persistClient(c);save()}
/* decision of 12/12: an edit of the client reaches every order of that client (drafts, saved, delivered, and those in the bin) */
function syncOrdersFromClient(c){const s=snap(c),same=o=>JSON.stringify(snap(o.client||{}))===JSON.stringify(s);
 orders.forEach(o=>{if(o.clientId===c.id&&!same(o)){o.client=snap(c);upsertLocal(o);writeDoc('orders',o)}});
 let tc=false;trash.o.forEach(o=>{if(o.clientId===c.id&&!same(o)){o.client=snap(c);tc=true;writeDoc('orders',o,true)}});if(tc)store('asalat-trash',trash);if(order.clientId===c.id){order.client=snap(c);store('asalat-draft',order)}}
function migrate(){if(migrated)return;migrated=true;setTimeout(fixCnos,800);orders.forEach(o=>{if(o.clientId||(!o.client.name&&!o.client.nick&&!o.client.phone))return;let c=findClient(o.client);if(!c){c=newClient(o.client);persistClient(c)}o.clientId=c.id;upsertLocal(o);writeDoc('orders',o)})}
const save=()=>{lastEdit={id:order.id,t:Date.now()};refreshMissing(order);order.updated=new Date().toLocaleString('ar-MA');order.ts=Date.now();store('asalat-draft',order);persist(order)};
try{if(window.claude&&claude.use)claude.use('db').then(d=>{DB=d;if(!DB)return;if(WM)return;subStaff();subSettings();subBackups();subUsers();subFollows();if(session){const u=me();if(u)acTouch(u)}let tm=setTimeout(()=>{if(!dbReady&&view!=='new')toast('تعذّر الوصول إلى الطلبيات المحفوظة الآن')},10000);
 DB.collection('orders').onSnapshot(snap=>{const part=!!snap.metadata.partial;let raw=snap.docs.map(x=>x.data()).filter(o=>o&&o.id&&o.client&&Array.isArray(o.items));if(!CANW()&&part&&CRAW.o){const s=new Set(raw.map(o=>o.id));raw=[...raw,...CRAW.o.filter(o=>o.arc&&!s.has(o.id))]}
  if(!part)ARC_OK=true;const remote=cMaskOrders(raw,!CANW());const push=mergeCol('orders',remote,part);
  if(!snap.metadata.fromCache&&!dbReady){dbReady=true;clearTimeout(tm);setTimeout(bkAuto,6000);push.forEach(o=>writeDoc('orders',o,true));flushWrites();setTimeout(assignNos,500);retryMedia();cleanOrphans()}
  if(dbReady&&cliReady)migrate();
  if(!(snap.metadata.same&&view!=='stats'&&!(view==='orders'&&ofGrp()==='arc'))&&(['home','orders','clients','trash','stats','more'].includes(view)||(view==='order'&&DT.sig!==dtSig(orders.find(x=>x.id===curOrder))&&![...document.querySelectorAll('audio,video')].some(m=>!m.paused)&&!rec))&&!document.querySelector('#v6dlg:not([hidden])'))render(true);updSync()},()=>{clearTimeout(tm);updSync()});
 DB.collection('clients').onSnapshot(snap=>{const remote=cMaskClients(snap.docs.map(x=>x.data()).filter(c=>c&&c.id&&!c.items),!CANW());const push=mergeCol('clients',remote);
  if(!snap.metadata.fromCache&&!cliReady){cliReady=true;push.forEach(c=>writeDoc('clients',c,true))}
  if(dbReady&&cliReady)migrate();
  if(['home','orders','clients','trash'].includes(view))render(true);updSync()},()=>{updSync()})}).catch(()=>{})}catch(e){}
setTimeout(()=>{if(!DB){migrate();if(view==='home')render(true)}},3000);
async function doRefresh(){const pt=$('#ptr');pt.style.transform='translateY(0)';pt.classList.add('spin');try{await flushWrites();retryMedia();
 if(DB&&navigator.onLine){const[cs]=await Promise.all([DB.collection('clients').get(),DB.syncOrders()]);
  mergeCol('clients',cs.docs.map(x=>x.data()).filter(c=>c&&c.id&&!c.items));await flushWrites();assignNos();prefs.lastSync=Date.now();savePrefs();toast('تم التحديث')}
 else toast(navigator.onLine?'محفوظة على هذا الجهاز فقط':'لا يوجد اتصال بالإنترنت، البيانات المحلية محفوظة')}catch(e){toast('تعذّر التحديث الآن')}
 pt.classList.remove('spin');pt.style.transform='';if(['home','orders','clients','trash','settings','stats'].includes(view))render(true);updSync()}
(()=>{let y0=null,dy=0;const ok=()=>['home','orders','clients'].includes(view)&&window.scrollY<=0&&$('#osheet').hidden;
 addEventListener('touchstart',e=>{y0=ok()&&!e.target.closest('.sw>.item.drag,input,textarea')?e.touches[0].clientY:null;dy=0},{passive:true});
 addEventListener('touchmove',e=>{if(y0==null)return;dy=e.touches[0].clientY-y0;if(dy>0&&window.scrollY<=0)$('#ptr').style.transform=`translateY(${Math.min(dy,90)-60}px)`},{passive:true});
 addEventListener('touchend',()=>{if(y0==null)return;y0=null;if(dy>75)doRefresh();else $('#ptr').style.transform=''})})();
/* decision of 11/12: a successful save is shown on the button that was pressed (green, «✓ تم الحفظ», ~1 s), never as a bar over the buttons.
   If that button is gone (the screen changed) the same-looking button on the new screen is used; otherwise nothing is shown. Other messages stay as toasts, at the top */
let lastBtn=null,lastBtnT=0;document.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('button');if(b){lastBtn=b;lastBtnT=Date.now()}},true);
const SAVEMSG=/^تم (الحفظ|حفظ)/;
function likeBtn(b){if(!b)return null;if(document.body.contains(b))return b;const ks=Object.keys(b.dataset||{});if(!ks.length)return null;const sel='button'+ks.map(k=>`[data-${k.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())}="${CSS.escape(b.dataset[k])}"]`).join('');try{return document.querySelector(sel)}catch(e){return null}}
function flashSaved(b){if(b.dataset.flash)return;const html=b.innerHTML,w=b.offsetWidth;b.dataset.flash='1';b.classList.add('saved');b.style.minWidth=w+'px';b.innerHTML='<span>✓ تم الحفظ</span>';setTimeout(()=>{if(b.isConnected){b.innerHTML=html;b.classList.remove('saved');b.style.minWidth=''}delete b.dataset.flash},1100)}
const toast=m=>{if(SAVEMSG.test(m)&&Date.now()-lastBtnT<4000){const b=likeBtn(lastBtn);if(b&&b.offsetParent!==null)flashSaved(b);return}
 const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),2200)};
/* 19/12: height = the foam (it was called «ارتفاع القاعدة»); front = the wooden front, fgap = its distance from the floor (older orders: 17 and 3) */
const FRONT_H=17,FRONT_GAP=3;
/* 26/12 (asked): a new salon starts all plain (سامبل, model م3): its cushions, its corners and the small cushions, until a design is chosen in 3D. cdes.u = started plain (it travels with the designs, to the client's page too) */
/* 27/12 (asked): a new salon starts with a front and a colour of the wood, the ones the 3D page shows; he changes them there before the client sees it */
const wdDef=()=>{const w=woodFind('جوزي')||woodAll()[0];return{color:w.n,wcol:{n:w.n,h:w.h},s3c:{fr:0,fk:1}}};
/* d3w: nobody has saved its 3D yet; the client's link waits for it (13d-client-link.js) */
const newSalon=()=>({type:'salon',d3w:1,...(settings.salonV==='foam'?{}:wdDef()),...(settings.salonV==='wood'?{sv:'w'}:settings.salonV==='foam'?{sv:'f'}:{}),shape:'',depth:settings.depth,height:settings.height,front:settings.frontH||'17',fgap:settings.frontGap??'3',wood:{A:'',B:'',C:'',D:''},corners:[],ends:{},cush:{},cdes:{all:'m3',u:1},cdreq:1,note:'',uid:'i'+rid(10),...(typeof swDef==='function'&&swDef().k!=='n'?{sew:swCopy(swDef())}:{})});
function ensure(it){const cs=cornersOf(it)||[];if(it.shape==='P'){while(it.corners.length<cs.length)it.corners.push({type:'poly',a:settings.corner,b:settings.corner});it.corners.forEach(c=>{c.type='poly';c.b=c.a})}
 while(it.corners.length<cs.length)it.corners.push({type:'cushion',a:settings.corner,b:settings.corner});it.corners.length=cs.length;
 cs.forEach(([p,n],i)=>{const c=it.corners[i];if(c.over!==p&&c.over!==n)c.over=n==='A'?n:p});
 if(!it.etype)it.etype={};if(it.sv)it.etype.sv=it.sv;/* 24/12: the only field of the version the client's page receives: its 3D is drawn from it */if(!it.mids)it.mids={};
 (endsOf(it)||[]).forEach(([s,p])=>{/* beside the opening of LF: nothing at first, as on the model */if(it.ends[s+p]==null&&isLF(it)&&(s==='A'||s==='C')){it.ends[s+p]='0';it.etype[s+p]='none'}if(it.ends[s+p]==null)it.ends[s+p]=settings.arm;if(!it.etype[s+p])it.etype[s+p]=num(it.ends[s+p])?'arm':'none'})}

