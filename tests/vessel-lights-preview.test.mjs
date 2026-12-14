import test from 'node:test';
import assert from 'node:assert/strict';
import {buildVisualVessel} from '../geometry.mjs';
import {boatById,STARTER} from '../catalog.mjs';
import {workLights} from '../deck-effects.mjs';

test('Blender gauges of both vessels retain the original local search and flood emitters',()=>{
 for(const vessel of [STARTER,boatById('boat-7-1'),boatById('boat-7-10')]){
  const mesh=buildVisualVessel(0,vessel),glass=[];
  for(let i=0;i<mesh.length;i+=11)if(mesh[i+10]>1.65)glass.push([mesh[i],mesh[i+1],mesh[i+2]]);
  for(const driver of workLights(vessel)){
   assert(glass.some(p=>Math.hypot(...p.map((axis,i)=>axis-driver.origin[i]))<.01),vessel.id+' optic must stay at the original 3D light source');
   const nearby=glass.filter(p=>Math.hypot(...p.map((axis,i)=>axis-driver.origin[i]))<.23);
   assert(nearby.length>12,vessel.id+' needs an actual emitted lens, not an isolated calibration point');
  }
 }
});
