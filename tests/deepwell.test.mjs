import test from 'node:test';
import assert from 'node:assert/strict';
import {BOATS,STARTER} from '../catalog.mjs?v=0.18.125';
import {beginSeaFindRecovery,createGame,handlePot,step,tickAutomation} from '../simulation.mjs';
import {heavySeaFind,seaFindWaveLimit,resolveSeaFind} from '../sea-finds.mjs';
import {deckWorkPose} from '../deck-work.mjs';
import {restoreSeason,seasonJSON} from '../saves.mjs';
import {tickFleet} from '../fleet.mjs';
import {groundsAt,crabHotspot} from '../fishing-grounds.mjs';

const fallback={...STARTER,id:'boat-20-10',name:'Deepwell 10',length:72,beam:14,hullStyle:'deepwell',pots:48};
const design=BOATS.find(b=>b.hullStyle==='deepwell')??fallback;
// Exercise the regular catalogue lookup even when the hull catalogue is developed in a different branch.
if(design===fallback)BOATS.push(fallback);
function boat(id=design.id,waves=5.5){
 const s=Object.assign(createGame(),{x:4300,y:-5500,heading:0,paused:false,hour:50,
  realWeather:{value:{waves,wind:12,rain:.2,fog:.1,front:.4,temperature:5}}});
 s.career.boat=id;s.career.nextIncident=1e5;return s;
}
function buoy(s,kind='volkov',roll=.99){
 s.seaFinds={nextAt:s.hour+30,buoy:{x:s.x,y:s.y+30,kind,roll,until:s.hour+24,spotted:true},sold:{},spent:[]};
 return s.seaFinds.buoy;
}
const finish=s=>{for(let i=0;s.deckJob&&i<120;i++)step(s,1,()=>1);assert.equal(s.deckJob,null);};

test('heavy lifts stay available in calmer seas to every vessel and Deepwell extends the limit',()=>{
 assert(heavySeaFind({kind:'volkov'}));
 assert(heavySeaFind({kind:'marked',roll:1}));
 assert(!heavySeaFind({kind:'marked',roll:.28}));
 assert(!heavySeaFind({kind:'logbook',roll:.99}));
 assert.equal(seaFindWaveLimit({kind:'volkov'},STARTER),4.5);
 assert.equal(seaFindWaveLimit({kind:'volkov'},design),8);
 assert.equal(seaFindWaveLimit({kind:'logbook'},STARTER),Infinity);
 const usual=boat(STARTER.id),special=boat(),rough=boat(design.id,8.1),calm=boat(STARTER.id,4.5),light=boat(STARTER.id,5.5);
 for(const s of [usual,special,rough,calm])buoy(s);
 buoy(light,'marked',0);
 assert.equal(beginSeaFindRecovery(usual),false);assert.match(usual.message,/calmer seas/);assert(usual.seaFinds.buoy);
 assert.equal(beginSeaFindRecovery(rough),false);assert.match(rough.message,/Too rough/);assert(rough.seaFinds.buoy);
 assert(beginSeaFindRecovery(calm));assert(beginSeaFindRecovery(light));
 assert(beginSeaFindRecovery(special));assert.match(special.message,/working well/);
 const restored=restoreSeason(JSON.parse(seasonJSON(special)));restored.weatherOverride='rough';restored.paused=false;
 finish(restored);assert.equal(restored.seaFinds.last.kind,'volkov');assert.equal(restored.volkovDeck,1);
 assert.equal(resolveSeaFind(restored),null);
});

