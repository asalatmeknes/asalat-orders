/* =====================================================================
   PIECES IN THE MIDDLE OF A SIDE (31/12, asked; chosen on the model «ديكور وسارية وسط السداري»)
   it.mids[side] = [{pos, w, style}]           a box, as before
                   {t:'dec', w, sd, ar, aw}    a decoration space w long, with an armrest or a box (ar) on no side, on the right (e), the left (s) or both (b)
                   {t:'col', w, out, h}        the column of the wall (w wide, out from the wall) with a box in front of it, h high
   Only when the wall has a column does the box of the column show (the question stands beside the wall lengths).
   ===================================================================== */
/* the physical pieces, one by one, for the lists: {side, j, k: arm|box|dec|col, a, b, z, m, n: name, pl: place} */
const midItems=it=>{const c=calc(it)||{};return sidesOf(it).flatMap(k=>((c[k]||{}).boxes||[]).flatMap(([p],j)=>{const m=((it.mids||{})[k]||[])[j]||{};
 return midParts(m,p).map(z=>({...z,side:k,j,m,n:z.k==='col'?'بوكس السارية':z.k==='dec'?'قطعة ديكور':z.k==='arm'?'مسند':'بوكس',pl:z.k==='col'?k:z.z?`${z.z==='e'?'يمين':'يسار'} ديكور ${k}`:'وسط '+k}))}))};
