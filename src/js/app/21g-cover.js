/* ---- cover page of the manufacturing sheet — decision of 17/12 (model «هـ · أرقام بارزة»):
   the client in a box with the order number beside it, the order's item names (no numbers, they read like counts),
   big tables counts, the foam «width × height» in one box, the wood colour, the design (the cushion fabrics) and the delivery place. */
function coverData(o,idxs){const its=idxs.map(i=>o.items[i]).filter(Boolean),sal=its.filter(it=>it.type==='salon'),uniq=a=>[...new Set(a.filter(Boolean))];
 /* 18/12: a salon's name is written in its «shape» card with the plan icon, not in the names list */
 const names=idxs.map(i=>{const it=o.items[i];if(!it||it.type==='salon')return'';const q=isSimple(it)?qtyOf(it):1;return itemTitle(it)+(q>1?' × '+q:'')}).filter(Boolean),salNames=uniq(sal.map(it=>itemTitle(it)));
 let tb=0,ts=0;sal.forEach(it=>tbList(it).forEach(t=>{const q=Math.max(1,+t.qty||1);if(t.type==='tbig')tb+=q;else if(t.type==='tsmall')ts+=q}));
 const foam=uniq(sal.filter(it=>!sW(it)).map(it=>{const w=num(it.depth),h=num(it.height);return w||h?`${w?f1(w):'—'} × ${h?f1(h):'—'} cm`:''}));
 const wood=uniq(its.map(it=>it.color?String(it.color):''));
 const fab=new Set();sal.filter(it=>!sW(it)).forEach(it=>{try{cdPieces(it,calc(it),1).forEach(p=>fab.add(p.f))}catch(e){}});
 const c=o.client||{},full=clients.find(x=>x.id===o.clientId)||{},loc=uniq([c.emirate||full.emirate,full.city,full.address].map(x=>x&&String(x).trim()));
 /* 18/12: a small plan icon of each salon's shape (its sides as they lie on the plan) */
 const shp=sal.slice(0,3).map(it=>{try{if(it.shape==='X'){const L=ODX.pcs(it).map(p=>p.r);return L.length?L:null}const{d,L,F}=frames(it),P=[];for(const k of sidesOf(it)){const f=F[k];if(!f||f.arc)return null;const l=L(k),at=(a,q)=>[f.o[0]+f.u[0]*a+f.n[0]*q,f.o[1]+f.u[1]*a+f.n[1]*q];P.push([at(0,0),at(l,0),at(l,d),at(0,d)])}return P.length?P:null}catch(e){return null}}).filter(Boolean);
 return{no:oNo(o)||'',client:dn(c)||'',names,tb,ts,hasSalon:sal.length>0,noT:sal.every(it=>it.sv)&&!tb&&!ts,noW:sal.length>0&&!wood.length&&sal.every(sF),noF:sal.length>0&&sal.every(sW),wd:uniq(sal.map(it=>num(it.depth)?f1(num(it.depth))+' cm':'')),foam,wood,fab:CD_FORD.filter(f=>fab.has(f)),loc,shp,salNames}}
