/* ---------- Aligned farms, sites, relics, follow, heal ---------- */
function placeChamp(eq,x,y,R=6.5){const l=[];for(const b of S.ents)if(b.b&&b.vif&&b.eq===eq&&b.prog>=1&&(b.type==='foyer'||b.type==='moulin')){const[cx,cy]=centre(b);if(Math.hypot(cx-x,cy-y)>13)continue;
  for(const i of[-8,-4,0,b.ex+1,b.ex+5])for(const j of[-8,-4,0,b.ey+1,b.ey+5]){if(!i&&!j)continue;const d=Math.hypot(b.x+i+1.5-x,b.y+j+1.5-y);if(d<R)l.push([d,b.x+i,b.y+j])}}
 l.sort((a,b)=>a[0]-b[0]);for(const[,X,Y]of l)if(libre('champ',X,Y)&&(eq||S.vu[I(X+1,Y+1)]))return[X,Y];return null}
let selRes=null;
const LIEU={sorc:'Witch\'s Hut',camp:'Abandoned Camp',cercle:'Stone Circle'},LIEUA={sorc:'the witch\'s hut',camp:'an abandoned camp',cercle:'a stone circle'};
function placeLieu(x,y,w){for(let r=0;r<12;r++)for(let k=0;k<(r?16:1);k++){const X=Math.round(x+Math.cos(k*.3927)*r),Y=Math.round(y+Math.sin(k*.3927)*r);let ok=true;for(let j=-1;j<=w&&ok;j++)for(let i=-1;i<=w&&ok;i++)if(!dans(X+i,Y+j)||S.T[I(X+i,Y+j)]||S.bloc[I(X+i,Y+j)])ok=false;if(ok)return[X,Y]}return null}
function poserLieux(){S.lieux=[];S.reliq=[];S.ruines=[];S.tl=0;const M=N/2;
 const L=(k,x,y,w)=>{for(const[p,q]of x===y?[[x,y]]:[[x,y],[y,x]]){const c=placeLieu(p,q,w);if(!c)continue;if(k==='reliq'){S.reliq.push({x:c[0]+.5,y:c[1]+.5,por:null,dans:null});continue}S.lieux.push({k,x:c[0]+w/2,y:c[1]+w/2,vu:[0,0],eq:-1});if(k==='sorc')for(let j=0;j<w;j++)for(let i=0;i<w;i++)S.T[I(c[0]+i,c[1]+j)]=3}};
 L('cercle',M,M,3);L('sorc',38,78,2);L('camp',22,66,2);L('camp',64,100,2);L('reliq',M+7,M+7,1);L('reliq',48,88,1);L('reliq',30,50,1)}
