/* ---------- Formations ---------- */
let FORM='ligne',FORMS={ligne:'Tight line',epaisse:'Deep line',espace:'Scattered',flancs:'Flanks'};
const RG={cav:0,inf:1,pique:1,arc:2,vill:2,moine:3,siege:3},ecart=t=>U[t].engin?1.3:U[t].monte?.86:.62;
/* places each unit: melee in front, shooters behind, engines and Monks at the back, facing the direction of travel */
function placer(us,x,y,F=FORM,ang){const n=us.length;let cx=0,cy=0;for(const u of us){cx+=u.x/n;cy+=u.y/n}if(ang===undefined)ang=Math.hypot(x-cx,y-cy)>.8?Math.atan2(y-cy,x-cx):us[0].dir||0;
 const a=Math.cos(ang),b=Math.sin(ang),lat=u=>-(u.x-cx)*b+(u.y-cy)*a,out=[],ec=F==='espace'?2.3:1;
 const bloc=(l,dec,larg)=>{let av=0;const o=[];for(let r=0;r<4;r++){const g_=l.filter(u=>RG[U[u.type].cl]===r);if(!g_.length)continue;const p=Math.max(...g_.map(u=>ecart(u.type)))*ec,m=Math.max(2,Math.floor(larg*ec/p));
   for(let i=0;i<g_.length;i+=m){const k=g_.slice(i,i+m).sort((u,v)=>lat(u)-lat(v));k.forEach((u,j)=>o.push([u,av,dec+(j-(k.length-1)/2)*p]));av+=p}}for(const q of o){q[1]-=av/2;out.push(q)}};
 if(F==='carre'){const p=Math.max(...us.map(u=>Math.min(1.05,ecart(u.type)))),m=Math.ceil(Math.sqrt(n)),sl=[];for(let i=0;i<m;i++)for(let j=0;j<m;j++)sl.push([(i-(m-1)/2)*p,(j-(m-1)/2)*p]);sl.sort((p,q)=>Math.max(Math.abs(q[0]),Math.abs(q[1]))-Math.max(Math.abs(p[0]),Math.abs(p[1])));sl.splice(0,m*m-n);
  const re=us.slice().sort((u,v)=>RG[U[u.type].cl]-RG[U[v.type].cl]);for(const q of sl){const r=RG[U[re[0].type].cl];let k=0,md=1e9;for(let i=0;i<re.length&&RG[U[re[i].type].cl]===r;i++){const u=re[i],d=Math.hypot(lat(u)-q[1],-((u.x-cx)*a+(u.y-cy)*b)-q[0]);if(d<md){md=d;k=i}}out.push([re.splice(k,1)[0],...q])}}
 else{const L=borne(Math.sqrt(us.reduce((s,u)=>s+ecart(u.type)**2,0))*(F==='epaisse'?.95:1.75),2,13);if(F==='flancs'&&n>3){const l=us.slice().sort((u,v)=>RG[U[u.type].cl]-RG[U[v.type].cl]||lat(u)-lat(v)),g1=[],g2=[];l.forEach((u,i)=>{const same=l.filter(v=>U[v.type].cl===U[u.type].cl),k=same.indexOf(u);(k<same.length/2?g1:g2).push(u)});bloc(g1,-L*.36-2.6,L*.72);bloc(g2,L*.36+2.6,L*.72)}else bloc(us,0,L)}
 const pris=new Set();return out.map(([u,p,l])=>{let X=x-a*p-b*l,Y=y-b*p+a*l;if(!dans(Math.floor(X),Math.floor(Y))||!passable(X|0,Y|0)||S.T[I(X|0,Y|0)]===1||!relie(x,y,X,Y)){const c=casesPres(borne(X,1,N-2),borne(Y,1,N-2),14).filter(c=>relie(x,y,...c)),q=c.find(c=>!pris.has(c+''))||c[0]||casesPres(x,y,1)[0]||[x,y];pris.add(q+'');[X,Y]=q}return[u,X,Y,ang]})}
/* all arrive together: pace follows the slowest, adjusted to the distance to cover */
function lancer(us,k,x,y,F,file,ang){const q=placer(us,x,y,F,ang),vm=Math.min(...us.map(u=>vU(u.eq,u.type))),d=q.map(([u,X,Y])=>Math.hypot(X-u.x,Y-u.y)),m=d.reduce((a,b)=>a+b,0)/d.length||1;
 q.forEach(([u,X,Y,g_],i)=>{const o={k,x:X,y:Y,f:1,ang:g_,vg:us.length>2?Math.min(vU(u.eq,u.type)*1.15,vm*borne(d[i]/m,.8,1.4)):0};if(u.eq)ordre(u,o);else donner(u,o,file)});return q}

