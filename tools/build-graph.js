// uz.pmtiles -> yo'l grafi. Ishlatish: node --max-old-space-size=6000 build-graph.js uz.pmtiles graph.bin
process.env.PMFILE=process.argv[2];
const {tiles,get}=require('./pm.js');const {VectorTile}=require('@mapbox/vector-tile');const {PbfReader}=require('pbf');const fs=require('fs');
const SP={motorway:100,trunk:90,primary:80,secondary:65,tertiary:55,unclassified:45,residential:35,living_street:15,service:20};
const ids=new Map();let lon=[],lat=[];const nid=(x,y)=>{const k=x*67108864+y;let v=ids.get(k);if(v===undefined){v=lon.length;ids.set(k,v);lon.push(x);lat.push(y)}return v};
const seen=new Set();const A=[],B=[],T=[],D=[];let tc=0;const t0=Date.now();
const R=Math.PI/180;
function clip(x0,y0,x1,y1){let t0=0,t1=1;const dx=x1-x0,dy=y1-y0;for(const [p,q] of [[-dx,x0],[dx,4096-x0],[-dy,y0],[dy,4096-y0]]){if(p===0){if(q<0)return null}else{const r=q/p;if(p<0){if(r>t1)return null;if(r>t0)t0=r}else{if(r<t0)return null;if(r<t1)t1=r}}}return [Math.round(x0+t0*dx),Math.round(y0+t0*dy),Math.round(x0+t1*dx),Math.round(y1===y0?y0:y0+t1*dy)]}

for(const t of tiles(14)){const vt=new VectorTile(new PbfReader(get(t)));const l=vt.layers.roads;if(!l||++tc&&0)continue;
 const n=2**14;for(let i=0;i<l.length;i++){const f=l.feature(i);if(f.type!==2)continue;const kind=f.properties.kind,sp0=SP[kind];if(!sp0)continue;
  let sp=sp0;const ms=+f.properties.maxspeed;if(ms>10&&ms<=130)sp=Math.min(ms,sp0>=55?ms:sp0+10);
  const g=f.loadGeometry();for(const ln of g){for(let q=1;q<ln.length;q++){const c=clip(ln[q-1].x,ln[q-1].y,ln[q].x,ln[q].y);if(!c)continue;
   const u=nid(t.x*4096+c[0],t.y*4096+c[1]),w=nid(t.x*4096+c[2],t.y*4096+c[3]);if(u===w)continue;const a=Math.min(u,w),b=Math.max(u,w),k=a*8388608+b;if(seen.has(k))continue;seen.add(k);
    const la=Math.atan(Math.sinh(Math.PI-2*Math.PI*lat[a]/67108864));const mpp=40075016.686*Math.cos(la)/67108864;const m=Math.hypot(lon[a]-lon[b],lat[a]-lat[b])*mpp;A.push(a);B.push(b);D.push(m);T.push(m/(sp/3.6))}}}
 if(tc%20000===0)console.error(tc,lon.length,A.length,((Date.now()-t0)/1000)|0,'s')}
// tile chegarasidagi yaqin tugunlarni birlashtirish (<=3 px)
const par0=new Int32Array(lon.length).map((_,i)=>i);const f0=(x)=>{while(par0[x]!==x){par0[x]=par0[par0[x]];x=par0[x]}return x};
for(const ax of [0,1]){const arr=[];for(let i=0;i<lon.length;i++){const c=ax?lat[i]:lon[i];if(c%4096===0)arr.push(i)}
 arr.sort((p,q)=>{const cp=ax?lat[p]:lon[p],cq=ax?lat[q]:lon[q];return cp-cq||(ax?lon[p]-lon[q]:lat[p]-lat[q])});
 for(let i=1;i<arr.length;i++){const p=arr[i-1],q=arr[i];if((ax?lat[p]:lon[p])===(ax?lat[q]:lon[q])&&Math.abs(ax?lon[p]-lon[q]:lat[p]-lat[q])<=3){const a=f0(p),b=f0(q);if(a!==b)par0[a]=b}}}
for(let i=0;i<A.length;i++){A[i]=f0(A[i]);B[i]=f0(B[i])}
const N=lon.length,E=A.length;console.error('tugunlar',N,'qirralar',E);
// komponentlar
const par=new Int32Array(N).map((_,i)=>i);const fd=(x)=>{while(par[x]!==x){par[x]=par[par[x]];x=par[x]}return x};
for(let i=0;i<E;i++){const a=fd(A[i]),b=fd(B[i]);if(a!==b)par[a]=b}
const cs=new Int32Array(N);for(let i=0;i<N;i++)cs[fd(i)]++;
const keep=new Int32Array(N).fill(-1);let M=0;for(let i=0;i<N;i++)if(cs[fd(i)]>=300)keep[i]=M++;
console.error('qoldi',M);
const deg=new Uint32Array(M+1);let E2=0;for(let i=0;i<E;i++)if(keep[A[i]]>=0){deg[keep[A[i]]]++;deg[keep[B[i]]]++;E2++}
const off=new Uint32Array(M+1);for(let i=0;i<M;i++)off[i+1]=off[i]+deg[i];
const fill=off.slice(0,M),to=new Uint32Array(E2*2),ct=new Float32Array(E2*2),cd=new Float32Array(E2*2);
for(let i=0;i<E;i++){const a=keep[A[i]];if(a<0)continue;const b=keep[B[i]];let j=fill[a]++;to[j]=b;ct[j]=T[i];cd[j]=D[i];j=fill[b]++;to[j]=a;ct[j]=T[i];cd[j]=D[i]}
const LO=new Int32Array(M),LA=new Int32Array(M);for(let i=0;i<N;i++)if(keep[i]>=0){LO[keep[i]]=Math.round((lon[i]/67108864*360-180)*1e5);LA[keep[i]]=Math.round(180/Math.PI*Math.atan(Math.sinh(Math.PI-2*Math.PI*lat[i]/67108864))*1e5)}
const head=Buffer.alloc(16);head.writeUInt32LE(0x55524731,0);head.writeUInt32LE(M,4);head.writeUInt32LE(E2*2,8);
const o=process.argv[3]||'graph.bin';const fh=fs.openSync(o,'w');
for(const b of [head,Buffer.from(LO.buffer),Buffer.from(LA.buffer),Buffer.from(off.buffer),Buffer.from(to.buffer),Buffer.from(ct.buffer),Buffer.from(cd.buffer)])fs.writeSync(fh,b);fs.closeSync(fh);
console.error('tayyor',o,(fs.statSync(o).size/1e6).toFixed(1),'MB',((Date.now()-t0)/1000)|0,'s');
