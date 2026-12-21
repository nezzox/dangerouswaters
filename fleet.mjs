import {POT_LAUNCHER_SPEED,potLauncherForSet,potLauncherSide} from './pot-launcher.mjs?v=0.18.138';
import {isSkybridge,isNightglass,isSplitBow} from './vessel-profile.mjs?v=0.18.132';
import {beginCraneReturn} from './deck-work.mjs?v=0.18.138';
import {recordCompanyLanding} from './leaderboard.mjs?v=0.18.132';
import {isIronline,stagedRigTime,advanceIronlineStage,deployDuration,hasDualCranes,hasRotaryCrane,isDeepwell,nextDeployCrane,potDropLocal,potReleasePoint,recordDeployCrane,rotaryBuoySide,bowPotReach} from './crane-style.mjs?v=0.18.138';
import {markSeaFindPot} from './sea-finds.mjs?v=0.18.138';
import {reserveDeckPot,returnDeckPot} from './volkov-pots.mjs?v=0.18.138';
import {RIVAL_DESIGN} from './rival.mjs?v=0.18.136';
import {landSpecies,creditContract} from './harbor-contracts.mjs?v=0.18.132';
import {STORM_SYSTEMS,tickStormSystems,systemStage,engineLimit,patchSystem,systemServiceCost,deckWorkRate} from './storm-systems.mjs?v=0.18.132';
import {recordCrabCondition,tickCrabCondition,crabCondition} from './crab-condition.mjs?v=0.18.132';
import {potSetPoint} from './storm-buoys.mjs?v=0.18.132';
import {CAPTAIN_FEE,captainOffer,captainStyle,finishCaptainHire,useCaptain} from './captains.mjs?v=0.18.132';
import {recordHeraldLanding} from './herald.mjs?v=0.18.138';
import {addSalmonCatch,salmonHoldRate,salmonCatch,isTowedNet,towNetLimit,salmonTowPoint,growSalmonTow} from './salmon-market.mjs?v=0.18.132';
import {crabHoldValue,addCrabCatch,captureCrabSpecies} from './catch-value.mjs?v=0.18.138';
import {PARTS,boatById} from './catalog.mjs?v=0.18.132';
import {solarCharge,electricBurn,energyPrice} from './energy.mjs?v=0.18.132';
import {recoverFleetContact} from './fleet-recovery.mjs?v=0.18.138';
import {nearbyGreeting} from './fleet-greetings.mjs?v=0.18.132';
import {potCatchAt} from './pot-soak.mjs?v=0.18.138';
import {prepareRareCatch,awardRareCatch,rareValue} from './rare-catch.mjs?v=0.18.132';
import {FUEL_SCALE,SEA_WEAR_SCALE} from './balance.mjs?v=0.18.132';
import {groundsAt,crabHotspots} from './fishing-grounds.mjs?v=0.18.132';
import {nearestWater,clearWater,inWorld} from './world.mjs?v=0.18.132';
import {planSeaRoute,seaLane} from './navigation.mjs?v=0.18.132';
import {vesselStats,settleLanding,tradeValue,inHarbor,skillRank,shopReady,commissionFleetVessel} from './career.mjs?v=0.18.138';
import {nextPotNumber} from './pot-numbers.mjs?v=0.18.136';
import {iceLevel} from './vessel-ice.mjs?v=0.18.136';
import {buildCastOffRoute,buildDockRoute,chooseBerth,dockRouteDuration,dockingPose,restoreBerth,nearestQuay,serviceOnlyQuayAt} from './harbor.mjs?v=0.18.132';
import {scanSounderTargets} from './fleet-sounder.mjs?v=0.18.132';
import {fishingPressureMultiplier,recordFishingPressure,syncFishingPressureMarket} from './fishing-log.mjs?v=0.18.132';
import {intelligentSetSignal} from './sonar-signal.mjs?v=0.18.138';
import {buyFleetOrders,fleetOrderBlock,fleetUpgradeItem,normalizeFleetOrders} from './fleet-orders.mjs?v=0.18.138';
import {hullContact} from './vessel-collision.mjs?v=0.18.138';
import {isHarborhand,harborhandQuote,applyHarborhandRepair} from './harborhand.mjs?v=0.18.132';

const hullFields=['x','y','heading','engine','hold','gear','capacity','deck','potLauncher','dualDeckCrane','nextDeploySide','volkovDeck','fuel','hull','hullCasualty','ice','lostPots',
 'pots','nets','cargo','crabValue','crabSpeciesCargo','crabAges','crabTankHours','systemDamage','buoyStormExposure','salmon','salmonRate','rareHold','moored','lights'];
const tripFields=['id','color','phase','timer','waypoint','groundTarget','groundId','groundName',
 'expenses','earnings','trips','lastLanding','upgradeRequest','upgradeOrders','nextUpgradeTrip','fleetSurvey','fleetSetIndex','fleetTowTarget'];
