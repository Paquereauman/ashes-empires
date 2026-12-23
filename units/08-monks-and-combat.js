/* ---------- Monks ---------- */
const conv=(u,c)=>c.u&&c.vif&&c.eq!==u.eq&&(!U[c.type].engin||tq(u.eq,'redemption'))&&(c.type!=='moine'||tq(u.eq,'theologie'));
function prier(u,c,dt){if(!conv(u,c)||u.foi<1)return;if(u.pr!==c||S.t-u.prT>.4){u.pr=c;u.inc=0;u.but=(2.4+rnd()*1.8)*(c.type==='buffle'||U[c.type].engin?1.6:1)}
 u.dir=Math.atan2(c.y-u.y,c.x-u.x);u.prT=S.t;u.inc+=dt;jouer('prie',u);u.frappe=.05;u.tp=(S.t*.75+u.id*.3)%1;if(Math.random()<dt*9)S.part.push({x:c.x+(Math.random()-.5)*.6,y:c.y+(Math.random()-.5)*.6,z:4,vx:0,vy:0,vz:80,t:.7,c:'#ffe27a'});
 if(u.inc>=u.but){u.foi=0;u.pr=null;convertir(u,c)}}
function convertir(u,c){const av=c.eq;c.eq=u.eq;Object.assign(c,{cible:null,coup:null,qf:null,porte:null,pal:null,pa:null,ck:null,foi:0});ordre(c,{k:'rien'});c.max=pvMax(c.eq,c.type);c.pv=Math.min(c.pv,c.max);eclats(c.x,c.y,'#ffe27a',22);jouer('converti',c,1.3);
 for(const e of S.ents)if(e.cible===c){e.cible=null;e.ch=null}
 if(!av){sel=sel.filter(e=>e!==c);dire('An enemy monk has converted your unit: '+U[c.type].nom.toLowerCase());S.alp={x:c.x,y:c.y,t:S.t}}else{S.stat.conv=(S.stat.conv||0)+1;dire(U[c.type].nom+' converted!')}}
/* with no enemy to convert, the Monk heals */
function soigner(u,dt){u.sc=(u.sc||0)-dt;if(u.sc<=0){u.sc=.5;let m=null,k=.99;for(const e of S.ents)if(e.u&&e.vif&&e!==u&&e.eq===u.eq&&!U[e.type].engin&&e.pv/e.max<k&&Math.hypot(e.x-u.x,e.y-u.y)<5.5){k=e.pv/e.max;m=e}u.so=m}
 const c=u.so;if(c&&c.vif&&c.pv<c.max&&c.eq===u.eq){c.pv=Math.min(c.max,c.pv+4*(1+tq(u.eq,'herbes'))*dt);u.dir=Math.atan2(c.y-u.y,c.x-u.x);u.frappe=.05;u.tp=(S.t*.6+u.id*.3)%1;if(Math.random()<dt*3)S.part.push({x:c.x,y:c.y,z:18,vx:0,vy:0,vz:75,t:.7,c:'#bff5a0'})}}
/* a Wall blocks the assault: we attack the nearest Gate, otherwise the Wall */
function percer(u,o){let m=null,md=1e9;for(const e of S.ents)if(e.b&&e.vif&&e.eq!==u.eq&&(e.type==='porte'||e.type==='mur')){const d=dist(u.x,u.y,rect(e))+dist(o.x,o.y,rect(e))*.5+(e.type==='mur'?25:0);if(d<md){md=d;m=e}}return m}
function blesser(c,dg,de){if(!c.vif)return;c.pv-=dg;c.mal=.15;if(!c.eq||de&&!de.eq)CHAUD=Math.min(26,CHAUD+.55);jouer(c.b?'bloc':'chair',c,.7);
 const[x,y]=centre(c);if(!c.b||dg>40||Math.random()<.3)eclats(x,y,c.b?'#c98b5b':'#e8c48d',dg>40?14:3);
 if(EQP=c.eq,c.u&&c.ordre.k==='rien'&&!c.cible&&de&&de.vif&&U[c.type].arme&&!U[c.type].engin&&!U[c.type].foi&&(U[c.type].pe||relie(c.x,c.y,...centre(de))))c.cible=de;
 if(c.eq===0&&S.t-(S.alerte||-99)>12){S.alerte=S.t;S.alp={x,y,t:S.t};dire('The Okhran attack!');jouer('cor')}
 if(c.pv<=0)mourir(c,de)}
