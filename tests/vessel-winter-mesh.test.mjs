import test from 'node:test';
import assert from 'node:assert/strict';
import {boatById} from '../catalog.mjs';
import {buildVisualVessel} from '../geometry.mjs';
import {buildVesselWinterMesh,winterDepositLevels} from '../vessel-winter-mesh.mjs';

test('snow piles are tied to the cold weather, ice geometry to the existing ice state',()=>{
 assert.deepEqual(winterDepositLevels({snow:1,temperature:5},0),{snow:0,ice:0});
 assert.deepEqual(winterDepositLevels({snow:.85,temperature:-7},0),{snow:3,ice:0});
 assert.deepEqual(winterDepositLevels({snow:0,temperature:2},.8),{snow:0,ice:3});
 assert.deepEqual(winterDepositLevels({snow:0,temperature:-8},.3),{snow:1,ice:1});
 assert.deepEqual(winterDepositLevels({},NaN),{snow:0,ice:0});
});
test('Nordvind and Icebound get deterministic, bounded raised roof drifts and rail ice',()=>{
 for(const id of ['nordvind','boat-7-1']){
  const design=boatById(id),raw=buildVisualVessel(0,design),winter=buildVesselWinterMesh(raw,design),again=buildVesselWinterMesh(raw,design);
  for(const kind of ['snow','ice']){
   assert.equal(winter[kind].length,3);
   for(const [index,batch] of winter[kind].entries()){
    assert.equal(batch.length%33,0);
    assert.ok(batch.length>0&&batch.length<160000);
    assert.deepEqual(batch,again[kind][index]);
    assert.ok(batch.every(Number.isFinite));
    const heights=batch.filter((_,k)=>k%11===1);
    assert.ok(Math.max(...heights)-Math.min(...heights)>.07);
    if(kind==='snow'){if(index===0)assert.ok(Math.max(...heights)>5,'drifts on wheelhouse');}
    else assert.ok(Math.min(...heights)<2.95,'ice hangs below the rail');
   }
  }
  assert.notDeepEqual(winter.snow[0],winter.ice[0]);
 }
});