const fields=(source,keys)=>Object.fromEntries(keys.map(key=>[key,source[key]]));
const tripStamp=b=>[b.x,b.y,b.deck,b.cargo,b.salmon,rareValue(b),(b.pots||[]).map(p=>p.id+':'+p.setAt).join(','),(b.nets||[]).map(n=>n.id+':'+n.setAt).join(',')].join('/');
const hasCatch=b=>b.cargo||b.salmon||rareValue(b);
const skillOrders=orders=>normalizeFleetOrders(orders).filter(id=>fleetUpgradeItem(id)?.kind==='skills');
const partOrders=orders=>normalizeFleetOrders(orders).filter(id=>fleetUpgradeItem(id)?.kind==='parts');
const takePosting=b=>({captain:b.captain,skills:b.skills,orders:skillOrders(b.upgradeOrders)});
function postCaptain(b,posting){
 b.captain=posting.captain||null;b.skills=posting.skills||{};
 b.upgradeOrders=[...partOrders(b.upgradeOrders),...(posting.orders||[])];
 b.request=null;b.unreadMessage=false;
 if(b.upgradeRequest?.status==='pending')b.upgradeRequest=null;
 b.phase='service';b.timer=0;b.navigation=null;b.avoidPoint=null;
 if(!b.captain)b.autoService=false;
}
const harborStaffed=b=>b&&!b.salePending&&!b.castOff&&b.phase==='service'&&inHarbor(b)&&!hasCatch(b)&&!b.pots?.length&&!b.nets?.length;
const mooringMessage='Recover all gear and unload before changing captains. The vessel must be on standby in harbor.';
const storedVessel=(s,id)=>s.career.storedBoats.find(b=>b.id===id);
export function captainManagementBlock(s,b){
 if(!b)return 'Vessel unavailable.';
 if(storedVessel(s,b.id)===b)return !shopReady(s)?'Dock before commissioning a stored vessel.':s.career.fleet.length>=100?'Your fleet already has 100 vessels.':'';
 return harborStaffed(b)?'':mooringMessage;
}
function commissionStored(s,b){
 const fleet=commissionFleetVessel(s,{...b,inventoryTracked:true});
 s.career.storedBoats=s.career.storedBoats.filter(v=>v!==b);
 return fleet;
}
export function hireFleetCaptain(s,id,candidateId){
 const existing=s.career.fleet.find(b=>b.id===id),stored=storedVessel(s,id),b=existing||stored;
 const blocked=captainManagementBlock(s,b);
 if(blocked)return {ok:false,message:blocked};
 if(existing?.captain)return {ok:false,message:'Dismiss or reassign this vessel’s captain before hiring.'};
 const candidate=captainOffer(s,candidateId);
 if(!candidate)return {ok:false,message:'That captain is no longer available. Choose again.'};
 if(!Number.isFinite(s.money)||s.money<CAPTAIN_FEE)return {ok:false,message:'Insufficient funds for the hiring fee.'};
 const ship=stored?commissionStored(s,stored):existing;
 s.money-=CAPTAIN_FEE;finishCaptainHire(s,candidate);useCaptain(ship,candidate);
 if(stored)for(const [key,rank] of Object.entries(stored.skills||{}))ship.skills[key]=Math.max(ship.skills[key]||0,rank);
 ship.pausedByCompany=false;
 return {ok:true,message:`${candidate.name} hired for ${ship.name}.`};
}
export function replaceFleetCaptain(s,id,candidateId){
 const b=s.career.fleet.find(ship=>ship.id===id),blocked=captainManagementBlock(s,b);
 if(blocked)return {ok:false,message:blocked};
 if(!b.captain)return {ok:false,message:'This vessel has no hired captain.'};
 const candidate=captainOffer(s,candidateId);
 if(!candidate)return {ok:false,message:'That captain is no longer available. Choose again.'};
 if(!Number.isFinite(s.money)||s.money<CAPTAIN_FEE)return {ok:false,message:'Insufficient funds for the hiring fee.'};
 const previous=b.captain.name,{skills,...captain}=candidate;
 postCaptain(b,{captain,skills:{...skills}});finishCaptainHire(s,candidate);
 s.money-=CAPTAIN_FEE;b.pausedByCompany=false;
 return {ok:true,message:`${candidate.name} replaces ${previous} as captain.`};
}
export function dismissFleetCaptain(s,id){
 const b=s.career.fleet.find(b=>b.id===id),blocked=captainManagementBlock(s,b);
 if(blocked)return {ok:false,message:blocked};
 if(!b.captain)return {ok:false,message:'This vessel has no hired captain.'};
 const name=b.captain.name;
 postCaptain(b,{});b.pausedByCompany=false;
 return {ok:true,message:`${name} dismissed. ${b.name} remains in port.`};
}
export function transferFleetCaptain(s,fromId,toId){
 if(fromId===toId)return {ok:false,message:'Choose a different vessel.'};
 const from=s.career.fleet.find(b=>b.id===fromId),existing=s.career.fleet.find(b=>b.id===toId),stored=storedVessel(s,toId),to=existing||stored;
 if(!from?.captain)return {ok:false,message:'There is no captain to transfer.'};
 const blocked=captainManagementBlock(s,from)||captainManagementBlock(s,to);
 if(blocked)return {ok:false,message:blocked};
 if(nearestQuay(from)!==nearestQuay(existing||s))return {ok:false,message:'Both vessels must be in the same harbor.'};
 const target=existing||commissionStored(s,stored),first=takePosting(from),second=takePosting(target);
 postCaptain(from,second);postCaptain(target,first);
 if(stored)for(const [key,rank] of Object.entries(stored.skills||{}))target.skills[key]=Math.max(target.skills[key]||0,rank);
 from.pausedByCompany=false;target.pausedByCompany=false;
 return {ok:true,message:second.captain?`${first.captain.name} and ${second.captain.name} exchanged vessels.`:`${first.captain.name} transferred to ${target.name}.`};
}
export function recallFleetCaptain(s,id){
 const b=s.career.fleet.find(b=>b.id===id);
 if(!b?.captain||b.salePending)return {ok:false,message:'Vessel unavailable.'};
 b.pausedByCompany=true;
 if(b.phase==='landing'||b.castOff)return {ok:true,message:`${b.name} will recover gear, unload and hold in harbor.`};
 if(inHarbor(b)&&!hasCatch(b)&&!b.pots?.length&&!b.nets?.length){b.phase='service';b.request=null;return {ok:true,message:`${b.name} standing by for a crew change.`};}
 if(b.request&&inHarbor(b)){
  // Any supplies needed to finish recovery still require existing approval.
  return {ok:true,message:`${b.name} will hold once the remaining gear is recovered.`};
 }
 setPhase(b,b.pots.length?'haul':b.nets?.length?'netHaul':'return');
 return {ok:true,message:`${b.name} will recover gear, unload and hold in harbor.`};
}
export function releaseFleetCaptain(s,id){
 const b=s.career.fleet.find(b=>b.id===id);
 if(!b?.captain||!b.pausedByCompany)return {ok:false,message:'Vessel is not holding for a crew change.'};
 b.pausedByCompany=false;
 return {ok:true,message:`${b.name} released from standby. Normal trip approvals apply.`};
}
export function fleetCommandBlock(s,b){
 if(!b||b.salePending)return 'Vessel is unavailable or being sold.';
 if(s.deckJob||s.secondaryDeckJob||s.tow||s.overboard||s.incident)return 'Finish deck work, repairs or the emergency before changing vessels.';
 if(b.fieldRepair)return 'Wait until the captain finishes the temporary repair.';
 if(b.castOff)return 'Wait until the captain is clear of the quay.';
 if(b.captain===null&&(!shopReady(s)||!inHarbor(b)||nearestQuay(s)!==nearestQuay(b)||hasCatch(s)||s.pots.length||s.nets?.length))return 'Unload and return to harbor before taking an unstaffed vessel.';
 return '';
}
export function takeFleetCommand(s,id){
 const c=s.career,index=c.fleet.findIndex(b=>b.id===id),target=c.fleet[index],blocked=fleetCommandBlock(s,target);
 if(blocked)return {ok:false,message:blocked};
 const prior=s.fleetCommand,resume=prior?.stamp===tripStamp(s),stats=fleetStats(s,target),posting=takePosting(target);
 s.totalLanded??=s.landed||0;
 const old={...fields(prior||{},tripFields),...fields(s,hullFields),
  id:prior?.id||`fleet-${c.nextFleet++}`,color:prior?.color||target.color,boat:c.boat,name:boatById(c.boat).name,parts:c.parts,skills:posting.skills||{},captain:posting.captain??null,
  upgradeOrders:[...partOrders(prior?.upgradeOrders),...posting.orders],
  fishing:c.fishing,requiresDock:!!c.requiresDock,started:true,inventoryTracked:true,autoService:!!target.autoService,
  expenses:prior?.expenses||0,earnings:prior?.earnings||0,trips:prior?.trips||0,request:null};
 // Preserve an AI trip if the player did not change it; otherwise secure any gear and catch first.
 if(!resume){
  old.fleetSurvey=null;old.fleetSetIndex=0;old.fleetTowTarget=null;
  old.phase=old.pots.length?'haul':old.nets?.length?'netHaul':hasCatch(old)?'return':inHarbor(old)?'service':'outbound';
  old.timer=0;old.waypoint=old.phase==='outbound'?1:0;
 }
 if(old.phase==='service')old.timer=0;
 if(!old.captain){old.phase='service';old.autoService=false;}
 if(old.phase==='netHaul'&&!old.nets?.length){old.phase='return';old.waypoint=0;}
 const deck=target.inventoryTracked?target.deck:stats.potCapacity-target.pots.length-(target.lostPots||0);
 Object.assign(s,fields(target,hullFields),{
  deck:Math.max(0,deck),nets:target.nets||[],lostPots:target.lostPots||0,ice:iceLevel(target.ice),
  lights:target.lights!==false,rareHold:target.rareHold||{},moored:target.moored||null,
  throttle:0,rudder:0,speed:0,desiredKnots:0,autopilot:null,skipperMission:null,activity:null,lastHaul:null,secondaryDeckJob:null,
  autoHaulSlowing:false,autoSetSlowing:false,intelligentSetRunout:0,dieselSlick:null,hoseTarget:null,
 });
 Object.assign(c,{boat:target.boat,parts:target.parts,fishing:target.fishing,requiresDock:target.requiresDock??true,
  autoDeploy:false,autoHaul:false,intelligentAutoSet:false});
 s.nextPot=nextPotNumber([...s.pots,...s.nets]);
 s.fleetCommand={...fields(target,tripFields),upgradeOrders:[...partOrders(target.upgradeOrders),...skillOrders(prior?.upgradeOrders)],stamp:tripStamp(s)};
 c.fleet[index]=old;
 return {ok:true,message:`Now aboard ${target.name}.`};
}
const fleetCareer=(s,b)=>({boat:b.boat,parts:b.parts,skills:s.career.skills,vesselSkills:b.skills,potSpacing:s.career.potSpacing});
export function fleetStats(s,b){return b.rival?RIVAL_DESIGN:vesselStats({...b,career:fleetCareer(s,b)});}
const fleetMotion=new WeakMap();
const repairSpeed=(s,b)=>b===s?s.speed:(fleetMotion.get(b)?.speed||0);
export function harborhandFleetOffer(s,id,weather){
 const other=s.career?.fleet.find(b=>b.id===id);
 if(!other||other.salePending)return null;
 const activeStats=vesselStats(s),otherStats=fleetStats(s,other),activeSupport=isHarborhand(activeStats),otherSupport=isHarborhand(otherStats);
 if(activeSupport===otherSupport||otherSupport&&!other.captain)return null;
 const support=activeSupport?s:other,target=activeSupport?other:s;
 const quote=harborhandQuote(support,target,weather,{
  supportSpeed:repairSpeed(s,support),targetSpeed:repairSpeed(s,target),
  unsafe:inHarbor(support)||inHarbor(target)||s.deckJob||s.tow||s.overboard||other.castOff
   ||support.fieldRepair||systemStage(support,'engine')==='failed'
   ||hullContact(s,activeStats,other,otherStats),
 });
 return {...quote,target,targetName:activeSupport?other.name:activeStats.name};
}
export function useHarborhand(s,id,weather,approvedKey,approvedCost){
 const quote=harborhandFleetOffer(s,id,weather);
 if(!quote||!quote.key)return {ok:false,message:'No Harborhand repair available.'};
 if(quote.reason)return {ok:false,message:quote.reason};
 if(quote.key!==approvedKey||quote.cost!==approvedCost)return {ok:false,message:'Repair changed. Review the current quote.'};
 if(!Number.isFinite(s.money)||s.money<quote.cost)return {ok:false,message:'Insufficient funds for repair parts.'};
 if(!applyHarborhandRepair(quote.target,quote.key))return {ok:false,message:'No Harborhand repair available.'};
 s.money-=quote.cost;
 if(quote.target!==s)quote.target.expenses=(quote.target.expenses||0)+quote.cost;
 return {ok:true,message:`${quote.targetName}: ${STORM_SYSTEMS[quote.key].name} temporarily repaired. Permanent repair requires port service.`};
}
const atFleetBerth=b=>b.moored&&!serviceOnlyQuayAt(b)&&Math.hypot(b.x-b.moored.x,b.y-b.moored.y)<.5&&!!restoreBerth(b.moored,b.career?.boat??b.boat);
export const fleetUpgradePort=b=>!b.castOff&&(atFleetBerth(b)||b.phase==='service'&&inHarbor(b));
function completeFleetOrders(s,b){
 const bought=buyFleetOrders(s,b);
 if(!bought.length)return bought;
 b.capacity=fleetStats(s,b).capacity;
 if(b.request)b.request={...serviceQuote(b,fleetStats(s,b)),status:b.request.status};
 for(const item of bought)radio(s,b,`${b.name}: ${item.name} purchased in harbor.`,false,false);
 return bought;
}
export function queueFleetUpgrade(s,id,itemId){
 const b=s.career?.fleet.find(b=>b.id===id),item=fleetUpgradeItem(itemId),reason=fleetOrderBlock(s,b,item);
 if(reason)return {ok:false,message:reason};
 b.upgradeOrders=[...normalizeFleetOrders(b.upgradeOrders),itemId];
 if(b.upgradeRequest?.status==='pending'&&b.upgradeRequest.itemId===itemId)b.upgradeRequest=null;
 if(fleetUpgradePort(b)&&completeFleetOrders(s,b).includes(item))return {ok:true,message:`${b.name}: ${item.name} purchased in harbor.`};
 return {ok:true,message:`${b.name}: ${item.name} queued for harbor purchase.`};
}
export function cancelFleetUpgrade(s,id,itemId){
 const target=(s.fleetCommand?.id===id?s.fleetCommand:s.career?.fleet.find(b=>b.id===id));
 if(!target?.upgradeOrders?.includes(itemId))return {ok:false,message:'No queued upgrade.'};
 target.upgradeOrders=target.upgradeOrders.filter(id=>id!==itemId);
 return {ok:true,message:'Queued upgrade canceled. No charge.'};
}
export const fleetNoticeCount=s=>(s.career?.fleet||[]).filter(b=>b.upgradeRequest?.status==='pending'||!b.autoService&&(b.unreadMessage||b.request?.status==='pending')).length;
export function readFleetMessages(s){for(const b of s.career?.fleet||[])b.unreadMessage=false;}
function radio(s,b,text,attention=true,popup=true){if(attention)b.unreadMessage=true;s.message=text;const entry={hour:s.hour,text,kind:popup?'fleet':'fleet-info'};s.log.unshift(entry);(s.popupEvents??=[]).push(entry);s.log=s.log.slice(0,8);}
const dutchPort={x:180,y:80};
const unloadingWater=[80,160,0,220,-55].flatMap(y=>[180,250,315].map(x=>({x,y})))
 .filter(p=>inHarbor(p)&&clearWater(p.x,p.y,32));
