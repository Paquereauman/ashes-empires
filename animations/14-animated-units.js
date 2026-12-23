/* ---------- Animated units on the graphics card ---------- */
const GLR=(()=>{const c=toile(2048,1024),G=c.getContext('webgl2',{antialias:true,alpha:true,depth:true,powerPreference:'high-performance'});if(!G)return null;
 const VS=`#version 300 es
precision highp float;precision highp int;
layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec2 t;layout(location=3) in uvec4 j;layout(location=4) in vec4 w;
uniform highp sampler2D P;uniform int K;uniform float M,E,O;uniform vec4 F;uniform vec2 R;out vec3 vN;out vec2 vT;out float vZ;const vec3 L=vec3(.2,.6,.77);
void main(){vec4 a=vec4(0.),b=a,c=a;for(int i=0;i<4;i++){if(w[i]<.004)continue;int q=int(j[i])*3;a+=w[i]*texelFetch(P,ivec2(q,K),0);b+=w[i]*texelFetch(P,ivec2(q+1,K),0);c+=w[i]*texelFetch(P,ivec2(q+2,K),0);}
 vec4 x=vec4(p*M,1.);vec3 v=vec3(dot(a,x),dot(b,x),dot(c,x))*E,m=vec3(dot(a.xyz,n),dot(b.xyz,n),dot(c.xyz,n));
 v=vec3(v.x*R.x-v.y*R.y,v.x*R.y+v.y*R.x,v.z);vN=vec3(m.x*R.x-m.y*R.y,m.x*R.y+m.y*R.x,m.z);vT=t;vZ=v.z;
 if(O>.5&&O<1.5)v=vec3(v.xy-max(v.z,0.)*.85*L.xy/L.z,0.);
 vec2 s=vec2((v.x-v.y)*.70710678+F.z,(v.x+v.y)*.35355339-v.z*.866+F.w);
 gl_Position=vec4(s.x/F.x*2.-1.,1.-s.y/F.y*2.,O>.5&&O<1.5?.98:-((v.x+v.y)*.612+v.z*.5)/420.,1.);}`,
 FS=`#version 300 es
precision highp float;in vec3 vN;in vec2 vT;in float vZ;uniform float O;uniform vec3 C;uniform sampler2D A;out vec4 o;
void main(){vec4 k=texture(A,vT,-.7);if(k.a<.45)discard;if(O>1.5){o=vec4(C,1.);return;}if(O>.5){o=vec4(0.,0.,0.,.42);return;}
 vec3 V=vec3(.612,.612,.5),L=normalize(vec3(.2,.6,.77)),n=normalize(vN);if(dot(n,V)<0.)n=-n;
 float d=max(dot(n,L),0.),ao=mix(.72,1.,smoothstep(0.,14.,vZ));
 vec3 l=.62*(.75+.25*n.z)*ao*vec3(.92,.98,1.1)+d*vec3(1.16,1.05,.86);float r=pow(1.-max(dot(n,V),0.),3.);
 vec3 c=k.rgb*l*1.1;float y=dot(c,vec3(.3,.59,.11));c=mix(vec3(y),c,1.14)*(1.-.6*smoothstep(.5,.95,1.-max(dot(n,V),0.)));o=vec4(clamp(c,0.,1.),1.);}`;
 const R={c,G,perdu:false},NL=256,LP=240,pal=new Float32Array(LP*NL*4);let u={},tp,cour=null,lig=0;
 R.monter=()=>{const pr=G.createProgram();for(const[t,s]of[[G.VERTEX_SHADER,VS],[G.FRAGMENT_SHADER,FS]]){const q=G.createShader(t);G.shaderSource(q,s);G.compileShader(q);if(!G.getShaderParameter(q,G.COMPILE_STATUS))console.error(G.getShaderInfoLog(q));G.attachShader(pr,q)}
  G.linkProgram(pr);if(!G.getProgramParameter(pr,G.LINK_STATUS))console.error(G.getProgramInfoLog(pr));G.useProgram(pr);for(const k of'PKMEOFRCA')u[k]=G.getUniformLocation(pr,k);
  G.enable(G.DEPTH_TEST);G.clearColor(0,0,0,0);G.uniform1i(u.P,1);G.uniform1i(u.A,0);
  tp=G.createTexture();G.activeTexture(G.TEXTURE1);G.bindTexture(G.TEXTURE_2D,tp);G.texImage2D(G.TEXTURE_2D,0,G.RGBA32F,LP,NL,0,G.RGBA,G.FLOAT,null);for(const a of[G.TEXTURE_MIN_FILTER,G.TEXTURE_MAG_FILTER])G.texParameteri(G.TEXTURE_2D,a,G.NEAREST);G.activeTexture(G.TEXTURE0);
  const an=G.getExtension('EXT_texture_filter_anisotropic');cour=null;
  for(const k in UNI){const m=UNI[k];if(k==='trebuchet_1'||k.startsWith('eclaireur'))continue;m.a=G.createVertexArray();G.bindVertexArray(m.a);G.bindBuffer(G.ARRAY_BUFFER,G.createBuffer());G.bufferData(G.ARRAY_BUFFER,m.som,G.STATIC_DRAW);for(let i=0;i<5;i++)G.enableVertexAttribArray(i);
   G.vertexAttribPointer(0,3,G.SHORT,true,22,0);G.vertexAttribPointer(1,3,G.BYTE,true,22,6);G.vertexAttribPointer(2,2,G.UNSIGNED_SHORT,true,22,10);G.vertexAttribIPointer(3,4,G.UNSIGNED_BYTE,22,14);G.vertexAttribPointer(4,4,G.UNSIGNED_BYTE,true,22,18);
   G.bindBuffer(G.ELEMENT_ARRAY_BUFFER,G.createBuffer());G.bufferData(G.ELEMENT_ARRAY_BUFFER,m.ix,G.STATIC_DRAW);G.bindVertexArray(null);
   m.t=G.createTexture();G.bindTexture(G.TEXTURE_2D,m.t);G.texImage2D(G.TEXTURE_2D,0,G.RGBA,G.RGBA,G.UNSIGNED_BYTE,m.im);G.generateMipmap(G.TEXTURE_2D);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MIN_FILTER,G.LINEAR_MIPMAP_LINEAR);if(an)G.texParameterf(G.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,4)}};
 c.addEventListener('webglcontextlost',e=>{e.preventDefault();R.perdu=true});c.addEventListener('webglcontextrestored',()=>{R.perdu=false;R.monter()});
 let tH=0;R.haut=h=>{const t=h<=512?512:h<=1024?1024:2048,n=performance.now();if(t>c.height){c.height=t;tH=n}else if(t===c.height)tH=n;else if(n-tH>4000){c.height=t;tH=n}};
 R.debut=()=>{lig=0;cour=null;G.clear(G.COLOR_BUFFER_BIT|G.DEPTH_BUFFER_BIT)};
 /* bones of frame f (fractional) of clip cl, blended with the previous pose; written to p */
 R.pose=(m,cl,x,p,boucle)=>{const[d,n]=m.cl[cl],a=Math.floor(x),t=x-a,B=m.nb*12,A=(d+(boucle?mod(a,n):Math.min(a,n-1)))*B,C=(d+(boucle?mod(a+1,n):Math.min(a+1,n-1)))*B,M=m.M;for(let i=0;i<B;i++)p[i]=M[A+i]+(M[C+i]-M[A+i])*t};
 R.ligne=p=>{pal.set(p,lig*LP*4);return lig++};
 R.envoi=()=>{if(!lig)return;G.activeTexture(G.TEXTURE1);G.bindTexture(G.TEXTURE_2D,tp);G.texSubImage2D(G.TEXTURE_2D,0,0,0,LP,lig,G.RGBA,G.FLOAT,pal,0);G.activeTexture(G.TEXTURE0)};
 R.plein=()=>lig>=NL;
 R.dessine=(m,l,ang,F,x,y,w,h,sil)=>{if(cour!==m){cour=m;G.bindVertexArray(m.a);G.bindTexture(G.TEXTURE_2D,m.t);G.uniform1f(u.M,m.ma);G.uniform1f(u.E,m.E)}
  G.viewport(x,c.height-y-h,w,h);G.uniform4f(u.F,F.w,F.h,F.ax,F.ay);G.uniform2f(u.R,Math.cos(ang),Math.sin(ang));G.uniform1i(u.K,l);
  if(sil){G.uniform1f(u.O,2);G.uniform3fv(u.C,sil);G.drawElements(G.TRIANGLES,m.ni,G.UNSIGNED_SHORT,0);return}
  G.uniform1f(u.O,1);G.drawElements(G.TRIANGLES,m.ni,G.UNSIGNED_SHORT,0);G.uniform1f(u.O,0);G.drawElements(G.TRIANGLES,m.ni,G.UNSIGNED_SHORT,0)};
 R.seul=(m,p,ang,F,E)=>{const w=F.w*E|0,h=F.h*E|0;R.haut(h);R.debut();const l=R.ligne(p);R.envoi();R.dessine(m,l,ang,F,0,0,w,h);const r=toile(w,h);r.getContext('2d').drawImage(c,0,0,w,h,0,0,w,h);return r};
 return R})();
