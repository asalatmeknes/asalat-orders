/* ======================================================================
   V6 — file formats written in the app itself (no paid service, no library):
   ZIP (store/deflate + ZipCrypto password), XLSX (Office Open XML), CSV, JSON
   ====================================================================== */
const CRCT=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(u){let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=CRCT[(c^u[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}
const enc8=s=>new TextEncoder().encode(s),dec8=u=>new TextDecoder().decode(u);
async function streamTx(u,mk){const s=mk(),w=s.writable.getWriter();w.write(u);w.close();return new Uint8Array(await new Response(s.readable).arrayBuffer())}
const deflateRaw=u=>typeof CompressionStream==='undefined'?Promise.resolve(null):streamTx(u,()=>new CompressionStream('deflate-raw')).catch(()=>null);
const inflateRaw=u=>streamTx(u,()=>new DecompressionStream('deflate-raw'));
function zcrypt(pw){let k0=305419896,k1=591751049,k2=878082192;const up=b=>{k0=(CRCT[(k0^b)&255]^(k0>>>8))>>>0;k1=(k1+(k0&255))>>>0;k1=(Math.imul(k1,134775813)+1)>>>0;k2=(CRCT[(k2^(k1>>>24))&255]^(k2>>>8))>>>0};enc8(pw).forEach(up);
 const db=()=>{const t=(k2|2)&0xFFFF;return((t*(t^1))>>>8)&255};return{enc:u=>{const o=new Uint8Array(u.length);for(let i=0;i<u.length;i++){const p=u[i];o[i]=p^db();up(p)}return o},dec:u=>{const o=new Uint8Array(u.length);for(let i=0;i<u.length;i++){const p=u[i]^db();o[i]=p;up(p)}return o}}}
function dosTime(d=new Date()){return{t:(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1),d:((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate()}}
async function zipBuild(files,pw){/* files: [{name, data:Uint8Array|string}] */const parts=[],cen=[];let off=0;const T=dosTime();
 for(const f of files){const nm=enc8(f.name),raw=typeof f.data==='string'?enc8(f.data):f.data,crc=crc32(raw);let body=raw,meth=0;
  if(raw.length>64&&!f.store){const z=await deflateRaw(raw);if(z&&z.length<raw.length){body=z;meth=8}}
  let flag=0x0800;if(pw){flag|=1;const zc=zcrypt(pw),hd=crypto.getRandomValues(new Uint8Array(12));hd[11]=crc>>>24;const eh=zc.enc(hd),eb=zc.enc(body);body=new Uint8Array(12+eb.length);body.set(eh);body.set(eb,12)}
  const lh=new DataView(new ArrayBuffer(30));lh.setUint32(0,0x04034b50,true);lh.setUint16(4,20,true);lh.setUint16(6,flag,true);lh.setUint16(8,meth,true);lh.setUint16(10,T.t,true);lh.setUint16(12,T.d,true);lh.setUint32(14,crc,true);lh.setUint32(18,body.length,true);lh.setUint32(22,raw.length,true);lh.setUint16(26,nm.length,true);lh.setUint16(28,0,true);
  parts.push(new Uint8Array(lh.buffer),nm,body);
  const ch=new DataView(new ArrayBuffer(46));ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint16(8,flag,true);ch.setUint16(10,meth,true);ch.setUint16(12,T.t,true);ch.setUint16(14,T.d,true);ch.setUint32(16,crc,true);ch.setUint32(20,body.length,true);ch.setUint32(24,raw.length,true);ch.setUint16(28,nm.length,true);ch.setUint32(42,off,true);
  cen.push(new Uint8Array(ch.buffer),nm);off+=30+nm.length+body.length}
 const cs=cen.reduce((t,u)=>t+u.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
 const all=[...parts,...cen,new Uint8Array(e.buffer)],out=new Uint8Array(all.reduce((t,u)=>t+u.length,0));let p=0;all.forEach(u=>{out.set(u,p);p+=u.length});return out}
const isZip=u=>u&&u.length>22&&u[0]===0x50&&u[1]===0x4b&&u[2]===3&&u[3]===4;
function zipList(u){const v=new DataView(u.buffer,u.byteOffset,u.byteLength);let e=-1;for(let i=u.length-22;i>=Math.max(0,u.length-65558);i--)if(v.getUint32(i,true)===0x06054b50){e=i;break}
 if(e<0)throw Object.assign(new Error('zip'),{code:'bad'});const n=v.getUint16(e+10,true);let p=v.getUint32(e+16,true);const out=[];
 for(let k=0;k<n;k++){if(v.getUint32(p,true)!==0x02014b50)throw Object.assign(new Error('zip'),{code:'bad'});const flag=v.getUint16(p+8,true),meth=v.getUint16(p+10,true),time=v.getUint16(p+12,true),crc=v.getUint32(p+16,true),cs=v.getUint32(p+20,true),us=v.getUint32(p+24,true),nl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),lo=v.getUint32(p+42,true);
  const name=dec8(u.subarray(p+46,p+46+nl));if(v.getUint32(lo,true)!==0x04034b50)throw Object.assign(new Error('zip'),{code:'bad'});const ds=lo+30+v.getUint16(lo+26,true)+v.getUint16(lo+28,true);
  if(ds+cs>u.length)throw Object.assign(new Error('zip'),{code:'bad'});out.push({name,flag,meth,time,crc,cs,us,data:u.subarray(ds,ds+cs),enc:!!(flag&1)});p+=46+nl+xl+cl}return out}
async function zipRead(en,pw){let b=en.data;if(en.enc){if(pw==null)throw Object.assign(new Error('pw'),{code:'pw'});const zc=zcrypt(pw),h=zc.dec(b.subarray(0,12));const chk=en.flag&8?(en.time>>>8)&255:en.crc>>>24;if(h[11]!==chk)throw Object.assign(new Error('pw'),{code:'badpw'});b=zc.dec(b.subarray(12))}
 let raw=en.meth===8?await inflateRaw(b):en.meth===0?b:null;if(!raw)throw Object.assign(new Error('meth'),{code:'bad'});if(raw.length!==en.us||crc32(raw)!==en.crc)throw Object.assign(new Error('crc'),{code:en.enc?'badpw':'bad'});return raw}
/* XLSX (inline strings, RTL sheets) */
const xesc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'');
const colN=i=>{let s='';i++;while(i){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s};
async function xlsxBuild(sheets,rtl=true){const files=[];const sh=sheets.map((s,i)=>({...s,file:`sheet${i+1}.xml`,nm:String(s.name).replace(/[\[\]\*\/\\\?:]/g,' ').slice(0,31)||'Sheet'+(i+1)}));
 files.push({name:'[Content_Types].xml',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sh.map(s=>`<Override PartName="/xl/worksheets/${s.file}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`});
 files.push({name:'_rels/.rels',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`});
 files.push({name:'xl/workbook.xml',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sh.map((s,i)=>`<sheet name="${xesc(s.nm)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`});
 files.push({name:'xl/_rels/workbook.xml.rels',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sh.map((s,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/${s.file}"/>`).join('')}<Relationship Id="rId${sh.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`});
 files.push({name:'xl/styles.xml',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="11"/><name val="Arial"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF7F6F2"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/></cellXfs></styleSheet>`});
 sh.forEach(s=>{const rows=s.rows.map((r,ri)=>`<row r="${ri+1}">${r.map((c,ci)=>{const ref=colN(ci)+(ri+1),st=ri===0?' s="1"':'';if(c==null||c==='')return'';if(typeof c==='number'&&isFinite(c))return `<c r="${ref}"${st}><v>${c}</v></c>`;return `<c r="${ref}" t="inlineStr"${st}><is><t xml:space="preserve">${xesc(c)}</t></is></c>`}).join('')}</row>`).join('');
  const w=(s.rows[0]||[]).map((_,ci)=>{const m=Math.max(...s.rows.map(r=>String(r[ci]==null?'':r[ci]).length));return `<col min="${ci+1}" max="${ci+1}" width="${Math.min(60,Math.max(8,m+2))}" customWidth="1"/>`}).join('');
  files.push({name:'xl/worksheets/'+s.file,data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"${rtl?' rightToLeft="1"':''}/></sheetViews>${w?`<cols>${w}</cols>`:''}<sheetData>${rows}</sheetData></worksheet>`})});
 return zipBuild(files)}
async function xlsxRead(u){const en=zipList(u),get=async n=>{const e=en.find(x=>x.name===n);return e?dec8(await zipRead(e)):null};const wb=await get('xl/workbook.xml');if(!wb)throw Object.assign(new Error('xlsx'),{code:'bad'});
 const P=x=>new DOMParser().parseFromString(x,'application/xml'),W=P(wb),rels=P(await get('xl/_rels/workbook.xml.rels')||'<r/>'),ssx=await get('xl/sharedStrings.xml'),ss=ssx?[...P(ssx).getElementsByTagName('si')].map(si=>[...si.getElementsByTagName('t')].map(t=>t.textContent).join('')):[];
 const out=[];for(const s of W.getElementsByTagName('sheet')){const rid=s.getAttribute('r:id')||s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id');const rel=[...rels.getElementsByTagName('Relationship')].find(r=>r.getAttribute('Id')===rid);if(!rel)continue;
  const t=rel.getAttribute('Target').replace(/^\//,'');const x=await get(t.startsWith('xl/')?t:'xl/'+t);if(!x)continue;const rows=[];
  for(const r of P(x).getElementsByTagName('row')){const row=[];for(const c of r.getElementsByTagName('c')){const ref=c.getAttribute('r')||'',L=ref.replace(/\d+/g,'');let ci=0;for(const ch of L)ci=ci*26+(ch.charCodeAt(0)-64);ci--;const ty=c.getAttribute('t'),vv=c.getElementsByTagName('v')[0];
    let val=ty==='inlineStr'?[...c.getElementsByTagName('t')].map(t=>t.textContent).join(''):ty==='s'?ss[+(vv&&vv.textContent)]:vv?vv.textContent:'';if(ty!=='s'&&ty!=='inlineStr'&&ty!=='str'&&val!==''&&!isNaN(+val))val=+val;row[ci<0?row.length:ci]=val}rows.push(Array.from(row,x=>x==null?'':x))}
  out.push({name:s.getAttribute('name'),rows})}return out}
/* CSV with BOM so Excel opens Arabic correctly */
const csvCell=c=>{const s=c==null?'':String(c);return/[",\n\r;]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
const csvBuild=rows=>'﻿'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n');
function csvParse(t){t=t.replace(/^﻿/,'');const rows=[];let row=[],f='',q=false;const sep=(t.split('\n')[0].match(/;/g)||[]).length>(t.split('\n')[0].match(/,/g)||[]).length?';':',';
 for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}else if(c==='"')q=true;else if(c===sep){row.push(f);f=''}else if(c==='\n'||c==='\r'){if(c==='\r'&&t[i+1]==='\n')i++;row.push(f);rows.push(row);row=[];f=''}else f+=c}
 if(f!==''||row.length){row.push(f);rows.push(row)}return rows.filter(r=>r.some(x=>String(x).trim()!==''))}
/* measurement unit for display/export only (ST07); stored data stay in cm */
const UNITS={cm:['cm',1],m:['m',100],in:['in',2.54]};
const uName=()=>(UNITS[settings.unit]||UNITS.cm)[0];
const uConv=cm=>{const k=(UNITS[settings.unit]||UNITS.cm)[1];return Math.round(cm/k*100)/100};

