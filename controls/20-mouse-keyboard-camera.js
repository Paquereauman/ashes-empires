addEventListener('mousemove',e=>{souris.x=e.clientX;souris.y=e.clientY;souris.dedans=true;if(glisse&&Math.hypot(souris.x-glisse.x,souris.y-glisse.y)>6)glisse.large=true;if(pan){cam.x-=(e.clientX-pan.x)/cam.z;cam.y-=(e.clientY-pan.y)/cam.z;pan.x=e.clientX;pan.y=e.clientY;if(Math.hypot(pan.x-pan.x0,pan.y-pan.y0)>6)pan.gl=1}if(tireMini)surMini(e)});
addEventListener('mouseup',e=>{tireMini=false;if(trace&&!e.button&&S)return poserMurs(e.shiftKey||e.ctrlKey);if(e.button===1){if(pan&&!pan.gl&&S&&!S.fin&&jeteurs().length){const[x,y]=monde(e.clientX,e.clientY);if(x>=0&&y>=0&&x<N&&y<N){modeA=false;viserSol(x,y,e.shiftKey)}}pan=null}if(e.button||!glisse)return;const q=glisse;glisse=null;if(!S)return;const mien=sel.length&&sel.every(u=>u.u&&!u.eq);
 if(q.large){const r=cadre(q);if(!r.length)return;sel=e.shiftKey&&mien?[...new Set([...sel,...r])]:r;sonSel()}
 else{const c=sousClic(q.x,q.y);if(!e.shiftKey||c&&!c.gis)selRes=null;if(c&&c.bete&&!c.gis){sel=[];selRes=c;if(c.type==='mouton'||c.type==='ours')jouer(c.type)}else if(c&&!c.gis){if(e.ctrlKey&&!c.eq)sel=memeType(c);else if(e.shiftKey&&c.u&&!c.eq&&mien)sel=sel.includes(c)?sel.filter(u=>u!==c):[...sel,c];else sel=[c];sonSel()}else if(!e.shiftKey){sel=[];selRes=c||null;if(c){const k=c.type;jouer(k==='or'?'s_or':k==='pier'?'s_roc':k==='bois'?'s_arbre':'baie')}}}});
/* units caught by the selection box: touching the body is enough; soldiers first, Villagers only when alone */
function cadre(q){const a=Math.min(q.x,souris.x),b=Math.max(q.x,souris.x),c=Math.min(q.y,souris.y),d=Math.max(q.y,souris.y),l=S.ents.filter(u=>{if(!u.u||u.eq||!u.vif)return false;const[x,y,w,h]=corps(u);return x+w*.6>a&&x-w*.6<b&&y+h*.8>c&&y-h*.6<d}),w=l.filter(u=>U[u.type].arme);return w.length?w:l}
cv.ondblclick=e=>{if(!S||place||modeA)return;const c=sous(e.clientX,e.clientY);if(c&&!c.gis&&!c.bete&&!c.eq)sel=e.shiftKey?[...new Set([...sel.filter(u=>u.u&&!u.eq),...memeType(c)])]:memeType(c)};
addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('mouseleave',()=>souris.dedans=false);addEventListener('blur',()=>{glisse=null;trace=null;tireMini=false;touches={};souris.dedans=false;pan=null});
cv.addEventListener('wheel',e=>{e.preventDefault();if(place==='porte'){ORI=1-ORI;return}cam.zc=borne((cam.zc||cam.z)*Math.exp(-borne(e.deltaY,-120,120)*.0014),.34,2.2)},{passive:false});
/* scrolling: accelerates smoothly, faster if you keep at it, brakes without jolts */
let tenu=0;function bougerCam(dt){const M=22,b=souris.dedans&&!pan&&!tireMini,bord=(v,m)=>b?v<M?-(1-v/M*.7):v>m-M?1-(m-v)/M*.7:0:0;
 let x=(touches.ArrowRight?1:0)-(touches.ArrowLeft?1:0)||bord(souris.x,W-1),y=(touches.ArrowDown?1:0)-(touches.ArrowUp?1:0)||bord(souris.y,H-1);
 if(souris.y>H-HB&&souris.y<H-6&&!touches.ArrowDown&&y>0)y=0;
 const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}tenu=l?Math.min(1,tenu+dt*1.4):0;const v=(950+650*tenu)/cam.z,k=1-Math.exp(-(l?12:16)*dt);camV[0]+=(x*v-camV[0])*k;camV[1]+=(y*v-camV[1])*k;cam.x+=camV[0]*dt;cam.y+=camV[1]*dt;
 if(cam.zc&&cam.zc!==cam.z){const z=cam.z,q=souris.dedans&&souris.y<H-HB?[souris.x-W/2,souris.y-(H-HB)/2]:[0,0];cam.z+=(cam.zc-z)*(1-Math.exp(-14*dt));if(Math.abs(cam.zc-cam.z)<.002)cam.z=cam.zc;cam.x+=q[0]*(1/z-1/cam.z);cam.y+=q[1]*(1/z-1/cam.z)}}
