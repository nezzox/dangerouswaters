import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BOATS,boatById} from '../catalog.mjs?v=0.18.124';
import {vesselStats} from '../career.mjs';
import {deployDuration,hasDualCranes,potReleasePoint,ironlineTrolleyPose} from '../crane-style.mjs';
import {fleetStats,tickFleet} from '../fleet.mjs';
import {groundsAt,crabHotspot} from '../fishing-grounds.mjs';
import {autoSetOpportunity,createGame,handlePot,potBearing,step,tickAutomation} from '../simulation.mjs';

const ironline=BOATS.find(b=>b.id==='boat-19-1')||{
 ...boatById('boat-1-1'),id:'boat-19-1',hullStyle:'ironline',name:'Ironline QA fixture',crew:8,length:56,beam:14,pots:48,
};
// The mechanics branch can run before the corresponding catalogue is merged.
if(!BOATS.includes(ironline))BOATS.push(ironline);
const sea=(boat=ironline)=>{
 const s=createGame();
 Object.assign(s,{x:1000,y:500,heading:0,paused:false,weatherOverride:'calm',money:1e7,deck:4,fuel:boat.tank,
  speed:2.1,desiredKnots:4.1});
 Object.assign(s.career,{boat:boat.id,nextIncident:1e9,autoDeploy:true,skills:{autoDeploy:1}});
 return s;
};

test('Ironline stages the second automatic pot, times one crane, and never shrinks the spacing ring',()=>{
 const s=sea(),stats=vesselStats(s);
 assert(!hasDualCranes(stats));
 const initialMoney=s.money;
 tickAutomation(s);
 assert.equal(s.deckJob.elapsed,0,'first pot must be rigged normally');
 const full=deployDuration(stats,true);
 assert.equal(s.deckJob.duration,full);
 let second=false, staged=false;
 for(let i=0;i<1300&&s.pots.length<3;i++){
  const prior=s.deckJob;
  step(s,.1,()=>1);
  if(s.ironlineStage>0)staged=true;
  if(!prior&&s.deckJob?.kind==='deploy'&&s.pots.length===1){
   assert(Math.abs(s.deckJob.elapsed/full-.2)<1e-10);
   second=true;
  }
 }
 assert(staged&&second);
 assert.equal(s.pots.length,3);
 assert.equal(s.deck,1);
 assert.equal(s.money,initialMoney-3*stats.baitCost);
 for(let i=0;i<s.pots.length;i++){
  for(const p of s.pots.slice(0,i)){
   const q=s.pots[i];assert(Math.hypot(p.x-q.x,p.y-q.y)>=stats.spacing);
  }
 }
});

test('Ironline stages subsequent manual pots under way, but not a new string after stopping',()=>{
 const s=sea();s.career.autoDeploy=false;
 handlePot(s);
 assert.equal(s.deckJob.elapsed,0,'first manual pot must be rigged normally');
 for(let i=0;i<600&&!autoSetOpportunityWithClearance(s);i++)step(s,.1,()=>1);
 assert.equal(s.pots.length,1);
 assert.equal(s.ironlineStage,1);
 handlePot(s);
 assert(Math.abs(s.deckJob.elapsed/s.deckJob.duration-.2)<1e-10);
 assert.equal(s.ironlineStage,undefined);
 const stopped=sea();Object.assign(stopped,{ironlineStage:1,desiredKnots:0,speed:0});
 step(stopped,.1,()=>1);
 assert.equal(stopped.ironlineStage,undefined);
 stopped.speed=1;tickAutomation(stopped);
 assert.equal(stopped.deckJob.elapsed,0);
});
function autoSetOpportunityWithClearance(s){
 if(s.deckJob||!s.pots.length)return false;
 const stats=vesselStats(s),drop=potReleasePoint(s,stats,stats.hauler==='port'?-1:1);
 return s.pots.every(p=>Math.hypot(s.x-p.x,s.y-p.y)>=stats.spacing&&Math.hypot(drop.x-p.x,drop.y-p.y)>=stats.spacing);
}

test('a buoy entering the spacing ring after beginning a set returns bait and gear',()=>{
 const s=sea(),stats=vesselStats(s),wallet=s.money,deck=s.deck;
 assert(autoSetOpportunity(s,stats));tickAutomation(s);
 s.career.autoDeploy=false;
 s.pots=[{...potReleasePoint(s,stats,1),id:1,setAt:s.hour}];
 for(let i=0;i<150&&s.deckJob;i++)step(s,.1,()=>1);
 assert.equal(s.deckJob,null);
 assert.equal(s.pots.length,1);
 assert.equal(s.money,wallet);
 assert.equal(s.deck,deck);
 assert.match(s.message,/spacing ring/);
});

test('Ironline carries extra yaw inertia on the player helm',()=>{
 const normal=sea(boatById('nordvind')),large=sea();
 for(const s of [normal,large])Object.assign(s,{rudder:1,speed:1,desiredKnots:1.94384});
 step(normal,1,()=>1);step(large,1,()=>1);
 assert(Math.abs(large.heading/normal.heading-.72)<1e-10);
});

