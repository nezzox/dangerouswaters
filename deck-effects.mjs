import {HIGHWATER_SEARCHLIGHT,vesselExterior,fishingHullProfile} from './vessel-profile.mjs?v=0.18.115';

const unit=v=>{const n=Math.hypot(...v);return v.map(x=>x/n);};
const search=(center,axis,direction,power,cone)=>({center,origin:center.map((n,i)=>n+.026*axis[i]),direction:unit(direction),power,cone});
const flood=(attachment,center,direction)=>{
 const axis=unit(direction),origin=center.map((n,i)=>n+.116*axis[i]);
 return {deck:true,attachment,center,origin,direction:axis,power:4.7,cone:.68};
};
const aftFloods=[-1,1].map(s=>flood([.88,4.52,s*1.52],[-.16,4.46,s*1.52],[-1,-.77,s*.19]));
const highwaterFloods=[-1,1].map(s=>flood([6.17,5.08,s*1.59],[5.49,4.99,s*1.59],[-1,-.82,s*.18]));
const standard=[search([7.24,5.3,0],[1,0,0],[1,-.20,0],7.5,.91),
 ...[-1,1].map(s=>search([0,5.4,s*2.82],[0,0,s],[.23,-.4,s],4.7,.79)),...aftFloods];
const highwater=[search(HIGHWATER_SEARCHLIGHT,[-1,0,0],[-1,-.20,0],7.5,.91),...highwaterFloods];
export function workLights(design){
 const profile=fishingHullProfile(design);
 if(!profile)return design?.forwardWork?highwater:standard;
 const {aft,bow,z,halfWidth,sill,roof}=profile.cabin;
 const center=[bow-.26,roof+.52,z], searchlight=search(center,[1,0,0],[1,-.28,0],7.5,.91);
 return [searchlight,...[-1,1].map(side=>{
  const lateral=z+side*halfWidth*.66;
  const mount=Math.max(4.09,sill+.04);
  return flood([aft+.02,mount,lateral],[aft-.48,mount-.07,lateral],[-1,-.8,side*.13-(profile.hullStyle==='island'?.32:0)]);
 })];
}

export function bridgeHeights(profile){
 const compact=[1,5,8].includes(profile.family),stepped=[6,9,10,11,12,13].includes(profile.family)&&!profile.electric;
 const sill=profile.electric?4.65:stepped?5.25:compact?3.92:4.3;
 return {compact,stepped,sill,top:sill+1.12*profile.bridge};
}
export function exhaustOutlets(design={}){
 if(design.powertrain==='electric')return [];
 const fitted=fishingHullProfile(design);
 if(fitted)return fitted.exhausts;
 const profile=vesselExterior(design);
 if(!profile)return [[.3,7.36,-1.5]];
 const {compact,top}=bridgeHeights(profile);
 return (compact?[-1.35]:[-1.45,1.45]).map(z=>[design.forwardWork?10.9-.98*.79:.98,top+1.61,z]);
}
const stageFactor=component=>({warning:.38,failed:1,patched:1})[component?.stage]||0;
export const deckDamageMix=state=>({
 engine:stageFactor(state.systemDamage?.engine)||(state.incident?.system==='engine'?.75:0),
 winch:stageFactor(state.systemDamage?.winch),
 crane:stageFactor(state.systemDamage?.crane)
});
export function haulEffects(job){
 if(job?.kind!=='haul'||!(job.duration>0))return {drain:0,impact:false};
 const over=job.elapsed/job.duration,phase=job.grapple?Math.max(0,(over-.3)/.7):over;
 const drain=Math.min(1,Math.max(0,(phase-.08)*11))*Math.max(0,1-Math.max(0,phase-.25)*3.9);
 return {drain,impact:phase>=.975};
}
