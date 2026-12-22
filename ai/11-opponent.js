/* ---------- AI ---------- */
function penser(){const m=S.ents.filter(e=>e.eq===1&&e.vif),f=m.find(e=>e.type==='foyer');if(!f)return;EQP=1;
 const D=S.diff,ou=m.filter(e=>e.type==='batisseur'),ar=m.filter(e=>e.u&&U[e.type].arme),bt=t=>m.filter(e=>e.type===t),pret=t=>bt(t).filter(b=>b.prog>=1),r=S.r[1],chant=m.filter(e=>e.b&&e.prog<1);
 const but=[13,20,27][D],p=pop(1),pm=popMax(1),age=S.age[1];
 if(ou.length+f.file.filter(q=>!q.tec).length<but&&f.file.length<2&&p<pm&&!(f.file[0]&&f.file[0].tec))former(f,'batisseur');
 /* age advance: saving starts as soon as the economy and defense keep up */
 const suiv=age===0?'bronze':age===1?'fer':age===2&&ou.length>=12?'indus':null,vise=suiv&&!S.tec[1][suiv]&&ou.length>=[8,9,10][D]&&S.t>[260,170,120][D]*(age+1)&&ar.length>=3+age*5;
 if(vise&&!f.file.length)rechercher(f,suiv);
 const garde={...(vise&&!S.tec[1][suiv]?TECH[suiv].c:{})},reste=(c,k=1)=>Object.keys(c).every(q=>r[q]-(garde[q]||0)*k>=c[q]);
 const cpt={nour:0,bois:0,or:0,pier:0};if(ou.length>=9){const b=S.betes.find(b=>b.vif&&b.type==='sanglier'&&Math.hypot(b.x-f.x-2,b.y-f.y-2)<20);if(b&&!ou.some(u=>u.ordre.k==='chasse'&&u.ordre.c===b)&&relie(f.x-.5,f.y-.5,b.x,b.y))ou.filter(u=>u.ordre.k==='recolte'&&u.pv>25).sort((p,q)=>Math.hypot(p.x-b.x,p.y-b.y)-Math.hypot(q.x-b.x,q.y-b.y)).slice(0,4).forEach(u=>ordre(u,{k:'chasse',c:b}))}
  for(const u of ou)if(u.ordre.k==='recolte')cpt[u.ordre.n.type]++;else if(u.ordre.k==='chasse')cpt.nour++;
 const poids={nour:.42,bois:.3,or:S.t>90?.2:.08,pier:age>0||S.t>220?.12:.02};
 for(const u of ou)if(u.ordre.k==='rien'){const ts=Object.keys(poids).sort((a,b)=>cpt[a]/poids[a]-cpt[b]/poids[b]);for(const t of ts){const v=t==='nour'&&betePres(u,f.x+2,f.y+2,15);if(v){ordre(u,{k:'chasse',c:v});cpt.nour++;break}const n=gisPres(u,t,f.x+2,f.y+2,S.map?27:36);if(n){ordre(u,{k:'recolte',n});cpt[t]++;break}}}
 /* rebalancing: one Villager at a time */
 {const n=ou.length||1,ec=k=>cpt[k]/n-poids[k],tri=Object.keys(cpt).sort((a,b)=>ec(a)-ec(b)),peu=tri[0],trop=tri[3];
  if(ec(trop)>.15){const u=ou.find(u=>u.ordre.k==='recolte'&&u.ordre.n.type===trop&&!u.porte),g=u&&gisPres(u,peu,f.x+2,f.y+2,36);if(g)ordre(u,{k:'recolte',n:g})}}
 const poser=t=>{if(!peut(1,B[t].c)||manque(1,B[t])||!ou.length)return false;let es=0;for(let e=0;e<110&&es<6;e++){let s=B[t].s,a=rnd()*6.28,q=(t==='champ'?4.4:5.5)+rnd()*(4+e/12),x=Math.round(f.x+2-s/2+Math.cos(a)*q),y=Math.round(f.y+2-s/2+Math.sin(a)*q),pc=t==='champ'&&!e&&placeChamp(1,f.x+2,f.y+2,12);if(pc){x=pc[0];y=pc[1]}let ok=libre(t,x,y);
   for(let j=-1;ok&&j<=s;j++)for(let i=-1;i<=s;i++)if(!dans(x+i,y+j)||S.bloc[I(x+i,y+j)])ok=false;
   if(ok){es++;const ac=chemin(f.x+1.5,f.y+4.5,{x0:x,y0:y,x1:x+s,y1:y+s},.8);if(!ac.ok||ac.p.length>32)continue;payer(1,B[t].c);const b=batir(1,t,x,y);ou.slice().sort((u,v)=>dist(u.x,u.y,rect(b))-dist(v.x,v.y,rect(b))).slice(0,t==='chateau'?4:2).forEach(u=>ordre(u,{k:'batir',c:b}));return true}}return false};
 for(const b of chant)if(!ou.some(u=>u.ordre.c===b)&&ou[0])ordre(ou[0],{k:'batir',c:b});
 if(chant.length<2){const n=t=>bt(t).length,nc=n('cour'),champs=S.gis.filter(g=>g.champ&&g.eq===1).length,pres=S.gis.filter(g=>g.type==='nour'&&!g.champ&&g.q>0&&Math.hypot(g.x-f.x-2,g.y-f.y-2)<14).length;
  const early=(a,b,c)=>S.t>[a,b,c][D],barn=()=>{const g=gisPres({eq:1},'bois',f.x+2,f.y+2,30);if(!g||dist(g.x,g.y,rect(f))<=8)return false;for(let k=0;k<20;k++){const x=g.x+(rnd()*8-4|0),y=g.y+(rnd()*8-4|0);if(libre('grenier',x,y)&&relie(f.x+1,f.y+4.5,x-1,y-1)){payer(1,B.grenier.c);const b=batir(1,'grenier',x,y);if(ou[0])ordre(ou[0],{k:'batir',c:b});return true}}return false};
  /* priorities: the first building that can really be placed is started; an unaffordable one is saved for, 25 s at most */
  const plan=[[pm-p<5&&pm<PMAX&&!chant.some(b=>b.type==='case_'),'case_'],[!nc&&early(40,30,20),'cour'],[!n('champ')&&champs<(pres<7?[9,18,27][D]:Math.min([9,18,27][D],(S.t-[330,240,170][D])/[45,30,20][D]))&&early(80,60,45),'champ'],[!n('forge')&&early(240,160,110),'forge'],
   [nc&&!n('moulin')&&n('champ')+champs>0&&early(360,240,170),'moulin'],[nc<[1,2,3][D]&&early(300,240,170),'cour'],[age>=2&&!n('chateau'),'chateau'],[age>=1&&!n('tour'),'tour'],[age>=1&&!n('univ'),'univ'],[age>=1&&!n('atelier')&&D,'atelier'],[age>=1&&!n('eglise'),'eglise'],
   [!S.map&&pm>40&&n('grenier')<2,'grenier'],[age>=1&&n('tour')<[1,2,4][D]&&r.pier>250,'tour']];
  let first=true;
  for(const[ok,t]of plan){if(!ok||manque(1,B[t])||S.t<((S.ia.ko||{})[t]||0))continue;
   if(!peut(1,B[t].c)){if(!first)continue;first=false;const q=S.ia.res&&S.ia.res.t===t?S.ia.res:(S.ia.res={t,d:S.t});if(S.t-q.d<25){for(const k in B[t].c)garde[k]=(garde[k]||0)+B[t].c[k];break}(S.ia.ko=S.ia.ko||{})[t]=S.t+60;S.ia.res=null;first=true;continue}
   first=false;if(t==='grenier'?barn():poser(t)){S.ia.res=null;break}}}
 /* composition: match what the player fields */
 const toi={inf:0,pique:0,arc:0,cav:0,siege:0,moine:0};let tot=1;for(const e of S.ents)if(e.u&&!e.eq&&U[e.type].arme){toi[U[e.type].cl]++;tot++}
 const max=[16,30,50][D],P={fantassin:2+4*toi.pique/tot,piquier:1+9*toi.cav/tot,archer:2+4*(toi.inf+toi.pique)/tot,frondeur:.4+7*toi.arc/tot,buffle:.7+3*(toi.arc+3*toi.siege)/tot,chevalier:age>=1?2.5*(1-toi.pique/tot):0};
 if(ou.length>=7||S.t>180)for(const c of pret('cour'))if(c.file.length<2&&ar.length<max){let s=0;for(const k in P)s+=P[k];let q=rnd()*s,t='fantassin';for(const k in P){q-=P[k];if(q<=0){t=k;break}}if(ar.length<4||reste(U[t].c,.8))former(c,t)}
 for(const c of pret('chateau'))if(!c.file.length&&ar.length<max&&reste(U.trebuchet.c))former(c,ar.filter(a=>a.type==='trebuchet').length<2?'trebuchet':'chevalier');
 for(const c of pret('atelier'))if(!c.file.length&&ar.filter(a=>U[a.type].engin).length<[1,2,4][D]&&reste(U.belier.c))former(c,rnd()<.45?'onagre':age>=2&&rnd()<.6?'trebuchet':'belier');
 for(const c of pret('eglise'))if(!c.file.length&&ar.filter(a=>a.type==='moine').length<[1,2,4][D]&&reste(U.moine.c))former(c,'moine');
 /* technologies with the surplus */
 if(S.t>[400,240,170][D])for(const id of['charrue','haches','cuir','pointes1','lames1','brouette','pics','balistique','lames2','pointes2','ecailles','marche','piques2','manteaux','meurtrieres','maconnerie','etriers','contrepoids','etage','guet','imprimerie','perspective','humanisme','romantisme','levee','comptes','agraire','lumieres','acier','vapeur','rail','ferveur','theologie','herbes','assolement','vitraux','donjon','rempart','immeuble']){const T=TECH[id];if(S.tec[1][id]||manque(1,T)||!Object.keys(T.c).every(q=>r[q]-(garde[q]||0)>=T.c[q]*1.3))continue;const b=pret(T.b).find(b=>!b.file.length);if(b){rechercher(b,id);break}}
 const intrus=S.ents.find(e=>e.eq===0&&e.type!=='mur'&&m.some(b=>b.b&&b.type!=='mur'&&dist(...centre(e),rect(b))<8)),[fx,fy]=centre(f);
 if(intrus)for(const a of ar)if(a.ordre.k==='rien'&&!a.cible&&!U[a.type].engin&&Math.hypot(a.x-fx,a.y-fy)<28){const[x,y]=centre(intrus);ordre(a,{k:'assaut',x,y})}
 const ph=S.t%120;
 if(S.t>S.ia.proch&&!S.crue&&(S.map||ph<85)){const dispo=ar.filter(a=>a.ordre.k==='rien'&&!a.cible),n=Math.min(3+S.ia.vague*2,[10,18,28][D]);
  if(dispo.length>=n){const cs=S.ents.filter(e=>e.eq===0&&e.b&&!['champ','mur','porte'].includes(e.type));const c=cs[rnd()*cs.length|0];if(c){const[x,y]=casesPres(...centre(c),1)[0]||centre(c);lancer(dispo,'assaut',x,y,'ligne');S.ia.vague++;S.ia.proch=S.t+[130,100,75][D]}}}
}