test('fleet Ironline keeps a single, visible work job and drops real pots off its working side',()=>{
 const s=sea(boatById('nordvind')),ground=crabHotspot(groundsAt(s.hour)[0],5,s.hour);
 const b={id:'fleet-1',boat:ironline.id,name:ironline.name,...ground,phase:'deploy',started:true,groundTarget:ground,
  groundId:groundsAt(s.hour)[0].id,inventoryTracked:true,deck:4,pots:[],fuel:ironline.tank,heading:0,capacity:ironline.capacity,
  cargo:0,salmon:0,hull:100,timer:0,parts:{},skills:{},waypoint:0};
 s.career.fleet=[b];
 Object.assign(s,{x:ground.x+1000,y:ground.y+1000});
 const stats=fleetStats(s,b);
 let last=0,staged=false,visual=false;
 for(let i=0;i<1600&&b.pots.length<4;i++){
  tickFleet(s,.25,{waves:0});
  staged||=b.ironlineStage===1;
  visual||=b.fleetDeployJob?.kind==='deploy';
  if(b.pots.length===last)continue;
  const actual=b.pots.at(-1),side=stats.hauler==='port'?-1:1;
  assert.equal(Math.sign(potBearing(b,actual).starboard),side);
  assert(b.pots.slice(0,-1).every(p=>Math.hypot(p.x-actual.x,p.y-actual.y)>=stats.spacing));
  last=b.pots.length;
 }
 assert.equal(last,4);
 assert.equal(b.deck,0);
 assert(staged&&visual);
});

test('the Ironline trolley stays on the crossbeam and joins the next deploy pose without a jump',()=>{
 const idle=ironlineTrolleyPose(undefined);
 const pickup=ironlineTrolleyPose(.5);
 assert.equal(pickup.z,-1.85);
 assert.equal(idle.z,1.85);
 assert(pickup.hookY<idle.hookY);
 for(let i=0;i<=100;i++){
  const t=ironlineTrolleyPose(i/100);
  assert(Math.abs(t.z)<2);
  assert(t.hookY>=5.16&&t.hookY<=5.48);
 }
 assert.deepEqual(ironlineTrolleyPose(1),ironlineTrolleyPose(undefined,{kind:'deploy',elapsed:2,duration:10}));
 assert.deepEqual(ironlineTrolleyPose(0),ironlineTrolleyPose(undefined,{kind:'deploy',elapsed:9,duration:10}));
});

test('all ten Ironline gantries clear the pot and hook during low and full rack cycles',async()=>{
 const {deckWorkPose}=await import('../deck-work.mjs');
 const {boxesOverlap,potBounds,rackPositions,rackScale}=await import('../vessel-style.mjs');
 const rails=[
  {min:[-5.585,5.985,-3.415],max:[-5.095,6.415,3.415]},
  ...[-1,1].map(side=>({min:[-6.2,1.8,side*3.23-.2],max:[-5.14,6.2,side*3.23+.2]})),
 ];
 const variants=BOATS.filter(b=>b.hullStyle==='ironline');
 assert.equal(variants.length,10);
 for(const d of variants){
  const scale=rackScale(d);
  assert.equal(rackPositions(d.pots+32,d).length,d.pots+32);
  for(let deck=1;deck<d.pots+32;deck++)for(const kind of ['deploy','haul'])for(let i=0;i<80;i++){
   const j={kind,layout:d.hauler,side:1,elapsed:i/80,duration:1};
   const pose=deckWorkPose(j,{deck},d);
   if(!pose.visible)continue;
   const trolley=ironlineTrolleyPose(kind==='deploy'&&j.elapsed>=.9?(j.elapsed-.9)/.2:undefined,j);
   const car={min:[-5.68,trolley.hookY-.1,trolley.z-.3],max:[-5.02,6.08,trolley.z+.3]};
   const [x,y,z]=pose.position,load=potBounds({x,y,z,scale});
   assert(![...rails,car].some(b=>boxesOverlap(load,b)),`${d.name} ${kind} deck=${deck} p=${j.elapsed}`);
  }
 }
});

test('Ironline bridge camera frames a high transfer while retaining the working deck',async()=>{
 const {deckMonitorCamera}=await import('../deck-monitor.mjs');
 const {deckFrame}=await import('../vessel-profile.mjs');
 const {deckWorkPose}=await import('../deck-work.mjs');
 const {potBounds,rackScale}=await import('../vessel-style.mjs');
 const {identity,project}=await import('../math3d.mjs');
 for(const d of BOATS.filter(b=>b.hullStyle==='ironline')){
  const scale=[d.length/24,1+(d.length-24)*.012,d.beam/7.6];
  const model=identity();for(let i=0;i<3;i++)model[5*i]=scale[i];
  const frame=deckFrame(model,d),world=p=>p.map((x,i)=>x*frame[5*i]);
  const pose=deckWorkPose({kind:'deploy',layout:d.hauler,side:1,elapsed:.35,duration:1},{deck:44},d);
  const [x,y,z]=pose.position,b=potBounds({x,y,z,scale:rackScale(d)});
  for(const side of [0,1]){
   const camera=deckMonitorCamera(frame,d,side);
   const points=[[-5,1.77,3]];if(side)points.push([-1.7,2.85,2.1]);
   for(const xx of [b.min[0],b.max[0]])for(const yy of [b.min[1],b.max[1]])for(const zz of [b.min[2],b.max[2]])points.push([xx,yy,zz]);
   for(const at of points){
    const p=project(camera.vp,world(at),320,180);
    assert(p.visible&&p.x>=0&&p.x<=320&&p.y>=0&&p.y<=180,d.name+' '+side+' '+String(at));
   }
  }
 }
});
