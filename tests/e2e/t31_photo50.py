from base import *
build(); srv = serve(); fs = FakeSupa()
with sync_playwright() as p:
    b = launch(p); ca, A = device(b, fs); register(A, 'المدير', '0501111111', 'secret1'); home(A)
    print('— photos keep their quality up to 50 MB (11/12)')
    r = E(A, """(async()=>{const cv=document.createElement('canvas');cv.width=3000;cv.height=2000;const x=cv.getContext('2d');for(let i=0;i<400;i++){x.fillStyle=`hsl(${i*7},70%,50%)`;x.fillRect(Math.random()*3000,Math.random()*2000,200,150)}
      const f=await new Promise(r=>cv.toBlob(r,'image/jpeg',.98));const k=await imgKeep(f);
      const im=new Image();im.src=URL.createObjectURL(k);await im.decode();return [f===k,im.naturalWidth,IMGMAX/1048576].join()})()""")
    ok('a photo under 50 MB is kept as it is (full size, not 1600 px)', r == 'true,3000,50', r)
    r = E(A, """(async()=>{const cv=document.createElement('canvas');cv.width=5000;cv.height=3000;const x=cv.getContext('2d');x.fillStyle='#8a6';x.fillRect(0,0,5000,3000);
      const f=await new Promise(r=>cv.toBlob(r,'image/jpeg',.9));const old=IMGMAX;Object.defineProperty(f,'size',{value:60*1048576});const k=await imgKeep(f);
      const im=new Image();im.src=URL.createObjectURL(k);await im.decode();return [k!==f,Math.max(im.naturalWidth,im.naturalHeight)<=4000].join()})()""")
    ok('a photo over 50 MB is reduced', r == 'true,true', r)
    ok('order media photos go through the same rule', 'imgKeep(blob)' in E(A, "addMedia.toString()"))
    ok('follow-up/chat photos too', 'imgKeep' in E(A, "fPrep.toString()"))
    r = E(A, "[mParts({size:9*1048576,parts:[]}),mParts({size:9*1048576,parts:['a']}),mParts({size:9*1048576,parts:[],psz:4194304}),mDone({size:20*1048576,parts:['a','b']})].join()")
    ok('upload parts (11/12): 4 MB for new files; a file already half-sent keeps 12 MB parts', r == '3,1,3,true', r)
    r = E(A, """(async()=>{UPTO=300;const real=ASSETS;ASSETS=Object.assign({},real,{upload:()=>new Promise(()=>{})});const m={id:'mt1',kind:'image',type:'image/jpeg',size:5*1048576,parts:[]};let err='';
      try{await mUpload(m,new Blob([new Uint8Array(5*1048576)]),null,null)}catch(e){err=e.message}finally{ASSETS=real;UPTO=120000}return err+','+m.parts.length})()""")
    ok('a part that never answers fails after the time limit (then it is retried), no endless «جارٍ الرفع»', r == 'timeout,0', r)
    ok('no page errors', not A.errs, A.errs)
    b.close()
summary()
