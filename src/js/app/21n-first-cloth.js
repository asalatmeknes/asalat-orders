/* ---- 02/01/2027 (his rules, entered on the model «قواعد توزيع القماش»): how the fabrics of a NEW salon are laid out at first, instead of all plain.
   Each foam piece by what is at its two ends and by its number of cushions. m = between two corners, e = a corner and an armrest (or box, or nothing),
   f = no corner. Written from the corner to the armrest, or left to right as seen from the room:
   S strip of B in the middle, B whole B, H half B towards the end, h half B towards the beginning: these go on over the foam; b whole B, A whole A, C plain: on the cushion alone.
   Corners: A (foam and cushions). A foam piece longer than 400: «مضمة» in A. A number without a rule takes the nearest smaller one, with more A in the middle. ---- */
const FC_R={m:{2:'SS',3:'SAS',4:'SAAS',5:'SAAAS',6:'SbAAbS',8:'SbbAAbbS',10:'SbbCAACbbS',11:'SCBCAAACBCS',12:'SCBbCAACbBCS'},
 e:{1:'b',2:'SH',3:'SAH',4:'SAAB',5:'SbAbB',6:'SbAAbB',8:'SCbAAbCB',10:'SCbbAAbbCB',12:'SCbbCAACbbCB'},
 f:{2:'hH',3:'hAH',4:'hAAH',5:'hAAAH',6:'BAAAAB',7:'BbAAAbB',8:'BCbAAbCB'}},FC_MAD=400;
const FC_ID={S:'m5',B:'m2',b:'m2',A:'m1',C:'m3',H:'m8',h:'m9'};
function fcRow(kind,n){const T=FC_R[kind];if(T[n])return T[n];const k=Object.keys(T).map(Number).filter(x=>x<n).sort((a,b)=>b-a)[0];if(!k)return'A'.repeat(n);const r=T[k],h=Math.ceil(k/2);return r.slice(0,h)+'A'.repeat(n-k)+r.slice(h)}
/* what a foam piece has at its left and right: a corner, or an open end (armrest, box, a box or a decor in the middle of the side) */
function fcKind(it,k,i,n){const E=endsOf(it)||[],op=p=>E.some(e=>e[0]===k&&e[1]===p),l=i>0||op('s'),r=i<n-1||op('e');return l&&r?{k:'f'}:l?{k:'e',rev:1}:r?{k:'e'}:{k:'m'}}
/* the design of a rule in this workshop's list; removed from it: the order keeps its own copy, as with any design */
function fcId(s,c){const o=CD_SEED().find(x=>x.id===FC_ID[c]),L=cdAll(),sg=m=>cdNorm(m).f.join(''),m=L.find(x=>x.id===o.id&&sg(x)===sg(o))||L.find(x=>!x.hid&&sg(x)===sg(o));if(m)return m.id;s.lib[o.id]=o;return o.id}
/* ar: per foam piece, what was laid out last. The same kind and number again: nothing is touched, so what was changed by hand stays; another number: laid out anew */
function fcFill(it){const s0=it&&it.type==='salon'&&it.cdes;if(!s0||!s0.ar||!it.shape||sW(it))return;const c=calc(it);if(!c)return;const s=cdState(it),R=s.ar=typeof s.ar==='object'?s.ar:{},keys=new Set(),ids=new Set();
 sidesOf(it).forEach(k=>{const o=c[k],G=o&&o.segs||[];G.forEach((g,i)=>{keys.add(g.key);if(!o.wood||!g.cn||!g.cs||g.chg)return;const z=fcKind(it,k,i,G.length),big=g.len>FC_MAD?1:0,sg=z.k+(z.rev?'r':'')+g.cn;
  if(R['m:'+g.key]!==big){if(big)s.mad[g.key]='A';else delete s.mad[g.key];R['m:'+g.key]=big}
  if(R[g.key]===sg)return;R[g.key]=sg;[s.ov,s.ext].forEach(M=>Object.keys(M).forEach(q=>{if(q.startsWith(g.key+':'))delete M[q]}));
  let row=[...fcRow(z.k,g.cn)];if(z.rev)row=row.reverse().map(x=>x==='H'?'h':x==='h'?'H':x);
  row.forEach((x,j)=>{const q=g.key+':'+j,id=fcId(s,x);s.ov[q]=id;ids.add(id);if('SBHh'.includes(x))s.ext[q]=1})})});
 /* a foam piece that is no longer there (another shape, a box added in the middle) */
 const old=q=>!q.startsWith('k@')&&!keys.has(q.replace(/:\d+$/,''));[s.ov,s.ext,s.mad].forEach(M=>Object.keys(M).forEach(q=>{if(old(q))delete M[q]}));Object.keys(R).forEach(q=>{if(!keys.has(q.replace(/^m:/,'')))delete R[q]});
 ids.forEach(id=>{if(cdGet(id))cdKeep(it,id)})}
const fcOrder=o=>{try{((o&&o.items)||[]).forEach(fcFill)}catch(e){console.warn('first cloth',e)}};
