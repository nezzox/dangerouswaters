import test from 'node:test';
import assert from 'node:assert/strict';
import {BUOY_STYLES,EQUIPMENT,equipmentStatus,useEquipmentPurchase} from '../equipment.mjs';
import {createGame,handlePot,predictedPotCatch,step} from '../simulation.mjs';
import {restoreSeason,seasonJSON} from '../saves.mjs';
import {potCapacity,potCatchAt,potSoakStage} from '../pot-soak.mjs';

const at={x:-32000,y:-44000,setAt:12,legacyAbundance:1};
test('profiles trade faster soak for capacity; the deep basket fishes longer',()=>{
 const quick={...at,potModel:'quickfill'},deep={...at,potModel:'deepbasket'};
 assert.equal(potCapacity(at),90);assert.equal(potCapacity(quick),75);assert.equal(potCapacity(deep),135);
 assert(potCatchAt(quick,18)>potCatchAt(at,18));
 assert(potCatchAt(deep,18)<potCatchAt(at,18));
 assert(potCatchAt(deep,78)>potCatchAt(at,78));
 assert.equal(potCatchAt(deep,82),135);
 assert.equal(potCatchAt(quick,78),75);
 assert.equal(potCapacity({...deep,volkov:true}),200);
 assert.equal(potCatchAt({...deep,volkov:true},78),potCatchAt({...at,volkov:true},78));
 assert.notEqual(potSoakStage(40,deep),'No bait left in pot');
});
test('Equipment purchase gates, charges the retail-equivalent repellent price and survives reload',()=>{
 const s=createGame();
 const price=EQUIPMENT.find(i=>i.id==='repellent').price;
 assert.equal(price,20000000);
 assert(!useEquipmentPurchase(s,'repellent').ok);
 s.money=price+1000000;
 assert(useEquipmentPurchase(s,'repellent').ok);
 assert.equal(s.money,1000000);
 assert(useEquipmentPurchase(s,'quickfill').ok);
 assert(useEquipmentPurchase(s,'fill-sensor').ok);
 const left=s.money;
 assert(!useEquipmentPurchase(s,'fill-sensor').ok);
 assert.equal(s.money,left);
 assert(useEquipmentPurchase(s,'standard').ok);
 assert.equal(s.money,left);
 const loaded=restoreSeason(JSON.parse(seasonJSON(s)));
 assert.deepEqual(equipmentStatus(loaded,'repellent'),{owned:true,equipped:false,count:1});
 assert(equipmentStatus(loaded,'standard').equipped&&equipmentStatus(loaded,'fill-sensor').owned);
 Object.assign(loaded,at);
 assert(!useEquipmentPurchase(loaded,'deepbasket').ok);
 assert.equal(loaded.money,left);
});
test('pot and sensor are installed on deployment, not retrospectively, and haul matches the sensor estimate',()=>{
 const s=createGame();s.money=1000000;
 assert(useEquipmentPurchase(s,'quickfill').ok);assert(useEquipmentPurchase(s,'fill-sensor').ok);
 Object.assign(s,{...at,heading:0,paused:false,hour:15,weatherOverride:'calm',desiredKnots:4,speed:4/1.94384});
 s.career.nextIncident=1e9;
 s.pots=[{...at,x:at.x+1000,id:1}];
 handlePot(s);
 assert.equal(s.pots[0].fillSensor,undefined);
 assert.equal(s.deckJob.potModel,'quickfill');
 const saved=restoreSeason(JSON.parse(seasonJSON(s)));
 assert.equal(saved.deckJob.fillSensor,true);
 for(let i=0;i<800&&s.deckJob;i++)step(s,.1,()=>1);
 const p=s.pots.find(p=>p.id!==1);
 assert.equal(p.potModel,'quickfill');assert.equal(p.fillSensor,true);
 Object.assign(s,{x:p.x,y:p.y-27,speed:0,desiredKnots:0,hour:21});
 const kg=predictedPotCatch(s,p);
 handlePot(s,p.id,{lineRandom:()=>.9});
 assert.equal(s.deckJob.catchKg,kg);
});