/* 18/12: the cover page in black and white */
function coverSVG(D){const W=700,ink='#111111',mut='#444444',e=s=>esc(String(s)),rr=(x,y,w,h,r)=>`M${x+r} ${y} H${x+w-r} A${r} ${r} 0 0 1 ${x+w} ${y+r} V${y+h-r} A${r} ${r} 0 0 1 ${x+w-r} ${y+h} H${x+r} A${r} ${r} 0 0 1 ${x} ${y+h-r} V${y+r} A${r} ${r} 0 0 1 ${x+r} ${y} Z`;
 const box=(x,y,w,h,fill,stroke,sw=3)=>`<path d="${rr(x,y,w,h,12)}" fill="${fill}"${stroke?` stroke="${stroke}" stroke-width="${sw}"`:''}/>`;
 const T=(x,y,t,fs,col='#111111',a='middle',ltr)=>`<text x="${x}" y="${y}" font-size="${fs}" font-weight="700" text-anchor="${a}" fill="${col}"${ltr?' direction="ltr"':''}>${e(t)}</text>`;
 const fit=(t,w,fs)=>Math.min(fs,(w-24)/(Math.max(1,String(t).length)*.56));
 let g='',y=0;
 /* the client in a box, the order number in a dark box beside it */
 g+=box(0,0,590,108,'#F1F1F1',ink)+T(295,34,'الزبون',18,mut)+T(295,84,D.client||'—',fit(D.client||'—',590,42));
 g+=box(606,0,94,108,ink)+T(653,40,'طلبية',17,'#FFFFFF')+T(653,84,D.no||'—',fit(D.no||'—',94,30),'#FFFFFF','middle',1);y=136;
 /* the item names, two to a row, large, without numbers */
 const N=D.names.length?D.names:(D.hasSalon?[]:['—']);if(N.length){g+=T(W,y,'أسماء الطلبية',20,ink,'start');y+=14}
 const ih=N.length>8?52:66,ifs=N.length>8?20:26;
 N.forEach((t,j)=>{const col=j%2,row=Math.floor(j/2),bx=col?0:360,by=y+row*(ih+12);g+=box(bx,by,340,ih,'#FFFFFF',ink)+T(bx+170,by+ih/2+ifs*.36,t,fit(t,340,ifs),'#111111')});
 if(N.length)y+=Math.ceil(N.length/2)*(ih+12)+16;else y-=12;
 const kbox=(x,w,lbl,val,ltr)=>box(x,y,w,100,'#FFFFFF',ink,2.5)+T(x+w/2,y+32,lbl,18,mut)+T(x+w/2,y+80,val,fit(val,w,40),ink,'middle',ltr);
 if(D.hasSalon){if(!D.noT){g+=kbox(360,340,'طاولات كبيرة',String(D.tb))+kbox(0,340,'طاولات صغيرة',String(D.ts));y+=116}
  /* 18/12: the foam card the size of the other cards, and beside it the plan icon of the salon's shape */
  const fv=(D.noF?D.wd:D.foam).join('  ·  ')||'—';g+=kbox(360,340,D.noF?'عرض الخشب':'الإسفنج (عرض × ارتفاع)',fv,1);g+=box(0,y,340,100,'#FFFFFF',ink,2.5)+T(170,y+28,(D.salNames||[]).join(' · ')||'شكل الصالون',fit((D.salNames||[]).join(' · ')||'شكل الصالون',340,20),'#111111');
  const SH=D.shp||[];if(SH.length){const cw=(340-24)/SH.length;SH.forEach((P,j)=>{const xs=P.flat().map(q=>q[0]),ys=P.flat().map(q=>q[1]),x0=Math.min(...xs),y0=Math.min(...ys),bw=Math.max(...xs)-x0||1,bh=Math.max(...ys)-y0||1,k=Math.min((cw-16)/bw,52/bh),ox=12+j*cw+(cw-bw*k)/2,oy=y+66-bh*k/2;
   P.forEach(Q=>{g+=`<polygon points="${Q.map(q=>((q[0]-x0)*k+ox).toFixed(1)+','+((q[1]-y0)*k+oy).toFixed(1)).join(' ')}" fill="#FFFFFF" stroke="#111111" stroke-width="2" stroke-linejoin="round"/>`})})}else g+=T(170,y+64,'—',30);
  y+=116}
 /* the wood colour and the design (cushion fabrics with their colours) */
 const wv=D.wood.join('، ')||'—',DX=D.noW?180:0;if(!D.noW)g+=box(D.noF?180:360,y,340,110,'#F1F1F1',ink,2.5)+T(D.noF?350:530,y+34,'لون الخشب',18,mut)+T(D.noF?350:530,y+86,wv,fit(wv,340,36),'#111111');
 if(!D.noF)g+=box(DX,y,340,110,'#FFFFFF',ink,2.5)+T(DX+170,y+34,'الديزاين',18,mut);
 if(D.noF){}else if(D.fab.length){const two=D.fab.includes('D'),sw=D.fab.map(f=>({f,w:28+cdFN(f,two).length*11})),ROW=[[]];/* 20/12: four fabrics take two rows */sw.forEach((s,i)=>{if(sw.length>3&&i===2)ROW.push([]);ROW[ROW.length-1].push(s)});const two_=ROW.length>1;
  /* 18/12: the fabric squares hatched like the plans — A diagonal lines, B cross, C light grey */
  const hat=(X0,Y0,S,f)=>{let o=`<rect x="${X0}" y="${Y0}" width="${S}" height="${S}" fill="${f==='C'?'#E4E4E4':'#FFFFFF'}"/>`;if(f==='D')for(let c=3;c<S;c+=4)o+=`<line x1="${X0}" y1="${Y0+c}" x2="${X0+S}" y2="${Y0+c}" stroke="#111111" stroke-width="1"/>`;else if(f!=='C')for(let c=-S+4;c<S;c+=f==='B'?6:5){const a=Math.max(0,c),b=Math.min(S,c+S);if(f==='B')o+=`<line x1="${X0+a}" y1="${Y0+a-c}" x2="${X0+b}" y2="${Y0+b-c}" stroke="#111111" stroke-width="1"/>`;if(f==='B'||f==='A')o+=`<line x1="${X0+S-a}" y1="${Y0+a-c}" x2="${X0+S-b}" y2="${Y0+b-c}" stroke="#111111" stroke-width="1"/>`}return o+`<rect x="${X0}" y="${Y0}" width="${S}" height="${S}" fill="none" stroke="#111111" stroke-width="1.5"/>`};
  ROW.forEach((R,r)=>{const tot=R.reduce((a,s)=>a+s.w,0)+(R.length-1)*14,yy=y+(two_?46+r*30:64);let x=DX+170+tot/2;R.forEach(s=>{g+=hat(x-20,yy,20,s.f)+T(x-26,yy+17,cdFN(s.f,two),18,'#111111','start');x-=s.w+14})})}
 else g+=T(DX+170,y+86,'—',30);
 y+=D.noF&&D.noW?0:126;
 /* the delivery place, at the foot of the page */
 const lv=D.loc.join(' · ')||'—';/* 18/12: the delivery card grey, not black */g+=box(0,y,W,84,'#DCDCDC',ink,2.5)+T(350,y+30,'موقع التوصيل',17,mut)+T(350,y+68,lv,fit(lv,W,28),'#111111');y+=84;
 return{svg:`<svg viewBox="0 0 ${W} ${y+4}" width="${W}" height="${y+4}">${g}</svg>`,h:y+4}}
function coverBlocks(o,idxs){const D=coverData(o,idxs);const dp=OVS.dept;if(dp==='carp'){D.noF=true;D.noW=true}if(dp==='sew'){D.noW=true;D.noT=true}if(dp==='paint')D.noF=true;const {svg,h}=coverSVG(D);return[bDiag([{w:700,h,mk:()=>{const m=strSvgEl(svg);m.sv.dataset.halo='#111111';return m}}],1)]}