const gl3=()=>PRET&&GLR&&!GLR.perdu;
const AT=toile(2048,2048),ac2=AT.getContext('2d');let VDT=0,MORTS=[];
/* visual state: interpolated position, almost instant rotation */
function visuel(u){const k=borne(acc*30,0,1);u.vx=u.lx===undefined?u.x:u.lx+(u.x-u.lx)*k;u.vy=u.ly===undefined?u.y:u.ly+(u.y-u.ly)*k;if(u.mort)return;
 const c=u.dir===undefined||(u.type==='moine'&&!u.bouge&&!(u.frappe>0)&&u.ordre&&u.ordre.k==='rien')?.785:u.dir; /* a resting monk faces the player */if(u.vd===undefined){u.vd=c;u.va=u.id*7.3;u.vi=u.id*11.7}const d=mod(c-u.vd+Math.PI,6.28319)-Math.PI;u.vd+=d*(1-Math.exp(-(U[u.type].engin?9:26)*VDT));
 if(U[u.type].engin){const m=modU(u.type,u.eq),q=(u.qx===undefined?0:Math.hypot(u.vx-u.qx,u.vy-u.qy))*45.25/(m.E*KU);u.qx=u.vx;u.qy=u.vy;if(q<30){u.ro=((u.ro||0)+q)%1e4;u.va+=q*3.82}}else u.va+=VDT*(U[u.type].rv||(U[u.type].monte?50:46));u.vi+=VDT*10}
