/* ---------- Water: depth, swell, reflections and foam, computed on the graphics card ---------- */
const EAU=(()=>{const c=toile(64,64),G=c.getContext('webgl2',{antialias:false,alpha:true,depth:false,powerPreference:'high-performance'});if(!G)return null;const n=600,R={c,ok:false};let u={},D=null,cr=0;
 const FS=`#version 300 es
precision highp float;uniform sampler2D M,B;uniform vec4 V;uniform float T,C,F;out vec4 o;
void main(){vec2 w=V.xy+vec2(gl_FragCoord.x,V.w-gl_FragCoord.y)*V.z,p=vec2(w.x/64.+w.y/32.,w.y/32.-w.x/64.);
 vec4 m=texture(M,p/120.);float s=m.r*7.-2.+C*.3;if(s<-.05||m.b>.5||p.x<0.||p.y<0.||p.x>120.||p.y>120.)discard;if(s>0.)s*=mix(3.2,1.,F);float g=m.g*(1.-C);
 vec2 f=vec2(T*F);vec4 a=texture(B,p*.105-f*.030+vec2(T*.006,-T*.004)),b=texture(B,p.yx*.19-f*.052+vec2(-T*.011,T*.008)),e=texture(B,p*.031-f*.006+.37),q=texture(B,p*.43-f*.07+vec2(T*.013,T*.009));
 vec2 n=(a.rg-.5)*1.1+(b.rg-.5)*.9+(q.rg-.5)*.45;float big=e.b-.5;
 s+=.05*sin(T*.9+big*22.)+(q.b-.5)*.10;
 float d=(1.-exp(-max(s,0.)*.95))*(1.-.80*g);d=clamp(d+big*.22*d,0.,1.);
 vec3 k=mix(vec3(.45,.63,.55),vec3(.17,.43,.46),smoothstep(0.,.5,d));k=mix(k,vec3(.075,.275,.365),smoothstep(.42,1.,d));k=mix(k,vec3(.30,.30,.20),C*.45);
 float l=dot(n,vec2(-.75,-.45));k*=1.+l*.85;k+=vec3(.42,.55,.60)*smoothstep(.10,.55,l)*.26*(.4+.6*d);
 float ca=1.-abs(a.b+b.b-1.)*7.;k+=vec3(.75,.85,.62)*max(ca,0.)*.20*(1.-smoothstep(.1,.6,d));
 vec3 N=normalize(vec3(n*1.5,1.));float sp=pow(max(dot(N,normalize(vec3(-.36,-.24,1.))),0.),220.);k+=vec3(1.,.95,.80)*sp*.55*smoothstep(.40,.62,q.b+big*.4)*smoothstep(.05,.4,s);
 float br=smoothstep(.40,.60,q.b*.6+b.b*.4),fo=smoothstep(.20,.02,s)*smoothstep(-.04,.05,s)*(.25+.75*br)*.62;
 for(int i=0;i<2;i++){float h=fract(T*.075+big*1.6+float(i)*.5),z=(s-mix(1.05,.14,h))/.085;fo+=exp(-z*z)*sin(h*3.1416)*br*.42*(1.-.7*g)*smoothstep(.02,.16,s);}
 float r=texture(B,vec2((p.x-p.y)*.30,(p.x+p.y)*.055-T*.05*F)).b;fo+=smoothstep(.54,.76,r*.65+q.b*.35)*g*.38*F*smoothstep(.0,.2,s);
 fo=clamp(fo,0.,.92);float al=smoothstep(-.05,.10,s)*mix(.50,.97,smoothstep(0.,.62,d));k=mix(k,vec3(.93,.96,.92),fo);al=max(al,fo*smoothstep(-.02,.06,s));o=vec4(clamp(k,0.,1.)*al,al);}`;
 const tex=(i,w,d,rep)=>{G.activeTexture(G.TEXTURE0+i);G.bindTexture(G.TEXTURE_2D,G.createTexture());G.texImage2D(G.TEXTURE_2D,0,G.RGBA,w,w,0,G.RGBA,G.UNSIGNED_BYTE,d);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MAG_FILTER,G.LINEAR);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MIN_FILTER,rep?G.LINEAR_MIPMAP_LINEAR:G.LINEAR);const k=rep?G.REPEAT:G.CLAMP_TO_EDGE;G.texParameteri(G.TEXTURE_2D,G.TEXTURE_WRAP_S,k);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_WRAP_T,k);if(rep)G.generateMipmap(G.TEXTURE_2D)};
 /* swell: seamless repeating relief, with its slope */
 const houle=()=>{const L=256,h=new Float32Array(L*L),r=new Float32Array(4096).map(()=>Math.random());for(const[P,A]of[[8,.5],[16,.27],[32,.15],[64,.08]])for(let y=0;y<L;y++)for(let x=0;x<L;x++){const X=x*P/L,Y=y*P/L,a=X|0,b=Y|0,t=lis(X-a),v=lis(Y-b),z=(i,j)=>r[((i%P)+(j%P)*61+P*7)&4095];h[y*L+x]+=A*((z(a,b)*(1-t)+z(a+1,b)*t)*(1-v)+(z(a,b+1)*(1-t)+z(a+1,b+1)*t)*v)}
  const d=new Uint8Array(L*L*4),H=(x,y)=>h[(y&255)*L+(x&255)];for(let y=0;y<L;y++)for(let x=0;x<L;x++){const i=(y*L+x)*4;d[i]=borne(128+(H(x+1,y)-H(x-1,y))*1700,0,255);d[i+1]=borne(128+(H(x,y+1)-H(x,y-1))*1700,0,255);d[i+2]=borne(H(x,y)*255,0,255);d[i+3]=255}return d};
 const monter=()=>{const pr=G.createProgram();for(const[t,q]of[[G.VERTEX_SHADER,`#version 300 es
void main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0.,1.);}`],[G.FRAGMENT_SHADER,FS]]){const h=G.createShader(t);G.shaderSource(h,q);G.compileShader(h);if(!G.getShaderParameter(h,G.COMPILE_STATUS))console.error(G.getShaderInfoLog(h));G.attachShader(pr,h)}
  G.linkProgram(pr);if(!G.getProgramParameter(pr,G.LINK_STATUS))return;G.useProgram(pr);for(const k of'MBVTCF')u[k]=G.getUniformLocation(pr,k);G.uniform1i(u.M,0);G.uniform1i(u.B,1);G.bindVertexArray(G.createVertexArray());tex(1,256,houle(),1);G.enable(G.SCISSOR_TEST);if(D)tex(0,n,D);R.ok=true};
 c.addEventListener('webglcontextlost',e=>{e.preventDefault();R.ok=false});c.addEventListener('webglcontextrestored',monter);
 /* signed distance to the shore (tiles), fords, and water hidden behind a hill */
 R.masque=(ech,b)=>{const E=new Float32Array(n*n),A=new Float32Array(n*n),O=new Float32Array(n*n);for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){const X=(x+.5)/5,Y=(y+.5)/5;E[i]=S.dr[I(X|0,Y|0)]>3?-.6:ech(i=>S.T[i]%3?1:0,X,Y)+(b(X*1.3,Y*1.3)-.5)*.34-.5;A[i]=E[i]>0?99:0;O[i]=E[i]>0?0:99}
  for(const d of[A,O]){const m=(i,j,k)=>{if(d[j]+k<d[i])d[i]=d[j]+k};for(let y=1;y<n;y++)for(let x=1;x<n-1;x++){const i=y*n+x;m(i,i-1,.2);m(i,i-n,.2);m(i,i-n-1,.283);m(i,i-n+1,.283)}for(let y=n-2;y>=0;y--)for(let x=n-2;x>0;x--){const i=y*n+x;m(i,i+1,.2);m(i,i+n,.2);m(i,i+n+1,.283);m(i,i+n-1,.283)}}
  for(const d of[A,O]){for(let y=0;y<n;y++){d[y*n]=d[y*n+1];d[y*n+n-1]=d[y*n+n-2]}for(let x=0;x<n;x++){d[x]=d[n+x];d[(n-1)*n+x]=d[(n-2)*n+x]}}
  D=new Uint8Array(n*n*4);for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){const X=(x+.5)/5,Y=(y+.5)/5,v=A[i]-O[i],t=lis((Math.abs(v)-.2)/.6),s=E[i]*(1-t)+Math.min(v,5)*t;let h=0;if(s>-.6){if(S.mont.length)for(let k=.2;k<3;k+=.2)if(haut(X+k,Y+k)>32*k){h=255;break}D[i*4+1]=255*borne(ech(i=>S.T[i]===2?1:0,X,Y),0,1)}D[i*4]=borne((s+2)/7*255,0,255);D[i*4+2]=h;D[i*4+3]=255}
  cr=0;if(R.ok)tex(0,n,D)};
 /* bx: useful rectangle in screen pixels; x0,y0: top-left world point; e: world per pixel */
 R.peindre=(bx,w,h,x0,y0,e)=>{if(c.width!==w||c.height!==h){c.width=w;c.height=h}cr+=borne((S.crue?1:0)-cr,-VDT*.8,VDT*.8);const[x,y,l,k]=bx;G.viewport(0,0,w,h);G.scissor(x,h-y-k,l,k);G.uniform4f(u.V,x0,y0,e,h);G.uniform1f(u.T,(S.t+(pause?0:acc))%4000);G.uniform1f(u.C,cr);G.uniform1f(u.F,S.map?0:1);G.clearColor(0,0,0,0);G.clear(G.COLOR_BUFFER_BIT);G.drawArrays(G.TRIANGLES,0,3)};
 monter();return R})();