function mourir(c){c.vif=false;if(c.b&&c.type!=='champ'&&(c.prog>=1||c.prog>.3)){(S.ruines=S.ruines||[]).push({b:c,t:S.t});if(S.ruines.length>50)S.ruines.shift()}if(garni(c))sortir(c);if(c.u&&MORTS.length<60){c.mort=.001;MORTS.push(c)}const[x,y]=centre(c);eclats(x,y,c.b?'#a8673f':COUL[c.eq],c.b?40:12);
 if(c.b){for(let j=0;j<c.ey;j++)for(let i=0;i<c.ex;i++)if(S.bloc[I(c.x+i,c.y+j)]===c)S.bloc[I(c.x+i,c.y+j)]=null;c.o=1;for(const f of c.file)if(f.tec)delete S.tec[c.eq][f.tec];jouer('ecroule',c,1.2)}
 if(c.u){jouer(U[c.type].engin?'ecroule':U[c.type].monte?'mortc':'mort',c,.8,'mort');if(c.eq)S.stat.vaincus++;else S.stat.perdus++}
 if(c.type==='foyer'&&!S.fin){S.fin=c.eq?'victoire':'defaite';const P=S;setTimeout(()=>{if(S===P)ecranFin()},1200)}}
function eclats(x,y,c,n){for(let i=0;i<n;i++)S.part.push({x,y,z:10,vx:(Math.random()-.5)*2,vy:(Math.random()-.5)*2,vz:40+Math.random()*50,t:.7,c})}
function ennemiPres(u,r,f){let m=null,md=r;const cc=!U[u.type]||U[u.type].po<2;if(RS&&!f){const e=ennemiRS(u,r,cc);if(e!==undefined)return e}for(const e of S.ents){if(!e.vif||e.eq===u.eq||(f?!f(e):e.type==='mur'||e.type==='porte'))continue;const d=dist(u.x,u.y,rect(e))+(e.b&&!f?2.5:0)+(cc&&e.nas>3&&u.cible!==e?(e.nas-3)*.6:0);if(d<md&&(d<1.3||!cc||!e.u||relie(u.x,u.y,e.x,e.y))){md=d;m=e}}return m}
const estBat=e=>e.b,vraiBat=e=>e.b&&e.type!=='mur',horsMin=(u,d)=>e=>e.u&&dist(u.x,u.y,rect(e))>d.min;
/* automatic target based on the weapon */
function repere(u,d,po,tenir){
 if(u.type==='belier')return ennemiPres(u,tenir?po+.14:8,estBat);
 if(d.foi)return u.foi>=1?ennemiPres(u,tenir?po+.14:po+2,e=>conv(u,e)):null;
 if(u.type==='trebuchet')return ennemiPres(u,po+.14,vraiBat)||ennemiPres(u,po-1,horsMin(u,d))||ennemiPres(u,po+.14,estBat);
 /* the Onager seeks the tightest cluster */
 if(u.type==='onagre'){let m=null,mk=0;const l=S.ents.filter(e=>e.u&&e.vif&&e.eq!==u.eq&&Math.hypot(e.x-u.x,e.y-u.y)<po+(tenir?.1:2)&&Math.hypot(e.x-u.x,e.y-u.y)>d.min);for(const e of l){let k=1-Math.hypot(e.x-u.x,e.y-u.y)*.05;for(const f of l)if(Math.hypot(e.x-f.x,e.y-f.y)<1.5)k++;if(k>mk){mk=k;m=e}}return m||ennemiPres(u,po+.14,vraiBat)||ennemiPres(u,po+.14,estBat)}
 return tenir?ennemiPres(u,po+.14)||ennemiPres(u,po+.14,estBat):ennemiPres(u,Math.max(6.5,po+1.5))}