let tireMini=false;const ptMini=e=>{const r=mini.getBoundingClientRect(),k=135/N/32;return[((e.clientX-r.left)*270/r.width-135)/k,(e.clientY-r.top)*135/r.height/k]};
function surMini(e){[cam.x,cam.y]=ptMini(e)}
mini.onmousedown=e=>{if(!S||S.fin)return;const[a,b]=ptMini(e),x=(a/32+b/16)/2,y=(b/16-a/32)/2,dd=x>=0&&y>=0&&x<N&&y<N;if(e.button===2){if(place||modeA){place=null;modeA=false}else if(dd)ordonner(x,y,null,null,e.shiftKey)}else if(!e.button){if(modeA&&modeA!=='reparer'){if(dd)cibler(x,y,null,e.shiftKey)}else{tireMini=true;surMini(e)}}};
let aide=false;function aider(){aide=!aide;pause=aide;$('ecran').style.display=aide?'flex':'none';if(aide)$('ecran').innerHTML=`<div class="argile"><h2>Shortcuts</h2>${TOUCHES}<button onclick="aider()">Resume</button></div>`}
addEventListener('keydown',e=>{if(!S||S.fin||document.getElementById('choix'))return;const k0=e.key.toUpperCase(),k=e.ctrlKey||e.metaKey||e.altKey?k0:traduit(k0),ch=/^Digit([1-9])$/.exec(e.code);
 if(k==='F1'){e.preventDefault();if(!e.repeat)aider();return}if(aide){if(k==='ESCAPE')PARTIE.echap();return}
 if(e.key.startsWith('Arrow')){touches[e.key]=true;e.preventDefault();return}
 if(ch){e.preventDefault();const n=ch[1];if(e.ctrlKey||e.altKey||e.metaKey)grouper(n,e.shiftKey);else rappel(n,e.shiftKey);return}
 if(e.ctrlKey||e.metaKey||e.altKey){if(k==='A'){e.preventDefault();sel=S.ents.filter(u=>u.u&&!u.eq&&U[u.type].arme)}return}
 if([' ','F3','TAB'].includes(k0))e.preventDefault();if(e.repeat)return;
 if(place==='porte'&&k==='R'){ORI=1-ORI;return}
 const p=LET.indexOf(k);if(p>=0){active(p,e.shiftKey);return}
 if(k==='ESCAPE'){trace=null;if(place||modeA){place=null;modeA=false;enSerie=false}else if(menu)menu='';else if(sel.length)sel=[];else PARTIE.ouvrir()}
 else if(k==='TAB'){CASES=!CASES;dire(CASES?'Blocked tiles shown (Tab to hide)':'Blocked tiles hidden')}
 else if(k==='P'||k==='F3'||k==='PAUSE')pause=!pause;else if(k==='M')coupe()
 else if(k==='H')batSuiv('foyer');else if(k==='J')batSuiv('cour');else if(k==='K')batSuiv('chateau');else if(k==='L')batSuiv('atelier');else if(k==='U')batSuiv('forge');else if(k==='N')batSuiv('univ');else if(k==='O')batSuiv('grenier');else if(k==='Y')batSuiv('eglise');
 else if(k==='.'||k===':')suivant(false);else if(k===','||k===';')suivant(true);
 else if(k==='PAGEUP'||k==='PAGEDOWN'){e.preventDefault();cam.zc=borne((cam.zc||cam.z)*(k==='PAGEUP'?1.25:.8),.34,2.2)}
 else if(k==='DELETE')detruire(e.shiftKey);
 else if(k===' '){if(sel[0])viser(sel[0]);else if(S.alp){const q=iso(S.alp.x,S.alp.y);cam.x=q[0];cam.y=q[1]}}
 else if(k==='+'||k==='-'){const v=[.5,1,1.5,2];VIT=v[borne(v.indexOf(VIT)+(k==='+'?1:-1),0,3)];dire('Speed ×'+VIT)}});
addEventListener('keyup',e=>delete touches[e.key]);
let ECH=1;function taille(){DPR=Math.min(1.5,devicePixelRatio||1)*ECH;W=innerWidth;H=innerHeight;cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);cv.style.width=W+'px';cv.style.height=H+'px'}addEventListener('resize',taille);taille();

/* held modifiers, read from every event so that none stays stuck; Alt alone must not open the browser menu */
for(const t of['keydown','keyup','mousemove','mousedown'])addEventListener(t,e=>{touches.Alt=e.altKey;touches.Shift=e.shiftKey;if(e.key==='Alt'&&S&&!S.fin)e.preventDefault()},true);