/* a texture carpet, bounded by a mask f(x,y) -> 0..1 in tiles */
const NM=N*5;let CAL=null;function tapis(c,n,ech,f,teinte_){const m=toile(NM,NM),q=m.getContext('2d'),d=q.createImageData(NM,NM);for(let y=0,i=3;y<NM;y++)for(let x=0;x<NM;x++,i+=4)d.data[i]=255*borne(f((x+.5)/5,(y+.5)/5),0,1);q.putImageData(d,0,0);
 const l=CAL||(CAL=toile(N*64*KT,N*32*KT)),o=l.getContext('2d');o.setTransform(1,0,0,1,0,0);o.globalCompositeOperation='source-over';o.clearRect(0,0,l.width,l.height);o.setTransform(32*KT,16*KT,-32*KT,16*KT,N*32*KT,0);o.imageSmoothingQuality='high';o.drawImage(m,0,0,N,N);o.globalCompositeOperation='source-in';o.fillStyle=n?motif(o,n,ech):teinte_;o.fillRect(0,0,N,N);if(n&&teinte_){o.globalCompositeOperation='source-atop';o.fillStyle=teinte_;o.fillRect(0,0,N,N)}c.drawImage(l,0,0)}
function bruiteur(){const T=new Float32Array(4096);for(let i=0;i<4096;i++)T[i]=rnd();const v=(x,y)=>{const a=Math.floor(x),b=Math.floor(y),u=lis(x-a),w=lis(y-b),t=(i,j)=>T[(i&63)+(j&63)*64];return(t(a,b)*(1-u)+t(a+1,b)*u)*(1-w)+(t(a,b+1)*(1-u)+t(a+1,b+1)*u)*w};return(x,y)=>v(x,y)*.6+v(x*2.1+9,y*2.1+5)*.28+v(x*4.3,y*4.3+17)*.12}
function peindreTerrain(){if(!terrain){terrain=toile(N*64*KT,N*32*KT);terre0=toile(N*32,N*16)}const c=terrain.getContext('2d'),b=bruiteur();
 const ech=(f,x,y)=>{x-=.5;y-=.5;const a=Math.floor(x),d=Math.floor(y),u=x-a,w=y-d,t=(i,j)=>f(I(borne(i,0,N-1),borne(j,0,N-1)));return(t(a,d)*(1-u)+t(a+1,d)*u)*(1-w)+(t(a,d+1)*(1-u)+t(a+1,d+1)*u)*w};
 c.save();c.setTransform(32*KT,16*KT,-32*KT,16*KT,N*32*KT,0);c.fillStyle=motif(c,'grass_dirt_02',9);c.fillRect(0,0,N,N);c.restore();
 tapis(c,'grass_03',7,(x,y)=>lis((b(x*.16,y*.16)-.42)*4)*.8);
 /* broad meadows and dry patches, so the plain is not one flat green */
 tapis(c,'',0,(x,y)=>lis((b(x*.055+4,y*.055+9)-.46)*4)*.24,'#2f5a1e');tapis(c,'',0,(x,y)=>lis((b(x*.07+50,y*.07+21)-.52)*5)*.2,'#c9b45a');
 tapis(c,'dirt_01',8,(x,y)=>lis((b(x*.13+30,y*.13+11)-.58)*7)*.7,'rgba(120,88,40,.28)');
 const dr=(x,y)=>ech(i=>S.dr[i],x,y)+(b(x*.8,y*.8)-.5)*1.1;
 tapis(c,'sand_01',8,(x,y)=>lis((2.7-dr(x,y))/1.2),'rgba(150,110,50,.16)');
 tapis(c,'shoreline_stoney_a',5,(x,y)=>S.dr[I(x|0,y|0)]>4?0:lis((1.75-dr(x,y))/.8)*lis((b(x*.45+7,y*.45+3)-.34)*6)*.95);
 tapis(c,'sand_01_wet',8,(x,y)=>lis((ech(i=>S.T[i]%3?1:0,x,y)+(b(x*1.5,y*1.5)-.5)*.2-.12)*4));
 tapis(c,'shoreline_stoney_a',5,(x,y)=>lis((ech(i=>S.T[i]===2?1:0,x,y)+(b(x*1.5,y*1.5)-.5)*.3-.3)*3)*.8);
 if(EAU)EAU.masque(ech,b);
 if(S.mont.length){const gx=(x,y)=>haut(x+.7,y)-haut(x-.7,y),gy=(x,y)=>haut(x,y+.7)-haut(x,y-.7),pr=f=>(x,y)=>{const u=gx(x,y),v=gy(x,y);return u||v?f(u/1.4,v/1.4,x,y):0};
  tapis(c,'cliff_seaside_02',6,pr((u,v,x,y)=>lis((Math.hypot(u,v)-17+(b(x*.55,y*.55)-.5)*16)/7)*.3));
  tapis(c,'grass_03',7,(x,y)=>lis(haut(x,y)/26)*.6);
  tapis(c,'cliff_01',5,(x,y)=>lis((ech(i=>S.T[i]===3?1:0,x,y)+(b(x*1.6,y*1.6)-.5)*.5-.3)*3));
  tapis(c,'',0,pr((u,v)=>lis(borne((-u*1.1-v*.45)/30,0,1))*.42),'#17301a');tapis(c,'',0,pr((u,v)=>lis(borne((u*1.1+v*.3)/36,0,1))*.27),'#f3e79a');tapis(c,'',0,(x,y)=>lis(haut(x,y)/50)*.1,'#f2e6a0');
  /* soft contact shadow at the foot, on the side away from the sun */
  tapis(c,'',0,(x,y)=>haut(x,y)>2?0:lis(Math.max(haut(x-1.2,y-.5),haut(x-2.2,y-.9)*.7)/22)*.3,'#142414')}
 for(const m of S.mont){const L=m.L+1,x0=m.x-L,y0=m.y-L,w=2*L;m.R=[x0,y0,x0+w,y0+w];m.ox=Math.floor((x0-y0-w)*32*KT+N*32*KT);m.oy=Math.floor((x0+y0)*16*KT);m.s=toile(Math.ceil(w*64*KT)+2,Math.ceil(w*32*KT)+2);m.s.getContext('2d').drawImage(terrain,-m.ox,-m.oy)}
 {const q=terre0.getContext('2d');q.clearRect(0,0,N*32,N*16);q.imageSmoothingQuality='high';q.drawImage(terrain,0,0,N*32,N*16)}CAL=null;SOL1=true;sols(0,0,N-1,N-1);SOL1=false}
let SOL1=false;
/* ground specific to each blocking tile: dark undergrowth, rock, ploughed earth, with a crisp edge */
const SOLS={bois:['forestfloor_01',5,'rgba(18,26,8,.50)','rgba(12,16,4,.75)'],pierre:['dirt_rocks_01',5,'rgba(60,58,55,.30)','rgba(40,38,34,.7)'],cuivre:['dirt_rocks_01',5,'rgba(120,62,20,.42)','rgba(66,34,12,.75)'],champ:['dirt_01',4,'rgba(96,58,22,.52)','rgba(70,42,16,.85)'],orge:['dirt_01',4,'rgba(110,72,24,.42)','rgba(80,52,18,.55)'],roseau:['dirt_01',4,'rgba(66,72,30,.48)','rgba(48,54,20,.55)']};
let ATEL=null;function sols(x0,y0,x1,y1){x0=Math.max(0,x0);y0=Math.max(0,y0);x1=Math.min(N-1,x1);y1=Math.min(N-1,y1);solsSur(terrain,x0,y0,x1,y1,null);
 /* on a hill: paint flat, then apply the paint to the relief */
 for(const m of S.mont){const[a,b,p,q]=m.R,X0=Math.max(x0,a),Y0=Math.max(y0,b),X1=Math.min(x1,p-1),Y1=Math.min(y1,q-1);if(X0>X1||Y0>Y1)continue;if(!ATEL||ATEL.width<m.s.width||ATEL.height<m.s.height)ATEL=toile(Math.max(m.s.width,ATEL?ATEL.width:0),Math.max(m.s.height,ATEL?ATEL.height:0));
  const A=Math.max(a,X0-1),B=Math.max(b,Y0-1),C=Math.min(p-1,X1+1),D=Math.min(q-1,Y1+1);solsSur(ATEL,A,B,C,D,m);gauchir(m,X0,Y0,X1,Y1)}}
function gauchir(m,x0,y0,x1,y1){const c=terrain.getContext('2d'),w=32*KT,e=16*KT,h=(x,y)=>S.h[y*(N+1)+x]*KT;c.save();for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const A=h(x,y),B=h(x+1,y),C=h(x+1,y+1),D=h(x,y+1),X=(x-y)*w+N*w,Y=(x+y)*e,a=(B-D)/(2*w);
   for(const k of A||B||C||D?[0,1]:[2]){const b=k===2?0:k?(2*C-B-D)/(2*e):(B+D-2*A)/(2*e),d=k===2?0:A&&!k||!k?A-a*X-b*Y:C-a*X-b*(Y+2*e);c.save();c.setTransform(1,-a,0,1-b,0,-d);c.beginPath();const o=.7;if(k===2){c.moveTo(X,Y-o);c.lineTo(X+w+o,Y+e);c.lineTo(X,Y+2*e+o);c.lineTo(X-w-o,Y+e)}else if(k){c.moveTo(X-w-o,Y+e-o);c.lineTo(X+w+o,Y+e-o);c.lineTo(X,Y+2*e+o)}else{c.moveTo(X-w-o,Y+e+o);c.lineTo(X+w+o,Y+e+o);c.lineTo(X,Y-o)}c.closePath();c.clip();
    const sx=Math.max(0,Math.floor(X-w-2-m.ox)),sy=Math.max(0,Math.floor(Y-2-m.oy)),sw=Math.min(m.s.width-sx,2*w+5|0),sh=Math.min(m.s.height-sy,2*e+5|0);c.drawImage(ATEL,sx,sy,sw,sh,sx+m.ox,sy+m.oy,sw,sh);c.restore()}}c.restore()}
