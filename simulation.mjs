import {CRITICAL_HULL,damageHull,recordHullCasualty} from './hull-casualty.mjs?v=0.18.137';
import {POT_LAUNCHER_SPEED,potLauncherForSet,potLauncherSide} from './pot-launcher.mjs?v=0.18.138';
import {DUAL_CRANE_WAVE_LIMIT,dualCraneInstalled} from './dual-deck-crane.mjs?v=0.18.136';
import {voyageTick,voyageDock,voyagePotSet,voyagePassengerRisk,voyageHelmLocked,voyagePotHaul,voyageTraffic,voyageFilmHaul} from './harbor-voyages.mjs?v=0.18.138';
import {startCrawler,tickCrawler} from './crawler-pots.mjs?v=0.18.134';
import {equipmentForPot} from './equipment.mjs?v=0.18.138';
import {serviceHarborDepth} from './service-harbor-depth.mjs?v=0.18.132';
import {opgMovementBlocked} from './opg-encounter.mjs?v=0.18.132';
import {beginCraneReturn} from './deck-work.mjs?v=0.18.138';
import {isHarborhand} from './harborhand.mjs?v=0.18.132';
import {recordCompanyLanding} from './leaderboard.mjs?v=0.18.132';
import {SEA_FIND_RANGE,markSeaFindPot,trackSeaFindGround,tickSeaFinds,resolveSeaFind,seaFindValue,takeSeaFindPayments,seaFindWaveLimit} from './sea-finds.mjs?v=0.18.138';
import {creditContract} from './harbor-contracts.mjs?v=0.18.132';
import {STORM_SYSTEMS,tickStormSystems,systemStage,engineLimit,deckWorkRate,patchSystem,systemServiceCost} from './storm-systems.mjs?v=0.18.132';
import {recordCrabCondition,tickCrabCondition,landedCrabCondition} from './crab-condition.mjs?v=0.18.132';
import {tickPotDrift,potChartPoint,potSetPoint,unlocatedPot,driftCompass} from './storm-buoys.mjs?v=0.18.134';
import {recordHeraldLanding} from './herald.mjs?v=0.18.138';
import {ICE_STOP,DEICE_SECONDS,iceLevel,stepDeckIce} from './vessel-ice.mjs?v=0.18.136';
import {salmonCatch,addSalmonCatch,salmonHoldRate,isTowedNet,towNetLimit,salmonTowPoint,growSalmonTow} from './salmon-market.mjs?v=0.18.132';
import {moveTow,roundTowRoute} from './tow.mjs?v=0.18.132';
import {rollOverboard,stepOverboard} from './man-overboard.mjs?v=0.18.135';
import {travelBoost} from './speed-curve.mjs?v=0.18.132';
import {crabSpeciesName} from './crab-species.mjs?v=0.18.132';
import {landCrab,addCrabCatch,captureCrabSpecies} from './catch-value.mjs?v=0.18.138';
import {intelligentSetSignal} from './sonar-signal.mjs?v=0.18.138';
import {nextPotNumber} from './pot-numbers.mjs?v=0.18.136';
import {deckSign,isSplitBow} from './vessel-profile.mjs?v=0.18.132';
import {solarCharge,electricBurn,energyPrice} from './energy.mjs?v=0.18.132';
import {isLongwake} from './vessel-profile.mjs?v=0.18.132';
import {LONGWAKE_MAX,LONGWAKE_SPACING,LONGWAKE_ROLL_SECONDS,clampLongwakeCount,longwakeEndCourses,longwakeBuoys,longwakeGroups,onLineCourse,alongLine} from './longwake.mjs?v=0.18.132';
import {deployDuration,nextDeployCrane,potReleasePoint,recordDeployCrane,rotaryBuoySide,workingCraneSide,isIronline,stagedRigTime,advanceIronlineStage,bowPotReach} from './crane-style.mjs?v=0.18.138';
import {resolveFleetContact} from './vessel-collision.mjs?v=0.18.138';
import {seaIceNear} from './sea-ice.mjs?v=0.18.137';
import {iceHour,resolveIceContact} from './sea-ice-contact.mjs?v=0.18.138';
import {fishingPressureMultiplier,recordFishingPressure,recordStringSet,recordStringHaul,syncFishingPressureMarket} from './fishing-log.mjs?v=0.18.132';
import {returnDeckPot,reserveDeckPot} from './volkov-pots.mjs?v=0.18.138';
import {potCatchAt,potCapacity} from './pot-soak.mjs?v=0.18.138';
import {fuelBurnRate} from './fuel-economy.mjs?v=0.18.132';
import {STATION_KEEPING_WAVE_LIMIT,stationKeepingActive,stationKeepingBlock,stationKeepingLoad,stopStationKeeping,tickStationKeeping,toggleStationKeeping} from './station-keeping.mjs?v=0.18.132';
import {prepareRareCatch,awardRareCatch,rareValue,rareById} from './rare-catch.mjs?v=0.18.132';
import {SEA_WEAR_SCALE} from './balance.mjs?v=0.18.132';
import {crabAbundance,crabGroundAt} from './fishing-grounds.mjs?v=0.18.132';
export {groundsAt} from './fishing-grounds.mjs?v=0.18.132';
import {WORLD_VERSION,WORLD_BOUNDS,FISHING_GROUNDS,isLand,inWorld,clearWater} from './world.mjs?v=0.18.132';
import {planSeaRoute,seaLane} from './navigation.mjs?v=0.18.132';
import {tickFleet} from './fleet.mjs?v=0.18.138';
import {skillRank,ensureCareer,vesselStats,settleLanding} from './career.mjs?v=0.18.138';
import {tickIncidents,blocksDeck,randomCareer} from './incidents.mjs?v=0.18.138';
import {QUAY,BERTH,nearestQuay,serviceOnlyQuayAt,isDockingJob,restoreBerth,chooseBerth,quayPoint,buildDockRoute,dockRouteDuration,dockingPose,vesselIntersectsHarbor,castOffPosition,buildCastOffRoute} from './harbor.mjs?v=0.18.132';
export {BERTH} from './harbor.mjs?v=0.18.132';
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const PORT={x:BERTH.x,y:BERTH.y};
export const DECK_LIMIT_KNOTS=5;
export const potSpeedLimit=s=>skillRank(s.career,'maxSpeedHauling')?13:skillRank(s.career,'highSpeedHaul')?7:DECK_LIMIT_KNOTS;
export const longwakeHelmLocked=s=>!!s.longwakeWork;
export const longwakeSpeedLimit=(s,stats=vesselStats(s),w=conditions(s))=>s.longwakeWork?.mode==='haul'?0:
 Math.max(0,Math.min(potSpeedLimit(s)-.1,engineLimit(s)*1.94384,stats.top*1.94384/(1+w.waves*.06)));
const canWorkPots=s=>Math.abs(s.speed)*1.94384 <= potSpeedLimit(s)-(skillRank(s.career,'maxSpeedHauling')?0:1e-6);
export const grounds=FISHING_GROUNDS;
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const CRUISE_SPEEDS=Object.freeze([6,8,10,12,15,18,'max']);
export const normalizeCruiseKnots=value=>CRUISE_SPEEDS.includes(value)?value:null;
function cruiseTarget(s,fallback,stats=vesselStats(s)){
 const choice=normalizeCruiseKnots(s.cruiseKnots),top=stats.top*1.94384;
 if(choice===null)return fallback;
 const limit=Math.floor(top*2)/2;
 return choice==='max'?limit:Math.min(choice,limit);
}
function resumePotCruise(s,j,stats){
 if(j.cruiseFrom>0&&s.desiredKnots===j.cruiseFrom&&!s.longwakeWork&&!s.moored&&!nearPort(s)&&!opgMovementBlocked(s))
  s.desiredKnots=cruiseTarget(s,s.desiredKnots,stats);
}
export function createGame(){return ensureCareer({version:1,vesselModelVersion:1,energySchema:1,worldVersion:WORLD_VERSION,x:180,y:100,heading:-Math.PI/2,speed:0,throttle:0,rudder:0,hour:6.4,money:48000,fuel:500,hull:100,cargo:0,capacity:900,deck:8,pots:[],nextPot:1,engine:0,hold:0,gear:0,paused:true,desiredKnots:0,cruiseKnots:null,intelligentSetRunout:0,deckJob:null,autopilot:null,lights:true,moored:null,weatherOverride:null,weatherMode:'live',ice:0,message:'Welcome aboard F/V Nordvind.',log:[],landed:0});}
function crewActivity(s,kind){s.activity={id:(s.activity?.id||0)+1,kind};}
export function holdingPosition(s,stats=vesselStats(s),w=conditions(s)){
 const blocked=stationKeepingBlock(s,stats,w,nearPort(s));
 return {active:stationKeepingActive(s,stats)&&!blocked,blocked};
}
export function togglePositionHold(s){
 return notify(s,toggleStationKeeping(s,vesselStats(s),conditions(s),nearPort(s)));
}
export const POT_RANGE=80;
export function potBearing(s,p){const dx=p.x-s.x,dy=p.y-s.y;return {along:dx*Math.cos(s.heading)+dy*Math.sin(s.heading),starboard:-dx*Math.sin(s.heading)+dy*Math.cos(s.heading)};}
export function workingSide(s,p){const bearing=potBearing(s,p),stats=vesselStats(s),layout=stats.hauler;return layout==='bow'?bowPotReach(stats,bearing.along,bearing.starboard):layout==='rotary'?!!rotaryBuoySide(stats,bearing.starboard):layout==='both'?Math.abs(bearing.starboard)>1:layout==='stern'?bearing.along*deckSign(stats)< -1&&Math.abs(bearing.starboard)<Math.max(8,-bearing.along*deckSign(stats)):workingCraneSide(layout)*bearing.starboard>1;}
export function potAction(s,accept=()=>true,allowInterior=false){const sorted=(allowInterior?s.pots:longwakeBuoys(s.pots)).filter(p=>!unlocatedPot(p)&&accept(p)).sort((a,b)=>a.setAt-b.setAt||a.id-b.id),eligible=sorted.find(p=>distance(s,p)<POT_RANGE&&workingSide(s,p)),nearest=eligible||sorted[0]||null,meters=nearest?distance(s,nearest):Infinity,starboard=nearest?potBearing(s,nearest).starboard:0;return {pot:nearest,meters,inRange:meters<POT_RANGE,canHaul:meters<POT_RANGE&&workingSide(s,nearest),starboard,kind:meters<POT_RANGE?'haul':'deploy',busy:!!s.deckJob};}
export function setRudder(s,degrees){if(longwakeHelmLocked(s))return;if(Number.isFinite(degrees)&&Math.abs(degrees)>.35)stopStationKeeping(s);s.rudder=clamp(Number.isFinite(degrees)?degrees:0,-35,35)/35;s.autopilot=null;s.skipperMission=null;}
export function autopilotRouteStart(s,append=false){
 if(append&&s.autopilot)return s.autopilot;
 if(s.moored)return castOffPosition(s);
 if(s.deckJob?.kind==='undock')return {x:s.deckJob.targetX,y:s.deckJob.targetY};
 return s;
}
export function setAutopilot(s,x,y,append=false,routeBudget){
 const from=autopilotRouteStart(s,append);
 if(!from||!inWorld(x,y))return false;
 return applyAutopilotRoute(s,x,y,append,planSeaRoute(from,{x,y},false,routeBudget));
}
export function applyAutopilotRoute(s,x,y,append,leg){
 if(s.overboard||s.tow||longwakeHelmLocked(s)||voyageHelmLocked(s))return false;
 if(!leg?.length)return false;
 stopStationKeeping(s);
 const current=append?s.autopilot:null;
 if(s.moored&&!undock(s))return false;const existing=current?.route|| (current?[{x:current.x,y:current.y}]:[]),waypoints=current?.waypoints||(current?[{x:current.x,y:current.y}]:[]);s.skipperMission=null;s.moored=null;s.autopilot={x,y,route:[...existing,...leg.slice(0,-1),{...leg.at(-1),chartWaypoint:true}],index:current?.index||0,waypoints:[...waypoints,{x,y}]};if(s.desiredKnots<=0)s.desiredKnots=cruiseTarget(s,6);notify(s,current?'Waypoint added to autopilot route.':'Autopilot engaged. Steer with A/D or cancel on the chart.');return true;}
