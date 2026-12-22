/* ---------- A* ---------- */
const G=new Float32Array(N*N),PA=new Int32Array(N*N),FE=new Uint8Array(N*N),TI=new Int32Array(N*N*8),TF=new Float32Array(N*N*8);let NOEUDS=0;
function chemin(x,y,r,po){if(RS)return cheminRS(x,y,r,po);
 G.fill(1e9);FE.fill(0);const d0=I(borne(x|0,0,N-1),borne(y|0,0,N-1));let nt=0;
 const h=i=>{const X=i%N+.5,Y=(i/N|0)+.5,a=Math.max(r.x0-X,0,X-r.x1),b=Math.max(r.y0-Y,0,Y-r.y1);return a>b?a+.414*b:b+.414*a};
 const push=(i,f)=>{let k=nt++;while(k){const p=k-1>>1;if(TF[p]<=f)break;TF[k]=TF[p];TI[k]=TI[p];k=p}TF[k]=f;TI[k]=i};
 const pop=()=>{const t=TI[0],f=TF[--nt],i=TI[nt];let k=0;for(;;){let a=2*k+1;if(a>=nt)break;if(a+1<nt&&TF[a+1]<TF[a])a++;if(TF[a]>=f)break;TF[k]=TF[a];TI[k]=TI[a];k=a}TF[k]=f;TI[k]=i;return t};
 G[d0]=0;PA[d0]=-1;push(d0,h(d0));let best=d0,bh=h(d0),ok=false;
 while(nt){const i=pop();if(FE[i])continue;FE[i]=1;NOEUDS++;const hi=h(i);if(hi<bh){bh=hi;best=i}const cx=i%N,cy=i/N|0;if(hi<=po*1.42&&dist(cx+.5,cy+.5,r)<=po){best=i;ok=true;break}
  for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++){if(!dx&&!dy)continue;const a=cx+dx,b=cy+dy;if(!passable(a,b)||FE[I(a,b)]||(dx&&dy&&(!passable(cx+dx,cy)||!passable(cx,cy+dy))))continue;
   const j=I(a,b),n=G[i]+(dx&&dy?1.414:1);if(n<G[j]-1e-4){G[j]=n;PA[j]=i;push(j,n+h(j)*1.01)}}}
 const p=[];for(let i=best;i!==d0&&i>=0;i=PA[i])p.push([i%N+.5,(i/N|0)+.5]);p.reverse();return{p,ok};
}
function casesPres(x,y,n){const out=[],vu=new Set(),f=[[borne(x|0,0,N-1),borne(y|0,0,N-1)]];vu.add(I(...f[0]));
 for(let k=0;k<f.length&&out.length<n;k++){const[a,b]=f[k];if(passable(a,b))out.push([a+.5,b+.5]);else if(k&&S.bloc[I(a,b)]&&(S.bloc[I(a,b)].type==='mur'||S.bloc[I(a,b)].type==='porte'))continue;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]])if(dans(a+dx,b+dy)&&!vu.has(I(a+dx,b+dy))){vu.add(I(a+dx,b+dy));f.push([a+dx,b+dy])}}return out}