function solsSur(T,x0,y0,x1,y1,m){const c=T.getContext('2d');c.save();c.setTransform(32*KT,16*KT,-32*KT,16*KT,N*32*KT-(m?m.ox:0),-(m?m.oy:0));c.beginPath();c.rect(x0,y0,x1-x0+1,y1-y0+1);c.clip();
 if(m){c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(m.s,0,0);c.restore()}else{for(const{R:[a,b,p,q]}of S.mont)if(x1>=a&&x0<p&&y1>=b&&y0<q){c.beginPath();c.rect(-1,-1,N+2,N+2);c.rect(a,b,p-a,q-b);c.clip('evenodd')}if(!SOL1){c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(terre0,0,0,N*64*KT,N*32*KT);c.restore()}}
 const de=(x,y)=>{const n=dans(x,y)&&S.bloc[I(x,y)];return n&&n.gis?n.vis:''};
 for(const v in SOLS){const[n,e,t]=SOLS[v],p=new Path2D();let k=0;for(let y=Math.max(0,y0-1);y<=Math.min(N-1,y1+1);y++)for(let x=Math.max(0,x0-1);x<=Math.min(N-1,x1+1);x++)if(de(x,y)===v){k=1;
   /* rounded corners only where the zone stops */
   const h=!de(x,y-1),g_=!de(x-1,y),b=!de(x,y+1),d=!de(x+1,y),r=.3;p.roundRect(x-.004,y-.004,1.008,1.008,[h&&g_?r:0,h&&d?r:0,b&&d?r:0,b&&g_?r:0]);
  }
  if(k){c.fillStyle=motif(c,n,e);c.fill(p);c.fillStyle=t;c.fill(p)}}
 c.restore()}
const solCase=n=>{if(terrain&&n)sols(n.x-1,n.y-1,n.x+1,n.y+1)};
/* slab laid exactly on the building's footprint, border in the people's colours */
const DAL={};function dalle(s,eq){const k=s+'|'+eq;if(DAL[k])return DAL[k];const c=toile(s*128+16,s*64+16),q=c.getContext('2d');q.setTransform(64,32,-64,32,s*64+8,8);q.fillStyle=motif(q,'paving_01',3.2);q.fillRect(0,0,s,s);q.fillStyle='rgba(112,88,56,.38)';q.fillRect(0,0,s,s);return DAL[k]=c}
function pt(x,y,z){const p=iso(x,y);return[p[0],p[1]-z]}
function poly(c,...p){g.fillStyle=c;g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.fill()}
const HALO={};function halo(c){if(!HALO[c]){const t=toile(128,128),q=t.getContext('2d'),G=q.createRadialGradient(64,64,0,64,64,64);G.addColorStop(0,`rgba(${c},.55)`);G.addColorStop(.35,`rgba(${c},.2)`);G.addColorStop(1,`rgba(${c},0)`);q.fillStyle=G;q.fillRect(0,0,128,128);HALO[c]=t}return HALO[c]}
function flamme(X,Y,k){const t=S.t;g.save();g.globalCompositeOperation='lighter';const r=g.createRadialGradient(X,Y-6*k,1,X,Y-6*k,30*k);r.addColorStop(0,'rgba(255,150,50,.42)');r.addColorStop(1,'rgba(255,120,30,0)');g.fillStyle=r;g.fillRect(X-30*k,Y-36*k,60*k,60*k);g.restore();
 for(let i=0;i<4;i++){const h=(21-i*4.4+Math.sin(t*9+i*2)*2.4+Math.sin(t*14+i)*1.4)*k,w=(6.4-i*1.35)*k,d=Math.sin(t*5+i*.7)*2.2*k;g.fillStyle=['rgba(176,52,18,.75)','rgba(226,96,28,.85)','rgba(247,166,58,.9)','rgba(255,236,170,.95)'][i];g.beginPath();g.moveTo(X-w,Y);g.bezierCurveTo(X-w*1.2,Y-h*.45,X-w*.1+d*.4,Y-h*.55,X+d,Y-h);g.bezierCurveTo(X+w*.5+d*.5,Y-h*.6,X+w*1.2,Y-h*.4,X+w,Y);g.quadraticCurveTo(X,Y+w*.5,X-w,Y);g.fill()}}
function ralliement(x,y,eq){const[X,Y]=iso(x,y),q=S.t*.7%1,c=COUL[eq];g.save();g.lineWidth=2;
 for(const k of[q,(q+.5)%1]){g.globalAlpha=(1-k)*.75;g.strokeStyle='#ffe2a0';g.beginPath();g.ellipse(X,Y,6+20*k,3+10*k,0,0,7);g.stroke()}
 g.globalAlpha=.34;g.fillStyle='#000';g.beginPath();g.ellipse(X+11,Y+4,14,4,.3,0,7);g.fill();g.globalAlpha=1;
 const bois=g.createLinearGradient(X-2.4,0,X+2.4,0);bois.addColorStop(0,'#b98a5a');bois.addColorStop(.45,'#8a5f3a');bois.addColorStop(1,'#4b301c');g.fillStyle=bois;g.beginPath();g.moveTo(X-2.2,Y+1);g.lineTo(X-2,Y-43);g.lineTo(X,Y-47);g.lineTo(X+2,Y-43);g.lineTo(X+2.2,Y+1);g.closePath();g.fill();
 for(const[a,b,r]of[[-5,1,3.4],[4.5,1.5,3.8],[0,3,3.6]]){const p=g.createRadialGradient(X+a-1,Y+b-2,.4,X+a,Y+b,r*1.2);p.addColorStop(0,'#cfc8b8');p.addColorStop(1,'#6d675b');g.fillStyle=p;g.beginPath();g.ellipse(X+a,Y+b,r,r*.7,0,0,7);g.fill()}
 const ecu=(m,dy)=>{const w=11.5-m,h=Y-39+m+dy,b=Y-10-m*1.5+dy;g.beginPath();g.moveTo(X-w,h);g.quadraticCurveTo(X,h-2.5,X+w,h);g.bezierCurveTo(X+w,h+13,X+w*.72,b-6,X,b);g.bezierCurveTo(X-w*.72,b-6,X-w,h+13,X-w,h);g.closePath()};
 ecu(0,1.6);g.fillStyle='#3a2717';g.fill();const or=g.createLinearGradient(X-11,Y-40,X+11,Y-10);or.addColorStop(0,'#fff0bd');or.addColorStop(.45,'#cf9f4a');or.addColorStop(1,'#7c5620');ecu(0,0);g.fillStyle=or;g.fill();
 ecu(2,0);g.fillStyle=c;g.fill();g.save();g.clip();g.fillStyle='#efe3c4';g.fillRect(X,Y-42,13,17);g.fillRect(X-13,Y-25,13,17);const l=g.createLinearGradient(X-10,0,X+10,0);l.addColorStop(0,'rgba(255,255,255,.34)');l.addColorStop(.5,'rgba(255,255,255,0)');l.addColorStop(1,'rgba(0,0,0,.36)');g.fillStyle=l;g.fillRect(X-13,Y-42,26,34);g.restore();
 g.fillStyle='#ffe9ae';g.beginPath();g.arc(X,Y-25.5,2.2,0,7);g.fill();g.restore()}
