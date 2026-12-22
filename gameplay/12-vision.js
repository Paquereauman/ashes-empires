/* ---------- Vision ---------- */
function vision(){if(RS){RS.vu.set(S.vu);RS.x.dim_sight();for(const e of S.ents)if(e.eq===0){const[x,y]=centre(e);RS.x.see(x,y,e.b?(B[e.type].vue||8):e.type==='eclaireur'?12:8)}S.vu.set(RS.vu)}else{for(let i=0;i<S.vu.length;i++)if(S.vu[i]===2)S.vu[i]=1;
 for(const e of S.ents)if(e.eq===0){const[x,y]=centre(e),r=e.b?(B[e.type].vue||8):e.type==='eclaireur'?12:8;for(let b=Math.max(0,y-r|0);b<=Math.min(N-1,y+r);b++)for(let a=Math.max(0,x-r|0);a<=Math.min(N-1,x+r);a++)if((a+.5-x)**2+(b+.5-y)**2<r*r)S.vu[I(a,b)]=2}}
 for(const e of S.ents)if(e.b&&e.eq&&visible(e))e.vuJ=true;
 const fg=fog.getContext('2d'),im=VIM[0]||(VIM[0]=fg.createImageData(N,N)),cg=carte.getContext('2d'),ic=VIM[1]||(VIM[1]=cg.createImageData(N,N)),a=new Uint32Array(im.data.buffer),q=new Uint32Array(ic.data.buffer);
 for(let i=0;i<N*N;i++){const v=S.vu[i];a[i]=v===2?0x0012151a:v?0x7312151a:0xff2e343a;
  let c=v?S.T[i]===1?S.pont[i]?0xff3c5a78:0xff876e34:S.T[i]===2?(S.crue?0xff968246:0xff73a5be):S.T[i]===3?0xff4c5a62:HT[i+(i/N|0)]>14?0xff66a69e:0xff508c84:0xff2e343a;const b=S.bloc[i];
  if(v&&b){if(b.gis)c=VCO[b.vis];else if(b.vuJ)c=b.type==='mur'?b.eq?0xff6a55b4:0xffa8b48c:b.eq?0xff553cd7:0xffd2e132}
  q[i]=c}
 for(const e of S.ents)if(e.u&&(e.eq===0||visible(e))){const c=e.eq?0xff6450ff:0xfff0ff5a;q[I(e.x|0,e.y|0)]=c;if((e.x|0)<N-1)q[I((e.x|0)+1,e.y|0)]=c}
 for(const b of S.betes)if(b.vif&&S.vu[I(b.x|0,b.y|0)]===2)q[I(b.x|0,b.y|0)]=b.type==='mouton'?0xffffffff:0xff5a9ae0;
 cg.putImageData(ic,0,0);
 if(BRU.s!==S){BRU.s=S;const A=BRU.x=new Float32Array(FL*FL/2),B=BRU.y=new Float32Array(FL*FL/2);for(let j=0,k=0;j<FL/2;j++)for(let i=0;i<FL;i++,k++){const[x,y]=versSol((i+.5)*16-N*32,(j+.5)*16);A[k]=borne(x-.5,0,N-1.001);B[k]=borne(y-.5,0,N-1.001)}BRU.rs=null}if(RS&&BRU.rs!==RS){BRU.rs=RS;RS.lx.set(BRU.x);RS.ly.set(BRU.y)}
 if(RS){RS.x.paint_fog();fg.putImageData(BRU.im||(BRU.im=new ImageData(RS.brume,FL,FL/2)),0,0);return}
 const o=VIM[2]||(VIM[2]=fg.createImageData(FL,FL/2)),w=new Uint32Array(o.data.buffer),lx=BRU.x,ly=BRU.y;for(let k=0;k<w.length;k++){const x=lx[k]|0,y=ly[k]|0,u=lx[k]-x,v=ly[k]-y,i=y*N+x,p=a[i]>>>24,q_=a[i+1]>>>24,r=a[i+N]>>>24,s=a[i+N+1]>>>24;w[k]=((p===q_&&r===s&&p===r?p:(p*(1-u)+q_*u)*(1-v)+(r*(1-u)+s*u)*v)|0)<<24|0x12151a}
 fg.putImageData(o,0,0)}
const FL=N*4,BRU={};
const VIM=[],VCO={orge:0xff50bee8,roseau:0xff3c8c60,cuivre:0xff48d6ff,bois:0xff2e5426,pierre:0xffa5aaaa,champ:0xff5cb2d6,baie:0xff4646dc,viande:0xff6a78e0};
function visible(e){if(e.b){for(let j=0;j<e.ey;j++)for(let i=0;i<e.ex;i++)if(S.vu[I(e.x+i,e.y+j)]===2)return true;return false}return S.vu[I(borne(e.x|0,0,N-1),borne(e.y|0,0,N-1))]===2}
const montre=e=>e.eq===0||(e.b?e.vuJ:visible(e));


