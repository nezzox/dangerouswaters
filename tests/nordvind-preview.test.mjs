import test from 'node:test';
import assert from 'node:assert/strict';
import * as geometry from '../geometry.mjs';
import { STARTER, BOATS } from '../catalog.mjs';

test('Blender Nordvind preview has finite points, unit normals and preserves the working vessel envelope',()=>{
 const boat=geometry.buildVisualVessel(8,STARTER);
 assert.equal(boat.length%33,0);
 assert.notDeepEqual(boat,geometry.buildVessel(8,STARTER));
 let min=0,max=0,deck=0,bridge=0;
 for(let i=0;i<boat.length;i+=11){
  assert(boat.subarray(i,i+11).every(Number.isFinite));
  assert(Math.abs(Math.hypot(...boat.subarray(i+3,i+6))-1)<1e-5);
  min=Math.min(min,boat[i]);max=Math.max(max,boat[i]);
  if(Math.abs(boat[i+1]-1.7)<.025)deck++;
  if(boat[i+1]>6.15&&boat[i]<7&&boat[i]>0)bridge++;
 }
 assert(min< -12&&min> -12.45&&max>12&&max<12.5);
 assert(deck>100&&bridge>80);
});
test('unconverted boat geometry stays byte-for-byte identical',()=>{
 for(const b of [BOATS[0],BOATS[10],BOATS.at(-1)])assert.deepEqual(geometry.buildVisualVessel(3,b),geometry.buildVessel(3,b));
});
test('Icebound replaces the wheelhouse and preserves its hull and crew work mounts',()=>{
 const design=BOATS.find(b=>b.id==='boat-7-1'),original=geometry.buildVessel(8,design),outfit=geometry.buildVisualVessel(8,design);
 assert.notDeepEqual(outfit,original);
 assert(outfit.length>original.length+10000);
 const belowDeck=mesh=>{
  const vertices=[];
  for(let i=0;i<mesh.length;i+=33)if([1,12,23].every(k=>mesh[i+k]<1.7))vertices.push(...mesh.subarray(i,i+33));
  return vertices;
 };
 assert.deepEqual(belowDeck(outfit),belowDeck(original));
 let panes=0;
 for(let i=0;i<outfit.length;i+=11){
  assert(outfit.subarray(i,i+11).every(Number.isFinite));
  assert(Math.abs(Math.hypot(...outfit.subarray(i+3,i+6))-1)<1e-5);
  if(outfit[i]>0.25&&outfit[i]<6.5&&outfit[i+1]>4.3&&outfit[i+1]<5.78&&Math.abs(outfit[i+9]-.12)<1e-5)panes++;
 }
 assert(panes>60,'the cabin must have actual heated marine glazing on all sides');
});