/* Walls: segment, corner or tower according to neighbours */
const lie=(x,y)=>{const b=dans(x,y)&&S.bloc[I(x,y)];return b&&(b.type==='mur'||b.type==='porte'||b.type==='tour')?1:0};
const rac=b=>{const h=lie(b.x-1,b.y)+lie(b.x+1,b.y),v=lie(b.x,b.y-1)+lie(b.x,b.y+1);return h===2&&!v?(b.x*7+b.y)%9?0:2:v===2&&!h?(b.y*7+b.x)%9?1:2:b.sens!==undefined&&!h&&!v?b.sens:2};
/* three house models, chosen once per house by its number */
const MAIS=['case_','caseb','casec'],modele=b=>b.type==='case_'&&!b.eq&&b.id?MAIS[b.id%3]:b.type;
const cleB=b=>b.type==='mur'?'mur_'+(b.r_===undefined?rac(b):b.r_)+'_'+b.eq:b.type==='porte'?(b.o>.5?'portb_':'porte_')+b.or+'_'+b.eq:modele(b)+'_'+b.eq;
const sprB=b=>SPR[cleB(b)];
/* drawbridge: o = 1 lowered, 0 raised against the Gate */
function dessPont(b,o){const{dx,dy,n}=b.pont,h0=.14,L=n+h0+.12,an=(1-o)*1.42,c=Math.cos(an)*L,z=Math.sin(an)*L*37,X=b.x+(dx>0?1-h0:dx<0?h0:1),Y=b.y+(dy>0?1-h0:dy<0?h0:1),ux=dx?0:2,uy=dx?2:0;
 const P=(k,t,e=0)=>pt(X+ux*k+dx*c*t,Y+uy*k+dy*c*t,z*t+2+e);
 if(o>.97){g.fillStyle='#0a0d0c55';g.beginPath();[[0,0],[1,0],[1,1],[0,1]].forEach(([k,t],i)=>{const p=P(k,t,-9);i?g.lineTo(...p):g.moveTo(...p)});g.fill()}
 const nb=Math.round(L*5);for(let i=0;i<nb;i++)poly(['#7d5a34','#6d4c2a','#87633b','#745230'][i*7%4],P(0,i/nb),P(1,i/nb),P(1,(i+.9)/nb),P(0,(i+.9)/nb));
 for(const k of[0,.94]){poly('#4b3219',P(k,0,2),P(k+.06,0,2),P(k+.06,1,2),P(k,1,2))}
 const e=[P(0,1),P(1,1)];poly('#3d2814',e[0],e[1],[e[1][0],e[1][1]+3],[e[0][0],e[0][1]+3]);
 g.strokeStyle='#2b2a28';g.lineWidth=1.6;g.setLineDash([3,1.6]);for(const k of[.03,.97]){const a=pt(X+ux*k,Y+uy*k,44),d=P(k,.93,3);g.beginPath();g.moveTo(...a);g.quadraticCurveTo((a[0]+d[0])/2,(a[1]+d[1])/2+7*o,d[0],d[1]);g.stroke()}g.setLineDash([])}
/* the Gate is long: drawn in slices so troops pass properly in front of or behind it */
const HMUR=1.17;
function trancheP([b,k]){const s=sprB(b),c=centre(b),f=iso(...c),m=b.or?3-k:k,a=k?0:0,x0=m?(m-2)*32:s.x,x1=m<3?(m-1)*32:s.x+s.w,im=mip(s.im,s.w),e=im.width/s.w;g.drawImage(im,(x0-s.x)*e,0,(x1-x0)*e,im.height,f[0]+x0,f[1]+s.y*HMUR,x1-x0+(m<3?.6:0),s.h*HMUR);if(k===3)etatBat(b,f,-s.y*HMUR)}
const pose_=(s,im,X,Y,e=1)=>g.drawImage(mip(im,s.w*e),X+s.x*e,Y+s.y*e,s.w*e,s.h*e);
const ombre=(s,X,Y,e=1)=>g.drawImage(s.om,X+s.o[0]*e,Y+s.o[1]*e,s.o[2]*e,s.o[3]*e);
/* underfoot: slab and shadow */
function solBat(b){const f=iso(b.x,b.y),s=b.s;if(b.type==='mur'||b.type==='porte'){const q=iso(...centre(b));if(b.prog>=1)ombre(sprB(b),q[0],q[1]);else{poly('#6b513799',iso(b.x,b.y),iso(b.x+b.ex,b.y),iso(b.x+b.ex,b.y+b.ey),iso(b.x,b.y+b.ey))}return}if(b.type==='champ'){losange(g,b.x,b.y,s);g.fillStyle='#6b513799';g.fill();g.strokeStyle='#4a3520';g.lineWidth=2;g.stroke();return}
 g.drawImage(dalle(s,b.eq),f[0]-s*32-4,f[1]-4,s*64+8,s*32+8);if(b.prog>=1)ombre(sprB(b),f[0],f[1]+s*16)}
let BOUF=null;function bouffee(X,Y,r,a,c){if(!BOUF){BOUF=['46,40,37','226,220,210','170,192,222','20,17,17'].map(c=>{const t=toile(64,64),q=t.getContext('2d'),d=q.createRadialGradient(32,32,2,32,32,32);d.addColorStop(0,`rgba(${c},.85)`);d.addColorStop(.5,`rgba(${c},.4)`);d.addColorStop(1,`rgba(${c},0)`);q.fillStyle=d;q.fillRect(0,0,64,64);return t})}
 const o=g.globalAlpha;g.globalAlpha=o*a;g.drawImage(BOUF[c],X-r,Y-r,2*r,2*r);g.globalAlpha=o}
/* smoke outlets, as fractions of the building image: [Franks, Okhran], 0 where there is no chimney */
const FUM={cour:[[.336,.063],0],atelier:[[.514,.022],0]},PIG={univ:4,moulin:3,foyer:6,eglise:5,temple:5,chateau:5,cour:3,grenier:4,case_:2,tour:1};
/* pigeons and doves: 8 wingbeats then 3 resting poses, in three plumages, drawn once */
const OIS=(()=>{const c=toile(11*96,3*96),q=c.getContext('2d');[['#8b95a3','#5d6673','#c3cad3','#3f6b62','#39424e'],['#f4efe4','#cfc8b8','#ffffff','#e9e2d2','#a9a190'],['#8a6a4e','#5b4331','#bb9c7c','#6d4a3a','#33261d']].forEach(([co,om,cl,cou,bo],l)=>{for(let k=0;k<11;k++){q.save();q.translate(k*96+48,l*96+52);q.lineJoin=q.lineCap='round';
  const E=(x,y,a,b,r,f)=>{q.fillStyle=f;q.beginPath();q.ellipse(x,y,a,b,r,0,7);q.fill()},P=(f,...p)=>{q.fillStyle=f;q.beginPath();q.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=4)q.quadraticCurveTo(p[i],p[i+1],p[i+2],p[i+3]);q.closePath();q.fill()};
  const vol=k<8;
  if(vol){const a=Math.sin(k/8*6.2832),h=-34*a,aile=(dx,f,g_,m)=>{P(f,9+dx,-4,4+dx,h*.7*m-6,-7+dx,h*m-4,-13+dx,h*.75*m,-15+dx,h*.42*m,-13+dx,h*.2*m,-9+dx,0);q.strokeStyle=g_;q.lineWidth=1.6;for(let i=0;i<4;i++){q.beginPath();q.moveTo(3-i*3+dx,-3);q.quadraticCurveTo(-2-i*3+dx,h*.45*m,-8-i*2+dx,h*(.86-i*.17)*m-1);q.stroke()}};
   aile(5,om,bo,.86);P(om,-13,-2,-24,-5,-33,-5,-34,0,-32,5,-24,4,-13,4);q.strokeStyle=bo;q.lineWidth=2.4;q.beginPath();q.moveTo(-31,-4);q.lineTo(-31,4);q.stroke();E(0,0,17,7.6,-.06,co);E(1,3,13,4.4,-.06,cl);E(15,-3,7,5.6,-.3,cou);E(20,-5,5.4,4.9,0,co);P('#d9a441',24.5,-6,30,-5,29,-3.6,26,-3,24.5,-3.4);E(21.6,-6.2,1.3,1.3,0,'#1a1310');aile(0,co,om,1)}
  else{const p=k-8;q.strokeStyle='#b4553f';q.lineWidth=2;q.beginPath();q.moveTo(-1,9);q.lineTo(-1,17);q.moveTo(4,9);q.lineTo(4,17);q.stroke();
   P(om,-10,1,-22,6,-29,13,-27,16,-24,17,-16,12,-6,9);E(0,2,14,9.6,-.35,co);E(6,3,8,7,-.5,cl);P(om,6,-3,-4,-8,-12,2,-18,9,-22,13,-10,12,4,8);q.strokeStyle=bo;q.lineWidth=2;q.beginPath();q.moveTo(-5,9);q.lineTo(-9,2);q.moveTo(-10,10);q.lineTo(-13,5);q.stroke();
   const[x,y,r]=p===0?[12,-13,0]:p===1?[17,9,1.1]:[8,-13,0],f=p===2?-1:1;P(cou,3,-3,(x+4)*.6,y*.75,x-5,y+1,x,y+5,x+5,y+2,x+3,y*.3+3,11,4);E(x,y,5.6,5.2,0,co);q.save();q.translate(x,y);q.rotate(r);q.scale(f,1);P('#d9a441',4.6,-1.6,10,0,9.6,1.6,7,2,4.6,1.8);E(1.8,-1.2,1.3,1.3,0,'#1a1310');q.restore()}
  q.restore()}});const a=toile(c.width/2,c.height/2),z=a.getContext('2d');z.imageSmoothingQuality='high';z.drawImage(c,0,0,a.width,a.height);return a})();
