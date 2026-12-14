import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {RIPRAP} from '../dutch-riprap-data.mjs';
import {buildGeography} from '../geography-mesh.mjs';
import {QUAY} from '../harbor.mjs';

test('Blender bank stones have varied facets and bounded hulls',()=>{
 assert.ok(RIPRAP.length>=6);
 for(const {vertices,faces} of RIPRAP){
  assert.ok(faces.length>=22&&faces.length<=54);
  assert.ok(vertices.flat().every(Number.isFinite));
  assert.ok(vertices.every(([x,y,z])=>Math.hypot(x,z)<1.07&&y>-.74&&y<1.01));
  assert.ok(faces.every(f=>f.length===3&&f.every(i=>i>=0&&i<vertices.length)));
 }
});

test('nearby Dutch Harbor render mesh receives textured riprap',()=>{
 const mesh=buildGeography(QUAY.x,QUAY.y,500,true);
 let riprapVertices=0;
 for(let i=10;i<mesh.length;i+=11)if(Math.abs(mesh[i]+2.35)<.00001)riprapVertices++;
 assert.ok(riprapVertices>1200);
 assert.ok(riprapVertices<145000);
});
