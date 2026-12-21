import {palette,points,faces} from './highwater-exchange-mesh.mjs?v=0.18.136';

// The same canonical Blender source scales old callers and current 190×32 m buyers.
// Lamps face into the open starboard receiving apron. Coordinates are local X/Y/Z.
export const HIGHWATER_WORK_LIGHTS=Object.freeze([-35,0,35].map(x=>Object.freeze({x,y:10.27,z:-5.58})));

export function auctionHull(length=158,beam=29,openSide=1){
 const bytes=s=>{const blob=atob(s),a=Uint8Array.from(blob,c=>c.charCodeAt(0));return new DataView(a.buffer);};
 const position=bytes(points),indices=bytes(faces);
 const xs=length/190,zs=(openSide<0?-1:1)*beam/32;
 const values=new Float32Array(indices.byteLength/7*33);
 const point=i=>{const at=i*6;return [position.getInt16(at,true)*.01*xs,position.getInt16(at+2,true)*.01,position.getInt16(at+4,true)*.01*zs];};
 let out=0;
 for(let i=0;i<indices.byteLength;i+=7){
  const a=point(indices.getUint16(i,true));
  const b=point(indices.getUint16(i+(zs<0?4:2),true));
  const c=point(indices.getUint16(i+(zs<0?2:4),true));
  const u=b.map((v,k)=>v-a[k]),v=c.map((n,k)=>n-a[k]);
  const normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const area=Math.hypot(...normal);
  if(area<=1e-8)continue;
  const n=normal.map(k=>k/area),mat=palette[indices.getUint8(i+6)];
  for(const p of [a,b,c]){values.set(p,out);values.set(n,out+3);values.set(mat,out+6);out+=11;}
 }
 return values.subarray(0,out);
}
