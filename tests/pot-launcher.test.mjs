import test from 'node:test';
import assert from 'node:assert/strict';
import {BOATS,STARTER} from '../catalog.mjs';
import {commissionFleetVessel,buyBoat,switchOwnedBoat,tradeValue,vesselStats} from '../career.mjs';
import {takeFleetCommand,tickFleet} from '../fleet.mjs';
import {BERTH} from '../harbor.mjs';
import {EQUIPMENT,equipmentStatus,useEquipmentPurchase} from '../equipment.mjs';
import {restoreSeason,seasonJSON} from '../saves.mjs';
import {createGame,handlePot,releasePoint,step,tickAutomation,conditions} from '../simulation.mjs';
import {potLauncherActive,potLauncherCompatible,potLauncherSide,potLauncherForSet} from '../pot-launcher.mjs';

import {grantVolkovPot} from '../volkov-pots.mjs';
import {crabHotspot,groundsAt} from '../fishing-grounds.mjs';

const item='pot-launcher',hook=s=>equipmentStatus(s,item);
function captain({boat=STARTER,moored=true}={}){
 const s=createGame();s.career.boat=boat.id;s.career.nextIncident=1e9;
 Object.assign(s,BERTH,{money:200000000,deck:boat.pots,capacity:boat.capacity,
  paused:false,weatherOverride:'calm',...(moored&&{moored:{...BERTH}})});
 return s;
}
function depart(s){Object.assign(s,{moored:null,paused:false,x:1000,y:500,heading:0,speed:0,desiredKnots:0});return s;}
function tickJob(s){let i=0;while(s.deckJob&&i++<1200)step(s,.1,()=>1);assert(i<1200);}
test('all hulls have deterministic availability, including specific incompatible machines',()=>{
 const conflicts=['longwake','harborhand','ironline','deepwell','splitbow','nightglass'];
 for(const boat of [STARTER,...BOATS]){
  const can=boat.pots>3&&!conflicts.includes(boat.hullStyle);
  const s=captain({boat});
  assert.equal(potLauncherCompatible(boat),can,boat.name);
  assert.equal(hook(s).compatible,can,boat.name);
  if(!can){
   const cash=s.money;assert(!useEquipmentPurchase(s,item).ok,boat.name);
   assert.equal(s.money,cash);assert(!potLauncherActive(s,vesselStats(s)));
  }
 }
 assert.equal(potLauncherSide({hauler:'port'}),-1);
 assert.equal(potLauncherSide({hauler:'both'}),1);
});
test('buy, unmount and remount at secured Dutch Harbor without losing paid or special pots',()=>{
 const s=captain();s.volkovDeck=7;
 assert.equal(EQUIPMENT.find(i=>i.id===item).price,50000000);
 assert(useEquipmentPurchase(s,item).ok);
 assert.equal(s.money,150000000);assert.equal(s.deck,5);assert.equal(s.volkovDeck,5);
 assert.equal(s.potLauncher.stored,3);assert.equal(s.potLauncher.storedVolkov,2);
 assert.equal(vesselStats(s).potCapacity,5);
 assert(useEquipmentPurchase(s,item).ok);assert.equal(s.deck,8);assert.equal(s.volkovDeck,7);
 assert.deepEqual([hook(s).owned,hook(s).equipped],[true,false]);
 assert(useEquipmentPurchase(s,item).ok);assert.equal(s.money,150000000);
 const saleValue=tradeValue(s);assert(saleValue>30000000);
 assert(!useEquipmentPurchase(captain({moored:false}),item).ok);
 s.pots=[{id:1,x:-10000,y:8000,setAt:1}];
 assert(!useEquipmentPurchase(s,item).ok);assert.equal(s.deck,5);assert.equal(s.pots.length,1);
});
test('launcher accelerates set by about 2x, preserves actual drop and leaves haul duration untouched',()=>{
 const base=depart(captain()),s=captain();
 assert(useEquipmentPurchase(s,item).ok);depart(s);
 handlePot(s);handlePot(base);
 assert(s.deckJob.launcher);assert(!base.deckJob.launcher);
 assert(s.deckJob.duration/base.deckJob.duration<=.52);
 const at=releasePoint(s);
 assert.deepEqual(releasePoint(base),at);
 tickJob(s);tickJob(base);assert.equal(s.pots.length,1);assert.equal(s.deck,4);assert(s.pots[0].setAt<base.pots[0].setAt);
 assert(!s.craneReturn);assert(Math.hypot(s.pots[0].x-at.x,s.pots[0].y-at.y)<5);
 for(const b of [s,base]){b.hour+=5;b.pots[0]={...b.pots[0],x:b.x+1,y:b.y+25};handlePot(b,b.pots[0].id,{lineRandom:()=>1});assert.equal(b.deckJob.kind,'haul');assert(!b.deckJob.launcher);}
 assert.equal(s.deckJob.duration,base.deckJob.duration);
});
test('in-flight launcher save roundtrip and legacy saves maintain the same physical capacity',()=>{
 let s=captain();
 assert(!restoreSeason(JSON.parse(seasonJSON(s))).potLauncher);
 assert(useEquipmentPurchase(s,item).ok);depart(s);handlePot(s);
 step(s,1);s=restoreSeason(JSON.parse(seasonJSON(s)));
 assert(s.potLauncher.mounted);assert(s.deckJob.launcher);assert.equal(s.deck,4);
 s.paused=false;s.weatherOverride='calm';tickJob(s);
 assert.equal(s.pots.length,1);assert.equal(s.deck+s.pots.length+s.potLauncher.stored,8);
});
test('ownership, stowed stock and compatible fit stay on a physical hull through broker and fleet transfers',()=>{
 let s=captain();assert(useEquipmentPurchase(s,item).ok);
 assert(buyBoat(s,'boat-1-1','keep').ok);
 assert(!hook(s).owned);assert.equal(s.deck,12);
 const ownId=s.career.storedBoats[0].id;
 s=restoreSeason(JSON.parse(seasonJSON(s)));
 Object.assign(s,BERTH,{moored:{...BERTH}});
 assert(switchOwnedBoat(s,ownId).ok);
 assert(hook(s).owned&&hook(s).equipped);assert.equal(s.deck,5);
 const twin=commissionFleetVessel(s,{boat:'nordvind',parts:{},capacity:900,deck:8,fuel:500,hull:100},false);
 assert(takeFleetCommand(s,twin.id).ok);
 assert(!hook(s).owned);assert.equal(s.deck,8);
 const fitted=s.career.fleet.find(b=>b.potLauncher?.mounted);
 assert(fitted);assert.equal(fitted.deck+fitted.potLauncher.stored,8);
 assert(takeFleetCommand(s,fitted.id).ok);assert(hook(s).equipped);assert.equal(s.deck,5);
});

