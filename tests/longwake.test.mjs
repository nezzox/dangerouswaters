import {test} from 'node:test';
import assert from 'node:assert/strict';
import {boatById} from '../catalog.mjs';
import {createGame,startLongwakeSet,startLongwakeHaul,cancelLongwake,step,tickAutomation,releasePoint,setRudder,longwakeSpeedLimit} from '../simulation.mjs';
import {restoreSeason,seasonJSON} from '../saves.mjs';
import {longwakeGroups,longwakeEndpointIds,LONGWAKE_SPACING} from '../longwake.mjs';
import {groundsAt,crabHotspot} from '../fishing-grounds.mjs';
import {intelligentSetSignal} from '../sonar-signal.mjs';
import {sounderCellKey} from '../fishing-log.mjs';
import {deckWorkPose,longwakeFeedPose} from '../deck-work.mjs';
import {startWaypointTravel} from '../time-to-waypoint.mjs';

const ship=boatById('boat-26-1');
const sea=()=>{
 const s=Object.assign(createGame(),{x:4300,y:-5500,hour:50,heading:0,paused:false,speed:2,desiredKnots:4,deck:18,money:1e6,weatherOverride:'calm'});
 s.career.boat=ship.id;s.career.nextIncident=1e9;s.career.seed=7;return s;
};
const run=(s,end,n=18000)=>{for(let i=0;i<n&&!end(s);i++)step(s,.1,()=>1);assert(end(s),s.message);};
const reload=s=>Object.assign(restoreSeason(JSON.parse(seasonJSON(s))),{paused:false,desiredKnots:4,weatherOverride:'calm',speed:2});

test('Longwake lays one paid string with individually spaced real pots and two marked ends',()=>{
 let s=sea(),cash=s.money;
 assert.equal(ship.hullStyle,'longwake');
 assert(startLongwakeSet(s,4));
 run(s,()=>!!s.deckJob);
 s=reload(s);
 run(s,()=>!s.longwakeWork&&!s.deckJob);
 assert.equal(s.deck,14);assert.equal(s.money,cash-600);
 const [row]=longwakeGroups(s.pots);
 assert.equal(row.length,4);assert.equal(longwakeEndpointIds(s.pots).size,2);
 for(let i=1;i<row.length;i++){
  assert.equal(row[i].longwake.order,i);
  assert(row[i].x-row[i-1].x>=LONGWAKE_SPACING-1);
  assert(Math.abs(row[i].y-row[i-1].y)<4);
 }
 const restored=reload(s);
 assert.deepEqual(restored.pots.map(p=>p.longwake),s.pots.map(p=>p.longwake));
});
test('Longwake can recover from either end in order, even after reloading mid-haul',()=>{
 for(const reverse of [false,true]){
  let s=sea();s.deck=14;
  s.pots=Array.from({length:4},(_,i)=>({id:i+1,setAt:2,x:4300+i*55,y:-5500,legacyAbundance:1,longwake:{id:5,order:i}}));
  s.x=reverse?4445:4320;s.heading=reverse?Math.PI:0;
  assert(startLongwakeHaul(s));
  run(s,()=>!!s.deckJob);
  s=reload(s);s.heading=reverse?Math.PI:0;
  const order=[];let last=null;
  for(let i=0;i<18000&&(s.longwakeWork||s.deckJob);i++){
   const j=s.deckJob;
   if(j&&j!==last){last=j;order.push(j.potId);}
   step(s,.1,()=>1);
  }
  assert.deepEqual(order,reverse?[4,3,2,1]:[1,2,3,4]);
  assert.equal(s.deck,18);assert.equal(s.pots.length,0);assert(s.cargo>0);
 }
});
test('cancelling a Longwake line preserves the already paid pot and does not reserve another',()=>{
 const s=sea();assert(startLongwakeSet(s,12));run(s,()=>!!s.deckJob);
 assert(cancelLongwake(s));run(s,()=>!s.deckJob);
 assert.equal(s.pots.length,1);assert.equal(s.deck,17);
 assert.equal(longwakeEndpointIds(s.pots).size,1);
});

