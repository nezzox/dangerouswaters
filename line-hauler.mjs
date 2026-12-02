import {hasTwoHaulerSides} from './crane-style.mjs?v=0.18.124';
import {isNightglass,NIGHTGLASS_CRANE,isLongwake,workX,isSplitBow,SPLIT_BOW} from './vessel-profile.mjs?v=0.18.124';
export function lineHaulerMounts(design={}){if(design.hullStyle==='harborhand')return [];if(isSplitBow(design))return [SPLIT_BOW.winch];if(isLongwake(design))return [[-10.65,2.52,1.77]];if(isNightglass(design))return [NIGHTGLASS_CRANE.winch];if(design.hauler==='stern')return [[-10,2.65,0]];return (hasTwoHaulerSides(design)?[-1,1]:[design.hauler==='port'?-1:1]).map(side=>[workX(design,-3),2.65,side*(design.id&&design.id!=='nordvind'?3.04:2.7)]);}
export function haulerRunning(job){return job?.kind==='haul'&&job.elapsed/job.duration>.12&&job.elapsed/job.duration<.62;}

export function haulerAtWork(design,job,mount){return haulerRunning(job)&&(!hasTwoHaulerSides(design)||Math.sign(mount[2])===(job.side===-1?-1:1));}

const idleMotion={rate:0,jolt:0},normalMotion={rate:5,jolt:0};
export function haulerMotion(job,stage){
 if(stage==='failed'||!haulerRunning(job))return idleMotion;
 if(stage!=='warning'&&stage!=='patched')return normalMotion;
 // Short releases after longer stalls during a patched haul. The value also
 // displaces the loaded line slightly; it never changes the actual haul timer.
 const t=job.elapsed,beat=(t*.79+.14*Math.sin(t*1.37))%1;
 const jolt=Math.max(0,1-Math.abs(beat-.36)*8,.66-Math.abs(beat-.72)*13);
 return stage==='patched'?{rate:.27+3.45*jolt,jolt}:{rate:4.25+.75*jolt,jolt:jolt*.24};
}
