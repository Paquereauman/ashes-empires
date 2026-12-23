/* ---------- Sounds and music ---------- */
let ac_,SM,SE,VOIX=0,CHAUD=0,MU=null,muT=0,muS=0;const REG={m:.45,e:.8},SB={},SD={},DER={},AMB={};let SONS={},MUSQ={},VSD=0,VNE_T='';
try{Object.assign(REG,JSON.parse(localStorage.getItem('argile-son')||'{}'))}catch(_){}
const DEL={prie:2.3,ours:1.2,cata:.15,treb:.2,bloc:.1,chair:.09,fimp:.09,epee:.08,lance:.1,arc:.05,fronde:.07,choc:.1,marteau:.09,bois:.09,pierre:.09,cuivre:.09,champ:.16,baie:.2,viande:.25,mort:.12,ecroule:.25,vsel:.5,ordre:.7,poule:4,mouton:3,vache:9,cochon:7,bloc:.1,cheval:.8,erreur:.4,s_:.15,vage:8,valerte:10,vfuite:6,vne:1.2,vrep:.7,vferme:.7,vbois:.7,vmine:.7,vgarde:.7,vsuit:.7,vvict:5,vdef:5,vne_vil:1.2,vne_inf:1.2,vne_arc:1.2,vne_cav:1.2,vne_moi:1.2,vne_sie:1.2,vne_ecl:1.2},
 FORT={marteau:.55,bois:.6,pierre:.5,cuivre:.5,champ:.45,baie:.45,viande:.5,arc:.5,fronde:.5,fimp:.4,chair:.5,epee:.6,lance:.55,choc:.6,cor:.8,vsel:.75,mouton:.45,poule:.35,vache:.35,cochon:.35,porteo:.6,portef:.6,formef:.6,formec:.6,formev:.6,formem:.6};
function reveille(){if(!ac_)try{ac_=new AudioContext();SM=ac_.createGain();SE=ac_.createDynamicsCompressor();SE.threshold.value=-16;SE.ratio.value=5;SM.connect(SE).connect(ac_.destination);regle()}catch(_){ac_=null}if(ac_&&ac_.state==='suspended')ac_.resume();if(MU&&MU.paused&&!muet)MU.play().catch(()=>{})}
function regle(){if(ac_)SM.gain.setTargetAtTime(muet?0:REG.e,ac_.currentTime,.05);if(MU){if(muet)MU.pause();else MU.play().catch(()=>{})}try{localStorage.setItem('argile-son',JSON.stringify(REG))}catch(_){}}
/* place on screen: volume and side; nothing if out of view */
function lieuS(e){if(!e)return[1,0];if(e.vif!==undefined&&!visible(e))return null;const[X,Y]=ecranPos(...(e.b?centre(e):[e.x,e.y])),x=(X/W-.5)*2,y=(Y/(H-HB)-.5)*2,d=Math.max(Math.abs(x),Math.abs(y));if(d>1.35)return null;return[(d<.8?1:borne((1.35-d)/.55,0,1))*borne(.45+cam.z*.5,.5,1),borne(x*.7,-.8,.8)]}
function decode(k,i){const c=k+i,v=VSD;return SB[c]||(SB[c]=ac_.decodeAudioData(oct(SONS[k][i]).buffer).then(b=>{if(v!==VSD){delete SB[c];return null}SD[c]=b;return b}).catch(()=>{if(v===VSD)SD[c]=null;else delete SB[c];return null}))}
function jouer(k,e,v=1,clef=k){
 if(k==='chair'&&e&&e.u&&e.eq===0&&e.type==='batisseur')jouer(voixDe('vfuite',e),e,.85,'vfuite');
 else if(k==='chair'&&e&&e.bete){const u=(typeof S!=='undefined'&&S&&S.ents||[]).find(x=>x.u&&x.eq===0&&x.type==='batisseur'&&x.vif&&Math.hypot(x.x-e.x,x.y-e.y)<1.2);if(u)jouer(voixDe('vfuite',u),u,.85,'vfuite')}
 else if(k==='cor')jouer(voixDe('valerte',null),null,.85,'valerte');
 else if(k==='age')jouer(voixDe('vage',null),null,.85,'vage');
 else if(/^form/.test(k)&&VNE_T){const t=VNE_T;VNE_T='';jouer(voixDe('vne',{type:t}),e,.8,'vne')}
 const l=SONS[k];if(!l||!l.length||!ac_||muet)return;const t=ac_.currentTime,d=DEL[clef]||DEL[String(clef).split('_')[0]]||.06;if(t-(DER[clef]||-9)<d||VOIX>26)return;const p=lieuS(e);if(!p||p[0]<=0)return;DER[clef]=t;
 const i=Math.random()*l.length|0,go=b=>{if(!b||ac_.currentTime-t>.3)return;const s=ac_.createBufferSource(),q=ac_.createGain(),n=ac_.createStereoPanner();s.buffer=b;s.playbackRate.value=clef==='vsel'||clef==='ordre'?1:.94+Math.random()*.12;q.gain.value=v*p[0]*(FORT[k]||.7);n.pan.value=p[1];s.connect(q).connect(n).connect(SM);VOIX++;s.onended=()=>VOIX--;s.start()};
 SD[k+i]!==undefined?go(SD[k+i]):decode(k,i).then(go)}
