import {deckSign,isSkybridge,isNightglass,NIGHTGLASS_CRANE,isLongwake,LONGWAKE_GEAR,workX,waterOpening,isSplitBow,SPLIT_BOW} from './vessel-profile.mjs?v=0.18.128';
const colors=[[.72,.29,.065],[.74,.57,.18],[.26,.31,.29],[.48,.19,.14],[.32,.38,.41],[.64,.65,.57]];
export const craneColor=design=>hasRotaryCrane(design)||isIronline(design)?[.76,.49,.075]:colors[design?.id==='nordvind'||!design?.id?0:(Number(/^boat-(\d+)/.exec(design.id)?.[1]||1)%colors.length)];
export const hasDualCranes=design=>design?.hauler==='both';
export const isIronline=design=>design?.hullStyle==='ironline'||/^boat-19-/.test(design?.id||'');
export const isDeepwell=design=>design?.hullStyle==='deepwell';
const [wellAft,wellFore]=waterOpening({hullStyle:'deepwell'});
const wellX=(wellAft+wellFore)/2;
const IRONLINE_RIG_FRACTION=.2; // The regular deck animation lifts the pot during its first fifth.
export function stagedRigTime(vessel,duration){
 return Math.max(0,Math.min(1,Number.isFinite(vessel.ironlineStage)?vessel.ironlineStage:0))*duration*IRONLINE_RIG_FRACTION;
}
export function advanceIronlineStage(vessel,dt,rate,duration){
 if(Number.isFinite(vessel.ironlineStage)&&rate>0){
  vessel.ironlineStage=Math.min(1,Math.max(0,vessel.ironlineStage)+dt*rate/(duration*IRONLINE_RIG_FRACTION));
 }
}
// The rail trolley collects at the inboard end of its run and returns to the transfer end.
export function ironlineTrolleyPose(staging,operation){
 const progress=Number.isFinite(staging)?staging:operation?.kind==='deploy'?operation.elapsed/(operation.duration*IRONLINE_RIG_FRACTION):1;
 const q=Math.max(0,Math.min(1,Number.isFinite(progress)?progress:1));
 const eased=(1-Math.cos(q*2*Math.PI))/2;
 return {z:1.85-3.7*eased,hookY:5.48-.32*eased};
}
export const hasRotaryCrane=design=>design?.hauler==='rotary';
export const hasTwoHaulerSides=design=>hasDualCranes(design)||hasRotaryCrane(design);
export const cranePivotLocal=(design,side)=>isSplitBow(design)?SPLIT_BOW.pivot:isLongwake(design)?LONGWAKE_GEAR.pivot:isNightglass(design)?NIGHTGLASS_CRANE.pivot:hasRotaryCrane(design)?[0,5.1,0]:isDeepwell(design)?[-4.18,3.55,1.30]:[workX(design,-1.5),5.1,side*2.1];
export const craneControlLocal=(design,side)=>isSplitBow(design)?SPLIT_BOW.control:isLongwake(design)?LONGWAKE_GEAR.control:isNightglass(design)?NIGHTGLASS_CRANE.control:hasRotaryCrane(design)?[.85,2.85,1.42]:isDeepwell(design)?[-4.08,2.85,1.91]:[workX(design,-1.7),2.85,side*2.1];
export function articulatedCraneElbow(base,tip,compact=false){
 const dx=tip[0]-base[0],dz=tip[2]-base[2];
 return [base[0]+dx*.43,Math.max(base[1]+(compact?.86:1.9),tip[1]+(compact?.55:1.35))+Math.hypot(dx,dz)*.08,base[2]+dz*.43];
}
// The jib can slew continuously, but its running rigging must not cross the
// hull to reach water. A buoy outside either bulwark has a clear grapple line.
export const rotaryBuoySide=(design,starboard)=>Math.abs(starboard)>design.beam*.5+.35?Math.sign(starboard):0;
export const workingCraneSide=(layout,side)=>layout==='port'||(layout==='both'||layout==='rotary')&&side===-1?-1:1;
export const nextDeployCrane=(vessel,design)=>workingCraneSide(design.hauler,vessel.nextDeploySide);
export function recordDeployCrane(vessel,design,side){if(hasDualCranes(design))vessel.nextDeploySide=-workingCraneSide(design.hauler,side);}
export const deployDuration=(stats,automatic)=>14/(stats.work*stats.deploy*(automatic?stats.autoSetRate:1)*(hasDualCranes(stats)?2:1))*(isSkybridge(stats)?.82:1);
// Deck-local positions are shared by the animation and world-space release.
export const potDropLocal=(design,side,y=0)=>isSplitBow(design)?[SPLIT_BOW.dropX,y,0]:isNightglass(design)?[NIGHTGLASS_CRANE.drop[0],y,NIGHTGLASS_CRANE.drop[2]]:isDeepwell(design)?[wellX,y,0]:design.hauler==='stern'?[-13.5,y,0]:[workX(design,-3.1),y,workingCraneSide(design.hauler,side)*5.6];
export function potReleasePoint(vessel,design,side){
 const [x,,z]=potDropLocal(design,side),along=x*deckSign(design)*design.length/24,across=z*design.beam/7.6,c=Math.cos(vessel.heading),s=Math.sin(vessel.heading);
 return {x:vessel.x+along*c-across*s,y:vessel.y+along*s+across*c};
}

// Keep the grapple line in the opening, never across either bow cheek.
export const bowPotReach=(design,along,across)=>along>=SPLIT_BOW.opening[0]*design.length/24+1 &&
 Math.abs(across)<Math.min(11,2.2+Math.max(0,along-design.length*.50)*.24);