/* one work tile per Villager: it stays theirs while they go to the depot */
const RESV={s:null,l:null};
const prise=(i,u)=>{if(RESV.s!==S){RESV.s=S;RESV.l=new Array(N*N).fill(null)}const v=RESV.l[i];return!!v&&v!==u&&v.vif&&!v.dans&&v.ordre.k==='recolte'&&v.ordre.sp===i};
const prend=(b,t)=>{const d=B[b.type].depot;return d===1||!!d&&d===t},depots=(eq,t)=>S.ents.filter(e=>e.b&&e.vif&&e.eq===eq&&e.prog>=1&&prend(e,t));
const MOUL=[{},{}];const aMoulin=eq=>{const m=MOUL[eq];if(m.s!==S||S.t>m.t+1){m.s=S;m.t=S.t;m.v=S.ents.some(e=>e.type==='moulin'&&e.vif&&e.eq===eq&&e.prog>=1)}return m.v};
const auDepot=(l,x,y)=>{let m=99;for(const b of l){const d=dist(x,y,rect(b));if(d<m)m=d}return l.length?m:0};
const AUT=[[0,1],[1,0],[0,-1],[-1,0],[1,1],[-1,-1],[1,-1],[-1,1]];
function placeRec(u,n,l,sec){let m=-1,md=1e9;for(const[a,b]of n.champ?[[0,0]]:AUT){const x=n.x+a,y=n.y+b;if(!dans(x,y))continue;const i=I(x,y);if(i===sec||prise(i,u)||!passable(x,y)||S.T[i]||!relie(u.x,u.y,x+.5,y+.5))continue;const d=Math.hypot(u.x-x-.5,u.y-y-.5)+auDepot(l,x+.5,y+.5)*1.5+(a&&b?.4:0);if(d<md){md=d;m=i}}return m}
/* each builder gets a free tile of its own around the site, so that they all work at the same time */
function placeBat(u,b){const r=rect(b),pris=new Set();EQP=u.eq;for(const e of S.ents)if(e.u&&e.vif&&e!==u&&e.pb&&e.ordre.k==='batir'&&e.ordre.c===e.pb.b)pris.add(I(e.pb.x|0,e.pb.y|0));let m=null,md=1e9;
 for(let y=Math.floor(r.y0)-1;y<=Math.ceil(r.y1);y++)for(let x=Math.floor(r.x0)-1;x<=Math.ceil(r.x1);x++){const X=x+.5,Y=y+.5;if(!dans(x,y)||pris.has(I(x,y))||!passable(x,y)||dist(X,Y,r)>.8||!relie(u.x,u.y,X,Y))continue;const d=Math.hypot(u.x-X,u.y-Y);if(d<md){md=d;m=[X,Y]}}
 return m}
function surChantier(u,b,dt){let q=u.pb;if(!q||q.b!==b){const m=placeBat(u,b);q=u.pb={b,x:m?m[0]:-1,y:m?m[1]:-1,t:0,ok:0}}
 const d=dist(u.x,u.y,rect(b));if(q.ok&&d<2.6){u.ch=null;return true}q.ok=0;
 if(d<=.95)q.t+=dt;else if(d<2.2)q.t+=dt*.3;
 if(q.x<0){if(d<1.9){q.ok=1;return true}return approche(u,rect(b),.8,dt)}
 if(q.t>1.5){q.ok=1;u.ch=null;return true}
 const a=approche(u,{x0:q.x-.01,y0:q.y,x1:q.x,y1:q.y},.2,dt);if(a===true)q.ok=1;else if(a){q.x=-1;u.echec=0;u.ch=null;return false}return a}
