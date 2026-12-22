/* ---------- Simulation ---------- */
const pop=eq=>S.ents.reduce((n,e)=>n+(e.eq!==eq?0:e.u?1:e.file.reduce((k,f)=>k+(f.tec?0:1),garni(e))),0);
const popMax=eq=>Math.min(PMAX,S.ents.reduce((n,e)=>n+(e.eq===eq&&e.b&&e.prog>=1?(B[e.type].pop||0)+(e.type==='case_'?2*tq(eq,'etage')+3*tq(eq,'immeuble'):0):0),0));
const prixU=(eq,t)=>{const c=U[t].c;return t==='moine'&&tq(eq,'christ')?{...c,or:Math.round(c.or*.75)}:c};
const peut=(eq,c)=>Object.keys(c).every(k=>S.r[eq][k]>=c[k]);
const payer=(eq,c,s=1)=>{for(const k in c)S.r[eq][k]-=c[k]*s};
const coutF=f=>f.tec?TECH[f.tec].c:prixU(f.eq||0,f.type),dureeF=(f,q=f.eq||0)=>f.tec?TECH[f.tec].t*(TECH[f.tec].agev?1:(tq(q,'imprimerie')?.7:1)*(tq(q,'judaisme')?.8:1)*(tq(q,'protest')?.9:1)):U[f.type].t*(f.type==='batisseur'?tq(q,'humanisme')?.7:1:U[f.type].arme&&tq(q,'levee')?.65:1)*(tq(q,'repub')&&/^(inf|pique|arc)$/.test(U[f.type].cl)?.75:1),nomF=f=>f.tec?TECH[f.tec].nom:U[f.type].nom;
const manqueRes=(eq,c)=>'Missing: '+Object.keys(c).filter(k=>S.r[eq][k]<c[k]).map(k=>RES[k].toLowerCase()).join(', ');
function former(b,type){const d=U[type],j=!b.eq,m=manque(b.eq,d);if(m){if(j)dire(d.nom+' '+m);return false}
 const cu=prixU(b.eq,type);if(!peut(b.eq,cu)){if(j)dire(manqueRes(0,cu));return false}
 if(pop(b.eq)>=popMax(b.eq)){if(j)dire('You need to build Houses');return false}
 if(b.file.length>=15)return false;payer(b.eq,cu);b.file.push({type,t:0});return true}
function rechercher(b,id){const T=TECH[id],j=!b.eq,m=manque(b.eq,T);if(S.tec[b.eq][id]||T.choix)return false;if(T.rel&&relig(b.eq)){if(j)dire('Your people have already chosen their religion: '+TECH[relig(b.eq)].nom);return false}if(m){if(j)dire(T.nom+' '+m);return false}
 if(!peut(b.eq,T.c)){if(j)dire(manqueRes(0,T.c));return false}
 if(b.file.length>=15)return false;payer(b.eq,T.c);S.tec[b.eq][id]=2;b.file.push({tec:id,t:0});return true}
function annuler(b,i){const f=b.file[i];if(!f)return;b.file.splice(i,1);payer(b.eq,coutF(f),-1);if(f.tec)delete S.tec[b.eq][f.tec]}
function acquis(eq,id){const T=TECH[id];S.tec[eq][id]=1;if(T.agev){S.age[eq]=T.agev;choixAge(eq,T.agev)}
 for(const e of S.ents)if(e.eq===eq){const m=pvMax(eq,e.type);if(m!==e.max){if(e.u||e.prog>=1)e.pv+=m-e.max;e.max=m}}
 if(!eq){dire(T.agev?'Your people enter '+DANS[T.agev]+' !':T.nom+' : '+T.d);jouer(T.agev?'age':'techno')}else if(T.agev)dire('The Okhran enter '+DANS[T.agev]+'.')}
let NCH=0;