let VOLS=[];const oiseau=(x,y,k,l,sens,e)=>{g.save();g.translate(x,y);g.scale(sens*e,e);g.drawImage(OIS,k*48,l*48,48,48,-13,k<8?-14:-18.6,26,26);g.restore()};
/* perches: the top of the roof, read from the building's silhouette */
function perchoirs(s,n){if(s.per)return s.per;const l=[];for(let i=0;i<n;i++){let x=Math.round(s.mw*(.24+.52*(n>1?((i*.618+.13)%1):.5))),y=0;while(y<s.mh-1&&s.ma[y*s.mw+x]<200)y++;l.push([s.x+x,s.y+y+1])}return s.per=l}
function oiseaux(b,f,top,w){const o=PIG[b.type];if(!o||!b.id||cam.z<.45)return;const sp=sprB(b),l=perchoirs(sp,o),peur=b.mal>0||b.pv<b.max*.5;if(!b.ois)b.ois=l.map((p,i)=>({e:i%2?1:0,a:i*.5+b.id,s:1,x:0}));
 l.forEach((p,i)=>{const u=b.ois[i],T=(S.t+b.id*7.7+i*1.1)%38,v=peur||T<13?1:0;u.e=borne(u.e+(v?VDT/2.2:-VDT/2.8),0,1);const n=(b.id+i*2)%5,pl=n<2?0:n<4?1:2,e=lis(u.e);
  if(u.e<=0){const h=(S.t*.55+i*2.3+b.id)%7,k=h<.5||h>.8&&h<1.2?9:h>4&&h<5.2?10:8;oiseau(f[0]+p[0],f[1]+p[1],k,pl,(b.id+i)%2?1:-1,.62);u.x=0;return}
  u.a+=VDT*(.75+.06*i);const cx=Math.cos(u.a),X=f[0]+p[0]*(1-e)+cx*(w*.62+26+i*5)*e,Y=f[1]+p[1]*(1-e)+(-top-34-i*7+Math.sin(u.a)*(w*.22+10))*e,d=u.x?X-u.x:0;if(Math.abs(d)>.02)u.s=d>0?1:-1;u.x=X;
  /* flaps in bursts, glides in between, brakes when landing */
  const pl_=e>.95&&(S.t*.45+i*.37)%1>.6,k=pl_?1:((S.t*(e<.95?34:25)+i*3)|0)%8;VOLS.push([X,Y,k,pl,u.s,.62+.1*e*(1+Math.sin(u.a)*.6)])})}
/* chimneys and openings, as fractions of the building's image, for each people; 0 where the roof has no chimney */
const CHEM={forge:[[.484,.248],[.475,.02]],case_:[[.727,.094],0],caseb:[[.488,.032],0],casec:[[.717,.17],0],foyer:[[.475,.491],0]},
 FEN=[[[.15,.24],[.3,.28],[.56,.3],[.72,.27],[.86,.24]],[[.17,.28],[.33,.3],[.62,.3],[.8,.26],[.17,.52],[.33,.55],[.62,.54],[.8,.51]]];
/* share of Villagers at work: the city smokes and stirs all the more */
const ACTI={t:0,v:[0,0]};function activite(eq){if(ACTI.s!==S||S.t>ACTI.t+1){ACTI.s=S;ACTI.t=S.t;const n=[0,0];for(const u of S.ents)if(u.u&&u.type==='batisseur'&&u.trav)n[u.eq]++;ACTI.v=n.map(x=>Math.min(1,x/14))}return ACTI.v[eq]}
let LUE=null;function lueur(x,y,r,a){if(!LUE){LUE=toile(64,64);const q=LUE.getContext('2d'),d=q.createRadialGradient(32,32,0,32,32,32);d.addColorStop(0,'rgba(255,206,110,1)');d.addColorStop(.28,'rgba(255,140,44,.62)');d.addColorStop(1,'rgba(255,90,20,0)');q.fillStyle=d;q.fillRect(0,0,64,64)}g.globalAlpha=a;g.drawImage(LUE,x-r,y-r,2*r,2*r)}
const vac=(t,i)=>.72+.16*Math.sin(t*9.1+i*2.3)+.12*Math.sin(t*17.3+i*4.1);
function foyers(b,f,sp,t){const o=g.globalAlpha,px=p=>[f[0]+sp.x+p[0]*sp.w,f[1]+sp.y+p[1]*sp.h];
 if(b.type==='tour'){g.globalCompositeOperation='lighter';FEN[b.eq].forEach((p,i)=>{const[x,y]=px(p),v=vac(t,i);lueur(x,y,8.5,o*v*.75);g.globalAlpha=o*v;g.fillStyle='#ff9a35';g.beginPath();g.ellipse(x,y,1.5,2.9,0,0,7);g.fill();
   /* the flame dances in the opening */
   const h=2.6+1.7*vac(t*1.3,i+3);g.fillStyle='#ffe9a0';g.beginPath();g.moveTo(x-1.1,y+2.6);g.quadraticCurveTo(x-1.2,y,x+Math.sin(t*11+i)*.7,y+2.6-h);g.quadraticCurveTo(x+1.2,y,x+1.1,y+2.6);g.fill()});g.globalCompositeOperation='source-over'}
 else if(b.type==='forge'&&b.eq){const[x,y]=px([.42,.41]),v=vac(t,1);g.globalCompositeOperation='lighter';lueur(x,y,11+7*b.fu,o*v*(.4+.55*b.fu));g.globalCompositeOperation='source-over'}
 g.globalAlpha=o;
 const c=CHEM[modele(b)];if(!c||!c[b.eq])return;const[X,Y]=px(c[b.eq]),pro=cam.z<.55?2:1;
 if(b.type==='forge'){const n=(26/pro)|0,k=.72+.28*b.fu;for(let i=0;i<n;i++){const q=(t*.2+i/n)%1;bouffee(X+Math.sin(q*4+i*2.1)*(2+5*q)+q*q*34,Y-q*(78+52*b.fu),5+q*(19+15*b.fu),k*Math.min(1,q*9)*Math.pow(1-q,.5),3)}
  if(b.fu>.05){g.fillStyle='#ffc04a';for(let i=0;i<8;i++){const q=(t*.9+i*.125)%1;g.globalAlpha=o*b.fu*(1-q);g.fillRect(X+Math.sin(i*2.4+q*5)*6*q+q*q*12,Y-q*34,1.7,1.7)}g.globalAlpha=o}}
 else{const F=b.type==='foyer',a=.48+.34*activite(b.eq)+(F?.12:0),n=((F?14:10)/pro)|0;for(let i=0;i<n;i++){const q=(t*.12+i/n)%1;bouffee(X+Math.sin(q*5+i*2)*3+q*q*22,Y-q*(F?72:46),(F?5:3.6)+q*(F?18:12),a*Math.min(1,q*6)*Math.pow(1-q,.7),2)}}}
/* the Mill sails turn in their plane, faster when the Fields are being worked */
function ailes(g,x,y,a,e=1){g.save();g.translate(x,y);g.strokeStyle='#4a3421';g.lineWidth=4.4*e;g.beginPath();g.moveTo(-6*e,-3*e);g.lineTo(2*e,1*e);g.stroke();g.transform(-.89*e,.45*e,0,-1*e,2*e,1*e);g.rotate(a);
 for(let i=0;i<4;i++){g.rotate(Math.PI/2);g.fillStyle=i%2?'#e9dcbf':'#dccba6';g.beginPath();g.moveTo(9,1);g.lineTo(37,1);g.lineTo(37,11);g.quadraticCurveTo(23,9,9,10);g.fill();g.strokeStyle='#5d4229';g.lineWidth=.8;g.beginPath();for(let k=9;k<=37;k+=5.6){g.moveTo(k,0);g.lineTo(k,10.6)}g.moveTo(9,10);g.quadraticCurveTo(23,9,37,11);g.moveTo(9,5.4);g.lineTo(37,5.8);g.stroke();g.strokeStyle='#4a3421';g.lineWidth=2;g.beginPath();g.moveTo(0,0);g.lineTo(38.5,0);g.stroke()}
 g.fillStyle='#3a2817';g.beginPath();g.arc(0,0,3.4,0,7);g.fill();g.fillStyle='#8a6844';g.beginPath();g.arc(0,0,1.7,0,7);g.fill();g.restore()}
const MOY=[.7,.375];
/* pigeons pecking at the ground near living areas; they dart away when fighting breaks out */
const SOL={foyer:5,grenier:3,moulin:4,case_:1};function picore(b){const n=SOL[b.type];if(!n||cam.z<.55||b.mal>0||b.pv<b.max*.5||S.t-(S.alerte||-99)<8)return;for(let i=0;i<n;i++){const T=S.t*.05+i*.37+b.id*.21,k=T|0,q=lis(borne((T%1-.8)*5,0,1)),h=m=>{const v=Math.sin((m+i*13+b.id*7)*12.9898)*43758.5;return v-Math.floor(v)},A=h(k),B_=h(k+1),t=A+(B_-A)*q,p=iso(b.x+b.s*(.08+.84*t),b.y+b.s+.22+.35*h(i)),m=q>0&&q<1,j=(S.t*2.2+i*1.7)%3;oiseau(p[0],p[1]-(m?Math.abs(Math.sin(S.t*14))*1.5:0),j<1.6&&!m?9:8,(b.id+i*2)%3,m?(B_>A?-1:1):(b.id+i)%2?1:-1,.5)}}
function vieBat(b,f,top){const sb=sprB(b),w=b.s*32,t=S.t+b.x*1.7+b.y,p=FUM[b.type]&&FUM[b.type][b.eq],trav=b.file&&b.file.length>0;
 b.fu=borne((b.fu||0)+(trav?.03:-.012),0,1);
 if(p&&b.fu>0){const X=f[0]+sb.x+p[0]*sb.w,Y=f[1]+sb.y+p[1]*sb.h,n=b.type==='atelier'?16:14;for(let i=0;i<n;i++){const q=(t*.22+i/n)%1;bouffee(X+Math.sin(q*4+i*2)*4+q*q*30,Y-q*105,4+q*20,b.fu*Math.min(1,q*7)*Math.pow(1-q,.7),b.type==='atelier'?0:1)}}
 foyers(b,f,sb,t);picore(b);
 if(b.type==='moulin'){b.vit=(b.vit===undefined?.5:b.vit)+((b.pv<b.max*.25?0:.45+1.15*activite(b.eq))-(b.vit===undefined?.5:b.vit))*Math.min(1,VDT);b.ail=(b.ail||b.id)+VDT*b.vit;ailes(g,f[0]+sb.x+MOY[0]*sb.w,f[1]+sb.y+MOY[1]*sb.h,b.ail)}
 oiseaux(b,f,top,w);
 if(b.cht){if(b.cht===1)b.cht=S.t+1;const q=(S.t+1-b.cht)/1.1;if(q>=1)b.cht=0;else for(let i=0;i<14;i++){const a=i*.449;bouffee(f[0]+Math.cos(a)*w*(.75+q*.5),f[1]+Math.sin(a)*w*(.4+q*.25)-q*8,10+q*16,(1-q)*.8,1)}}}
