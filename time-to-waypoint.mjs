import {seaIceNear} from './sea-ice.mjs?v=0.18.137';
import {iceHour,iceOnLeg} from './sea-ice-contact.mjs?v=0.18.138';
import {trackSeaFindGround} from './sea-finds.mjs?v=0.18.138';
import {engineLimit} from './storm-systems.mjs?v=0.18.132';
import {travelBoost} from './speed-curve.mjs?v=0.18.132';
import {vesselStats} from './career.mjs?v=0.18.138';
import {conditions} from './simulation.mjs?v=0.18.140';
import {fuelBurnRate} from './fuel-economy.mjs?v=0.18.132';
import {electricBurn} from './energy.mjs?v=0.18.132';
import {seaLane} from './navigation.mjs?v=0.18.132';
// Ice is checked along the *whole* shortcut, not just at the destination.
function iceBlocksLeg(a,b,stats,hour){
 const segments=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/2400));
 let start=a;
 for(let i=1;i<=segments;i++){
  const end={x:a.x+(b.x-a.x)*i/segments,y:a.y+(b.y-a.y)*i/segments};
  const radius=Math.hypot(end.x-start.x,end.y-start.y)*.5+stats.length+30;
  const floes=seaIceNear({x:(start.x+end.x)*.5,y:(start.y+end.y)*.5,hour,radius});
  if(iceOnLeg(start,end,stats,floes))return true;
  start=end;
 }
 return false;
}
// Instant travel uses the existing safe route and consumes estimated cruising fuel.
export function startWaypointTravel(s){const ap=s.autopilot;if(!ap||s.hull<=0||s.longwakeWork||(s.deckJob&&s.deckJob.kind!=='undock')||s.moored||s.incident||engineLimit(s)<=0||s.tow||(s.skipperMission&&s.skipperMission.kind!=='home')||s.fuel<=0)return null;const route=ap.route||[ap],index=ap.index||0,points=ap.waypoints||[ap],marked=route.findIndex((p,i)=>i>=index&&p.chartWaypoint);if(marked>=0)return {ap,routeIndex:marked,waypoint:route[marked],elapsed:0};for(const waypoint of points){const routeIndex=route.findIndex((p,i)=>i>=index&&Math.hypot(p.x-waypoint.x,p.y-waypoint.y)<.01);if(routeIndex>=0)return {ap,routeIndex,waypoint,elapsed:0};}return null;}
export function advanceWaypointTravel(s,travel){if(s.tow||s.hull<=0||s.longwakeWork||s.autopilot!==travel.ap||s.incident||engineLimit(s)<=0||(s.deckJob&&s.deckJob.kind!=='undock')||s.moored||s.fuel<=0)return {done:true,reason:'interrupted',elapsed:0};
 if(s.deckJob?.kind==='undock')return {done:false,reason:'casting-off',elapsed:0};
 const nodes=(travel.ap.route||[travel.ap]).slice(travel.ap.index||0,travel.routeIndex+1);const stats=vesselStats(s),hour=iceHour(s);let from={x:s.x,y:s.y},distance=0;for(const p of nodes){if(!seaLane(from,p,28))return {done:true,reason:'blocked',elapsed:0};if(iceBlocksLeg(from,p,stats,hour)){s.autopilot=null;s.desiredKnots=s.throttle=0;return {done:true,reason:'ice',elapsed:0};}distance+=Math.hypot(p.x-from.x,p.y-from.y);from=p;}const top=stats.top/(1+conditions(s).waves*.06),speed=Math.min(top,engineLimit(s),Math.max(.1,(s.desiredKnots||6)/1.94384)),seconds=distance/(speed*travelBoost(speed)),load=Math.min(1,speed/top),fuel=stats.powertrain==='electric'?electricBurn(load,stats,seconds):fuelBurnRate(load,stats.fuelUse)*seconds;if(fuel>s.fuel)return {done:true,reason:'fuel',elapsed:0};s.fuel=Math.max(0,s.fuel-fuel);const last=nodes.at(-2)||{x:s.x,y:s.y};s.heading=Math.atan2(from.y-last.y,from.x-last.x);s.x=from.x;s.y=from.y;trackSeaFindGround(s);s.speed=0;s.rudder=0;if(travel.routeIndex<(travel.ap.route?.length||1)-1){travel.ap.index=travel.routeIndex+1;if(travel.ap.waypoints?.length)travel.ap.waypoints.shift();}else{s.autopilot=null;s.desiredKnots=0;if(s.skipperMission?.kind==='home')s.skipperMission.stage='berth';}return {done:true,reason:'arrived',elapsed:0};}
