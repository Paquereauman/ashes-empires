/* ---------- Assets (0 A.D., Wildfire Games, CC-BY-SA 3.0) ---------- */
const lis=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)},gros=t=>U[t].monte||U[t].engin,DUREE=.6,mod=(a,b)=>((a%b)+b)%b;
const ACC={},SPR={},TER={},UNI={},ICM={};let PRET=false;
const oct=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0));
async function photo(b){const i=new Image();i.src='data:image/webp;base64,'+b;await i.decode();return i}
const toile=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
async function charger(fait){const A=JSON.parse($('assets').textContent);SONS=A.son;MUSQ=A.mus;for(const[i,c]of[['volm','m'],['vole','e']]){$(i).value=REG[c]*100;$(i).oninput=e=>{REG[c]=e.target.value/100;regle()};$(i).onchange=e=>e.target.blur()}$('assets').remove();await moteur(A.wasm);await Promise.all(Object.keys(A.acc).map(async k=>{ACC[k]=await photo(A.acc[k])}));{const e=document.createElement('style');e.textContent=Object.entries(A.ico).map(([k,b])=>`.i-${k}{background-image:url(data:image/webp;base64,${b})}`).join('');document.head.append(e);for(const k in A.ico)ICM[k]=1}let n=0;const T=Object.keys(A.spr).length+Object.keys(A.ter).length+Object.keys(A.uni).length,un=()=>fait(++n/T);
 const enT=i=>{const c=toile(i.naturalWidth,i.naturalHeight);c.getContext('2d').drawImage(i,0,0);return c};
 await Promise.all([...Object.entries(A.spr).map(async([k,s])=>{[s.im,s.om]=(await Promise.all([photo(s.im),photo(s.om)])).map(enT);
   const w=Math.ceil(s.w),h=Math.ceil(s.h),c=toile(w,h),q=c.getContext('2d',{willReadFrequently:true});q.drawImage(s.im,0,0,w,h);const d=q.getImageData(0,0,w,h).data;s.mw=w;s.mh=h;s.ma=new Uint8Array(w*h);for(let i=0;i<w*h;i++)s.ma[i]=d[i*4+3];SPR[k]=s;un()}),
  ...Object.entries(A.ter).map(async([k,b])=>{TER[k]=enT(await photo(b));un()}),
  ...Object.entries(A.uni).map(async([k,m])=>{const[im,buf]=await Promise.all([photo(m.im),new Response(new Blob([oct(m.bin)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()]);
   const v0=m.nv*22,i0=v0+m.ni*2+(m.ni%2?2:0),B=m.nb,F=m.nf,s=new Int16Array(buf.slice(i0,i0+B*12*F*2)),M=new Float32Array(F*B*12);
   for(let b=0;b<B;b++)for(let l=0;l<12;l++){const e=(l%4===3?m.mt:m.ml)/32767;let a=0;for(let f=0,o=(b*12+l)*F;f<F;f++){a=(a+s[o+f])<<16>>16;M[(f*B+b)*12+l]=a*e}}
   UNI[k]={...m,im,M,som:buf.slice(0,v0),ix:buf.slice(v0,v0+m.ni*2),bin:0};un()})]);
 UNI.trebuchet_1=UNI.trebuchet_0;UNI.eclaireur_0=UNI.buffle_0;UNI.eclaireur_1=UNI.buffle_1;PRET=true}