test('twenty independent buoy styles cost $500k, only affect future sets and never change catch',()=>{
 const s=createGame();s.money=12000000;
 assert.equal(BUOY_STYLES.length,20);
 assert(BUOY_STYLES.every(b=>b.price===5000000));
 assert.equal(new Set(BUOY_STYLES.map(b=>b.id)).size,20);
 const a=BUOY_STYLES[0].id,b=BUOY_STYLES.at(-1).id;
 assert(useEquipmentPurchase(s,a).ok);
 assert(useEquipmentPurchase(s,b).ok);
 assert(equipmentStatus(s,b).equipped);
 const left=s.money;
 assert(useEquipmentPurchase(s,a).ok);
 assert.equal(s.money,left);
 const loaded=restoreSeason(JSON.parse(seasonJSON(s)));
 assert(equipmentStatus(loaded,a).equipped);
 assert.equal(potCatchAt({...at,buoyStyle:a},23),potCatchAt(at,23));
});

test('all twenty buoy options have different render payloads and finite lamp geometry',async()=>{
 const {buoyMesh,buoyLampOn}=await import('../buoy-style-mesh.mjs');
 const signatures=new Set();
 for(const style of BUOY_STYLES){
  const {body,beacon}=buoyMesh(style);
  assert(body.length>500&&beacon.length>100);
  assert.equal(body.length%33,0);assert.equal(beacon.length%33,0);
  assert(body.every(Number.isFinite)&&beacon.every(Number.isFinite));
  signatures.add(Array.from(body).join(','));
  assert(buoyLampOn(style,0));
 }
 assert.equal(signatures.size,20);
});

test('repellent halves only new catch while active and expired periods still count after reload',()=>{
 const base={...at,repellent:[[18,26]]};
 const pre=potCatchAt(at,18),full=potCatchAt(at,26),affected=potCatchAt(base,26);
 assert.equal(potCatchAt(base,18),pre);
 assert(Math.abs(affected-(pre+(full-pre)/2))<=1);
 assert(potCatchAt(base,28)>affected);
 const s=createGame();s.pots=[{...base,id:1}];
 const loaded=restoreSeason(JSON.parse(seasonJSON(s)));
 assert.deepEqual(loaded.pots[0].repellent,[[18,26]]);
 assert.equal(potCatchAt(loaded.pots[0],26),affected);
});

test('purchased Crawler Pot moves after deployment, survives a pause, and starts filling only when it settles',async()=>{
 const {crabGroundAt,crabHotspots,groundsAt}=await import('../fishing-grounds.mjs');
 const s=createGame();s.money=1001000000;
 assert.equal(EQUIPMENT.find(i=>i.id==='crawler').price,1000000000);
 assert(useEquipmentPurchase(s,'crawler').ok);
 assert(useEquipmentPurchase(s,'fill-sensor').ok);
 const hour=24,core=crabHotspots(groundsAt(hour)[0],hour)[0];
 Object.assign(s,{hour,x:core.x+1050*Math.cos(1.212),y:core.y+1050*Math.sin(1.212),heading:0,paused:false,weatherOverride:'calm'});
 s.career.nextIncident=1e9;
 handlePot(s);
 for(let i=0;i<800&&s.deckJob;i++)step(s,.1,()=>1);
 const first=s.pots[0],route=first.crawler;
 assert(route);
 assert.equal(predictedPotCatch(s,first),0);
 const start={x:first.x,y:first.y};
 step(s,.5,()=>1);
 assert(Math.hypot(first.x-start.x,first.y-start.y)>0);
 const resumed=restoreSeason(JSON.parse(seasonJSON(s))),p=resumed.pots[0],prev={x:p.x,y:p.y};
 assert.deepEqual(p.crawler,route);
 step(resumed,1,()=>1);
 assert.deepEqual({x:p.x,y:p.y},prev);
 Object.assign(resumed,{paused:false,weatherOverride:'calm'});
 for(let i=0;i<350&&p.crawler;i++)step(resumed,1,()=>1);
 assert.equal(p.crawler,undefined);
 assert.deepEqual({x:p.x,y:p.y},route.target);
 assert.equal(crabGroundAt(p,route.hour).id,route.zone);
 assert.equal(p.setAt,resumed.hour);
 assert.equal(predictedPotCatch(resumed,p),0);
 resumed.hour+=4;
 assert(predictedPotCatch(resumed,p)>0);
});