const revele=(x,y,r)=>{for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)if(dans(x+i|0,y+j|0)&&i*i+j*j<=r*r&&!S.vu[I(x+i|0,y+j|0)])S.vu[I(x+i|0,y+j|0)]=1};
function majLieux(dt){if((S.tl+=dt)<.5)return;const p=S.tl;S.tl=0;
 for(const l of S.lieux){const q=S.ents.filter(e=>e.u&&e.vif&&Math.hypot(e.x-l.x,e.y-l.y)<2.8);
  if(l.k==='cercle'){const a=q.some(e=>!e.eq),b=q.some(e=>e.eq===1);if(a!==b){const n=a?0:1;if(l.eq!==n){if(!n){dire('The Stone Circle is yours: it yields gold');jouer('reliq',l)}else if(!l.eq)dire('The enemy has taken the Stone Circle!');l.eq=n}}if(l.eq>=0)S.r[l.eq].or+=.5*p;continue}
  for(const e of q){const n=e.eq;if(l.k==='camp'){if(l.vu[0]||l.vu[1])break;l.vu[0]=l.vu[1]=1;S.r[n].bois+=80;S.r[n].nour+=80;if(!n){dire('Abandoned Camp: +80 wood, +80 food');jouer('reliq',l)}break}
   if(!l.vu[n]){l.vu[n]=1;const c=(l.x*7+l.y*3+S.id|0)%3;if(!n)jouer('reliq',l);
    if(c===0){if(!n)for(const o of[...S.reliq,...S.lieux])revele(o.x,o.y,3);if(!n)dire('The witch shows you where the relics sleep')}
    else if(c===1){S.r[n].or+=120;if(!n)dire('The witch turns your lead into gold: +120 gold')}
    else{e.max=Math.round(e.max*1.35);e.pv=e.max;if(!n)dire('Elixir: '+U[e.type].nom.toLowerCase()+' has 35% more health')}}
   if(!U[e.type].engin&&e.pv<e.max){e.pv=Math.min(e.max,e.pv+5*p);S.part.push({x:e.x,y:e.y,z:22,vx:0,vy:0,vz:75,t:.7,c:'#bff5a0'})}}}
 for(const r of S.reliq){if(r.por&&(!r.por.vif||r.por.rel!==r)){if(r.por.rel===r)r.por.rel=null;r.x=(r.por.x|0)+.5;r.y=(r.por.y|0)+.5;r.por=null}
  if(r.por){r.x=r.por.x;r.y=r.por.y}
  if(r.dans){if(!r.dans.vif){const q=casesPres(r.dans.x+1,r.dans.y+r.dans.ey,1)[0];if(q){r.x=q[0];r.y=q[1]}r.dans=null}else S.r[r.dans.eq].or+=.5*p}}
 for(const u of S.ents)if(u.eq===1&&u.type==='moine'&&u.vif&&u.ordre.k==='rien'&&!u.cible){const r=u.rel||S.reliq.filter(r=>!r.por&&!r.dans&&relie(u.x,u.y,r.x,r.y)).sort((a,b)=>Math.hypot(a.x-u.x,a.y-u.y)-Math.hypot(b.x-u.x,b.y-u.y))[0];if(r)ordre(u,{k:'relique',r})}}
function majRelique(u,o,dt){const r=o.r;if(u.rel){if(!o.d||!o.d.vif){let m=null,md=1e9;for(const e of S.ents)if(e.b&&e.vif&&e.eq===u.eq&&e.prog>=1&&(e.type==='univ'||e.type==='eglise')){const q=dist(u.x,u.y,rect(e));if(q<md){md=q;m=e}}if(!m){if(!u.eq)dire('You need a university or a church to keep the relic');return ordre(u,{k:'rien'})}o.d=m;u.ch=null}
  const a=approche(u,rect(o.d),.8,dt);if(a===true){u.rel.dans=o.d;u.rel.por=null;u.rel=null;if(!u.eq){dire('Relic deposited: it yields gold');jouer('reliq',u)}ordre(u,{k:'rien'})}else if(a)ordre(u,{k:'rien'});return}
 if(r.por||r.dans)return ordre(u,{k:'rien'});const a=approche(u,{x0:r.x-.01,y0:r.y,x1:r.x,y1:r.y},.8,dt);if(a===true){u.rel=r;r.por=u;u.ch=null;eclats(u.x,u.y,'#ffe27a',14);jouer('reliq',u);dire(u.eq?'An enemy monk is carrying off a relic!':'Relic picked up')}else if(a)ordre(u,{k:'rien'})}
