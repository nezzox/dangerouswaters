import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {oceanVertex,oceanFragment,foamFragment} from '../scene-shaders.mjs';

test('port shelter is a fragment-only treatment, separate from the shared wave field',()=>{
 assert.match(oceanFragment,/float harborShelter\(/);
 assert.match(oceanFragment,/vec2 opticalSlope=/);
 assert.match(oceanFragment,/reflectionRoughness/);
 assert.doesNotMatch(oceanVertex,/harborShelter|opticalSlope|reflectionRoughness/);
 assert.match(oceanVertex,/oceanHeight\(vWaterLocal\)\+wakeAt/);
});

test('foam stays within existing wake ribbons and uses a filtered lace pattern',()=>{
 assert.match(foamFragment,/laceCoverage/);
 assert.match(foamFragment,/vSurface\.y\*edge/);
 assert.match(foamFragment,/fwidth/);
 assert.match(foamFragment,/insideHullWater/);
});