/* Church bell, made of a few harmonics */
function cloche(e,v=.16){if(!ac_||muet)return;const p=lieuS(e),t=ac_.currentTime;if(!p||t-(DER.cl||-9)<2)return;DER.cl=t;for(const[f,a,d]of[[1,1,2.6],[2,.6,1.9],[2.4,.45,1.5],[3,.3,1.1],[4.5,.18,.7],[.5,.5,3]]){const o=ac_.createOscillator(),q=ac_.createGain();o.frequency.value=392*f;q.gain.setValueAtTime(0,t);q.gain.linearRampToValueAtTime(v*a*p[0],t+.006);q.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(q).connect(SM);o.start();o.stop(t+d)}}
function son(f,d,v,e){if(muet||!ac_||(e&&!visible(e)))return;const o=ac_.createOscillator(),q=ac_.createGain();o.type='triangle';o.frequency.value=f;q.gain.setValueAtTime(v,ac_.currentTime);q.gain.exponentialRampToValueAtTime(.0001,ac_.currentTime+d);o.connect(q).connect(SM);o.start();o.stop(ac_.currentTime+d)}
const SBAT={univ:'library',eglise:'temple',foyer:'civ_center',case_:'house',grenier:'farmstead',moulin:'farmstead',cour:'barracks',forge:'forge',atelier:'forge',tour:'tower',chateau:'fortress',temple:'temple',mur:'wall',porte:'gate',champ:'field'};
function voixDe(k,u){const t=typeof u==='string'?u:u&&u.type,d=U[t],g=!d?'':t==='eclaireur'?'ecl':t==='batisseur'?'vil':d.engin?'sie':d.foi?'moi':d.monte?'cav':d.pe?'arc':'inf';return g&&SONS[k+'_'+g]&&SONS[k+'_'+g].length?k+'_'+g:k}
function sonSel(){const c=sel[0];if(!c||c.eq)return;if(c.b)return c.type==='eglise'&&c.prog>=1?(cloche(null,.09),jouer('s_eglise',null,1.2,'s_')):jouer(c.prog<1?'marteau':'s_'+SBAT[c.type],null,c.type==='chateau'?1.5:c.type==='case_'||c.type==='case'?1.4:.9,'s_');if(U[c.type].engin)return voixSiege('vsel'),jouer('machine',null,.5,'machine');if(U[c.type].monte)jouer('cheval',null,.4);jouer(voixDe('vsel',c),null)}
/* sounds/effects/attaque.N.ogg: the Franks' battle cry; without it, the ordinary reply */
function sonOrdre(l,o){const u=l.find(u=>U[u.type]&&!U[u.type].engin);if(!u)return voixSiege(o==='attaque'||o==='assaut'?'vatt':'valler'),jouer('machine',null,.5,'machine');if(U[u.type].monte)jouer('cheval',null,.4);
 const vk=(k,f)=>{const v=voixDe(k,u);return SONS[v]&&SONS[v].length?v:f},base={attaque:u.type==='moine'?'vsoin':CRI(),assaut:CRI(),batir:'vbatir',recolte:'vrec',chasse:'vchasse',garnir:'vabri'}[o];
 const k=o==='reparer'?vk('vrep',vk('vbatir','vbatir')):o==='ferme'?vk('vferme',vk('vrec','vrec')):o==='bois'?vk('vbois',vk('vrec','vrec')):o==='mine'?vk('vmine',vk('vrec','vrec')):base||'valler';
 jouer(voixDe(k,u),null,.75,'ordre')}
