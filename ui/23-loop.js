let AVA=0,FIGE=false;function adapte(dt){if(OPT.qual!=='auto'||dt>.09||document.hidden||FIGE)return;moy+=(dt*1000-moy)*.06;lent=moy>20?lent+dt:0;if(lent<1.6)return;lent=0;if(AVA&&moy>AVA*.94){ECH=Math.min(1,ECH+.15);FIGE=true}else if(ECH>.62){AVA=moy;ECH-=.15}else{FIGE=true;return}taille()}
/* the interface is only recomputed 12 times per second, or immediately if a choice changes */
const HU={t:0};function hudVite(t){if(t-HU.t<80&&HU.s===sel&&HU.n===sel.length&&HU.m===menu&&HU.a===modeA&&HU.p===place)return;HU.t=t;HU.s=sel;HU.n=sel.length;HU.m=menu;HU.a=modeA;HU.p=place;hud()}
function boucle(t){requestAnimationFrame(boucle);try{JOURNAL.image(t);image(t)}catch(e){JOURNAL.erreur(e,'image');g.setTransform(1,0,0,1,0,0);acc=0}}
function image(t){const dt=Math.min(.1,(t-der)/1000);der=t;
 if(S&&!S.fin){bougerCam(dt*OPT.def);cam.x=borne(cam.x,-N*32,N*32);cam.y=borne(cam.y,0,N*32);
  if(!pause){acc+=dt*VIT;while(acc>=1/30){for(const e of S.ents)if(e.u){e.lx=e.x;e.ly=e.y}for(const e of S.betes){e.lx=e.x;e.ly=e.y}pas(1/30);acc-=1/30}}}
 if(msgT>0&&(msgT-=dt)<=0)$('msg').textContent='';VDT=pause||!S||S.fin?0:dt*VIT;adapte(dt);rendu();majSon(t,dt);hudVite(t);majCurseur(t);portrait(t)}
window.JEU={get etat(){return S},get unites(){return S.ents.filter(e=>e.u)},get batiments(){return S.ents.filter(e=>e.b)},get ressources(){return S.r},demarrer:nouvelle,pas:s=>{for(let i=0;i<s*30;i++)pas(1/30)},get camera(){return cam},selection:l=>sel=l,ordre,ecranPos,lancer,carte:m=>MAP=m,batir,unite,chemin};
if(!GLR)attente('This browser does not have WebGL 2: open the game in an up-to-date Edge, Chrome or Firefox.');
else{attente('Loading…');charger(k=>attente('Loading… '+(k*100|0)+' %')).then(()=>{GLR.monter();icoSoldats();if(OPT.qual==='legere')appliquer();titre();der=performance.now();requestAnimationFrame(boucle)}).catch(e=>{console.error(e);JOURNAL.erreur(e,'chargement');attente('Loading failed:'+e.message)})}
