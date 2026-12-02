import test from 'node:test';
import assert from 'node:assert/strict';
import {deckMonitorCamera,createDeckCadence} from '../deck-monitor.mjs';
import {STARTER,BOATS} from '../catalog.mjs';
import {workX,deckFrame,isSplitBow,SPLIT_BOW,isSkybridge,isNightglass,NIGHTGLASS_LIFT,NIGHTGLASS_HATCH,NIGHTGLASS_CRANE} from '../vessel-profile.mjs';
import {identity,transform,project} from '../math3d.mjs';

test('secondary view follows the actual working side of every hull',()=>{
 for(const b of [STARTER,...BOATS]){
  for(const side of b.hauler==='both'?[-1,1]:[1]){
   const camera=deckMonitorCamera(identity(),b,side);
   assert(camera.eye.every(Number.isFinite),b.id);
   assert(Math.sign(camera.target[0]-camera.eye[0])===Math.sign((isNightglass(b)||isSplitBow(b)?8:isSkybridge(b)?0:workX(b,-8))-camera.eye[0]),b.id);
   const p=project(camera.vp,isSplitBow(b)?[SPLIT_BOW.winch[0],2.65,SPLIT_BOW.winch[2]]:isNightglass(b)?[NIGHTGLASS_LIFT.x,2,NIGHTGLASS_LIFT.z]:[workX(b,-5),2,side*3],320,180);
   assert(p.visible&&p.x>=0&&p.x<=320&&p.y>=0&&p.y<=180,b.id);
   const hoist=project(camera.vp,isSplitBow(b)?[SPLIT_BOW.dropX,4,0]:isNightglass(b)?[NIGHTGLASS_CRANE.drop[0],4,NIGHTGLASS_CRANE.drop[2]]:b.hauler==='stern'?[-13.5,4,0]:[workX(b,-3.1),4,side*5.6],320,180);
   assert(hoist.visible&&hoist.x>=0&&hoist.x<=320&&hoist.y>=0&&hoist.y<=180,b.id+' hoist '+JSON.stringify(hoist));
  }
  const odd=deckMonitorCamera(deckFrame(transform(14,3,-8,1,.2,.3),b),b,1);
  assert.notDeepEqual(odd.eye,deckMonitorCamera(identity(),b,1).eye,b.id);
 }
});
test('an island bridge frames the starboard deck from its own off-center wheelhouse',()=>{
 const b=BOATS.find(b=>b.hullStyle==='island');
 const camera=deckMonitorCamera(identity(),b,1);
 assert(camera.eye[2]>1.5);
 const p=project(camera.vp,[-5,2,1.5],320,180);
 assert(p.visible&&p.x>=0&&p.x<=320&&p.y>=0&&p.y<=180);
});
test('full-size fitted hulls keep both crane consoles and active hoists in the live view',()=>{
 for(const b of BOATS.filter(b=>b.hullStyle)){
  const scale=[b.length/24,1+(b.length-24)*.012,b.beam/7.6],frame=identity();
  for(let i=0;i<3;i++)frame[5*i]=scale[i];
  for(const side of b.hauler==='both'?[-1,1]:[1]){
   const camera=deckMonitorCamera(frame,b,side);
   for(const at of isSplitBow(b)?[SPLIT_BOW.control,SPLIT_BOW.winch,[SPLIT_BOW.dropX,3.8,0]]:isNightglass(b)?[[NIGHTGLASS_LIFT.x,1.7,NIGHTGLASS_LIFT.z],[NIGHTGLASS_HATCH.x,1.7,NIGHTGLASS_HATCH.z],NIGHTGLASS_CRANE.control]:[[-5,1.77,side*3],[-1.7,2.85,side*2.1],[-3.1,4,side*5.6]]){
    const p=project(camera.vp,at.map((v,i)=>v*scale[i]),320,180);
    assert(p.visible&&p.x>=0&&p.x<=320&&p.y>=0&&p.y<=180,b.name+' '+side+' '+at);
   }
  }
 }
});
test('camera cadence is 20 fps at a 60 Hz render rate and never catches up in a burst',()=>{
 const due=createDeckCadence();let frames=0;
 for(let i=0;i<60;i++)if(due(i*1000/60))frames++;
 assert.equal(frames,20);
 assert(due(45000));assert(!due(45001));
});
test('bow watch keeps a low forward view of both the crest and the stem regardless of work deck orientation',()=>{
 for(const b of [STARTER,...BOATS]){
  const camera=deckMonitorCamera(identity(),b,0,'bow',identity());
  assert(camera.eye[0]>4&&camera.eye[0]<12&&camera.target[0]>camera.eye[0],b.id);
  for(const p of [[15,3.8,0],[95,8,0],[450,0,0]]){
   const q=project(camera.vp,p,320,180);
   assert(q.visible&&q.x>=0&&q.x<=320&&q.y>=0&&q.y<=180,b.id+' '+p);
  }
  const moving=transform(15,-3,25,.6,-.23,.25);
  assert.notDeepEqual(deckMonitorCamera(deckFrame(moving,b),b,0,'bow',moving).eye,camera.eye,b.id);
 }
});
