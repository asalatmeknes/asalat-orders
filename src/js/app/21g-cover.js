/* ---- cover page of the manufacturing sheet — decision of 17/12 (model «هـ · أرقام بارزة»):
   the client in a box with the order number beside it, the order's item names (no numbers, they read like counts),
   big tables counts, the foam «width × height» in one box, the wood colour, the design (the cushion fabrics) and the delivery place. */
function coverData(o,idxs){const its=idxs.map(i=>o.items[i]).filter(Boolean),sal=its.filter(it=>it.type==='salon'),uniq=a=>[...new Set(a.filter(Boolean))];
 const names=idxs.map(i=>{const it=o.items[i];if(!it)return'';const q=isSimple(it)?qtyOf(it):1;return itemTitle(it)+(q>1?' × '+q:'')}).filter(Boolean);
 let tb=0,ts=0;sal.forEach(it=>tbList(it).forEach(t=>{const q=Math.max(1,+t.qty||1);if(t.type==='tbig')tb+=q;else if(t.type==='tsmall')ts+=q}));
 const foam=uniq(sal.map(it=>{const w=num(it.depth),h=num(it.height);return w||h?`${w?f1(w):'—'} × ${h?f1(h):'—'} cm`:''}));
 const wood=uniq(its.map(it=>it.color?String(it.color):''));
 const fab=new Set();sal.forEach(it=>{try{cdPieces(it,calc(it)).forEach(p=>fab.add(p.f))}catch(e){}});
 const c=o.client||{},full=clients.find(x=>x.id===o.clientId)||{},loc=uniq([c.emirate||full.emirate,full.city,full.address].map(x=>x&&String(x).trim()));
 return{no:oNo(o)||'',client:dn(c)||'',names,tb,ts,hasSalon:sal.length>0,foam,wood,fab:['A','B','C'].filter(f=>fab.has(f)),loc}}
function coverSVG(D){const W=700,ink='#3E5C55',mut='#6B5F48',e=s=>esc(String(s)),rr=(x,y,w,h,r)=>`M${x+r} ${y} H${x+w-r} A${r} ${r} 0 0 1 ${x+w} ${y+r} V${y+h-r} A${r} ${r} 0 0 1 ${x+w-r} ${y+h} H${x+r} A${r} ${r} 0 0 1 ${x} ${y+h-r} V${y+r} A${r} ${r} 0 0 1 ${x+r} ${y} Z`;
 const box=(x,y,w,h,fill,stroke,sw=3)=>`<path d="${rr(x,y,w,h,12)}" fill="${fill}"${stroke?` stroke="${stroke}" stroke-width="${sw}"`:''}/>`;
 const T=(x,y,t,fs,col='#111111',a='middle',ltr)=>`<text x="${x}" y="${y}" font-size="${fs}" font-weight="700" text-anchor="${a}" fill="${col}"${ltr?' direction="ltr"':''}>${e(t)}</text>`;
 const fit=(t,w,fs)=>Math.min(fs,(w-24)/(Math.max(1,String(t).length)*.56));
 let g='',y=0;
 /* the client in a box, the order number in a dark box beside it */
 g+=box(0,0,590,108,'#F6F1E7',ink)+T(295,34,'الزبون',18,mut)+T(295,84,D.client||'—',fit(D.client||'—',590,42));
 g+=box(606,0,94,108,ink)+T(653,40,'طلبية',17,'#FFFFFF')+T(653,84,D.no||'—',fit(D.no||'—',94,30),'#FFFFFF','middle',1);y=136;
 /* the item names, two to a row, large, without numbers */
 g+=T(W,y,'أسماء الطلبية',20,ink,'start');y+=14;
 const N=D.names.length?D.names:['—'],ih=N.length>8?52:66,ifs=N.length>8?20:26;
 N.forEach((t,j)=>{const col=j%2,row=Math.floor(j/2),bx=col?0:360,by=y+row*(ih+12);g+=box(bx,by,340,ih,'#F4F7F5',ink)+T(bx+170,by+ih/2+ifs*.36,t,fit(t,340,ifs),'#1D2B27')});
 y+=Math.ceil(N.length/2)*(ih+12)+16;
 const kbox=(x,w,lbl,val,ltr)=>box(x,y,w,100,'#FFFFFF',ink,2.5)+T(x+w/2,y+32,lbl,18,mut)+T(x+w/2,y+80,val,fit(val,w,40),ink,'middle',ltr);
 if(D.hasSalon){g+=kbox(360,340,'طاولات كبيرة',String(D.tb))+kbox(0,340,'طاولات صغيرة',String(D.ts));y+=116;
  const fv=D.foam.join('  ·  ')||'—';g+=kbox(0,W,'الإسفنج (عرض × ارتفاع)',fv,1);y+=116}
 /* the wood colour and the design (cushion fabrics with their colours) */
 const wv=D.wood.join('، ')||'—';g+=box(360,y,340,110,'#F6F1E7',ink,2.5)+T(530,y+34,'لون الخشب',18,mut)+T(530,y+86,wv,fit(wv,340,36),'#111111');
 g+=box(0,y,340,110,'#FFFFFF',ink,2.5)+T(170,y+34,'الديزاين',18,mut);
 if(D.fab.length){const sw=D.fab.map(f=>({f,w:28+CD_FNAME[f].length*11})),tot=sw.reduce((a,s)=>a+s.w,0)+(sw.length-1)*14;let x=170+tot/2;
  sw.forEach(s=>{g+=`<path d="${rr(x-20,y+64,20,20,4)}" fill="${CD_FCOL[s.f]}" stroke="${ink}" stroke-width="1.5"/>`+T(x-26,y+81,CD_FNAME[s.f],18,'#111111','start');x-=s.w+14})}
 else g+=T(170,y+86,'—',30);
 y+=126;
 /* the delivery place, at the foot of the page */
 const lv=D.loc.join(' · ')||'—';g+=box(0,y,W,84,ink)+T(350,y+30,'موقع التوصيل',17,'#DDE7E3')+T(350,y+68,lv,fit(lv,W,28),'#FFFFFF');y+=84;
 return{svg:`<svg viewBox="0 0 ${W} ${y+4}" width="${W}" height="${y+4}">${g}</svg>`,h:y+4}}
function coverBlocks(o,idxs){const D=coverData(o,idxs),{svg,h}=coverSVG(D);return[bDiag([{w:700,h,mk:()=>strSvgEl(svg)}],1)]}
