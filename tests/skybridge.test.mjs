import {test} from 'node:test';
import assert from 'node:assert/strict';
import {boatById} from '../catalog.mjs';
import {fishingHullProfile,SKYBRIDGE_FEED,SKYBRIDGE_TOWERS,SKYBRIDGE_BAY} from '../vessel-profile.mjs';
import {deckWorkPose,skybridgeTransfer} from '../deck-work.mjs';
import {createGame,handlePot,step} from '../simulation.mjs';
import {deployDuration} from '../crane-style.mjs';
import {buyBoat,vesselStats} from '../career.mjs';
import {createCrew,commandCrew,stepCrew} from '../crew.mjs';
import {canStand,crewCabin,routeOnDeck} from '../deck-layout.mjs';
import {boxesOverlap,deckHardware,potBounds,rackPositions,rackScale} from '../vessel-style.mjs';
import {restoreSeason,seasonJSON} from '../saves.mjs';
const design=boatById('boat-24-1');
const track=SKYBRIDGE_FEED;
test('Skybridge has real sheltered racks and a clear under-bridge lane',()=>{
 assert.equal(design.hullStyle,'skybridge');
 const {cabin}=fishingHullProfile(design),count=design.pots+36,rack=rackPositions(count,design);
 assert(cabin.bow<0&&cabin.floor>5);
 const sheltered=rack.filter(p=>p.x>cabin.aft&&p.x<cabin.bow);
 assert(sheltered.length>=28);
 for(const pot of rack){
  const {min,max}=potBounds(pot);
  if(min[0]<cabin.bow&&max[0]>cabin.aft)assert(max[1]<cabin.floor-.17);
  if(min[0]<track.fore&&max[0]>track.aft)assert(min[2]>track.z+.38||max[2]<track.z-.38);
 }
 const door=crewCabin(design);
 assert.equal(door.faceX,SKYBRIDGE_TOWERS.fore);
 assert(!canStand(track.aft,track.z,count,false,design));
 assert(routeOnDeck([door.insideX,door.z],[-3.4,2.1],count,[],true,design).length);
});
test('Skybridge feeder moves a single real pot, then feeds the crane without a pose jump',()=>{
 const s=Object.assign(createGame(),{x:4300,y:-5500,heading:.55,paused:false,hour:50,weatherOverride:'calm',deck:design.pots});
 s.career.boat=design.id;s.career.nextIncident=1e6;
 const stats=vesselStats(s);
 assert(Math.abs(deployDuration(stats,false)/deployDuration({...stats,hullStyle:'barge'},false)-.82)<1e-10);
 handlePot(s);
 const job=s.deckJob;
 assert.equal(job.kind,'deploy');
 const sample=p=>deckWorkPose({...job,elapsed:job.duration*p},s,stats);
 assert.deepEqual(sample(0).position,[track.aft,track.y,track.z]);
 assert(sample(.09).position[0]>track.aft&&sample(.09).position[0]<track.fore);
 assert(sample(.09).feeder&&sample(.09).emptyHook);
 assert(skybridgeTransfer({...job,elapsed:job.duration*.56}).x<track.fore);
 assert(Math.hypot(...sample(.28999).position.map((v,i)=>v-sample(.29001).position[i]))<.01);
 assert(Math.hypot(...sample(.35499).position.map((v,i)=>v-sample(.35501).position[i]))<.01);
 for(let i=0;s.deckJob&&i<300;i++)step(s,.1,()=>1);
 assert.equal(s.deck,design.pots-1);assert.equal(s.pots.length,1);
 // Move to one side of the real deployed pot, then haul it with the regular deck controls.
 const pot=s.pots[0];pot.setAt=s.hour-6;
 Object.assign(s,{x:pot.x,y:pot.y-27,heading:0});
 handlePot(s);
 assert.equal(s.deckJob?.kind,'haul');
 assert(!s.deckJob.lineLost);
 let transferred=false;
 for(let i=0;s.deckJob&&i<420;i++){
  transferred||=!!deckWorkPose(s.deckJob,s,stats).feeder;
  step(s,.1,()=>1);
 }
 assert(transferred);
 assert.equal(s.deck,design.pots);assert.equal(s.pots.length,0);
 const s2=createGame();s2.money=1e9;
 assert(buyBoat(s2,design.id,'dispatch').ok);
 assert.equal(restoreSeason(JSON.parse(seasonJSON(s2))).career.fleet[0].boat,design.id);
});
test('Skybridge deckhands come back through the tower door and staff the crane at full load',()=>{
 const c=createCrew(),deck=design.pots+32,work={design,deck,speed:5};
 for(let i=0;i<185;i++)stepCrew(c,1,1,work);
 const door=crewCabin(design),m=c.members[1];
 // Force a legitimate break at the tower landing to verify the front-facing door path.
 Object.assign(m,{x:door.insideX,z:door.z,hidden:true,resting:true,route:[]});
 const operation={kind:'deploy',layout:design.hauler,duration:30,elapsed:0},options={...work,speed:0,operation};
 commandCrew(c,'deploy',options);
 let opening=0;
 for(let i=0;i<600;i++){stepCrew(c,.05,1,options);opening=Math.max(opening,c.door);}
 assert(opening>.89);
 assert(c.members.every(m=>!m.hidden&&m.working));
});