function gisPres(u,type,x,y,r=30){let m=null,md=1e9;const vill=u.type==='batisseur',l=vill?depots(u.eq,type):null;if(vill)EQP=u.eq;for(const n of S.gis){if(n.type!==type||n.q<=0||n.evite>S.t||(n.champ&&n.eq!==u.eq))continue;let d=Math.hypot(n.x+.5-x,n.y+.5-y);if(d>=r)continue;d+=(n.occ||0)*(n.champ?3:.7);if(vill)d+=auDepot(l,n.x+.5,n.y+.5)*.6;if(d<md&&(!vill||placeRec(u,n,l)>=0)){md=d;m=n}}return m}
const rythme=(eq,t)=>1.05*(1+.25*tq(eq,t==='bois'?'haches':t==='nour'?'charrue':'pics'))*(t==='or'&&tq(eq,'protest')?1.2:1)*(tq(eq,'social')?1.12:1)*(t==='nour'&&tq(eq,'terrasses')?1.1:1)*(t==='nour'?(aMoulin(eq)?1.1:1)*(tq(eq,'islam')?1.15:1):tq(eq,'vapeur')?1.2:1)*(tq(eq,'lumieres')?1.1:1)*(tq(eq,'comptes')?1.1:1)*(tq(eq,'agraire')?1.15:1);
/* a finished Field becomes four plots to harvest */
function semer(b){b.vif=false;const l=[];for(let j=0;j<3;j++)for(let i=0;i<3;i++){const n={gis:1,type:'nour',vis:'champ',champ:1,eq:b.eq,x:b.x+i,y:b.y+j,q:45+20*tq(b.eq,'assolement'),max:45+20*tq(b.eq,'assolement'),g:rnd()};S.gis.push(n);S.bloc[I(n.x,n.y)]=n;l.push(n)}for(const n of l)solCase(n);
 let k=0;for(const u of S.ents)if(u.u&&u.vif&&u.ordre.k==='batir'&&u.ordre.c===b)ordre(u,u.qf&&u.qf.length?{k:'rien'}:{k:'recolte',n:l[k++*2%9]})}
/* an idle unit that was pushed away, or stopped short, walks back to its spot once it is free */
/* every idle unit owns a tile and stands exactly in its middle: the nearest one nobody else holds */
function poste(u){const l=[];for(const e of S.ents)if(e.u&&e.vif&&e!==u&&Math.abs(e.x-u.x)<9&&Math.abs(e.y-u.y)<9){const R=Math.max(.95,(rayon(e.type)+rayon(u.type))*.8);if(e.ordre.k==='rien'&&e.px!==undefined)l.push([e.px,e.py,R]);else{const p=posteU(e);if(p)l.push([p[0],p[1],R])}}
 const X=Math.floor(u.x)+.5,Y=Math.floor(u.y)+.5,c=[[X,Y],...casesPres(u.x,u.y,24).map(q=>[Math.floor(q[0])+.5,Math.floor(q[1])+.5]).sort((a,b)=>Math.hypot(a[0]-u.x,a[1]-u.y)-Math.hypot(b[0]-u.x,b[1]-u.y))];
 const q=c.find(q=>passable(q[0]|0,q[1]|0)&&droit(u.x,u.y,q[0],q[1])&&!l.some(p=>Math.hypot(p[0]-q[0],p[1]-q[1])<p[2]))||[X,Y];u.px=q[0];u.py=q[1]}
