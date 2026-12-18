import test from 'node:test';
import assert from 'node:assert/strict';
import {dutchHarborSeason} from '../harbor-calendar.mjs';
import {buildDutchHarborSeason} from '../harbor-season-mesh.mjs';
import {dutchHarborArt} from '../dutch-harbor-blender-art.mjs';
import {buildBlenderSiteMesh} from '../geometry.mjs';
import {QUAY} from '../harbor.mjs';

test('decor follows real Alaska dates including year and timezone boundaries',()=>{
 for(const [stamp,expected] of [
  ['2026-12-01T08:59:59Z',null],['2026-12-01T09:00:00Z','christmas'],
  ['2027-01-07T08:59:59Z','christmas'],['2027-01-07T09:00:00Z',null],
  ['2027-06-22T18:00:00Z',null],['2027-06-23T18:00:00Z','midsummer'],
  ['2027-06-25T18:00:00Z','midsummer'],['2027-06-28T18:00:00Z',null],
  ['2027-10-24T18:00:00Z','halloween'],['2027-11-02T18:00:00Z',null],
 ]) assert.equal(dutchHarborSeason(new Date(stamp)),expected,stamp);
});

test('each seasonal decoration has finite geometry on the apron away from mooring',()=>{
 for(const kind of ['christmas','midsummer','halloween']){
  const data=buildDutchHarborSeason(kind);
  assert.ok(data.length>1000&&data.length<310000);
  assert.ok(data.every(Number.isFinite));
  for(let i=0;i<data.length;i+=11){
   const inland=-(data[i]-QUAY.x)*QUAY.ty+(data[i+2]-QUAY.y)*QUAY.tx;
   assert.ok(inland>15&&inland<25);
  }
 }
 assert.equal(buildDutchHarborSeason(null).length,0);
});

test('authored Dutch yard stays landside and uses the existing quay anchor',()=>{
 assert.ok(Math.hypot(dutchHarborArt.anchor[0]-QUAY.x,dutchHarborArt.anchor[1]-QUAY.y)<.001);
 for(const tile of dutchHarborArt.meshes){
  assert.ok(tile.bounds[1]>25);
  const data=buildBlenderSiteMesh(tile,dutchHarborArt.positionScale);
  assert.ok(data.length&&data.every(Number.isFinite));
  for(let i=0;i<data.length;i+=11)assert.ok(data[i+2]>25);
 }
});
