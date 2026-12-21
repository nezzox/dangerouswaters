import {test} from 'node:test';
import assert from 'node:assert/strict';
import {HANDOFF_MISSIONS,handoffLimits,handoffPoseAt} from '../harbor-handoff-mission.mjs';
import {createGame} from '../simulation.mjs';
import {restoreBerth,berthsAt,QUAY,serviceApproach} from '../harbor.mjs';
import {ST_PAUL_QUAY,clearWater} from '../world.mjs';
import {planSeaRoute,seaLane} from '../navigation.mjs';
import {hullContact} from '../vessel-collision.mjs';
import {vesselStats} from '../career.mjs';

const f=HANDOFF_MISSIONS.handoff;
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const start=(hour=20,id='night-1')=>{
 const s=Object.assign(createGame(),{hour,paused:false});
 const m={kind:'handoff',id,acceptedAt:s.hour,deadline:s.hour+f.duration};
 const notices=[],rewards=[],failures=[];
 const ctx={weather:{waves:2},notify:x=>notices.push(x),complete:bonus=>rewards.push(f.reward+bonus),fail:x=>failures.push(x)};
 assert(f.start(s,m,ctx));
 return {s,m,ctx,notices,rewards,failures};
};
function match(s,m){
 const {boat,alongside}=handoffLimits(s,m);
 Object.assign(s,alongside,{heading:boat.heading,speed:boat.speed,moored:null,autopilot:null,deckJob:null});
}
function moor(s,q){
 const m=restoreBerth(berthsAt(q)[0],s.career.boat);
 assert(m);
 Object.assign(s,m,{moored:m,speed:0,deckJob:null});
}

test('night window recurs at game 20:00–06:00, with a continuous route through safe offshore water',()=>{
 for(const id of ['one','two','three','four']){
  const {s,m,ctx}=start(10,id);
  const approach=serviceApproach(QUAY),route=planSeaRoute(approach,m.target);
  assert(route,`safe route from Dutch to ${m.id}`);
  assert(route.every((p,i)=>seaLane(i?route[i-1]:approach,p,28)));
  for(let h=0;h<=24;h+=.125){
   const b=handoffPoseAt(m,h);assert(clearWater(b.x,b.y,42));
  }
  assert(d(handoffPoseAt(m,5.999),handoffPoseAt(m,6.001))<1);
  assert(d(handoffPoseAt(m,19.999),handoffPoseAt(m,20.001))<1);
  assert(d(handoffPoseAt(m,1),handoffPoseAt(m,25))<1e-8);
  assert.equal(m.opensAt,20);
  match(s,m);f.tick(s,m,1,ctx);assert.equal(m.actions.length,0);
  assert.equal(f.act(s,m,ctx,'transfer'),false);
  for(const [h,open] of [[19.999,false],[20,true],[23.5,true],[29.999,true],[30,false],[44,true]]){
   s.hour=h;match(s,m);f.tick(s,m,1,ctx);assert.equal(handoffLimits(s,m).windowOpen,open);
   assert.equal(m.actions.length,open?1:0);
  }
 }
});

test('wrong side, intersecting hulls, course, high speed and autopilot cannot start a transfer',()=>{
 const {s,m,ctx}=start(),safe=handoffLimits(s,m);
 match(s,m);
 assert.equal(hullContact(s,vesselStats(s),safe.boat,vesselStats({career:{boat:safe.boat.boat}})),null);
 for(const alter of [
  ()=>Object.assign(s,{x:2*safe.boat.x-s.x,y:2*safe.boat.y-s.y}),
  ()=>Object.assign(s,{x:safe.boat.x,y:safe.boat.y}),
  ()=>{s.speed=4;},()=>{s.speed=0;},()=>{s.heading+=Math.PI;},()=>{s.autopilot={};}
 ]){
  match(s,m);alter();
  assert.equal(f.act(s,m,ctx,'transfer'),false);
 }
 match(s,m);ctx.weather.waves=7;assert.equal(f.act(s,m,ctx,'transfer'),false);
 ctx.weather.waves=2;assert(f.act(s,m,ctx,'transfer'));
});

test('crane advances while both hulls travel together, resumes from save, and pays only at Dutch',()=>{
 let {s,m,ctx,rewards}=start(22);
 match(s,m);assert(f.act(s,m,ctx,'transfer'));
 const startPose={...s},stages=[];
 for(let i=0;i<24&&m.phase==='transfer';i++){
  s.hour+=1/45;match(s,m);assert(f.tick(s,m,1,ctx));
  stages.push(m.pose.phase);
  if(i===5){
   const raw={...m,target:{x:1,y:2},handoffBoat:null,pose:null};
   m=f.read(JSON.parse(JSON.stringify(raw)));
   assert.equal(m.phase,'transfer');assert(m.pose.progress>.35&&m.pose.progress<.6);
  }
 }
 assert.equal(m.phase,'return');
 assert(d(s,startPose)>15,'boat actually moved during transfer');
 for(const phase of ['hook','lift','swing','lower','secure'])assert(stages.includes(phase));
 assert.equal(m.target.label,'Dutch Harbor');
 assert.equal(rewards.length,0);
 moor(s,ST_PAUL_QUAY);assert.equal(f.dock(s,m,'st-paul',ctx),false);
 Object.assign(s,serviceApproach(QUAY),{moored:null});assert.equal(f.dock(s,m,'dutch',ctx),false);
 moor(s,QUAY);assert(f.dock(s,m,'dutch',ctx));assert.equal(f.dock(s,m,'dutch',ctx),false);
 assert.deepEqual(rewards,[1100000]);
});

test('invalid geometry aborts safely, preserves player controls, and a missed window retries next night',()=>{
 const {s,m,ctx,notices,failures}=start(20);
 match(s,m);assert(f.act(s,m,ctx,'transfer'));
 for(let i=0;i<4;i++){s.hour+=1/45;match(s,m);f.tick(s,m,1,ctx);}
 assert(m.pose.progress>0);
 for(let i=0;i<3;i++){s.hour+=1/45;match(s,m);s.heading+=Math.PI/2;const before={...s};f.tick(s,m,1,ctx);assert.deepEqual(s,before);}
 assert.equal(m.phase,'intercept');assert.equal(m.transferSeconds,0);
 s.hour=29.99;match(s,m);assert(f.act(s,m,ctx,'transfer'));
 s.hour=30.01;match(s,m);f.tick(s,m,1,ctx);
 assert.equal(m.phase,'intercept');
 assert.equal(m.opensAt,44);
 s.hour=44.2;match(s,m);assert(f.act(s,m,ctx,'transfer'));
 s.hour=m.deadline;f.tick(s,m,1,ctx);f.tick(s,m,1,ctx);
 assert.equal(m.phase,'failed');assert.equal(failures.length,1);assert.equal(notices.length,2);
});