/* auto-scout: heads for the nearest unknown land, circling outward from the Hearth and staying clear of danger */
function explorer(u,o,dt){o.t=(o.t||0)-dt;const non=o.non||(o.non=new Set());
 if(o.t<=0){o.t=.8;o.peur=[];for(const e of S.ents)if(e.vif&&e.eq===1&&montre(e)&&(e.u?U[e.type].arme:e.prog>=1&&(e.type==='tour'||e.type==='chateau'||e.type==='foyer')))o.peur.push(centre(e));for(const e of S.betes)if(e.vif&&e.type==='ours'&&S.vu[I(e.x|0,e.y|0)]===2)o.peur.push([e.x,e.y]);
  if(o.peur.some(p=>Math.hypot(p[0]-u.x,p[1]-u.y)<7)&&!(o.fuite>S.t)){o.fuite=S.t+3;o.x=undefined}}
 if(o.x===undefined||S.vu[I(o.x|0,o.y|0)]){const f=S.ents.find(e=>e.type==='foyer'&&e.eq===u.eq),[X,Y]=f?centre(f):[u.x,u.y],D=u.dir||0;let m=null,ms=1e9;
  for(let y=1;y<N;y+=2)for(let x=1;x<N;x+=2){const i=I(x,y);if(S.vu[i]||non.has(i)||!passable(x,y)||!relie(u.x,u.y,x,y))continue;const dx=x+.5-u.x,dy=y+.5-u.y,d=Math.hypot(dx,dy)||1;let s=d+.35*Math.hypot(x-X,y-Y)-5*(dx*Math.cos(D)+dy*Math.sin(D))/d;
   for(const p of o.peur||[]){if(Math.hypot(p[0]-x,p[1]-y)<10)s+=60;const e=Math.hypot(p[0]-u.x,p[1]-u.y);if(e<9&&(dx*(p[0]-u.x)+dy*(p[1]-u.y))/(d*(e||1))>.3)s+=40}if(s<ms){ms=s;m=[x+.5,y+.5]}}
  if(!m){if(!u.eq)dire('Scouting done: no more land to discover');u.qf=u.qf||null;return ordre(u,{k:'rien'})}[o.x,o.y]=m;u.ch=null;u.echec=0}
 const a=approche(u,{x0:o.x-.01,y0:o.y,x1:o.x,y1:o.y},.5,dt);if(a){non.add(I(o.x|0,o.y|0));o.x=undefined;u.ch=null}}
/* follow an ally, or push a wild beast toward the Hearth by standing behind it */
function suivre(u,o,dt){const c=o.c;if(!c.vif)return ordre(u,{k:'rien'});const f=S.ents.find(e=>e.type==='foyer'&&e.eq===u.eq),d=Math.hypot(u.x-c.x,u.y-c.y);
 if(!c.bete||!f||c.type==='mouton'||c.type==='ours'||c.type==='sanglier'){const R=c.bete?2.4:1.3;if(d>R+.2)approche(u,rect(c),R,dt);else u.ch=null;return}
 const[X,Y]=centre(f);if(Math.hypot(c.x-X,c.y-Y)<6){if(!u.eq)dire('The beast is near your Hearth');return ordre(u,{k:'rien'})}
 if(d>7){approche(u,rect(c),4,dt);return}
 const v=Math.atan2(c.y-Y,c.x-X),a=Math.atan2(u.y-c.y,u.x-c.x),k=Math.atan2(Math.sin(v-a),Math.cos(v-a)),ok=Math.abs(k)<.6,A=ok?v:a+Math.sign(k)*Math.min(.8,Math.abs(k)),R=ok?1.6:3.6,x=c.x+Math.cos(A)*R,y=c.y+Math.sin(A)*R;
 if(!dans(x|0,y|0)||!passable(x|0,y|0)||!droit(u.x,u.y,x,y)){approche(u,rect(c),1.6,dt);return}
 if(Math.hypot(x-u.x,y-u.y)>.15){u.ch=[[x,y]];marche(u,dt)}}
function soinOrdre(u,o,dt){const c=o.c;if(!c.vif||c.eq!==u.eq||c.pv>=c.max)return ordre(u,{k:'rien'});const a=approche(u,rect(c),4,dt);if(a==='non')return ordre(u,{k:'rien'});if(a!==true)return;
 u.dir=Math.atan2(c.y-u.y,c.x-u.x);u.frappe=.05;u.tp=(S.t*.6+u.id*.3)%1;c.pv=Math.min(c.max,c.pv+6*(1+tq(u.eq,'herbes'))*dt);if(Math.random()<dt*6)S.part.push({x:c.x,y:c.y,z:18,vx:0,vy:0,vz:75,t:.7,c:'#bff5a0'})}