export function releasePoint(s,stats=vesselStats(s)){
 const job=s.deckJob?.kind==='deploy'?s.deckJob:null;
 const launcher=job?job.launcher===true:potLauncherForSet(s,stats);
 return potReleasePoint(s,stats,job?workingCraneSide(job.layout,job.side):launcher?potLauncherSide(stats):nextDeployCrane(s,stats),launcher);
}
export function jobProgress(s){return s.deckJob?Math.min(1,s.deckJob.elapsed/s.deckJob.duration):0;}
export function notify(s,text){s.message=text;s.log.unshift({hour:s.hour,text});s.log=s.log.slice(0,8);return text;}
export function weatherAt(hour){
 // ponytail: smooth deterministic fronts, replace with a seeded pressure-field model if a larger world needs regional weather.
 const front=(Math.sin(hour*.53-3.4)+1)/2, gust=Math.sin(hour*1.71)*2.5;
 const precipitation=clamp((front-.35)*1.5,0,1);
 const temperature=.5-5.5*Math.sin(hour*.17+.4)-front*1.3;
 const snowShare=clamp((1-temperature)/2,0,1);
 return {wind:clamp(7+front*34+gust,4,48),waves:.4+front*4.7,fog:clamp((Math.sin(hour*.31+1.1)-.25)*1.25,0,.92),rain:precipitation*(1-snowShare),snow:precipitation*snowShare,temperature,front};
}
export function conditions(s){if(!s.weatherOverride&&s.realWeather?.value&&['wind','waves','rain','fog','front'].every(k=>Number.isFinite(s.realWeather.value[k])))return s.realWeather.value;return s.weatherOverride==='calm'?{wind:7,waves:.5,fog:0,rain:0,temperature:4,front:0}:s.weatherOverride==='rough'?{wind:42,waves:5.5,fog:.13,rain:.95,temperature:4,front:1}:s.weatherOverride==='fog'?{wind:12,waves:1.1,fog:.9,rain:.15,temperature:3,front:.2}:weatherAt(s.worldHour??s.hour);}
export function depthAt(x,y){const local=serviceHarborDepth(x,y);if(local!==null)return Math.max(1,Math.round(local));return Math.round(55+Math.min(180,Math.hypot(x,y)*.055)+24*Math.sin(x*.002)*Math.cos(y*.003));}
export function abundanceAt(x,y,hour=0){return crabAbundance(x,y,hour);}
export const catchAt=potCatchAt;
export function skipperCommand(s,kind){const stats=vesselStats(s),rank=skillRank(s.career,'steer')||0;if(s.deckJob)return notify(s,'Finish the deck operation first.');if(rank<(kind==='pot'?2:1))return notify(s,'Buy Skipper navigation in the harbor shop first.');let point;if(kind==='home')point=quayPoint(0,-90,nearestQuay(s));else if(kind==='pot'){const pot=[...s.pots].sort((a,b)=>a.setAt-b.setAt||a.id-b.id)[0];if(!pot)return notify(s,'No own pots at sea.');const known=potChartPoint(pot),angle=Math.atan2(s.y-known.y,s.x-known.x);point={x:known.x+Math.cos(angle)*86,y:known.y+Math.sin(angle)*86};}else return false;if(!setAutopilot(s,point.x,point.y))return notify(s,'No safe route is available.');s.desiredKnots=stats.top*1.94384;s.autopilot.arrivalRadius=kind==='pot'?3:14;s.skipperMission={kind,stage:'cruise'};return true;}
function finishPickup(s,text){if(s.longwakeWork?.pickup)delete s.longwakeWork;if(s.skipperMission?.restoreAutoHaul===false)s.career.autoHaul=false;s.skipperMission=null;s.autopilot=null;s.desiredKnots=0;s.rudder=0;notify(s,text);}
function pickupRoute(s){
 const stats=vesselStats(s),route=[],waypoints=[],legs=[];let from=s;
 const lines=isLongwake(stats)?longwakeGroups(s.pots).filter(row=>row.length>1&&row.every(p=>!unlocatedPot(p))):[];
 const grouped=new Map(lines.flatMap(row=>row.map(p=>[p,row])));
 const visited=new Set(),ends=lines.length?longwakeEndCourses(s.pots):[];
 for(const pot of s.pots.filter(p=>!unlocatedPot(p)).sort((a,b)=>a.setAt-b.setAt||a.id-b.id)){
  const row=grouped.get(pot);
  if(row){
   if(visited.has(row))continue;
   visited.add(row);
   let found=false;
   for(const e of ends.filter(e=>row.includes(e.pot)).sort((a,b)=>distance(from,a.pot)-distance(from,b.pot))){
    const first=e.pot,x=Math.cos(e.heading),y=Math.sin(e.heading);
    const at=(p,meters)=>({x:p.x+x*meters,y:p.y+y*meters});
    const approach=at(first,-95),stop=at(first,42);
    if(!seaLane(approach,stop,20))continue;
    const path=seaLane(from,approach,18)?[approach]:planSeaRoute(from,approach);
    if(!path)continue;
    const routeIndex=route.length+path.length;
    route.push(...path,{...stop,pickupId:first.id});waypoints.push(stop);
    legs.push({potId:first.id,setAt:first.setAt,heading:e.heading,stop,routeIndex,lineId:first.longwake.id,direction:e.direction,
     members:row.map(p=>({potId:p.id,setAt:p.setAt}))});
    from=stop;found=true;break;
   }
   if(!found)return null;
   continue;
  }
  const base=Math.atan2(pot.y-from.y,pot.x-from.x);let found=false;
  for(let i=0;i<8;i++){
   const heading=base+i*Math.PI/4,f={x:Math.cos(heading),y:Math.sin(heading)},r={x:-f.y,y:f.x};
   const stop=stats.hauler==='bow'?{x:pot.x-f.x*39,y:pot.y-f.y*39}:stats.hauler==='stern'?{x:pot.x+f.x*35*deckSign(stats),y:pot.y+f.y*35*deckSign(stats)}:{x:pot.x-r.x*35,y:pot.y-r.y*35};
   const path=clearWater(stop.x,stop.y,20)&&(seaLane(from,stop,18)?[stop]:planSeaRoute(from,stop));
   if(!path)continue;
   route.push(...path.slice(0,-1),{...stop,pickupId:pot.id});waypoints.push(stop);legs.push({potId:pot.id,setAt:pot.setAt,heading,stop});from=stop;found=true;break;
  }
  if(!found)return null;
 }
 return {route,waypoints,legs};
}
export function pickupAllPots(s){
 if(isHarborhand(vesselStats(s)))return notify(s,'Harborhand supports your fleet and does not fish.');
 if(s.skipperMission?.kind==='pickupAll'){finishPickup(s,'Pickup All Pots cancelled.');return true;}
 if(s.longwakeWork){notify(s,'Finish or cancel the Longwake line first.');return false;}
 if(!skillRank(s.career,'pickupAll')||!skillRank(s.career,'autoHaul')){notify(s,'Buy Pickup All Pots and Auto Haul in the harbor shop first.');return false;}
 if(s.pots.some(p=>p.crawler)){notify(s,'Wait for Crawler Pots to settle before planning automatic pickup.');return false;}
 if(s.deckJob||!s.pots.some(p=>!unlocatedPot(p))){notify(s,s.deckJob?'Finish the deck operation first.':s.pots.length?'Find the drifted buoys using the chart before automatic pickup.':'No own pots at sea.');return false;}
 const departure=s.moored?castOffPosition(s):s,plan=departure&&pickupRoute({...s,...departure});if(!plan){notify(s,'Pickup All Pots: no safe route to every buoy.');return false;}
 if(s.moored&&!undock(s))return false;s.career.fishing='crab';const restoreAutoHaul=!!s.career.autoHaul;s.career.autoHaul=true;s.skipperMission={kind:'pickupAll',restoreAutoHaul,stage:'cruise',legs:plan.legs,potId:plan.legs[0].potId};
 s.autopilot={...plan.route.at(-1),route:plan.route,index:0,waypoints:plan.waypoints};s.desiredKnots=cruiseTarget(s,vesselStats(s).top*1.94384);notify(s,'Pickup All Pots: collection route plotted. Auto Haul enabled.');return true;
}
function advancePickupAll(s){
 const m=s.skipperMission;if(m?.kind!=='pickupAll')return;
 if(!s.career.autoHaul){finishPickup(s,'Pickup All Pots cancelled: Auto Haul disabled.');return;}
 const alive=leg=>(leg.members??[leg]).some(l=>s.pots.some(p=>p.id===l.potId&&p.setAt===l.setAt));
 if(!s.deckJob&&!m.legs.some(alive)){finishPickup(s,s.pots.some(unlocatedPot)?'Known buoys recovered. Find the drifted buoys using the chart.':'Pickup All Pots complete.');return;}
 if(s.cargo+s.salmon>=vesselStats(s).capacity){finishPickup(s,'Pickup All Pots stopped.');potNotice(s,'Not enough room in the hold to haul this pot.');return;}
 if(s.fuel<=0){finishPickup(s,'Pickup All Pots stopped: unload the hold or replenish fuel before continuing.');return;}
 if(s.longwakeWork?.pickup)return;
 const leg=m.legs?.find(l=>alive(l)&&s.deckJob?.potId!==l.potId);
 if(!leg)return;
 m.potId=leg.potId;m.heading=leg.heading;const pot=s.pots.find(p=>p.id===leg.potId&&p.setAt===leg.setAt);
 if(leg.lineId){
  if(!pot||unlocatedPot(pot)){finishPickup(s,'The line buoy moved. Check the chart and start Pickup All Pots again.');return;}
  if(s.deckJob||blocksDeck(s)||!canWorkPots(s)||distance(s,pot)>=POT_RANGE||!onLineCourse(s.heading,leg.heading)||!workingSide(s,pot))return;
  if(s.hour-pot.setAt<vesselStats(s).minSoak){finishPickup(s,'Longwake: the line is still soaking.');return;}
  s.longwakeWork={mode:'haul',id:leg.lineId,direction:leg.direction,heading:leg.heading,hooked:false,pickup:true,routeIndex:leg.routeIndex};
  notify(s,'Pickup All Pots: hauling the connected line.');return;
 }
 if(!s.deckJob&&distance(s,pot)<POT_RANGE&&canWorkPots(s)&&workingSide(s,pot)&&!blocksDeck(s))handlePot(s,pot.id);
}
export function nearPort(s){return !!serviceOnlyQuayAt(s)||distance(s,PORT)<230||distance(s,nearestQuay(s))<230||!!(s.moored&&distance(s.moored,QUAY)<350&&Math.hypot(s.x-s.moored.x,s.y-s.moored.y)<2);}
const HULL_SPEED_RESPONSE=.24;
export function step(s,dt,overboardRandom=Math.random){if(s.paused)return;if(s.secondaryDeckJob&&(!dualHaul(s)||s.tow||s.overboard))stopDualCraneSet(s);if(s.tow){stopStationKeeping(s);s.hour+=dt/45;if(moveTow(s,dt))finishTow(s);trackSeaFindGround(s);return;}if(stepOverboard(s,dt)){stopStationKeeping(s);s.hour+=dt/45;return;}const start={x:s.x,y:s.y,heading:s.heading},prior=new Map([...(s.career?.fleet||[]),...(s.remotePlayers||[]),...voyageTraffic(s)].map(b=>[b.id,{x:b.x,y:b.y,heading:b.heading}]));stepSimulation(s,dt,overboardRandom);const hit=s.moored?null:resolveFleetContact(s,start,prior,dt,voyageTraffic(s));if(!hit&&!s.moored&&!s.overboard&&!s.paused){
  const stats=vesselStats(s),floes=seaIceNear({x:s.x,y:s.y,hour:iceHour(s),radius:stats.length+48});
  const impact=floes.length&&resolveIceContact(s,start,stats,floes,dt);
  if(impact?.damage>0){
   damageHull(s,impact.damage,impact.side);
   stopStationKeeping(s);
   if(!s.hull){s.paused=true;notify(s,'Vessel disabled. Request a tow from the harbor panel.');}
   else notify(s,'Drift ice struck the hull. Back away and steer clear.');
  }
 }if(s.intelligentSetRunout>0)s.intelligentSetRunout=Math.max(0,s.intelligentSetRunout-Math.hypot(s.x-start.x,s.y-start.y));if(hit&&isDockingJob(s.deckJob)&&s.deckJob.elapsed<s.deckJob.approach){s.deckJob=null;Object.assign(s,start,{speed:0});notify(s,'Berth occupied. Docking stopped; choose another berth.');return;}if(hit&&s.message!==`Hull contact with ${hit.name}. Maneuver clear.`)notify(s,`Hull contact with ${hit.name}. Maneuver clear.`);const found=tickSeaFinds(s,Math.random,{sheltered:nearPort(s)});if(found==='spotted')notify(s,'A blinking buoy spotted. Check the chart or approach to recover it.');else if(found==='retired')notify(s,'The secret ground is gone. Any pots left there will come up empty.');}
