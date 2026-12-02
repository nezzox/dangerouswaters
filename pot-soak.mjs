import {crabAbundance} from './fishing-grounds.mjs?v=0.18.126';
import {isLand} from './world.mjs?v=0.18.126';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
// Best habitat fills at 3.6 kg per effective hour; poor habitat is much slower.
export const POT_CAPACITY=90;
export const VOLKOV_POT_CAPACITY=200;
export const potCapacity=pot=>pot?.volkov===true?VOLKOV_POT_CAPACITY:POT_CAPACITY;
const NORMAL_RATE=3.6;
export function effectiveSoakHours(hours){const t=clamp(hours,0,36);return Math.min(t,6)+clamp(t-6,0,18)*.75+clamp(t-24,0,12)*.5;}
export function potCatchAt(p,hour,yieldMultiplier=1){if(p.secretCrab==='spent'||!Number.isFinite(hour)||!Number.isFinite(p.setAt)||isLand(p.x,p.y))return 0;const age=clamp(hour-p.setAt,0,36),groundStart=Number.isFinite(p.groundSetAt)?p.groundSetAt:p.setAt;let kg=0;
 const stock=Number.isFinite(p.stockAtSet)?clamp(p.stockAtSet,.18,1):1;
 // Fixed hourly midpoint samples ensure a longer soak only adds catch, even as habitat migrates.
 for(let i=0;i<Math.ceil(age);i++){const hours=Math.min(1,age-i),rate=i<6?1:i<24?.75:.5,abundance=p.secretCrab==='rich'?1:p.legacyAbundance??crabAbundance(p.x,p.y,groundStart+i+.5,Number.isSafeInteger(p.habitatCycle)&&p.habitatCycle>=0?p.habitatCycle:undefined);kg+=clamp(abundance,0,1)**2*NORMAL_RATE*rate*hours;}
 const baitRank=Number.isFinite(p.baitRank)?clamp(p.baitRank,0,5):0;
 return Math.min(potCapacity(p),Math.round(kg*(p.volkov===true?3:1)*stock*yieldMultiplier*(1+baitRank*.05)));
}
export const potSoakStage=hours=>hours<6?'Bait left: 100%':hours<24?'Bait left: 75%':hours<36?'Bait left: 50%':'No bait left in pot';
