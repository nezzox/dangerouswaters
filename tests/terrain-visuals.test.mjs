import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {buildGeography} from '../geography-mesh.mjs';
import {DUTCH_QUAY,MATTHEW_QUAY,ST_PAUL_DIESEL} from '../world.mjs';
import {meshFragment} from '../scene-shaders.mjs';

const targets=[
 [DUTCH_QUAY,193356,'127cd24944b45013a3649a5083f93a89e0a2105212c92044c6ed14d0fb2c9ed4'],
 [MATTHEW_QUAY,6,'3618e7090baa4f99f97daca847d30167e1f12cb24129fac424c2077e8c294d84'],
 [ST_PAUL_DIESEL,21,'42d17ad22cbcee21d3e202cebf17419b24380ebcdd7935d039a40e34379bb106'],
];
test('terrain rendering at three coastal locations keeps the original geographic vertices',()=>{
 for(const [p,count,sha] of targets){
  const data=buildGeography(p.x,p.y),hash=createHash('sha256'),tmp=new Float32Array(3);
  let actual=0;
  for(let i=0;i<data.length;i+=11)if(data[i+10]===-1&&data[i+4]>.0001){
   tmp.set(data.subarray(i,i+3));hash.update(new Uint8Array(tmp.buffer));actual++;
  }
  assert.equal(actual,count);assert.equal(hash.digest('hex'),sha);
 }
});
test('ground smoothing shades shared Dutch vertices but does not touch bank and pier materials',()=>{
 const data=buildGeography(DUTCH_QUAY.x,DUTCH_QUAY.y);
 let graded=0;
 for(let i=0;i<data.length;i+=33)if(data[i+10]===-1&&data[i+4]>.1&&data[i+1]>22){
  const a=data[i+4],b=data[i+15],c=data[i+26];
  if(Math.max(a,b,c)-Math.min(a,b,c)>.03)graded++;
 }
 assert.ok(graded>200,'expected continuous shading on several hundred DEM faces');
});
test('terrain has wet rocky shore and regional vegetation shader branches',()=>{
 assert.match(meshFragment,/terrainWaterline/);
 assert.match(meshFragment,/regionalLichen/);
 assert.match(meshFragment,/terrainRockBeds/);
});
