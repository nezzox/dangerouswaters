import test from 'node:test';
import assert from 'node:assert/strict';
import {planarMirror,planarDirection} from '../cinematic-planar.mjs';
test('mirror at quay height and a tilted deck preserves in-plane components',()=>{
 assert.deepEqual(planarMirror([2,10,3],[0,1,0,-6]),[2,2,3]);
 const n=Math.SQRT1_2,p=[n,n,0,-3],at=[4,5,7];
 const mirrored=planarMirror(at,p);
 assert(Math.abs(n*mirrored[0]+n*mirrored[1]-3+(n*at[0]+n*at[1]-3))<1e-10);
 assert(planarMirror(mirrored,p).every((v,i)=>Math.abs(v-at[i])<1e-10));
 assert.deepEqual(planarDirection([0,1,0],[0,1,0,-6]),[0,-1,0]);
});