const ironlineClear=(s,drop,stats)=>s.pots.every(p=>distance(drop,p)>=stats.spacing);
export function autoSetOpportunity(s,stats=vesselStats(s)){const c=s.career;if(s.longwakeWork||isHarborhand(stats)||!c||!skillRank(c,'autoDeploy')||c.fishing!=='crab'||nearPort(s)||blocksDeck(s)||!deckWorkRate(s,'deploy'))return false;if(s.deckJob)return s.deckJob.kind==='deploy';
 if(isLongwake(stats)&&longwakeIntelligent(s)){
  const count=clampLongwakeCount(c.longwakeCount),point=releasePoint(s,stats);
  return s.deck>=count&&s.money>=count*stats.baitCost&&s.pots.every(p=>distance(s,p)>=stats.spacing&&distance(point,p)>=stats.spacing)&&intelligentSetSignal(s,point);
 }
 return !!((c.autoDeploy||c.intelligentAutoSet&&skillRank(c,'intelligentAutoSet')&&intelligentSetSignal(s,releasePoint(s,stats)))&&s.deck>0&&s.money>=stats.baitCost&&s.pots.every(p=>distance(s,p)>=stats.spacing)&&(!isIronline(stats)||ironlineClear(s,releasePoint(s,stats),stats)));}
