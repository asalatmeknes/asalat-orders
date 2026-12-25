/* 14/12: an open ⋮ menu closes on a tap anywhere outside it (it used to close only from its own ⋮ button on some pages).
   A tap outside only closes the menu; the next tap acts. */
document.addEventListener('pointerdown',e=>{if(e.target.closest('.dd,#v6dlg,#stsheet,#lkscr'))return;let o=false;
 const off=(obj,k,v)=>{if(typeof obj!=='undefined'&&obj&&obj[k]){obj[k]=v;o=true}};
 try{off(CLS,'menu',null)}catch(x){}try{off(DT,'menu',false)}catch(x){}try{if(DT.im!=null){DT.im=null;o=true}}catch(x){}try{off(FF,'menu','')}catch(x){}try{off(FD,'menu',false)}catch(x){}
 try{off(acUI,'menu',false)}catch(x){}try{off(SS,'menu',null)}catch(x){}try{off(OF,'menu',null)}catch(x){}try{off(CLK,'m',null)}catch(x){}
 if(o){render(true);if(!e.target.closest('#app'))return;const stop=c=>{c.stopPropagation();c.preventDefault()};document.addEventListener('click',stop,{capture:true,once:true});setTimeout(()=>document.removeEventListener('click',stop,true),400)}},true);