test('Skybridge cradle waits for its shelter door and carries the pot through a clear rail lane',()=>{
 const scale=rackScale(design), stored=rackPositions(199,design), {solid}=deckHardware(design);
 for(const kind of ['deploy','haul'])for(const grapple of kind==='haul'?[false,true]:[false]){
  let count=0,last=null,lastTip=null;
  for(let i=0;i<=2000;i++){
   const job={kind,grapple,layout:design.hauler,duration:20,elapsed:20*i/2000,x:-10,y:28};
   const pose=deckWorkPose(job,{deck:199,x:0,y:0,heading:0},design), rail=skybridgeTransfer(job);
   if(pose.craneTip&&lastTip)assert(Math.hypot(...pose.craneTip.map((v,k)=>v-lastTip[k]))<.18);
   lastTip=pose.craneTip;
   if(last&&pose.visible)assert(Math.hypot(...pose.position.map((v,k)=>v-last[k]))<.18,[kind,grapple,i,last,pose.position]);
   last=pose.visible?pose.position:null;
   const [x,y,z]=pose.position,bounds=potBounds({x,y,z,scale});
   if(pose.visible)assert(stored.every(item=>!boxesOverlap(potBounds(item),bounds)));
   if(!pose.feeder)continue;
   count++;
   assert.equal(x,rail.x);
   if(bounds.min[0]<SKYBRIDGE_BAY.doorX+.045&&bounds.max[0]>SKYBRIDGE_BAY.doorX-.045)
    assert(bounds.max[1]<SKYBRIDGE_BAY.doorBottom+SKYBRIDGE_BAY.doorTravel*rail.door);
   assert(solid.every(item=>!boxesOverlap(item,bounds)));
  }
  assert(count>190);
 }
 assert.deepEqual(skybridgeTransfer(),{x:track.aft,door:0});
 for(const flag of ['seaFind','lineLost']){
  const job={kind:'haul',layout:design.hauler,duration:1,elapsed:.9,[flag]:true};
  assert.deepEqual(skybridgeTransfer(job),{x:track.aft,door:0});
  assert(!deckWorkPose(job,{deck:155},design).feeder);
 }
 for(const [kind,p] of [['deploy',0],['haul',1]]){
  const job={kind,layout:design.hauler,duration:1,elapsed:p};
  assert.deepEqual(skybridgeTransfer(job),{x:track.aft,door:0});
  assert.equal(deckWorkPose(job,{deck:155},design).position[0],track.aft);
 }
});