export function autoHaulApproach(s,stats=vesselStats(s)){const c=s.career;if(s.longwakeWork||isHarborhand(stats)||!c?.autoHaul||!skillRank(c,'autoHaul')||c.fishing!=='crab'||nearPort(s)||blocksDeck(s)||!deckWorkRate(s,'haul')||s.cargo+s.salmon>=stats.capacity)return false;if(s.deckJob)return s.deckJob.kind==='haul';const reach=POT_RANGE+Math.max(45,Math.abs(s.speed)*12);return s.pots.some(p=>{if(p.crawler||unlocatedPot(p)||s.hour-p.setAt<stats.minSoak||distance(s,p)>reach)return false;const b=potBearing(s,p);return b.along>=-POT_RANGE&&Math.abs(b.starboard)<POT_RANGE*.9&&(stats.hauler==='bow'?bowPotReach(stats,b.along,b.starboard):stats.hauler==='rotary'?!!rotaryBuoySide(stats,b.starboard):stats.hauler==='both'||stats.hauler==='stern'||(stats.hauler==='port'?b.starboard<0:b.starboard>0));});}
function stepSimulation(s,dt,overboardRandom){
 if(s.paused)return;
 dt=clamp(dt,0,1);if(s.dieselSlick){s.dieselSlick.remaining-=dt;if(s.dieselSlick.remaining<=0)s.dieselSlick=null;}s.autoSetSlowing=false;s.autoHaulSlowing=false;s.hour+=dt/45;syncFishingPressureMarket(s);const stats=vesselStats(s);s.fuel=Math.min(stats.tank,s.fuel+solarCharge(stats,s.worldHour??s.hour,conditions(s),dt));tickIncidents(s,dt,stats,conditions(s),nearPort(s));if(s.career)tickFleet(s,dt,conditions(s));
 const w=conditions(s),sheltered=nearPort(s),activeJob=s.deckJob?.kind,repairing=activeJob==='damageRepair';
 voyageTick(s,dt,{depthAt,weather:w,stats});
 const charterHold=voyageHelmLocked(s);
 if(charterHold){s.desiredKnots=s.speed=s.rudder=s.throttle=0;s.autopilot=s.skipperMission=null;}
 const wasHolding=stationKeepingActive(s,stats),holding=tickStationKeeping(s,stats,w,sheltered);
 if(wasHolding&&!holding&&w.waves>=STATION_KEEPING_WAVE_LIMIT)notify(s,'Station keeping released: sea too rough.');
 // Ironline's gantry can rig one additional pot, but cannot reserve, bait or release it early.
 if(isIronline(stats)){
  if(s.deck<=0||s.career.fishing!=='crab'||sheltered||s.moored||s.fuel<=0||Math.abs(s.speed)<=.15
   ||s.deckJob&&!(s.deckJob.kind==='deploy'&&s.deckJob.released))delete s.ironlineStage;
  else if(!blocksDeck(s))advanceIronlineStage(s,dt,deckWorkRate(s,'deploy'),deployDuration(stats,s.career.autoDeploy||s.career.intelligentAutoSet));
 }else if(s.ironlineStage!==undefined)delete s.ironlineStage;
 tickCrabCondition(s,dt/45);
 for(const pot of s.pots)if(pot.crawler&&tickCrawler(pot,dt)){
  const groundHour=s.worldHour??s.hour;
  Object.assign(pot,{setAt:s.hour,groundSetAt:groundHour,crabSpecies:captureCrabSpecies(pot,groundHour),
   habitatCycle:syncFishingPressureMarket(s),stockAtSet:fishingPressureMultiplier(s,pot)});
 }
 tickPotDrift(s,dt,w,sheltered,(pot,event)=>notify(s,event==='found'?`Pot ${pot.id} buoy sighted. Chart position updated.`:`Pot ${pot.id} buoy drifted ${driftCompass(pot)}. Check the last known position on the chart.`));
 tickStormSystems(s,dt,w,stats,sheltered,{
  engine:repairing?0:Math.min(1,Math.abs(s.throttle||0)*1.3),
  crane:['deploy','haul','netSet','netHaul'].includes(activeJob)?1:0,
  winch:activeJob==='haul'?1.25:0,tank:s.cargo>0?.72:0,
 },(key,stage)=>notify(s,stage==='warning'?`${STORM_SYSTEMS[key].name}: heavy-sea strain. Ease off or seek shelter.`:`${STORM_SYSTEMS[key].name} failed. Select a temporary repair.`));
 if(repairing){
  const job=s.deckJob;s.throttle=0;s.rudder=0;s.speed*=Math.exp(-dt*HULL_SPEED_RESPONSE);
  if(Math.abs(s.speed)>.28){
   const x=s.x+Math.cos(s.heading)*s.speed*dt,y=s.y+Math.sin(s.heading)*s.speed*dt;
   if(clearWater(x,y,Math.max(14,stats.beam))){s.x=x;s.y=y;}else s.speed=0;
   return;
  }
  s.speed=0;job.elapsed+=dt*Math.max(.2,stats.repair);
  if(job.elapsed>=job.duration){
   patchSystem(s,job.component);s.deckJob=s.suspendedDeckWork||null;delete s.suspendedDeckWork;
   notify(s,`${STORM_SYSTEMS[job.component].name}: temporary repair complete. Permanent repair required in port.`);
  }
  return;
 }
 const heated=s.deckJob?.kind!=='deice'&&stepDeckIce(s,stats,w,dt,sheltered);
 if(!heated&&!s.deckJob&&!s.moored&&!sheltered&&!s.incident&&s.ice>=ICE_STOP){
  s.deckJob={kind:'deice',elapsed:0,duration:DEICE_SECONDS,x:s.x,y:s.y,initialIce:s.ice};
  notify(s,'Ice on deck. Slowing to a stop for the crew.');
 }
 if(s.deckJob?.kind==='undock'){const j=s.deckJob;if(!j.route){j.route=buildCastOffRoute({x:j.x,y:j.y,heading:j.startHeading,career:s.career},{x:j.targetX,y:j.targetY,heading:j.targetHeading});const duration=dockRouteDuration(j.route);j.elapsed*=duration/j.duration;j.duration=duration;}j.elapsed=Math.min(j.duration,j.elapsed+dt);Object.assign(s,dockingPose(j.route,j.elapsed));s.throttle=0;s.rudder=0;if(j.elapsed>=j.duration){s.deckJob=null;s.speed=0;notify(s,'Clear of the quay. Manual helm or autopilot ready.');}return;}
 if(s.deckJob?.kind==='serviceDock'){
  const j=s.deckJob,quay=serviceOnlyQuayAt(j.berth);
  if(j.reservationPending){s.speed=0;return;}
  if(!quay||quay!==serviceOnlyQuayAt(j)||!restoreBerth(j.berth,s.career.boat)||
     [...(s.career.fleet||[]),...(s.remotePlayers||[])].some(o=>distance(o,j.berth)<25)){
   s.deckJob=null;s.speed=0;notify(s,'Berth unavailable. Docking stopped.');return;
  }
  if(!j.route){s.deckJob=null;s.speed=0;notify(s,'No clear approach to the service quay. Move farther offshore.');return;}
  j.elapsed=Math.min(j.duration,j.elapsed+dt);
  Object.assign(s,dockingPose(j.route,j.elapsed));s.throttle=0;s.rudder=0;s.autopilot=null;
  if(j.elapsed>=j.duration){
   s.moored={...j.berth};s.speed=0;s.deckJob=null;
   notify(s,'Secured at the service berth. Fuel and repairs available; catch stays aboard.');
   voyageDock(s,quay.id,{depthAt,weather:w,stats});
  }
  return;
 }
 if(s.deckJob?.kind==='unload'){const j=s.deckJob;
 if(serviceOnlyQuayAt(s)||(j.berth&&serviceOnlyQuayAt(j.berth))){
  s.deckJob=null;s.speed=0;notify(s,'This port is service-only. Take your catch to Dutch Harbor.');return;
 }
 if(j.reservationPending){s.speed=0;return;}const others=[...(s.career?.fleet||[]),...(s.remotePlayers||[])];if(j.berth&&others.some(o=>Math.hypot(o.x-j.berth.x,o.y-j.berth.y)<25)){s.deckJob=null;s.speed=0;notify(s,'Berth occupied. Docking stopped; choose another berth.');return;}if(!j.route){j.route=buildDockRoute({x:j.x,y:j.y,heading:j.startHeading,career:s.career},j.berth||BERTH);if(!j.route.length){s.deckJob=null;s.speed=0;notify(s,'No clear approach to the service quay. Move farther offshore.');return;}const oldApproach=j.approach;j.approach=Math.max(.01,dockRouteDuration(j.route));j.elapsed=j.elapsed<oldApproach?j.elapsed*j.approach/oldApproach:j.approach+j.elapsed-oldApproach;j.duration=j.approach+clamp(j.unloadSeconds??22,1,120);}j.elapsed+=dt;Object.assign(s,dockingPose(j.route,Math.min(j.elapsed,j.approach)));s.throttle=0;s.desiredKnots=0;s.rudder=0;s.autopilot=null;if(j.elapsed>=j.duration){const beforeVoyage=s.harborVoyage?.result;voyageDock(s,'dutch',{depthAt,weather:w,stats});const voyageNotice=beforeVoyage!==s.harborVoyage?.result?s.message:null;const kg=Math.min(j.cargoKg,s.cargo);const catchCondition=landedCrabCondition(s,kg,s.hour);let lots;const crabRevenue=landCrab(s,kg,landed=>{lots=landed;})*catchCondition,contractBonus=creditContract(s,'dutch',lots,catchCondition);const fish=Math.min(j.salmonKg||0,s.salmon||0);s.salmon-=fish;const bonus=rareValue(s)+(nearestQuay(s)===QUAY?takeSeaFindPayments(s):0),receipt=settleLanding(s,(crabRevenue+fish*salmonHoldRate(s))*stats.priceBonus+bonus+contractBonus);s.rareHold={};recordHeraldLanding(s,{boat:s.career.boat,port:'dutch',crab:kg,salmon:fish,...(kg+fish<=stats.capacity?{capacity:stats.capacity}:{}),crabRate:kg?crabRevenue/kg:0,gross:receipt.gross,net:receipt.net,bonus,...(contractBonus?{contractBonus}:{})});recordCompanyLanding(s,kg+fish,receipt.net);s.landed+=kg+fish;s.deckJob=null;s.speed=0;s.moored={x:s.x,y:s.y,heading:s.heading};notify(s,kg||fish||bonus?`${kg} kg crab + ${fish} kg salmon landed.${bonus?` Special catch bonus ${bonus.toLocaleString('en-US')} kr.`:''}${contractBonus?` Contract complete +${contractBonus.toLocaleString('en-US')} kr.`:''} Net +${Math.round(receipt.net).toLocaleString('en-US')} kr${receipt.repaid?`; loan repaid ${Math.round(receipt.repaid)} kr`:''}.`:(stats.bowDock?'Secured bow-first. Hold empty. Ready for service.':'Secured alongside. Hold empty. Ready for service.'));if(voyageNotice)s.message=voyageNotice;}return;}
 if(s.deckJob?.kind==='undock')return;
 if(s.moored){if(Math.abs(s.desiredKnots||0)>.01||s.autopilot){if(!undock(s)){s.desiredKnots=0;}return;}else{Object.assign(s,s.moored);s.speed=0;s.throttle=0;s.rudder=0;return;}}
 const deicing=s.deckJob?.kind==='deice';
 if(!deicing)advancePickupAll(s);
 if(s.skipperMission?.kind==='home'&&s.skipperMission.stage==='berth'&&!s.deckJob&&nearPort(s)&&Math.abs(s.speed)<1){s.skipperMission=null;dock(s);return;}
 const power=s.fuel>0&&s.hull>0&&s.incident?.system!=='engine'?1:0,top=stats.top/(1+w.waves*.06),engineTop=Math.min(top,engineLimit(s));
 let command=s.desiredKnots||0;
 const lineHelm=longwakeHelmLocked(s),lineLimit=lineHelm?longwakeSpeedLimit(s,stats,w):Infinity;
 if(lineHelm){
  // Line work owns the heading until the final pot or a manual stop.
  s.rudder=0;
 }else if(s.autopilot&&!deicing){
  const ap=s.autopilot,target=ap.route?.[ap.index||0]||ap,dx=target.x-s.x,dy=target.y-s.y,d=Math.hypot(dx,dy),pickup=s.skipperMission?.kind==='pickupAll';
  const hooked=!target.pickupId||!s.pots.some(p=>p.id===target.pickupId)||s.deckJob?.potId===target.pickupId;
  if(d<18&&ap.route&&(ap.index||0)<ap.route.length-1&&hooked)ap.index++;
  else if(!pickup&&d<(ap.arrivalRadius||14)){if(s.skipperMission?.kind==='home')s.skipperMission.stage='berth';else s.skipperMission=null;s.autopilot=null;s.desiredKnots=0;command=0;s.rudder=0;notify(s,'Autopilot: destination reached. Slowing down.');}
  else {
   const error=Math.atan2(Math.sin(Math.atan2(dy,dx)-s.heading),Math.cos(Math.atan2(dy,dx)-s.heading));s.rudder=clamp(error/.55,-1,1);
   command=pickup?command*Math.max(.25,Math.cos(error)):Math.min(Math.max(0,command),Math.sqrt(Math.max(0,d-(ap.arrivalRadius||14)*.8)*(s.skipperMission?.kind==='pot'?.12:.45))*1.94384)*Math.max(.25,Math.cos(error));
   if(pickup&&target.pickupId&&d<180)command=Math.min(command,potSpeedLimit(s)-.5);
   if(pickup&&ap.index===ap.route.length-1&&hooked){command=potSpeedLimit(s)-.5;s.rudder=0;}
  }
 }
 s.autoSetSlowing=lineHelm?command>lineLimit:command>potSpeedLimit(s)-.5&&(autoSetOpportunity(s,stats)||s.career.intelligentAutoSet&&skillRank(s.career,'intelligentAutoSet')&&s.career.fishing==='crab'&&!nearPort(s)&&s.intelligentSetRunout>0);s.autoHaulSlowing=autoHaulApproach(s,stats)&&command>potSpeedLimit(s)-.5;if(lineHelm)command=clamp(command,0,lineLimit);else if(s.autoSetSlowing||s.autoHaulSlowing)command=Math.min(command,potSpeedLimit(s)-.5);
 if(s.skipperMission?.kind==='pickupAll'&&blocksDeck(s)){command=0;s.rudder=0;}
 if(deicing||charterHold||opgMovementBlocked(s)){command=0;s.rudder=0;}
 if(s.incident?.system==='steering')s.rudder=0;if(s.incident?.system==='navigation')command=clamp(command,-3,3);
 const potWork=s.deckJob?.kind==='deploy'||s.deckJob?.kind==='haul';
 const workLimit=potWork?(skillRank(s.career,'maxSpeedHauling')?13:potSpeedLimit(s)-.1):4.9;
 const requested=(s.deckJob?clamp(command,-workLimit,workLimit):command)/1.94384,target=clamp(requested,-engineTop*.35,engineTop)*power;
 s.throttle=engineTop>0?clamp(requested/top,-.35,1)*power:0;s.speed+=(target-s.speed)*(1-Math.exp(-dt*HULL_SPEED_RESPONSE));
 if(deicing){
  const j=s.deckJob;
  if(Math.abs(s.speed)<=.28){
   s.speed=0;
   if(!s.incident){
    j.elapsed+=dt;
    s.ice=iceLevel(j.initialIce*(1-j.elapsed/j.duration));
    if(j.elapsed>=j.duration){s.deckJob=null;notify(s,'Ice cleared. Resuming course.');}
   }
  }
 }
 advanceDualCrane(s,stats,w,dt);
 if(s.deckJob&&!deicing&&!blocksDeck(s)&&!(s.incident?.system==='net'&&s.deckJob.kind.startsWith('net'))){const j=s.deckJob;j.elapsed+=dt*(j.longwakeFeed==='roller'?1:deckWorkRate(s,j.kind))*(s.incident?.system==='crew'?.5:1);
 if(j.longwakeFeed==='load'&&j.elapsed>=j.duration*.42&&s.longwakeWork?.id===j.longwake?.id)s.longwakeWork.staged=true;
 if(j.kind==='deploy'&&!j.released&&j.elapsed>=j.duration*.9){
 const drop=releasePoint(s,stats);
 const line=j.longwake&&s.longwakeWork?.mode==='set'&&s.longwakeWork.id===j.longwake.id?s.longwakeWork:null;
 const last=line&&longwakeGroups(s.pots).find(g=>g[0].longwake.id===line.id)?.at(-1);
 const unsafeLine=j.longwake&&(!clearWater(drop.x,drop.y,20)||last&&!seaLane(last,drop,14));
 if(line&&!unsafeLine&&(s.speed<.42||!onLineCourse(s.heading,line.heading)||last&&alongLine(last,drop,line.heading)<LONGWAKE_SPACING)){
  j.elapsed=j.duration*.8999; // Pot stays on the roller until its actual drop position is ready.
 }else{
 const weak=j.intelligentDrop&&!intelligentSetSignal(s,drop);
 const close=isIronline(stats)&&!ironlineClear(s,drop,stats);
 const blockedBow=isSplitBow(stats)&&!clearWater(drop.x,drop.y,6);
 const blockedLauncher=j.launcher&&!clearLauncherDrop(s,stats,drop);
 if(unsafeLine||weak||close||blockedBow||blockedLauncher){
  if(unsafeLine)delete s.longwakeWork;
  returnDeckPot(s,j);s.money+=Number.isFinite(j.baitCost)?Math.max(0,j.baitCost):stats.baitCost;s.deckJob=null;
  notify(s,unsafeLine?'Longwake line stopped: shallow or obstructed water.':blockedBow?'Forkwake held the pot: no clear water in the bow opening.':blockedLauncher?'Pot Launcher held the pot: clear water and spacing required.':weak?'Intelligent Auto Set held this pot: the drop point left the two darkest sonar bands.':'Auto Set held this pot: the drop point is inside the spacing ring.');
 }else{
  j.released={...drop,at:s.hour,groundHour:s.worldHour??s.hour,habitatCycle:syncFishingPressureMarket(s),stockAtSet:fishingPressureMultiplier(s,drop)};
  if(!j.longwakeFeed&&!j.launcher)beginCraneReturn(s,stats,workingCraneSide(j.layout,j.side),s.hour);
  if(isIronline(stats)&&s.deck>0&&Math.abs(s.speed)>.15)s.ironlineStage=0;
 }
 }
 }if(s.deckJob===j&&j.elapsed>=j.duration){
 if(j.kind==='deploy')finishPotDeployment(s,j,stats,j.released||{...releasePoint(s),at:s.hour,groundHour:s.worldHour??s.hour},w);
 else if(j.kind==='netSet'){s.nets.push({id:s.nextPot++,...salmonTowPoint(s,stats),setAt:s.hour,towKg:0});notify(s,'Salmon net out. Keep moving to fill it.');}
 else if(j.kind==='netHaul'){const net=s.nets.find(n=>n.id===j.netId);if(net){const kg=Math.min(j.catchKg,Math.max(0,stats.capacity-s.cargo-s.salmon));addSalmonCatch(s,kg,net,s.hour);s.lastHaul={kg,species:'salmon'};s.nets=s.nets.filter(n=>n.id!==j.netId);notify(s,`${kg} kg salmon sorted into the hold.`);revealRare(s,j.rareId,'salmon');}}
 else if(j.seaFind===true){const found=resolveSeaFind(s);if(found)notify(s,'Blinking buoy recovered.');}
 else if(j.lineLost){
  if(s.pots.some(p=>p.id===j.potId)){
   s.pots=s.pots.filter(p=>p.id!==j.potId);
   s.nextPot=nextPotNumber(s.pots);
   s.lostPots=(s.lostPots||0)+1;
   if(j.longwakeHaul&&s.longwakeWork?.pickup)finishPickup(s,'Pickup All Pots stopped.');
   else if(j.longwakeHaul)delete s.longwakeWork;
   potNotice(s,'The pot line snapped. The pot and its catch were lost.');
  }
 }
 else {const p=s.pots.find(p=>p.id===j.potId);if(p){if(j.longwakeHaul&&s.longwakeWork?.id===p.longwake?.id)s.longwakeWork.hooked=true;const caught=Math.min(p.secretCrab==='spent'?0:j.catchKg,Math.max(0,stats.capacity-s.cargo-(s.salmon||0))),species=captureCrabSpecies(p),kg=caught-voyagePotHaul(s,{species,kg:caught,pot:potSetPoint(p)},{depthAt,weather:w,stats});recordCrabCondition(s,kg,s.hour);addCrabCatch(s,kg,potSetPoint(p),s.crabMarketHour??s.worldHour??s.hour);recordFishingPressure(s,potSetPoint(p),kg);recordStringHaul(s,potSetPoint(p),kg);voyageFilmHaul(s,{species,kg,pot:potSetPoint(p)},{depthAt,weather:w,stats});s.lastHaul={kg,potKg:p.secretCrab==='spent'?0:j.catchKg,species:'crab',crabSpecies:captureCrabSpecies(p),potCapacity:potCapacity(p)};returnDeckPot(s,p);s.pots=s.pots.filter(p=>p.id!==j.potId);s.nextPot=nextPotNumber(s.pots);notify(s,`Pot ${j.potId} emptied. ${kg} kg of crab sorted into the hold.${s.lastHaul.crabSpecies?` ${crabSpeciesName(s.lastHaul.crabSpecies)}.`:''}`);if(p.secretCrab!=='spent')revealRare(s,j.rareId,'crab');}}s.deckJob=null;if(s.secondaryDeckJob)stopDualCraneSet(s);if(j.kind==='deploy'||j.kind==='haul')voyagePassengerRisk(s,overboardRandom,w);if((j.kind==='deploy'||j.kind==='haul')&&rollOverboard(s,j.side,overboardRandom,w))return;if(j.kind==='deploy'||j.kind==='haul'&&!j.lineLost&&!j.seaFind)resumePotCruise(s,j,stats);}}
 const previous={x:s.x,y:s.y,heading:s.heading,career:s.career};
 s.heading+=s.rudder*stats.steer*dt*(.07+Math.abs(s.speed)*.024)*(s.speed<0?-1:1);
 const boost=travelBoost(s.speed);s.x+=Math.cos(s.heading)*s.speed*dt*boost;s.y+=Math.sin(s.heading)*s.speed*dt*boost;
 if(!holding&&!charterHold&&!opgMovementBlocked(s)&&!nearPort(s)){s.x+=Math.sin(s.hour*.6)*dt*.16*w.waves;s.y+=dt*.055*w.waves;}
 if((!vesselIntersectsHarbor(previous)&&vesselIntersectsHarbor(s))||(!vesselOnLand(previous)&&vesselOnLand(s))){const impact=Math.abs(s.speed);s.x=previous.x;s.y=previous.y;s.heading=previous.heading;s.speed*=.15;damageHull(s,Math.max(0,impact-.8)*.08);}
 s.fuel=stats.powertrain==='electric'?clamp(s.fuel-electricBurn(s.throttle,stats,dt)*power,0,stats.tank):Math.max(0,s.fuel-dt*fuelBurnRate(holding?stationKeepingLoad(w):s.throttle,stats.fuelUse)*power);
 if(w.waves>3.5&&Math.abs(s.speed)>3)damageHull(s,dt*(w.waves-3.5)*.016*(Math.abs(s.speed)-3)/stats.protection*SEA_WEAR_SCALE);
 if(!inWorld(s.x,s.y)){s.x=clamp(s.x,WORLD_BOUNDS.left,WORLD_BOUNDS.right);s.y=clamp(s.y,WORLD_BOUNDS.top,WORLD_BOUNDS.bottom);s.speed=0;s.desiredKnots=0;}
 if(!deicing&&!charterHold){advanceSalmonTow(s,stats,dt);tickAutomation(s);}
 if(s.hull<=CRITICAL_HULL)recordHullCasualty(s);
 if(s.hull===0){s.paused=true;notify(s,'Vessel disabled. Request a tow from the harbor panel.');}
}
export const LOST_POT_PRICE=25000; // $2,500 at the fixed 10:1 save-ledger conversion.
function potNotice(s,text){
 if(s.message===text)return;
 notify(s,text);
 (s.popupEvents??=[]).push({text,hour:s.hour,kind:'fishing'});
}
export function replaceLostPots(s){
 const count=s.lostPots||0,cost=count*LOST_POT_PRICE;
 if(!s.moored||s.deckJob||serviceOnlyQuayAt(s)||!count||s.money<cost)return false;
 s.money-=cost;
 s.deck+=count;
 s.lostPots=0;
 notify(s,'Lost pots replaced.');
 return true;
}
export function predictedPotCatch(s,pot,stats=vesselStats(s)){
 const ground=potSetPoint(pot);
 return Math.floor(catchAt(ground,s.hour,stats.crabYield)*
  (ground.secretCrab==='rich'?1:competingCatchMultiplier(ground,s.worldHour??s.hour,s.remotePlayers)));
}
export function sellAuctionCatch(s,m,multiplier){
 if(!m||m!==s.harborVoyage||m.kind!=='auction'||m.result||m.auctionSold||
  !Number.isFinite(multiplier)||multiplier<=1||multiplier>2||s.tow||s.deckJob||s.moored||nearPort(s)||Math.abs(s.speed)>=1)return null;
 const crab=Math.max(0,s.cargo||0),fish=Math.max(0,s.salmon||0);
 if(crab+fish<=0)return null;
 const stats=vesselStats(s),condition=landedCrabCondition(s,crab,s.hour),crabGross=landCrab(s,crab)*condition;
 s.salmon=0;m.auctionSold=true;
 const receipt=settleLanding(s,(crabGross+fish*salmonHoldRate(s))*stats.priceBonus*multiplier);
 recordCompanyLanding(s,crab+fish,receipt.net);s.landed+=crab+fish;
 notify(s,`Floating Auction: ${Math.round(crab+fish)} kg sold. Net ${Math.round(receipt.net)} kr.`);
 return {kg:crab+fish,net:receipt.net,gross:receipt.gross};
}
export function competingCatchMultiplier(pot,hour,peers=[]){
 const competitors=peers.filter(p=>p.pots?.length&&!p.id?.includes('-fleet-'));
 if(!competitors.length)return 1;
 const ground=crabGroundAt(pot,hour);
 if(!ground)return 1;
 const rivals=competitors.filter(p=>crabGroundAt(p,hour)?.id===ground.id&&p.pots.some(gear=>crabGroundAt(gear,hour)?.id===ground.id)).length;
 return .8**rivals;
}
const clearLauncherDrop=(s,stats,drop)=>
 inWorld(drop.x,drop.y)&&clearWater(drop.x,drop.y,6)&&s.pots.every(p=>distance(drop,p)>=stats.spacing);