const smartSea=()=>{
 const s=sea(),g=crabHotspot(groundsAt(s.hour)[0],5,s.hour);
 Object.assign(s,{x:g.x,y:g.y});
 Object.assign(s.career,{skills:{autoDeploy:1,intelligentAutoSet:1},parts:{sonar:5},intelligentAutoSet:true});
 return s;
};

test('intelligent Longwake waits on weak readings without buying bait, then sets a connected line over dark ground',()=>{
 let s=smartSea();s.x+=5500;const home=s.x-5500,cash=s.money;
 assert(!intelligentSetSignal(s,releasePoint(s)));
 assert(startLongwakeSet(s,3));
 for(let i=0;i<30;i++)step(s,.1,()=>1);
 assert.equal(s.deckJob,null);
 assert.equal(s.money,cash);assert.equal(s.deck,18);
 s=reload(s);assert.equal(s.longwakeWork.intelligent,true);
 s.x=home;assert(intelligentSetSignal(s,releasePoint(s)));
 run(s,()=>!s.longwakeWork&&!s.deckJob);
 const [row]=longwakeGroups(s.pots);
 assert.equal(row.length,3);assert.equal(s.money,cash-450);
 assert(row.every(p=>intelligentSetSignal({...s,hour:p.setAt,worldHour:p.groundSetAt},p)));
});

test('intelligent Longwake rechecks the exact release and refunds a held pot on a light sonar cell',()=>{
 const s=smartSea(),cash=s.money;
 assert(startLongwakeSet(s,2));tickAutomation(s);
 assert.equal(s.deckJob?.kind,'deploy');
 const point=releasePoint(s);
 s.sounderLog={[sounderCellKey(point)]:{strength:10,band:0,hour:s.hour}};
 s.deckJob.elapsed=s.deckJob.duration*.9;
 step(s,.1,()=>1);
 assert.equal(s.deckJob,null);assert.equal(s.pots.length,0);
 assert.equal(s.money,cash);assert.equal(s.deck,18);
 assert(s.longwakeWork?.intelligent);
});

test('Intelligent Auto Set starts the selected Longwake line automatically and lays the full count through light cells',()=>{
 let s=smartSea();s.career.longwakeCount=4;
 const origin=s.x;s.x+=5500;tickAutomation(s);
 assert(!s.longwakeWork);assert(!s.deckJob);
 s.x=origin;s=reload(s);assert.equal(s.career.longwakeCount,4);
 tickAutomation(s);assert.equal(s.longwakeWork?.count,4);assert(s.longwakeWork?.automatic);
 run(s,()=>s.pots.length===1&&!s.deckJob);
 const first=s.pots[0],cash=s.money;
 for(let dx=25;dx<=220;dx+=12){
  const cell=sounderCellKey({x:first.x+dx,y:first.y});
  (s.sounderLog??={})[cell]={strength:10,band:0,hour:s.hour};
 }
 assert(!intelligentSetSignal(s,{x:first.x+45,y:first.y}));
 run(s,()=>!s.longwakeWork&&!s.deckJob);
 const [row]=longwakeGroups(s.pots);
 assert.equal(row.length,4);assert.equal(s.money,cash-450);
 for(let i=1;i<row.length;i++)assert(Math.abs(Math.hypot(row[i].x-row[i-1].x,row[i].y-row[i-1].y)-45)<2);
});

test('automatically started Longwake lines suspend the route and a manual stop turns off the trigger',()=>{
 const s=smartSea();s.career.longwakeCount=2;
 const route={x:s.x+900,y:s.y+900};s.autopilot=route;
 tickAutomation(s);assert(s.longwakeWork?.automatic);assert.equal(s.autopilot,route);
 step(s,.1,()=>1);assert.equal(s.rudder,0);
 assert(cancelLongwake(s,{user:true}));assert(!s.career.intelligentAutoSet);
 assert.equal(s.autopilot,route);
});

test('an intelligent Longwake keeps working speed without lowering the throttle setting',()=>{
 const s=smartSea();s.desiredKnots=12;
 assert(startLongwakeSet(s,2));
 step(s,.1,()=>1);
 assert(s.autoSetSlowing);
 assert.equal(s.desiredKnots,12);
});