const CRI=()=>SONS.attaque&&SONS.attaque.length&&!ENREG.estRemplace('vatt')?'attaque':'vatt';
/* siege engines: the noise of the machine, and the crew's voice when somebody recorded one */
const voixSiege=k=>{if(SONS[k+'_sie']&&SONS[k+'_sie'].length)jouer(k+'_sie',null,.75,k==='vsel'?'vsel':'ordre')};
const sonRec={bois:'bois',pierre:'pierre',cuivre:'cuivre',baie:'baie',viande:'viande'};
/* one tool strike per gesture: when the gesture's phase passes the hit point */
function geste(u,k){if(!ac_||muet)return;const p=u.tp;if(u.tq<.45&&p>=.45)jouer(k,u);u.tq=p}
/* music: calm in peacetime, tense when fighting */
let MCH=null,MNO=-1;const BLOB={};
function musique(ch){MCH=ch;const l=MUSQ[ch];if(!l){if(MU){MU.pause();MU=null}return}let i;do i=Math.random()*l.length|0;while(l.length>1&&i===MNO);MNO=i;const k=ch+i;if(MU)MU.pause();MU=new Audio(BLOB[k]||(BLOB[k]=URL.createObjectURL(new Blob([oct(l[i])],{type:'audio/ogg'}))));MU.volume=0;muS=0;MU.onended=()=>{MU=null;muT=ch==='paix'?9:1;if(ch==='victoire')MCH='fin'};if(!muet)MU.play().catch(()=>{})}
function boucleAmb(k,v){let a=AMB[k];if(!a){if(v<.02||!SONS[k])return;a=AMB[k]={v:0};decode(k,0).then(b=>{if(!b)return;const s=ac_.createBufferSource();a.g=ac_.createGain();a.g.gain.value=0;s.buffer=b;s.loop=true;s.connect(a.g).connect(SM);s.start(0,Math.random()*b.duration)})}if(a.g&&Math.abs(a.v-v)>.004){a.v=v;a.g.gain.setTargetAtTime(v,ac_.currentTime,.6)}}
let tA=0,tM=0;function majSon(t,dt){if(!ac_)return;CHAUD=Math.max(0,CHAUD-dt*(S&&!pause?1.3:0));
 if(MU){muS=borne(muS+dt/(MCH!==voulue()?-1.6:2.4),0,1);MU.volume=borne(muS*REG.m,0,1);if(MCH!==voulue()&&muS<=0){MU.pause();MU=null;muT=.3}}else if(MCH!=='fin'||voulue()!=='victoire'){muT-=dt;if(muT<=0&&!muet&&voulue())musique(voulue())}
 if(muet||!S)return;if(t-tM>850){tM=t;if(!pause)for(const b of S.ents)if(b.type==='forge'&&b.fu>.4&&visible(b))jouer('marteau',b,.7,'forge')}
 if(t-tA<450)return;tA=t;const a=borne((cam.x/32+cam.y/16)/2,1,N-2),b=borne((cam.y/16-cam.x/32)/2,1,N-2),R=9/cam.z;let eau=0,n=0;for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const x=a+i*R/2|0,y=b+j*R/2|0;if(!dans(x,y))continue;n++;if(S.T[I(x,y)]===1||S.T[I(x,y)]===2)eau++}
 const pr=(f,r)=>{let m=0;for(const e of S.ents)if(e.b&&e.prog>=1&&f(e)&&S.vu[I(e.x,e.y)]===2)m=Math.max(m,1-Math.hypot(e.x-a,e.y-b)/r);return m},z=S.fin||pause?0:borne(.35+cam.z*.5,.4,1),calme=CHAUD>6?.35:1;
 boucleAmb('riviere',z*.34*Math.min(1,eau/(n||1)*3));boucleAmb('oiseaux',z*.16*calme*(1-eau/(n||1)*.6));boucleAmb('feu',z*.3*Math.max(pr(e=>e.type==='foyer'||e.type==='forge'||e.type==='tour',9),0));boucleAmb('ferme',z*.2*calme*Math.max(pr(e=>e.type==='moulin'||e.type==='grenier',11),0));
 if(z&&calme===1&&Math.random()<.12){const m=S.betes.filter(e=>e.vif&&e.type==='mouton'&&visible(e));if(m.length)jouer('mouton',m[Math.random()*m.length|0]);const f=S.ents.find(e=>e.b&&!e.eq&&e.prog>=1&&(e.type==='moulin'||e.type==='foyer')&&visible(e));if(f)jouer(Math.random()<.6?'poule':Math.random()<.5?'vache':'cochon',f)}}
