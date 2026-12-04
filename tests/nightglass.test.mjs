import {test} from 'node:test';
import assert from 'node:assert/strict';
import {boatById} from '../catalog.mjs?v=0.18.127';
import {createGame,handlePot,releasePoint,step} from '../simulation.mjs?v=0.18.127';
import {deckWorkPose,nightglassLiftY} from '../deck-work.mjs?v=0.18.127';
import {cargoHatchAperture,cargoHatchLocal} from '../cargo-hatch.mjs?v=0.18.127';
import {vesselStats} from '../career.mjs?v=0.18.127';
import {NIGHTGLASS_LIFT,NIGHTGLASS_WORK,fishingHullProfile} from '../vessel-profile.mjs?v=0.18.127';
import {seasonJSON,restoreSeason} from '../saves.mjs?v=0.18.127';
import {buildVessel,buildDeckEquipment} from '../geometry.mjs?v=0.18.127';
import {canStand,crewCabin,routeOnDeck} from '../deck-layout.mjs?v=0.18.127';
import {crewStations} from '../crew-stations.mjs?v=0.18.127';
import {rackPositions} from '../vessel-style.mjs?v=0.18.127';

const design=boatById('boat-25-1'),lift=NIGHTGLASS_LIFT;
const actual=()=>Object.assign(createGame(),{x:4300,y:-5500,heading:0,paused:false,hour:50,deck:8,
 realWeather:{value:{waves:.35,wind:4,rain:0,fog:0,front:.1,temperature:5}},career:{...createGame().career,boat:design.id,nextIncident:1e6}});
const at=(job,t)=>({...job,elapsed:job.duration*(job.grapple?.3+.7*t:t)});
const end=s=>{for(let i=0;s.deckJob&&i<500;i++)step(s,.15,()=>1);assert.equal(s.deckJob,null);return s;};
const reload=s=>Object.assign(restoreSeason(JSON.parse(seasonJSON(s))),{paused:false});
const close=(a,b)=>a.every((x,i)=>Math.abs(x-b[i])<.001);

test('Nightglass has a real bow lift and a separate crab aperture with safe full-load crew paths',()=>{
 assert.equal(design.powertrain,'diesel');
 assert(fishingHullProfile(design).cabin.bow<0&&lift.x>NIGHTGLASS_WORK.start);
 assert(lift.x+lift.halfX<cargoHatchAperture(design).minX);
 assert(buildDeckEquipment().bowLift.length>0);
 const crew=crewCabin(design),n=design.pots+36;
 assert(rackPositions(n,design).every(slot=>slot.x<NIGHTGLASS_WORK.start));
 assert(!canStand(lift.x,lift.z,n,true,design));
 const crab=cargoHatchLocal(design);
 assert(!canStand(crab.x,crab.z,n,true,design));
 for(const {target} of crewStations(design,{kind:'haul'}))assert(routeOnDeck([crew.insideX,crew.z],target,n,[],true,design).length);
 const mesh=buildVessel(0,design);
 for(let i=0;i<mesh.length;i+=33){
  if([1,12,23].some(j=>Math.abs(mesh[i+j]-lift.top)>1e-5))continue;
  const ax=mesh[i],az=mesh[i+2],bx=mesh[i+11]-ax,bz=mesh[i+13]-az,cx=mesh[i+22]-ax,cz=mesh[i+24]-az,det=bx*cz-bz*cx;
  if(Math.abs(det)<1e-6)continue;
  const u=((lift.x-ax)*cz-(lift.z-az)*cx)/det,v=(bx*(lift.z-az)-bz*(lift.x-ax))/det;
  assert(!(u>=0&&v>=0&&u+v<=1),'solid deck obstructs the elevator');
 }
});

test('Nightglass raises one working pot, moves it continuously to the bow crane and releases at that crane',()=>{
 const s=actual();handlePot(s);
 const job={...s.deckJob},pose=t=>deckWorkPose(at(job,t),s,design);
 assert.equal(s.deck,7);
 assert(pose(.06).feeder&&pose(.06).position[1]<lift.top);
 assert(pose(.15).position[1]>pose(.06).position[1]);
 assert.equal(nightglassLiftY(at(job,.22)),lift.top);
 assert(close(pose(.215).position,pose(.21499).position));
 assert(pose(.22).craneActive&&pose(.22).position[0]===lift.x);
 const point=releasePoint(s,vesselStats(s));assert(point.x>s.x+20&&point.y>s.y+8);
 const r=end(s);assert.equal(r.deck,7);assert.equal(r.pots.length,1);
});

test('Nightglass reloads during deployment without duplicating or losing a cage',()=>{
 const s=actual();handlePot(s);s.deckJob=at(s.deckJob,.12);
 const r=reload(s);
 assert.equal(r.deck,7);
 assert(deckWorkPose(r.deckJob,r,design).feeder);
 end(r);assert.equal(r.deck,7);assert.equal(r.pots.length,1);
 assert.equal(end(reload(r)).pots.length,1);
});

test('Nightglass pours into the independent chute, then reloads while storing the pot exactly once',()=>{
 const s=actual();s.pots=[{x:s.x+20,y:s.y+30,id:1,setAt:1,legacyAbundance:1}];
 handlePot(s,1,{lineRandom:()=>1});
 const job=s.deckJob,pose=t=>deckWorkPose(at(job,t),s,design);
 assert(job?.grapple&&job.catchKg>0);
 const pour=pose(.57),crab=cargoHatchLocal(design);
 assert(pour.crabs&&pour.hatch===1&&pour.position[0]===crab.x&&pour.position[2]===crab.z);
 for(let t=.48;t<.72;t+=.01)assert.equal(pose(t).hatch,1);
 const receiving=pose(.91),stowing=pose(.95);
 assert(close(receiving.position,pose(.90999).position));
 assert(stowing.feeder&&stowing.position[1]<receiving.position[1]);
 s.deckJob=at(job,.95);
 const r=reload(s),expected=job.catchKg;
 assert(deckWorkPose(r.deckJob,r,design).feeder);
 end(r);assert.equal(r.deck,9);assert.equal(r.pots.length,0);assert.equal(r.cargo,expected);
 const settled=end(reload(r));assert.equal(settled.deck,9);assert.equal(settled.cargo,expected);
});