function finishPotDeployment(s,j,stats,drop,w){
 if(j.intelligent&&s.career.intelligentAutoSet)s.intelligentSetRunout=300;
 const p={id:nextPotNumber([...s.pots,...(s.skipperMission?.kind==='pickupAll'?s.skipperMission.legs.flatMap(leg=>(leg.members??[leg]).map(p=>({id:p.potId}))):[])]),x:drop.x,y:drop.y,setAt:drop.at,groundSetAt:drop.groundHour??drop.at,baitRank:j.baitRank??0,crabSpecies:captureCrabSpecies(drop,drop.groundHour??drop.at),stockAtSet:drop.stockAtSet??fishingPressureMultiplier(s,drop),habitatCycle:drop.habitatCycle??syncFishingPressureMarket(s),...(j.volkov?{volkov:true}:{}),...(j.potModel?{potModel:j.potModel}:{}),...(j.fillSensor?{fillSensor:true}:{}),...(j.buoyStyle?{buoyStyle:j.buoyStyle}:{}),...(j.longwake?{longwake:j.longwake}:{})};markSeaFindPot(s,p);if(p.potModel==='crawler'&&!p.longwake&&!p.volkov&&!p.secretCrab)startCrawler(p,p.groundSetAt,p.habitatCycle);s.pots.push(p);if(!j.launcher)recordDeployCrane(s,stats,j.side);recordStringSet(s,p);s.nextPot=nextPotNumber(s.pots);notify(s,j.dualLane?'Second crane set a pot. Hauling continues.':'Pot deployed. Clear the range ring before setting another.');voyagePotSet(s,p,{depthAt,weather:w,stats});
 return p;
}
const dualHaul=s=>s.deckJob?.kind==='haul'&&!s.deckJob.lineLost&&!s.deckJob.seaFind&&
 !s.deckJob.longwakeHaul&&!s.deckJob.longwake&&!s.deckJob.launcher&&Number.isInteger(s.deckJob.potId)&&
 s.pots.some(p=>p.id===s.deckJob.potId&&!p.longwake);
