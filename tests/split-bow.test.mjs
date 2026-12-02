import {test} from 'node:test';
import assert from 'node:assert/strict';
import {boatById} from '../catalog.mjs';
import {buildVessel} from '../geometry.mjs';
import {createGame,handlePot,pickupAllPots,workingSide,step} from '../simulation.mjs';
import {restoreSeason,seasonJSON} from '../saves.mjs';
import {tickFleet} from '../fleet.mjs';
import {vesselStats} from '../career.mjs';
import {potReleasePoint,bowPotReach} from '../crane-style.mjs';
import {deckWorkPose} from '../deck-work.mjs';
import {SPLIT_BOW} from '../vessel-profile.mjs';

const ship=boatById('boat-27-1');
const sea=()=>{
 const s=Object.assign(createGame(),{x:4300,y:-5500,hour:50,heading:1.04,paused:false,speed:0,desiredKnots:0,deck:ship.pots,money:3000000,weatherOverride:'calm'});
 s.career.boat=ship.id;s.career.nextIncident=1e9;s.career.seed=7;return s;
};
const reload=s=>Object.assign(restoreSeason(JSON.parse(seasonJSON(s))),{paused:false,desiredKnots:0,weatherOverride:'calm',speed:0});
const run=(s,end,n=1800)=>{for(let i=0;i<n&&!end(s);i++)step(s,.1,()=>1);assert(end(s),s.message);};
const buoyAt=(s,f,z)=>({x:s.x+f*Math.cos(s.heading)-z*Math.sin(s.heading),y:s.y+f*Math.sin(s.heading)+z*Math.cos(s.heading),id:1,setAt:2,legacyAbundance:1});

test('Forkwake sets through the forward water slot and resumes the job only once after saving',()=>{
 let s=sea();const cash=s.money;
 assert.equal(ship.hauler,'bow');
 handlePot(s);assert.equal(s.deckJob.layout,'bow');
 run(s,()=>!!s.deckJob?.released);
 const expected=potReleasePoint(s,vesselStats(s),1);
 assert(Math.hypot(s.deckJob.released.x-expected.x,s.deckJob.released.y-expected.y)<.01);
 s=reload(s);run(s,()=>!s.deckJob);
 assert.equal(s.deck,ship.pots-1);assert.equal(s.money,cash-150);
 assert.equal(s.pots.length,1);const [pot]=s.pots;
 assert(Math.hypot(pot.x-expected.x,pot.y-expected.y)<.2);
});
test('Forkwake cannot haul from the side or astern, but can bring a buoy into its opening',()=>{
 const s=sea();
 for(const [f,z] of [[-40,0],[0,38],[38,17],[24,0]]){
  const p=buoyAt(s,f,z);s.pots=[p];
  assert(!workingSide(s,p));handlePot(s,p.id);assert(!s.deckJob);
 }
 const p=buoyAt(s,46,2);s.pots=[p];assert(workingSide(s,p));
 handlePot(s,p.id,{lineRandom:()=>1});assert.equal(s.deckJob.kind,'haul');
 const to=deckWorkPose({...s.deckJob,elapsed:s.deckJob.duration*.29999},s,ship);
 assert(Math.abs(to.dragBuoy[0]-SPLIT_BOW.dropX)<.01&&Math.abs(to.dragBuoy[2])<.01);
 run(s,()=>!s.deckJob);
 assert.equal(s.pots.length,0);assert.equal(s.deck,ship.pots+1);
});
test('Pickup All and automatic retrieval bring Forkwake bow-on to an owned buoy',()=>{
 for(const route of [false,true]){
  const s=sea();s.deck=ship.pots-1;s.career.skills.autoHaul=1;s.career.skills.pickupAll=1;
  s.career.autoHaul=true;s.pots=[buoyAt(s,route?250:47,route?95:0)];
  if(route)assert(pickupAllPots(s));
  run(s,()=>s.pots.length===0,2900);
  assert.equal(s.deck,ship.pots);
 }
});
test('fleet Forkwake approaches an old buoy ahead of its bow and retrieves it',()=>{
 const s=sea();s.career.boat='nordvind';
 for(const offset of [[95,43],[2,1]]){
  const b={id:'fleet-test',boat:ship.id,captain:'testing',name:ship.name,x:4500,y:-5460,heading:-.9,phase:'haul',started:true,timer:0,fuel:ship.tank,hull:100,cargo:0,salmon:0,parts:{},skills:{},pots:[],nets:[],inventoryTracked:true,deck:2};
  const p={id:1,x:b.x+offset[0],y:b.y+offset[1],setAt:1,legacyAbundance:1};b.pots=[p];s.career.fleet=[b];
  let reached=false;
  for(let i=0;i<2000&&b.pots.length;i++){
   tickFleet(s,.25,{waves:.5});
   if(!reached&&b.fleetHaulJob){
    const c=Math.cos(b.heading),h=Math.sin(b.heading),dx=p.x-b.x,dy=p.y-b.y;
    assert(bowPotReach(ship,dx*c+dy*h,dy*c-dx*h));reached=true;
   }
  }
  assert(reached,JSON.stringify({x:b.x,y:b.y,heading:b.heading,p:b.pots[0],path:b.bowApproach}));
  assert.equal(b.pots.length,0);assert.equal(b.deck,3);
 }
});
test('no physical deck triangle bridges the water gap',()=>{
 const mesh=buildVessel(0,ship),[lo,hi,half]=SPLIT_BOW.opening;
 for(let i=0;i<mesh.length;i+=33){
  const [a,b,c]=[0,11,22].map(d=>mesh.subarray(i+d,i+d+3));
  if(![a,b,c].every(p=>Math.abs(p[1]-1.7)<1e-4))continue;
  const x=(a[0]+b[0]+c[0])/3,z=(a[2]+b[2]+c[2])/3;
  assert(!(x>lo+.01&&x<hi&&Math.abs(z)<half-.01),[x,z]);
 }
});