export function chooseFleetGround(s,b){
 const stats=fleetStats(s,b),speed=stats.top/1.2,rate=stats.powertrain==='electric'?electricBurn(.75,stats,1):.06*stats.fuelUse*FUEL_SCALE;
 const style=captainStyle(b),range=stats.tank/Math.max(.0001,rate)*speed*.32/style.reserve;
 const all=groundsAt(s.worldHour??s.hour).map(ground=>({ground,trip:distance(dutchPort,ground)})).sort((a,b)=>a.trip-b.trip);
 const nearby=all.filter(g=>g.trip<=all[0].trip*1.8*style.range&&g.trip<range);
 const reachable=nearby.length?nearby:all.slice(0,1);
 const hour=s.worldHour??s.hour,cycle=syncFishingPressureMarket(s);
 const productive=b.fishing==='salmon'?reachable:reachable.filter(({ground})=>
  crabHotspots(ground,hour,cycle).some(p=>fishingPressureMultiplier(s,p)>=.65));
 const pool=productive.length?productive:reachable;
 const number=Math.max(0,Number(/(\d+)$/.exec(b.id)?.[1]||1)-1);
 if(style.ground==='near')return pool[0].ground;
 if(style.ground==='far')return pool.at(-1).ground;
 return pool[(number+(b.trips||0))%pool.length].ground;
}
function fleetGroundTarget(s,b,index){
 const area=chooseFleetGround(s,b),core=b.fishing==='salmon'?area:crabHotspots(area,s.worldHour??s.hour,syncFishingPressureMarket(s))
  .map(p=>({p,score:p.potential*fishingPressureMultiplier(s,p)})).sort((a,b)=>b.score-a.score)[0].p;
 return {area,point:nearestWater(core.x+(index%4)*165,core.y+(Math.floor(index/4)%6)*180)};
}
function ensureFleetGround(s,b,index){
 const old=b.groundTarget,missing=!Number.isFinite(old?.x)||!Number.isFinite(old?.y);
 if(!missing&&(b.phase!=='outbound'||b.localGroundPolicy))return;
 b.localGroundPolicy=true;
 if(!missing&&(b.pots.length||b.nets?.length||distance(b,old)<20000))return;
 const {area,point}=fleetGroundTarget(s,b,index);
 if(!missing&&distance(b,old)<distance(b,point)*1.8)return;
 b.groundId=area.id;b.groundName=area.name;b.groundTarget=point;
 b.navigation=null;b.avoidPoint=null;
}
function fleetBowLanding(s,b,stats,speed,dt){
 const others=[{...s,boat:s.career.boat,berth:s.deckJob?.kind==='unload'?s.deckJob.berth:s.moored},
  ...s.career.fleet.filter(v=>v!==b),...(s.remotePlayers||[])];
 const pilot={...b,career:fleetCareer(s,b)};
 let approach=b.dockApproach;
 if(!approach){
  // Offshore navigation ends before the pilot takes over the berth maneuver.
  if(distance(b,dutchPort)>200){navigate(s,b,dutchPort.x,dutchPort.y,speed,dt);return false;}
  const berth=chooseBerth(pilot,others);
  if(!berth)return false;
  const route=buildDockRoute(pilot,berth);
  if(!route.length){navigate(s,b,dutchPort.x,dutchPort.y,speed,dt);return false;}
  approach=b.dockApproach={berth,route,elapsed:0};
 }
 const elapsed=approach.elapsed+dt,pose=dockingPose(approach.route,elapsed);
 if(others.some(v=>Number.isFinite(v.heading)&&hullContact(pose,stats,v,boatById(v.boat)))){
  b.dockApproach=null;return false;
 }
 Object.assign(b,pose);approach.elapsed=elapsed;
 if(elapsed<dockRouteDuration(approach.route))return false;
 b.moored={...approach.berth};b.dockApproach=null;b.speed=0;
 Object.assign(b,b.moored);return true;
}
function unloadingPoint(s,b,stats){
 const free=p=>[s,...s.career.fleet].every(other=>other===b||!Number.isFinite(other.x)||
  distance(p,other)>(stats.length+(other===s?vesselStats(s):fleetStats(s,other)).length)*.38+10);
 const prior=unloadingWater.find(p=>p.x===b.unloadingPoint?.x&&p.y===b.unloadingPoint?.y);
 if(prior&&free(prior))return prior;
 return b.unloadingPoint=unloadingWater.filter(free).sort((a,c)=>distance(b,a)-distance(b,c))[0]||null;
}
function proposeUpgrade(s,b){if(b.upgradeRequest||b.salePending||(b.trips||0)<(b.nextUpgradeTrip??3))return;const keys=['engine','sonar','propeller','hull','crane','tank','hold','winch','pumps'];const choices=keys.map(key=>PARTS.find(p=>p.key===key&&p.rank===(b.parts[key]||0)+1)).filter(item=>item&&!b.upgradeOrders?.includes(item.id));b.nextUpgradeTrip=(b.trips||0)+3;if(!choices.length)return;const item=choices[((b.trips||0)+Number(/(\d+)$/.exec(b.id)?.[1]||0))%choices.length];b.upgradeRequest={itemId:item.id,status:'pending'};radio(s,b,`Captain of ${b.name}: requesting ${item.name} for ${item.price.toLocaleString('en-US')} kr. Upgrade approval is separate from trip supplies.`);}
function serviceQuote(b,stats){const fuel=Math.max(0,stats.tank-b.fuel),repair=Math.max(0,100-b.hull),bait=b.fishing==='salmon'||b.pots.length?0:stats.potCapacity*stats.baitCost,systems=Object.keys(STORM_SYSTEMS).reduce((sum,key)=>sum+systemServiceCost(b,key,stats.serviceCost),0),cost=Math.ceil((fuel*energyPrice(stats)+repair*160)*stats.serviceCost+bait+systems);return {cost,fuel,repair,bait,systems,status:'pending'};}
function installUpgrade(s,b){const r=b.upgradeRequest,item=PARTS.find(p=>p.id===r?.itemId);if(r?.status!=='approved'||!item)return;b.parts[item.key]=item.rank;b.capacity=fleetStats(s,b).capacity;b.upgradeRequest=null;if(b.request)b.request={...serviceQuote(b,fleetStats(s,b)),status:b.request.status};radio(s,b,`${b.name}: ${item.name} installed in harbor.`,false,false);}
export function answerFleetUpgrade(s,id,approve){const b=s.career?.fleet.find(b=>b.id===id);if(!b?.upgradeRequest||b.salePending||b.upgradeRequest.status!=='pending')return {ok:false,message:'No upgrade request.'};if(!approve){b.upgradeRequest=null;b.unreadMessage=false;return {ok:true,message:'Upgrade declined. Trip supplies remain separate.'};}const item=PARTS.find(p=>p.id===b.upgradeRequest.itemId);if(!item||(b.parts[item.key]||0)!==item.rank-1)return {ok:false,message:'Upgrade request is no longer valid.'};if(s.money<item.price)return {ok:false,message:'Insufficient funds for this upgrade.'};s.money-=item.price;b.upgradeRequest.status='approved';b.unreadMessage=false;if(b.phase==='service')installUpgrade(s,b);return {ok:true,message:`${b.name}: ${item.name} approved; installation in harbor.`};}
export function fleetSaleValue(s,b){const refund=b.upgradeRequest?.status==='approved'?(PARTS.find(p=>p.id===b.upgradeRequest.itemId)?.price||0):0;return tradeValue({...b,career:{boat:b.boat,parts:b.parts}})+refund;}
function completeSale(s,b){const value=fleetSaleValue(s,b);s.money+=value;s.career.fleet=s.career.fleet.filter(v=>v.id!==b.id);radio(s,b,`${b.name} sold for ${value.toLocaleString('en-US')} kr. Vessel and captain removed from the fleet.`);return {ok:true,message:`${b.name} sold for ${value.toLocaleString('en-US')} kr.`};}
export function sellFleetVessel(s,id){const b=s.career?.fleet.find(b=>b.id===id);if(!b||b.salePending)return {ok:false,message:'Vessel is unavailable or already being sold.'};b.request=null;if(b.upgradeRequest?.status!=='approved')b.upgradeRequest=null;b.upgradeOrders=[];b.salePending=true;b.navigation=null;b.avoidPoint=null;if(!b.pots.length&&!b.nets?.length&&!hasCatch(b)&&Math.hypot(b.x-180,b.y-80)<230)return completeSale(s,b);b.phase=b.pots.length?'haul':b.nets?.length?'netHaul':'return';b.waypoint=0;b.timer=0;return {ok:true,message:`${b.name}: recovering gear, returning and unloading before sale.`};}
export function toggleFleetService(s,id){const b=s.career?.fleet.find(b=>b.id===id);if(!b||b.captain===null||b.salePending)return {ok:false,message:'Vessel unavailable.'};b.autoService=!b.autoService;if(b.autoService&&!b.upgradeRequest)b.unreadMessage=false;if(b.autoService&&b.request&&s.money>=b.request.cost)answerCaptain(s,id,true);return {ok:true,message:b.autoService?'Routine trip supplies approved automatically. Upgrades always need approval.':'Automatic trip supplies disabled.'};}
function requestService(s,b,stats){installUpgrade(s,b);if(fleetUpgradePort(b))completeFleetOrders(s,b);stats=fleetStats(s,b);proposeUpgrade(s,b);b.phase='service';b.request=serviceQuote(b,stats);const cost=b.request.cost;if(b.autoService&&s.money>=cost){answerCaptain(s,b.id,true);return;}radio(s,b,`Captain of ${b.name}: permission for ${cost.toLocaleString('en-US')} kr of ${stats.powertrain==='electric'?'shore charging':'fuel'}, repairs and trip supplies? Open Fleet & finance.`,!b.autoService,!b.autoService);}
export function answerCaptain(s,id,approve){const b=s.career?.fleet.find(b=>b.id===id);if(!b?.request||b.captain===null||b.salePending||b.pausedByCompany&&harborStaffed(b))return {ok:false,message:'No outstanding request.'};if(!approve){b.request.status='declined';return {ok:true,message:`${b.name} holding in harbor. You can approve later.`};}if(s.money<b.request.cost)return {ok:false,message:'Insufficient funds. Captain remains in harbor.'};const stats=fleetStats(s,b),cost=serviceQuote(b,stats).cost;if(s.money<cost)return {ok:false,message:'Insufficient funds for repairs. Captain remains in harbor.'};s.money-=cost;b.expenses=(b.expenses||0)+cost;b.fuel=stats.tank;b.hull=100;delete b.hullCasualty;b.systemDamage={};b.fieldRepair=null;b.request=null;b.phase=b.pots.length?'haul':b.nets?.length?'netHaul':'outbound';b.groundTarget=null;b.fleetSurvey=null;b.fleetScan=null;b.fleetSetIndex=0;b.fleetTowTarget=null;b.waypoint=0;b.timer=0;return {ok:true,message:`${b.name}: supplies authorized. Departing for the grounds.`};}
const move=(b,x,y,speed,dt)=>{const dx=x-b.x,dy=y-b.y,d=Math.hypot(dx,dy);if(d<.01)return true;b.heading=Math.atan2(dy,dx);const travel=Math.min(d,speed*dt);b.x+=dx/d*travel;b.y+=dy/d*travel;return travel>=d;};
function navigate(s,b,x,y,speed,dt){const target=nearestWater(x,y),key=target.x.toFixed(1)+'/'+target.y.toFixed(1);if(b.navigation?.key!==key){const route=planSeaRoute(b,target);b.navigation=route?{key,route,index:0}:null;if(!route)return false;}const n=b.navigation,p=n.route[n.index];
 const obstacles=[s,...s.career.fleet.filter(o=>o!==b)].filter(o=>Number.isFinite(o.x)&&Number.isFinite(o.y));
 if(b.avoidPoint){const a=b.avoidPoint;if(Math.hypot(a.x-b.x,a.y-b.y)<5){b.avoidPoint=null;b.navigation=null;return false;}if(!seaLane(b,a,18)){b.avoidPoint=null;return false;}const desired=Math.atan2(a.y-b.y,a.x-b.x),delta=Math.atan2(Math.sin(desired-b.heading),Math.cos(desired-b.heading));const turn=dt*.45*fleetStats(s,b).steer;b.heading+=Math.max(-turn,Math.min(turn,delta));const travel=Math.min(Math.hypot(a.x-b.x,a.y-b.y),speed*.55*dt)*(Math.abs(delta)>1.2?.15:1);b.x+=Math.cos(b.heading)*travel;b.y+=Math.sin(b.heading)*travel;return false;}
 const dx=p.x-b.x,dy=p.y-b.y,d=Math.hypot(dx,dy),ux=dx/Math.max(d,.01),uy=dy/Math.max(d,.01),own=fleetStats(s,b);if(d<.01){if(n.index<n.route.length-1){n.index++;return false;}return true;}for(const o of obstacles){const other=o===s?vesselStats(s):fleetStats(s,o),clearance=(own.length+other.length)*.55+10,ox=o.x-b.x,oy=o.y-b.y,along=ox*ux+oy*uy,across=Math.abs(ox*uy-oy*ux);if(along< -clearance||along>Math.min(d,clearance+speed*7)||across>clearance)continue;if(Math.hypot(target.x-o.x,target.y-o.y)<clearance*.65)return false;for(const side of [1,-1]){const a={x:o.x+ux*clearance-uy*clearance*side,y:o.y+uy*clearance+ux*clearance*side};if(clearWater(a.x,a.y,20)&&seaLane(b,a,18)){b.avoidPoint=a;break;}}return false;}
 if(isIronline(own)){
  const desired=Math.atan2(dy,dx),delta=Math.atan2(Math.sin(desired-b.heading),Math.cos(desired-b.heading)),turn=dt*.28*own.steer;
  if(Math.abs(delta)>turn){if(b.fuel>0)b.heading+=Math.sign(delta)*turn;return false;}
 }
 if(move(b,p.x,p.y,b.fuel>0?speed:0,dt)){if(n.index<n.route.length-1)n.index++;else return true;}return false;}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const workKnots=stats=>stats.maxSpeedHauling?13:stats.highSpeedHaul?7:4.5;