test('Auto Set and crawler still work; a blocked release returns the reserved pot and bait',()=>{
 const s=captain();assert(useEquipmentPurchase(s,item).ok);
 s.equipment={crawler:true,pot:'crawler',sensor:true};
 s.career.skills.autoDeploy=1;s.career.autoDeploy=true;
 depart(s);s.speed=2;s.hour=24;
 const activeGround=crabHotspot(groundsAt(s.hour)[0],5,s.hour);
 Object.assign(s,{x:activeGround.x+1050*Math.cos(1.212),y:activeGround.y+1050*Math.sin(1.212)});
 tickAutomation(s);assert(s.deckJob.launcher);assert.equal(s.deckJob.potModel,'crawler');
 tickJob(s);assert(s.pots[0].crawler&&s.pots[0].fillSensor);
 const b=captain();assert(useEquipmentPurchase(b,item).ok);depart(b);b.volkovDeck=b.deck;
 const cash=b.money;handlePot(b);assert(b.deckJob.launcher&&b.deckJob.volkov);
 const job=b.deckJob,at=releasePoint(b);
 b.pots.push({id:28,x:at.x,y:at.y,setAt:b.hour});
 job.elapsed=job.duration*.9;step(b,.1,()=>1);
 assert.equal(b.deckJob,null);assert.equal(b.money,cash);assert.equal(b.deck,5);assert.equal(b.volkovDeck,5);
 assert.equal(b.pots.length,1);assert.match(b.message,/clear water and spacing/);
});
test('fleet still uses the fitted hull’s reduced inventory, accelerated set and real release side',()=>{
 const s=captain();assert(useEquipmentPurchase(s,item).ok);
 const base=depart(captain()),ground=groundsAt(base.hour)[0],target=crabHotspot(ground,5,base.hour),w=conditions(base);
 const b=commissionFleetVessel(base,{boat:s.career.boat,parts:{},capacity:s.capacity,deck:s.deck,potLauncher:s.potLauncher,
  fuel:500,hull:100,inventoryTracked:true},false);
 Object.assign(b,target,{started:true,groundTarget:target,groundId:ground.id,phase:'deploy',timer:0});
 let saw=false;
 for(let i=0;i<80&&b.pots.length<1;i++){
  tickFleet(base,.1,w);if(b.fleetDeployJob?.launcher){saw=true;assert.equal(b.fleetDeployJob.side,1);}
 }
 assert(saw);assert.equal(b.pots.length,1);assert.equal(b.deck+b.pots.length+b.potLauncher.stored,8);
 assert(Math.hypot(b.x-b.pots[0].x,b.y-b.pots[0].y)>4);
});
test('storage occupies the same save inventory budget as physical pots',()=>{
 const s=captain();s.deck=200;
 assert(useEquipmentPurchase(s,item).ok);assert.equal(s.deck,197);assert.equal(grantVolkovPot(s),0);
 assert(useEquipmentPurchase(s,item).ok);assert.equal(s.deck,200);
});