const voulue=()=>S&&S.fin?S.fin==='victoire'?'victoire':'':CHAUD>9||MCH==='guerre'&&CHAUD>.5?'guerre':'paix';
addEventListener('pointerdown',reveille,true);addEventListener('keydown',reveille,true);
document.addEventListener('visibilitychange',()=>{if(!ac_)return;if(document.hidden){ac_.suspend();if(MU)MU.pause()}else reveille()});
function reglSon(){const p=$('sonp');p.style.display=p.style.display==='block'?'none':'block'}
function coupe(){muet=!muet;$('sonb').classList.toggle('non',muet);dire(muet?'Sound off':'Sound on');regle()}
const monde=(x,y)=>{const a=(x-W/2)/cam.z+cam.x,b=(y-(H-HB)/2)/cam.z+cam.y;return versSol(a,b)};
let ORI=0,trace=null;
/* our own building, site or field on this tile */
const mienB=(x,y)=>{const b=dans(x,y)&&S.bloc[I(x,y)];return b&&(b.b||b.champ)&&b.eq===0?1:0};
/* 0 = stands alone, up to 1.6 = wall to wall and lined up with a neighbour */
function colle(X,Y,w,h){let m=0;for(const[n,f]of[[w,i=>mienB(X+i,Y-1)],[w,i=>mienB(X+i,Y+h)],[h,i=>mienB(X-1,Y+i)],[h,i=>mienB(X+w,Y+i)]]){let k=0;for(let i=0;i<n;i++)k+=f(i);if(k)m=Math.max(m,.9+.7*k/n)}return m}
/* the building snaps against its neighbours, or to the nearest free spot; Alt places freely */
function aimante(x,y,w,h){const bx=Math.round(x-w/2),by=Math.round(y-h/2),ok=posable(bx,by);if(touches.Alt||ok&&colle(bx,by,w,h))return[bx,by];
 const d=(X,Y)=>Math.hypot(X+w/2-x,Y+h/2-y),l=[];
 /* free tile: slide by one tile only when that closes a one-tile gap */
 if(ok){for(const[i,j]of[[1,0],[-1,0],[0,1],[0,-1]])if(colle(bx+i,by+j,w,h)&&posable(bx+i,by+j))l.push([d(bx+i,by+j),bx+i,by+j]);l.sort((a,b)=>a[0]-b[0]);return l.length?[l[0][1],l[0][2]]:[bx,by]}
 for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++)if(d(bx+i,by+j)<=(place==='champ'?4.2:3.4))l.push([d(bx+i,by+j)-.3*(colle(bx+i,by+j,w,h)>0),bx+i,by+j]);
 l.sort((a,b)=>a[0]-b[0]);for(const[,X,Y]of l)if(posable(X,Y))return[X,Y];return[bx,by]}
const casePlace=()=>{const[x,y]=monde(souris.x,souris.y);if(place==='porte'){const X=Math.floor(x),Y=Math.floor(y),b=dans(X,Y)&&S.bloc[I(X,Y)];if(b&&b.type==='mur')ORI=lie(X,Y-1)+lie(X,Y+1)>lie(X-1,Y)+lie(X+1,Y)?1:0}const[w,h]=emp(place,ORI);return place==='porte'?[Math.round(x-w/2),Math.round(y-h/2)]:aimante(x,y,w,h)};
/* L-shaped path: the long side first */
function traceMur(){const[x,y]=monde(souris.x,souris.y),b=[borne(Math.floor(x),0,N-1),borne(Math.floor(y),0,N-1)],a=trace||b,l=[],dx=Math.sign(b[0]-a[0]),dy=Math.sign(b[1]-a[1]),h=Math.abs(b[0]-a[0])>=Math.abs(b[1]-a[1]);let[p,q]=a;l.push([p,q]);const X=()=>{while(p!==b[0])l.push([p+=dx,q])},Y=()=>{while(q!==b[1])l.push([p,q+=dy])};if(h){X();Y()}else{Y();X()}return l}
function poserMurs(suite){const l=traceMur();trace=null;const f=[];for(const[x,y]of l){const b=S.bloc[I(x,y)];if(b&&b.type==='mur'||!posable(x,y))continue;if(!peut(0,B.mur.c)){dire(manqueRes(0,B.mur.c));break}payer(0,B.mur.c);f.push(batir(0,'mur',x,y))}
 if(f.length){const v=sel.filter(u=>u.type==='batisseur');v.forEach((u,i)=>donner(u,{k:'batir',c:f[i*f.length/v.length|0]},enSerie));enSerie=suite;jouer('marteau')}else if(l.length===1)dire('Invalid location');if(!suite){place=null;menu=''}}
