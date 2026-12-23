/* ---------- Map ---------- */
/* test mode: all the player's buildings and units, already ready */
function garnir(){const ok=(x,y,w,h)=>{for(let j=-1;j<=h;j++)for(let i=-1;i<=w;i++)if(!dans(x+i,y+j)||S.bloc[I(x+i,y+j)]||S.T[I(x+i,y+j)])return false;return true};
 S.age=[3,3];
 S.ents.filter(e=>e.type==='foyer').forEach(f=>{const eq=f.eq,sg=eq?-1:1;EQP=eq;
  for(const t of['chateau','eglise','moulin','univ','cour','tour','atelier','forge','grenier','tour','case_','case_','case_','case_','case_','case_','case_','case_','case_']){const s=B[t].s;let m=null;
   for(let y=f.y-15;y<f.y+18-s;y++)for(let x=f.x-15;x<f.x+18-s;x++){const dx=x+s/2-f.x-2,dy=y+s/2-f.y-2,c=Math.hypot(dx,dy)+((dx-dy)*sg>0?3:0);if(!(x<f.x+6&&x+s>f.x-2&&y<f.y+6&&y+s>f.y-2)&&(!m||c<m[2])&&ok(x,y,s,s)&&relie(f.x+2,f.y+4.5,x-1,y-1))m=[x,y,c]}
   if(m)batir(eq,t,m[0],m[1],true)}
  const l=[];for(const[t,n]of eq?[['fantassin',5],['piquier',4],['archer',6],['frondeur',2],['buffle',2],['chevalier',4],['onagre',1],['moine',1]]:[['fantassin',6],['piquier',6],['archer',8],['frondeur',4],['buffle',4],['chevalier',6],['belier',2],['onagre',3],['trebuchet',2],['moine',4]])for(let i=0;i<n;i++)l.push(t);
  const P=l.map(t=>unite(eq,t,f.x+2,f.y+5)),q=placer(P,f.x+2+sg*6,f.y+2-sg*6,'ligne',-.785*sg+(eq?1.57:0));for(const[u,x,y]of q){u.x=x;u.y=y;u.dir=-.785+(eq?3.14:0)}});EQP=0;
 for(const k in S.r[0])S.r[0][k]=3000}
/* twin hills (x,y) -> (y,x), one flank blocked by rocks; they are climbed from the other sides */
function collines(base,loin){const M=S.mont;for(let e=0;e<500&&M.length<8;e++){const r=3.4+rnd()*1.6,x=Math.round(14+rnd()*(N-28)),y=Math.round(14+rnd()*(N-28)),L=r+6.5;if(y<x||Math.hypot(x-base[0]-2,y-base[1]-2)<loin+r)continue;
  if(y-x<L*1.5||M.some(m=>Math.hypot(m.x-x,m.y-y)<m.r+r+12))continue;let ok=1;for(let j=-Math.ceil(L)-1;ok&&j<=L+1;j++)for(let i=-Math.ceil(L)-1;i<=L+1;i++)if(!dans(x+i,y+j)||S.dr[I(x+i,y+j)]<3||S.bloc[I(x+i,y+j)]){ok=0;break}if(!ok)continue;
  const H=40+r*4|0,p=rnd()*6,c=rnd()<.5,t=rnd()<.5?'cuivre':'pierre',k=rnd()*2|0;for(const s of[0,1]){const m={x:s?y:x,y:s?x:y,r,t,L:Math.ceil(L)};M.push(m);
   for(let j=-m.L;j<=m.L;j++)for(let i=-m.L;i<=m.L;i++){const a=s?j:i,b=s?i:j,d=Math.cbrt(Math.abs(a)**3+Math.abs(b)**3)-Math.sin(Math.atan2(b,a)*3+p)*.5,h=H*lis((r+5.4-d)/5.4);if(h>.3)S.h[(m.y+j)*(N+1)+m.x+i]=h}
   /* rocky flank: bars of three tiles */
   const v=c!==!!s,o=Math.round(r+1.8);for(const q of r>3.6?[-5,-2,1]:[-4,-1]){const X=v?m.x+o:m.x+q,Y=v?m.y+q:m.y+o;S.fal.push({x:X,y:Y,v,k:v?'fal_'+(q+k&1):'fal_2'});for(let n=0;n<3;n++)S.T[I(v?X:X+n,v?Y+n:Y)]=3}}}}