/* flat ground of the building: the four corners and the volume, at its centre's height, so the base and the walls coincide */
const coinB=(b,f,p,q,z=0)=>{const u=p-b.ex/2,v=q-b.ey/2;return[f[0]+(u-v)*32,f[1]+(u+v)*16-z]};
function boite(b,f,h,m=.35){const e=b.ex+m,y=b.ey+m,A=(p,q,z)=>coinB(b,f,p,q,z);g.beginPath();[A(-m,y,0),A(e,y,0),A(e,-m,0),A(e,-m,h),A(-m,-m,h),A(-m,y,h)].forEach((p,i)=>g[i?'lineTo':'moveTo'](...p));g.closePath()}
const SUIE=new WeakMap;function suie(im){let t=SUIE.get(im);if(!t){t=toile(im.width,im.height);const q=t.getContext('2d'),w=im.width,h=im.height;q.drawImage(im,0,0);q.globalCompositeOperation='source-atop';q.fillStyle='rgba(58,38,25,.36)';q.fillRect(0,0,w,h);for(let i=0;i<9;i++){const x=(i*.37+.13)%1*w,y=(i*.61+.2)%1*h,r=w*(.1+(i%3)*.05),G=q.createRadialGradient(x,y,0,x,y,r);G.addColorStop(0,'rgba(34,22,15,.62)');G.addColorStop(1,'rgba(34,22,15,0)');q.fillStyle=G;q.fillRect(0,0,w,h)}SUIE.set(im,t)}return t}
const etape=p=>p<.25?0:p<.5?1:p<.8?2:3,blesB=b=>{const k=b.pv/b.max;return k>.75?0:k>.5?1:k>.28?2:k>.12?3:4};
function dessBat(b){const{s,eq}=b,f=iso(...centre(b)),mur=b.type==='mur',mu=mur||b.type==='porte',ch=b.type==='champ',sp=ch?SPR.champ_0:sprB(b);let top=ch?18:-sp.y*(mu?HMUR:1);
 if(!ch){const ks=mur&&sp===SPR['mur_2_'+eq]?1.17:1,hm=ks*(mu?HMUR:1),W_=sp.w*ks,sh=sp.h*hm,im=mip(sp.im,sp.w*ks),X=f[0]+sp.x*ks,Y=f[1]+sp.y*hm;
  if(b.prog>=1){g.drawImage(im,X,Y,W_,sh);const d=blesB(b);if(d&&!mur){const a=g.globalAlpha;g.globalAlpha=a*[0,.28,.55,.8,.95][d];g.drawImage(suie(im),X,Y,W_,sh);g.globalAlpha=a}
   if(b.mal>0){g.globalCompositeOperation='lighter';g.globalAlpha=.2;g.drawImage(im,X,Y,W_,sh);g.globalAlpha=1;g.globalCompositeOperation='source-over'}if(!mu)vieBat(b,f,top)}
  else{b.cht=1;const e=etape(b.prog),a=g.globalAlpha;if(!mu)solChantier(b,f,e);if(e){const h=top*[0,.14,.5,.84][e];g.save();boite(b,f,h);g.clip();g.drawImage(im,X,Y,W_,sh);g.restore()}else if(mu){g.save();boite(b,f,top*.08);g.clip();g.drawImage(im,X,Y,W_,sh);g.restore()}
   g.globalAlpha=a;if(!mu&&e>1)echafaud(b,f,top*(e===2?.62:.9),e);
   if(b.eta!==e){if(b.eta!==undefined&&e>b.eta)b.tpo=S.t;b.eta=e}const q=(S.t-(b.tpo===undefined?-9:b.tpo))/1.1;if(q<1)for(let i=0;i<7;i++){const p=coinB(b,f,(i*.37%1)*b.ex,(i*.61%1)*b.ey);bouffee(p[0],p[1]-6-q*14,(7+i%3*3)*(1+q),.4*(1-q),1)}}}
 etatBat(b,f,top)}
/* step 1: stripped ground, stakes and lines, pile of materials; they stay around the following steps */
function solChantier(b,f,e){const A=(p,q,z=0)=>coinB(b,f,p,q,z),w=b.ex,h=b.ey;g.fillStyle='#6b4e33';g.globalAlpha*=.9;g.beginPath();[A(0,0),A(w,0),A(w,h),A(0,h)].forEach((p,i)=>g[i?'lineTo':'moveTo'](...p));g.closePath();g.fill();
 for(let i=0;i<10*w;i++){const p=A((i*.618%1)*w,(i*.382+i*i*.07)%1*h);g.fillStyle=i%3?'#59402a':'#836243';g.fillRect(p[0]-2,p[1]-1,4,1.6)}
 if(e<2){const c=[[0,0],[w,0],[w,h],[0,h]];g.strokeStyle='#e4d3a8';g.lineWidth=.9;g.beginPath();c.forEach(([p,q],i)=>g[i?'lineTo':'moveTo'](...A(p,q,8)));g.closePath();g.stroke();for(const[p,q]of c){const a=A(p,q);g.fillStyle='#7d5835';g.fillRect(a[0]-.4,a[1]-11,1.8,11.5);g.fillStyle='#c39a66';g.fillRect(a[0]-.9,a[1]-11,1.8,11)}}
 if(e<1){const r=A(w*.32,h*.66),t=A(w*.7,h*.4);for(let i=0;i<6;i++){const x=r[0]+(i%3-1)*3+(i>2?1.5:0),y=r[1]-(i>2?5:0);g.strokeStyle='#7a5433';g.lineWidth=4.6;g.lineCap='round';g.beginPath();g.moveTo(x-10,y-3);g.lineTo(x+10,y+5);g.stroke();g.strokeStyle='#b1824f';g.lineWidth=2.4;g.stroke()}g.lineCap='butt';for(let i=0;i<8;i++){const x=t[0]+(i%4-1.5)*8+(i>3?4:0),y=t[1]+(i%2)*3-(i>3?6:0);g.fillStyle='#8a8272';g.fillRect(x-4,y-4,8,6.5);g.fillStyle='#bcb4a3';g.fillRect(x-4,y-4,8,3.6)}}}
/* scaffolding: poles, platforms and cross-braces on the two visible faces */
function echafaud(b,f,h,e){const A=(p,q,z=0)=>coinB(b,f,p,q,z),w=b.ex,H=b.ey,m=-.22,n=Math.max(2,Math.round(h/34));
 const F=[[t=>[t*w,H+m],w,'#b98f5e',[0,.2]],[t=>[w+m,H-t*H],H,'#94693f',[.2,0]]];
 for(const[P,L,c,o]of F){const k=Math.max(1,Math.round(L*.75)),pl=z=>{const a=P(0),d=P(1),u=A(...a,z),v=A(...d,z),x=A(d[0]+o[0],d[1]+o[1],z),y=A(a[0]+o[0],a[1]+o[1],z);poly('#c9a271',u,v,x,y);poly(c,y,x,[x[0],x[1]+2.4],[y[0],y[1]+2.4])};
  for(let i=0;i<=k;i++){if(e===3&&i%2&&k>1)continue;const p=P(i/k),u=A(...p),v=A(...p,h+3);const G=g.createLinearGradient(u[0]-1.4,0,u[0]+1.4,0);G.addColorStop(0,'#cda674');G.addColorStop(1,'#7d5835');g.fillStyle=G;g.fillRect(u[0]-1.4,v[1],2.8,u[1]-v[1])}
  for(let z=1;z<=n;z++)if(e<3||z===n)pl(h*z/n-4)}}
/* damage in four stages: cracks and wisps of smoke, first fires, blaze, inferno */
function etatBat(b,f,top){const s=b.s,d=b.prog>=1&&b.type!=='mur'?blesB(b):0;if(d){const P=[[-.2,.38],[.22,.5],[.02,.68],[-.3,.62],[.32,.3],[-.05,.3]],n=[0,0,2,4,6][d],k=[0,0,.42,.62,.85][d]+s*.1;
  for(let i=0;i<n;i++)flamme(f[0]+P[i][0]*s*32,f[1]-P[i][1]*top*.85+6,k*(1-i*.07));
  const m=[0,2,4,6,8][d];for(let i=0;i<m;i++){const q=(S.t*(.22+d*.03)+i/m)%1;bouffee(f[0]+P[i%6][0]*s*26+Math.sin(q*4+i)*6+q*20,f[1]-top*.6-q*(38+d*16),(5+d*1.6)*(1+q*1.6),[0,.28,.42,.55,.7][d]*(1-q),d>2?3:0)}}
 if(sel.includes(b)||b.pv<b.max)vie(f[0],f[1]-top-8,b.type==='mur'?20:Math.max(s,b.ex*.7,b.ey*.7)*22,b)}
