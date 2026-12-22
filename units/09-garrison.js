/* ---------- Garrison ---------- */
const GAR={foyer:15,tour:5,chateau:20},garni=b=>b.gar?b.gar.length:0,abrite=(b,u)=>b&&b.b&&b.eq===u.eq&&b.prog>=1&&GAR[b.type]&&!U[u.type].engin;
function entrer(u,b){if(garni(b)>=GAR[b.type]){if(!u.eq)dire(B[b.type].nom+': the garrison is full');return ordre(u,{k:'rien'})}
 ordre(u,{k:'rien'});u.qf=null;u.dans=b;(b.gar=b.gar||[]).push(u);S.ents=S.ents.filter(e=>e!==u);sel=sel.filter(e=>e!==u);for(const e of S.ents){if(e.cible===u){e.cible=null;e.ch=null}if(e.u&&e.ordre.c===u)ordre(e,{k:'rien'})}if(!u.eq)jouer('portef',b,2.4)}
function sortir(b,un){if(!garni(b))return;EQP=b.eq;const l=un?[un]:b.gar.slice(),q=casesPres(b.x+1,b.y+b.ey,l.length);if(!q.length)return;b.gar=b.gar.filter(u=>!l.includes(u));
 l.forEach((u,i)=>{const p=q[i%q.length];u.x=p[0];u.y=p[1];u.dans=null;u.cible=null;S.ents.push(u);ordre(u,{k:'rien'});if(b.ral&&b.vif){const c=casesPres(b.ral.x,b.ral.y,l.length);if(c.length)ordre(u,{k:'aller',x:c[i%c.length][0],y:c[i%c.length][1]})}});if(!b.eq)jouer('porteo',b,2.4)}
/* garrison arrows: Archers, Slingers and Villagers only, based on their base attack (one Archer = one arrow) */
const tirG=u=>{const d=U[u.type];return d.engin||d.foi||!(d.pe||u.type==='batisseur')?0:(d.dg/d.cad)/(U.archer.dg/U.archer.cad)},FLG={foyer:10,tour:5,chateau:12},
 flechesG=b=>{if(!garni(b))return 0;let n=0;for(const u of b.gar)n+=tirG(u);return n?Math.max(1,Math.min(FLG[b.type]||5,Math.round(n))):0};
const portTour=(eq,t)=>(t==='chateau'?9:8)+tq(eq,'perspective')+(t==='tour'?tq(eq,'donjon'):0)+tq(eq,'pointes1')+tq(eq,'pointes2'),dgTour=(eq,t)=>(t==='chateau'?9:7)+(t==='tour'?3*tq(eq,'guet'):0)+tq(eq,'pointes1')+tq(eq,'pointes2')+3*tq(eq,'meurtrieres');
function majBat(b,dt){b.mal-=dt;if(b.prog<1||b.type==='mur')return;if(b.gar)for(const u of b.gar)if(u.pv<u.max)u.pv=Math.min(u.max,u.pv+2.5*(b.type==='chateau'?1+tq(b.eq,'herbes'):1)*dt);EQP=b.eq;if(b.type==='porte')return majPorte(b,dt);
 if(b.type==='tour'||b.type==='chateau'||flechesG(b)){b.cad-=dt;if(b.cad<=0){const ct=b.type==='chateau',[x,y]=centre(b),R=portTour(b.eq,b.type),l=S.ents.filter(e=>e.vif&&e.eq!==b.eq&&e.type!=='mur'&&e.type!=='porte'&&dist(x,y,rect(e))<R).sort((p,q)=>(p.b?9:0)+dist(x,y,rect(p))-(q.b?9:0)-dist(x,y,rect(q)));b.cad=l.length?ct?1.4:1.15:.25;
  if(l.length){jouer('arc',b);const n=(ct?5:b.type==='tour'?1+2*tq(b.eq,'donjon'):0)+flechesG(b);for(let i=0;i<n;i++)tirer(b,x+(ct?(i%2?.9:-.4):0),y+(ct?(i>2?.9:-.4):0),ct?96:62,l[i%Math.min(l.length,3)],{fl:1,v:10,flou:n>1?.25:.12,dgb:dgTour(b.eq,b.type)})}}}
 if(b.type==='univ'){b.cad-=dt;if(b.cad<=0){b.cad=.5;const[x,y]=centre(b);for(const e of S.ents)if(e.u&&e.eq===b.eq&&!U[e.type].engin&&e.pv<e.max&&Math.hypot(e.x-x,e.y-y)<9+4*tq(b.eq,'christ')){e.pv=Math.min(e.max,e.pv+1.5*(1+tq(b.eq,'christ')));S.part.push({x:e.x,y:e.y,z:24,vx:0,vy:0,vz:75,t:.7,c:'#bff5a0'})}}}
 const f=b.file[0];if(f){f.eq=b.eq;f.t+=dt;if(f.t>=dureeF(f)){if(f.tec){b.file.shift();acquis(b.eq,f.tec);return}
  const p=casesPres(b.x+1,b.y+b.s,1)[0];if(!p)return;b.file.shift();const u=unite(b.eq,f.type,p[0],p[1]);
  if(!b.eq){S.stat.formes++;jouer(U[f.type].engin?'formem':U[f.type].monte?'formec':f.type==='batisseur'?'formev':'formef',b)}
  if(b.ral){const n=b.ral.gis;if(n&&u.type==='batisseur'&&n.q>0)ordre(u,{k:'recolte',n});else{const q=casesPres(b.ral.x,b.ral.y,6);if(q.length)ordre(u,{k:'aller',x:q[u.id%q.length][0],y:q[u.id%q.length][1]})}}}}}
