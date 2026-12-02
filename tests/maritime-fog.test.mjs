import test from 'node:test';
import assert from 'node:assert/strict';
import {seaFogStrength,rivalReveal,buoyReveal} from '../maritime-fog.mjs';
import {rivalAudibility,rivalSoundMix} from '../soundscape.mjs';

const dense={fog:.9},clear={fog:0},stateAt=d=>({x:0,y:0,heading:0,rivalVessel:{x:d,y:0,throttle:.8}});
test('clear and light haze do not hide Volkov or the buoy',()=>{
 assert.equal(seaFogStrength({fog:.4}),0);
 assert.deepEqual(rivalReveal(700,clear),{hull:1,lamps:1,label:1});
 assert.deepEqual(buoyReveal(900,clear),{hull:1,flash:1,label:1});
});
test('in dense fog Volkov arrives as distant diesel, then silhouette, then working lights',()=>{
 assert.equal(rivalReveal(680,dense).hull,0);
 assert(rivalAudibility(stateAt(680),dense)>.09);
 assert.equal(rivalSoundMix(stateAt(680),dense).detail,0);
 const silhouette=rivalReveal(195,dense);
 assert(silhouette.hull>.75);
 assert.equal(silhouette.lamps,0);
 assert.equal(silhouette.label,0);
 assert.deepEqual(rivalReveal(32,dense),{hull:1,lamps:1,label:1});
 assert.equal(rivalAudibility(stateAt(1050),dense),0);
 assert.equal(rivalAudibility({...stateAt(100),paused:true},dense),0);
});
test('opposite sides pan the approaching diesel in opposite directions',()=>{
 const s=stateAt(250);
 assert(rivalSoundMix({...s,rivalVessel:{...s.rivalVessel,x:0,y:250}},dense).pan>.65);
 assert(rivalSoundMix({...s,rivalVessel:{...s.rivalVessel,x:0,y:-250}},dense).pan<-.65);
});
test('in fog a blinking buoy is a light before it is a labeled object',()=>{
 assert.deepEqual(buoyReveal(600,dense),{hull:0,flash:0,label:0});
 const firstFlash=buoyReveal(210,dense);
 assert(firstFlash.flash>.5);
 assert.equal(firstFlash.hull,0);
 assert.equal(firstFlash.label,0);
 assert.deepEqual(buoyReveal(40,dense),{hull:1,flash:1,label:1});
});
