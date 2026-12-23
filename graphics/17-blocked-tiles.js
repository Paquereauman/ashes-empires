/* ---------- Path readability ---------- */
let CASES=false,CB=null;
function casesBloquees(){const cl=[Math.round((cam.x/32+cam.y/16)/12),Math.round((cam.y/16-cam.x/32)/12),cam.z.toFixed(1)]+'';if(CB&&CB.s===S&&CB.k===cl&&S.t-CB.t<.35&&S.t>=CB.t)return CB;EQP=0;const c=[(cam.x/32+cam.y/16)/2,(cam.y/16-cam.x/32)/2],ra=(W/64+H/32)/cam.z/2+7,x0=Math.max(0,c[0]-ra|0),x1=Math.min(N,c[0]+ra|0),y0=Math.max(0,c[1]-ra|0),y1=Math.min(N,c[1]+ra|0);
 const p=new Path2D(),non=(x,y)=>dans(x,y)&&S.vu[I(x,y)]&&!passable(x,y);for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(non(x,y)){p.moveTo(...iso(x,y));p.lineTo(...iso(x+1,y));p.lineTo(...iso(x+1,y+1));p.lineTo(...iso(x,y+1));p.closePath()}return CB={s:S,k:cl,t:S.t,p}}
function voirCases(){const c=casesBloquees();g.save();g.fillStyle='rgba(150,28,22,.36)';g.fill(c.p);g.restore()}
let APE={t:0};
/* path the troop will take to the cursor */
function apercu(){EQP=0;const u=sel.find(u=>u.u&&!u.eq);if(!u||place||glisse||pan||!souris.dedans||souris.y>H-HB)return;const[x,y]=monde(souris.x,souris.y);if(!dans(Math.floor(x),Math.floor(y))||!S.vu[I(x|0,y|0)])return;
 const n=performance.now(),X=x|0,Y=y|0,k=X+','+Y+','+u.id;if(APE.k!==k&&n-APE.t>60||n-APE.t>450){const c=S.bloc[I(X,Y)],r=c?rect(c):{x0:X+.49,y0:Y+.5,x1:X+.5,y1:Y+.5};APE={k,t:n,c,...chemin(u.x,u.y,r,c?.9:.2)}}if(!APE.p)return;
 const b=!passable(X,Y)&&!APE.c,non=b||!APE.ok;g.strokeStyle=non?'#ff6a5c':'#fff3b8';g.globalAlpha=.75;g.lineWidth=2;g.setLineDash([3,7]);g.lineDashOffset=-n/45%10;g.lineCap='round';g.beginPath();g.moveTo(...iso(u.vx||u.x,u.vy||u.y));for(const q of APE.p)g.lineTo(...iso(q[0],q[1]));g.stroke();g.setLineDash([]);g.lineCap='butt';
 if(non||!APE.c){losange(g,X,Y);g.fillStyle=non?'#ff3c3c44':'#fff3b822';g.fill();g.lineWidth=1.5;g.stroke()}g.globalAlpha=1}
/* where it will land: a closing circle (red = enemy fire) */
function marque(p){if(p.leurre||!p.roc&&!p.eq)return;const X=p.tx|0,Y=p.ty|0;if(!dans(X,Y)||S.vu[I(X,Y)]!==2)return;const f=borne(p.t/p.dur,0,1),[a,b]=iso(p.tx,p.ty),r=p.roc?p.zone:.3,c=p.eq?'255,62,44':'255,226,140',el=k=>{g.beginPath();g.ellipse(a,b,r*45.25*k,r*22.63*k,0,0,7)};
 g.lineWidth=p.roc?2.4:1.5;g.fillStyle=`rgba(${c},${p.roc?.1+.24*f:.12+.3*f})`;el(1);g.fill();if(!p.roc)return;g.strokeStyle=`rgba(${c},.9)`;g.stroke();el(1.02-f*.98);g.strokeStyle=`rgba(${c},.7)`;g.stroke()}
