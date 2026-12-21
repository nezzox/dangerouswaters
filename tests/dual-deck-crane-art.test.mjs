import test from 'node:test';
import assert from 'node:assert/strict';
import {buildDualCraneArt,DUAL_CRANE_TIER_GAP,DUAL_CRANE_DECK_Y} from '../dual-deck-crane-art.mjs';
import {deckCraneRig} from '../deck-crane-rig.mjs';
import {parts} from '../dual-deck-crane-mesh.mjs';

const model=buildDualCraneArt();
const vertices=(a,f)=>{
 const out=[];
 for(let i=0;i<a.length;i+=11)out.push(f(a.subarray(i,i+11)));
 return out;
};
const minMax=(a,axis)=>{
 const x=vertices(a,p=>p[axis]);return [Math.min(...x),Math.max(...x)];
};

test('both Blender crane arms plug into the moving boom, bearings and telescope rig',()=>{
 const keys=['barrel','hinge','primary','rod','sheave','sleeve','swivel'];
 for(const arm of [model.lower,model.upper]){
  assert.deepEqual(Object.keys(arm).sort(),keys);
  for(const key of keys){
   const a=arm[key];assert(a instanceof Float32Array);assert.equal(a.length%33,0);assert(a.length>132);
   vertices(a,(p)=>{assert(p.every(Number.isFinite));assert(Math.abs(Math.hypot(...p.slice(3,6))-1)<1e-6);});
  }
  for(const key of ['primary','sleeve','barrel','rod']){
   const [start,end]=minMax(arm[key],0);
   assert(start>=-.002&&start<.05&&end>.97&&end<=1.002,key);
  }
  assert(Math.min(...minMax(arm.hinge,2))<-.3);
  assert(minMax(arm.sheave,0)[0]<0&&minMax(arm.sheave,0)[1]>0);
 }
 assert.notDeepEqual(model.lower.primary,model.upper.primary);
 assert(vertices(model.lower.swivel,p=>p[10]).some(v=>v>0));
 assert(vertices(model.upper.swivel,p=>p[10]).some(v=>v>0));
});

test('one pedestal fits a standard deck station, with centered gap for two distinct moving arms',()=>{
 for(const a of [model.pedestal,model.spacer]){
  const [foot,crown]=minMax(a,1);
  assert(foot>=-.002&&foot<.02&&crown>.97&&crown<=1.002);
  assert(Math.max(...vertices(a,p=>Math.hypot(p[0],p[2])))<.61);
 }
 assert.equal(DUAL_CRANE_DECK_Y,1.76);
 assert(DUAL_CRANE_TIER_GAP>=1.15&&DUAL_CRANE_TIER_GAP<=1.3);
 const lower=[-1.5,5.1,2.1],upper=[lower[0],lower[1]+DUAL_CRANE_TIER_GAP,lower[2]];
 const pull=[-7,6.6,4.6],set=[1,7.8,5.45];
 const a=deckCraneRig(lower,pull),b=deckCraneRig(upper,set);
 assert(Math.abs(a.heading-b.heading)>1.3);
 assert(b.elbow[1]>a.elbow[1]-.25);
 for(const [rig,target] of [[a,pull],[b,set]]){
  assert(rig.rams.flat(2).every(Number.isFinite));
  const tip=rig.extensions.at(-1).map((v,i)=>v+rig.axis[i]*Math.min(rig.sleeve,rig.reach));
  assert(Math.hypot(...target.map((q,i)=>q-tip[i]))<1e-8);
 }
 assert(Object.values(parts).flat().join('').length<425_000);
});
