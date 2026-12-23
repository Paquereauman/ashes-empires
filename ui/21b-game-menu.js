/* ---------- Game menu (Esc): resume, save, load, statistics, quit ----------
   A saved game is a copy of S and of the few globals that go with it, kept in this browser (IndexedDB). */
const PARTIE=(()=>{
const MAXS=12;let avant=false,note='';
/* deep copy without functions, images or canvases; shared references and loops are kept */
function copie(o){const vus=new Map,file=[],un=v=>{
  if(typeof v==='function'||typeof v==='symbol')return;
  if(v===null||typeof v!=='object')return v;
  if(vus.has(v))return vus.get(v);
  if(ArrayBuffer.isView(v)){const c=v.slice();vus.set(v,c);return c}
  const p=Object.getPrototypeOf(v),c=Array.isArray(v)?new Array(v.length):v instanceof Map?new Map:v instanceof Set?new Set:p===Object.prototype||p===null?{}:undefined;
  vus.set(v,c);if(c)file.push([v,c]);return c};
 const r=un(o);
 while(file.length){const[v,c]=file.pop();
  if(v instanceof Map)for(const[k,x]of v)c.set(un(k),un(x));else if(v instanceof Set)for(const x of v)c.add(un(x));
  else for(const k of Object.keys(v)){const x=un(v[k]);if(x!==undefined)c[k]=x}}
 return r}
const base=()=>new Promise((ok,non)=>{const r=indexedDB.open('ashes-saves',1);r.onupgradeneeded=()=>{r.result.createObjectStore('info',{keyPath:'id'});r.result.createObjectStore('game')};r.onsuccess=()=>ok(r.result);r.onerror=()=>non(r.error)});
async function acces(mode,f){const b=await base();try{return await new Promise((ok,non)=>{const t=b.transaction(['info','game'],mode),r=f(t.objectStore('info'),t.objectStore('game'));t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>non(t.error)})}finally{b.close()}}
const liste=async()=>(await acces('readonly',i=>i.getAll())).sort((a,b)=>b.id-a.id);
const duree=t=>`${t/60|0}:${String(t%60|0).padStart(2,'0')}`;
const etat=()=>copie({S,GRP,cam:{x:cam.x,y:cam.y,z:cam.z},VIT,SEXE,MORTS});
async function enregistrer(){if(!S||S.fin)return;
 if((await liste()).length>=MAXS)throw new Error(`${MAXS} games are already saved: delete one first.`);
 const g=etat(),i={id:Date.now(),v:VERSION,map:S.map,diff:S.diff,t:S.t,age:S.age[0],pop:pop(0)};
 await acces('readwrite',(a,b)=>{a.put(i);b.put(g,i.id)})}
function remettre(g){
 S=g.S;HT=S.h;MAP=S.map;EQP=0;MORTS=g.MORTS;GRP=g.GRP;VIT=g.VIT;SEXE[0]=g.SEXE[0];SEXE[1]=g.SEXE[1];
 sel=[];selRes=null;place=null;modeA=false;menu='';aide=false;pause=false;trace=null;sig='';
 peindreTerrain();vision();cam={...g.cam};$('ecran').style.display='none';fermeChoix()}
async function charger(id){const i=(await liste()).find(x=>x.id===id),g=await acces('readonly',(a,b)=>b.get(id));
 if(!i||!g)throw new Error('This saved game is gone.');if(i.v!==VERSION)throw new Error(`This game was saved with version ${i.v}: it cannot be opened in version ${VERSION}.`);
 remettre(g);dire('Game loaded.')}
const cadre_=(t,h)=>{const e=$('ecran');e.style.display='flex';e.innerHTML=`<div class="mpa" role="dialog" aria-label="${t}"><h2>${t}</h2>${h}<p class="mno" aria-live="polite">${esc(note)}</p></div>`;note='';const b=e.querySelector('button');if(b)b.focus({preventScroll:true})};
const btn=(a,t,x='')=>`<button data-m="${a}" ${x}>${t}</button>`;
function menuP(){cadre_('Game paused',`<nav>${btn('reprendre','Resume')}${btn('sauver','Save')}${btn('parties','Load')}${btn('stats','Statistics')}${btn('aide','Shortcuts')}${btn('sortir','Quit')}</nav>`)}
function ouvrir(){if(!S||S.fin||aide)return;avant=pause;aide=pause=true;menuP()}
function reprendre(){aide=false;pause=avant;$('ecran').style.display='none'}
async function parties(){let l;try{l=await liste()}catch(e){l=[];note='This browser does not allow saved games here.'}
 cadre_('Load a game',`${l.length?`<ul>${l.map(i=>`<li><span><b>${i.map?'Arena':'River'}, ${duree(i.t)}</b><small>${AGES[i.age]} · ${i.pop} inhabitants · ${['Peaceful','Balanced','Fearsome'][i.diff]} · ${new Date(i.id).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</small></span>${btn('ouvre','Load',`data-id="${i.id}"`)}${btn('jette','Delete',`data-id="${i.id}"`)}</li>`).join('')}</ul>`:'<p>No saved game yet.</p>'}<nav>${btn('retour','Back')}</nav>`)}
/* one point every 10 s of play, for the score curve */
function releveS(){if(!S||S.fin)return;const h=S.hist||(S.hist=[]);if(!h.length||S.t-h[h.length-1][0]>=10)h.push([S.t|0,score(0),score(1)])}
function courbe(){const h=S.hist||[];if(h.length<3)return'';const m=Math.max(...h.map(p=>Math.max(p[1],p[2])),1),T=h[h.length-1][0]||1,l=q=>h.map(p=>`${(p[0]/T*480).toFixed(1)},${(118-p[q]/m*110).toFixed(1)}`).join(' ');
 return`<svg viewBox="0 0 480 122" role="img" aria-label="Scores over time"><path d="M0 120H480" stroke="#d9b87855"/><polyline points="${l(2)}" stroke="${COUL[1]}"/><polyline points="${l(1)}" stroke="${COUL[0]}"/></svg>`}
function stats_(){const n=(q,f)=>S.ents.filter(e=>e.vif&&e.eq===q&&f(e)).length,L=[['Score',score(0),score(1)],['Age',AGES[S.age[0]],AGES[S.age[1]]],['Villagers',n(0,e=>e.type==='batisseur'),''],['Soldiers',n(0,e=>e.u&&e.type!=='batisseur'),''],['Buildings',n(0,e=>e.b&&e.type!=='mur'),''],['Units trained',S.stat.formes,''],['Losses',S.stat.perdus,S.stat.vaincus],['Resources gathered',Math.round(S.stat.recolte),'']];
 cadre_('Statistics',`<p>${S.map?'Arena':'River'}, ${duree(S.t)} of play</p>${courbe()}<table><tr><th></th><th style="color:${COUL[0]}">Franks</th><th style="color:${COUL[1]}">Okhran</th></tr>${L.map(([a,b,c])=>`<tr><td>${a}</td><td>${b}</td><td>${c===''?'unknown':c}</td></tr>`).join('')}</table><nav>${btn('retour','Back')}</nav>`)}
const retour=()=>S?menuP():titre();
const ACTM={reprendre,parties,stats:stats_,retour,
 aide(){aide=false;aider()},
 async sauver(b){b.disabled=true;try{await enregistrer();note='Game saved.'}catch(e){note='Not saved. '+(e.message||'This browser refused.')}if(aide)menuP()},
 sortir(){cadre_('Quit this game?',`<p>What you have not saved will be lost.</p><nav>${btn('retour','Back')}${btn('quitte','Quit without saving')}</nav>`)},
 quitte(){quitter()},
 async ouvre(b){b.disabled=true;try{await charger(+b.dataset.id)}catch(e){note=e.message;parties()}},
 async jette(b){if(b.dataset.sur){await acces('readwrite',(i,g)=>{i.delete(+b.dataset.id);g.delete(+b.dataset.id)});return parties()}b.dataset.sur=1;b.textContent='Really delete?'}};
$('ecran').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(b)ACTM[b.dataset.m](b)});
return{ouvrir,reprendre,parties,releveS,etat,remettre,enregistrer,charger,liste,echap(){const b=$('ecran').querySelector('[data-m=retour]');if(b)retour();else if($('ecran').querySelector('.mpa'))reprendre();else aider()}}})();