/* arrow drawn with its tip at (X,Y), pointing along (dx,dy) */
/* arrow: wooden shaft, barbed steel head, three feathers, nock */
function trait(X,Y,dx,dy,l=17){const n=Math.hypot(dx,dy)||1;dx/=n;dy/=n;const vol_=l>12,L=vol_?21:12,P=(a,b)=>[X+dx*a-dy*b,Y+dy*a+dx*b];g.save();g.lineCap='round';
 g.strokeStyle='#160d08b0';g.lineWidth=2.5;g.beginPath();g.moveTo(...P(-L,0));g.lineTo(X,Y);g.stroke();
 const G=g.createLinearGradient(...P(-L,0),X,Y);G.addColorStop(0,'#7c5430');G.addColorStop(.6,'#c79a62');G.addColorStop(1,'#a87a47');g.strokeStyle=G;g.lineWidth=1.25;g.beginPath();g.moveTo(...P(-L,0));g.lineTo(X,Y);g.stroke();
 if(vol_){poly('#1a1512',P(6.6,0),P(-.8,2.7),P(.6,0),P(-.8,-2.7));poly('#8f9aa3',P(5.7,0),P(-.1,1.9),P(.8,0));poly('#eef3f6',P(5.7,0),P(-.1,-1.9),P(.8,0));g.strokeStyle='#5d3a22';g.lineWidth=1.9;g.beginPath();g.moveTo(...P(-1.6,0));g.lineTo(...P(.2,0));g.stroke()}
 poly('#2a1c14aa',P(-L+7,0),P(-L+4.6,2.9),P(-L-1,2.9),P(-L+1,0),P(-L-1,-2.9),P(-L+4.6,-2.9));poly('#f1ebdd',P(-L+6.4,0),P(-L+4.4,2.2),P(-L-.2,2.2),P(-L+1.4,0));poly('#cfc4ae',P(-L+6.4,0),P(-L+4.4,-2.2),P(-L-.2,-2.2),P(-L+1.4,0));g.strokeStyle='#a4432f';g.lineWidth=.9;g.beginPath();g.moveTo(...P(-L+6,0));g.lineTo(...P(-L,0));g.stroke();g.restore()}
function dessProj(p){const f=Math.min(1,(p.t+(pause?0:acc))/p.dur),a=lieu(p,f),b=lieu(p,Math.max(0,f-.03)),h0=haut(p.x0,p.y0),h1=haut(p.tx,p.ty),vol=(q,f)=>[(q[0]-q[1])*32,(q[0]+q[1])*16-h0-(h1-h0)*f],A=iso(a[0],a[1]),C=vol(b,Math.max(0,f-.03)),X=A[0],Y=vol(a,f)[1]-a[2];
 g.fillStyle='#0003';g.beginPath();g.ellipse(X,A[1],p.roc?8:4,p.roc?4:1.8,0,0,7);g.fill();
 if(p.fl){const q=lieu(p,Math.max(0,f-.16)),k=Math.max(0,f-.16),v=vol(q,k),x=v[0],y=v[1]-q[2],G=g.createLinearGradient(x,y,X,Y);G.addColorStop(0,'rgba(255,244,214,0)');G.addColorStop(1,p.eq?'rgba(255,190,170,.34)':'rgba(255,244,214,.34)');g.strokeStyle=G;g.lineWidth=1.5;g.lineCap='round';g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();g.lineCap='butt'}
 if(p.roc){const q=lieu(p,Math.max(0,f-(p.roc?.09:.13))),k=Math.max(0,f-(p.roc?.09:.13)),v=vol(q,k),x=v[0],y=v[1]-q[2];g.lineCap='round';g.strokeStyle=p.eq?'#ff8f78':'#fff1c9';g.globalAlpha=.28;g.lineWidth=p.roc?7:3.4;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();g.globalAlpha=.6;g.lineWidth=p.roc?3:1.3;g.beginPath();g.moveTo((x+X)/2,(y+Y)/2);g.lineTo(X,Y);g.stroke();g.globalAlpha=1;g.lineCap='butt'}
 if(p.fl)return trait(X,Y,f>.001?X-C[0]:p.tx-p.x0,f>.001?Y-C[1]+b[2]:-1);
 if(p.gerbe){for(let i=0;i<6;i++){const q=i*2.4+p.x0,e=(3+f*13)*(i?1:0),x=X+Math.cos(q+f*2)*e,y=Y+Math.sin(q+f*2)*e*.6,r=3.4-i%3*.7;g.fillStyle='#4f4a43';g.beginPath();g.arc(x,y,r,0,7);g.fill();g.fillStyle='#a19a8d';g.beginPath();g.arc(x-.9,y-1,r*.55,0,7);g.fill()}return}
 const r=p.roc?6.5:2.6;g.fillStyle=p.roc?'#5f5a52':'#3a2a20';g.beginPath();g.arc(X,Y,r,0,7);g.fill();if(p.roc){g.fillStyle='#9b958a';g.beginPath();g.arc(X-1.6,Y-1.8,r*.62,0,7);g.fill()}}

