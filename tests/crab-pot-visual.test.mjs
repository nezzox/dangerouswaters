import test from 'node:test';
import assert from 'node:assert/strict';
import {buildDeckEquipment,buildLiftedPot,buildRackPot} from '../geometry.mjs';

test('rack pot triangles carry dark steel, orange markers and open diagonal netting at modest budget',()=>{
 const mesh=buildRackPot(0);
 assert.equal(mesh.length%33,0);
 assert(mesh.length/33<=1500);
 const colorSet=new Set(), find=(i,x)=>Math.abs(mesh[i]-x)<1e-5;
 let forwardStrands=0,backwardStrands=0;
 for(let i=0;i<mesh.length;i+=33){
  colorSet.add(mesh.slice(i+6,i+9).join());
  if(!find(i+9,.93))continue; // net strips, not the welded bars or bait
  const dx=mesh[i+11]-mesh[i],dy=mesh[i+12]-mesh[i+1];
  if(Math.abs(dx)>.03&&Math.abs(dy)>.025){
   if(dx*dy>0)forwardStrands++;else backwardStrands++;
  }
 }
 assert(colorSet.size>=7);
 assert(forwardStrands>16&&backwardStrands>16);
 assert.notDeepEqual(mesh,buildRackPot(1));
});
test('hanging pots share rack geometry and retain the original eye anchor',()=>{
 const rack=buildRackPot(), lift=buildLiftedPot();
 assert.deepEqual(lift.subarray(0,rack.length),rack);
 assert.deepEqual(buildDeckEquipment().pot,lift);
 let highest=-Infinity;
 for(let i=rack.length;i<lift.length;i+=11){
  assert(Math.abs(lift[i])<.02&&Math.abs(lift[i+2])<.08);
  highest=Math.max(highest,lift[i+1]);
 }
 assert(Math.abs(highest-1.118)<.003,'eye surrounds the unchanged 1.10m hoist point');
});