function dualCraneUnsafe(s,stats,w){
 if(!dualCraneInstalled(s,stats))return 'Dual crane is not fitted to this vessel.';
 if(s.tow||s.overboard||s.moored||nearPort(s)||s.longwakeWork||s.skipperMission||voyageHelmLocked(s)||
  opgMovementBlocked(s)||s.career.fishing!=='crab'||isTowedNet(s.nets?.[0]))
  return 'The second crane works only during an ordinary crab haul at sea.';
 if(blocksDeck(s)||!deckWorkRate(s,'deploy')||!deckWorkRate(s,'haul'))
  return 'Deck machinery is unavailable.';
 if(w.waves>DUAL_CRANE_WAVE_LIMIT)return 'Sea state is too rough to run both cranes.';
 if(!canWorkPots(s))return 'Slow down before using both cranes.';
 return '';
}
export function dualCraneSetBlock(s,stats=vesselStats(s),w=conditions(s)){
 if(s.paused)return 'Resume the game to use the second crane.';
 if(s.secondaryDeckJob)return 'Second crane already working.';
 if(!dualHaul(s))return 'Start hauling before using the second crane.';
 const unsafe=dualCraneUnsafe(s,stats,w);if(unsafe)return unsafe;
 if(s.deck<=0||s.pots.length>=200)return 'No spare pot available for the second crane.';
 if(s.money<stats.baitCost)return 'Not enough bait for the second crane.';
 const haul=s.deckJob,remaining=(haul.duration-haul.elapsed)/deckWorkRate(s,'haul');
 if(remaining<deployDuration(stats,false)/deckWorkRate(s,'deploy')+.15)
  return 'Not enough haul time for a second crane set.';
 return '';
}
export function startDualCraneSet(s){
 const stats=vesselStats(s),block=dualCraneSetBlock(s,stats);
 if(block){notify(s,block);return false;}
 const volkov=reserveDeckPot(s);s.money-=stats.baitCost;
 s.secondaryDeckJob={kind:'deploy',dualLane:true,layout:'both',side:-workingCraneSide(s.deckJob.layout,s.deckJob.side),
  haulPot:s.deckJob.potId,elapsed:0,duration:deployDuration(stats,false),x:s.x,y:s.y,
  baitCost:stats.baitCost,baitRank:stats.baitRank,...(volkov?{volkov:true}:{}),...equipmentForPot(s,volkov)};
 notify(s,'Second crane setting a separate pot.');return true;
}
export function stopDualCraneSet(s,announce=true){
 const j=s.secondaryDeckJob;if(!j)return false;
 s.secondaryDeckJob=null;
 if(j.released)finishPotDeployment(s,j,vesselStats(s),j.released,conditions(s));
 else {
  returnDeckPot(s,j);s.money+=j.baitCost;
  if(announce)notify(s,'Second crane stopped. Pot and bait returned.');
 }
 return true;
}
function advanceDualCrane(s,stats,w,dt){
 const j=s.secondaryDeckJob;if(!j)return;
 if(!dualHaul(s)||j.haulPot!==s.deckJob.potId||dualCraneUnsafe(s,stats,w)){
  stopDualCraneSet(s);return;
 }
 j.elapsed=Math.min(j.duration,j.elapsed+dt*deckWorkRate(s,'deploy')*(s.incident?.system==='crew'?.5:1));
 if(!j.released&&j.elapsed>=j.duration*.9){
  const drop=potReleasePoint(s,stats,j.side);
  if(!inWorld(drop.x,drop.y)||!clearWater(drop.x,drop.y,12)||
   s.pots.some(p=>distance(p,drop)<12)){
   stopDualCraneSet(s,false);notify(s,'Second crane held its pot: no clear drop on the opposite side.');return;
  }
  j.released={...drop,at:s.hour,groundHour:s.worldHour??s.hour,habitatCycle:syncFishingPressureMarket(s),stockAtSet:fishingPressureMultiplier(s,drop)};
  beginCraneReturn(s,stats,j.side,s.hour);
 }
 if(j.elapsed>=j.duration)stopDualCraneSet(s,false);
}
export function restoreDualCraneSet(s,j){
 s.secondaryDeckJob=null;
 if(!j||j.dualLane!==true||j.kind!=='deploy')return;
 const validNumber=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
 if(![j.x,j.y].every(Number.isFinite)||![-1,1].includes(j.side)||!Number.isInteger(j.haulPot)||
  !validNumber(j.duration,.1,14)||!validNumber(j.elapsed,0,j.duration)||!validNumber(j.baitCost,0,150))return;
 const style=equipmentForPot({...s,equipment:{pot:j.potModel,
  quickfill:j.potModel==='quickfill',deepbasket:j.potModel==='deepbasket',crawler:j.potModel==='crawler',
  sensor:j.fillSensor===true,ownedBuoys:[j.buoyStyle],buoy:j.buoyStyle}},j.volkov===true);
 const raw=j.released,releaseValid=!!raw&&inWorld(raw.x,raw.y)&&clearWater(raw.x,raw.y,12)&&
  validNumber(raw.at,0,s.hour+.01)&&validNumber(raw.groundHour,0,1e8);
 const released=releaseValid?{x:raw.x,y:raw.y,at:raw.at,groundHour:raw.groundHour,
  ...(Number.isSafeInteger(raw.habitatCycle)&&raw.habitatCycle>=0?{habitatCycle:raw.habitatCycle}:{}),
  ...(validNumber(raw.stockAtSet,0,1)?{stockAtSet:raw.stockAtSet}:{})}:null;
 s.secondaryDeckJob={kind:'deploy',dualLane:true,layout:'both',side:j.side,haulPot:j.haulPot,
  x:j.x,y:j.y,elapsed:j.elapsed,duration:j.duration,baitCost:j.baitCost,baitRank:validNumber(j.baitRank,0,5)?j.baitRank:0,
  ...style,...(j.volkov===true?{volkov:true}:{}),...(released?{released}:{})};
 if(!dualCraneInstalled(s)||!dualHaul(s)||s.deckJob.potId!==j.haulPot||s.tow||s.overboard||s.moored||
  j.elapsed>=j.duration||j.side!==-workingCraneSide(s.deckJob.layout,s.deckJob.side))stopDualCraneSet(s,false);
}
function beginPotDeployment(s,stats,automatic,launcher){
 crewActivity(s,'deploy');s.money-=stats.baitCost;const volkov=reserveDeckPot(s);
 const duration=deployDuration(stats,automatic)/(launcher?POT_LAUNCHER_SPEED:1),elapsed=isIronline(stats)?stagedRigTime(s,duration):0;
 if(s.ironlineStage!==undefined)delete s.ironlineStage;
 s.deckJob={kind:'deploy',cruiseFrom:s.desiredKnots,...(launcher?{launcher:true}:{}),...equipmentForPot(s,volkov),...(volkov?{volkov}:{}),intelligent:!!s.career.intelligentAutoSet,intelligentDrop:automatic&&!!s.career.intelligentAutoSet,baitCost:stats.baitCost,baitRank:stats.baitRank,layout:stats.hauler,side:launcher?potLauncherSide(stats):nextDeployCrane(s,stats),elapsed,duration,x:s.x,y:s.y};
}
export function beginSeaFindRecovery(s){
 const b=s.seaFinds?.buoy,stats=vesselStats(s);
 if(!b?.spotted||distance(s,b)>=SEA_FIND_RANGE||s.paused||s.deckJob||s.moored||s.overboard||s.tow)return false;
 if(isTowedNet(s.nets?.[0])){notify(s,'Haul in the salmon net before recovering the buoy.');return false;}
 if(!canWorkPots(s)){notify(s,'Slow down to recover the buoy.');return false;}
 if(!workingSide(s,b)){notify(s,isSplitBow(stats)?'Line up the blinking buoy with the opening in the bow.':'Bring the blinking buoy alongside the working hauler.');return false;}
 if(blocksDeck(s)||!deckWorkRate(s,'haul')){notify(s,'Deck machinery is unavailable.');return false;}
 if(conditions(s).waves>seaFindWaveLimit(b,stats)){
  notify(s,stats.hullStyle==='deepwell'?'Too rough for a heavy lift even in the working well.':'Heavy lift: wait for calmer seas or use a Deepwell vessel.');
  return false;
 }
 s.autopilot=null;s.desiredKnots=0;
 s.deckJob={kind:'haul',seaFind:true,potId:-1,catchKg:0,grapple:true,elapsed:0,duration:32/(stats.work*stats.haul),side:potBearing(s,b).starboard<0?-1:1,layout:stats.hauler,x:b.x,y:b.y};
 crewActivity(s,'haul');notify(s,stats.hullStyle==='deepwell'?'Recovering the blinking buoy through the working well.':'Deck crew recovering the blinking buoy.');return true;
}
export function handlePot(s,potId=null,{automatic=false,lineRandom=randomCareer,onLine=false}={}){
 if(voyageHelmLocked(s)){notify(s,'Diving operations in progress.');return false;}
 if(s.longwakeWork&&!onLine){notify(s,'Finish or cancel the Longwake line first.');return false;}
 if(s.overboard||s.tow)return false;
 if(isHarborhand(vesselStats(s)))return notify(s,'Harborhand supports your fleet and does not fish.');
 if(s.career?.fishing==='salmon'||isTowedNet(s.nets[0]))return handleNet(s);
 if(blocksDeck(s))return notify(s,'Deck hydraulics/electrics unavailable. Crew are repairing.');
 const stats=vesselStats(s);
 if(s.deckJob)return notify(s,'Deck crew working. Wait for this operation to finish.');
 if(!canWorkPots(s))return notify(s,`Slow below ${potSpeedLimit(s)} knots before setting or hauling pots.`);
 if(nearPort(s))return notify(s,'Leave the harbor area before setting pots.');
 const work=s.longwakeWork;
 const linked=onLine&&work?.mode==='haul'&&work.hooked&&s.pots.find(p=>p.id===potId&&p.longwake?.id===work.id&&!unlocatedPot(p));
 const action=linked?{pot:linked,inRange:true,canHaul:true}:potAction(s,p=>potId===null||p.id===potId,potId!==null);
 if(action.inRange&&(!automatic||potId!==null)){
  if(action.pot?.crawler)return notify(s,'Crawler Pot is still moving. Haul it once it settles.');
  if(!action.canHaul)return notify(s,isSplitBow(stats)?'Line up the buoy with the opening in the bow.':`Bring the buoy to the ${['both','rotary'].includes(stats.hauler)?'port or starboard':stats.hauler} working area.`);
  if(!deckWorkRate(s,'haul'))return notify(s,'Deck machinery failed. Select a temporary repair.');
  const p=action.pot,ground=potSetPoint(p),kg=predictedPotCatch(s,p,stats);
  if(kg>Math.max(0,stats.capacity-s.cargo-(s.salmon||0))){
   if(s.skipperMission?.kind==='pickupAll')finishPickup(s,'Pickup All Pots stopped.');
   if(automatic)s.career.autoHaul=false;
   potNotice(s,'Not enough room in the hold to haul this pot.');
   return false;
  }
  const connected=!!linked;
  const lineLost=!connected&&lineRandom(s.career)<1/200;
  s.deckJob={kind:'haul',cruiseFrom:s.desiredKnots,grapple:!connected,elapsed:0,duration:32/(stats.work*stats.haul),side:potBearing(s,p).starboard<0?-1:1,layout:stats.hauler,potId:p.id,catchKg:kg,x:p.x,y:p.y,lineLost};
  if(!lineLost)s.deckJob.rareId=prepareRareCatch(s,p,'crab',kg);
  crewActivity(s,'haul');
  if(connected)return notify(s,`Reeling in connected pot ${p.id}.`);
  if(isSplitBow(stats))return notify(s,`Hauling pot ${p.id} through the split bow.`);
  if(stats.hullStyle==='deepwell')return notify(s,`Hauling pot ${p.id}. Lifting through the working well.`);
  return notify(s,`Hauling pot ${p.id}. Throwing the hook, retrieving the buoy and lifting at the ${stats.hauler==='stern'?'stern':s.deckJob.side<0?'port':'starboard'} hauler.`);
 }
 if(potId!==null)return false;
 if(!deckWorkRate(s,'deploy'))return notify(s,'Deck crane failed. Select a temporary repair.');
 if(s.deck<=0)return notify(s,'All pots are at sea. Return to a buoy to haul.');
 if(s.money<stats.baitCost)return notify(s,`You need ${stats.baitCost} kr for bait.`);
 const launcher=!onLine&&potLauncherForSet(s,stats);
 if(launcher&&!clearLauncherDrop(s,stats,releasePoint(s,stats)))return notify(s,'Pot Launcher held the pot: clear water and spacing required.');
 beginPotDeployment(s,stats,automatic,launcher);notify(s,launcher?'Deck crew loading the Pot Launcher.':'Deck crew rigging the line and lowering the pot.');
}
export function canUndock(s){return !s.deckJob&&nearPort(s)&&Math.abs(s.speed)<1&&!!castOffPosition(s);}
export function undock(s){if(s.deckJob||!nearPort(s)||Math.abs(s.speed)>=1)return false;const at=castOffPosition(s);if(!at)return false;const route=buildCastOffRoute(s,at);s.deckJob={kind:'undock',elapsed:0,duration:dockRouteDuration(route),x:s.x,y:s.y,startHeading:s.heading,targetX:at.x,targetY:at.y,targetHeading:at.heading,route};s.moored=null;s.speed=0;s.throttle=0;s.rudder=0;s.autopilot=null;crewActivity(s,'undock');notify(s,'Casting off. Crew letting go the mooring lines.');return true;}
export function dock(s){
 if(isTowedNet(s.nets[0])&&!s.deckJob)return notify(s,'Haul in the salmon net before docking.');
 if(s.deckJob)return notify(s,'Finish the deck operation first.');
 if(!nearPort(s))return notify(s,'You must be inside the harbor service area.');
 if(Math.abs(s.speed)>1)return notify(s,'Slow below 2 knots to dock.');
 if(vesselIntersectsHarbor(s))return notify(s,'Move clear of the pier before requesting the harbor pilot.');
 const quay=serviceOnlyQuayAt(s)||QUAY;
 if(quay.maxLength&&vesselStats(s).length>quay.maxLength)return notify(s,'Your vessel is too long for this service berth.');
 if(quay.serviceOnly&&s.moored&&restoreBerth(s.moored,s.career.boat))
  return notify(s,'Secured at the service berth. Fuel and repairs available; catch stays aboard.');
 const berth=chooseBerth(s,[...(s.career?.fleet||[]),...(s.remotePlayers||[])],quay);
 if(!berth)return notify(s,'No free harbor berth.');
 const route=buildDockRoute(s,berth);
 if(!route.length&&Math.hypot(s.x-berth.x,s.y-berth.y)>.1)return notify(s,'No clear approach to the service quay. Move farther offshore.');
 const approach=Math.max(.01,dockRouteDuration(route)),pose={x:s.x,y:s.y,startHeading:s.heading};
 const job={reservationPending:!!s.multiplayerOnline,berth,route,elapsed:0,approach,...pose};
 if(quay.serviceOnly){
  s.deckJob={...job,kind:'serviceDock',duration:approach};
  notify(s,'Harbor pilot aboard. Approaching the service berth.');
 }else{
  const unloadSeconds=(s.cargo+(s.salmon||0)>0||rareValue(s)>0||seaFindValue(s)>0)?40/(vesselStats(s).work*vesselStats(s).unload):1;
  s.deckJob={...job,kind:'unload',quayVersion:2,unloadSeconds,duration:approach+unloadSeconds,cargoKg:s.cargo,salmonKg:s.salmon||0};
  crewActivity(s,'unload');notify(s,'Harbor pilot aboard. Approaching the berth, then unloading by crane.');
 }
 s.moored=null;s.autopilot=null;s.desiredKnots=0;s.throttle=0;
}