const blesse=c=>c&&c.u&&!c.eq&&c.pv<c.max&&!U[c.type].engin,reliqPres=(x,y)=>S.reliq.find(r=>!r.por&&!r.dans&&S.vu[I(r.x|0,r.y|0)]&&Math.hypot(r.x-x,r.y-y)<1.5);
/* drawing of sites and medallions */
/* Villager tools: light wood, iron, wicker, light from the left */
const outil=(q,x,y,a,f)=>{q.save();q.translate(x,y);q.rotate(a);f();q.restore()},manche=(q,l)=>{const G=q.createLinearGradient(-3,0,3,0);G.addColorStop(0,'#e0b277');G.addColorStop(1,'#8a5a2e');q.fillStyle=G;q.fillRect(-2.6,-l/2,5.2,l)},fer=(q,h)=>{const G=q.createLinearGradient(0,-h,0,h);G.addColorStop(0,'#f6f8f8');G.addColorStop(1,'#8f9aa1');q.fillStyle=G};
const METIER={cible:q=>{[[21,'#efe3c4'],[16,'#b8392f'],[11,'#efe3c4'],[6,'#b8392f']].forEach(([r,c])=>{q.beginPath();q.arc(35,37,r,0,7);q.fillStyle=c;q.fill()});outil(q,45,27,.785,()=>{manche(q,28);fer(q,6);q.beginPath();q.moveTo(-6,-20);q.lineTo(0,-13);q.lineTo(6,-20);q.lineTo(6,-10);q.lineTo(0,-4);q.lineTo(-6,-10);q.fill()})},
 pioche:q=>outil(q,36,38,.7,()=>{manche(q,42);fer(q,22);q.beginPath();q.moveTo(-23,-6);q.quadraticCurveTo(0,-29,23,-6);q.quadraticCurveTo(0,-17,-23,-6);q.fill()}),
 rateau:q=>outil(q,36,37,.6,()=>{manche(q,46);fer(q,24);q.fillRect(-14,-24,28,5);for(let i=0;i<5;i++)q.fillRect(-14+i*6.1,-24,3.4,13)}),
 marteau:q=>outil(q,36,38,.7,()=>{manche(q,42);fer(q,24);q.beginPath();q.moveTo(-15,-23);q.lineTo(10,-23);q.lineTo(17,-16);q.lineTo(10,-10);q.lineTo(-15,-10);q.fill()}),
 panier:q=>{q.strokeStyle='#c08a4c';q.lineWidth=4;q.beginPath();q.arc(36,35,15,Math.PI,0);q.stroke();for(const[x,y]of[[27,32],[35,29],[43,32],[31,34],[40,34]]){const G=q.createRadialGradient(x-2,y-2,0,x,y,6);G.addColorStop(0,'#f0708a');G.addColorStop(1,'#8c1c3a');q.fillStyle=G;q.beginPath();q.arc(x,y,5.5,0,7);q.fill()}const G=q.createLinearGradient(16,0,56,0);G.addColorStop(0,'#dcab68');G.addColorStop(1,'#8d5b2c');q.fillStyle=G;q.beginPath();q.moveTo(17,35);q.lineTo(55,35);q.lineTo(49,54);q.lineTo(23,54);q.fill();q.strokeStyle='#7a4d2488';q.lineWidth=1.5;q.beginPath();for(const y of[41,47]){q.moveTo(19,y);q.lineTo(53,y)}for(let x=25;x<50;x+=6){q.moveTo(x,36);q.lineTo(x,53)}q.stroke()}};