const posable=(x,y)=>{if(!libre(place,x,y,ORI))return false;const[w,h]=emp(place,ORI);for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(!S.vu[I(x+i,y+j)])return false;return!S.ents.some(e=>e.u&&e.vif&&e.eq===1&&e.x>=x&&e.x<x+w&&e.y>=y&&e.y<y+h)};
const ecranPos=(x,y)=>{const p=iso(x,y);return[(p[0]-cam.x)*cam.z+W/2,(p[1]-cam.y)*cam.z+(H-HB)/2]};
/* body on screen, where it is drawn: middle x, middle y, half width, half height (never too small to click when zoomed out) */
function corps(e){const[a,b]=ecranPos(e.vx===undefined?e.x:e.vx,e.vy===undefined?e.y:e.vy),z=cam.z*KU,t=e.u?e.type:0,h=t?HV[t]||(gros(t)?71:49):34,l=t?U[t].engin?30:gros(t)?21:12:18;return[a,b-h*z*.45,Math.max(l*z,9),Math.max(h*z*.55,12)]}
/* av: animals too. ordre: an order is being given, so our own units do not hide the tree, the building or the enemy behind them */
function sous(mx,my,av,ordre,marge=1.12){let m=null,md=marge;const vise=(e,k)=>{const[a,b,l,h]=corps(e),d=Math.hypot((mx-a)/l,(my-b)/h);if(d<marge&&d*k<md){md=d*k;m=e}},miens=ordre?sel.filter(u=>u.u&&!u.eq):[],soin=miens.length&&miens.every(u=>u.type==='moine');
 for(const e of S.ents)if(e.u&&montre(e)&&!(ordre&&!e.eq&&!(soin&&blesse(e))))vise(e,e.eq?1.15:1);if(m)return m;
 if(av){for(const e of S.betes)if(e.vif&&S.vu[I(e.x|0,e.y|0)]===2)vise(e,1);if(m)return m}
 const f=surImage(mx,my);if(f)return f;const[x,y]=monde(mx,my);if(x>=0&&y>=0&&dans(x|0,y|0)){const b=S.bloc[I(x|0,y|0)];if(b&&vuB(b))return b}
 for(const r of[4,8])for(let k=0;k<8;k++){const b=surImage(mx+Math.cos(k*.785)*r,my+Math.sin(k*.785)*r);if(b&&b.gis)return b}return null}
const vuB=b=>b.gis?S.vu[I(b.x,b.y)]&&(b.q>0||b.champ):montre(b);
/* picture of a tree, a mine, a bush or a building: [sprite, x, y, scale x, scale y] exactly as it is drawn */
function imageDe(n){if(n.gis){if(n.q<=0||n.champ||n.vis==='viande')return null;if(n.vis==='bois'){const[s,a,b,e]=arbre(n);return[s,a,b,e,e]}const[a,b]=iso(n.x+.5,n.y+.5),q=n.q/n.max;if(n.vis==='pierre'||n.vis==='cuivre')return[cleG(n),a,b,.72+.28*q,.72+.28*q];if(n.vis==='baie')return[SPR.baie_0,a,b,1+.3*q,1+.3*q];return[SPR[n.vis+'_'+borne(Math.ceil(q*4)-1,0,3)],a,b,1,1]}
 if(n.type==='champ'||n.prog<.7)return null;return[sprB(n),...iso(...centre(n)),1,n.type==='mur'||n.type==='porte'?HMUR:1]}
