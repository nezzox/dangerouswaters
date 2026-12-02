import test from 'node:test';
import assert from 'node:assert/strict';
import {atmosphereAt} from '../atmosphere.mjs';

test('the game clock moves the direction of sunlight through dawn, noon and dusk',()=>{
 const dawn=atmosphereAt(6),noon=atmosphereAt(12),dusk=atmosphereAt(18);
 assert.ok(dawn[0]>0 && dusk[0]<0);
 assert.ok(noon[1]>.6 && noon[1]>dawn[1]);
 for(const value of [dawn,noon,dusk]) assert.ok(Math.abs(Math.hypot(...value.slice(0,3))-1)<1e-6);
});

test('twilight is limited to the shoulders of the day and wraps on the world clock',()=>{
 assert.ok(atmosphereAt(6)[3]>.9);
 assert.ok(atmosphereAt(18)[3]>.9);
 assert.equal(atmosphereAt(2)[3],0);
 assert.equal(atmosphereAt(12)[3],0);
 assert.deepEqual(atmosphereAt(30),atmosphereAt(6));
 assert.deepEqual(atmosphereAt(-6),atmosphereAt(18));
 assert.ok(atmosphereAt(NaN).every(Number.isFinite));
});
