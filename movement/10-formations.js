/* ---------- Formations ---------- */
let FORM='ligne',FORMS={ligne:'Tight line',epaisse:'Deep line',espace:'Scattered',flancs:'Flanks'};
const RG={cav:0,inf:1,pique:1,arc:2,vill:2,moine:3,siege:3},ecart=t=>U[t].engin?1.75:U[t].monte?1.05:.74;
/* spot a unit holds or is walking to; null if it only passes by */
const posteU=e=>e.ordre.k==='aller'||e.ordre.k==='assaut'?[e.ordre.x,e.ordre.y]:e.bouge&&e.ordre.k!=='rien'?null:[e.x,e.y];
/* keeps the body off the edges of blocked tiles */
function degage(X,Y,t){const r=Math.min(.45,rayon(t)+.1),x=Math.floor(X),y=Math.floor(Y);if(!passable(x-1,y))X=Math.max(X,x+r);if(!passable(x+1,y))X=Math.min(X,x+1-r);if(!passable(x,y-1))Y=Math.max(Y,y+r);if(!passable(x,y+1))Y=Math.min(Y,y+1-r);return[X,Y]}
/* one free tile per unit around a point, each unit taking the nearest: result in the order of us */
function places(us,x,y){const n=us.length,g=new Set(us),pr=new Set();for(const e of S.ents)if(e.u&&e.vif&&!g.has(e)){const p=posteU(e);if(p)pr.add(I(p[0]|0,p[1]|0))}
 const tout=casesPres(x,y,n*2+30),u0=us[0],ok=tout.filter(c=>relie(u0.x,u0.y,...c)),base=ok.length?ok:tout,lib=base.filter(c=>!pr.has(I(c[0]|0,c[1]|0))),D=c=>Math.hypot(c[0]-x,c[1]-y),l=(lib.length>=n?lib:base).sort((a,b)=>D(a)-D(b)).slice(0,n),out=new Array(n),q=[];if(!l.length)return out;
 us.forEach((u,i)=>l.forEach((c,j)=>q.push([Math.hypot(u.x-c[0],u.y-c[1]),i,j])));q.sort((a,b)=>a[0]-b[0]);const vu=new Set();for(const[,i,j]of q)if(!out[i]&&!vu.has(j)){out[i]=l[j];vu.add(j)}
 for(let i=0;i<n;i++)if(!out[i])out[i]=l[i%l.length];return out}