/* frontmost resource or building whose drawn pixels are under the mouse */
function surImage(mx,my){const a=(mx-W/2)/cam.z+cam.x,b=(my-(H-HB)/2)/cam.z+cam.y,[X,Y]=monde(mx,my).map(Math.floor),vu=new Set();let m=null,mp=-1;
 for(let k=-2;k<13;k++)for(let d=-3;d<4;d++){const x=X+k+Math.ceil(d/2),y=Y+k-Math.floor(d/2);if(!dans(x,y))continue;const n=S.bloc[I(x,y)];if(!n||vu.has(n))continue;vu.add(n);if(!vuB(n))continue;const c=centre(n),p=c[0]+c[1];if(p<=mp)continue;const q=imageDe(n);if(!q||!q[0]||!q[0].ma)continue;
  const[s,u,v,e,f]=q,i=Math.floor((a-u)/e-s.x),j=Math.floor((b-v)/f-s.y);if(i>=0&&j>=0&&i<s.mw&&j<s.mh&&s.ma[i+j*s.mw]>70){m=n;mp=p}}return m}
/* left click: clicking again on the same spot moves on to the next unit of the pile; a near miss on bare ground still catches the unit */
let CLIC={x:-99,y:-99,t:0,e:null};
function sousClic(mx,my){const t=performance.now(),c=sous(mx,my,1);if(!c){const u=sous(mx,my,1,0,1.45);if(u&&(u.u||u.bete&&!u.gis)){CLIC={x:mx,y:my,t,e:u};return u}}
 const meme=Math.hypot(mx-CLIC.x,my-CLIC.y)<5&&t-CLIC.t>380&&t-CLIC.t<4000;let r=c;
 if(c&&c.u&&meme&&CLIC.e&&CLIC.e.vif&&sel.length===1&&sel[0]===CLIC.e){const l=S.ents.filter(e=>{if(!e.u||!e.vif||!montre(e))return false;const[a,b,w,h]=corps(e);return Math.hypot((mx-a)/w,(my-b)/h)<1.12}).sort((a,b)=>a.id-b.id);if(l.length>1)r=l[(l.indexOf(CLIC.e)+1)%l.length]}
 CLIC={x:mx,y:my,t,e:r};return r}
/* what a right click does on this target: the cursor and the order both read it */
const rapporte=(u,c)=>u.type==='batisseur'&&u.porte&&u.porte.q>0&&c&&c.b&&!c.eq&&c.prog>=1&&c.pv>=c.max&&prend(c,u.porte.type);
const peutAbriter=c=>sel.some(u=>u.u&&!u.eq&&abrite(c,u));
/* file = Shift held: the order is added to the queue */
function donner(u,o,file){if(file&&!['rien','recolte','tenir','patrouille','explore'].includes(u.ordre.k))(u.qf=u.qf||[]).push(o);else{u.qf=null;ordre(u,o)}}
function ordonner(x,y,c,mode,file){const us=sel.filter(u=>u.u&&!u.eq),rouge=mode==='assaut'||c&&c.eq===1;
 if(!us.length){for(const b of sel)if(b.b&&!b.eq&&B[b.type].forme){b.ral={x,y,gis:c&&c.gis?c:null};son(300,.08,.04)}return}
 if(us.every(u=>u.type==='moine')){const r=reliqPres(x,y),d=c&&c.b&&!c.eq&&(c.type==='univ'||c.type==='eglise')&&us.filter(u=>u.rel);if(r||blesse(c)||d&&d.length){EQP=0;sonOrdre(us,'aller');S.ping={x,y,t:S.t,c:'#8ff0a8'};if(r){const u=us.slice().sort((a,b)=>Math.hypot(a.x-r.x,a.y-r.y)-Math.hypot(b.x-r.x,b.y-r.y)).find(u=>!u.rel);if(u)donner(u,{k:'relique',r},file)}else if(d&&d.length)d.forEach(u=>donner(u,{k:'relique',r:u.rel},file));else us.forEach(u=>u!==c&&donner(u,{k:'soigner',c},file));return}}
 EQP=0;sonOrdre(us,c&&c.eq===1?'attaque':mode==='assaut'?'assaut':us[0].type!=='batisseur'?'aller':c&&c.bete&&!c.gis?'chasse':c&&c.gis?(c.type==='bois'?'bois':c.type==='or'||c.type==='pier'?'mine':c.vis==='champ'?'ferme':'recolte'):c&&c.b?(c.prog<1?'batir':c.pv<c.max?'reparer':'aller'):'aller');S.ping={x,y,t:S.t,c:rouge?'#ff6b81':'#ffe9a8'};
 us.sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y));
 const ar=us.filter(u=>U[u.type].arme);
 if(ar.length&&ar.length===us.length&&!(c&&c.eq===1&&!c.bete)&&!(c&&c.bete&&!c.gis)&&mode!=='patrouille'){const q=casesPres(x,y,1)[0],l=q?lancer(us,mode==='assaut'?'assaut':'aller',...(passable(x|0,y|0)?[x,y]:q),FORM,file):[];S.pts={t:S.t,l};return}
 const cs=places(us,x,y);
 us.forEach((u,i)=>{const bt=u.type==='batisseur';
  if(c&&c.bete&&!c.gis&&!bt){if(u.type==='eclaireur')return donner(u,{k:'suivre',c},file);if(!U[u.type].engin&&!U[u.type].foi)return donner(u,{k:'chasse',c},file)}
  if(c&&c.eq===1&&!c.bete)donner(u,{k:'attaque',c},file);
  else if(c&&c.bete&&!c.gis&&bt)donner(u,{k:'chasse',c},file);
  else if(c&&c.gis&&bt&&!(c.champ&&c.eq))donner(u,{k:'recolte',n:i?gisPres(u,c.type,c.x,c.y,4)||c:c},file);
  else if(c&&c.b&&bt&&(c.prog<1||c.pv<c.max))donner(u,{k:'batir',c},file);
  else if(rapporte(u,c))donner(u,{k:'recolte',n:u.ordre.n||{type:u.porte.type,x:u.x|0,y:u.y|0,q:0},rentre:true,d:c},file);
  else{const p=cs[i];if(p)donner(u,mode==='patrouille'&&!bt?{k:'patrouille',x:p[0],y:p[1],x2:u.x,y2:u.y}:{k:mode==='assaut'&&!bt?'assaut':'aller',x:p[0],y:p[1]},file)}
  if(c&&c.gis)c.occ=(c.occ||0)+1})}