const PORTE={bois:'b',cuivre:'o',pierre:'o'},TRAV={bois:'w',cuivre:'r',pierre:'r',baie:'f',viande:'v'};
/* -> [clip, frame, loop] */
function clip(u,m){const d=U[u.type],du=d.dur||DUREE,C=m.cl,po=u.porte&&u.porte.q>.5&&C.mb?PORTE[u.porte.vis]||'n':'';
 if(u.mort)return C.t?['t',Math.min(1,u.mort/.8)*(C.t[1]-1),0]:['i',0,0];
 if(u.frappe>0&&u.tp>=0){const o=u.ordre,k=o.k==='batir'||d.foi?'h':TRAV[o.n&&o.n.vis]||'g';if(C[k])return[k,u.tp*C[k][1],1]}
 else if(u.frappe>0&&!u.bouge){const k=C.c?'abc'[(u.nc+u.id)%3]:C.b?'ab'[(u.nc+u.id)%2]:'a';return[k,borne(1-(u.frappe-(pause?0:acc))/du,0,1)*(C[k][1]-1),0,k+u.nc]}
 if(u.bouge)return[u.fuit&&C.q?'q':'m'+po,u.va,1];return['i'+po,u.vi,1]}
const TMP=new Float32Array(960);
/* all visible units on one sheet; hidden ones also have a silhouette */
function planche(l){if(!l.length)return;if(l.length>250)l.length=250;l.sort((a,b)=>a.type<b.type?-1:a.type>b.type?1:a.eq-b.eq||a.h-b.h);let E=cam.z*DPR*1.1;
 const pl=()=>{let x=0,y=0,hl=0;const pr=(F)=>{const w=Math.ceil(F.w*E*KU),h=Math.ceil(F.h*E*KU);if(x+w>2048){x=0;y+=hl;hl=0}if(y+h>2048)return null;const r=[x,y,w,h];x+=w;hl=Math.max(hl,h);return r};for(const u of l){const F=fm(u.type);if(!(u.ce=pr(F)))return 0;u.cs=null;if(u.cache&&!(u.cs=pr(F)))return 0}return y+hl};
 let b;while(!(b=pl()))E*=.85;GLR.haut(b);GLR.debut();
 for(const u of l){const m=modU(u.type,u.eq,u.h),[k,x,bo,id]=clip(u,m),n=m.nb*12,q=id||k;if(!u.pal||u.pal.length!==n)u.pal=new Float32Array(n);
  if(u.ck!==q){if(u.ck){u.pa=u.pa||new Float32Array(n);u.pa.set(u.pal);u.ft=0}else u.ft=1;u.ck=q}
  GLR.pose(m,k,x,u.pal,bo);if(u.ft<1){u.ft+=VDT/.09;const t=lis(u.ft),a=u.pa,p=u.pal;if(t<1)for(let i=0;i<n;i++)p[i]=a[i]+(p[i]-a[i])*t}if(m.ro)for(let b=m.ro*12;b<n;b+=12){const p=u.pal,a=(u.ro||0)/p[b+11],c=Math.cos(a),s=Math.sin(a);p[b]=p[b+10]=c;p[b+2]=s;p[b+8]=-s}u.lg=GLR.ligne(u.pal)}
 GLR.envoi();for(const u of l){const m=modU(u.type,u.eq,u.h),F=fm(u.type);GLR.dessine(m,u.lg,u.vd||0,F,...u.ce);if(u.cs)GLR.dessine(m,u.lg,u.vd||0,F,...u.cs,SIL[u.eq])}
 ac2.clearRect(0,0,2048,b);ac2.drawImage(GLR.c,0,0,2048,b,0,0,2048,b)}
