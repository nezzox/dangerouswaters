import {seaFindGroundAt} from './sea-finds.mjs?v=0.18.124';
import {skillRank} from './career.mjs?v=0.18.124';
import {fishingPressureMultiplier,sounderCellKey,SOUNDER_REFRESH_HOURS,currentSounderRecord,syncFishingPressureMarket} from './fishing-log.mjs?v=0.18.124';
import {AUTOMATION_MIN_BAND,crabSounderBand,SONAR_GRADES} from './sonar-bands.mjs?v=0.18.124';
import {crabAbundance,salmonAbundance} from './fishing-grounds.mjs?v=0.18.124';
export {SONAR_GRADES} from './sonar-bands.mjs?v=0.18.124';
const clamp=n=>Math.max(0,Math.min(100,n));
const sounderSpec=s=>SONAR_GRADES[Math.min(5,Math.floor(s.career?.parts?.sonar||0))-1];
export const sonarRadius=s=>sounderSpec(s)?.radius||0;
function sounderReading(s,species,point,precise=false,secret=species==='crab'?seaFindGroundAt(s,point):null){
 const spec=sounderSpec(s);if(!spec)return null;
 if(secret==='spent')return {low:0,high:0,strength:0};
 const {x,y}=point,tick=Math.floor(s.hour*45/spec.interval),crab=species==='crab';
 const hour=s.worldHour??s.hour;
 const truth=secret==='rich'?100:crab?crabAbundance(x,y,hour,syncFishingPressureMarket(s))*100*fishingPressureMultiplier(s,point):salmonAbundance(x,y,hour)*100;
 const jitter=Math.sin(tick*.37+x*.003+y*.002+(species==='salmon'?2:0))*spec.error*(precise?.175:.35);
 const precision=precise?1:5,mid=Math.round((truth+jitter)/precision)*precision;
 return {low:clamp(mid-spec.error),high:clamp(mid+spec.error),strength:clamp(mid)};
}
export const sonarContact=(s,species='crab')=>sounderReading(s,species,s);
// The logger and automatic setting use the same local color band. Rank V
// improves signal precision; the regular bottom-sonar percentages stay absolute.
export function autologCrabContact(s,point=s){
 const secret=seaFindGroundAt(s,point);
 const reading=sounderReading(s,'crab',point,skillRank(s.career,'crab')>=5,secret);
 return reading&&{...reading,band:crabSounderBand(reading.strength,point,s.worldHour??s.hour,secret)};
}
export function intelligentSetSignal(s,point=s){
 const recorded=s.sounderLog?.[sounderCellKey(point)],age=s.hour-recorded?.hour;
 // A freshly painted cell below the gate is never deployed into, even if a
 // separate sample within that 32 m bin straddles the shade boundary.
 if(currentSounderRecord(s,recorded)&&Number.isInteger(recorded.band)&&age>=0&&age<SOUNDER_REFRESH_HOURS&&recorded.band<AUTOMATION_MIN_BAND)return false;
 return (autologCrabContact(s,point)?.band??-1)>=AUTOMATION_MIN_BAND;
}
