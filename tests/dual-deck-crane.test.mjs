import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,handlePot,step,startDualCraneSet,dualCraneSetBlock,beginTow} from '../simulation.mjs';
import {useEquipmentPurchase,equipmentStatus} from '../equipment.mjs';
import {restoreSeason,seasonJSON} from '../saves.mjs';
import {vesselStats,buyBoat,switchOwnedBoat} from '../career.mjs';
import {QUAY,berthsAt,restoreBerth} from '../harbor.mjs';

const PRICE=150000000, X=-32000,Y=-44000;
const moor=s=>{
 const berth=restoreBerth(berthsAt(QUAY)[0],s.career.boat);
 return Object.assign(s,berth,{moored:berth,speed:0,paused:false});
};
function supported({installed=true,side=1}={}){
 const s=createGame();s.career.boat='boat-3-1';
 const stats=vesselStats(s);
 Object.assign(s,{x:X,y:Y,heading:0,paused:false,speed:1.55,desiredKnots:3,hour:15,
  weatherOverride:'calm',money:PRICE*2,dualDeckCrane:installed,deck:stats.potCapacity-1,capacity:stats.capacity,
  fuel:stats.tank,pots:[{id:1,x:X,y:Y+32*side,setAt:7}],nextPot:2});
 s.career.nextIncident=1e9;
 return s;
}
const calm=()=>1;
const advance=(s,seconds,random=calm)=>{for(let i=0;i<Math.round(seconds*10);i++)step(s,.1,random);};
const begin=s=>{handlePot(s,1,{lineRandom:()=>.9});assert.equal(s.deckJob?.kind,'haul');assert.equal(startDualCraneSet(s),true);};

test('Dual Deck Crane costs $15M and follows the exact fitted owned hull through swaps',()=>{
 const s=moor(supported({installed:false}));s.pots=[];s.deck=vesselStats(s).potCapacity;
 const here=s.money;
 assert.equal(useEquipmentPurchase(s,'dual-deck-crane').ok,true);
 assert.equal(s.money,here-PRICE);assert.equal(vesselStats(s).dualDeckCrane,true);
 assert.equal(equipmentStatus(s,'dual-deck-crane').owned,true);
 assert.equal(useEquipmentPurchase(s,'dual-deck-crane').ok,false);
 assert.equal(s.money,here-PRICE);
 assert.equal(buyBoat(s,'boat-3-2','keep').ok,true);
 assert.equal(vesselStats(s).dualDeckCrane,false);
 moor(s);
 assert.equal(switchOwnedBoat(s,s.career.storedBoats[0].id).ok,true);
 assert.equal(vesselStats(s).dualDeckCrane,true);
});

test('rejects starter, Longwake, at-sea installs and mounted launcher; no charge on failure',()=>{
 for(const id of ['nordvind','boat-26-1','boat-23-1']){
  const s=supported({installed:false});s.career.boat=id;moor(s);
  assert(!useEquipmentPurchase(s,'dual-deck-crane').ok);assert.equal(s.money,PRICE*2);
 }
 let s=supported({installed:false});
 assert(!useEquipmentPurchase(s,'dual-deck-crane').ok);
 moor(s);s.potLauncher={owned:true,mounted:true};
 assert(!useEquipmentPurchase(s,'dual-deck-crane').ok);assert.equal(s.money,PRICE*2);
 s.dualDeckCrane=true;assert.equal(vesselStats(s).dualDeckCrane,false);
});

test('two operations overlap on opposite sides, each owned pot accounted for once',()=>{
 for(const side of [-1,1]){
  const s=supported({side}),deck=s.deck,money=s.money;
  begin(s);const haul=s.deckJob,job=s.secondaryDeckJob;
  assert.equal(haul.side,side);assert.equal(job.side,-side);assert.equal(job.dualLane,true);
  assert.equal(s.deck,deck-1);assert.equal(startDualCraneSet(s),false);
  advance(s,8);
  assert.equal(s.deckJob,haul);
  assert.equal(s.secondaryDeckJob??null,null);
  assert.equal(s.pots.length,2);
  assert.equal(Math.sign(s.pots.find(p=>p.id!==1).y-Y),-side);
  advance(s,26);
  assert.equal(s.pots.length,1);assert.notEqual(s.pots[0].id,1);
  assert.equal(s.deck,deck);assert.equal(s.money,money-vesselStats(s).baitCost);
 }
});

test('stops safely before release when the sea turns rough or a crane incident interrupts',()=>{
 for(const cause of ['weather','crane']){
  const s=supported(),deck=s.deck,money=s.money;
  begin(s);advance(s,2);
  if(cause==='weather')s.realWeather={value:{wind:48,waves:6,temperature:4,rain:0,fog:0,front:1}},s.weatherOverride=null;
  else s.incident={remaining:150,system:'crane',cost:500};
  advance(s,.2);
  assert.equal(s.secondaryDeckJob??null,null);
  assert.equal(s.deck,deck);assert.equal(s.money,money);assert.equal(s.pots.length,1);
 }
});

test('mid-operation reload resumes with one reservation, and late presses are disallowed',()=>{
 const s=supported(),deck=s.deck,money=s.money;
 begin(s);advance(s,3);
 const loaded=restoreSeason(JSON.parse(seasonJSON(s)));
 assert(loaded.secondaryDeckJob?.elapsed>0);assert.equal(loaded.deck,deck-1);
 assert.equal(loaded.money,money-vesselStats(loaded).baitCost);
 loaded.paused=false;loaded.weatherOverride='calm';Object.assign(loaded,{speed:1.55,desiredKnots:3});
 advance(loaded,8);assert.equal(loaded.pots.length,2);
 advance(loaded,20);assert.equal(loaded.pots.length,1);assert.equal(loaded.deck,deck);
 const next=supported();handlePot(next,1,{lineRandom:()=>.9});
 next.deckJob.elapsed=next.deckJob.duration-1;
 assert.match(dualCraneSetBlock(next),/haul time/i);
 assert.equal(startDualCraneSet(next),false);
});

test('tow refunds a pot before release, but keeps exactly one already released pot afloat',()=>{
 for(const release of [false,true]){
  const s=supported(),deck=s.deck,money=s.money;
  begin(s);
  if(release){
   for(let i=0;i<100&&!s.secondaryDeckJob.released;i++)step(s,.1,calm);
   assert(s.secondaryDeckJob.released);assert.equal(s.pots.length,1);
  }else advance(s,1);
  s.tow={phase:'planning'};assert(beginTow(s,[{x:s.x+100,y:s.y}]));
  const fee=s.tow.fee;
  assert.equal(s.deck,deck-(release?1:0));
  assert.equal(s.money,money-fee-(release?vesselStats(s).baitCost:0));
  assert.equal(s.pots.length,release?2:1);
  assert.equal(beginTow(s,[{x:s.x+100,y:s.y}]),false);
  assert.equal(s.pots.length,release?2:1);
 }
});

test('legacy pot-number normalization preserves both lanes’ link to the same primary pot',()=>{
 const s=supported();begin(s);
 const raw=JSON.parse(seasonJSON(s));raw.pots[0].id=901;raw.deckJob.potId=901;raw.secondaryDeckJob.haulPot=901;
 const loaded=restoreSeason(raw);
 assert.equal(loaded.deckJob.potId,1);
 assert.equal(loaded.secondaryDeckJob.haulPot,1);
});