/* collapse: the building sinks into a cloud, then smoking rubble, then ashes fading away */
function dessChute(r){const b=r.b,t=S.t-r.t,f=iso(...centre(b)),sp=sprB(b),k=t/1.5;if(sp&&k<1){const top=-sp.y,d=k*k*top*1.05;g.save();boite(b,f,top*1.3,.8);g.clip();g.globalAlpha=1-k*.25;g.drawImage(suie(mip(sp.im,sp.w)),f[0]+sp.x+Math.sin(t*40)*2*(1-k),f[1]+sp.y+d,sp.w,sp.h);g.restore()}
 const q=t/4.5;if(q<1){const n=b.type==='mur'?5:9+b.s*3;for(let i=0;i<n;i++){const a=i*2.4,R=(b.type==='mur'?12:b.s*15)*(.35+q*1.1)*(.6+i%3*.25);bouffee(f[0]+Math.cos(a)*R*1.3,f[1]+Math.sin(a)*R*.5-8-q*(24+i%4*12),(10+b.s*3)*(.7+q*1.5),.62*(1-q)*Math.min(1,t*4),i%3?1:0)}}}
function solRuine(r){const b=r.b,t=S.t-r.t;if(t<.7)return;const f=iso(...centre(b)),w=Math.max(b.ex,b.ey),R=w*27,v=Math.min(1,(t-.7)*2)*borne((46-t)/12,0,1),x=borne((26-t)/8,0,1);g.save();g.globalAlpha=v*.75;g.save();g.translate(f[0],f[1]);g.scale(1,.5);const G=g.createRadialGradient(0,0,R*.2,0,0,R*1.15);G.addColorStop(0,'#3a322b');G.addColorStop(.6,'#574d43');G.addColorStop(1,'rgba(90,82,75,0)');g.fillStyle=G;g.beginPath();g.arc(0,0,R*1.15,0,7);g.fill();g.restore();
 for(let i=0;i<w*8;i++){const p=coinB(b,f,.2+(i*.618%1)*(b.ex-.4),.2+((i*.755+.3)%1)*(b.ey-.4)),z=2.5+(i*7%5);g.globalAlpha=v*x;if(i%4===3){g.strokeStyle='#4a3524';g.lineWidth=3;const a=i*1.3;g.beginPath();g.moveTo(p[0]-Math.cos(a)*8,p[1]-Math.sin(a)*4-2);g.lineTo(p[0]+Math.cos(a)*8,p[1]+Math.sin(a)*4-4);g.stroke();g.strokeStyle='#7b5a3b';g.lineWidth=1.6;g.stroke()}else{poly('#5f574b',[p[0]-z,p[1]+1],[p[0]-z*.5,p[1]-z],[p[0]+z*.7,p[1]-z*.8],[p[0]+z,p[1]+1],[p[0],p[1]+z*.5]);poly('#8d8374',[p[0]-z*.8,p[1]],[p[0]-z*.4,p[1]-z],[p[0]+z*.6,p[1]-z*.8],[p[0]+z*.2,p[1]-z*.1])}}
 if(t<18){g.globalCompositeOperation='lighter';for(let i=0;i<w*3;i++){const p=coinB(b,f,(i*.41+.2)%1*b.ex,(i*.73+.1)%1*b.ey),u=.5+.5*Math.sin(S.t*3+i*2);g.globalAlpha=u*.7*(1-t/18);g.drawImage(halo('255,110,40'),p[0]-7,p[1]-5,14,9)}}g.restore();
 if(t<24)for(let i=0;i<3+w;i++){const q=(S.t*.16+i/(3+w))%1,p=coinB(b,f,(i*.37+.2)%1*b.ex,(i*.53+.2)%1*b.ey);bouffee(p[0]+q*18+Math.sin(q*5+i)*4,p[1]-q*64,5+q*13,.36*(1-q)*(1-t/24),0)}}
function vie(x,y,w,e){g.fillStyle='#120c08d0';g.fillRect(x-w/2-1,y-1,w+2,6);const k=e.pv/e.max;g.fillStyle=e.eq?'#ff5468':k>.5?'#5fe0a0':'#ffb840';g.fillRect(x-w/2,y,w*borne(k,0,1),4)}
const HV={belier:78,trebuchet:100,onagre:60};
/* health bars: above the head, and drawn after all units so they are never hidden */
function vieU(u){if(u.mort)return;const se=sel.includes(u);if(!se&&u.pv>=u.max&&!(u.foi<1&&!u.eq))return;const[px,py]=iso(u.vx,u.vy),mo=gros(u.type),y=py-(HV[u.type]||(mo?71:49))*KU-8;if(se||u.pv<u.max)vie(px,y,mo?26:18,u);if(u.foi<1&&!u.eq){g.fillStyle='#120c08d0';g.fillRect(px-10,y-6,20,4);g.fillStyle='#ffe27a';g.fillRect(px-9,y-5,18*u.foi,2)}}
/* height bonus active: a nearby enemy is clearly lower */
function perche(u){if(!(u.tco>S.t)){u.tco=S.t+.4+Math.random()*.1;u.col=!!U[u.type].arme&&!U[u.type].foi&&S.ents.some(e=>e.eq!==u.eq&&e.vif&&Math.abs(e.x-u.x)<9&&Math.abs(e.y-u.y)<9&&pente(u,e)>1)}return u.col}
/* units the box being drawn would select */
let PRESEL=null;
function dessUnite(u){const[px,py]=iso(u.vx,u.vy),mo=gros(u.type),F=fm(u.type),se=!u.mort&&sel.includes(u);
 if(!u.mort&&perche(u)){const r=(mo?30:19)*KU*1.25,v=.75+.2*Math.sin(S.t*3+u.id);g.save();g.globalCompositeOperation='lighter';g.globalAlpha=.8*v;g.drawImage(halo('255,205,90'),px-r*1.5,py-r*.75,r*3,r*1.5);g.globalAlpha=.32*v;g.drawImage(halo('255,214,120'),px-r,py-r*2.6,r*2,r*3);g.globalAlpha=.9;g.strokeStyle='#ffd766';g.lineWidth=1.3;g.beginPath();g.ellipse(px,py,r,r/2,0,0,7);g.stroke();g.restore()}
 if(!u.mort){g.beginPath();g.ellipse(px,py,(U[u.type].engin?30:mo?25:12)*KU,(U[u.type].engin?15:mo?12.5:6)*KU,0,0,7);if(se){g.fillStyle=u.eq?'#ff546838':'#ffe9a838';g.fill();g.strokeStyle=u.eq?'#ff5468':'#fff3b8';g.lineWidth=2.2}else if(SURV===u||PRESEL&&PRESEL.has(u)){g.fillStyle=u.eq?'#ff546826':'#ffffff26';g.fill();g.strokeStyle=u.eq?'#ff7f8e':'#ffffffd0';g.lineWidth=1.8}else{g.strokeStyle=u.eq?'#ff546899':'#52dcd888';g.lineWidth=1.2}g.stroke()}
 if(u.mort)g.globalAlpha=borne((3-u.mort)/1.2,0,1);
 if(gl3()&&u.ce){const a=[px-F.ax*KU,py-F.ay*KU,F.w*KU,F.h*KU];g.drawImage(AT,...u.ce,...a);if(u.mal>.05&&!u.mort){g.globalCompositeOperation='lighter';g.globalAlpha=.35;g.drawImage(AT,...u.ce,...a);g.globalCompositeOperation='source-over'}}
 g.globalAlpha=1;
 if(se&&!u.eq)for(const k in GRP)if(GRP[k].includes(u)){g.font='bold 10px Verdana,sans-serif';g.lineWidth=2.5;g.strokeStyle='#120c08';g.fillStyle='#ffe9a8';g.strokeText(k,px+(mo?16:9),py+5);g.fillText(k,px+(mo?16:9),py+5);break}}
function dessBete(u){const[px,py]=iso(u.vx,u.vy),F=fm(u.type);if(u.vif&&u.mai>=0){g.beginPath();g.ellipse(px,py,11,5.5,0,0,7);g.strokeStyle=u.mai?'#ff5468bb':'#52dcd8bb';g.lineWidth=1.4;g.stroke()}if(u.vif&&u.pv<u.max){g.fillStyle='#120c08d0';g.fillRect(px-13,py-34,26,5);g.fillStyle='#e2574a';g.fillRect(px-12,py-33,24*u.pv/u.max,3)}
 if(gl3()&&u.ce)g.drawImage(AT,...u.ce,px-F.ax*KU,py-F.ay*KU,F.w*KU,F.h*KU);if(!u.vif&&u.g.q<u.g.max){g.fillStyle='#120c08d0';g.fillRect(px-10,py-26,20,5);g.fillStyle='#ffb25c';g.fillRect(px-9,py-25,18*u.g.q/u.g.max,3)}}
