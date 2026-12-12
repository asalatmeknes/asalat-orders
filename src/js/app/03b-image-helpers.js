/* restored 12/12: image and upload helpers still used by client files, salon table photos, follow-ups and order media (they were removed with the products catalogue on 11/12) */
/* images: resized JPEG uploaded as JSON packages (same storage as recordings) + small inline thumbnail */
async function imgResize(file,max,q){const u=URL.createObjectURL(file);try{const im=new Image();im.src=u;await im.decode();const s=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight)),w=Math.max(1,Math.round(im.naturalWidth*s)),h=Math.max(1,Math.round(im.naturalHeight*s));
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;const cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,w,h);cx.drawImage(im,0,0,w,h);return await new Promise(r=>cv.toBlob(r,'image/jpeg',q))}finally{URL.revokeObjectURL(u)}}
/* decision of 11/12: photos keep their original quality up to 50 MB; only a larger photo is reduced (first to 4000 px, then 1600 px) */
const IMGMAX=50*1024*1024;
async function imgKeep(f){if(!f||(f.size||0)<=IMGMAX)return f;let r=null;try{r=await imgResize(f,4000,.9)}catch(e){}if(!r||r.size>IMGMAX){try{r=await imgResize(f,1600,.85)}catch(e){}}return r||f}
async function assetPut(blob,id,name){const n=Math.max(1,Math.ceil(blob.size/PART)),ids=[];for(let i=0;i<n;i++){const part=blob.slice(i*PART,Math.min(blob.size,(i+1)*PART));
 const pkg=new Blob([JSON.stringify({kind:'asalat-media',v:1,mid:id,name:name||'',type:blob.type||'',size:blob.size,part:i,parts:n,data:await b64(part)})],{type:'application/json'});ids.push((await ASSETS.upload(pkg)).id)}return ids}
