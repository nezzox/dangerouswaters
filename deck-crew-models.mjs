import {deckCrewData} from './deck-crew-data.mjs';

// Roles share the Blender rig-local body and have individual heads. Color slots give
// each deckhand a readable identity at a distance without extra geometry.
const palettes=[
 [[.63,.32,.115],[.43,.235,.115],[.32,.295,.22],[.111,.139,.118],[.51,.54,.42],[.67,.46,.34],[.57,.35,.27],[.123,.09,.062],[.46,.40,.22],[.64,.64,.59],[.26,.205,.135],[.25,.236,.184],[.32,.30,.253]],
 [[.24,.31,.34],[.13,.21,.23],[.36,.265,.17],[.091,.102,.088],[.58,.65,.60],[.49,.32,.23],[.39,.22,.16],[.09,.064,.043],[.26,.33,.31],[.55,.56,.52],[.20,.17,.112],[.12,.149,.153],[.24,.273,.275]],
 [[.48,.46,.24],[.36,.34,.17],[.23,.29,.26],[.11,.137,.121],[.52,.55,.42],[.71,.53,.42],[.61,.39,.30],[.13,.089,.059],[.65,.69,.62],[.63,.65,.59],[.20,.23,.18],[.218,.238,.179],[.316,.337,.276]],
];
const roughness=[.94,.97,.96,.93,.91,.89,.92,.99,.87,.94,.97,.98,.89];
let decoded;
export function buildDeckCrewModels(role){
 decoded??=Object.fromEntries(Object.entries(deckCrewData).map(([name,encoded])=>{
  const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
  return [name,new DataView(bytes.buffer)];
 }));
 const selected=palettes[role]?role:0,palette=palettes[selected];
 return Object.fromEntries(['torso','head','arm','forearm','thigh','shin'].map(name=>{
  const view=decoded[name==='head'?'head'+selected:name];
  const data=new Float32Array(view.byteLength/10*11);
  for(let i=0,k=0;i<view.byteLength;i+=10,k+=11){
   const material=view.getUint8(i+9),rgb=palette[material];
   const nx=view.getInt8(i+6),ny=view.getInt8(i+7),nz=view.getInt8(i+8),norm=Math.hypot(nx,ny,nz)||1;
   data[k]=view.getInt16(i,true)/16000;data[k+1]=view.getInt16(i+2,true)/16000;data[k+2]=view.getInt16(i+4,true)/16000;
   data[k+3]=nx/norm;data[k+4]=ny/norm;data[k+5]=nz/norm;
   const fabric=material<=2||material===8||material===11;
   // Uneven wear in oilskin, overall legs and headwear; all other details
   // use their authored color. Deterministic and baked once on mesh creation.
   const x=data[k],y=data[k+1],z=data[k+2];
   const fold=Math.sin(y*40+Math.sin(z*12+x*9)*1.6);
   const patch=Math.sin(y*18+x*17+z*28)*Math.cos(y*13-z*14);
   const fade=fabric?.89+.077*fold+.077*patch:1;
   const skin=material===5||material===6;
   const flush=skin?Math.max(0,Math.sin((y-1.49)*30))*Math.min(1,Math.abs(z)*20):0;
   // Negative small surface detail tags are read only by the crew shading branch.
   data[k+10]=material===11||material===12?-.12:fabric?-.25:skin?-.5:0;
   data[k+6]=rgb[0]*fade+flush*.023;data[k+7]=rgb[1]*fade-flush*.014;data[k+8]=rgb[2]*fade-flush*.007;data[k+9]=roughness[material];
  }
  return [name,data];
 }));
}
