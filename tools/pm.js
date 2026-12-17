const fs=require('fs'),zlib=require('zlib');
const fd=fs.openSync(process.env.PMFILE,'r');
const rd=(o,l)=>{const b=Buffer.alloc(l);fs.readSync(fd,b,0,l,o);return b};
const h=rd(0,127);const n=(o)=>Number(h.readBigUInt64LE(o));
const H={root:[n(8),n(16)],leaf:n(40),data:n(56)};
function dir(buf){buf=zlib.gunzipSync(buf);let p=0;const v=()=>{let r=0n,s=0n;for(;;){const b=buf[p++];r|=BigInt(b&127)<<s;if(b<128)break;s+=7n}return Number(r)};
 const N=v(),E=[];let id=0;for(let i=0;i<N;i++){id+=v();E.push({id,len:0,off:0,run:0})}
 for(const e of E)e.run=v();for(const e of E)e.len=v();
 for(let i=0;i<N;i++){const x=v();E[i].off=x===0&&i>0?E[i-1].off+E[i-1].len:x-1}return E}
function z2xy(id){let z=0;for(;;){const c=((4**z)-1)/3*1;const cnt=4**z;if(id<cnt){break}id-=cnt;z++}
 let x=0,y=0,t=id;for(let a=1;a<(1<<z);a*=2){const rx=1&(t/2),ry=1&(t^rx);if(ry===0){if(rx===1){x=a-1-x;y=a-1-y}[x,y]=[y,x]}x+=a*rx;y+=a*ry;t=Math.floor(t/4)}return [z,x,y]}
function* tiles(minz){const stack=[dir(rd(H.root[0],H.root[1]))];
 while(stack.length){const d=stack.pop();for(const e of d){if(e.run===0){stack.push(dir(rd(H.leaf+e.off,e.len)));continue}
  for(let k=0;k<e.run;k++){const [z,x,y]=z2xy(e.id+k);if(z>=minz)yield {z,x,y,off:e.off,len:e.len}}}}}
const get=(t)=>zlib.gunzipSync(rd(H.data+t.off,t.len));
module.exports={tiles,get};