test('Deepwell uses the real catch and pot inventory while hoisting vertically through its opening',()=>{
 const s=boat();s.pots=[{x:s.x+5,y:s.y+40,id:1,setAt:1}];
 handlePot(s,1,{lineRandom:()=>1});
 assert(s.deckJob?.grapple);
 const job={...s.deckJob};
 for(let i=0;i<24;i++){
  const q=i/100,p=.3+q*.7;
  const pose=deckWorkPose({...job,elapsed:job.duration*p},s,design);
  assert.equal(pose.inWorkingWell,true);
  assert.deepEqual([pose.position[0],pose.position[2]],[-6.1,0]);
  assert(Number.isFinite(pose.position[1]));
 }
 const transit=deckWorkPose({...job,elapsed:job.duration*.51},s,design);
 assert(!transit.inWorkingWell);assert(transit.position[1]>=4.7);
 const seek=q=>deckWorkPose({...job,elapsed:job.duration*(.3+q*.7)},s,design);
 assert(seek(.24).position[1]>seek(.1).position[1]);
 assert(seek(.24999).inWorkingWell);assert(!seek(.25001).inWorkingWell);
 assert(Math.hypot(...seek(.24999).position.map((v,i)=>v-seek(.25001).position[i]))<.01); // Same hook continues over the deck.
 const settle=deckWorkPose({...job,elapsed:job.duration*.70},s,design);
 assert.equal(settle.hatch,1);
 const salvage=deckWorkPose({...job,seaFind:true,elapsed:job.duration*.70},s,design);
 assert(salvage.visible);assert.equal(salvage.hatch,1);assert(!salvage.crabs);
 const secured=deckWorkPose({...job,seaFind:true,elapsed:job.duration*.91},s,design);
 assert(!secured.visible);assert(!secured.crabs);
 const pots=s.deck;finish(s);
 assert.equal(s.deck,pots+1);assert.equal(s.pots.length,0);
});

test('Deepwell lowers a real pot vertically through the well and leaves it at the matching world position',()=>{
 for(const hull of BOATS.filter(b=>b.hullStyle==='deepwell'))for(const heading of [0,Math.PI*.68]){
  const s=boat(hull.id,.4);s.heading=heading;
  const before=s.deck;handlePot(s);
  const job=s.deckJob;
  assert.equal(job.kind,'deploy');
  for(const p of [.49,.65,.79,.9]){
   const pose=deckWorkPose({...job,elapsed:job.duration*p},s,hull);
   assert.deepEqual([pose.position[0],pose.position[2]],[-6.1,0]);
   assert(pose.inWorkingWell&&pose.suppressSway);
  }
  for(let i=0;i<2000&&!job.released;i++)step(s,.025,()=>1);
  assert(job.released,hull.name);
  const along=-6.1*hull.length/24,x=s.x+along*Math.cos(s.heading),y=s.y+along*Math.sin(s.heading);
  assert(Math.hypot(job.released.x-x,job.released.y-y)<.01,hull.name+' releases under its actual opening');
  finish(s);
  assert.equal(s.deck,before-1);assert.equal(s.pots.length,1);
  assert.deepEqual([s.pots[0].x,s.pots[0].y],[job.released.x,job.released.y]);
 }
});

test('Deepwell Auto Set and fleet captains use the same release through the opening',()=>{
 const actualDrop=(v,p)=>{
  const along=-6.1*design.length/24;
  assert(Math.hypot(p.x-v.x-along*Math.cos(v.heading),p.y-v.y-along*Math.sin(v.heading))<.09);
 };
 const own=boat(design.id,.4);
 Object.assign(own.career,{autoDeploy:true,skills:{autoDeploy:1}});
 Object.assign(own,{speed:1,desiredKnots:2});
 tickAutomation(own);
 assert.equal(own.deckJob?.kind,'deploy');
 const job=own.deckJob;
 for(let i=0;i<2000&&!job.released;i++)step(own,.025,()=>1);
 assert(job.released);
 actualDrop(own,job.released);
 const s=boat(),ground=crabHotspot(groundsAt(s.hour)[0],5,s.hour);
 const b={id:'fleet-1',boat:design.id,name:design.name,...ground,phase:'deploy',started:true,groundTarget:ground,
  groundId:groundsAt(s.hour)[0].id,inventoryTracked:true,deck:4,pots:[],fuel:design.tank,heading:0,capacity:design.capacity,
  cargo:0,salmon:0,hull:100,timer:0,parts:{},skills:{},waypoint:0};
 s.career.fleet=[b];
 Object.assign(s,{x:ground.x+1000,y:ground.y+1000});
 let n=0,sawWell=false;
 for(let i=0;i<1800&&n<4;i++){
  tickFleet(s,.25,{waves:0});
  if(b.fleetDeployJob){
   const pose=deckWorkPose(b.fleetDeployJob,{deck:b.deck-1},design);
   sawWell||=pose.inWorkingWell;
  }
  if(b.pots.length===n)continue;
  const p=b.pots.at(-1);actualDrop(b,p);
  assert(b.pots.slice(0,-1).every(q=>Math.hypot(q.x-p.x,q.y-p.y)>=80));
  n=b.pots.length;
 }
 assert.equal(n,4);assert.equal(b.deck,0);assert(sawWell);
});