function eaux(){const l=[];for(let y=0;y<N;y++)for(let x=0;x<N;x++){const t=S.T[I(x,y)];if(t%3)l.push([x,y,...iso(x,y),t])}return l}
let miniT=0;
function rendu(){g.setTransform(DPR,0,0,DPR,0,0);g.imageSmoothingQuality='low';g.fillStyle='#1a1512';g.fillRect(0,0,W,H);if(!S)return;
 const z=cam.z,ox=W/2-cam.x*z,oy=(H-HB)/2-cam.y*z;g.setTransform(z*DPR,0,0,z*DPR,ox*DPR,oy*DPR);g.drawImage(terrain,-N*32,0,N*64,N*32);
 const vx0=cam.x-W/2/z-130,vx1=cam.x+W/2/z+130,vy0=cam.y-H/2/z-110,vy1=cam.y+H/2/z+210;vo=(x,y)=>{const p=iso(x,y);return p[0]>vx0&&p[0]<vx1&&p[1]>vy0&&p[1]<vy1};
 /* water: a single pass per colour */
 {let a0=1e9,b0=1e9,a1=-1e9,b1=-1e9;const ok=EAU&&EAU.ok,gu=ok?null:new Path2D();for(const[x,y,a,b]of S.eau||(S.eau=eaux())){if(a<vx0||a>vx1||b<vy0||b>vy1||!S.vu[I(x,y)])continue;if(a<a0)a0=a;if(a>a1)a1=a;if(b<b0)b0=b;if(b>b1)b1=b;if(gu){gu.moveTo(a,b);gu.lineTo(a+32,b+16);gu.lineTo(a,b+32);gu.lineTo(a-32,b+16);gu.closePath()}}
  if(a1>=a0){if(gu){g.fillStyle='#2f6f82d0';g.fill(gu)}else{const w=cv.width,h=cv.height,e=z*DPR,px=v=>borne(Math.floor((v*z+ox)*DPR),0,w),py=v=>borne(Math.floor((v*z+oy)*DPR),0,h),X=px(a0-48),Y=py(b0-24),L=px(a1+48)-X,K=py(b1+56)-Y;
   if(L>0&&K>0){EAU.peindre([X,Y,L,K],w,h,-ox/z,-oy/z,1/e);g.setTransform(1,0,0,1,0,0);g.drawImage(EAU.c,X,Y,L,K,X,Y,L,K);g.setTransform(z*DPR,0,0,z*DPR,ox*DPR,oy*DPR)}}}}
 S.ruines=S.ruines.filter(r=>S.t-r.t<46);
 const gv=S.gis.filter(n=>S.vu[I(n.x,n.y)]&&vo(n.x,n.y));for(const r of S.ruines)if(S.vu[I(r.b.x|0,r.b.y|0)]===2&&vo(...centre(r.b)))solRuine(r);for(const e of S.ents)if(e.b&&montre(e)&&vo(...centre(e)))solBat(e);for(const b of S.ponts)if((b.o>.97||!b.vif)&&montre(b)&&vo(...centre(b)))dessPont(b,1);for(const n of gv)solGis(n);
 if(CASES||place)voirCases();apercu();dessCible();
 etapes();const sr=SURV&&(SURV.gis||SURV.b)&&vuB(SURV)?SURV:null;if(sr&&!place){if(sr.b)contour(sr);else losange(g,sr.x,sr.y);g.strokeStyle=sr.eq===1?'#ff7f8e':'#ffffffb0';g.lineWidth=1.6;g.stroke()}
 for(const b of sel)if(b.b&&b.ral&&!b.eq){const[a,c]=iso(b.ral.x,b.ral.y),q=iso(...centre(b));g.strokeStyle='#ffe9a888';g.setLineDash([6,6]);g.beginPath();g.moveTo(...q);g.lineTo(a,c);g.stroke();g.setLineDash([]);ralliement(b.ral.x,b.ral.y,0)}
 for(const b of sel)if(b.b){contour(b);g.strokeStyle='#ffe9a8';g.lineWidth=2;g.stroke()}
 for(const o of S.ondes){const k=(S.t-o.t)/.5,[a,b]=iso(o.x,o.y);g.fillStyle=`rgba(150,132,105,${.4*(1-k)})`;g.beginPath();g.ellipse(a,b,78*lis(k*1.6),39*lis(k*1.6),0,0,7);g.fill()}
 for(const p of S.proj)marque(p);
 const l=[],vis=[];for(const n of gv)l.push([n.x+n.y+1,dessGis,n]);for(const d of S.deco){const i=I(d.x|0,d.y|0);if(S.vu[i]&&!S.bloc[i]&&!S.pont[i]&&vo(d.x,d.y))l.push([d.x+d.y-.3,dessDeco,d])}for(const f of S.fal)if((S.vu[I(f.x,f.y)]||S.vu[I(f.x+(f.v?0:2),f.y+(f.v?2:0))])&&vo(f.x,f.y)){const s=SPR[f.k];ombre(s,...iso(f.x+(f.v?.5:1.5),f.y+(f.v?1.5:.5)),EFAL);for(let n=0;n<3;n++)l.push([f.x+f.y+n+1,dessFal,[f,n]])}
 for(const e of S.ents)if(montre(e)&&vo(e.x,e.y)){if(e.u){visuel(e);e.cache=couvre(e);vis.push(e);l.push([e.vx+e.vy,dessUnite,e])}else{const c=centre(e);if(e.type==='porte'&&e.prog>=1){for(let k=0;k<4;k++)l.push([e.x+e.y+k+1,trancheP,[e,k]]);if(e.pont&&e.o<=.97)l.push([c[0]+c[1]+(e.pont.dx+e.pont.dy)*1.2,b=>dessPont(b,b.o),e])}else{l.push([c[0]+c[1],dessBat,e]);if(e.prog>=1&&DECB[e.type])for(const d of DECB[e.type]){const x=e.x+e.ex*d[1],y=e.y+e.ey*d[2];l.push([Math.max(x+y,c[0]+c[1]+.01),dessDecB,[d,x,y]])}}}}
 for(const e of S.betes)if((e.vif||e.g.q>0)&&S.vu[I(e.x|0,e.y|0)]===2&&vo(e.x,e.y)){if(!e.vif)e.mort+=VDT;visuel(e);e.cache=false;vis.push(e);l.push([e.vx+e.vy-(e.vif?0:.3),dessBete,e])}
 for(const e of MORTS){e.mort+=VDT;if(visible(e)&&vo(e.x,e.y)){visuel(e);e.cache=false;vis.push(e);l.push([e.vx+e.vy-.4,dessUnite,e])}}MORTS=MORTS.filter(e=>e.mort<3);if(gl3())planche(vis);
 for(const f of S.fiche)if(S.vu[I(borne(f.x|0,0,N-1),borne(f.y|0,0,N-1))]===2){const[a,b]=iso(f.x,f.y),q=[(f.x-f.x0-f.y+f.y0)*32,(f.x-f.x0+f.y-f.y0)*16],n=Math.hypot(...q)||1;g.globalAlpha=Math.min(1,f.t);trait(a,b,q[0]/n,q[1]/n+.9,11)}g.globalAlpha=1;
 triLieux(l);l.sort((a,b)=>a[0]-b[0]);VOLS=[];for(const q of l)q[1](q[2]);for(const v of VOLS)oiseau(...v);if(gl3())for(const u of vis)if(u.cs&&!u.mort)silhouette(u);for(const u of vis)vieU(u);logos();for(const u of vis){oisif(u,performance.now());foiU(u,performance.now())}
 for(const u of vis)if(u.pr&&S.t-u.prT<.25&&u.pr.vif){const c=u.pr,[a,b]=iso(u.vx,u.vy),[x,y]=iso(c.vx||c.x,c.vy||c.y),k=u.inc/u.but;g.save();g.globalCompositeOperation='lighter';g.strokeStyle='rgba(255,214,90,.55)';g.lineWidth=2.5;g.setLineDash([7,9]);g.lineDashOffset=-S.t*60;g.beginPath();g.moveTo(a,b-30);g.quadraticCurveTo((a+x)/2,Math.min(b,y)-74,x,y-16);g.stroke();g.setLineDash([]);
  g.lineWidth=3;g.strokeStyle='#ffe27a';g.beginPath();g.ellipse(x,y,17,8.5,0,-1.57,-1.57+6.283*k);g.stroke();const r=g.createRadialGradient(x,y-14,2,x,y-14,30);r.addColorStop(0,`rgba(255,220,110,${.2+.45*k})`);r.addColorStop(1,'rgba(255,200,60,0)');g.fillStyle=r;g.fillRect(x-30,y-44,60,60);g.restore()}
 for(const p of S.proj){const X=p.x|0,Y=p.y|0;if(!dans(X,Y)||S.vu[I(X,Y)]===2)dessProj(p)}
 if(S.txt.length){S.txt=S.txt.filter(q=>S.t-q.t<.9);g.font='italic bold 12px Georgia,serif';g.textAlign='center';g.lineWidth=3;g.strokeStyle='#120c08';g.fillStyle='#fff3c4';for(const q of S.txt){const[a,b]=iso(q.x,q.y),k=(S.t-q.t)/.9;g.globalAlpha=1-k*k;g.strokeText(q.m,a,b-44-k*16);g.fillText(q.m,a,b-44-k*16)}g.globalAlpha=1;g.textAlign='left'}
 for(const p of S.part){const[a,b]=iso(p.x,p.y);g.fillStyle=p.c;g.globalAlpha=borne(p.t*2,0,1);g.fillRect(a,b-p.z,3,3)}g.globalAlpha=1;
 g.imageSmoothingEnabled=true;g.drawImage(fog,-N*32,0,N*64,N*32);losange(g,0,0,N);g.strokeStyle='#1a1512';g.lineWidth=16;g.stroke();
 if(S.ping){const q=(S.t-S.ping.t)/.5;if(q<1&&q>=0){const[a,b]=iso(S.ping.x,S.ping.y);g.strokeStyle=S.ping.c;g.lineWidth=3;g.beginPath();g.ellipse(a,b,22*(1-q),11*(1-q),0,0,7);g.stroke()}}
 if(S.pts&&S.t-S.pts.t<.8){g.strokeStyle='#ffe9a8';g.lineWidth=1.3;g.globalAlpha=1-(S.t-S.pts.t)/.8;for(const q of S.pts.l){const[a,b]=iso(q[1],q[2]);g.beginPath();g.ellipse(a,b,8,4,0,0,7);g.stroke()}g.globalAlpha=1}
 if(place==='mur'){const l=traceMur();let n=0;const dedans=new Set(l.map(q=>q+'')),li=(x,y)=>dedans.has(x+','+y)||lie(x,y);for(const[x,y]of l.slice().sort((a,b)=>a[0]+a[1]-b[0]-b[1])){const b=S.bloc[I(x,y)];if(b&&b.type==='mur'&&!b.eq)continue;const ok=posable(x,y);n+=ok;losange(g,x,y);g.fillStyle=ok?'#5fd0a088':'#e2506a99';g.fill();if(ok){g.globalAlpha=.65;const h=li(x-1,y)+li(x+1,y),v=li(x,y-1)+li(x,y+1);dessBat({b:1,type:'mur',r_:h&&!v&&(h>1||l.length>1&&h)?0:v&&!h?1:2,x,y,s:1,ex:1,ey:1,eq:0,prog:1,pv:1,max:1});g.globalAlpha=1}}
  const p=iso(l[l.length-1][0]+.5,l[l.length-1][1]+.5),t=`${n} × 5 = ${n*5} stone`;g.font='bold 14px Georgia,serif';g.textAlign='center';g.lineWidth=4;g.strokeStyle='#120c08';g.fillStyle=S.r[0].pier>=n*5?'#ffe9a8':'#ff8a78';g.strokeText(t,p[0],p[1]-62);g.fillText(t,p[0],p[1]-62);g.textAlign='left'}
 else if(place){const[mx,my]=casePlace(),ok=posable(mx,my),[ex,ey]=emp(place,ORI),b={b:1,type:place,x:mx,y:my,s:B[place].s,ex,ey,or:ORI,o:0,eq:0,prog:1,pv:1,max:1};contour(b);g.fillStyle=ok?'#5fd0a088':'#e2506a88';g.fill();g.globalAlpha=.6;dessBat(b);g.globalAlpha=1}
 g.setTransform(DPR,0,0,DPR,0,0);
 if(glisse&&glisse.large){g.strokeStyle='#ffe9a8';g.fillStyle='#ffe9a822';g.lineWidth=1.5;const a=[glisse.x,glisse.y,souris.x-glisse.x,souris.y-glisse.y];g.fillRect(...a);g.strokeRect(...a)}
 const tm=performance.now();if(tm-miniT<50)return;miniT=tm;mg.setTransform(1,0,0,1,0,0);mg.clearRect(0,0,270,135);const k=135/N;mg.setTransform(k,k/2,-k,k/2,135,0);mg.imageSmoothingEnabled=false;mg.drawImage(carte,0,0);
 mg.setTransform(1,0,0,1,0,0);const e=k/32;mg.strokeStyle='#ffe9a8';mg.strokeRect(135+(cam.x-W/2/z)*e,(cam.y-(H-HB)/2/z)*e,W/z*e,(H-HB)/z*e);if(S.alp&&S.t-S.alp.t<6){const[a,b]=iso(S.alp.x,S.alp.y);mg.strokeStyle='#ff5060';mg.lineWidth=2;mg.beginPath();mg.arc(135+a*e,b*e,4+S.t*14%10,0,7);mg.stroke();mg.lineWidth=1}}


