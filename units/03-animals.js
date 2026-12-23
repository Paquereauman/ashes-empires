/* ---------- Beasts: sheep to bring home, deer to hunt ---------- */
const BT={mouton:{pv:8,v:1.5,q:100},cerf:{pv:11,v:1.2,f:3.5,q:150},biche:{pv:9,v:1.2,f:3.7,q:130},sanglier:{pv:70,v:1,f:2.8,q:340,dg:7},ours:{pv:95,v:1,f:3.1,q:260,dg:10}};
for(const t in BT)Object.defineProperty(U,t,{value:{nom:t,po:0,cl:'bete',rv:t==='mouton'?34:30},enumerable:false});
function bete(type,x,y){const m=BT[type].pv,b={bete:1,id:S.id++,eq:0,mai:-1,type,x,y,hx:x,hy:y,pv:m,max:m,vif:true,ch:null,bouge:false,att:Math.random()*6,scan:Math.random()*.4,rep:0,dir:Math.random()*6.28};S.betes.push(b);return b}
const troupeau=(x,y,l)=>{const c=casesPres(x,y,l.length*4).filter(q=>!S.T[I(q[0]|0,q[1]|0)]&&!S.bloc[I(q[0]|0,q[1]|0)]);l.forEach((t,i)=>{const q=c[i*3%c.length];if(q)bete(t,q[0],q[1])})};
function droit(x,y,a,b){const n=Math.ceil(Math.hypot(a-x,b-y)*4)||1;for(let i=1;i<=n;i++)if(!passable(x+(a-x)*i/n|0,y+(b-y)*i/n|0))return false;return true}
function fuir(b,x,y){const a=Math.atan2(b.y-y,b.x-x);for(const d of[0,.5,-.5,1,-1,1.6,-1.6,2.3,-2.3]){const X=b.x+Math.cos(a+d)*3.6,Y=b.y+Math.sin(a+d)*3.6;if(droit(b.x,b.y,X,Y)){b.ch=[[X,Y]];b.fuit=true;b.hx=X;b.hy=Y;return}}}
function majBete(b,dt){EQP=Math.max(0,b.mai);const d=BT[b.type];b.bouge=false;b.att-=dt;b.scan-=dt;b.rep-=dt;b.mal=(b.mal||0)-dt;if(b.frappe>0)b.frappe-=dt;if(b.vise)charge(b,dt);else 
 if(b.scan<=0){b.scan=.35;let m=null,md=b.type==='ours'?4.5:3.2,mi=false;for(const e of S.ents)if(e.u&&e.vif){const q=Math.hypot(e.x-b.x,e.y-b.y);if(e.eq===b.mai&&q<4)mi=true;if(q<md){md=q;m=e}}
  if(b.type==='mouton'){if(m&&m.eq!==b.mai&&!mi){b.mai=m.eq;b.ch=null;b.rep=0;if(!m.eq){jouer('mouton',b);dire('Sheep found: it joins your Hearth')}}
   if(b.mai>=0&&!b.ch&&b.rep<=0&&!(b.chs>S.t)){b.rep=2;const f=S.ents.find(e=>e.type==='foyer'&&e.eq===b.mai&&e.vif);if(f&&dist(b.x,b.y,rect(f))>4&&NCH<20){NCH++;EQP=b.mai;const c=chemin(b.x,b.y,rect(f),1.3+b.id%4*.6);if(c.ok&&c.p.length)b.ch=c.p;}if(f&&!b.ch){b.hx=b.x;b.hy=b.y}}}
  else if(b.type==='ours'){if(m){b.vise=m;b.cad=.3;b.nc=0;b.tv=S.t;b.ch=null;jouer('ours',b)}}else if(b.type!=='sanglier'&&m&&md<2.3&&m.type!=='batisseur'&&!b.fuit)fuir(b,m.x,m.y)}
 if(!b.vise&&!b.ch&&b.att<=0){b.att=4+Math.random()*7;const a=Math.random()*6.28,r=.6+Math.random()*1.5,X=b.hx+Math.cos(a)*r,Y=b.hy+Math.sin(a)*r;if(!(b.chs>S.t)&&droit(b.x,b.y,X,Y))b.ch=[[X,Y]]}
 if(b.ch&&!(b.type==='mouton'&&b.chs>S.t)){const p=b.ch[0];if(!p){b.ch=null;b.fuit=false;return}const X=p[0]-b.x,Y=p[1]-b.y,l=Math.hypot(X,Y),v=(b.fuit?d.f:b.mai>=0?d.v:d.v*.6)*dt;if(!passable(p[0]|0,p[1]|0)){b.ch=null;b.fuit=false;return}b.dir=Math.atan2(Y,X);b.bouge=true;if(l<=v){b.x=p[0];b.y=p[1];b.ch.shift();if(!b.ch.length){b.ch=null;b.fuit=false}}else{b.x+=X/l*v;b.y+=Y/l*v}}}