/* left click when an order is waiting for its target */
function cibler(mx,my,c,file){const m=modeA;if(!file)modeA=false;
 if(m==='ral')return ordonner(mx,my,c);
 if(m==='reparer'){if(c&&c.b&&!c.eq&&(c.prog<1||c.pv<c.max))return ordonner(mx,my,c,null,file);modeA=m;return dire('Pick a damaged building or one under construction')}
 if(m==='garnir'){const l=sel.filter(u=>u.u&&!u.eq&&abrite(c,u));if(!l.length){modeA=m;return dire('Pick your own Hearth, Watchtower or Castle')}sonOrdre(l,'garnir');return l.forEach(u=>donner(u,{k:'garnir',c},file))}
 if(m==='sol')return viserSol(mx,my,file);
 if(m==='suivre'){const l=sel.filter(u=>u.u&&!u.eq&&u!==c);if(!c||!(c.u||c.bete)||c.gis||!l.length){modeA=m;return dire('Pick a unit or an animal to follow')}jouer(SONS.vsuit&&SONS.vsuit.length?voixDe('vsuit',l[0]):voixDe('valler',l[0]),null,.75,'ordre');S.ping={x:c.x,y:c.y,t:S.t,c:'#ffe9a8'};return l.forEach(u=>donner(u,{k:'suivre',c},file))}
 if(m==='soigner'){const l=sel.filter(u=>u.type==='moine'&&!u.eq&&u!==c);if(!blesse(c)){modeA=m;return dire('Pick one of your wounded units')}if(l.length)sonOrdre(l,'attaque');S.ping={x:c.x,y:c.y,t:S.t,c:'#8ff0a8'};return l.forEach(u=>donner(u,{k:'soigner',c},file))}
 ordonner(mx,my,c&&c.eq===1?c:null,m,file)}