/* route of the selected units: numbered stops, and with Shift held the next leg up to the mouse */
function etapes(){const pt=o=>{const q=o.c||o.n;if(q)return centre(q);return o.x===undefined?null:[o.x,o.y]},us=sel.filter(u=>u.u&&!u.eq&&u.vif);if(!us.length)return;
 const maj=touches.Shift&&souris.dedans&&souris.y<H-HB&&!glisse,fin=maj?place&&place!=='mur'?(()=>{const[a,b]=casePlace(),[w,h]=emp(place,ORI);return[a+w/2,b+h/2]})():monde(souris.x,souris.y):null,vu=new Map();g.save();g.lineCap='round';
 for(const u of us.slice(0,40)){const l=u.ordre.k==='rien'?[]:[u.ordre];if(u.qf)l.push(...u.qf);const p=l.map(pt).filter(Boolean);if(!fin&&!(u.qf&&u.qf.length))continue;
  if(p.length){g.beginPath();g.moveTo(...iso(u.vx||u.x,u.vy||u.y));for(const q of p)g.lineTo(...iso(...q));g.setLineDash([]);g.lineWidth=3.5;g.strokeStyle='rgba(20,12,6,.28)';g.stroke();g.setLineDash([7,7]);g.lineDashOffset=-S.t*18;g.lineWidth=2;g.strokeStyle='#ffe9a8b0';g.stroke()}
  if(fin){g.beginPath();g.moveTo(...iso(...(p.length?p[p.length-1]:[u.vx||u.x,u.vy||u.y])));g.lineTo(...iso(...fin));g.setLineDash([3,7]);g.lineWidth=2;g.strokeStyle='#ffffff80';g.stroke()}
  p.forEach((q,i)=>{const k=i+':'+(q[0]/2|0)+','+(q[1]/2|0);if(!vu.has(k))vu.set(k,[q,i+1])})}
 g.setLineDash([]);g.font='bold 11px Georgia,serif';g.textAlign='center';for(const[q,n]of vu.values()){const[a,b]=iso(...q);g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(a+1,b+2,10,5.5,0,0,7);g.fill();g.fillStyle='#d9b45c';g.beginPath();g.arc(a,b-7,8,0,7);g.fill();g.strokeStyle='#5a3c14';g.lineWidth=1.3;g.stroke();g.fillStyle='#2a1a0a';g.fillText(n,a,b-3)}
 g.restore()}
