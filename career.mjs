import {hullCondition,recordHullCasualty} from './hull-casualty.mjs?v=0.18.137';
import {POT_LAUNCHER_PRICE,POT_LAUNCHER_SLOTS,normalizePotLauncher,potLauncherActive,readPotLauncher} from './pot-launcher.mjs?v=0.18.136';
import {dualCraneCompatible,dualCraneInstalled} from './dual-deck-crane.mjs?v=0.18.136';
import {isIronline} from './crane-style.mjs?v=0.18.132';
import {isHarborhand} from './harborhand.mjs?v=0.18.132';
import {volkovPotsOnDeck} from './volkov-pots.mjs?v=0.18.136';
import {CAPTAIN_FEE,captainOffer,finishCaptainHire,legacyCaptain,normalizeCaptain,restoreCaptainMarket,useCaptain} from './captains.mjs?v=0.18.132';
import {iceLevel} from './vessel-ice.mjs?v=0.18.136';
import {chooseBerth, nearestQuay, quayPoint, restoreBerth, serviceOnlyQuayAt, QUAY} from './harbor.mjs?v=0.18.132';
import {ensureRareState,rareCount} from './rare-catch.mjs?v=0.18.132';
import {INCIDENT_INTERVAL_SCALE,INCIDENT_SCHEDULE_VERSION,SOUNDER_MEMORY_CELLS} from './balance.mjs?v=0.18.132';
import {SKILLS,PARTS,SHOP_BOATS,SKILL_SYSTEMS,PART_SYSTEMS,boatById} from './catalog.mjs?v=0.18.132';
const finite=(n,f=0)=>Number.isFinite(n)?n:f,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const inHarbor=s=>!serviceOnlyQuayAt(s)&&(Math.hypot(s.x-160,s.y-80)<230
 ||!!(s.moored&&Math.hypot(s.x-s.moored.x,s.y-s.moored.y)<.5&&restoreBerth(s.moored,s.career?.boat??s.boat)));