export const upgrades={engine:{label:'Engine',cost:18000},hold:{label:'Hold',cost:12000},gear:{label:'Pots',cost:8000}};
export function upgrade(s,type){const u=upgrades[type];if(s.deckJob||!u||!nearPort(s)||serviceOnlyQuayAt(s)||Math.abs(s.speed)>1||s[type]>=3||s.money<u.cost*(s[type]+1))return false;s.money-=u.cost*(s[type]+1);s[type]++;crewActivity(s,'upgrade');if(type==='hold')s.capacity+=400;if(type==='gear')s.deck+=4;notify(s,`${u.label} upgraded to level ${s[type]}.`);return true;}
const mooredAtServiceQuay=s=>!!(s.moored&&serviceOnlyQuayAt(s)&&serviceOnlyQuayAt(s)===serviceOnlyQuayAt(s.moored)&&restoreBerth(s.moored,s.career.boat)&&distance(s,s.moored)<2);
export function atDieselStation(s){return mooredAtServiceQuay(s)&&vesselStats(s).powertrain!=='electric';}
export function towFee(s){
 const harbor=QUAY;
 const surcharge=Math.round(Math.max(0,distance(s,harbor)-2000)/1000)*50;
 return Math.min(Math.max(0,s.money),12000+surcharge);
}
function basicServiceQuote(s,type,stats=vesselStats(s)){
 return {needed:Math.max(0,type==='fuel'?stats.tank-s.fuel:100-s.hull),price:(type==='fuel'?energyPrice(stats):160)*stats.serviceCost};
}
function applyBasicService(s,type,amount,cost,stats){
 if(amount>0)crewActivity(s,type==='fuel'?'fuel':'repair');
 s.money-=cost;
 if(type==='fuel')s.fuel+=amount;else if(amount>0){s.hull+=amount;if(s.hull>=100)delete s.hullCasualty;}
 notify(s,type==='fuel'?stats.powertrain==='electric'?`${Math.round(amount)} kWh charged.`:`${Math.round(amount)} liters of diesel bunkered.`:'Hull repaired.');
}
export function service(s,type){
 if(s.deckJob)return notify(s,'Finish the deck operation first.');
 if(!nearPort(s)||serviceOnlyQuayAt(s)&&!mooredAtServiceQuay(s)||Math.abs(s.speed)>1)return notify(s,'Dock in harbor first.');
 const stats=vesselStats(s),{needed,price}=basicServiceQuote(s,type,stats);
 const amount=Math.max(0,Math.min(needed,s.money/price));
 applyBasicService(s,type,amount,amount*price,stats);
}
export function dockServiceOptions(s){
 if(!s.moored||!nearPort(s)||serviceOnlyQuayAt(s)&&!mooredAtServiceQuay(s)||Math.abs(s.speed)>1||s.deckJob||s.tow||s.overboard)return [];
 const stats=vesselStats(s),options=[];
 for(const id of ['fuel','hull']){
  const {needed,price}=basicServiceQuote(s,id,stats);
  if(needed>=1)options.push({id,label:id==='hull'?'Restore hull':stats.powertrain==='electric'?'Charge battery':'Fill diesel tank',cost:needed*price});
 }
 for(const [id,{name}] of Object.entries(STORM_SYSTEMS)){
  const cost=systemServiceCost(s,id,stats.serviceCost);
  if(cost)options.push({id,label:name,detail:'Workshop repair',cost});
 }
 if(s.lostPots&&!serviceOnlyQuayAt(s))options.push({id:'pots',label:'Replace lost pots',count:s.lostPots,cost:s.lostPots*LOST_POT_PRICE});
 return options;
}
export function buyDockServices(s,ids,quotedTotal){
 const requested=new Set(ids),options=dockServiceOptions(s).filter(option=>requested.has(option.id));
 const cost=options.reduce((total,option)=>total+option.cost,0);
 if(!options.length||options.length!==ids.length||!Number.isFinite(quotedTotal)||cost>quotedTotal||s.money<cost)return false;
 const balance=s.money,stats=vesselStats(s);
 for(const {id} of options)if(Object.hasOwn(STORM_SYSTEMS,id))repairVesselSystem(s,id);
 if(requested.has('pots'))replaceLostPots(s);
 for(const {id,cost} of options)if(id==='fuel'||id==='hull')applyBasicService(s,id,basicServiceQuote(s,id,stats).needed,cost,stats);
 s.money=balance-cost;
 return true;
}
export function canPatchDamage(s,key){
 return Object.hasOwn(STORM_SYSTEMS,key)&&systemStage(s,key)==='failed'&&!s.tow&&!s.overboard&&!s.incident
   &&(!s.deckJob||!deckWorkRate(s,s.deckJob.kind));
}
export function beginDamageRepair(s,key){
 if(!canPatchDamage(s,key))return false;
 if(s.secondaryDeckJob)stopDualCraneSet(s);
 if(s.deckJob)s.suspendedDeckWork=s.deckJob;
 s.deckJob={kind:'damageRepair',component:key,elapsed:0,duration:STORM_SYSTEMS[key].repair,x:s.x,y:s.y};
 s.desiredKnots=0;crewActivity(s,'repair');
 notify(s,`Slowing to a stop for a temporary ${STORM_SYSTEMS[key].name.toLowerCase()} repair.`);
 return true;
}
export function canRepairVesselSystem(s,price){
 return price>0&&s.money>=price&&!!s.moored&&nearPort(s)&&(!serviceOnlyQuayAt(s)||mooredAtServiceQuay(s))&&Math.abs(s.speed)<=1&&!s.deckJob&&!s.tow&&!s.overboard;
}
export function repairVesselSystem(s,key){
 if(!Object.hasOwn(STORM_SYSTEMS,key))return false;
 const price=systemServiceCost(s,key,vesselStats(s).serviceCost);
 if(!canRepairVesselSystem(s,price))return false;
 s.money-=price;delete s.systemDamage[key];crewActivity(s,'repair');
 notify(s,`${STORM_SYSTEMS[key].name} permanently repaired for ${price.toLocaleString('en-US')} kr.`);
 return true;
}
export const towDestination=()=>quayPoint(0,-110,QUAY);

export function beginTow(s,route){
 if(s.tow?.phase!=='planning'||!route?.length)return false;
 const fee=towFee(s);
 s.money-=fee;
 if(s.secondaryDeckJob)stopDualCraneSet(s,false);
 if(s.deckJob?.kind==='deploy'){returnDeckPot(s,s.deckJob);s.money+=s.deckJob.baitCost??150;}
 s.deckJob=s.autopilot=s.skipperMission=s.moored=null;
 s.paused=false;
 Object.assign(s.tow,{phase:'hook',elapsed:0,route:roundTowRoute(s,route),index:0,fee});
 return true;
}
function finishTow(s){
 const fee=s.tow.fee;
 const occupied=[...(s.career?.fleet||[]),...(s.remotePlayers||[])].some(b=>distance(s,b)<35);
 s.tow=null;
 if(occupied)getUnstuck(s);
 recordHullCasualty(s);s.hull=Math.max(s.hull,35);s.fuel=Math.max(s.fuel,80);
 notify(s,`Towed to harbor. Cost ${fee.toLocaleString('en-US')} kr.`);
}
export function rescue(s){if(s.overboard||s.tow)return false;const fee=towFee(s);const quay=nearestQuay(s),landing=quayPoint(0,-85,quay);
const probe={...s,...landing,moored:null,deckJob:null,log:[]};
if(getUnstuck(probe)!==true)return notify(s,'No clear water nearby.');
if(s.secondaryDeckJob)stopDualCraneSet(s,false);s.money-=fee;s.moored=null;s.x=probe.x;s.y=probe.y;if(s.deckJob?.kind==='deploy'){returnDeckPot(s,s.deckJob);s.money+=s.deckJob.baitCost??150;}s.deckJob=null;s.autopilot=null;s.speed=0;s.throttle=0;s.desiredKnots=0;recordHullCasualty(s);s.hull=Math.max(s.hull,35);s.fuel=Math.max(s.fuel,80);s.paused=false;notify(s,`Towed to harbor. Cost ${fee.toLocaleString('en-US')} kr.`);}