const TETE=new Int32Array(N*N);
const rayon=t=>U[t].engin?.46:U[t].monte?.33:.21;
function pas(dt){if(!S||S.fin)return;PASN++;DEDANS=true;try{pasInterne(dt)}finally{DEDANS=false}}
function pasInterne(dt){S.t+=dt;NCH=0;NOEUDS=0;majLieux(dt);for(const q of[0,1])if(tq(q,'capital'))S.r[q].or+=2*dt;if((S.tnas=(S.tnas||0)-dt)<0){S.tnas=.3;for(const e of S.ents)e.nas=0;for(const e of S.ents)if(e.u&&e.vif&&e.cible&&e.cible.u&&U[e.type].po<2)e.cible.nas=(e.cible.nas||0)+1}
 const ph=S.t%120,av=S.crue;S.crue=!S.map&&S.t>=120&&ph<20;
 if(!S.map&&ph>=105&&!S.annonce){S.annonce=true;dire('The river swells: flood in 15 seconds!');son(220,.5,.08)}
 if(S.crue&&!av){S.annonce=false;dire('The flood! The fords are drowned.');for(const u of S.ents)if(u.u&&u.ch)u.ch=null}
 if(av&&!S.crue){dire('The river recedes: the banks bloom again.');for(const n of S.gis)if(n.type==='nour'&&!n.champ&&!n.bete&&S.dr[I(n.x,n.y)]<=5){
   if(n.q<=0){if(S.bloc[I(n.x,n.y)]||S.ents.some(u=>u.u&&(u.x|0)===n.x&&(u.y|0)===n.y))continue;S.bloc[I(n.x,n.y)]=n;solCase(n)}n.q=Math.min(n.max,n.q+60)}}
 for(const n of S.gis)n.occ=0;for(const e of S.ents)if(e.u){e.ax=e.x;e.ay=e.y;if(e.ordre.k==='recolte')e.ordre.n.occ++}
 releve();
 for(const e of S.ents.slice())if(e.vif)e.u?majUnite(e,dt):majBat(e,dt);
 for(const b of S.betes)if(b.vif)majBete(b,dt);
 const us=S.ents.filter(e=>e.u&&e.vif);
 TETE.fill(-1);us.forEach((u,i)=>{const c=I(borne(u.x|0,0,N-1),borne(u.y|0,0,N-1));u.sui=TETE[c];TETE[c]=i;u.trav=!u.bouge&&(u.ordre.k==='recolte'||u.ordre.k==='batir')});
 for(let i=0;i<us.length;i++){const a=us[i],X=a.x|0,Y=a.y|0;for(let q=Y-1;q<=Y+1;q++)for(let p=X-1;p<=X+1;p++){if(!dans(p,q))continue;for(let j=TETE[I(p,q)];j>=0;j=us[j].sui){if(j<=i)continue;const b=us[j];let dx=b.x-a.x,dy=b.y-a.y;const civ=a.type==='batisseur'&&b.type==='batisseur'&&a.eq===b.eq,D=(rayon(a.type)+rayon(b.type))*(civ&&(a.trav!==b.trav||a.bouge&&b.bouge)?.72:1),d=Math.hypot(dx,dy);if(d>=D)continue;if(d<.01){dx=.01*(i%2?1:-1);dy=.01}
  const k=(D-d)*dt*7/Math.max(d,.02);
  for(const[u,v,s]of[[a,b,-1],[b,a,1]]){if(u.dep>.5||u.trav&&(v.trav?u.id>v.id&&0:1))continue;const f=(v.trav?1.6:1)*(u.frappe>0&&u.tp===-1?.12:1);let mx=dx*k*s*f,my=dy*k*s*f;
   /* face to face: each presses to the right */
   if(u.bouge&&u.ch&&u.ch[0]){const vx=u.ch[0][0]-u.x,vy=u.ch[0][1]-u.y,l=Math.hypot(vx,vy)||1;if(l>D*1.15&&(vx*(v.x-u.x)+vy*(v.y-u.y))/l>d*.5){const t=dt*1.5;mx+=-vy/l*t;my+=vx/l*t}}
   const x=u.x+mx,y=u.y+my;EQP=u.eq;if(passable(x|0,y|0)&&ouvert(x|0,y|0)){u.x=x;u.y=y}}}}}
 for(const u of us)if(u.ax!==undefined){u.wx=(u.x-u.ax)/dt;u.wy=(u.y-u.ay)/dt}
 for(const p of S.proj)voler(p,dt);
 S.proj=S.proj.filter(p=>!p.fin);
 for(const f of S.fiche)f.t-=dt;S.fiche=S.fiche.filter(f=>f.t>0);
 for(const p of S.part){p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vz-=180*dt;p.z=Math.max(0,p.z+p.vz*dt)}S.part=S.part.filter(p=>p.t>0);
 if(S.ents.some(e=>!e.vif)){S.ents=S.ents.filter(e=>e.vif);sel=sel.filter(e=>e.vif)}
 S.ia.t-=dt;if(S.ia.t<=0){S.ia.t=1;penser()}
 S.tv-=dt;if(S.tv<=0){S.tv=.25;vision()}
 S.ondes=S.ondes.filter(o=>S.t-o.t<.5);EQP=0}