test('the Dual Deck Crane and launcher never stack; removing the launcher preserves stored stock',()=>{
 const s=captain();s.dualDeckCrane=true;
 assert(!useEquipmentPurchase(s,item).ok);
 assert.equal(s.money,200000000);assert.equal(s.deck,8);
 s.dualDeckCrane=false;assert(useEquipmentPurchase(s,item).ok);
 s.dualDeckCrane=true;
 assert(!potLauncherForSet(s,vesselStats(s)));
 assert(useEquipmentPurchase(s,item).ok);assert.equal(s.deck,8);assert(hook(s).owned&&!hook(s).equipped);
 assert(!useEquipmentPurchase(s,item).ok);assert.equal(s.money,150000000);
});

test('Full Circle fits and sets astern after reloading, then hauls with its rotary crane on either side',()=>{
 const boat=BOATS.find(b=>b.hullStyle==='fullcircle'),s=captain({boat});
 assert(useEquipmentPurchase(s,item).ok);
 assert.equal(s.deck,boat.pots-3);
 depart(s);s.heading=Math.PI/2;
 const at=releasePoint(s);
 assert.ok(Math.abs(at.x-s.x)<1e-8&&at.y<s.y-boat.length/2);
 handlePot(s);assert(s.deckJob.launcher);
 const resumed=restoreSeason(JSON.parse(seasonJSON(s)));
 assert(resumed.deckJob.launcher);assert.deepEqual(releasePoint(resumed),at);
 resumed.paused=false;resumed.weatherOverride='calm';tickJob(resumed);
 assert.equal(resumed.pots.length,1);
 assert.ok(Math.hypot(resumed.pots[0].x-at.x,resumed.pots[0].y-at.y)<5);
 assert.equal(resumed.deck+resumed.pots.length+resumed.potLauncher.stored,boat.pots);
 for(const side of [-1,1]){
  const h=depart(captain({boat}));h.potLauncher={owned:true,mounted:true,stored:3};
  h.pots=[{id:1,x:h.x+1,y:h.y+side*25,setAt:0}];h.hour+=5;
  handlePot(h,1,{lineRandom:()=>1});
  assert.equal(h.deckJob?.kind,'haul');assert.equal(h.deckJob.side,side);assert(!h.deckJob.launcher);
 }
});