function replacer(u,dt){if(u.px===undefined||Math.abs(u.px%1-.5)>.01||Math.abs(u.py%1-.5)>.01){poste(u);u.rt=0}const d=Math.hypot(u.px-u.x,u.py-u.y);if(u.rv){if(d<.09||(u.rv-=dt)<=0||!u.ch||!u.ch.length){if(d>=.09&&++u.rn>3){poste(u);u.rn=0}if(d<.09){u.x=u.px;u.y=u.py}u.rv=0;u.ch=null;if(u.rd!==undefined)u.dir=u.rd;return}marche(u,dt);return}
 u.rt=(u.rt||0)-dt;if(u.rt>0)return;u.rt=.5+u.id%5*.08;if(d<.12){u.rn=0;return}if(d>3||!passable(u.px|0,u.py|0)||!droit(u.x,u.y,u.px,u.py)){poste(u);return}
 if(S.ents.some(e=>e.u&&e.vif&&e!==u&&Math.hypot(e.x-u.px,e.y-u.py)<(rayon(e.type)+rayon(u.type))*.8)){if(++u.rn>5){u.rn=0;poste(u)}return}u.rd=u.dir;u.rn=u.rn||0;u.rv=d+1;u.ch=[[u.px,u.py]]}
function majUnite(u,dt){EQP=u.eq;const d=U[u.type],o=u.ordre,po=poU(u.eq,u.type);u.cad-=dt;u.frappe-=dt;u.mal-=dt;u.bouge=false;if(u.coup&&(u.coup.t-=dt)<=0)porter(u);
 if(u.frappe>0&&u.tp===-1&&!d.engin&&!d.foi){const c=u.coup&&u.coup.c;if(c&&c.vif){const[X,Y]=centre(c);u.dir=Math.atan2(Y-u.y,X-u.x)}return}
 if(!passable(u.x|0,u.y|0)){const p=casesPres(u.x,u.y,1)[0];if(p){u.x+=(p[0]-u.x)*Math.min(1,dt*6);u.y+=(p[1]-u.y)*Math.min(1,dt*6);u.ch=null}return}
 if(d.foi){u.foi=Math.min(1,(u.foi===undefined?1:u.foi)+dt*(1+.4*tq(u.eq,'ferveur'))/13);if(u.cible&&(u.foi<1||!conv(u,u.cible)))u.cible=null;if((o.k==='rien'||o.k==='tenir')&&!u.cible)soigner(u,dt)}
 if(d.arme&&(o.k==='rien'||o.k==='assaut'||o.k==='patrouille'||o.k==='tenir')){u.scan-=dt;const te=o.k==='tenir'||u.att==='imm'&&o.k==='rien'||(u.type==='trebuchet'&&o.k==='rien'),de=u.att==='def'&&o.k==='rien'&&!d.engin;if(u.cible&&(!u.cible.vif||u.cible.eq===u.eq)){u.cible=null;u.perce=0;u.ch=null}
  if(u.scan<0){u.scan=.14;if(!u.cible||(u.cible.b&&!d.engin))u.cible=repere(u,d,po,te)||(te?null:u.cible);if(de&&u.cible){const q=centre(u.cible);if(Math.hypot(q[0]-u.px,q[1]-u.py)>po+3.5)u.cible=null}if(de&&!u.cible&&Math.hypot(u.x-u.px,u.y-u.py)>1&&relie(u.x,u.y,u.px,u.py)){ordre(u,{k:'aller',x:u.px,y:u.py,f:1});return}}
  if(u.cible){if(!(u.perce&&u.cible.b)&&dist(u.x,u.y,rect(u.cible))>(te?po+.15:Math.max(9,po+2))){u.cible=null;u.ch=null}else{if(encercle(u,u.cible,po,dt))return;const a=approche(u,rect(u.cible),po,dt);if(a===true)frapper(u,u.cible,dt);else if(a==='non'){if(u.perce)u.zt=S.t+4;u.cible=null;u.perce=0;u.echec=0;u.scan=3}if(!u.cible)u.ch=null;return}}}
 if(o.k==='rien'&&!u.cible)return replacer(u,dt);u.rv=0;
 if(o.k==='patrouille'){if(approche(u,{x0:o.x-.01,y0:o.y,x1:o.x,y1:o.y},.5,dt)){[o.x,o.x2]=[o.x2,o.x];[o.y,o.y2]=[o.y2,o.y];u.ch=null;u.rep=0;u.echec=0}}
 else if(o.k==='aller'||o.k==='assaut'){
  if(o.k==='assaut'&&!d.foi&&!(u.zt>S.t)){u.zt=S.t+1;if(!relie(u.x,u.y,o.x,o.y)){const m=percer(u,o);if(m){u.cible=m;u.perce=1;u.ch=null;u.echec=0;return}}}
  const a=approche(u,{x0:o.x-.01,y0:o.y,x1:o.x,y1:o.y},.2,dt,o.f&&[o.x,o.y]);if(a){const pr=Math.hypot(o.x-u.x,o.y-u.y)<1.9;ordre(u,{k:'rien'});if(pr&&u.ordre.k==='rien'){u.px=o.x;u.py=o.y;if(o.ang!==undefined)u.dir=o.ang}}}
 else if(o.k==='sol'){const c=o.c||(o.c={x:o.x,y:o.y,vif:true,eq:-1,sol:1}),D=Math.hypot(u.x-o.x,u.y-o.y);if(D<d.min){if(!u.eq)dire('Too close: move the engine back or aim further');return ordre(u,{k:'rien'})}
  const a=approche(u,{x0:o.x-.01,y0:o.y,x1:o.x,y1:o.y},po,dt);if(a===true)frapper(u,c,dt);else if(a)ordre(u,{k:'rien'})}
 else if(o.k==='garnir'){const b=o.c;if(!b.vif||b.prog<1||b.eq!==u.eq)return ordre(u,{k:'rien'});const a=approche(u,rect(b),.8,dt);if(a===true)entrer(u,b);else if(a)ordre(u,{k:'rien'})}
 else if(o.k==='attaque'){if(!o.c.vif||o.c.eq===u.eq)return ordre(u,{k:'rien'});if(encercle(u,o.c,po,dt))return;const a=approche(u,rect(o.c),po,dt);if(a===true)frapper(u,o.c,dt);else if(a)ordre(u,{k:'rien'})}
 else if(o.k==='batir'){const b=o.c;if(!b.vif)return ordre(u,{k:'rien'});const a=surChantier(u,b,dt);
  if(a===true){{const[cx,cy]=centre(b);u.dir=Math.atan2(cy-u.y,cx-u.x)}u.tp=(S.t*1.25+u.id*.37)%1;geste(u,'marteau');u.frappe=.02;
   if(b.prog<1){const p=dt*1.3*(tq(b.eq,'perspective')?1.3:1)/B[b.type].t;b.prog=Math.min(1,b.prog+p);b.pv=Math.min(b.max,b.pv+b.max*.9*p);if(b.prog>=1){if(!b.eq){if(b.type==='eglise')cloche(b);else jouer(SONS['c_'+SBAT[b.type]]?'c_'+SBAT[b.type]:'c_universal',b);dire(B[b.type].nom+': construction complete')}if(b.type==='champ')return semer(b);if(b.type==='porte')ponter(b)}}
   else if(b.pv<b.max&&S.r[u.eq].bois>0){b.pv=Math.min(b.max,b.pv+12*dt);S.r[u.eq].bois=Math.max(0,S.r[u.eq].bois-1.2*dt)}
   else if(u.qf&&u.qf.length)ordre(u,{k:'rien'});
   else{let s=null,ms=12;for(const e of S.ents)if(e.b&&e.vif&&e.eq===u.eq&&e.prog<1){const q=dist(u.x,u.y,rect(e));if(q<ms){ms=q;s=e}}
    if(s)ordre(u,{k:'batir',c:s});else{let n=null,md=6;if(b.type==='grenier')for(const t in RES){const q=gisPres(u,t,u.x,u.y,6);if(q){const D=Math.hypot(q.x-u.x,q.y-u.y);if(D<md){md=D;n=q}}}ordre(u,n?{k:'recolte',n}:{k:'rien'})}}}
  else if(a)ordre(u,{k:'rien'})}
 else if(o.k==='chasse')chasser(u,o,dt);
 else if(o.k==='suivre')suivre(u,o,dt);
 else if(o.k==='explore')explorer(u,o,dt);
 else if(o.k==='soigner')soinOrdre(u,o,dt);
 else if(o.k==='relique')majRelique(u,o,dt);
 else if(o.k==='recolte'){
  if(u.porte&&u.porte.type!==o.n.type&&!o.rentre)u.porte=null;
  if(u.porte&&u.porte.q>=(tq(u.eq,'brouette')?15:10)+(tq(u.eq,'comptes')?5:0))o.rentre=true;
  if(o.rentre){if(!o.d||!o.d.vif){let m=null,md=1e9;for(const e of S.ents)if(e.vif&&e.b&&e.eq===u.eq&&e.prog>=1&&prend(e,u.porte.type)){const q=dist(u.x,u.y,rect(e));if(q<md){md=q;m=e}}if(!m)return;o.d=m;u.ch=null}
   const a=approche(u,rect(o.d),.8,dt);if(a===true){const q=u.porte.q*(u.eq?[.75,1,1.3][S.diff]:1);S.r[u.eq][u.porte.type]+=q;if(!u.eq)S.stat.recolte+=q;u.porte=null;o.rentre=false;o.d=null;u.ch=null}else if(a)ordre(u,{k:'rien'});return}
  if(o.n.q<=0){if(o.n.champ&&S.r[u.eq].bois>=9){S.r[u.eq].bois-=9;o.n.q=o.n.max;return}
   if(o.n.vis==='viande'){const v=betePres(u,o.n.x,o.n.y,9);if(v)return ordre(u,{k:'chasse',c:v})}
   const n=gisPres(u,o.n.type,o.n.x,o.n.y,14);if(n){o.n=n;o.sp=undefined;u.ch=null}else if(u.porte)o.rentre=true;else ordre(u,{k:'rien'});return}
  /* assigned spot around the deposit; if it is full, the neighbour is taken */
  if(o.sp>=0&&!(passable(o.sp%N,o.sp/N|0)&&!prise(o.sp,u)))o.sp=undefined;
  if(o.sp===undefined&&!(o.zs>S.t)){const p=placeRec(u,o.n,depots(u.eq,o.n.type),o.sec);if(p>=0){o.sp=p;RESV.l[p]=u;u.ch=null}else{const n=gisPres(u,o.n.type,o.n.x,o.n.y,7);if(n&&n!==o.n){o.n=n;return}o.zs=S.t+1.5}}
  let a;if(o.sp>=0){const X=o.sp%N+.5,Y=(o.sp/N|0)+.5;a=approche(u,{x0:X-.01,y0:Y,x1:X,y1:Y},u.pose?.42:.18,dt);u.pose=a===true;if(a==='non'){o.sec=o.sp;o.sp=undefined;o.zs=0;u.ch=null;if((o.rate=(o.rate||0)+1)<3)return}}
  else a=approche(u,rect(o.n),.8,dt);
  if(a===true){u.dir=Math.atan2(o.n.y+.5-u.y,o.n.x+.5-u.x);u.tp=(S.t*1.15+u.id*.3)%1;geste(u,sonRec[o.n.vis]||(o.n.type==='bois'?'bois':'champ'));u.frappe=.02;const q=Math.min(o.n.q,rythme(u.eq,o.n.type)*(o.n.vis==='viande'?o.n.bete&&o.n.bete.type==='mouton'?1.2:1.9:1)*dt);o.n.q-=q;u.porte=u.porte||{type:o.n.type,vis:o.n.vis,q:0};u.porte.q+=q;if(o.n.q<=.001){o.n.q=0;if(o.n.vis==='bois')jouer('chute',u);if(!o.n.champ){S.bloc[I(o.n.x,o.n.y)]=null;solCase(o.n)}}}
  else if(a&&u.eq){o.n.evite=S.t+90;ordre(u,{k:'rien'})}else if(a)ordre(u,{k:'rien'})}
}
