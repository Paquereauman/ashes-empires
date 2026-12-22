/* ---------- the choice for each age ---------- */
const CHX={1:['The Renaissance divides minds','Which faith will guide your people?'],2:['The age of revolutions','Which government for your people?'],3:['The chimneys smoke','What society do you want to build?']};let choixQ=[];
const optC=a=>Object.keys(TECH).filter(k=>TECH[k].choix===a);
function choixAge(eq,a){const l=optC(a);if(!l.length||l.some(k=>S.tec[eq][k]))return;if(eq){const k=l[Math.random()*l.length|0];acquis(1,k);if(a===1)acquis(1,'steppe');dire('The Okhran choose: '+TECH[k].nom);return}choixQ.push(a);if(choixQ.length===1)montreChoix()}
function fermeChoix(){choixQ=[];const e=document.getElementById('choix');if(e)e.remove()}
function montreChoix(){let e=document.getElementById('choix');if(e)e.remove();const a=choixQ[0];if(!a){pause=false;return}pause=true;const l=optC(a);e=document.createElement('div');e.id='choix';e.innerHTML=`<div><small>${AGES[a]}</small><h2>${CHX[a][0]}</h2><p>${CHX[a][1]} This choice is final.</p><section class="n${l.length}">${l.map(k=>`<button data-k="${k}"><b>${picto(k)}</b><strong>${TECH[k].nom}</strong><span>${TECH[k].d}</span></button>`).join('')}</section></div>`;document.body.appendChild(e);
 e.addEventListener('mousedown',v=>v.stopPropagation());e.addEventListener('click',v=>{const b=v.target.closest('[data-k]');if(!b||!S)return;acquis(0,b.dataset.k);choixQ.shift();montreChoix()})}
function ordre(u,o){if(o.k==='rien'&&u.qf&&u.qf.length)o=u.qf.shift();if(o.k==='attaque'&&u.type==='belier'&&!o.c.b)o={k:'aller',x:o.c.x,y:o.c.y};u.perce=0;u.pr=null;if(o.x!==undefined&&o.k!=='batir'&&!o.f){o.x=(o.x|0)+.5;o.y=(o.y|0)+.5;if(o.x2!==undefined){o.x2=(o.x2|0)+.5;o.y2=(o.y2|0)+.5}}u.ordre=o;u.pose=false;if(o.k==='rien'){u.px=u.x;u.py=u.y}u.ch=null;u.rep=0;u.cible=null;u.echec=0;u.scan=0;
 /* an order cuts the current action short: a blow not yet struck is refunded */
 if(u.coup){u.coup=null;u.cad=Math.min(u.cad,.12)}if(!(u.type==='trebuchet'))u.frappe=0;
 const q=o.x!==undefined?[o.x,o.y]:o.c?centre(o.c):o.n?centre(o.n):null;if(q)u.dir=Math.atan2(q[1]-u.y,q[0]-u.x)}
/* returns true if in range, otherwise moves closer; 'non' if unreachable */
function approche(u,r,po,dt,ex){
 if(dist(u.x,u.y,r)<=po+.15){u.ch=null;u.cale=0;return true}
 if(u.cale){u.cale=0;if(!u.cible&&dist(u.x,u.y,r)<2.6){u.ch=null;return true}}
 u.rep-=dt;
 if(!u.ch||(u.rep<=0&&r.x0===r.x1)){if(u.rep>0||NCH>=24||NOEUDS>14000)return false;NCH++;const c=chemin(u.x,u.y,r,ex?.72:po);if(ex&&c.ok)c.p.push(ex);u.ch=c.p;u.chok=c.ok;u.rep=.35+Math.random()*.2}
 if(!u.ch.length){u.ch=null;u.rep=1;if(!u.chok&&!S.crue){if(++u.echec>2)return'non'}return false}
 marche(u,dt);return false}
/* free spot at the foot of the targeted building when another engine already holds the best one */
function placeSiege(u){const r=rect(u.cible),po=U[u.type].po||.8,l=[],au=S.ents.filter(e=>e.u&&e.vif&&e!==u&&U[e.type].engin&&Math.hypot(e.x-u.x,e.y-u.y)<9);
 for(let y=Math.floor(r.y0)-1;y<=Math.ceil(r.y1);y++)for(let x=Math.floor(r.x0)-1;x<=Math.ceil(r.x1);x++){const a=x+.5,b=y+.5;if(!dans(x,y)||!passable(x,y)||dist(a,b,r)>po+.1)continue;
  if(au.some(e=>{const f=e.ch&&e.ch.length?e.ch[e.ch.length-1]:[e.x,e.y];return Math.hypot(e.x-a,e.y-b)<.9||Math.hypot(f[0]-a,f[1]-b)<.9}))continue;l.push([Math.hypot(a-u.x,b-u.y),a,b])}
 l.sort((a,b)=>a[0]-b[0]);for(const[,x,y]of l.slice(0,3)){const c=chemin(u.x,u.y,{x0:x-.01,y0:y,x1:x,y1:y},.2);NCH++;if(c.ok&&c.p.length)return c.p}return null}
