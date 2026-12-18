import test from 'node:test';
import assert from 'node:assert/strict';
import {OLD_HARBOR_QUAY,ST_PAUL_QUAY} from '../world.mjs?v=0.18.132';
import {quayPoint} from '../harbor.mjs?v=0.18.132';
import {serviceHarborDepth} from '../service-harbor-depth.mjs?v=0.18.132';
import {depthAt} from '../simulation.mjs?v=0.18.132';
test('the service basins show chart-derived shallow game depths rather than open-ocean estimates',()=>{
 for(const quay of [ST_PAUL_QUAY,OLD_HARBOR_QUAY]){
  const berth=quayPoint(0,-12,quay);
  const local=serviceHarborDepth(berth.x,berth.y);
  assert.ok(local>=1&&local<35,String(local));
  assert.equal(depthAt(berth.x,berth.y),Math.round(local));
 }
 assert.equal(serviceHarborDepth(50,50),null);
 assert.ok(depthAt(50,50)>35);
});