/* what is still missing or cannot be, piece by piece */
const midMiss=(k,m)=>m.t==='dec'?[...(num(m.w)?[]:[`طول قطعة الديكور وسط ${k}`]),...(m.sd&&!m.style?[(m.ar==='box'?'نوع البوكس بجانب ديكور ':'شكل المسند بجانب ديكور ')+k]:[])]:m.t==='col'?[...(num(m.w)?[]:[`عرض السارية في ${k}`]),...(num(m.out)?[]:[`بروز السارية في ${k}`]),...(m.style?[]:[`نوع بوكس السارية في ${k}`])]:m.style?[]:['نوع بوكس وسط '+k];
const midBad=(it,c,k)=>{const o=c[k]||{},B=o.boxes||[],M=(it.mids||{})[k]||[],R=[];if(!M.some(m=>m.t))return R;B.forEach(([a,b],j)=>{const m=M[j]||{};if(m.t&&(a<o.s-.5||b>o.wood-o.e+.5))R.push(`${midNm(m)} ${k}: تخرج عن مكان الإسفنج.`);B.forEach(([x,y],i)=>{if(i>j&&a<y-.05&&x<b-.05)R.push(`الجهة ${k}: قطعتان فوق بعضهما وسط الإسفنج.`)});if(m.t==='col'&&(num(it.depth)||75)-colIn(it,k,m)<20)R.push(`بوكس السارية ${k}: لا يبقى مكان كافٍ أمام السارية.`)});return R};
const midCol=(it,k)=>((it.mids||{})[k]||[]).some(m=>m.t==='col'),colOK=it=>!sF(it)&&!['X','R'].includes(it.shape);
const colD=(it,k,m)=>(num(it.depth)||75)-colIn(it,k,m);
/* the wood under the box of a column: cut out at the back, or longer when the back is thicker than the column */
const colWd=(it,k,m)=>{const q=colIn(it,k,m);return q?`${q>0?'فتحة في الخشب':'زيادة في الخشب'} ${f1(num(m.w)||40)} × ${f1(Math.abs(q))}`:''};
/* a new piece starts in the middle, or in the middle of the longest foam when there is one already */
function midAdd(it,k,m){const L=(it.mids=it.mids||{})[k]=it.mids[k]||[],c=calc(it),g=c&&c[k]&&c[k].segs.slice().sort((x,y)=>y.len-x.len)[0];if(L.length&&g&&m.t)m.pos=f1(Math.round(Math.max(g.a,(g.a+g.b-midW(m))/2)));L.push(m)}
const midArm=it=>{const e=(endsOf(it)||[]).map(([a,b])=>a+b).find(e=>eKind(it,e)==='arm'&&(it.eshape||{})[e]);return e?{style:it.eshape[e],aw:String(num(it.ends[e])||settings.arm||10)}:{style:'',aw:String(settings.arm||10)}};
/* beside the wall lengths: is there a column in this wall? */
const midAsk=it=>!colOK(it)?'':`<div class="side"><h3 style="margin-bottom:8px">سارية في الجدار</h3><div class="srow">${sidesOf(it).map(k=>`<button class="pill ${midCol(it,k)?'on':''}" data-midcol="${k}" aria-pressed="${midCol(it,k)}">الجدار ${k}</button>`).join('')}</div><p class="note" style="margin-top:6px">اختر الجدار فقط إذا كانت فيه سارية. يظهر بوكس السارية في مرحلة «${esc(sstN(it,6))}».</p></div>`;
function midsUI(it){const del=(k,j)=>`<button class="pill sm" data-delmid="${k}:${j}" aria-label="حذف">×</button>`,bt=(k,j,f,v,L)=>`<div class="srow">${L.map(([a,n])=>`<button class="pill ${String(v||'')===a?'on':''}" data-mset="${k}:${j}:${f}:${a}" aria-pressed="${String(v||'')===a}">${n}</button>`).join('')}</div>`;
 const F=(k,j,f,l,v,ph)=>`<div><label class="lbl" for="mi${k}${j}${f}">${l}</label><div class="unit"><input id="mi${k}${j}${f}" data-mid="${k}:${j}:${f}" inputmode="decimal" lang="en" dir="ltr" value="${esc(v??'')}"${ph?` placeholder="${ph}"`:''}><span>cm</span></div></div>`,hd=(k,j,n)=>`<h3 class="midh"><span>${n} · ${k}</span>${del(k,j)}</h3>`;
 const one=(k,m,j)=>m.t==='dec'?`<div class="side midc">${hd(k,j,'قطعة ديكور')}<div class="grid2">${F(k,j,'w','طول الديكور',m.w)}${F(k,j,'pos','من بداية الضلع',m.pos,'وسط')}</div><span class="lbl">بجانب الديكور</span>${bt(k,j,'sd',m.sd,[['','لا شيء'],['e','اليمين'],['s','اليسار'],['b','الجهتان']])}${m.sd?`<div style="margin-top:8px">${bt(k,j,'ar',m.ar==='box'?'box':'arm',[['arm','مسند'],['box','بوكس']])}</div>${abCard(`m:${k}:${j}`,m.ar==='box'?'box':'arm',m.style,'')}${F(k,j,'aw',m.ar==='box'?'عرض البوكس':'عرض المسند',m.aw)}`:''}</div>`
  :m.t==='col'?`<div class="side midc">${hd(k,j,'بوكس السارية')}<div class="grid2">${F(k,j,'w','عرض السارية',m.w)}${F(k,j,'out','بروز السارية',m.out)}${F(k,j,'h','ارتفاع البوكس',m.h)}${F(k,j,'pos','من بداية الضلع',m.pos,'وسط')}</div><p class="note" id="midn${k}${j}" style="margin-top:8px">${midNote(it,k,m)}</p>${abCard(`m:${k}:${j}`,'box',m.style,'')}</div>`
  :`<div class="side midc">${hd(k,j,'بوكس')}<div class="grid2">${F(k,j,'w','عرض البوكس',m.w)}${F(k,j,'pos','من بداية الضلع',m.pos,'وسط')}</div>${abCard(`m:${k}:${j}`,'box',m.style,'')}</div>`;
 const S=sidesOf(it),X=it.shape==='X';return `<section class="midbx"><h3>وسط الإسفنج</h3>${S.map(k=>(it.mids[k]||[]).map((m,j)=>one(k,m,j)).join('')).join('')}
 <div class="midadd">${S.map(k=>`<div><b>الجهة ${k}</b><button data-addmid="${k}"><i data-lucide="plus"></i>بوكس</button>${X?'':`<button data-adddec="${k}"><i data-lucide="plus"></i>ديكور</button>`}</div>`).join('')}</div>${S.some(k=>(it.mids[k]||[]).length)?'<p class="note" style="margin:8px 0 0">اترك «من بداية الضلع» فارغاً لتكون القطعة في الوسط تماماً.</p>':''}</section>`}
const midNote=(it,k,m)=>`عمق البوكس <bdi dir="ltr">${f1(colD(it,k,m))} cm</bdi> = عرض الجلسة ${f1(num(it.depth)||75)}${hasBack(it,k)?` + الظهر ${f1(backTk(it,k))}`:''} − السارية ${f1(num(m.out)||20)}${colWd(it,k,m)?` · ${colWd(it,k,m)}`:''}`;
/* the choices of the count of cushions with, for a foam between two armrests, the side of the one 28 (31/12) */
const cushOpts=g=>cushSug(g).flatMap(x=>x.s===1&&g.ns===2?[{...x,e:1,sl:'على اليمين'},{...x,e:0,sl:'على اليسار'}]:[{...x,e:0,sl:g.ns===2&&!x.s&&cushSug(g).some(z=>z.s===1)?'بدون 28':''}]);
const cushOn=(g,x)=>g.cn===x.n&&g.sd===x.s&&(!(x.s===1&&g.ns===2)||!!g.sdE===!!x.e);
const cushPut=(g,n,s,e)=>{const y=cushSug(g).find(z=>z.n===+n&&z.s===+s);return{n:String(n),...(+s?{sd:+s}:{}),...(+s===1&&g.ns===2&&+e?{sde:1}:{}),...(y&&y.big?{big:1}:{}),at:g.len}};