/* coloured silhouette for units hidden by a building or a tree */
function silhouette(u){const[px,py]=iso(u.vx,u.vy),F=fm(u.type);g.globalAlpha=.55;g.drawImage(AT,...u.cs,px-F.ax*KU,py-F.ay*KU,F.w*KU,F.h*KU);g.globalAlpha=1;}
/* idle Villagers: a gilded exclamation mark, modelled as a solid of revolution and lit pixel by pixel */
let EXCL=null;
function exclam(){if(EXCL)return EXCL;const w=40,h=88,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),d=x.createImageData(w,h),
 prof=y=>y>=4&&y<11?[16*Math.sqrt(Math.max(0,1-((11-y)/7)**2)),-1]:y>=11&&y<50?[16-8*((y-11)/39),.16]:y>=50&&y<54?[8*Math.sqrt(Math.max(0,1-((y-50)/4)**2)),1]:y>=62&&y<84?[11*Math.sqrt(Math.max(0,1-((y-73)/11)**2)),2]:[0,0];
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){let r=0,v=0,b=0,al=0;for(let s=0;s<9;s++){const X=i+(s%3+.5)/3-20,Y=j+((s/3|0)+.5)/3,[R,k]=prof(Y);if(R<=0||Math.abs(X)>R)continue;let nx,ny,nz;if(k===2||k===-1){const q=k===2?11:16,qy=k===2?11:7;nx=X/q;ny=(Y-(k===2?73:11))/qy}else{nx=X/R*.98;ny=k}nz=Math.sqrt(Math.max(.02,1-nx*nx-ny*ny));const n=Math.hypot(nx,ny,nz);nx/=n;ny/=n;nz/=n;
  const l=Math.max(0,nx*-.5+ny*-.55+nz*.67),sp=Math.pow(Math.max(0,nx*-.27+ny*-.3+nz*.915),26),re=Math.max(0,nx*.8+ny*.35-.35)*.45,a=.52+.72*l;r+=255*a+255*sp*.6+120*re;v+=190*a+240*sp*.7+70*re;b+=52*a+200*sp*.8+20*re;al++}
  if(al){const o=(j*w+i)*4;d.data[o]=r/al;d.data[o+1]=v/al;d.data[o+2]=b/al;d.data[o+3]=al/9*255}}
 x.putImageData(d,0,0);return EXCL=c}
function oisif(u,t){if(u.type!=='batisseur'||u.eq||u.mort||u.dans||u.ordre.k!=='rien'||u.cible||u.bouge){u.ois0=0;return}if(!u.ois0||u.ois0>S.t)u.ois0=S.t;const a=S.t-u.ois0;if(a<1.2)return;
 const k=borne((a-1.2)/.25,0,1),z=Math.max(1,.62/cam.z),[px,py]=iso(u.vx,u.vy),b=Math.sin(t/330+u.id)*2.4,H_=32*z*(k<1?k*(1.7-.7*k):1),W_=H_*40/88,y=py-(49*KU+(u.pv<u.max||sel.includes(u)?9:3))-b;
 g.fillStyle='rgba(0,0,0,.22)';g.beginPath();g.ellipse(px,py,(5-b*.4)*z,(2.4-b*.2)*z,0,0,7);g.fill();g.drawImage(exclam(),px-W_/2,y-H_,W_,H_)}
/* symbol of the chosen faith above a priest: bevelled metal, lit from the upper left, with a real edge when it turns */
const FOI={};
function symboleFoi(k){if(FOI[k])return FOI[k];const n=96,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d');x.lineJoin='round';x.lineWidth=9;
 const tri=(a)=>{x.beginPath();for(let i=0;i<3;i++){const t=a+i*2.0944;x.lineTo(48+34*Math.cos(t),48+34*Math.sin(t))}x.closePath();x.stroke()},dis=(a,b,r)=>{x.beginPath();x.arc(a,b,r,0,7);x.fill()};
 if(k==='judaisme'){x.lineWidth=7.5;tri(-1.5708);tri(1.5708)}
 else if(k==='islam'){dis(44,48,35);x.globalCompositeOperation='destination-out';dis(56,48,28);x.globalCompositeOperation='source-over';x.beginPath();for(let i=0;i<10;i++){const r=i%2?5.5:13,t=-1.5708+i*.62832;x.lineTo(67+r*Math.cos(t),48+r*Math.sin(t))}x.fill()}
 else{x.fillRect(42,10,12,78);x.fillRect(22,28,52,12);if(k==='christ')for(const[a,b]of[[48,11],[23,34],[73,34],[48,86]])for(const[p,q]of[[0,0],[-5,0],[5,0],[0,-5],[0,5]])dis(a+p,b+q,5)}
 const A=x.getImageData(0,0,n,n).data,H=new Float32Array(n*n),D=x.createImageData(n,n),E=x.createImageData(n,n),or=k!=='protest',al=(i,j)=>i<0||j<0||i>=n||j>=n?0:A[(j*n+i)*4+3]/255;
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){let s=0,m=0;for(let q=-4;q<5;q++)for(let p=-4;p<5;p++){const w=Math.exp(-(p*p+q*q)/9);s+=w*al(i+p,j+q);m+=w}H[j*n+i]=s/m}
 const B=or?[232,176,66]:[196,204,214];for(let j=0;j<n;j++)for(let i=0;i<n;i++){const o=(j*n+i)*4,a=A[o+3];if(!a)continue;const h=(p,q)=>H[borne(j+q,0,n-1)*n+borne(i+p,0,n-1)],nx=(h(-1,0)-h(1,0))*4.2,ny=(h(0,-1)-h(0,1))*4.2,m=Math.hypot(nx,ny,1),l=Math.max(0,(-.5*nx-.62*ny+.6)/m),sp=Math.pow(Math.max(0,(-.28*nx-.34*ny+.9)/m),30),v=.38+.95*l;
  for(let q=0;q<3;q++){D.data[o+q]=Math.min(255,B[q]*v+105*sp);E.data[o+q]=B[q]*.36}D.data[o+3]=E.data[o+3]=a}
 const mk=d=>{const t=document.createElement('canvas');t.width=t.height=n;t.getContext('2d').putImageData(d,0,0);return t};return FOI[k]=[mk(D),mk(E)]}
function foiU(u,t){if(u.type!=='moine'||u.mort||!u.vif||u.dans)return;const k=relig(u.eq);if(!k)return;const[f,e]=symboleFoi(k),z=Math.max(1,.62/cam.z),[px,py]=iso(u.vx,u.vy),a=Math.sin(t/1100+u.id)*.75,c=Math.cos(a),T=25*z,w=T*c,y=py-(62*KU+(u.rel?26:0)+(u.pv<u.max||sel.includes(u)?6:0))-Math.sin(t/620+u.id)*1.6-T,ep=Math.sin(a)*4.5*z;
 for(let i=5;i>0;i--)g.drawImage(e,px-w/2+ep*i/5,y+.5*z,w,T);g.drawImage(f,px-w/2,y,w,T)}
const arbre=n=>{const[px,py]=iso(n.x+.5,n.y+.5);return[SPR['arbre_'+(n.g*8|0)],px+(n.g*13%1-.5)*9,py+(n.g*7%1-.5)*5,.92+n.g*5%1*.22]};
function couvre(u){const[px,py0]=iso(u.vx,u.vy),py=py0-(gros(u.type)?16:11),X=u.vx|0,Y=u.vy|0,k0=u.vx+u.vy;let av=null;for(let k=0;k<6;k++)for(let d=-2;d<3;d++){const x=X+k+Math.ceil(d/2),y=Y+k-Math.floor(d/2);if(!dans(x,y))continue;const n=S.bloc[I(x,y)];if(!n||n===av||!S.vu[I(x,y)])continue;av=n;let s,a,b,e=1;
  if(n.gis){if(n.vis!=='bois'||n.x+n.y+1<=k0)continue;[s,a,b,e]=arbre(n)}else{if(n.type==='champ'||n.prog<.4||n.x+n.y+(n.ex+n.ey)/2<=k0||!montre(n))continue;s=sprB(n);[a,b]=iso(...centre(n))}
  const i=((px-a)/e-s.x)|0,j=((py-b)/e-s.y)|0;if(i>=0&&j>=0&&i<s.mw&&j<s.mh&&s.ma[i+j*s.mw]>150)return true}return false}
const cleG=n=>n.vis==='cuivre'?SPR['orx_'+(n.g*3|0)]:SPR['pix_'+(n.g*2|0)];
function solGis(n){if(n.q<=0&&!n.champ)return;if(n.vis==='bois'){const[s,X,Y,e]=arbre(n);ombre(s,X,Y,e)}else if(n.vis==='pierre'||n.vis==='cuivre'){const[px,py]=iso(n.x+.5,n.y+.5);ombre(cleG(n),px,py)}else if(n.vis==='baie'&&n.q>0)ombre(SPR.baie_0,...iso(n.x+.5,n.y+.5),1.3)}
function dessGis(n){if(n.vis==='viande')return;if(n.vis==='bois'){const[s,X,Y,e]=arbre(n);if(n.q<=0){g.fillStyle='#4d3522';g.fillRect(X-4,Y-5,8,6);g.fillStyle='#b98d5a';g.beginPath();g.ellipse(X,Y-5,4,2.1,0,0,7);g.fill();return}const v=Math.sin(S.t*1.1+n.x*.8+n.y*.5)*.012;if(cam.z<.75)return pose_(s,s.im,X,Y,e);g.save();g.transform(1,0,-v,1,X,Y);pose_(s,s.im,0,0,e);g.restore();return}
 const[px,py]=iso(n.x+.5,n.y+.5),q=n.q/n.max;if(n.vis==='pierre'||n.vis==='cuivre'){if(n.q<=0)return;const s=cleG(n);pose_(s,s.im,px,py,.72+.28*q);return}
 if(n.vis==='baie'){if(n.q>0)pose_(SPR.baie_0,SPR.baie_0.im,px,py,1+.3*q);return}
 if(n.q<=0)return;const s=SPR[n.vis+'_'+borne(Math.ceil(q*4)-1,0,3)],v=Math.sin(S.t*1.5+n.x+n.y*.6)*.06;g.save();g.transform(1,0,-v,1,px,py);pose_(s,s.im,0,0,1);g.restore()}

