import {skillRank} from './career.mjs?v=0.18.110';
import {fishingPressureMultiplier} from './fishing-log.mjs?v=0.18.110';
import {crabAbundance,salmonAbundance,crabGroundAt,groundPotential} from './fishing-grounds.mjs?v=0.18.110';
// Gameplay interpretation of a sounder, not a physical model of species identification.
export const SONAR_GRADES=[
 {radius:90,samples:12,error:30,interval:2,name:'Basic'},
 {radius:150,samples:20,error:23,interval:1.6,name:'Improved'},
 {radius:240,samples:28,error:16,interval:1.2,name:'Advanced'},
 {radius:360,samples:36,error:10,interval:.8,name:'Survey'},
 {radius:540,samples:48,error:5,interval:.5,name:'Precision'}
];
const clamp=n=>Math.max(0,Math.min(100,n));
const sounderSpec=s=>SONAR_GRADES[Math.min(5,Math.floor(s.career?.parts?.sonar||0))-1];
export const sonarRadius=s=>sounderSpec(s)?.radius||0;
function sounderReading(s,species,point,precise=false){
 const spec=sounderSpec(s);if(!spec)return null;
 const {x,y}=point,tick=Math.floor(s.hour*45/spec.interval),crab=species==='crab';
 const truth=(species==='salmon'?salmonAbundance:crabAbundance)(x,y,s.worldHour??s.hour)*100*(crab?fishingPressureMultiplier(s,point):1);
 const jitter=Math.sin(tick*.37+x*.003+y*.002+(species==='salmon'?2:0))*spec.error*(precise?.175:.35);
 const precision=precise?1:5,mid=Math.round((truth+jitter)/precision)*precision;
 return {low:clamp(mid-spec.error),high:clamp(mid+spec.error),strength:clamp(mid)};
}
export const sonarContact=(s,species='crab')=>sounderReading(s,species,s);
// Only the private log benefits: less noise and finer steps for each scanned cell.
export const autologCrabContact=(s,point=s)=>sounderReading(s,'crab',point,skillRank(s.career,'crab')>=5);
export function intelligentSetSignal(s){
 const contact=sonarContact(s);
 if(!contact||contact.strength<25)return false;
 const hour=s.worldHour??s.hour,ground=crabGroundAt(s,hour);
 // Favor the stronger band of this ground, without lowering the bar for fished-out patches.
 const conservative=contact.strength-(contact.strength-contact.low)*.25;
 return !!ground&&conservative>=Math.max(25,75*groundPotential(ground,'crab',hour));
}
