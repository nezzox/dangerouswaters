import {materials,parts} from './dual-deck-crane-mesh.mjs?v=0.18.136';

// Game X points to the boom tip. Y is upright; +Z is deck starboard.
export const DUAL_CRANE_TIER_GAP=1.22;
export const DUAL_CRANE_DECK_Y=1.76;

const data=s=>{const bytes=atob(s),a=Uint8Array.from(bytes,c=>c.charCodeAt(0));return new DataView(a.buffer);};
function decode([points,faces]){
 const positions=data(points),indices=data(faces),mesh=new Float32Array(indices.byteLength/7*33);
 const point=i=>{const offset=i*6;return [0,2,4].map(k=>positions.getInt16(offset+k,true)/10000);};
 let offset=0;
 for(let i=0;i<indices.byteLength;i+=7){
  const [a,b,c]=[0,2,4].map(k=>point(indices.getUint16(i+k,true)));
  const u=b.map((v,k)=>v-a[k]),v=c.map((n,k)=>n-a[k]);
  const normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const area=Math.hypot(...normal);
  if(area<=1e-8)continue;
  const n=normal.map(k=>k/area),mat=materials[indices.getUint8(i+6)];
  for(const p of [a,b,c]){mesh.set(p,offset);mesh.set(n,offset+3);mesh.set(mat,offset+6);offset+=11;}
 }
 return mesh.subarray(0,offset);
}
export function buildDualCraneArt(){
 const models={lower:{},upper:{}};
 for(const [name,bytes] of Object.entries(parts)){
  const [stage,part]=name.split('.');
  if(part)models[stage][part]=decode(bytes);
  else models[stage]=decode(bytes);
 }
 return models;
}