/* a unit that stops getting closer to its point stops insisting: it skips it, stops there or moves elsewhere */
function coince(u,p,d,dt){if(u.prp!==p){u.prp=p;u.pm=d;u.pt=0;return false}if(d<u.pm-.05){u.pm=d;u.pt=0;return false}u.pt+=dt;if(u.pt<.6)return false;
 u.pt=0;u.pm=d;const q=u.ch[1],k=u.ordre.k;if(q&&droit(u.x,u.y,q[0],q[1])){u.ch.shift();return true}
 if(!q&&!u.cible&&d<1.9&&(k==='aller'||k==='assaut'||k==='patrouille')){u.cale=1;return true}
 if(!q&&u.cible&&u.cible.b&&U[u.type].engin&&(U[u.type].po||.8)<2){const c=placeSiege(u);if(c){u.ch=c;return true}}
 u.ch=null;u.rep=.25+Math.random()*.4;return true}
function marche(u,dt){let p=u.ch[0];if(!passable(p[0]|0,p[1]|0)){u.ch=null;u.rep=.3;return}
 for(let k=0;k<7&&k<u.ch.length;k++){const b=battant(u.ch[k][0]|0,u.ch[k][1]|0);if(b&&b.vif&&b.eq===u.eq)b.dem=S.t+.9}
 if(!ouvert(p[0]|0,p[1]|0))return;
 if(u.dep>0){u.dep=Math.max(0,u.dep-dt/.8);return}
 const eng=U[u.type].engin;if(u.ch.length>1&&Math.hypot(p[0]-u.x,p[1]-u.y)<(eng?.55:.32)&&droit(u.x,u.y,u.ch[1][0],u.ch[1][1])){u.ch.shift();p=u.ch[0]}
 const dx=p[0]-u.x,dy=p[1]-u.y,d=Math.hypot(dx,dy);if(coince(u,p,d,dt))return;const v=(u.ordre.vg&&!u.cible?u.ordre.vg:vU(u.eq,u.type))*dt;u.bouge=true;u.anim+=dt*9;if(d>.06){const vi=Math.atan2(dy,dx);if(eng){const e=Math.atan2(Math.sin(vi-u.dir),Math.cos(vi-u.dir)),m=dt*2.6;u.dir+=borne(e,-m,m)}else u.dir=vi}if(Math.abs(dx-dy)>.1)u.sens=dx-dy>0?1:-1;
 if(d<=v+.12)u.ch.shift();if(d>.001){const k=Math.min(1,v/d);u.x+=dx*k;u.y+=dy*k}}
/* melee: each takes a free spot around the target instead of pushing at the others' backs */
function encercle(u,c,po,dt){const d=U[u.type];if(po>=2||d.engin||d.foi||!c.u)return false;const X=c.x,Y=c.y,D=Math.hypot(u.x-X,u.y-Y);if(D<po+.12||D>3.2)return false;
 if(!(u.tpl>S.t)||u.cpl!==c){u.tpl=S.t+.35;u.cpl=c;u.pl=null;const a=Math.atan2(u.y-Y,u.x-X),R=Math.max(.55,po*.85);for(const k of[0,.7,-.7,1.4,-1.4,2.1,-2.1,2.8]){const x=X+Math.cos(a+k)*R,y=Y+Math.sin(a+k)*R;if(!dans(x|0,y|0)||!passable(x|0,y|0)||!droit(u.x,u.y,x,y))continue;if(S.ents.some(e=>e.u&&e.vif&&e!==u&&e!==c&&(Math.hypot(e.x-x,e.y-y)<.5||e.cpl===c&&e.pl&&e.tpl>S.t&&Math.hypot(e.pl[0]-x,e.pl[1]-y)<.45)))continue;u.pl=[x,y];break}}
 if(!u.pl||Math.hypot(u.pl[0]-u.x,u.pl[1]-u.y)<.08)return false;u.ch=[[u.pl[0],u.pl[1]]];marche(u,dt);return true}
function frapper(u,c,dt){const d=U[u.type],[cx,cy]=centre(c);if(d.foi)return prier(u,c,dt);if(u.frappe<=0)u.dir=Math.atan2(cy-u.y,cx-u.x);
 if(u.type==='trebuchet'){if(!(u.dep>=1)){u.dep=Math.min(1,(u.dep||0)+dt/1.7);return}}if(d.min&&dist(u.x,u.y,rect(c))<d.min)return;
 if(u.cad>0)return;u.cad=d.cad*(.96+Math.random()*.1);u.frappe=Math.min(u.cad,d.dur||DUREE);u.tp=-1;u.nc=(u.nc||0)+1;u.coup={c,t:u.frappe*(d.ev||.36)}}