const jeteurs=()=>sel.filter(u=>u.u&&!u.eq&&(u.type==='trebuchet'||u.type==='onagre'));
function viserSol(x,y,file){const l=jeteurs();for(const u of l)donner(u,{k:'sol',x,y,f:1},file);if(l.length){son(200,.1,.06);S.ping={x,y,t:S.t,c:'#ff6b81'}}}
/* circles: range, dead zone, aimed point */
function dessCible(){const l=jeteurs();if(!l.length)return;const el=(x,y,r)=>{const[a,b]=iso(x,y);g.beginPath();g.ellipse(a,b,r*45.25,r*22.63,0,0,7)},m=modeA==='sol',vis=l.filter(u=>u.ordre.k==='sol');if(!m&&!vis.length)return;
 for(const u of(m?l:vis).slice(0,6)){const x=u.vx||u.x,y=u.vy||u.y;g.lineWidth=2;g.strokeStyle='#ffd98a99';g.setLineDash([9,8]);el(x,y,poU(0,u.type));g.stroke();if(U[u.type].min){g.strokeStyle='#ff6a5c99';el(x,y,U[u.type].min);g.stroke()}g.setLineDash([])}
 const z=(x,y,t,d)=>{const r=t==='trebuchet'?.95:1.75;g.fillStyle='rgba(220,50,35,.25)';g.strokeStyle='#ff5a45';g.lineWidth=2;el(x,y,r);g.fill();g.stroke();if(d){el(x,y,r*(1-S.t*.9%1));g.globalAlpha=.6;g.stroke();g.globalAlpha=1}const[a,b]=iso(x,y);g.beginPath();g.moveTo(a-9,b);g.lineTo(a+9,b);g.moveTo(a,b-6);g.lineTo(a,b+6);g.stroke()};
 for(const u of vis)z(u.ordre.x,u.ordre.y,u.type,1);if(m&&souris.dedans&&souris.y<H-HB)z(...monde(souris.x,souris.y),l[0].type)}
const memeType=c=>S.ents.filter(u=>{const p=ecranPos(...centre(u));return u.type===c.type&&!u.eq&&p[0]>0&&p[0]<W&&p[1]>0&&p[1]<H-HB});
let enSerie=false,camV=[0,0];
cv.onmousedown=e=>{if(!S||S.fin)return;
 const x=e.clientX,y=e.clientY;souris.x=x;souris.y=y;
 if(e.button===1){e.preventDefault();pan={x,y,x0:x,y0:y};camV=[0,0];return}
 let[mx,my]=monde(x,y);const dd=mx>=0&&my>=0&&mx<N&&my<N;
 if(e.button===2){if(glisse){glisse=null;return}if(!dd&&!place&&!modeA){mx=borne(mx,.5,N-.5);my=borne(my,.5,N-.5)}if(trace){trace=null;return}enSerie=false;if(place||modeA){place=null;modeA=false;return}{const c=!dd?null:sous(x,y,sel.some(u=>u.u&&!u.eq),1);if(e.altKey&&peutAbriter(c)){modeA='garnir';cibler(mx,my,c,e.shiftKey);modeA=false}else ordonner(mx,my,c,null,e.shiftKey)}return}
 if(place==='mur'){trace=null;trace=traceMur()[0];return}
 if(place){const[a,b]=casePlace();if(!posable(a,b))return jouer('erreur'),dire('Invalid location');const t=place;if(!peut(0,B[t].c)){place=null;enSerie=false;return dire(manqueRes(0,B[t].c))}payer(0,B[t].c);if(t==='porte')for(let i=0;i<4;i++){const m=S.bloc[ORI?I(a,b+i):I(a+i,b)];if(m&&m.type==='mur'){m.vif=false;S.r[0].pier+=5}}const n=batir(0,t,a,b,false,ORI);sel.filter(u=>u.type==='batisseur').forEach(u=>donner(u,{k:'batir',c:n},enSerie||e.shiftKey));enSerie=e.shiftKey||e.ctrlKey;jouer('marteau');if(!enSerie){place=null;menu=''}return}
 if(modeA){if(dd)cibler(mx,my,sous(x,y,modeA==='suivre',modeA!=='suivre'&&modeA!=='soigner'),e.shiftKey);return}
 glisse={x,y}};
/* new spoken lines: the type of a trained unit, and the stance or follow order that was just given to the player's units */
(()=>{const u0=unite;unite=function(eq,type,x,y){const r=u0(eq,type,x,y);if(eq===0)VNE_T=type;return r}})();
(()=>{const o0=ordre,vu=new WeakMap;ordre=function(u,o){const r=o0(u,o);if(u&&u.eq===0){if(o&&o.k==='suivre')jouer(voixDe('vsuit',u),u,.75,'vsuit');const a=u.att;if(a==='imm'&&vu.get(u)!=='imm')jouer(voixDe('vgarde',u),u,.75,'vgarde');vu.set(u,a)}return r}})();