const SIL=[[.35,.95,.95],[1,.38,.46]];
const FMT={ours:{w:130,h:120,ax:65,ay:82},trebuchet:{w:220,h:230,ax:110,ay:165},belier:{w:170,h:140,ax:85,ay:90},pique:{w:170,h:150,ax:85,ay:95},pied:{w:92,h:92,ax:46,ay:64},monte:{w:156,h:140,ax:78,ay:98},onagre:{w:180,h:160,ax:90,ay:100},moine:{w:110,h:112,ax:55,ay:80}};
const fm=t=>FMT[t]||(U[t].monte?FMT.monte:t==='piquier'?FMT.pique:FMT.pied);
/* successive downscales kept in memory: crisp at every scale */
function mip(im,l,k=cam.z*DPR){const px=l*k;let a=im;while(a.width>=px*1.9&&a.width>24){if(!a.mi){const c=toile(Math.max(1,a.width>>1),Math.max(1,a.height>>1)),q=c.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(a,0,0,c.width,c.height);a.mi=c}a=a.mi}return a}
/* thumbnail of a unit or building */
/* Knights and Battering Rams change equipment with their people's age */
function modU(t,eq,h){let k=h?'H':'';if(S&&(t==='chevalier'||t==='belier')){const a=S.age[eq]||0;k=t==='chevalier'?eq?a<2?'A':'':a<2?'':'C':a<2?'B':a<3?'A':''}return UNI[t+k+'_'+eq]||UNI[t+'_'+eq]}
function pose0(t,eq,k='i',x=0,h=0){const m=modU(t,eq,h),p=new Float32Array(m.nb*12);GLR.pose(m,k,x,p,1);return[m,p]}

