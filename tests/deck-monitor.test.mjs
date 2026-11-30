import test from 'node:test';
import assert from 'node:assert/strict';
import {deckMonitorCamera,createDeckCadence} from '../deck-monitor.mjs';
import {STARTER,BOATS} from '../catalog.mjs';
import {workX,deckFrame} from '../vessel-profile.mjs';
import {identity,transform,project} from '../math3d.mjs';

test('secondary view follows the actual working side of all 131 hulls',()=>{
 for(const b of [STARTER,...BOATS]){
  for(const side of b.hauler==='both'?[-1,1]:[1]){
   const camera=deckMonitorCamera(identity(),b,side);
   assert(camera.eye.every(Number.isFinite),b.id);
   assert(Math.sign(camera.target[0]-camera.eye[0])===Math.sign(workX(b,-8)-camera.eye[0]),b.id);
   const p=project(camera.vp,[workX(b,-5),2,side*3],320,180);
   assert(p.visible&&p.x>=0&&p.x<=320&&p.y>=0&&p.y<=180,b.id);
   const hoist=project(camera.vp,b.hauler==='stern'?[-13.5,4,0]:[workX(b,-3.1),4,side*5.6],320,180);
   assert(hoist.visible&&hoist.x>=0&&hoist.x<=320&&hoist.y>=0&&hoist.y<=180,b.id+' hoist '+JSON.stringify(hoist));
  }
  const odd=deckMonitorCamera(deckFrame(transform(14,3,-8,1,.2,.3),b),b,1);
  assert.notDeepEqual(odd.eye,deckMonitorCamera(identity(),b,1).eye,b.id);
 }
});
test('camera cadence is 20 fps at a 60 Hz render rate and never catches up in a burst',()=>{
 const due=createDeckCadence();let frames=0;
 for(let i=0;i<60;i++)if(due(i*1000/60))frames++;
 assert.equal(frames,20);
 assert(due(45000));assert(!due(45001));
});
