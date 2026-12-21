import {clearWater,inWorld} from './world.mjs?v=0.18.132';
import {seaLane} from './navigation.mjs?v=0.18.132';
export const DRIFT_REVEAL_RANGE=105;
const STORM_CHECK_SECONDS=125,STORM_REACH=15000,STORM_POT_AGE=1;
export const unlocatedPot=pot=>!!pot.drift&&!pot.drift.found;
export const potChartPoint=pot=>unlocatedPot(pot)?{x:pot.drift.originX,y:pot.drift.originY}:pot;
export const potSetPoint=pot=>pot.drift?{...pot,x:pot.drift.originX,y:pot.drift.originY}:pot;
export const driftCompass=pot=>['N','NE','E','SE','S','SW','W','NW'][pot.drift?.bearing]||'';
const circle=2*Math.PI;
function sweptPoint(p,weather){
 // Wind direction describes where it came from. Offset the drift for a generic surface current.
 const angle=(Number.isFinite(weather.windDirection)?(weather.windDirection+90)*Math.PI/180:(p.id*1.71+p.setAt*.16))+.29*Math.sin(p.id*2.7);
 for(let attempt=0;attempt<5;attempt++){
  const heading=angle+[0,.5,-.5,1.05,-1.05][attempt],meters=(155+Math.min(120,(weather.waves-5.5)*22)+(p.id*47%70))*(attempt>2?.9:1);
  const x=p.x+Math.cos(heading)*meters,y=p.y+Math.sin(heading)*meters;
  if(clearWater(x,y,30)&&seaLane(p,{x,y},12)){
   const bearing=((Math.round((heading+Math.PI/2)/(circle/8))%8)+8)%8;
   return {x,y,bearing};
  }
 }
 return null;
}
export function normalizePotDrift(p){
 const d=p.drift;if(!d)return;
 if(![d.originX,d.originY].every(Number.isFinite)||!inWorld(d.originX,d.originY)||Math.hypot(p.x-d.originX,p.y-d.originY)>400||!Number.isInteger(d.bearing)||d.bearing<0||d.bearing>7){delete p.drift;return;}
 p.drift={originX:d.originX,originY:d.originY,bearing:d.bearing,found:d.found===true};
}
export function tickPotDrift(s,dt,weather,sheltered,onChange=()=>{}){
 if(!s.pots.length){s.buoyStormExposure=0;return;}
 let unresolved=0,drifted=0;
 for(const p of s.pots){
  if(p.drift)drifted++;
  if(!unlocatedPot(p))continue;
  if(Math.hypot(s.x-p.x,s.y-p.y)<=DRIFT_REVEAL_RANGE){p.drift.found=true;onChange(p,'found');}
  else unresolved++;
 }
 if(sheltered||weather.waves<5.7){s.buoyStormExposure=Math.max(0,(s.buoyStormExposure||0)-dt*2);return;}
 if(s.deckJob||s.skipperMission||unresolved>=2||drifted>=2)return;
 s.buoyStormExposure=(s.buoyStormExposure||0)+dt*Math.min(2,(weather.waves-5.5)/1.5);
 if(s.buoyStormExposure<STORM_CHECK_SECONDS)return;
 s.buoyStormExposure=0;
 const p=s.pots.find(p=>!p.crawler&&!p.longwake&&!p.drift&&s.hour-p.setAt>=STORM_POT_AGE&&Math.hypot(s.x-p.x,s.y-p.y)>350&&Math.hypot(s.x-p.x,s.y-p.y)<STORM_REACH);
 if(!p)return;
 const moved=sweptPoint(p,weather);if(!moved)return;
 p.drift={originX:p.x,originY:p.y,bearing:moved.bearing,found:false};p.x=moved.x;p.y=moved.y;
 onChange(p,'drifted');
}