/* the boar charges whoever wounded it; it gives up if shaken off */
function charge(b,dt){let v=b.vise;if(!v.vif||!S.ents.includes(v)||S.t-b.tv>14||Math.hypot(v.x-b.x,v.y-b.y)>8){v=S.ents.find(e=>e.u&&e.vif&&e.ordre.k==='chasse'&&e.ordre.c===b&&Math.hypot(e.x-b.x,e.y-b.y)<6);b.vise=v||null;b.ch=null;b.fuit=false;b.tv=S.t;if(!v)return}
 b.cad-=dt;const d=Math.hypot(v.x-b.x,v.y-b.y);if(d<.85){b.ch=null;b.fuit=false;b.dir=Math.atan2(v.y-b.y,v.x-b.x);if(b.cad<=0){b.cad=1;b.frappe=DUREE;b.nc++;b.tv=S.t;v.pv-=BT[b.type].dg;if(v.pv>0&&v.ordre.k==='rien'&&v.type!=='batisseur'&&!U[v.type].engin&&!U[v.type].foi)ordre(v,{k:'chasse',c:b});v.mal=.15;eclats(v.x,v.y,'#e8c48d',4);jouer('chair',b);if(v.pv<=0){if(!v.eq)dire((b.type==='ours'?'A bear':'A boar')+' has killed one of your units!');mourir(v)}}return}
 if(b.rep<=0||!b.ch){b.rep=.3;b.fuit=true;if(droit(b.x,b.y,v.x,v.y))b.ch=[[v.x,v.y]];else if(NCH<20){NCH++;const c=chemin(b.x,b.y,rect(v),.8);b.ch=c.ok&&c.p.length?c.p:null}}}
function abattre(b){b.vif=false;b.mort=.001;b.bouge=false;b.g={q:0};eclats(b.x,b.y,'#a8473a',6);EQP=0;const c=casesPres(b.x,b.y,10).find(q=>{const i=I(q[0]|0,q[1]|0);return!S.bloc[i]&&!S.pont[i]&&!S.T[i]});if(!c)return;
 const q=BT[b.type].q,n={gis:1,type:'nour',vis:'viande',x:c[0]|0,y:c[1]|0,q,max:q,g:rnd(),bete:b};b.g=n;b.x=n.x+.5;b.y=n.y+.5;S.gis.push(n);S.bloc[I(n.x,n.y)]=n}
/* nearest prey, at most three hunters per beast */
function betePres(u,x,y,r){let m=null,md=r;EQP=u.eq;for(const b of S.betes){if(!b.vif||b.type==='sanglier'||b.type==='ours'||b.mai>=0&&b.mai!==u.eq)continue;const d=Math.hypot(b.x-x,b.y-y)+(b.type==='mouton'?0:1.5);if(d>=md||!relie(u.x,u.y,b.x,b.y))continue;let k=0;for(const e of S.ents)if(e.u&&e!==u&&e.ordre.k==='chasse'&&e.ordre.c===b)k++;if(k<3){md=d;m=b}}return m}
function chasser(u,o,dt){const b=o.c,D=U[u.type],sol=u.type!=='batisseur';if(!b.vif){if(sol)return ordre(u,{k:'rien'});if(b.g&&b.g.q>0){b.g.bete=b;return ordre(u,{k:'recolte',n:b.g})}const v=betePres(u,u.x,u.y,9);return ordre(u,v?{k:'chasse',c:v}:{k:'rien'})}
 const mo=b.type==='mouton',tir=sol?D.pe:!mo;if(Math.hypot(b.x-u.x,b.y-u.y)<4)b.chs=S.t+.6;const a=approche(u,rect(b),sol?Math.max(.9,poU(u.eq,u.type)):mo?.8:3.3,dt);if(a==='non')return ordre(u,{k:'rien'});if(a!==true)return;
 if(sol){if(u.cad>0)return;u.dir=Math.atan2(b.y-u.y,b.x-u.x);u.cad=D.cad;u.frappe=D.dur||DUREE;u.tp=-1;u.nc=(u.nc||0)+1}
 else{u.dir=Math.atan2(b.y-u.y,b.x-u.x);u.tp=(S.t*1.15+u.id*.3)%1;u.frappe=.05;if(u.cad>0)return;u.cad=.9;if(mo)b.mai=u.eq}
 if(tir)S.proj.push({leurre:1,fl:1,eq:0,x0:u.x,y0:u.y,z0:15,x:u.x,y:u.y,z:15,tx:b.x,ty:b.y,zt:8,h:4,t:0,dur:.28,c:b,de:u});
 jouer(tir?'arc':sol?'epee':'viande',u);b.pv-=sol?D.dg:mo?4:6;b.mal=.15;if(b.pv<=0){abattre(b);if(b.g)b.g.bete=b}else if(b.type==='sanglier'||b.type==='ours'){if(!b.vise){b.vise=u;b.cad=.3;b.nc=0;b.ch=null}b.tv=S.t}else if(!mo)fuir(b,u.x,u.y)}
// report button test
