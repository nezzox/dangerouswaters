import {readRepellentIntervals} from './repellent.mjs?v=0.18.134';
import {potProfile} from './equipment.mjs?v=0.18.137';
import {crabAbundance} from './fishing-grounds.mjs?v=0.18.132';
import {isLand} from './world.mjs?v=0.18.132';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
// Best habitat fills at 3.6 kg per effective hour; poor habitat is much slower.
export const POT_CAPACITY=90;
export const VOLKOV_POT_CAPACITY=200;
export const potCapacity=pot=>pot?.volkov===true?VOLKOV_POT_CAPACITY:potProfile(pot?.potModel).capacity;
const NORMAL_RATE=3.6;
export function effectiveSoakHours(hours){const t=clamp(hours,0,36);return Math.min(t,6)+clamp(t-6,0,18)*.75+clamp(t-24,0,12)*.5;}
export function potCatchAt(p,hour,yieldMultiplier=1){if(p.crawler||p.secretCrab==='spent'||!Number.isFinite(hour)||!Number.isFinite(p.setAt)||isLand(p.x,p.y))return 0;const profile=potProfile(p.volkov?null:p.potModel),age=clamp(hour-p.setAt,0,profile.soak),groundStart=Number.isFinite(p.groundSetAt)?p.groundSetAt:p.setAt;let kg=0;
 const repellent=readRepellentIntervals(p.repellent,p.setAt,profile.soak);
 const stock=Number.isFinite(p.stockAtSet)?clamp(p.stockAtSet,.18,1):1;
 // Fixed hourly midpoint samples ensure a longer soak only adds catch, even as habitat migrates.
 for(let i=0;i<Math.ceil(age);i++){const hours=Math.min(1,age-i),rate=i<6?1:i<24?.75:.5,abundance=p.secretCrab==='rich'?1:p.legacyAbundance??crabAbundance(p.x,p.y,groundStart+i+.5,Number.isSafeInteger(p.habitatCycle)&&p.habitatCycle>=0?p.habitatCycle:undefined);const t=p.setAt+i,affected=repellent.reduce((sum,[a,b])=>sum+Math.max(0,Math.min(t+hours,b)-Math.max(t,a)),0);kg+=clamp(abundance,0,1)**2*NORMAL_RATE*rate*(hours-.5*affected);}
 const baitRank=Number.isFinite(p.baitRank)?clamp(p.baitRank,0,5):0;
 return Math.min(potCapacity(p),Math.round(kg*(p.volkov===true?3:profile.rate)*stock*yieldMultiplier*(1+baitRank*.05)));
}
export const potSoakStage=(hours,pot)=>hours<6?'Bait left: 100%':hours<24?'Bait left: 75%':hours<potProfile(pot?.volkov?null:pot?.potModel).soak?'Bait left: 50%':'No bait left in pot';
