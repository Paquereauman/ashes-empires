/* ---------- Rust engine (engine/src/lib.rs, compiled to WebAssembly) ----------
   RS stays null if the browser refuses it: every caller then uses its JavaScript version. */
let RS=null,DEDANS=false,PASN=0;
const GRILLES=[{},{}],RELEVE={l:null,n:-1};
async function moteur(b64){try{
 const{instance}=await WebAssembly.instantiate(Uint8Array.from(atob(b64),c=>c.charCodeAt(0)),{}),x=instance.exports,m=x.memory.buffer;
 if(x.size()!==N)throw new Error('map size '+x.size());
 RS={x,sol:[0,1].map(i=>new Uint8Array(m,x.walk_ptr()+i*N*N,N*N)),zone:[0,1].map(i=>new Uint16Array(m,x.zone_ptr()+i*N*N*2,N*N)),route:new Int32Array(m,x.path_ptr(),N*N),
  rect:new Float32Array(m,x.rect_ptr(),x.max_entities()*4),foule:new Float32Array(m,x.crowd_ptr(),x.max_entities()),mar:new Uint8Array(m,x.flag_ptr(),x.max_entities()),
  vu:new Uint8Array(m,x.sight_ptr(),N*N),lx:new Float32Array(m,x.smooth_x_ptr(),N*N*8),ly:new Float32Array(m,x.smooth_y_ptr(),N*N*8),brume:new Uint8ClampedArray(m,x.fog_ptr(),N*N*32)};
}catch(e){RS=null;console.warn('Rust engine unavailable, using JavaScript: '+e.message)}}
/* walkable tiles for the current side: once per simulation step at most */
function grille(){const q=EQP,c=GRILLES[q];if(DEDANS&&c.s===S&&c.n===PASN)return;c.s=S;c.n=PASN;const g=RS.sol[q],B=S.bloc,T=S.T;for(let i=0;i<N*N;i++)g[i]=!B[i]&&!T[i]?1:passable(i%N,i/N|0)?1:0}
function cheminRS(x,y,r,po){grille();const a=RS.x.nodes(),n=RS.x.find_path(EQP,x,y,r.x0,r.y0,r.x1,r.y1,po),l=RS.route,p=new Array(n);NOEUDS+=RS.x.nodes()-a>>>0;for(let k=0;k<n;k++){const i=l[k];p[k]=[i%N+.5,(i/N|0)+.5]}return{p,ok:!!RS.x.reached()}}
/* positions of everyone, refreshed at the start of each step */
function releve(){if(!RS)return;const l=S.ents,R=RS.rect,F=RS.foule,M=RS.mar;if(l.length>F.length){RELEVE.l=null;return}RELEVE.l=l;RELEVE.n=l.length;
 for(let i=0,k=0;i<l.length;i++,k+=4){const e=l[i];if(e.u){R[k]=R[k+2]=e.x;R[k+1]=R[k+3]=e.y}else{const r=rect(e);R[k]=r.x0;R[k+1]=r.y0;R[k+2]=r.x1;R[k+3]=r.y1}F[i]=e.nas||0;e.rang=i;M[i]=(e.eq?1:0)|(!e.vif||e.type==='mur'||e.type==='porte'?2:0)|(e.b?4:0)}}
/* undefined: ask the JavaScript version */
function ennemiRS(u,r,cc){if(!DEDANS||!RELEVE.l||EQP!==u.eq)return;relie(0,0,0,0);const c=u.cible,i=RS.x.nearest_enemy(RELEVE.n,u.eq,u.x,u.y,r,cc?1:0,c&&RELEVE.l[c.rang]===c?c.rang:-1);if(i<0)return null;const e=RELEVE.l[i];if(e.vif&&e.eq!==u.eq)return e}