test('one Longwake crane pull loads twelve visible pots; only the roller moves on later drops',()=>{
 const s=sea();assert(startLongwakeSet(s,12));tickAutomation(s);
 const first=s.deckJob;
 assert.equal(first.longwakeFeed,'load');
 assert.equal(longwakeFeedPose(s,ship).pots.length,12);
 assert(longwakeFeedPose(s,ship).crane);
 assert.equal(longwakeFeedPose(s,ship).deck,6);
 run(s,()=>s.pots.length===1&&!s.deckJob);
 assert.equal(longwakeFeedPose(s,ship).pots.length,11);
 assert.equal(longwakeFeedPose(s,ship).crane,null);
 run(s,()=>s.deckJob?.longwakeFeed==='roller');
 assert.equal(deckWorkPose(s.deckJob,s,ship).craneActive,false);
 assert.equal(longwakeFeedPose(s,ship).crane,null);
 run(s,()=>!s.longwakeWork&&!s.deckJob);
 assert.equal(s.pots.length,12);
 const [row]=longwakeGroups(s.pots);
 for(let i=1;i<row.length;i++)assert(Math.abs(Math.hypot(row[i].x-row[i-1].x,row[i].y-row[i-1].y)-45)<2);
 assert.equal(longwakeFeedPose(s,ship),null);
});

test('an intelligent line retains its staged pots after a weak release and a reload',()=>{
 let s=smartSea();assert(startLongwakeSet(s,3));tickAutomation(s);
 s.deckJob.elapsed=s.deckJob.duration*.9;
 s.sounderLog={[sounderCellKey(releasePoint(s))]:{strength:10,band:0,hour:s.hour}};
 step(s,.1,()=>1);assert.equal(s.deckJob,null);
 s=reload(s);assert(s.longwakeWork.staged);
 assert.equal(longwakeFeedPose(s,ship).pots.length,3);
 s.sounderLog={};tickAutomation(s);
 assert.equal(s.deckJob?.longwakeFeed,'roller');
});

test('after hooking either end, Longwake reels in pots far outside the reach ring without sailing along the line',()=>{
 for(const reverse of [false,true]){
  const s=sea();s.deck=6;s.speed=0;s.desiredKnots=0;
  s.pots=Array.from({length:12},(_,i)=>({id:i+1,setAt:2,x:4300+i*45,y:-5500,legacyAbundance:1,longwake:{id:5,order:i}}));
  s.x=reverse?4758:4337;s.heading=reverse?Math.PI:0;
  const from=s.x;
  assert(startLongwakeHaul(s));
  const jobs=[];let last=null;
  for(let i=0;i<20000&&(s.longwakeWork||s.deckJob);i++){
   step(s,.1,()=>1);const j=s.deckJob;
   if(j?.kind==='haul'&&j!==last){last=j;jobs.push([j.potId,j.grapple]);}
  }
  assert.deepEqual(jobs,Array.from({length:12},(_,i)=>[reverse?12-i:i+1,i===0]));
  assert.equal(s.pots.length,0);assert.equal(s.deck,18);
  assert(Math.abs(s.x-from)<15,'boat sailed down the line');
 }
});

test('Longwake locks helm and working-speed cap for both ordinary and intelligent strings',()=>{
 for(const smart of [false,true]){
  const s=smart?smartSea():sea();s.speed=2;s.desiredKnots=12;
  assert(startLongwakeSet(s,3));
  const heading=s.heading,route={x:s.x+800,y:s.y+800};
  s.autopilot=route;
  for(let i=0;i<180;i++){
   setRudder(s,35);
   step(s,.1,()=>1);
   assert.equal(s.heading,heading);
   assert.equal(s.autopilot,route);
   assert(s.speed*1.94384<=4.901);
  }
  assert(cancelLongwake(s));setRudder(s,35);
  assert.equal(s.autopilot,null);assert.equal(s.rudder,1);
 }
});

test('Longwake respects a patched motor even with faster deck work and cannot skip while a line is armed',()=>{
 const s=sea();s.career.skills.maxSpeedHauling=1;
 s.systemDamage={engine:{wear:1,stage:'patched'}};
 assert(startLongwakeSet(s,3));
 assert.equal(longwakeSpeedLimit(s),5);
 s.autopilot={x:s.x+900,y:s.y};
 assert.equal(startWaypointTravel(s),null);
 assert(cancelLongwake(s));
 assert(startWaypointTravel(s));
});
