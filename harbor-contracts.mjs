import {CRAB_SPECIES} from './crab-species.mjs?v=0.18.132';

const species=Object.keys(CRAB_SPECIES), ports=['dutch','matthew'];
const cycleHours=96, premium=.30;
function roundOffer(port,cycle){
 const i=ports.indexOf(port);
 if(i<0||!Number.isSafeInteger(cycle)||cycle<0||cycle>1e8)return null;
 return {port,cycle,species:species[(cycle+i*2+3)%species.length],target:[450,650,900,1200,1500][(cycle*3+i*2)%5],deadline:(cycle+1)*cycleHours,premium};
}
export function contractOffer(state,port){return roundOffer(port,Math.floor(Math.max(0,state.hour||0)/cycleHours));}
export function readContract(raw){
 const offer=roundOffer(raw?.port,raw?.cycle);
 if(!offer||offer.target!==raw.target||offer.species!==raw.species||offer.deadline!==raw.deadline)return null;
 const delivered=Number.isFinite(raw.delivered)?Math.min(offer.target,Math.max(0,raw.delivered)):0;
 return {...offer,delivered,basis:Number.isFinite(raw.basis)?Math.max(0,Math.min(delivered*1400,raw.basis)):0,completed:delivered>=offer.target&&raw.completed===true};
}
export function activeContract(state){
 const contract=state.harborContract;
 return contract&&state.hour<contract.deadline&&!contract.completed?contract:null;
}
export function contractCountdown(state){
 const contract=activeContract(state);
 if(!contract)return '';
 const remaining=Math.ceil((contract.deadline-state.hour)*60);
 const hours=Math.floor(remaining/60),minutes=remaining%60;
 return hours?`${hours}h ${String(minutes).padStart(2,'0')}m`:`${minutes}m`;
}
export function availableContract(state,port){
 if(port!=='dutch')return null;
 const offer=contractOffer(state,port),current=state.harborContract;
 if(!offer||activeContract(state)||current?.completed&&current.cycle===offer.cycle||offer.deadline-state.hour<6)return null;
 return offer;
}
export function acceptContract(state,port){
 const offer=availableContract(state,port);
 if(!offer)return false;
 state.harborContract={...offer,delivered:0,basis:0,completed:false};return true;
}
export function creditContract(state,port,landing,quality=1){
 const order=activeContract(state);
 if(!order||port!=='dutch')return 0; // Legacy St. Matthew orders are accepted here too.
 const lot=landing?.[order.species],kg=Math.min(order.target-order.delivered,lot?.kg||0);
 if(!(kg>0))return 0;
 order.delivered+=kg;
 order.basis+=Math.max(0,Math.min(lot.value/lot.kg,1400))*kg*Math.max(0,Math.min(quality,1));
 if(order.delivered<order.target-1e-8)return 0;
 order.delivered=order.target;order.completed=true;
 return Math.round(order.basis*order.premium);
}
export function readSpeciesCargo(raw,cargo){
 let remaining=Math.max(0,cargo);
 const result={};
 for(const id of species){
  const lot=raw?.[id];
  if(!Number.isFinite(lot?.kg)||lot.kg<=0||!Number.isFinite(lot.value)||lot.value<0)continue;
  const kg=Math.min(lot.kg,remaining);
  if(kg>0){result[id]={kg,value:Math.min(2000,lot.value/lot.kg)*kg};remaining-=kg;}
 }
 return result;
}
export function recordSpecies(holder,id,kg,value){
 if(!Object.hasOwn(CRAB_SPECIES,id)||!(kg>0)||!Number.isFinite(value)||value<0)return;
 const board=holder.crabSpeciesCargo??=(Object.create(null)),lot=board[id]??={kg:0,value:0};
 lot.kg+=kg;lot.value+=value;
}
export function landSpecies(holder,kg){
 const ratio=Math.max(0,Math.min(1,kg/(holder.cargo||1))),sold={};
 for(const [id,lot] of Object.entries(holder.crabSpeciesCargo||{})){
  sold[id]={kg:lot.kg*ratio,value:lot.value*ratio};
  if(ratio===1)delete holder.crabSpeciesCargo[id];
  else {lot.kg-=sold[id].kg;lot.value-=sold[id].value;}
 }
 return sold;
}
