import {deckCrewData} from './deck-crew-data.mjs';

// Roles share the Blender rig-local body and have individual heads. Color slots give
// each deckhand a readable identity at a distance without extra geometry.
const palettes=[
 [[.75,.34,.080],[.53,.235,.060],[.33,.27,.12],[.111,.139,.118],[.63,.67,.47],[.67,.46,.34],[.57,.35,.27],[.123,.09,.062],[.46,.40,.22],[.64,.64,.59],[.26,.205,.135]],
 [[.19,.30,.34],[.13,.21,.23],[.40,.23,.095],[.091,.102,.088],[.58,.65,.60],[.49,.32,.23],[.39,.22,.16],[.09,.064,.043],[.26,.33,.31],[.55,.56,.52],[.20,.17,.112]],
 [[.59,.52,.22],[.42,.37,.13],[.23,.29,.26],[.11,.137,.121],[.66,.68,.50],[.71,.53,.42],[.61,.39,.30],[.13,.089,.059],[.65,.69,.62],[.63,.65,.59],[.20,.23,.18]],
];
const roughness=[.66,.72,.69,.85,.58,.82,.81,.84,.59,.65,.81];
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
   const fabric=material<=2||material===8;
   // Uneven wear in oilskin, overall legs and headwear; all other details
   // use their authored color. Deterministic and baked once on mesh creation.
   const fade=fabric?.95+.052*Math.sin(data[k+1]*44+Math.sin(data[k+2]*18)*2)
                         +.032*Math.sin(data[k+2]*53+data[k]*34):1;
   data[k+6]=rgb[0]*fade;data[k+7]=rgb[1]*fade;data[k+8]=rgb[2]*fade;data[k+9]=roughness[material];
  }
  return [name,data];
 }));
}
