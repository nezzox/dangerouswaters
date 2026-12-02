import {REFRIGERATION_PER_RANK} from './balance.mjs?v=0.18.126';
import {systemStage} from './storm-systems.mjs?v=0.18.126';
const freshHours=5*24,fullDecayHours=10*24;
// Coalesce catches in the same game hour, and keep only bounded data in a save.
const maxLots=128,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const tankAge=holder=>Number.isFinite(holder.crabTankHours)?Math.max(0,holder.crabTankHours):0;
export function normalizeCrabCondition(holder,hour){
 const total=Math.max(0,holder.cargo||0);holder.crabTankHours=total?clamp(tankAge(holder),0,1e7):0;
 const lots=Array.isArray(holder.crabAges)?holder.crabAges.slice(-maxLots).filter(l=>l&&[l.kg,l.hour,l.tank].every(Number.isFinite)&&l.kg>0).map(l=>({kg:Math.min(total,l.kg),hour:clamp(l.hour,hour-1e7,hour),tank:clamp(l.tank,0,holder.crabTankHours)})):[];
 let remaining=total;
 holder.crabAges=lots.flatMap(l=>{const kg=Math.min(l.kg,remaining);remaining-=kg;return kg>0?[{...l,kg}]:[];});
 // Old saves had no timestamps. Treat their cargo as fresh at migration.
 if(remaining>1e-8)holder.crabAges.push({kg:remaining,hour,tank:holder.crabTankHours});
}
export function recordCrabCondition(holder,kg,hour){
 if(!(kg>0))return;
 if(!holder.crabAges?.length||!(holder.cargo>0))normalizeCrabCondition(holder,hour);
 const tank=tankAge(holder),lots=holder.crabAges,last=lots.at(-1),lot={kg,hour,tank};
 if(last&&Math.floor(last.hour)===Math.floor(hour)&&Math.abs(last.tank-tank)<.25)merge(last,lot);
 else lots.push(lot);
 if(lots.length>maxLots){const first=lots.shift();merge(lots[0],first);}
}
function merge(a,b){const total=a.kg+b.kg;a.hour=(a.hour*a.kg+b.hour*b.kg)/total;a.tank=(a.tank*a.kg+b.tank*b.kg)/total;a.kg=total;}
export function tickCrabCondition(holder,simHours){
 if(!holder.cargo)return;
 const hours=Math.max(0,simHours),stage=systemStage(holder,'tank'),rate=stage==='failed'?8:stage==='patched'?2:0;
 if(rate){holder.crabTankHours=tankAge(holder)+hours*rate;return;}
 const rank=clamp(Math.floor(holder.career?.parts?.chiller??holder.parts?.chiller??0),0,5);
 if(!rank)return;
 // The stored lot timestamp represents its effective age, so cooling is only
 // credited while fitted and working. The existing save and fleet transfers
 // preserve that age without another clock or a migration.
 for(const lot of holder.crabAges||[])lot.hour+=hours*rank*REFRIGERATION_PER_RANK;
}
export function crabCondition(holder,hour=holder.hour??0){
 const total=Math.max(0,holder.cargo||0);if(!total)return 1;
 let remaining=total,condition=0;const nowTank=tankAge(holder);
 for(const lot of holder.crabAges||[]){
  const kg=Math.min(remaining,lot.kg),age=Math.max(0,hour-lot.hour-freshHours)+Math.max(0,nowTank-lot.tank);
  condition+=kg*clamp(1-age/fullDecayHours,0,1);remaining-=kg;if(remaining<=0)break;
 }
 return clamp((condition+remaining)/total,0,1);
}
export function landedCrabCondition(holder,kg,hour){
 const quality=crabCondition(holder,hour),remain=holder.cargo>0?clamp(1-kg/holder.cargo,0,1):0;
 if(remain<1&&holder.crabAges)holder.crabAges=remain===0?[]:holder.crabAges.map(l=>({...l,kg:l.kg*remain}));
 if(!remain)holder.crabTankHours=0;
 return quality;
}