export {salmonCatch};
function recoverSalmonNet(s,stats,net){
 const towed=isTowedNet(net),catchKg=towed?Math.min(towNetLimit(s,stats),Math.floor(net.towKg)):salmonCatch(net,s.hour,stats);
 s.deckJob={kind:'netHaul',elapsed:0,duration:52/(stats.work*stats.netWork),netId:net.id,catchKg,x:net.x,y:net.y,towed};
 s.deckJob.rareId=prepareRareCatch(s,net,'salmon',catchKg);
 crewActivity(s,'netHaul');notify(s,'Retrieving salmon net.');
}
function advanceSalmonTow(s,stats,dt){
 const net=s.nets[0];
 if(!isTowedNet(net)||!stats.salmon||s.deckJob?.kind==='netHaul')return;
 Object.assign(net,salmonTowPoint(s,stats));
 if(s.deckJob||blocksDeck(s)||s.incident?.system==='net'||!deckWorkRate(s,'netHaul'))return;
 const limit=towNetLimit(s,stats);
 if(nearPort(s)){recoverSalmonNet(s,stats,net);return;}
 if(s.speed>.5&&dt>0)growSalmonTow(net,s.worldHour??s.hour,dt,s.speed,stats.salmonYield,limit);
 if(net.towKg>=limit)recoverSalmonNet(s,stats,net);
}
export function handleNet(s){
 const stats=vesselStats(s),net=s.nets[0];
 if(!stats.salmon)return notify(s,'This vessel cannot fish salmon. Buy a salmon-capable hull.');
 if(s.deckJob||blocksDeck(s)||s.incident?.system==='net'||!deckWorkRate(s,'netHaul'))return notify(s,'Net equipment busy or under repair.');
 if(isTowedNet(net)){recoverSalmonNet(s,stats,net);return;}
 if(Math.abs(s.speed)*1.94384>=5)return notify(s,'Slow below 5 knots for net work.');
 if(nearPort(s))return notify(s,'Leave harbor before deploying a net.');
 if(s.cargo+s.salmon>=stats.capacity)return notify(s,'The hold is full.');
 if(net){
  if(distance(s,net)>=120)return notify(s,'Return within 120 meters of your salmon net.');
  recoverSalmonNet(s,stats,net);
 }else{
  s.deckJob={kind:'netSet',elapsed:0,duration:28/(stats.work*stats.netWork),x:s.x,y:s.y,towed:true};
  crewActivity(s,'netSet');notify(s,'Setting salmon net.');
 }
}
export const longwakeIntelligent=s=>!!(s.career?.intelligentAutoSet&&s.career.parts?.sonar&&skillRank(s.career,'autoDeploy')&&skillRank(s.career,'intelligentAutoSet'));
const longwakeReady=(s,stats)=>isLongwake(stats)&&!s.paused&&!nearPort(s)&&!s.moored&&!s.tow&&!s.overboard&&!s.skipperMission&&!s.specialCatchFilm&&s.fuel>0;
export function startLongwakeSet(s,count,{automatic=false}={}){
 const b=vesselStats(s);
 if(!longwakeReady(s,b)||s.deckJob||s.longwakeWork){if(!automatic)notify(s,'Longwake: start the line in open water with the deck clear.');return false;}
 if(!Number.isInteger(count)||count<2||count>LONGWAKE_MAX||s.deck<count||s.money<count*b.baitCost){
  if(!automatic)notify(s,'Longwake: not enough pots or bait for that line.');return false;
 }
 const start=releasePoint(s,b),distance=(count-1)*LONGWAKE_SPACING+35,end={x:start.x+Math.cos(s.heading)*distance,y:start.y+Math.sin(s.heading)*distance};
 if(!clearWater(start.x,start.y,20)||!seaLane(start,end,28)){
  if(!automatic)notify(s,'Longwake: choose a clear course for the whole line.');return false;
 }
 const ids=new Set(s.pots.map(p=>p.longwake?.id));let id=1;while(ids.has(id))id++;
 s.longwakeWork={mode:'set',id,count,heading:s.heading,...(longwakeIntelligent(s)?{intelligent:true}:{}),...(automatic?{automatic:true}:{})};s.career.fishing='crab';if(!automatic)s.autopilot=null;s.rudder=0;
 notify(s,automatic?'Longwake: strong sonar reading. Setting the selected line.':s.longwakeWork.intelligent?'Longwake: seeking one of the two darkest sonar bands.':'Longwake: hold course at fishing speed to set the line.');return true;
}
export function startLongwakeHaul(s){
 const b=vesselStats(s);
 if(!longwakeReady(s,b)||s.deckJob||s.longwakeWork){notify(s,'Longwake: clear the deck before recovering a line.');return false;}
 const end=longwakeEndCourses(s.pots).filter(e=>!unlocatedPot(e.pot)&&distance(s,e.pot)<POT_RANGE&&workingSide(s,e.pot))
  .sort((a,b)=>distance(s,a.pot)-distance(s,b.pot))[0];
 if(!end){notify(s,'Longwake: put an end buoy astern.');return false;}
 if(s.hour-end.pot.setAt<b.minSoak){notify(s,'Longwake: the line is still soaking.');return false;}
 s.longwakeWork={mode:'haul',id:end.pot.longwake.id,direction:end.direction,heading:end.heading??s.heading,hooked:false};
 s.career.fishing='crab';s.autopilot=null;s.rudder=0;s.desiredKnots=0;
 notify(s,'Longwake: taking the end buoy and reeling in the line.');return true;
}
export function cancelLongwake(s,{user=false}={}){
 if(!s.longwakeWork)return false;
 if(user&&s.longwakeWork.pickup){finishPickup(s,'Pickup All Pots cancelled.');return true;}
 if(user&&s.longwakeWork.intelligent){s.career.intelligentAutoSet=false;s.intelligentSetRunout=0;}
 delete s.longwakeWork;notify(s,'Longwake line stopped. Already set pots stay on the chart.');return true;
}
function advanceLongwake(s){
 const w=s.longwakeWork,b=vesselStats(s);
 if(!isLongwake(b)||nearPort(s)||s.moored||s.tow||s.overboard||s.fuel<=0){cancelLongwake(s);return;}
 if(s.deckJob||s.specialCatchFilm||blocksDeck(s))return;
 const row=longwakeGroups(s.pots).find(g=>g[0].longwake.id===w.id)||[];
 if(w.mode==='set'&&(row.at(-1)?.longwake.order??-1)+1>=w.count||w.mode==='haul'&&!row.length){
  if(w.pickup&&s.autopilot)s.autopilot.index=Math.min(w.routeIndex+1,s.autopilot.route.length-1);
  delete s.longwakeWork;notify(s,w.mode==='set'?'Longwake: line set. Return to either end buoy.':'Longwake: all pots on the line are aboard.');return;
 }
 if(!canWorkPots(s))return;
 if(w.mode==='set'){
  if(s.speed<.42||!onLineCourse(s.heading,w.heading))return;
  if(!s.deck||s.money<b.baitCost){cancelLongwake(s);return;}
  if(!w.staged&&!deckWorkRate(s,'deploy'))return;
  const point=releasePoint(s,b),last=row.at(-1);
  const lead=w.staged?Math.min(7,s.speed*LONGWAKE_ROLL_SECONDS*.9):9;
  if(last&&alongLine(last,point,w.heading)<LONGWAKE_SPACING-lead)return;
  if(!clearWater(point.x,point.y,20)||last&&!seaLane(last,point,14)){cancelLongwake(s);return;}
  const sonarStart=w.intelligent&&!last;
  if(sonarStart&&!intelligentSetSignal(s,point))return;
  beginPotDeployment(s,b,false);
  Object.assign(s.deckJob,{intelligent:false,intelligentDrop:!!sonarStart,
   longwake:{id:w.id,order:(last?.longwake.order??-1)+1},longwakeFeed:w.staged?'roller':'load'});
  if(w.staged)s.deckJob.duration=LONGWAKE_ROLL_SECONDS;
 }else{
  const pot=w.direction>0?row[0]:row.at(-1);
  if(w.pickup&&unlocatedPot(pot)){finishPickup(s,'The line buoy moved. Check the chart and start Pickup All Pots again.');return;}
  if(unlocatedPot(pot)||!w.hooked&&(distance(s,pot)>=POT_RANGE||!workingSide(s,pot))||s.hour-pot.setAt<b.minSoak||!deckWorkRate(s,'haul'))return;
  handlePot(s,pot.id,{onLine:true});
  if(s.deckJob){s.deckJob.longwakeHaul=true;return;}
  if(s.message.startsWith('Not enough room'))cancelLongwake(s);
 }
}
export function tickAutomation(s){
 const c=s.career;
 if(s.longwakeWork){advanceLongwake(s);return;}
 if(!c||c.fishing!=='crab'||s.deckJob||nearPort(s)||blocksDeck(s)||!canWorkPots(s))return;
 const stats=vesselStats(s);
 if(isHarborhand(stats))return;
 if(s.skipperMission?.kind!=='pickupAll'&&c.autoHaul&&skillRank(c,'autoHaul')&&s.cargo+s.salmon<stats.capacity){
  const action=potAction(s,p=>!p.crawler&&s.hour-p.setAt>=stats.minSoak);
  if(action.canHaul){handlePot(s,action.pot.id,{automatic:true});return;}
 }
 if(isLongwake(stats)&&longwakeIntelligent(s)){
  if(s.skipperMission?.kind==='pickupAll')return;
  if(s.speed>=.42&&autoSetOpportunity(s,stats))
   startLongwakeSet(s,clampLongwakeCount(c.longwakeCount),{automatic:true});
 }else if(autoSetOpportunity(s,stats)&&Math.abs(s.speed)>.15)handlePot(s,null,{automatic:true});
}

export function vesselOnLand(s){const stats=vesselStats(s),c=Math.cos(s.heading),n=Math.sin(s.heading),length=stats.length*.52,width=stats.beam*.49;for(const x of [-length,0,length])for(const z of [-width,0,width])if(isLand(s.x+c*x-n*z,s.y+n*x+c*z))return true;return false;}

function revealRare(s,id,species){const r=rareById(id);if(r?.species===species&&awardRareCatch(s,s,id)){s.specialCatchFilm=true;notify(s,`SPECIAL CATCH · ${r.name} · ${r.tier} · Bonus ${r.value.toLocaleString('en-US')} kr on landing!`);}}


export function getUnstuck(s){if(s.overboard||s.tow)return false;if(s.deckJob?.kind==='unload'&&s.deckJob.elapsed<s.deckJob.approach||s.deckJob?.kind==='undock')s.deckJob=null;else if(s.deckJob)return notify(s,"Finish the deck operation first.");const boats=[...(s.career?.fleet||[]),...(s.remotePlayers||[])],origin={x:s.x,y:s.y},stats=vesselStats(s);for(let d=20;d<=500;d+=10)for(let i=0;i<24;i++){const a=i*Math.PI/12,p={...s,x:origin.x+Math.cos(a)*d,y:origin.y+Math.sin(a)*d};if(vesselIntersectsHarbor(p)||vesselOnLand(p)||boats.some(b=>Math.hypot(p.x-b.x,p.y-b.y)<(stats.length+vesselStats({...b,career:{boat:b.boat,parts:b.parts,skills:s.career.skills}}).length)*.65))continue;Object.assign(s,{x:p.x,y:p.y,speed:0,desiredKnots:0,throttle:0,rudder:0,moored:null,autopilot:null,skipperMission:null});notify(s,"Vessel moved clear. Ready to steer.");return true;}return notify(s,"No clear water nearby.");}