/* formations sit on the grid: whole tiles between ranks and files */
const pasG=t=>U[t].engin?2:1;
/* places each unit: melee in front, shooters behind, engines and Monks at the back, facing the direction of travel */
function placer(us,x,y,F=FORM,ang){const n=us.length;let cx=0,cy=0;for(const u of us){cx+=u.x/n;cy+=u.y/n}if(ang===undefined)ang=Math.hypot(x-cx,y-cy)>.8?Math.atan2(y-cy,x-cx):us[0].dir||0;
 const axe=Math.round(ang/(Math.PI/2))*Math.PI/2,a=Math.round(Math.cos(axe)),b=Math.round(Math.sin(axe)),lat=u=>-(u.x-cx)*b+(u.y-cy)*a,out=[],ec=F==='espace'?2:1;
 const bloc=(l,dec,larg)=>{let av=0;const o=[];for(let r=0;r<4;r++){const g_=l.filter(u=>RG[U[u.type].cl]===r);if(!g_.length)continue;const p=Math.max(...g_.map(u=>pasG(u.type)))*ec,m=Math.max(2,Math.floor(larg*ec/p));
   for(let i=0;i<g_.length;i+=m){const k=g_.slice(i,i+m).sort((u,v)=>lat(u)-lat(v));k.forEach((u,j)=>o.push([u,av,Math.round(dec)+(j-(k.length>>1))*p]));av+=p}}for(const q of o){q[1]-=Math.round(av/2);out.push(q)}};
 if(F==='carre'){const p=Math.max(...us.map(u=>pasG(u.type))),m=Math.ceil(Math.sqrt(n)),sl=[];for(let i=0;i<m;i++)for(let j=0;j<m;j++)sl.push([(i-(m>>1))*p,(j-(m>>1))*p]);sl.sort((p,q)=>Math.max(Math.abs(q[0]),Math.abs(q[1]))-Math.max(Math.abs(p[0]),Math.abs(p[1])));sl.splice(0,m*m-n);
  const re=us.slice().sort((u,v)=>RG[U[u.type].cl]-RG[U[v.type].cl]);for(const q of sl){const r=RG[U[re[0].type].cl];let k=0,md=1e9;for(let i=0;i<re.length&&RG[U[re[i].type].cl]===r;i++){const u=re[i],d=Math.hypot(lat(u)-q[1],-((u.x-cx)*a+(u.y-cy)*b)-q[0]);if(d<md){md=d;k=i}}out.push([re.splice(k,1)[0],...q])}}
 else{const L=borne(Math.sqrt(us.reduce((s,u)=>s+pasG(u.type)**2,0))*(F==='epaisse'?.95:1.75),2,13);if(F==='flancs'&&n>3){const l=us.slice().sort((u,v)=>RG[U[u.type].cl]-RG[U[v.type].cl]||lat(u)-lat(v)),g1=[],g2=[];l.forEach((u,i)=>{const same=l.filter(v=>U[v.type].cl===U[u.type].cl),k=same.indexOf(u);(k<same.length/2?g1:g2).push(u)});bloc(g1,-L*.36-2.6,L*.72);bloc(g2,L*.36+2.6,L*.72)}else bloc(us,0,L)}
 /* good spots first, then the units whose spot is blocked or taken: nearest free tile */
 const g=new Set(us),pris=[];for(const e of S.ents)if(e.u&&e.vif&&!g.has(e)){const p=e.trav||U[e.type].engin?[e.x,e.y]:e.eq===us[0].eq&&posteU(e);if(p)pris.push([p[0],p[1],rayon(e.type)])}
 const libre_=(X,Y,r)=>!pris.some(q=>Math.hypot(q[0]-X,q[1]-Y)<(q[2]+r)*.95),res=new Array(n),reste=[];
 out.forEach(([u,p,l],i)=>{let X=Math.floor(x-a*p-b*l)+.5,Y=Math.floor(y-b*p+a*l)+.5;const r=rayon(u.type);if(dans(Math.floor(X),Math.floor(Y))&&passable(X|0,Y|0)&&relie(x,y,X,Y)){[X,Y]=degage(X,Y,u.type);if(libre_(X,Y,r)){pris.push([X,Y,r]);res[i]=[u,X,Y,ang];return}}reste.push([u,X,Y,i,r])});
 for(const[u,X,Y,i,r]of reste){const c=casesPres(borne(X,1,N-2),borne(Y,1,N-2),70).filter(c=>relie(x,y,...c)).sort((p,q)=>Math.hypot(p[0]-X,p[1]-Y)-Math.hypot(q[0]-X,q[1]-Y)),q=c.find(c=>libre_(...c,r))||casesPres(x,y,n+40).find(c=>relie(x,y,...c)&&libre_(...c,r))||c[0]||[x,y];pris.push([q[0],q[1],r]);res[i]=[u,q[0],q[1],ang]}
 return res}
/* all arrive together: pace follows the slowest, adjusted to the distance to cover */
function lancer(us,k,x,y,F,file,ang){const q=placer(us,x,y,F,ang),vm=Math.min(...us.map(u=>vU(u.eq,u.type))),d=q.map(([u,X,Y])=>Math.hypot(X-u.x,Y-u.y)),m=d.reduce((a,b)=>a+b,0)/d.length||1;
 q.forEach(([u,X,Y,g_],i)=>{const o={k,x:X,y:Y,f:1,ang:g_,vg:us.length>2?Math.min(vU(u.eq,u.type)*1.15,vm*borne(d[i]/m,.8,1.4)):0};if(u.eq)ordre(u,o);else donner(u,o,file)});return q}