/* rocks, reeds and lily pads in the water at the edge, tufts in the grass: decor, never an obstacle */
function decorer(){const D=S.deco,t=(x,y)=>dans(x,y)?S.T[I(x,y)]:1,ar=S.map===1;for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++){const i=I(x,y),a=rnd(),b=rnd(),u=x+.3+rnd()*.4,v=y+.3+rnd()*.4,m=(k,n)=>D.push({x:u,y:v,k:k+'_'+(b*n|0),e:.8+a%.1*4});if(S.pont[i])continue;
  if(S.T[i]===1){const bord=[[1,0],[-1,0],[0,1],[0,-1]].some(([p,q])=>dans(x+p,y+q)&&S.T[I(x+p,y+q)]===0),gue=[-3,-2,-1,1,2,3].some(k=>t(x+k,y+k)===2||t(x+k,y-k)===2);if(gue)continue;if(bord){if(a<.09)m('jonc',3);else if(a<.19)m('rosl',2);else if(a<.26)D.push({x:u,y:v,k:'mass_0',e:.8+b*.3});else if(a<.33)D.push({x:u,y:v,k:'papy_0',e:.8+b*.4});else if(a<(ar?.36:.43))m('rive',3);else if(a<.45)D.push({x:u,y:v,k:'buch_0',e:1})}else if(a<.1)D.push({x:u,y:v,k:b<.4?'nenu_0':b<.8?'nenb_0':'nenb_1',e:.7+b*.3});
   else if(a>.5&&S.dr[i]>=0){let ok=1;for(let q=-2;ok&&q<3;q++)for(let p=-2;p<3;p++)if(t(x+p,y+q)!==1||!dans(x+p,y+q)){ok=0;break}if(ok&&!D.some(o=>o.k[0]==='e'&&Math.hypot(o.x-u,o.y-v)<19))D.push({x:x+.5,y:y+.5,k:b<.7?'epav_0':'epav_1',e:.8})}}
  else if(!S.T[i]&&!S.bloc[i]&&a<(S.dr[i]<4?.05:.022))m('touf',2)}
 for(const f of S.fal)if(rnd()<.7){const q=rnd()<.5?0:2;D.push({x:f.x+(f.v?.9:q)+.2,y:f.y+(f.v?q:.9)+.2,k:'buis_'+(rnd()*2|0),e:.8})}}
