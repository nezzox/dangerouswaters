import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BOATS} from '../catalog.mjs';
import {createGame,handlePot,potAction,step,tickAutomation,workingSide,autoHaulApproach} from '../simulation.mjs';
import {vesselStats} from '../career.mjs';
import {cranePivotLocal,deployDuration,hasDualCranes,potDropLocal,workingCraneSide} from '../crane-style.mjs';
import {lineHaulerMounts,haulerAtWork} from '../line-hauler.mjs';
import {deckWorkPose,rotarySwing} from '../deck-work.mjs';
import {crewStations} from '../crew-stations.mjs';
import {canStand,crewCabin,routeOnDeck} from '../deck-layout.mjs';
import {rackPositions,rackScale} from '../vessel-style.mjs';
import {fishingHullProfile} from '../vessel-profile.mjs';
import {restoreSeason} from '../saves.mjs';
import {tickFleet} from '../fleet.mjs';

const circle=()=>{const boats=BOATS.filter(b=>b.hauler==='rotary');assert(boats.length,'Full Circle is in the boat catalogue');return boats;};
const game=design=>{
 const s=createGame();
 Object.assign(s,{x:1000,y:500,heading:0,paused:false,hour:12,weatherOverride:'calm',fuel:design.tank,money:1e6});
 s.career.boat=design.id;s.career.nextIncident=1e9;
 return s;
};

test('a centered mast slews its load around the base without swinging through the fore bridge',()=>{
 const aft=[-10.7,7,-2.8],fore=[5.4,7,2.1],mastKeepout=1.3;
 assert.deepEqual(rotarySwing(aft,fore,0),aft);
 assert.deepEqual(rotarySwing(aft,fore,1),fore);
 for(let i=0;i<=200;i++){
  const [x,y,z]=rotarySwing(aft,fore,i/200);
  assert(y===7);
  assert(Math.hypot(x,z)>mastKeepout);
  assert(x<=5.4+1e-8);
 }
});

test('one rotary crane, two line haulers, one active side (without a dual-crane rate bonus)',()=>{
 for(const b of circle()){
  const normal={work:1,deploy:1,autoSetRate:1};
  assert(!hasDualCranes(b));
  assert.equal(deployDuration({...normal,hauler:b.hauler},false),deployDuration(normal,false));
  assert.deepEqual(cranePivotLocal(b,-1),cranePivotLocal(b,1));
  assert.deepEqual(cranePivotLocal(b,-1),[0,5.1,0]);
  const mounts=lineHaulerMounts(b);
  assert.equal(mounts.length,2);
  for(const side of [-1,1]){
   assert.equal(workingCraneSide(b.hauler,side),side);
   assert.equal(Math.sign(potDropLocal(b,side)[2]),side);
   assert.deepEqual(mounts.filter(m=>haulerAtWork(b,{kind:'haul',side,elapsed:20,duration:40},m)).map(m=>Math.sign(m[2])),[side]);
  }
 }
});

test('Full Circle hauls port and starboard without turning; shafts on the centerline are refused',()=>{
 for(const side of [-1,1]){
  const b=circle()[0],s=game(b),pot={id:1,x:s.x+17,y:s.y+side*35,setAt:6};
  s.pots=[pot];
  assert(workingSide(s,pot));
  assert(!workingSide(s,{x:s.x+35,y:s.y}));
  assert(!workingSide(s,{x:s.x-35,y:s.y}));
  assert(potAction(s).canHaul);
  handlePot(s,1,{lineRandom:()=>.99});
  assert.equal(s.deckJob.side,side);
  assert.equal(s.deckJob.layout,'rotary');
  const current=s.deckJob;
  handlePot(s,1,{lineRandom:()=>.99});
  assert.equal(s.deckJob,current);
  const loaded=restoreSeason(JSON.parse(JSON.stringify(s)));
  assert.equal(loaded.deckJob.side,side);
  assert.equal(loaded.deckJob.layout,'rotary');
  const initial=s.deck;
  for(let i=0;i<60&&s.deckJob;i++)step(s,1,()=>1);
  assert.equal(s.heading,0);
  assert.equal(s.pots.length,0);
  assert.equal(s.deck,initial+1);
 }
});

test('Auto Haul brakes for and selects whichever side the eligible buoy is on',()=>{
 for(const side of [-1,1]){
  const b=circle()[0],s=game(b);
  s.career.autoHaul=true;s.career.skills.autoHaul=1;s.pots=[{id:1,x:s.x+93,y:s.y+side*31,setAt:6}];
  assert(autoHaulApproach(s));
  assert(!potAction(s).canHaul);
  s.x+=40;tickAutomation(s);
  assert.equal(s.deckJob?.kind,'haul');
  assert.equal(s.deckJob.side,side);
 }
});

test('the loaded ship routes crew to both sides and around the crane; the pot clears the working hull',()=>{
 for(const b of circle()){
  const profile=fishingHullProfile(b),aft=profile.cabin.aft,door=crewCabin(b);
  const count=b.pots+36,[sx]=rackScale(b),racks=rackPositions(count,b);
  assert(racks.some(slot=>slot.x< -4.25)&&racks.some(slot=>slot.x>2.05),b.name);
  for(const side of [-1,1]){
   for(const {task,target} of crewStations(b,{side,kind:'haul'})) {
    assert(canStand(...target,count,false,b),b.name+' '+task+' '+side);
    assert(routeOnDeck([door.insideX,door.z],target,count,[],true,b).length,b.name+' '+task+' '+side);
   }
   for(const kind of ['deploy','haul']){
    const bState={...game(b),deck:count-1};
    for(let i=0;i<=100;i++){
     const pose=deckWorkPose({kind,layout:b.hauler,side,elapsed:i,duration:100},bState,b);
     assert(pose.position.every(Number.isFinite));
     assert(pose.position[0]+.9*sx<aft,b.name+' clears the bridge');
     assert(Math.hypot(pose.position[0],pose.position[2])>1.3,b.name+' clears the pedestal');
    }
   }
  }
 }
});

test('captained Full Circle hauls the actual side and settles one returned pot',()=>{
 for(const side of [-1,1]){
  const b=circle()[0],s=game(b);s.x+=400;s.y+=200;
  const fleet={id:'circle-fleet',boat:b.id,parts:{},name:b.name,x:1000,y:500,heading:0,fuel:b.tank,hull:100,
   started:true,phase:'haul',waypoint:0,timer:0,pots:[{id:1,x:1010,y:500+side*33,setAt:0}],cargo:0,salmon:0,deck:0,inventoryTracked:true};
  s.career.fleet=[fleet];
  tickFleet(s,1,{waves:0});
  assert.equal(fleet.fleetHaulJob?.side,side);
  for(let i=0;i<60&&fleet.pots.length;i++)tickFleet(s,1,{waves:0});
  assert.equal(fleet.pots.length,0);
  assert.equal(fleet.deck,1);assert.equal(fleet.fleetHaulJob,null);
  assert.equal(vesselStats(s).hauler,'rotary');
 }
});
