import test from 'node:test';
import assert from 'node:assert/strict';
import {boatById} from '../catalog.mjs';
import {buildVisualVessel} from '../geometry.mjs';

test('Nordvind and Icebound tag only authored wheelhouse glass, leaving lamps emissive',()=>{
 for(const id of ['nordvind','boat-7-1']){
  const data=buildVisualVessel(0,boatById(id));let panes=0,lights=0;
  for(let i=0;i<data.length;i+=11){
   if(data[i+10]>1.1)lights++;
   if(Math.abs(data[i+10]+.12)>.001)continue;
   panes++;
   assert.ok(data[i+9]<.145);
   assert.ok(data[i+1]>3.5&&data[i+1]<7.2);
   assert.ok(data[i+6]<.18&&data[i+7]>data[i+6]&&data[i+8]>=data[i+7]);
  }
  assert.ok(panes>=24&&lights>0,id);
 }
});