const DECB={moulin:[['foin_0',.05,1,.8],['etal_0',1,.3,.9]],foyer:[['char_1',.98,.28,.9],['etal_0',.3,1,1]],grenier:[['foin_0',.98,.75,.8],['etal_0',.25,1,.9]],forge:[['tasb_0',1,.25,1],['etal_0',.2,1,.9]],atelier:[['tasb_0',1,.2,1.1],['char_0',.2,1,.9]],cour:[['foin_1',1,.2,.9],['tasb_0',.15,1,.9]],temple:[['amph_0',1,.2,.8],['amph_0',.15,1,.8]],univ:[['amph_0',.12,1,.7]],eglise:[['amph_0',.12,1,.8]],chateau:[['foin_1',1,.12,1],['etal_0',.12,1,1]]};
const dessDecB=([d,x,y])=>{const s=SPR[d[0]],[a,b]=iso(x,y);ombre(s,a,b,d[3]);pose_(s,s.im,a,b,d[3])};
const dessDeco=d=>{const s=SPR[d.k],[a,b]=iso(d.x,d.y);ombre(s,a,b,d.e);pose_(s,s.im,a,b,d.e)};
/* a rock bar is drawn in three slices, to pass in front of or behind it */
/* the ridge stone is almost white: tint it once towards the colours of the ground */
function roche(s){if(s.te)return s.te;const w=s.im.width,h=s.im.height,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(s.im,0,0);x.globalCompositeOperation='multiply';const G=x.createLinearGradient(0,0,0,h);G.addColorStop(0,'#d0c6b0');G.addColorStop(1,'#988f76');x.fillStyle=G;x.fillRect(0,0,w,h);x.globalCompositeOperation='destination-in';x.drawImage(s.im,0,0);return s.te=c}
function dessFal([f,n]){const s=SPR[f.k],[X,Y]=iso(f.x+(f.v?.5:1.5),f.y+(f.v?1.5:.5)),m=f.v?2-n:n,im=mip(roche(s),s.w*EFAL),w=im.width/3,l=s.w*EFAL/3;g.drawImage(im,m*w,0,w,im.height,X+s.x*EFAL+m*l,Y+s.y*EFAL,l+(m<2?.6:0),s.h*EFAL)}
const EFAL=1.38;
function nouvelle(diff,test){MORTS=[];
 for(let essai=0;essai<30;essai++){
  S={graine:(Math.random()*1e9)|0,diff,t:0,crue:false,map:MAP,T:new Uint8Array(N*N),bloc:new Array(N*N).fill(null),pont:new Array(N*N).fill(null),ponts:[],dr:new Float32Array(N*N).fill(99),h:new Float32Array((N+1)*(N+1)),mont:[],fal:[],deco:[],vu:new Uint8Array(N*N),ents:[],betes:[],txt:[],ondes:[],gis:[],proj:[],part:[],id:1,fin:null,
   r:[{nour:200,bois:200,or:100,pier:200},{nour:200,bois:200,or:100,pier:200}],age:[0,0],tec:[{},{}],fiche:[],stat:{formes:0,vaincus:0,perdus:0,recolte:0},ia:{t:0,vague:0,proch:[340,240,170][diff]},tv:0};
  HT=S.h;EQP=0;const a=rnd()*6,b=rnd()*6,gues=[36+rnd()*8,84+rnd()*8,132+rnd()*8,184+rnd()*8],eau=[],C=[24,95],arene=MAP===1;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   if(arene){for(const[p,q]of[C,[C[1],C[0]]]){const m=Math.max(Math.abs(x-p),Math.abs(y-q));if(m===19||m===20){S.T[I(x,y)]=1;eau.push([x,y])}}continue}
   const s=x+y,d=x-y+Math.sin(s*.07+a)*8+Math.sin(s*.17+b)*2.5;
   if(Math.abs(d)<4.4){S.T[I(x,y)]=gues.some(q=>Math.abs(s-q)<5)?2:1;eau.push([x,y])}}
  for(const e of eau)for(let y=Math.max(0,e[1]-6);y<=Math.min(N-1,e[1]+6);y++)for(let x=Math.max(0,e[0]-6);x<=Math.min(N-1,e[0]+6);x++){const i=I(x,y),m=Math.hypot(e[0]-x,e[1]-y);if(m<S.dr[i])S.dr[i]=m}
  const bases=arene?[[22,93],[93,22]]:[[18,96],[96,18]];
  bases.forEach((p,i)=>{batir(i,'foyer',p[0],p[1],true)});
  if(arene)for(const i of[0,1]){const mi=(x,y)=>i?[y,x]:[x,y],[p,q]=C;for(const[x,y,or]of[[p-12,q-18,0],[p+8,q-18,0],[p+18,q-12,1],[p+18,q+8,1]])batir(i,'porte',...mi(x,y),true,i?1-or:or);
   for(let k=-18;k<=18;k++)for(const[x,y]of[[p+k,q-18],[p+k,q+18],[p-18,q+k],[p+18,q+k]])if(!S.bloc[I(...mi(x,y))])batir(i,'mur',...mi(x,y),true)}
  collines(arene?[22,93]:[18,96],arene?33:25);
  const mine=(x,y)=>{for(let j=-1;j<2;j++)for(let i=-1;i<2;i++)if(!dans(x+i,y+j)||!plate(x+i,y+j)||S.T[I(x+i,y+j)]===3)return false;return true};
  const amas=(type,cx,cy,n,q)=>{let k=0;for(let e=0;e<420&&k<n;e++){const r=1+e/(n>25?38:45),x=Math.round(cx+(rnd()*2-1)*r),y=Math.round(cy+(rnd()*2-1)*r);
    if(!dans(x,y)||S.T[I(x,y)]||S.bloc[I(x,y)]||(type==='cuivre'||type==='pierre')&&!mine(x,y)||bases.some(p=>x>p[0]-3&&x<p[0]+6&&y>p[1]-3&&y<p[1]+6))continue;
    if(S.ents.some(o=>o.type==='porte'&&dist(x+.5,y+.5,rect(o))<2.6))continue;
    const n_={gis:1,type:VISU[type],vis:type,x,y,q,max:q,g:rnd()};S.gis.push(n_);S.bloc[I(x,y)]=n_;k++}};
  /* symmetry: (x,y) -> (y,x) */
  const deux=(t,x,y,n,q)=>{amas(t,x,y,n,q);amas(t,y,x,n,q)};
  if(arene)for(const[t,x,y,n,q]of[['orge',32,99,7,240],['orge',14,90,7,240],['baie',25,105,8,220],['cuivre',13,102,7,320],['cuivre',35,88,5,320],['pierre',21,83,6,320],['pierre',35,108,4,320],['bois',10,109,24,130],['bois',38,111,18,130],['bois',10,81,22,130],['bois',26,80,12,130],['bois',9,96,14,130],
    ['cuivre',52,66,8,400],['cuivre',70,98,6,350],['cuivre',18,52,6,350],['pierre',46,52,6,350],['pierre',64,84,6,350],['orge',38,62,8,260],['orge',60,96,8,260],['orge',12,62,7,260],['roseau',56,58,7,220],
    ['bois',56,78,44,130],['bois',36,48,44,130],['bois',28,64,30,130],['bois',58,110,44,130],['bois',10,34,44,130],['bois',14,12,44,130],['bois',80,90,40,130],['bois',106,108,44,130],['bois',84,112,40,130],['bois',50,92,24,130],['bois',62,66,24,130]])deux(t,x,y,n,q);
  else for(const[t,x,y,n,q]of[['orge',28,103,7,240],['orge',12,93,6,240],['baie',28,91,8,220],['cuivre',12,106,7,320],['cuivre',36,101,5,320],['pierre',21,84,5,320],['pierre',30,112,5,320],['orge',14,80,7,240],
    ['bois',7,86,30,130],['bois',25,74,34,130],['bois',38,88,30,130],['bois',20,114,24,130],['bois',46,104,36,130],['bois',8,68,36,130],
    ['cuivre',40,72,7,400],['cuivre',18,54,6,350],['cuivre',62,104,6,350],['pierre',30,62,6,350],['pierre',56,92,6,350],['orge',50,66,8,260],['orge',33,46,7,260],['orge',74,100,7,260],['orge',10,32,7,240],['roseau',42,54,8,220],['roseau',68,80,8,220],['roseau',86,99,8,220],['roseau',22,34,8,220],
    ['bois',14,42,40,130],['bois',52,78,40,130],['bois',78,111,42,130],['bois',58,114,34,130],['bois',30,56,28,130],['bois',98,113,34,130],['bois',6,20,34,130],['bois',62,88,20,130]])deux(t,x,y,n,q);
  for(const m of S.mont)amas(m.t,m.x,m.y,4,380);
  for(const[x,y,l]of arene?[[12,84,['sanglier']],[33,104,['sanglier']],[36,80,['mouton','mouton','mouton']],[12,107,['mouton','mouton']],[48,96,['ours']],[8,62,['ours']],[33,92,['cerf','biche','biche']],[46,72,['cerf','biche','biche','biche']],[30,58,['mouton','mouton']],[72,92,['cerf','biche','biche']],[60,60,['mouton','mouton']]]
   :[[31,86,['sanglier']],[30,109,['sanglier']],[56,84,['sanglier']],[32,108,['mouton','mouton','mouton']],[8,84,['mouton','mouton']],[52,72,['ours']],[12,50,['ours']],[33,96,['cerf','biche','biche','biche']],[24,80,['mouton','mouton']],[46,96,['mouton','mouton']],[44,82,['cerf','biche','biche']],[20,62,['cerf','biche','biche']],[70,108,['cerf','biche','biche']],[36,64,['mouton','mouton']]]){troupeau(x+.5,y+.5,l);troupeau(y+.5,x+.5,l)}
  bases.forEach((p,i)=>{for(let k=0;k<4;k++)unite(i,'batisseur',p[0]+k+.5,p[1]+4.6);unite(i,'eclaireur',p[0]+5.5,p[1]+4.6)});
  let ch;if(arene){const m={x0:60,y0:60,x1:61,y1:61};ch=chemin(24.5,98.5,m,3);EQP=1;if(ch.ok)ch=chemin(95.5,27.5,m,3);EQP=0}else ch=chemin(20.5,101.5,{x0:96,y0:22,x1:98,y1:23},.8);
  if(ch.ok)break;
 }
 decorer();if(test)garnir();
 sel=[];place=null;modeA=false;pause=false;menu='';GRP={};VIT=1;aide=false;sig='';
 peindreTerrain();selRes=null;poserLieux();if(MAP)for(let y=75;y<=115;y++)for(let x=4;x<=44;x++)S.vu[I(x,y)]=1;vision();const f0=S.ents[0],p=iso(f0.x+2,f0.y+2);cam={x:p[0],y:p[1]+40,z:1};trace=null;
 $('ecran').style.display='none';fermeChoix();if(test)setTimeout(()=>{for(const a of[1,2,3])choixAge(0,a)},400);dire(test?'Test mode: everything is ready. Select your troops and try them.':MAP?'Your walls protect you. Gather, arm yourself, and lower your drawbridges when you are ready.':'Your Franks are awakening. Gather, build, and watch the river.');
}
function ent(o){o.id=S.id++;o.vif=true;S.ents.push(o);return o}
const SEXE=[0,0];function unite(eq,type,x,y){const m=pvMax(eq,type);return ent({u:1,h:type==='batisseur'?SEXE[eq]++&1:0,eq,type,x,y,pv:m,max:m,ordre:{k:'rien'},ch:null,cad:0,scan:rnd(),anim:rnd()*9,sens:1,porte:null,rep:0,frappe:0})}
const emp=(t,or)=>{const d=B[t];return d.lg?or?[1,d.lg]:[d.lg,1]:[d.s,d.s]};
function batir(eq,type,x,y,fini,or=0){const d=B[type],m=pvMax(eq,type),[ex,ey]=emp(type,or),b=ent({b:1,eq,type,x,y,s:d.s,ex,ey,or,o:0,pv:fini?m:m*(type==='mur'||type==='porte'?.25:.1),max:m,prog:fini?1:0,file:[],ral:null,cad:0,vuJ:eq===0});
 for(let j=0;j<ey;j++)for(let i=0;i<ex;i++)S.bloc[I(x+i,y+j)]=b;if(fini&&type==='porte')ponter(b);return b}