export const shopReady=s=>inHarbor(s)&&(!s.career?.requiresDock||!!s.moored)&&Math.abs(s.speed)<1&&!s.deckJob&&!s.incident&&!s.tow&&!s.overboard;
const ranks=(raw,systems)=>Object.fromEntries(systems.filter(d=>finite(raw?.[d.key])>0).map(d=>[d.key,clamp(Math.floor(raw[d.key]),0,d.maxRank||5)]));
// Personal training supplements the company baseline; it does not add ranks twice.
export const skillRank=(career,key)=>Math.max(career?.skills?.[key]||0,career?.vesselSkills?.[key]||0);
export function ensureCareer(s){
 const c=s.career||{captainMarketSeed:1+(Math.random()*0xfffffffe>>>0)};
 c.storedBoats=Array.isArray(c.storedBoats)?c.storedBoats.filter(b=>typeof b?.id==='string'&&boatById(b.boat).id===b.boat&&['deck','fuel','hull','capacity'].every(k=>Number.isFinite(b[k])&&b[k]>=0)).slice(0,100).map(b=>({
  ...b,parts:ranks(b.parts,PART_SYSTEMS),skills:ranks(b.skills,SKILL_SYSTEMS),deck:clamp(Math.floor(b.deck),0,200),
  hull:clamp(b.hull,0,100),ice:iceLevel(b.ice),capacity:clamp(b.capacity,900,1e6),
  lostPots:clamp(Math.floor(finite(b.lostPots)),0,200),
 })):[];
 for(const b of c.storedBoats){normalizePotLauncher(b,boatById(b.boat));recordHullCasualty(b);}
 c.skills=ranks(c.skills,SKILL_SYSTEMS);c.vesselSkills=ranks(c.vesselSkills,SKILL_SYSTEMS);c.parts=ranks(c.parts,PART_SYSTEMS);c.boat=boatById(c.boat).id;c.debt=clamp(finite(c.debt),0,1e9);c.borrowed=clamp(finite(c.borrowed),0,1e9);c.repaid=clamp(finite(c.repaid),0,1e9);c.autoDeploy=!!c.autoDeploy&&!!skillRank(c,'autoDeploy');c.autoHaul=!!c.autoHaul&&!!skillRank(c,'autoHaul');c.intelligentAutoSet=!!c.intelligentAutoSet&&!!skillRank(c,'intelligentAutoSet')&&!!skillRank(c,'autoDeploy');if(c.intelligentAutoSet)c.autoDeploy=false;c.potSpacing=[80,160,220].includes(c.potSpacing)?c.potSpacing:80;c.fishing=c.fishing==='salmon'&&boatById(c.boat).salmon?'salmon':'crab';c.seed=(finite(c.seed,7319281)>>>0)||7319281;c.nextIncident=Math.max(0,finite(c.nextIncident,360));if(c.incidentScheduleVersion!==INCIDENT_SCHEDULE_VERSION){c.nextIncident=c.incidentScheduleVersion===2?c.nextIncident/2:Math.max(270,c.nextIncident)*INCIDENT_INTERVAL_SCALE;c.incidentScheduleVersion=INCIDENT_SCHEDULE_VERSION;}c.fleet=Array.isArray(c.fleet)?c.fleet.filter(b=>b&&typeof b.id==='string'&&['x','y','fuel','hull'].every(k=>Number.isFinite(b[k]))).slice(0,100):[];c.nextFleet=Math.max(1,Math.floor(finite(c.nextFleet,1)));c.fleet=c.fleet.map((b,i)=>{const hull=boatById(b.boat);return {...b,boat:hull.id,name:hull.name,parts:ranks(b.parts,PART_SYSTEMS),skills:ranks(b.skills,SKILL_SYSTEMS),engine:clamp(finite(b.engine),0,3),hold:clamp(finite(b.hold),0,3),gear:clamp(finite(b.gear),0,3),capacity:clamp(finite(b.capacity,hull.capacity),900,1000000),fishing:b.fishing==='salmon'&&hull.salmon?'salmon':'crab',heading:finite(b.heading),fuel:clamp(b.fuel,0,Math.max(10000,hull.tank+750)),hull:clamp(b.hull,0,100),phase:['outbound','deploy','soak','haul','net','netHaul','return','landing','service'].includes(b.phase)?b.phase:'service',timer:Math.max(0,finite(b.timer)),waypoint:clamp(Math.floor(finite(b.waypoint)),0,b.phase==='outbound'?1:2),pots:Array.isArray(b.pots)?b.pots.filter(p=>p&&['id','x','y','setAt'].every(k=>Number.isFinite(p[k]))).slice(0,200):[],cargo:Math.max(0,finite(b.cargo)),salmon:Math.max(0,finite(b.salmon)),expenses:Math.max(0,finite(b.expenses)),earnings:finite(b.earnings),trips:Math.max(0,finite(b.trips)),color:['#70c9df','#cda0ed','#ea859d','#91c97a'][i%4],autoService:!!b.autoService,salePending:!!b.salePending,upgradeRequest:PARTS.some(p=>p.id===b.upgradeRequest?.itemId&&p.rank===((b.parts?.[p.key]||0)+1))?{itemId:b.upgradeRequest.itemId,status:b.upgradeRequest.status==='approved'?'approved':'pending'}:null,nextUpgradeTrip:Math.max(0,finite(b.nextUpgradeTrip,3)),request:b.request&&['cost','fuel','repair','bait'].every(k=>Number.isFinite(b.request[k])&&b.request[k]>=0)?{...b.request,status:b.request.status==='declined'?'declined':'pending'}:null};});if(!['ready','pending','claimed','legacy'].includes(c.firstBoatReward))c.firstBoatReward=c.boat==='nordvind'&&!c.fleet.length&&c.nextFleet===1?'ready':'legacy';restoreCaptainMarket(c);
 for(const boat of c.fleet){recordHullCasualty(boat);normalizePotLauncher(boat,boatById(boat.boat));boat.captain=normalizeCaptain(boat.captain,boat.id);boat.pausedByCompany=!!boat.pausedByCompany;if(!boat.captain){boat.skills={};boat.request=null;boat.autoService=false;}}
 s.career=c;recordHullCasualty(s);normalizePotLauncher(s,boatById(c.boat));s.salmon=clamp(finite(s.salmon),0,1e6);s.nets=Array.isArray(s.nets)?s.nets.filter(n=>n&&['id','x','y','setAt'].every(k=>Number.isFinite(n[k]))).slice(0,1):[];return ensureRareState(s);
}
export function vesselStats(s){
 const c=s.career||{},b=boatById(c.boat),p=c.parts||{},crew=b.crew+(p.quarters||0),v=key=>skillRank(c,key),part=key=>(p[key]||0);
 return {...b,dualDeckCrane:dualCraneInstalled(s,b),sounderMemoryCapacity:SOUNDER_MEMORY_CELLS[part('sounderMemory')],lightRank:part('lights'),highSpeedHaul:!!v('highSpeedHaul'),maxSpeedHauling:!!v('maxSpeedHauling'),intelligentAutoSet:!!v('intelligentAutoSet'),pickupAll:!!v('pickupAll'),crew,capacity:Math.max(s.capacity||0,b.capacity+(s.hold||0)*400+part('hold')*250),potCapacity:isHarborhand(b)?0:b.pots+(s.gear||0)*4+part('racks')*4-(potLauncherActive(s,b)?POT_LAUNCHER_SLOTS:0),tank:b.tank+part('tank')*150,
 top:b.top+(s.engine||0)*1.1+part('engine')*.45,work:1+v('work')*.08+part('crane')*.1+Math.max(0,crew-3)*.035,
 deploy:1+v('deploy')*.1+part('lights')*.05,haul:1+v('haul')*.09+v('sort')*.07+part('winch')*.1,repair:1+v('repair')*.15+part('pumps')*.1,
 fuelUse:Math.max(.35,1-v('fuel')*.04-part('propeller')*.05)*(b.hullStyle==='stormbreaker'?1.26:1),crabYield:1+v('crab')*.06+part('sonar')*.05,salmonYield:1+v('salmon')*.08+part('nets')*.08,
 autoSetRate:1+Math.max(0,v('autoDeploy')-1)*.1,baitRank:v('bait'),
 priceBonus:1+v('price')*.025+part('chiller')*.02,baitCost:Math.round(150*Math.max(.3,1-part('freezer')*.05)),
 protection:b.protection/(Math.max(.25,1-v('hull')*.04-part('hull')*.07)),risk:Math.max(.3,1-v('risk')*.05-part('radio')*.04),steer:(1+v('steer')*.07+part('rudder')*.08)*(isIronline(b)?.72:1),
 netWork:1+v('net')*.1,unload:1+v('unload')*.1+part('landing')*.08,crewShare:.3-v('fleet')*.01,
 serviceCost:Math.max(.4,1-v('service')*.04-part('workshop')*.05),roll:Math.max(.3,1-v('stability')*.05-part('stabilizer')*.07),spacing:[80,160,220].includes(c.potSpacing)?c.potSpacing:80,minSoak:2-(Math.max(1,v('autoHaul'))-1)*.2};
}
const result=(ok,message)=>({ok,message});
export function upgradePrerequisite(career,parts,key,salmon){
 if(key==='sounderMemory'&&!parts.sonar)return 'Install Bottom sounder I first.';
 if(key==='nets'&&!salmon)return 'A salmon-capable hull is required.';
 if(key==='intelligentAutoSet'){
  if(!skillRank(career,'autoDeploy'))return 'Purchase Auto Set I first.';
  if(!parts.sonar)return 'Install a sonar before enabling Intelligent Auto Set.';
 }
 if(key==='pickupAll'&&!skillRank(career,'autoHaul'))return 'Purchase Auto Haul I first.';
 return '';
}
export function buyItem(s,category,id){ensureCareer(s);const item=(category==='skills'?SKILLS:category==='parts'?PARTS:[]).find(x=>x.id===id);if(!item)return result(false,'Unknown item.');if(!shopReady(s))return result(false,'Stop in harbor and finish all work before purchasing.');const owned=category==='skills'?s.career.skills:s.career.parts,current=owned[item.key]||0;if(current!==item.rank-1)return result(false,current>=item.rank?'Already owned.':'Purchase the previous rank first.');const blocked=upgradePrerequisite(s.career,s.career.parts,item.key,vesselStats(s).salmon);if(blocked)return result(false,blocked);if(s.money<item.price)return result(false,'Insufficient funds.');s.money-=item.price;owned[item.key]=item.rank;s.capacity=vesselStats(s).capacity;if(category==='parts'&&item.key==='racks'&&!isHarborhand(vesselStats(s)))s.deck+=4;return result(true,`${item.name} acquired.`);}
export function toggleAutomation(s,key){ensureCareer(s);if(!['autoDeploy','autoHaul','intelligentAutoSet'].includes(key)||!skillRank(s.career,key))return result(false,'Purchase this skill in the harbor shop first.');if(key==='intelligentAutoSet'&&!s.career[key]){const blocked=upgradePrerequisite(s.career,s.career.parts,key);if(blocked)return result(false,blocked);}s.career[key]=!s.career[key];if(key==='intelligentAutoSet'||key==='autoDeploy'&&s.career[key])s.intelligentSetRunout=0;if(key==='intelligentAutoSet'&&s.career[key])s.career.autoDeploy=false;if(key==='autoDeploy'&&s.career[key])s.career.intelligentAutoSet=false;return result(true,`${key==='intelligentAutoSet'?'Intelligent Auto Set':key==='autoDeploy'?'Auto set':'Auto haul'} ${s.career[key]?'enabled':'disabled'}.`);}
export function installedVesselValue(vessel){
 return boatById(vessel.boat).price+PARTS.filter(p=>p.rank<=(vessel.parts?.[p.key]||0)).reduce((total,p)=>total+p.price,0)
  +18000*(vessel.engine||0)+12000*(vessel.hold||0)+8000*(vessel.gear||0)+(vessel.potLauncher?.owned===true?POT_LAUNCHER_PRICE:0);
}
export function tradeValue(s){
 return Math.round(installedVesselValue({...s.career,engine:s.engine,hold:s.hold,gear:s.gear,potLauncher:s.potLauncher})*.65);
}
function vesselSnapshot(s){
 return {boat:s.career.boat,parts:{...s.career.parts},engine:s.engine,hold:s.hold,gear:s.gear,
  capacity:s.capacity,deck:s.deck,potLauncher:readPotLauncher(s.potLauncher),dualDeckCrane:s.dualDeckCrane===true,nextDeploySide:s.nextDeploySide,volkovDeck:volkovPotsOnDeck(s),fuel:s.fuel,hull:s.hull,hullCasualty:hullCondition(s)||undefined,ice:iceLevel(s.ice),lostPots:s.lostPots||0,systemDamage:s.systemDamage,fishing:s.career.fishing};
}
function emptyVessel(s){
 return !s.cargo&&!s.salmon&&!rareCount(s)&&!s.pots.length&&!s.nets.length;
}
function activateVessel(s,vessel,berth){
 delete s.fleetCommand;
 const harbor=nearestQuay(s);
 const position=berth||{...quayPoint(0,-110,harbor),heading:harbor.heading};
 const {boat,parts={},skills={},engine=0,hold=0,gear=0,capacity,deck,nextDeploySide=1,fuel,hull,ice,lostPots=0,systemDamage={}}=vessel;
 Object.assign(s,position,{engine,hold,gear,capacity,deck,potLauncher:readPotLauncher(vessel.potLauncher),secondaryDeckJob:null,dualDeckCrane:vessel.dualDeckCrane===true&&dualCraneCompatible(boatById(boat)),nextDeploySide,volkovDeck:volkovPotsOnDeck(vessel),fuel,hull,hullCasualty:hullCondition(vessel)||undefined,ice:iceLevel(ice),lostPots,systemDamage,buoyStormExposure:0,crabAges:[],crabTankHours:0,
  speed:0,desiredKnots:0,throttle:0,rudder:0,autopilot:null,skipperMission:null,
  intelligentSetRunout:0,moored:berth?{...berth}:null});
 const personal=s.career.vesselSkills;
 for(const [key,rank] of Object.entries(skills))personal[key]=Math.max(personal[key]||0,rank);
 Object.assign(s.career,{boat,parts,requiresDock:true,fishing:vessel.fishing==='salmon'&&boatById(boat).salmon?'salmon':'crab',
  autoDeploy:false,autoHaul:false,intelligentAutoSet:false});
}
export function commissionFleetVessel(s,vessel,offer=null){
 const n=s.career.nextFleet++,hull=boatById(vessel.boat);
 const harbor=nearestQuay(s);
 const berth=harbor===QUAY?{x:270,y:40+(n%3)*20}:quayPoint(0,-160,harbor);
 const b={...vessel,...(volkovPotsOnDeck(vessel)>0?{inventoryTracked:true}:{}),id:`fleet-${n}`,name:hull.name,...berth,heading:0,
  phase:offer===null?'service':'outbound',timer:0,pots:[],cargo:0,salmon:0,expenses:0,earnings:0,trips:0,request:null,
  fishing:vessel.fishing==='salmon'&&hull.salmon?'salmon':'crab',color:['#70c9df','#cda0ed','#ea859d','#91c97a'][n%4]};
 useCaptain(b,offer===false?legacyCaptain(b.id):offer);
 s.career.fleet.push(b);return b;
}
export function buyBoat(s,id,disposition,candidateId){
 ensureCareer(s);
 const b=SHOP_BOATS.find(x=>x.id===id);
 if(!b||!['sell','captain','keep','dispatch'].includes(disposition))return result(false,'Choose an acquisition option.');
 if(!shopReady(s))return result(false,'Dock before buying or switching vessels.');
 if(disposition!=='dispatch'&&s.fleetCommand?.upgradeOrders?.length)return result(false,'Cancel or complete this vessel’s queued upgrades before exchanging it.');
 if(disposition!=='dispatch'&&s.fleetCommand?.upgradeRequest?.status==='approved')return result(false,'Wait for the prepaid upgrade to be installed.');
 if(disposition!=='dispatch'&&!emptyVessel(s))return result(false,'Unload all catch and retrieve all fishing gear before changing vessels.');
 if(disposition!=='dispatch'&&b.id===s.career.boat)return result(false,'This is your current vessel.');
 const hiring=disposition==='captain'||disposition==='dispatch';
 const offer=hiring&&candidateId!==undefined?captainOffer(s,candidateId):false;
 if(hiring&&candidateId!==undefined&&!offer)return result(false,'That captain is no longer available. Choose again.');
 const cost=b.price-(disposition==='sell'?tradeValue(s):0)+(hiring?CAPTAIN_FEE:0);
 if(s.money<cost)return result(false,'Insufficient funds for this exchange.');
 if(hiring&&s.career.fleet.length>=100)return result(false,'Your fleet already has 100 vessels.');
 if(disposition==='keep'&&s.career.storedBoats.length>=100)return result(false,'Your storage already has 100 vessels.');
 const newVessel={boat:b.id,parts:{},engine:0,hold:0,gear:0,capacity:b.capacity,deck:b.pots,fuel:b.tank,hull:100,lostPots:0};
 s.money-=cost;
 if(disposition==='dispatch'){
  commissionFleetVessel(s,newVessel,offer);finishCaptainHire(s,offer);
  return result(true,`${b.name} commissioned with a hired captain.`);
 }
 if(disposition==='captain'){commissionFleetVessel(s,vesselSnapshot(s),offer);finishCaptainHire(s,offer);}
 if(disposition==='keep')s.career.storedBoats.push({...vesselSnapshot(s),id:`stored-${s.career.nextFleet++}`});
 if(s.career.firstBoatReward==='ready')s.career.firstBoatReward='pending';
 activateVessel(s,newVessel,null);
 const credit=cost<0?`Trade-in credit added: ${(-cost).toLocaleString('en-US')} kr. `:'';
 return result(true,`${b.name} commissioned. ${credit}Dock before using the harbor shop.`);
}
export function captainAvailable(s,boat){
 return boat.phase==='service'&&inHarbor(boat)&&nearestQuay(s)===nearestQuay(boat)
  &&!boat.salePending&&!boat.cargo&&!boat.salmon&&!boat.pots.length
  &&!rareCount(boat)&&!boat.upgradeOrders?.length&&boat.upgradeRequest?.status!=='approved';
}
export function switchOwnedBoat(s,id){
 ensureCareer(s);
 if(s.fleetCommand?.upgradeOrders?.length)return result(false,'Cancel or complete this vessel’s queued upgrades before exchanging it.');
 if(s.fleetCommand?.upgradeRequest?.status==='approved')return result(false,'Wait for the prepaid upgrade to be installed.');
 if(!shopReady(s)||!s.moored||!emptyVessel(s))return result(false,'Dock, unload all catch and retrieve all fishing gear before switching.');
 const index=s.career.storedBoats.findIndex(b=>b.id===id);
 const captain=index<0?s.career.fleet.find(b=>b.id===id):null;
 if(captain&&!captainAvailable(s,captain))return result(false,'The captain must be idle in this harbor before you take command.');
 const next=s.career.storedBoats[index]||captain;
 if(!next)return result(false,'Unknown stored vessel.');
 const berth=chooseBerth({...s,career:{...s.career,boat:next.boat}},
  [...s.career.fleet.filter(b=>b!==captain),...(s.remotePlayers||[]),
   ...(captain?[{...s,boat:s.career.boat}]:[])]);
 if(!berth)return result(false,'No berth available.');
 const previous={...vesselSnapshot(s),id};
 if(captain){
  s.career.fleet=s.career.fleet.filter(b=>b!==captain);
  // The target's skipper takes over your former vessel rather than leaving the company.
  const replacement=commissionFleetVessel(s,previous,captain.captain?{...captain.captain,skills:captain.skills}:null);
  replacement.phase='service';replacement.inventoryTracked=true;replacement.moored=s.moored;Object.assign(replacement,s.moored);
  replacement.upgradeOrders=(captain.upgradeOrders||[]).filter(order=>order.startsWith('skill-'));
 }else s.career.storedBoats[index]=previous;
 const equipped=captain?vesselStats({...captain,career:{...s.career,boat:captain.boat,parts:captain.parts}}):null;
 activateVessel(s,equipped?{...next,skills:undefined,deck:next.inventoryTracked?next.deck:Math.max(0,equipped.potCapacity-(next.lostPots||0))}:next,berth);
 return result(true,`Now aboard ${boatById(next.boat).name}.`);
}
export function creditLimit(s){return Math.min(2000000,Math.max(50000,Math.round(boatById(s.career?.boat).price*.5)));}
export function takeLoan(s,amount){ensureCareer(s);if(!Number.isFinite(amount)||amount<1000||Math.round(amount*1.1)>creditLimit(s)-s.career.debt)return result(false,'Loan exceeds available credit (including existing debt).');s.money+=amount;s.career.debt+=Math.round(amount*1.1);s.career.borrowed+=amount;return result(true,`Loan ${Math.round(amount).toLocaleString('en-US')} kr received. Fixed 10% fee; 15% of landings repays debt.`);}
export function settleLanding(s,gross){if(!s.career)ensureCareer(s);gross=Math.max(0,finite(gross));const repaid=Math.min(s.career.debt,gross*.15);s.career.debt-=repaid;s.career.repaid+=repaid;s.money+=gross-repaid;return {gross,repaid,net:gross-repaid};}
