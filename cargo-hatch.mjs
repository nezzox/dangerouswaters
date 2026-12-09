import {deckSign,isNightglass,NIGHTGLASS_HATCH,workX,isSplitBow,SPLIT_BOW} from './vessel-profile.mjs?v=0.18.129';

// Normalized model coordinates. The leaf runs inside the deck, never above it.
export const HATCH_Z=-.5,HATCH_HALF=.9,HATCH_DECK_Y=1.7,HATCH_LEAF_Y=1.635,HATCH_LEAF_SIZE=1.836,HATCH_TRAVEL=1.86;
export const cargoHatchLocal=design=>isSplitBow(design)?SPLIT_BOW.hatch:isNightglass(design)?NIGHTGLASS_HATCH:{x:workX(design,-1.9),z:HATCH_Z};
export function cargoHatchAperture(design){
 const {x:localX,z}=cargoHatchLocal(design),x=deckSign(design)*localX;
 return {minX:x-HATCH_HALF,maxX:x+HATCH_HALF,minZ:z-HATCH_HALF,maxZ:z+HATCH_HALF,deckY:HATCH_DECK_Y};
}
export function cargoHatchPosition(design,opening=0){
 const {x,z}=cargoHatchLocal(design);
 return [x,HATCH_LEAF_Y,z+Math.max(0,Math.min(1,opening))*HATCH_TRAVEL];
}
function ease(t){const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u);}
export function cargoHatchTravel(t,start,ready,hold,stop){
 return Math.min(ease((t-start)/(ready-start)),ease((stop-t)/(stop-hold)));
}
export function cargoUnloadHatch(job){
 if(job?.kind!=='unload'||job.reservationPending)return 0;
 const remaining=job.duration-job.approach;
 if(!(remaining>0))return 0;
 return cargoHatchTravel((job.elapsed-job.approach)/remaining,0,.15,.86,1);
}