function porter(u){const{c}=u.coup,d=U[u.type];u.coup=null;if(!c.vif||c.eq===u.eq)return;
 if(u.type==='trebuchet'){jouer('machine',u);jouer('treb',u,1.5);tirer(u,u.x,u.y,58,c,{roc:1,v:7.5,zone:.95,flou:c.sol?.15:c.b?.35:.7})}
 else if(u.type==='onagre'){jouer('machine',u);jouer('cata',u,1.5);tirer(u,u.x,u.y,34,c,{roc:1,gerbe:1,v:7.5,zone:1.75,flou:c.sol?.1:.22})}
 else if(d.pe){jouer(u.type==='archer'?'arc':'fronde',u);tirer(u,u.x,u.y,16,c,{fl:u.type==='archer',v:10,flou:.12})}
 else if(dist(u.x,u.y,rect(c))<=d.po+.9){jouer(u.type==='belier'?'belier':u.type==='piquier'?'lance':u.type==='batisseur'?'choc':'epee',u);inflige(u,c)}}
/* a projectile heads for a point fixed at launch: anyone who moves can avoid it, unless the shooter knows ballistics */
function tirer(de,x,y,z,c,o){let[tx,ty]=centre(c);
 if(c.b){const m=Math.min(c.ex,c.ey)/2-.2,dx=x-tx,dy=y-ty,k=Math.min(1,m/Math.max(Math.abs(dx),Math.abs(dy),.01))*.75;tx+=dx*k;ty+=dy*k}
 else if(!o.roc&&tq(de.eq,'balistique'))for(let i=0;i<4;i++){const f=Math.hypot(tx-x,ty-y)/o.v;tx=c.x+(c.wx||0)*f;ty=c.y+(c.wy||0)*f}
 tx+=(Math.random()*2-1)*o.flou;ty+=(Math.random()*2-1)*o.flou;
 const D=Math.max(.3,Math.hypot(tx-x,ty-y));
 S.proj.push({x0:x,y0:y,z0:z,x,y,z,tx,ty,zt:c.b?12:9,h:o.gerbe?26+D*10:o.roc?40+D*13:6+D*5,gerbe:o.gerbe,t:0,dur:D/o.v,c,de,eq:de.eq,fl:o.fl,roc:o.roc,zone:o.zone,dgb:o.dgb})}
const lieu=(p,f)=>[p.x0+(p.tx-p.x0)*f,p.y0+(p.ty-p.y0)*f,p.z0+(p.zt-p.z0)*f+4*p.h*f*(1-f)];
function voler(p,dt){p.t+=dt;const f=Math.min(1,p.t/p.dur);[p.x,p.y,p.z]=lieu(p,f);if(p.leurre){if(f>=1)p.fin=1;return}
 if(p.roc){if(f<1)return;p.fin=1;jouer('choc',p,1.2);jouer('bloc',p,1.5);jouer('ecroule',p,.35,'roc');eclats(p.x,p.y,'#8d8478',16);eclats(p.x,p.y,'#c9b28a',10);if(p.gerbe){S.ondes.push({x:p.x,y:p.y,t:S.t});for(let i=0;i<5;i++)eclats(p.x+Math.cos(i*1.26)*1,p.y+Math.sin(i*1.26)*1,'#a89a86',5)}
  for(const e of S.ents.slice())if(e.vif&&e.eq!==p.eq){const d=dist(p.x,p.y,rect(e));if(d<(e.b?.35:p.zone))inflige(p.de,e,0,p.gerbe&&d>.9?.6:1)}return}
 let m=null,md=f>=1?.37:.25;
 if(f>.62&&p.z<34)for(const e of S.ents)if(e.u&&e.vif&&e.eq!==p.eq){const d=Math.hypot(e.x-p.x,e.y-p.y)-(U[e.type].monte||U[e.type].engin?.12:0);if(d<md){md=d;m=e}}
 if(!m&&f>=1){const i=dans(p.x|0,p.y|0)?S.bloc[I(p.x|0,p.y|0)]:null;if(i&&i.b&&i.vif&&i.eq!==p.eq)m=i;else if(p.c.b&&p.c.vif&&dist(p.x,p.y,rect(p.c))<.4)m=p.c}
 if(m){p.fin=1;inflige(p.de,m,p.dgb)}
 else if(f>=1){p.fin=1;const c=p.c;if(c.u&&c.vif&&c.bouge&&!(S.t-c.esq<1.3)&&Math.hypot(c.x-p.x,c.y-p.y)<2.2){c.esq=S.t;if(!c.eq)S.txt.push({x:c.x,y:c.y,t:S.t,m:'dodged'})}if(p.fl&&S.fiche.length<120)S.fiche.push({x:p.x,y:p.y,x0:p.x0,y0:p.y0,t:5});else eclats(p.x,p.y,'#b99f70',2)}}
/* dgb: a tower's or Castle's own attack */
function inflige(de,c,dgb,f=1){if(c.vif)blesser(c,(dgb?Math.max(1,dgb-armure(c,1)):degats(de.eq,de.type,c))*f*pente(de,c),de)}