const monMur=(b,t)=>b&&t==='porte'&&b.type==='mur'&&!b.eq;
const libre=(type,x,y,or)=>{const[w,h]=emp(type,or);for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(!dans(x+i,y+j)||S.bloc[I(x+i,y+j)]&&!monMur(S.bloc[I(x+i,y+j)],type)||S.T[I(x+i,y+j)]||type!=='mur'&&!plate(x+i,y+j))return false;return true};
const rect=e=>e.b?e.pont?{x0:e.x+Math.min(0,e.pont.dx*e.pont.n),y0:e.y+Math.min(0,e.pont.dy*e.pont.n),x1:e.x+e.ex+Math.max(0,e.pont.dx*e.pont.n),y1:e.y+e.ey+Math.max(0,e.pont.dy*e.pont.n)}:{x0:e.x,y0:e.y,x1:e.x+e.ex,y1:e.y+e.ey}:e.gis?{x0:e.x,y0:e.y,x1:e.x+1,y1:e.y+1}:{x0:e.x,y0:e.y,x1:e.x,y1:e.y};
const dist=(x,y,r)=>Math.hypot(Math.max(r.x0-x,0,x-r.x1),Math.max(r.y0-y,0,y-r.y1));
const centre=e=>e.b?[e.x+e.ex/2,e.y+e.ey/2]:e.gis?[e.x+.5,e.y+.5]:[e.x,e.y];