const metier=u=>{const o=u.ordre;return o.k==='chasse'?'cible':o.k==='batir'?'marteau':o.k==='recolte'&&o.n?{cuivre:'pioche',pierre:'pioche',baie:'panier',viande:'panier',champ:'rateau'}[o.n.vis]:0};
const LOGO={};function logo(k){if(!LOGO[k]){const t=toile(72,72),q=t.getContext('2d'),G=q.createRadialGradient(36,28,4,36,36,32);G.addColorStop(0,'#4a3a2a');G.addColorStop(1,'#1c130d');q.beginPath();q.arc(36,36,30,0,7);q.fillStyle=G;q.fill();q.lineWidth=4;q.strokeStyle='#5d431c';q.stroke();q.lineWidth=2;q.strokeStyle='#e2b862';q.stroke();
  if(k==='reliq'){const s=SPR.reliq_0,z=Math.min(46/s.im.width,46/s.im.height);q.imageSmoothingQuality='high';q.drawImage(s.im,36-s.im.width*z/2,36-s.im.height*z/2,s.im.width*z,s.im.height*z)}
  else if(METIER[k])METIER[k](q);
  else if(k==='?'){q.font='bold 42px Palatino,serif';q.textAlign='center';q.fillStyle='#ffdf94';q.fillText('?',36,51)}
  else{const F=fm(k),im=GLR.seul(...pose0(k,0),.55,F,3),c=toile(im.width,im.height),h=c.getContext('2d',{willReadFrequently:true});h.drawImage(im,0,0);const D=h.getImageData(0,0,im.width,im.height).data;let a=1e9,b=0,m=1e9,n=0;for(let y=0;y<im.height;y+=2)for(let x=0;x<im.width;x+=2)if(D[(y*im.width+x)*4+3]>60){if(x<a)a=x;if(x>b)b=x;if(y<m)m=y;if(y>n)n=y}
   if(b>a){const z=48/Math.max(b-a,n-m);q.imageSmoothingQuality='high';q.drawImage(c,a,m,b-a,n-m,36-(b-a)*z/2,36-(n-m)*z/2,(b-a)*z,(n-m)*z)}}
  LOGO[k]=t}return LOGO[k]}
function medaille(k,X,Y,R=15){const r=R/Math.max(.55,Math.min(1.3,cam.z)),y=Y+Math.sin(S.t*2+X)*2;g.drawImage(logo(k),X-r,y-r,2*r,2*r)}
function dessLieu(l){const[X,Y]=iso(l.x,l.y);if(l.k==='cercle'){const s=SPR.cercle_0,e=70/s.h;for(let i=0;i<6;i++){if((i<3)===(l.p===1))continue;const a=i*1.0472+.5236+(l.p?3.1416:0)*0,x=X+Math.cos(a)*54,y=Y+Math.sin(a)*27;if((y<Y)!==!l.p)continue;ombre(s,x,y,e);pose_(s,s.im,x,y,e*(i%2?.86:1))}if(l.eq>=0&&!l.p){g.save();g.globalCompositeOperation='lighter';g.globalAlpha=.16+.06*Math.sin(S.t*2);g.fillStyle=COUL[l.eq];g.beginPath();g.ellipse(X,Y,48,24,0,0,7);g.fill();g.restore()}return}
 const s=SPR[l.k==='sorc'?'sorc_0':'camp_0'],e=l.k==='sorc'?.62:1.15;ombre(s,X,Y,e);pose_(s,s.im,X,Y,e);if(l.k==='sorc')for(let i=0;i<4;i++){const q=(S.t*.22+i/4)%1;bouffee(X+Math.sin(q*5+i)*4+q*14,Y-86-q*46,4+q*9,.3*(1-q),2)}}
/* true if a tile is on screen; recomputed every frame by rendu() */
let vo=()=>true;
function triLieux(l){for(const r of S.ruines)if(S.t-r.t<4.5&&S.vu[I(r.b.x|0,r.b.y|0)]===2&&vo(...centre(r.b))){const[x,y]=centre(r.b);l.push([x+y,dessChute,r])}const v=(x,y)=>S.vu[I(x|0,y|0)];for(const o of S.lieux)if(v(o.x,o.y)&&vo(o.x,o.y)){if(o.k==='cercle'){l.push([o.x+o.y-2,dessLieu,{...o,p:0}],[o.x+o.y+2,dessLieu,{...o,p:1}])}else l.push([o.x+o.y,dessLieu,o])}
 for(const r of S.reliq)if(!r.dans&&!r.por&&v(r.x,r.y)&&vo(r.x,r.y))l.push([r.x+r.y,r=>{const[X,Y]=iso(r.x,r.y),s=SPR.reliq_0,e=.62;g.save();g.globalCompositeOperation='lighter';const G=g.createRadialGradient(X,Y-10,2,X,Y-10,34);G.addColorStop(0,`rgba(255,214,120,${.3+.1*Math.sin(S.t*3)})`);G.addColorStop(1,'rgba(255,190,80,0)');g.fillStyle=G;g.fillRect(X-34,Y-44,68,68);g.restore();ombre(s,X,Y,e);pose_(s,s.im,X,Y,e)},r])}
