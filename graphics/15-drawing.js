/* ---------- Drawing ---------- */
function contour(b){const f=iso(...centre(b));g.beginPath();[[0,0],[b.ex,0],[b.ex,b.ey],[0,b.ey]].forEach(([p,q],i)=>{const u=p-b.ex/2,v=q-b.ey/2;g[i?'lineTo':'moveTo'](f[0]+(u-v)*32,f[1]+(u+v)*16)});g.closePath()}
function losange(c,x,y,s=1){c.beginPath();c.moveTo(...iso(x,y));c.lineTo(...iso(x+s,y));c.lineTo(...iso(x+s,y+s));c.lineTo(...iso(x,y+s));c.closePath()}
const motif=(c,n,ech)=>{const p=c.createPattern(TER[n],'repeat');p.setTransform(new DOMMatrix().scale(ech/TER[n].width));return p};
let terre0=null;