const deckSpeed=(stats,speed)=>Math.min(speed,workKnots(stats)/1.94384);
function setPhase(b,phase){b.fleetDeployJob=null;b.fleetHaulJob=null;delete b.bowApproach;delete b.ironlineStage;b.phase=phase;b.waypoint=0;b.timer=0;b.navigation=null;b.avoidPoint=null;}
const soakHours=(s,b,stats)=>skillRank(fleetCareer(s,b),'autoHaul')?stats.minSoak:2.5;
function nextFleetPot(b,oldest){
 return oldest?b.pots.reduce((p,q)=>!p||q.setAt<p.setAt||q.setAt===p.setAt&&q.id<p.id?q:p,null):b.pots[0];
}
function setFleetPots(s,b,stats,ground,speed,dt){
 const room=Math.max(0,b.inventoryTracked?b.deck:stats.potCapacity-b.pots.length);
 const finish=()=>setPhase(b,b.pots.length?'soak':'return');
 if(!room||b.cargo+b.salmon>=stats.capacity){finish();return;}
 const hour=s.worldHour??s.hour,cycle=syncFishingPressureMarket(s),career=fleetCareer(s,b);
 const launcher=potLauncherForSet(b,stats);
 const physical=launcher||hasDualCranes(stats)||isIronline(stats)||hasRotaryCrane(stats)||isDeepwell(stats)||isSkybridge(stats)||isNightglass(stats)||isSplitBow(stats),side=launcher?potLauncherSide(stats):nextDeployCrane(b,stats);
 const [dropX,,dropZ]=potDropLocal(stats,side,0,launcher);
 const spacing=stats.spacing+(physical?2*Math.hypot(dropX*stats.length/24,dropZ*stats.beam/7.6):0);
 const sounder=stats.intelligentAutoSet&&skillRank(career,'autoDeploy')&&career.parts.sonar;
 const safe=p=>inWorld(p.x,p.y)&&!inHarbor(p)&&clearWater(p.x,p.y,45)&&b.pots.every(q=>distance(p,q)>=stats.spacing);
 const strong=p=>intelligentSetSignal({...p,career,hour:s.hour,worldHour:hour,worldId:s.worldId,crabMarketHour:s.crabMarketHour,fishingPressureMarket:s.fishingPressureMarket,fishingPressure:s.fishingPressure,seaFinds:s.seaFinds});
 let target;
 if(sounder){
  if(!b.fleetSurvey){
   const origin={x:b.x,y:b.y};
   const points=scanSounderTargets(origin,hour,room,p=>safe(p)&&strong(p),spacing,career.parts.sonar,cycle);
   // A nearby-first sweep avoids repeatedly crossing the survey area.
   let from=origin;
   b.fleetSurvey={origin,hour,points:[]};
   while(points.length){
    points.sort((a,c)=>distance(from,a)-distance(from,c));from=points.shift();b.fleetSurvey.points.push(from);
   }
  }
  while(b.fleetSurvey.points.length&&!safe(b.fleetSurvey.points[0]))b.fleetSurvey.points.shift();
  target=b.fleetSurvey.points[0];
 }else{
  b.fleetSetIndex=Number.isSafeInteger(b.fleetSetIndex)&&b.fleetSetIndex>=0?b.fleetSetIndex:0;
  const stride=spacing+.01,cols=Math.min(10,Math.max(2,Math.ceil(Math.sqrt(stats.potCapacity))));
  while(b.fleetSetIndex<stats.potCapacity*3){
   const row=Math.floor(b.fleetSetIndex/cols),col=b.fleetSetIndex%cols;
   const p={x:ground.x+(row%2?cols-1-col:col)*stride,y:ground.y+row*stride};
   if(safe(p)){target=p;break;}b.fleetSetIndex++;
  }
 }
 if(!target){finish();return;}
 // The crane cycle starts en route; no additional wait at a mark if the pot is ready.
 const rate=deckWorkRate(b,'deploy'),duration=deployDuration(stats,true)/(launcher?POT_LAUNCHER_SPEED:1),workSpeed=deckSpeed(stats,speed);
 const ironline=isIronline(stats);
 if(ironline&&b.fuel>0)advanceIronlineStage(b,dt,rate,duration);
 const progress=b.timer*rate+(ironline?stagedRigTime(b,duration):0),ready=rate>0&&progress>=duration;
 const done=navigate(s,b,target.x,target.y,workSpeed,dt);
 if(physical){
  const sameTarget=b.fleetDeployJob?.target?.x===target.x&&b.fleetDeployJob?.target?.y===target.y;
  const approach=(distance(b,target)/Math.max(.01,workSpeed))*rate,elapsed=Math.min(progress,duration-approach,duration*.9);
  if(rate>0&&elapsed>0){
   if(!sameTarget)b.fleetDeployJob={kind:'deploy',...(launcher?{launcher:true}:{}),layout:stats.hauler,side,target,duration,elapsed};
   else b.fleetDeployJob.elapsed=Math.max(b.fleetDeployJob.elapsed,elapsed);
  }else if(!rate||!sameTarget)b.fleetDeployJob=null;
 }
 const advance=()=>{if(sounder)b.fleetSurvey.points.shift();else b.fleetSetIndex++;};
 if(!done){if(!b.navigation)advance();return;}
 if(!ready)return;
 advance();
 b.fleetDeployJob=null;
 const drop=physical?potReleasePoint(b,stats,side,launcher):b;
 if(!safe(drop)||sounder&&!strong(drop))return;
 const volkov=b.inventoryTracked&&reserveDeckPot(b);
 b.pots.push(markSeaFindPot(s,{id:nextPotNumber(b.pots),x:drop.x,y:drop.y,setAt:s.hour,groundSetAt:hour,baitRank:stats.baitRank,crabSpecies:captureCrabSpecies(drop,hour),stockAtSet:fishingPressureMultiplier(s,drop),habitatCycle:cycle,...(volkov?{volkov}:{})}));
 if(physical&&!launcher)beginCraneReturn(b,stats,side,s.hour,b.inventoryTracked?b.deck:stats.potCapacity-b.pots.length);
 if(!launcher)recordDeployCrane(b,stats,side);
 if(ironline)b.ironlineStage=0;
 b.timer=0;
 if(room===1||sounder&&!b.fleetSurvey.points.length)finish();
}
function towFleetNet(s,b,stats,speed,dt){
 const limit=towNetLimit(b,stats);
 if(!limit){setPhase(b,b.nets?.length?'netHaul':'return');return;}
 const setTime=34/(stats.work*stats.netWork),hour=s.worldHour??s.hour;
 if(!b.nets?.length){
  if(b.timer*deckWorkRate(b,'netSet')<setTime)return;
  b.nets=[{id:1,...salmonTowPoint(b,stats),setAt:s.hour,towKg:0}];
 }
 const net=b.nets[0];
 if(b.fleetTowTarget&&!inWorld(b.fleetTowTarget.x,b.fleetTowTarget.y))b.fleetTowTarget=null;
 if(!isTowedNet(net)){setPhase(b,'netHaul');return;}
 if(!b.fleetTowTarget){
  for(const turn of [0,1,-1,2,-2,3,-3,4]){
   const angle=b.heading+turn*Math.PI/4,p={x:b.x+Math.cos(angle)*600,y:b.y+Math.sin(angle)*600};
   if(inWorld(p.x,p.y)&&seaLane(b,p,70)){b.fleetTowTarget=p;break;}
  }
  if(!b.fleetTowTarget){setPhase(b,'netHaul');return;}
 }
 const from={x:b.x,y:b.y},target=b.fleetTowTarget;
 if(navigate(s,b,target.x,target.y,Math.min(speed,2.5),dt)||!b.navigation)b.fleetTowTarget=null;
 const moving=distance(from,b)/Math.max(dt,.001),point=salmonTowPoint(b,stats);
 if(moving>.5&&clearWater(point.x,point.y,10)){
  Object.assign(net,point);growSalmonTow(net,hour,dt,moving,stats.salmonYield,limit);
 }
 if(net.towKg>=limit)setPhase(b,'netHaul');
}
function approachBowPot(s,b,pot,stats,speed,dt){
 if(b.fleetHaulJob?.potId===pot.id)return 1;
 const dx=pot.x-b.x,dy=pot.y-b.y,d=Math.hypot(dx,dy),c=Math.cos(b.heading),h=Math.sin(b.heading);
 if(d<62&&bowPotReach(stats,dx*c+dy*h,dy*c-dx*h))return 1;
 if(d>=29&&d<=60){
  const turn=Math.atan2(Math.sin(Math.atan2(dy,dx)-b.heading),Math.cos(Math.atan2(dy,dx)-b.heading));
  b.heading+=Math.max(-.36*dt,Math.min(.36*dt,turn));return 0;
 }
 // Gear is under the ship or too close to the back wall; find a clear approach.
 if(b.bowApproach?.potId!==pot.id||![b.bowApproach.x,b.bowApproach.y].every(Number.isFinite)){
  const from=Math.atan2(b.y-pot.y,b.x-pot.x);
  for(let i=0;i<8;i++){
   const a=from+i*Math.PI/4,x=pot.x+43*Math.cos(a),y=pot.y+43*Math.sin(a);
   if(clearWater(x,y,20)){b.bowApproach={x,y,potId:pot.id};break;}
  }
 }
 if(b.bowApproach)navigate(s,b,b.bowApproach.x,b.bowApproach.y,d>200?speed:deckSpeed(stats,speed),dt);
 return 0;
}
function approachRotaryPot(s,b,pot,stats,speed,dt){
 const dx=pot.x-b.x,dy=pot.y-b.y,distance=Math.hypot(dx,dy);
 const ready=b.fleetHaulJob;
 if(ready?.potId===pot.id)return ready.side;
 if(distance>=52){
  navigate(s,b,pot.x,pot.y,distance>200?speed:deckSpeed(stats,speed),dt);
  return 0;
 }
 const side=rotaryBuoySide(stats,-dx*Math.sin(b.heading)+dy*Math.cos(b.heading));
 if(side)return side;
 const angle=Math.atan2(dy,dx)-Math.PI/2,turn=Math.atan2(Math.sin(angle-b.heading),Math.cos(angle-b.heading));
 if(distance>stats.beam*.5+1){
  const turnRate=.45*stats.steer*dt;
  b.heading+=Math.max(-turnRate,Math.min(turnRate,turn));
 }else{
  // Reef/mooring checks still go through normal fleet routing if imported gear is under the hull.
  const goal={x:pot.x-35*Math.sin(b.heading),y:pot.y+35*Math.cos(b.heading)};
  if(clearWater(goal.x,goal.y,20))navigate(s,b,goal.x,goal.y,deckSpeed(stats,speed),dt);
 }
 return 0;
}
export function tickFleet(s,dt,w){
 const active=s.fleetCommand;
 if(!s.deckJob&&(active?.upgradeRequest?.status==='approved'||active?.upgradeOrders?.length)&&atFleetBerth(s)){
  // Hull orders and the player’s personal training may be settled at a berth.
  const vessel={...active,boat:s.career.boat,parts:s.career.parts,skills:s.career.vesselSkills??={},name:boatById(s.career.boat).name,capacity:s.capacity,inventoryTracked:true,deck:s.deck};
  installUpgrade(s,vessel);completeFleetOrders(s,vessel);
  s.capacity=vessel.capacity;s.deck=vessel.deck;active.upgradeRequest=vessel.upgradeRequest;active.upgradeOrders=vessel.upgradeOrders;
 }
 for(const [i,b] of s.career.fleet.entries()){
 const motion=fleetMotion.get(b);
 if(motion){motion.speed=dt>0?distance(motion,b)/dt:0;motion.x=b.x;motion.y=b.y;}
 else fleetMotion.set(b,{x:b.x,y:b.y,speed:0});
 if(b.captain===null){if(b.salePending&&inHarbor(b))completeSale(s,b);else if(fleetUpgradePort(b))completeFleetOrders(s,b);continue;}
 if(b.pausedByCompany&&harborStaffed(b))continue;
 if(fleetUpgradePort(b))completeFleetOrders(s,b);
 const stats=fleetStats(s,b);tickCrabCondition(b,dt/45);
 if(b.started&&!b.moored&&b.phase!=='landing'&&b.phase!=='service'){
  if(!b.fieldRepair)tickStormSystems(b,dt,w,{protection:stats.protection/stats.risk},inHarbor(b),{
   engine:b.phase==='soak'?.16:.65,crane:['deploy','haul','net','netHaul'].includes(b.phase)?.72:0,
   winch:b.phase==='haul'?.8:0,tank:b.cargo>0?.6:0,
  },(key,stage)=>{if(stage==='warning')radio(s,b,b.name+': '+STORM_SYSTEMS[key].name.toLowerCase()+' under heavy-sea strain.',false,false);});
  const failed=b.fieldRepair?.key||Object.keys(STORM_SYSTEMS).find(key=>systemStage(b,key)==='failed');
  if(failed){
   const repair=b.fieldRepair??={key:failed,elapsed:0};
   if(!repair.elapsed)radio(s,b,b.name+': stopping for a temporary '+STORM_SYSTEMS[failed].name.toLowerCase()+' repair.',false,false);
   repair.elapsed+=dt*Math.max(.2,stats.repair);
   if(repair.elapsed>=STORM_SYSTEMS[failed].repair){patchSystem(b,failed);b.fieldRepair=null;}
   continue;
  }
 }
 if(isHarborhand(stats)&&!b.salePending&&!(b.pausedByCompany&&!inHarbor(b))){
  // Workboats stand by instead of buying bait or departing on a fishing trip.
  b.request=null;
  if(b.phase!=='service')setPhase(b,'service');
  continue;
 }
 if(stats.powertrain==='electric')b.fuel=Math.min(stats.tank,b.fuel+solarCharge(stats,s.worldHour??s.hour,w,dt));if(b.moored&&['outbound','deploy','haul','net','netHaul','return'].includes(b.phase)&&!b.request&&b.fuel>0){
  const route=b.castOff?.route||buildCastOffRoute({...b,career:fleetCareer(s,b)});
  if(!route.length)continue;
  const elapsed=(b.castOff?.elapsed||0)+dt,pose=dockingPose(route,elapsed);
  if([s,...s.career.fleet.filter(v=>v!==b),...(s.remotePlayers||[])].some(v=>Number.isFinite(v.heading)&&hullContact(pose,stats,v,v===s?vesselStats(s):fleetStats(s,v))))continue;
  Object.assign(b,pose);b.castOff={route,elapsed};
  if(elapsed>=dockRouteDuration(route)){b.moored=null;b.castOff=null;}
  continue;
 }
 if(b.started){const greeting=nearbyGreeting(s,b);if(greeting)radio(s,b,greeting,false);}if(!b.moored&&recoverFleetContact(s,b,stats,dt))continue;if(b.request){if(b.autoService&&s.money>=b.request.cost)answerCaptain(s,b.id,true);else continue;}
 if(!b.started||b.phase==='service'){b.started=true;if(b.salePending){completeSale(s,b);continue;}requestService(s,b,stats);continue;}
 b.timer+=dt;ensureFleetGround(s,b,i);const ground=b.groundTarget,speed=Math.min(stats.top/(1+w.waves*.06),engineLimit(b)),idle=b.phase==='soak'&&(!b.pots.length||distance(b,nextFleetPot(b,true))<1),fuelRate=(idle?.008:.06)*stats.fuelUse*FUEL_SCALE;b.fuel=stats.powertrain==='electric'?Math.min(stats.tank,Math.max(0,b.fuel-electricBurn(idle?0:.75,stats,dt))):Math.max(0,b.fuel-dt*fuelRate);if(w.waves>4)b.hull=Math.max(35,b.hull-dt*.0008/stats.protection*SEA_WEAR_SCALE);
 // Captains reserve enough fuel to return; no teleporting or unattended spending.
 const style=captainStyle(b),lowReserve=b.fuel<Math.max(85,(Math.hypot(b.x-160,b.y-80)+4500)/Math.max(3,speed)*(stats.powertrain==='electric'?electricBurn(.75,stats,1):.07*stats.fuelUse*FUEL_SCALE))*style.reserve||b.hull<50;
 if((lowReserve||b.pausedByCompany)&&!['return','landing','haul','netHaul'].includes(b.phase))setPhase(b,b.pots.length?'haul':b.nets?.length?'netHaul':'return');
 if(b.phase==='outbound'){
  if(navigate(s,b,ground.x,ground.y,speed,dt))setPhase(b,b.fishing==='salmon'&&stats.salmon?'net':'deploy');
 }
 else if(b.phase==='deploy')setFleetPots(s,b,stats,ground,speed,dt);
 else if(b.phase==='soak'){
  const pot=nextFleetPot(b,true);
  if(!pot)setPhase(b,'return');
  else if(s.hour-pot.setAt>=soakHours(s,b,stats))setPhase(b,'haul');
  else if(!isSplitBow(stats))navigate(s,b,pot.x,pot.y,speed,dt);
 }
 else if(b.phase==='haul'){
  const career=fleetCareer(s,b),collect=skillRank(career,'pickupAll')&&skillRank(career,'autoHaul');
  const pot=nextFleetPot(b,collect);
  if(!pot)setPhase(b,b.nets?.length?'netHaul':'return');
  else if(!b.salePending&&b.cargo+b.salmon>=stats.capacity)setPhase(b,'return');
  else {
   const rotary=hasRotaryCrane(stats),bow=isSplitBow(stats),side=bow?approachBowPot(s,b,pot,stats,speed,dt):rotary?approachRotaryPot(s,b,pot,stats,speed,dt):navigate(s,b,pot.x,pot.y,distance(b,pot)>200?speed:deckSpeed(stats,speed),dt);
   // Old saves may contain pots without a timestamp; do not strand a vessel carrying that gear.
   if(side&&(!Number.isFinite(pot.setAt)||b.salePending||b.pausedByCompany||lowReserve||s.hour-pot.setAt>=soakHours(s,b,stats))){
   const duration=32/(stats.work*stats.haul);
   pot.haul=(pot.haul||0)+dt*deckWorkRate(b,'haul');
   if(rotary||bow||isSkybridge(stats)||isNightglass(stats)){
    if(b.fleetHaulJob?.potId!==pot.id)b.fleetHaulJob={kind:'haul',grapple:rotary||bow,layout:stats.hauler,side:rotary?side:1,potId:pot.id,x:pot.x,y:pot.y,duration};
    b.fleetHaulJob.elapsed=pot.haul;
   }
   if(pot.haul>=duration){
    const ground=potSetPoint(pot),kg=potCatchAt(ground,s.hour,stats.crabYield),room=stats.capacity-b.cargo-b.salmon;
    const caught=Math.max(0,Math.min(room,kg));
    recordCrabCondition(b,caught,s.hour);addCrabCatch(b,caught,ground,s.crabMarketHour??s.worldHour??s.hour);recordFishingPressure(s,ground,caught);
    if(room>0)fleetRare(s,b,prepareRareCatch(s,pot,'crab',kg));
    b.pots.splice(b.pots.indexOf(pot),1);delete b.bowApproach;if(b.inventoryTracked)returnDeckPot(b,pot);b.fleetHaulJob=null;
   }
   }
  }
 }
 else if(b.phase==='netHaul'){
  const net=b.nets?.[0];
  if(!net){b.phase='return';b.waypoint=0;b.timer=0;}
  else if(isTowedNet(net)||navigate(s,b,net.x,net.y,Math.min(speed,2.3),dt)){
   net.haul=(net.haul||0)+dt*deckWorkRate(b,'netHaul');
   if(net.haul>=52/(stats.work*stats.netWork)){
    const kg=Math.min(Math.max(0,stats.capacity-b.cargo-b.salmon),isTowedNet(net)?Math.floor(net.towKg):salmonCatch(net,s.hour,stats));
    addSalmonCatch(b,kg,net,s.hour);fleetRare(s,b,prepareRareCatch(s,net,'salmon',kg));b.nets.shift();
   }
  }
 }
 else if(b.phase==='net')towFleetNet(s,b,stats,speed,dt);
 else if(b.phase==='return'){
  const berth=stats.bowDock?null:unloadingPoint(s,b,stats);
  if(stats.bowDock?fleetBowLanding(s,b,stats,speed,dt):b.salePending&&distance(b,dutchPort)<180||berth&&navigate(s,b,berth.x,berth.y,speed,dt)){
   setPhase(b,'landing');b.unloadingPoint=null;
  }
 }
 else if(b.phase==='landing'&&serviceOnlyQuayAt(b))setPhase(b,'return');
 else if(b.phase==='landing'&&b.timer>=40/(stats.work*stats.unload)){const quality=crabCondition(b,s.hour),crabRevenue=crabHoldValue(b)*quality,contractBonus=creditContract(s,'dutch',landSpecies(b,b.cargo),quality),bonus=rareValue(b),gross=(crabRevenue+b.salmon*salmonHoldRate(b))*stats.priceBonus+bonus+contractBonus,crew=Math.max(0,gross-b.expenses)*stats.crewShare,receipt=settleLanding(s,gross-crew);b.lastLanding={gross,crew,expenses:b.expenses,repaid:receipt.repaid,profit:gross-crew-b.expenses};
  recordHeraldLanding(s,{boat:b.boat,port:'dutch',fleet:true,crew,crab:b.cargo,salmon:b.salmon,
   ...(b.cargo+b.salmon<=stats.capacity?{capacity:stats.capacity}:{}),crabRate:b.cargo?crabRevenue/b.cargo:0,gross,net:receipt.net,bonus,...(contractBonus?{contractBonus}:{})});
  recordCompanyLanding(s,b.cargo+b.salmon,receipt.net);b.earnings+=b.lastLanding.profit;b.trips++;b.cargo=0;b.crabValue=0;b.crabAges=[];b.crabTankHours=0;b.salmon=0;b.salmonRate=null;b.rareHold={};b.expenses=0;b.phase='service';b.timer=0;if(b.salePending){completeSale(s,b);continue;}radio(s,b,`${b.name} landed catch: ${Math.round(gross).toLocaleString('en-US')} kr, crew ${Math.round(crew).toLocaleString('en-US')} kr. Captain preparing the next trip.${contractBonus?` Harbor contract complete +${contractBonus.toLocaleString('en-US')} kr.`:''}`,!b.autoService,!b.autoService);}
}}

function fleetRare(s,b,id){const r=awardRareCatch(s,b,id);if(r)radio(s,b,`SPECIAL CATCH · ${b.name}: ${r.name}. Bonus ${r.value.toLocaleString('en-US')} kr on landing.`);}