function logos(){for(const u of S.ents)if(u.type==='batisseur'&&u.vif){if(u.frappe>0){u.tm=S.t;u.km=metier(u)}if(!u.km||!(S.t-u.tm<1.2)||u.bouge||S.vu[I(u.x|0,u.y|0)]!==2&&u.eq||!vo(u.x,u.y))continue;const[X,Y]=iso(u.vx||u.x,u.vy||u.y);medaille(u.km,X,Y-(u.km==='panier'?30:49)*KU-4,10)}
 for(const b of S.betes)if(b.vif&&(b.type==='sanglier'||b.type==='ours')&&S.vu[I(b.x|0,b.y|0)]===2&&vo(b.x,b.y)){const[X,Y]=iso(b.vx||b.x,b.vy||b.y);medaille(b.type,X,Y-50)}
 for(const r of S.reliq){if(r.dans){if(r.dans.eq&&S.vu[I(r.dans.x,r.dans.y)]!==2)continue;const[X,Y]=iso(...centre(r.dans)),n=S.reliq.filter(q=>q.dans===r.dans).indexOf(r);medaille('reliq',X+n*24,Y-150);continue}const e=r.por;if(!S.vu[I(r.x|0,r.y|0)]||!vo(r.x,r.y)||e&&e.eq&&S.vu[I(e.x|0,e.y|0)]!==2)continue;const[X,Y]=e?iso(e.vx||e.x,e.vy||e.y):iso(r.x,r.y);medaille('reliq',X,Y-(e?58:50))}
 for(const l of S.lieux)if(S.vu[I(l.x|0,l.y|0)]&&vo(l.x,l.y)&&!(l.k==='cercle'?l.eq===0:l.vu[0])){const[X,Y]=iso(l.x,l.y);medaille('?',X,Y-(l.k==='sorc'?120:l.k==='cercle'?92:48))}}
/* bottom strip: selected resource or beast */
function infoRes(){const c=selRes;if(!c)return'';if(c.bete&&!c.gis&&c.vif){const f=c.pv/c.max;return`<h3>${({mouton:'Sheep',cerf:'Deer',biche:'Doe',sanglier:'Boar',ours:'Bear'})[c.type]}</h3><div class=barre><i style="width:${f*100}%;background:#d8574a"></i></div>Health <b>${Math.ceil(c.pv)}/${c.max}</b> · meat <b>${BT[c.type].q}</b><br>${c.type==='ours'||c.type==='sanglier'?'dangerous: send several units':c.type==='mouton'?'follows whoever finds it':'skittish: the Scout can herd it (Follow)'}`}
 const n=c.bete&&!c.gis?c.g:c;if(!n||!(n.q>0)){selRes=null;return''}const m=n.max||n.q;n.max=m;return`<h3>${n.vis==='viande'?'Meat':n.champ?'Field':n.type==='or'?'Gold Vein':n.type==='pier'?'Stone Quarry':n.type==='bois'?'Tree':'Berries'}</h3><div class=barre><i style="width:${n.q/m*100}%;background:${({nour:'#d9793f',bois:'#8a5a30',or:'#e2b23c',pier:'#a9a49a'})[n.type]}"></i></div>Left: <b>${Math.ceil(n.q)}</b> / ${Math.ceil(m)} ${RES[n.type].toLowerCase()}`}
function portRes(c){const r=selRes;if(!r)return;if(r.bete&&!r.gis&&r.vif&&gl3()){const F=fm(r.type),z=r.type==='ours'?1.9:2.6,im=GLR.seul(...pose0(r.type,0),S.t*.35%6.28,F,z);c.drawImage(im,120-F.ax*z,190-F.ay*z,F.w*z,F.h*z);return}
 const k=(r.g||r).type||'nour',cl='R'+k;if(!LOGO[cl]){LOGO[cl]=new Image;LOGO[cl].src='data:image/svg+xml,'+encodeURIComponent(ri(k).replace('<svg class=ri','<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"'))}if(LOGO[cl].complete&&LOGO[cl].naturalWidth)c.drawImage(LOGO[cl],40,50,160,160)}

