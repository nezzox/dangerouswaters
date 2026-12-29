import {potLauncherActive,potLauncherSide} from './pot-launcher.mjs?v=0.18.138';
import {dualCraneCompatible} from './dual-deck-crane.mjs?v=0.18.136';
import {readVoyage,normalizeVoyageHistory,readVoyageRelics} from './harbor-voyages.mjs?v=0.18.138';
import {readCrawler} from './crawler-pots.mjs?v=0.18.134';
import {readRepellentIntervals,readRivalRepellent} from './repellent.mjs?v=0.18.134';
import {readEquipment,normalizePotEquipment,potProfile} from './equipment.mjs?v=0.18.138';
import {readLongwakePot,readLongwakeWork} from './longwake.mjs?v=0.18.132';
import {isLongwake} from './vessel-profile.mjs?v=0.18.132';
import {readSeaFinds} from './sea-finds.mjs?v=0.18.138';
import {volkovPotsOnDeck,returnDeckPot} from './volkov-pots.mjs?v=0.18.138';
import {readSoloRival} from './rival.mjs?v=0.18.136';
import {readContract,readSpeciesCargo} from './harbor-contracts.mjs?v=0.18.132';
import {STORM_SYSTEMS,normalizeSystemDamage,systemStage} from './storm-systems.mjs?v=0.18.132';
import {normalizeCrabCondition} from './crab-condition.mjs?v=0.18.132';
import {normalizePotDrift} from './storm-buoys.mjs?v=0.18.132';
import {readSounderPlan} from './fleet-sounder.mjs?v=0.18.132';
import {retiredDroneRefund,clearRetiredDrone,restoreFishingLog} from './fishing-log.mjs?v=0.18.132';
import {DEICE_SECONDS,iceLevel} from './vessel-ice.mjs?v=0.18.136';
import {normalizePotNumbers} from './pot-numbers.mjs?v=0.18.136';
import {boatById} from './catalog.mjs?v=0.18.132';
import {BERTH,restoreBerth,vesselIntersectsHarbor,chooseBerth,quayPoint,serviceOnlyQuayAt,buildDockRoute,dockRouteDuration} from './harbor.mjs?v=0.18.132';
import {migrateWorld,MATTHEW_QUAY,clearWater} from './world.mjs?v=0.18.132';
import {createGame,normalizeCruiseKnots,restoreDualCraneSet} from './simulation.mjs?v=0.18.140';
import {ensureCareer,vesselStats,installedVesselValue} from './career.mjs?v=0.18.138';
import {normalizeFleetOrders} from './fleet-orders.mjs?v=0.18.138';
import {INCIDENTS} from './incidents.mjs?v=0.18.138';
const numbers=(obj,keys)=>keys.every(k=>Number.isFinite(obj?.[k]));
export function validJob(j){if(!j||!['deploy','haul','unload','serviceDock','undock','netSet','netHaul','deice','damageRepair'].includes(j.kind)||!numbers(j,['elapsed','duration','x','y'])||j.elapsed<0||j.duration<=0||j.elapsed>=j.duration)return null;if(j.kind==='unload'&&(!numbers(j,['startHeading','cargoKg','approach'])||j.approach<=0||j.approach>=j.duration))return null;if(j.kind==='haul'&&!numbers(j,['potId','catchKg']))return null;if(j.kind==='netHaul'&&!numbers(j,['netId','catchKg']))return null;if(j.kind==='undock'&&(!numbers(j,['startHeading','targetX','targetY','targetHeading'])||Math.hypot(j.targetX-j.x,j.targetY-j.y)>141||j.duration>300))return null;if(j.kind==='deice'&&(!Number.isFinite(j.initialIce)||j.initialIce<=0||j.initialIce>1||j.duration!==DEICE_SECONDS))return null;if(j.kind==='damageRepair'&&(!Object.hasOwn(STORM_SYSTEMS,j.component)||j.duration!==STORM_SYSTEMS[j.component].repair))return null;const job={...j};if(job.kind!=='deploy'||job.launcher!==true||job.longwake)delete job.launcher;if(job.kind!=='deploy'||job.volkov!==true)delete job.volkov;if(job.kind==='deploy')normalizePotEquipment(job);else {delete job.potModel;delete job.fillSensor;delete job.buoyStyle;}const line=readLongwakePot(job.longwake);if(job.kind==='deploy'&&line)job.longwake=line;else delete job.longwake;if(job.kind==='undock')delete job.route;if(['cargoKg','salmonKg','catchKg'].some(k=>job[k]!==undefined&&(!Number.isFinite(job[k])||job[k]<0)))return null;if(job.released&&!numbers(job.released,['x','y','at']))delete job.released;if(job.surveyTarget&&!numbers(job.surveyTarget,['x','y']))delete job.surveyTarget;if(job.kind==='unload'){delete job.route;if(!Number.isFinite(job.unloadSeconds))delete job.unloadSeconds;}return job;}
const formerMatthew=p=>numbers(p,['x','y'])&&Math.hypot(p.x-MATTHEW_QUAY.x,p.y-MATTHEW_QUAY.y)<500;
function freeHarborHull(v){
 if(!vesselIntersectsHarbor(v))return;
 const hull=boatById(v.career?.boat??v.boat),r0=Math.ceil(Math.hypot(hull.length,hull.beam)*.57);
 for(let r=20;r<=1200;r+=20)for(let i=0;i<24;i++){
  const a=i*Math.PI/12,x=v.x+Math.cos(a)*r,y=v.y+Math.sin(a)*r;
  if(clearWater(x,y,r0)&&!vesselIntersectsHarbor({...v,x,y})){Object.assign(v,{x,y});return;}
 }
}
function restoreFleetHandoff(s){
 const c=s.career,active=s.fleetCommand;
 if(!active||typeof active.id!=='string'||!/^fleet-\d+$/.test(active.id)||c.fleet.some(b=>b.id===active.id))delete s.fleetCommand;
 else{if(typeof active.stamp!=='string')active.stamp='';active.upgradeOrders=normalizeFleetOrders(active.upgradeOrders);}
 for(const b of c.fleet){
  b.upgradeOrders=normalizeFleetOrders(b.upgradeOrders);
  b.fleetSurvey=readSounderPlan(b.fleetSurvey);
  if(!numbers(b.fleetTowTarget,['x','y']))b.fleetTowTarget=null;
  b.nets=Array.isArray(b.nets)?b.nets.filter(n=>numbers(n,['id','x','y','setAt'])).slice(0,1):[];
  for(const n of b.nets)if(Object.hasOwn(n,'towKg'))n.towKg=Number.isFinite(n.towKg)?Math.max(0,Math.min(500,n.towKg)):0;
  const retired=formerMatthew(b.moored)||formerMatthew(b.dockApproach?.berth)||formerMatthew(b.castOff?.route?.[0]?.from)||
   formerMatthew(b)&&['landing','service'].includes(b.phase);
  delete b.dockApproach;
  if(retired){
   b.moored=null;b.castOff=null;b.timer=0;b.waypoint=0;b.navigation=null;b.request=null;
   if(!b.captain||boatById(b.boat).hullStyle==='harborhand'){
    const berth=chooseBerth({...b,...BERTH},[s,...c.fleet.filter(v=>v!==b)]);
    Object.assign(b,berth||{...quayPoint(0,-150),heading:BERTH.heading});
    b.moored=berth;b.phase='service';
   }else{
    if(['landing','service'].includes(b.phase))b.phase='return';
    if(formerMatthew(b))freeHarborHull(b);
   }
  }
  b.moored=numbers(b.moored,['x','y','heading'])?restoreBerth(b.moored,b.boat):null;
  const cast=b.castOff;
  if(!b.moored||!Array.isArray(cast?.route)||cast.route.length!==3||!Number.isFinite(cast.elapsed)||cast.elapsed<0
   ||!cast.route.every(l=>numbers(l,['duration'])&&l.duration>0&&l.duration<300&&numbers(l.from,['x','y','heading'])&&numbers(l.to,['x','y','heading'])))b.castOff=null;
  if(b.moored&&!b.castOff)Object.assign(b,b.moored);
  if(!b.inventoryTracked)continue;
  b.deck=Number.isFinite(b.deck)?Math.max(0,Math.min(200,Math.floor(b.deck))):0;
  b.lostPots=Number.isFinite(b.lostPots)?Math.max(0,Math.min(200,Math.floor(b.lostPots))):0;
 }
}
export function restoreSeason(raw){if(!raw||raw.version!==1||!numbers(raw,['x','y','heading','hour','money','fuel','hull','cargo','capacity','deck','nextPot','engine','hold','gear'])||!Array.isArray(raw.pots)||raw.pots.length>200||!raw.pots.every(p=>numbers(p,['x','y','id','setAt']))||Math.abs(raw.money)>1e12||raw.fuel<0||raw.fuel>1e6||raw.hull<0||raw.hull>100||raw.capacity<(boatById(raw.career?.boat).hullStyle==='harborhand'?0:900)||raw.capacity>1e6||raw.deck<0||raw.deck>200||raw.cargo<0||!['engine','hold','gear'].every(k=>raw[k]>=0&&raw[k]<=3))return null;
 const droneRefund=retiredDroneRefund(raw);
 const s=ensureCareer({...createGame(),...raw,worldVersion:raw.worldVersion||0,paused:true,weatherMode:'live',realWeather:null,weatherStatus:null,throttle:0,speed:0,rudder:0,weatherOverride:null,activity:null,desiredKnots:0,harborVoyage:readVoyage(raw.harborVoyage),harborVoyagesSeen:normalizeVoyageHistory(raw.harborVoyagesSeen),voyageRelics:readVoyageRelics(raw.voyageRelics),equipment:readEquipment(raw.equipment),repellentRival:readRivalRepellent(raw.repellentRival),cruiseKnots:normalizeCruiseKnots(raw.cruiseKnots),lights:raw.lights!==false,deckJob:validJob(raw.deckJob),autopilot:null,skipperMission:null,autoHaulSlowing:false,autoSetSlowing:false,intelligentSetRunout:Number.isFinite(raw.intelligentSetRunout)?Math.max(0,Math.min(300,raw.intelligentSetRunout)):0,message:'Welcome back aboard.',log:[],popupEvents:[],lastHaul:null});const e=INCIDENTS.find(e=>e.id===raw.incident?.id);s.incident=e&&numbers(raw.incident,['remaining','cost'])&&raw.incident.remaining>0?{...raw.incident,system:e.system,name:e.name,remaining:Math.min(raw.incident.remaining,e.duration),cost:e.cost}:null;s.moored=null;if(raw.moored&&numbers(raw.moored,['x','y','heading'])){const berth=restoreBerth(raw.moored,s.career.boat);if(berth){s.moored={...berth};Object.assign(s,berth);}else if(Math.hypot(raw.moored.x-61.9,raw.moored.y-79)<.1){s.moored={...BERTH};Object.assign(s,BERTH);}}
 const oldDock=s.deckJob&&['unload','undock'].includes(s.deckJob.kind)&&
  (formerMatthew(s.deckJob.berth)||formerMatthew(s.deckJob)||formerMatthew(s));
 if(oldDock)s.deckJob=null;
 if(!s.moored&&serviceOnlyQuayAt(s))freeHarborHull(s);
 if(s.deckJob?.kind==='serviceDock'){
  const j=s.deckJob,berth=numbers(j.berth,['x','y','heading'])&&restoreBerth(j.berth,s.career.boat);
  const quay=serviceOnlyQuayAt(berth),route=quay&&quay===serviceOnlyQuayAt(s)&&buildDockRoute(s,berth);
  if(j.reservationPending||!route?.length)s.deckJob=null;
  else{
   const duration=dockRouteDuration(route);
   s.deckJob={kind:j.kind,berth,route,x:s.x,y:s.y,startHeading:s.heading,elapsed:0,approach:duration,duration};
  }
 }
 if(s.deckJob?.kind==='unload'&&(serviceOnlyQuayAt(s)||s.deckJob.berth&&serviceOnlyQuayAt(s.deckJob.berth)))s.deckJob=null;

 if((oldDock||formerMatthew(raw.moored))&&formerMatthew(s))freeHarborHull(s);
 const line=raw.longwakeWork?.pickup===true?null:readLongwakeWork(raw.longwakeWork);
 if(line&&isLongwake(boatById(s.career.boat)))s.longwakeWork=line;else delete s.longwakeWork;
 s.harborContract=readContract(raw.harborContract);
 s.crabSpeciesCargo=readSpeciesCargo(raw.crabSpeciesCargo,s.cargo);
 for(const boat of s.career.fleet)boat.crabSpeciesCargo=readSpeciesCargo(boat.crabSpeciesCargo,boat.cargo);
 restoreFleetHandoff(s);
 for(const net of s.nets)if(Object.hasOwn(net,'towKg'))net.towKg=Number.isFinite(net.towKg)?Math.max(0,Math.min(500,net.towKg)):0;
 s.ice=iceLevel(raw.ice);
 for(const b of [s,...s.career.fleet,...s.career.storedBoats]){
  b.systemDamage=normalizeSystemDamage(b.systemDamage);normalizeCrabCondition(b,s.hour);
  b.buoyStormExposure=Number.isFinite(b.buoyStormExposure)?Math.max(0,Math.min(125,b.buoyStormExposure)):0;
  b.dualDeckCrane=b.dualDeckCrane===true&&dualCraneCompatible(boatById(b.career?.boat??b.boat));
  b.volkovDeck=volkovPotsOnDeck(b);
  for(const p of b.pots||[]){const tag=readLongwakePot(p.longwake);if(tag)p.longwake=tag;else delete p.longwake;normalizePotDrift(p);if(p.volkov!==true)delete p.volkov;}
  const repair=b.fieldRepair;
  if(repair){b.fieldRepair=Object.hasOwn(STORM_SYSTEMS,repair.key)&&systemStage(b,repair.key)==='failed'&&Number.isFinite(repair.elapsed)&&repair.elapsed>=0&&repair.elapsed<STORM_SYSTEMS[repair.key].repair?{key:repair.key,elapsed:repair.elapsed}:null;}
 }
 const suspended=validJob(raw.suspendedDeckWork);
 delete s.suspendedDeckWork;
 if(s.deckJob?.kind==='damageRepair'){
  if(systemStage(s,s.deckJob.component)!=='failed')s.deckJob=suspended&&['deploy','haul','netSet','netHaul'].includes(suspended.kind)?suspended:null;
  else if(suspended&&['deploy','haul','netSet','netHaul'].includes(suspended.kind))s.suspendedDeckWork=suspended;
 }
 clearRetiredDrone(s);restoreFishingLog(s,raw);readSeaFinds(s,raw.seaFinds);
 if(droneRefund){s.money+=droneRefund;s.message=`Drone Survey retired. Refunded ${droneRefund.toLocaleString('en-US')} kr.`;s.log.push({hour:s.hour,text:s.message});}
 const launcherDesign=boatById(s.career.boat);
 for(const job of [s.deckJob,s.suspendedDeckWork])if(job?.launcher){
  if(!potLauncherActive(s,launcherDesign))delete job.launcher;
  else job.side=potLauncherSide(launcherDesign);
 }
 if(s.deckJob?.kind==='deploy'&&(s.deckJob.surveyPrep||s.deckJob.surveyTarget)){
  if(!s.deckJob.released){returnDeckPot(s,s.deckJob);s.money+=Math.max(0,Number.isFinite(s.deckJob.baitCost)?s.deckJob.baitCost:150);s.deckJob=null;}
  else {delete s.deckJob.surveyPrep;delete s.deckJob.surveyTarget;delete s.deckJob.surveyLimit;}
 }
 s.lostPots=Number.isSafeInteger(raw.lostPots)?Math.max(0,Math.min(200,raw.lostPots)):0;
 delete s.rivalVessel;delete s.opgVessel;delete s.opgSignal;delete s.opgBoatLength;delete s.opgNet;delete s.opgRequest;delete s.opgObserved;s.opgTrip=raw.opgTrip===2?2:raw.opgTrip===1?1:0;s.opgPriorTrip=raw.opgPriorTrip===true;s.soloRival=readSoloRival(raw.soloRival);
 delete s.worldHour;delete s.crabMarketHour;delete s.lastLanding;delete s.fleetLandings;delete s.soloLandings;delete s.multiplayerHasPeers;
 s.crewLosses=Number.isInteger(raw.crewLosses)&&raw.crewLosses>=0?raw.crewLosses:raw.overboard?1:0;
 const tow=s.tow;
 if(tow&&!(['film','planning'].includes(tow.phase)||(['hook','travel'].includes(tow.phase)&&numbers(tow,['elapsed','index','fee'])&&Number.isInteger(tow.index)&&tow.index>=0&&Array.isArray(tow.route)&&tow.route.length<=20000&&tow.index<=tow.route.length&&tow.route.every(p=>numbers(p,['x','y'])))))s.tow=null;
 if(s.deckJob?.kind==='unload'&&s.deckJob.berth){
  const berth=restoreBerth(s.deckJob.berth,s.career.boat);
  if(berth&&Math.hypot(berth.x-s.deckJob.berth.x,berth.y-s.deckJob.berth.y)>.1){
   Object.assign(s.deckJob,{berth,x:s.x,y:s.y,startHeading:s.heading,elapsed:0});
  }
 }
 if(raw.vesselModelVersion!==1){
  if(s.deckJob?.layout==='stern'&&boatById(s.career.boat).hauler!=='stern'){
   if(s.deckJob.kind==='deploy'){returnDeckPot(s,s.deckJob);s.money+=s.deckJob.baitCost??150;}
   s.deckJob=null;
  }
  const vessels=[{...s.career,engine:s.engine,hold:s.hold,gear:s.gear},...s.career.fleet];
  const refund=vessels.filter(boat=>boat.boat!=='nordvind').reduce((sum,boat)=>sum+installedVesselValue(boat),0);
  if(refund>0){
   s.money+=refund;
   s.message=`Vessel refit refund: ${refund.toLocaleString('en-US')} kr.`;
   s.log.push({hour:s.hour,text:s.message});
  }
 }
 if(s.deckJob?.reservationPending)s.deckJob=null;
 if(s.deckJob?.kind==='unload'&&s.deckJob.quayVersion!==2){Object.assign(s.deckJob,{x:s.x,y:s.y,startHeading:s.heading,elapsed:0,quayVersion:2});delete s.deckJob.route;}
 const stats=vesselStats(s);if(raw.energySchema!==1){const convert=(fuel,boat,parts)=>{const match=/boat-(\d+)-(\d+)/.exec(boat.id);if(boat.powertrain!=='electric'||!match)return fuel;const tank=650+(Number(match[1])-1)*65+(Number(match[2])-1)*160+(parts?.tank||0)*150;return Math.max(0,Math.min(1,fuel/tank))*(boat.tank+(parts?.tank||0)*150);};s.fuel=convert(s.fuel,stats,s.career.parts);for(const b of s.career.fleet)b.fuel=convert(b.fuel,boatById(b.boat),b.parts);}s.energySchema=1;for(const gear of [...s.pots,...s.nets])if(gear.legacyAbundance!==undefined&&(!Number.isFinite(gear.legacyAbundance)||gear.legacyAbundance<0||gear.legacyAbundance>1))delete gear.legacyAbundance;for(const pot of [...s.pots,...s.career.fleet.flatMap(b=>b.pots||[])]){
 normalizePotEquipment(pot);
 if(pot.crawler){
  const valid=pot.potModel==='crawler'&&!pot.volkov&&!pot.longwake&&!pot.drift&&readCrawler(pot.crawler,pot);
  if(valid)pot.crawler=valid;else delete pot.crawler;
 }
 if(pot.repellent){const clean=readRepellentIntervals(pot.repellent,pot.setAt,potProfile(pot.potModel).soak);if(clean.length)pot.repellent=clean;else delete pot.repellent;}
 }s.capacity=stats.capacity;s.fuel=Math.min(s.fuel,stats.tank);migrateWorld(normalizePotNumbers(s));restoreDualCraneSet(s,s.secondaryDeckJob);return s;
}
export function seasonJSON(s){const {remotePlayers,rivalVessel,opgVessel,opgSignal,opgBoatLength,opgNet,opgRequest,opgObserved,worldHour,lightHour,iceWorldHour,crabMarketHour,lastLanding,fleetLandings,soloLandings,multiplayerHasPeers,...local}=s;return JSON.stringify({...local,lastHaul:null,popupEvents:[],log:[],weatherOverride:null,realWeather:null,weatherStatus:null,activity:null},null,2);}
