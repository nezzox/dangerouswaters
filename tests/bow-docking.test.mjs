import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BOATS} from '../catalog.mjs';
import {createGame,dock,step,undock} from '../simulation.mjs';
import {inHarbor,commissionFleetVessel} from '../career.mjs';
import {tickFleet,answerCaptain} from '../fleet.mjs';
import {restoreSeason,seasonJSON} from '../saves.mjs';
import {playerPresence} from '../multiplayer.mjs';
import {PORT_QUAYS,QUAY,berthsAt,quayPoint,chooseBerth,canonicalBerth,restoreBerth,
 buildDockRoute,buildCastOffRoute,dockRouteDuration,dockingPose,vesselIntersectsHarbor} from '../harbor.mjs';

const landing=BOATS.filter(b=>b.bowDock),bowDot=(pose,q)=>-q.ty*Math.cos(pose.heading)+q.tx*Math.sin(pose.heading);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const inClearWater=(route,boat)=>{
 for(let t=0;t<dockRouteDuration(route);t+=.2)assert(!vesselIntersectsHarbor({...dockingPose(route,t),boat}),`${boat} at ${t}`);
 assert(!vesselIntersectsHarbor({...route.at(-1).to,boat}));
};
function newLandingGame(boat,quay=QUAY){
 const s=createGame();
 Object.assign(s,quayPoint(0,-110,quay),{heading:quay.heading,paused:false,fuel:boat.tank,
  capacity:boat.capacity,weatherOverride:'calm',deck:boat.pots,money:300000});
 Object.assign(s.career,{boat:boat.id,nextIncident:1e9});
 return s;
}
function reloaded(s){
 const restored=restoreSeason(JSON.parse(seasonJSON(s)));
 assert(restored);return Object.assign(restored,{paused:false,weatherOverride:'calm'});
}

test('all landing craft fit bow-first in all six slots at both ports and reverse clear before turning',{skip:landing.length===0},()=>{
 assert.equal(landing.length,10);
 for(const boat of landing)for(const quay of PORT_QUAYS){
  const s=newLandingGame(boat,quay),occupied=[];
  for(const slot of berthsAt(quay)){
   const berth=chooseBerth(s,occupied);
   assert(berth,boat.id);
   assert.deepEqual(canonicalBerth(berth,boat.id),slot);
   assert.deepEqual(restoreBerth(berth,boat.id),berth);
   assert(bowDot(berth,quay)>.999);
   assert(inHarbor({...s,...berth,moored:berth}),boat.id);
   const route=buildDockRoute(s,berth);
   assert(route.length>1,boat.id);
   assert(distance(berth,route.at(-1).to)<.001);
   const entry=route.at(-1);
   assert(dockingPose([entry],entry.duration/2).speed>0);
   inClearWater(route,boat.id);
   const departure=buildCastOffRoute({...s,...berth,moored:berth});
   assert.equal(departure.length,3,boat.id);
   assert.equal(departure[1].label,'Backing away from the quay');
   assert(dockingPose([departure[1]],departure[1].duration/2).speed<0);
   assert(bowDot(departure[2].to,quay)<-.999);
   inClearWater(departure,boat.id);
   occupied.push({x:1e6,y:1e6,boat:boat.id,berth});
  }
  assert.equal(chooseBerth(s,occupied),null);
 }
});

test('landing and alongside hulls make the same server claim and respect each other’s reservations',{skip:landing.length===0},()=>{
 const boat=landing.at(-1);
 for(const q of PORT_QUAYS){
  const s=newLandingGame(boat,q),standard={...s,career:{...s.career,boat:'nordvind'}};
  dock(s);dock(standard);
  assert.notDeepEqual(s.deckJob.berth,standard.deckJob.berth);
  assert.deepEqual(playerPresence(s).berth,playerPresence(standard).berth);
  assert.notDeepEqual(chooseBerth(s,[{x:1e6,y:1e6,boat:'nordvind',berth:standard.deckJob.berth}]),s.deckJob.berth);
  assert.notDeepEqual(chooseBerth(standard,[{x:1e6,y:1e6,boat:boat.id,berth:s.deckJob.berth}]),standard.deckJob.berth);
 }
});

test('bow-in player docking, redocking and cast-off survive save reloads without changing slots or paying twice',{skip:landing.length===0},()=>{
 for(const quay of PORT_QUAYS){
  let s=newLandingGame(landing.at(-1),quay),balance=s.money;
  s.cargo=20;dock(s);
  for(let i=0;i<20;i++)step(s,1);
  const desired=s.deckJob.berth;
  s=reloaded(s);
  for(let i=0;i<420&&s.deckJob;i++)step(s,1);
  assert(s.moored);assert(distance(s,desired)<.001);
  assert(bowDot(s,quay)>.999);
  assert.equal(s.cargo,0);assert.equal(s.money,balance+20*65);
  dock(s);s=reloaded(s);
  for(let i=0;i<30&&s.deckJob;i++)step(s,1);
  assert(s.moored);assert(distance(s,desired)<.001);
  assert.equal(s.money,balance+20*65);
  assert(undock(s));step(s,1);s=reloaded(s);
  let reversed=false;
  for(let i=0;i<400&&s.deckJob;i++){
   step(s,1);reversed||=s.speed<-.001;
   assert(!vesselIntersectsHarbor(s));
  }
  assert(reversed);assert(!s.moored);assert(!s.deckJob);
  assert(bowDot(s,quay)<-.999);
 }
});

test('a fleet landing craft moors bow-first before unloading and reverses away when supplied',{skip:landing.length===0},()=>{
 const boat=landing.at(-1);let s=createGame();
 Object.assign(s,{x:420,y:40,money:1e6});
 const b=commissionFleetVessel(s,{boat:boat.id,parts:{},fuel:boat.tank,hull:100,deck:boat.pots,capacity:boat.capacity},false);
 Object.assign(b,{x:180,y:80,heading:Math.PI,phase:'return',started:true,cargo:20});
 for(let i=0;i<420&&b.trips<1;i++){
  tickFleet(s,1,{waves:0});assert(!vesselIntersectsHarbor(b));
  if(!b.moored)assert.equal(b.cargo,20);
 }
 assert.equal(b.trips,1);assert.equal(b.cargo,0);assert(b.moored);assert(bowDot(b,QUAY)>.999);
 tickFleet(s,1,{waves:0});
 s=reloaded(s);
 const restored=s.career.fleet[0];
 assert(restored.moored);assert(bowDot(restored,QUAY)>.999);
 assert(answerCaptain(s,restored.id,true).ok);
 let reversed=false;
 for(let i=0;i<400&&restored.moored;i++){
  tickFleet(s,1,{waves:0});reversed||=restored.speed<-.001;
  assert(!vesselIntersectsHarbor(restored));
 }
 assert(reversed);assert(!restored.moored);
});
