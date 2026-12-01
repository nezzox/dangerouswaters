import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,handlePot,potBearing,releasePoint,step} from '../simulation.mjs';
import {BOATS,boatById} from '../catalog.mjs';
import {buyBoat,vesselStats} from '../career.mjs';
import {fleetStats,tickFleet} from '../fleet.mjs';
import {deckWorkPose} from '../deck-work.mjs';
import {commandCrew,createCrew,stepCrew} from '../crew.mjs';
import {crewStations} from '../crew-stations.mjs';
import {canStand} from '../deck-layout.mjs';
import {lineHaulerMounts,haulerAtWork} from '../line-hauler.mjs';
import {hasDualCranes,deployDuration,potReleasePoint} from '../crane-style.mjs';
import {restoreSeason,seasonJSON} from '../saves.mjs';
import {groundsAt,crabHotspot} from '../fishing-grounds.mjs';

const calm={waves:0};
const twin=boatById('boat-3-1');
const sea=(boat=twin)=>{
 const s=createGame();
 Object.assign(s,{x:800,y:-400,heading:.67,paused:false,weatherOverride:'calm',money:1e7,deck:boat.pots,fuel:boat.tank});
 Object.assign(s.career,{boat:boat.id,nextIncident:1e9});
 return s;
};

test('a twin-crane ship sets in half the time, alternating the actual side and working crane across a save',()=>{
 let s=sea(),stats=vesselStats(s);
 assert(hasDualCranes(stats));
 assert.equal(deployDuration(stats,false)*2,deployDuration({...stats,hauler:'starboard'},false));
 assert.equal(deployDuration(stats,true)*2,deployDuration({...stats,hauler:'starboard'},true));
 for(const side of [1,-1,1]){
  const n=s.pots.length;
  assert.equal(Math.sign(potBearing(s,releasePoint(s)).starboard),side);
  handlePot(s);
  assert.equal(s.deckJob.side,side);
  const mid=deckWorkPose({...s.deckJob,elapsed:s.deckJob.duration*.65},s,stats);
  assert.equal(Math.sign(mid.position[2]),side);
  const stations=crewStations(stats,s.deckJob);
  assert.equal(Math.sign(stations.find(station=>station.task==='crane').target[1]),side);
  assert.equal(stations.filter(station=>station.task==='crane').length,1);
  assert(stations.slice(0,2).every(({target:[x,z]})=>canStand(x,z,s.deck,false,stats)));
  if(side===-1){
   s=restoreSeason(JSON.parse(seasonJSON(s)));
   assert(s.deckJob);
   Object.assign(s,{paused:false,weatherOverride:'calm'});
  }
  for(let i=0;i<80&&s.pots.length===n;i++)step(s,.1,()=>1);
  assert.equal(s.pots.length,n+1);
  assert.equal(Math.sign(potBearing(s,s.pots.at(-1)).starboard),side);
  assert.equal(s.nextDeploySide,-side);
  s.x+=200;
 }
});

test('a held Intelligent Auto Set drop does not skip the next crane or spend bait',()=>{
 const s=sea();
 s.career.skills={autoDeploy:1,intelligentAutoSet:1};
 s.career.intelligentAutoSet=true;
 s.career.parts.sonar=5;
 s.nextDeploySide=-1;
 const money=s.money,deck=s.deck;
 handlePot(s,null,{automatic:true});
 assert.equal(s.deckJob.side,-1);
 s.career.parts.sonar=0; // Signal is gone at the point of release.
 for(let i=0;i<80&&s.deckJob;i++)step(s,.1,()=>1);
 assert.equal(s.deckJob,null);
 assert.equal(s.money,money);
 assert.equal(s.deck,deck);
 assert.equal(s.pots.length,0);
 assert.equal(s.nextDeploySide,-1);
});

test('hauling on either side moves only its own line hauler and does not change set order',()=>{
 const stats=vesselStats(sea()),mounts=lineHaulerMounts(stats);
 for(const side of [-1,1]){
  const s=sea(),p=potReleasePoint(s,stats,side);
  s.nextDeploySide=-1;
  s.pots=[{...p,id:1,setAt:2,legacyAbundance:1}];
  handlePot(s,1,{lineRandom:()=>1});
  assert.equal(s.deckJob.kind,'haul');
  assert.equal(s.deckJob.side,side);
  while(s.deckJob.elapsed<s.deckJob.duration*.45)step(s,.25,()=>1);
  assert.deepEqual(mounts.filter(m=>haulerAtWork(stats,s.deckJob,m)).map(m=>Math.sign(m[2])),[side]);
  for(let i=0;i<80&&s.deckJob;i++)step(s,.5,()=>1);
  assert.equal(s.deckJob,null);
  assert.equal(s.nextDeploySide,-1);
 }
});

test('fleet twin cranes alternate the world-space drop with safe spacing and match their live work pose',()=>{
 const s=createGame(),ground=crabHotspot(groundsAt(s.hour)[0],5,s.hour);
 s.money=1e7;
 assert(buyBoat(s,twin.id,'dispatch').ok);
 const b=s.career.fleet[0];
 Object.assign(b,{...ground,started:true,phase:'deploy',inventoryTracked:true,deck:4,fuel:twin.tank,groundTarget:ground,groundId:groundsAt(s.hour)[0].id});
 Object.assign(s,{x:ground.x+1000,y:ground.y+1000});
 const stats=fleetStats(s,b);
 let last=0;
 const visibleSides=new Set();
 for(let i=0;i<1600&&b.pots.length<4;i++){
  tickFleet(s,.25,calm);
  if(b.fleetDeployJob){
   const {side}=b.fleetDeployJob;
   visibleSides.add(side);
   assert.equal(side,last%2===0?1:-1);
  }
  if(b.pots.length===last)continue;
  const side=last%2===0?1:-1,actual=b.pots.at(-1);
  assert(Math.abs(potBearing(b,actual).starboard)>stats.beam*.5);
  assert.equal(Math.sign(potBearing(b,actual).starboard),side);
  assert.equal(b.nextDeploySide,-side);
  assert(b.pots.slice(0,-1).every(p=>Math.hypot(p.x-actual.x,p.y-actual.y)>=stats.spacing));
  last=b.pots.length;
 }
 assert.equal(last,4);
 assert.deepEqual(visibleSides,new Set([1,-1]));
});

test('a newly displayed twin-crane hull stations its crew on both sides before the first lift',()=>{
 for(const b of BOATS.filter(hasDualCranes))for(const side of [-1,1]){
  const crew=createCrew(),operation={kind:'deploy',layout:b.hauler,side,elapsed:0,duration:7};
  const options={design:b,deck:b.pots-1,operation};
  const stations=crewStations(b,operation);
  commandCrew(crew,'deploy',options);
  stepCrew(crew,.1,1,options);
  for(const [i,m] of crew.members.slice(0,2).entries()){
   assert.deepEqual([m.x,m.z],stations[i].target,b.name);
   assert(m.working,b.name);
   assert(canStand(m.x,m.z,options.deck,false,b),b.name);
  }
  assert.equal(crew.members.find(m=>m.task==='crane').z,side*2.1,b.name);
 }
});
