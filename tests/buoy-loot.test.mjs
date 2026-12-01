import test from 'node:test';
import assert from 'node:assert/strict';
import {BUOY_FINDS,buoyFindAt,buoyFindById} from '../buoy-loot.mjs';

test('marked pots have 120 distinct finds with English and Swedish text',()=>{
 assert.equal(BUOY_FINDS.length,120);
 for(const key of ['id','name','description']){
  for(const locale of key==='id'?[null]:['en','sv']){
   const values=BUOY_FINDS.map(find=>locale?find[key][locale]:find[key]);
   assert(values.every(value=>typeof value==='string'&&value.trim().length>0));
   assert.equal(new Set(values).size,BUOY_FINDS.length);
  }
 }
 assert.equal(buoyFindById('old-shoe').value,0);
 const added=BUOY_FINDS.slice(20);
 assert.equal(added.length,100);
 assert(added.every(find=>Number.isSafeInteger(find.value)&&find.value>=10&&find.value<=1000000));
 assert.equal(Math.min(...added.map(f=>f.value)),10);
 assert.equal(Math.max(...added.map(f=>f.value)),1000000);
 assert(buoyFindById('gold-payroll-chest').weight<buoyFindById('bent-teaspoon').weight/100);
 assert(BUOY_FINDS.some(find=>find.value>=1000));
 assert(new Set(BUOY_FINDS.map(find=>find.value)).size>=10);
});

test('each finite roll stays within the catalogue, and each save ID resolves to the same entry',()=>{
 const total=BUOY_FINDS.reduce((n,f)=>n+f.weight,0);let span=0;
 for(let i=0;i<BUOY_FINDS.length;i++){
  const find=buoyFindAt((span+BUOY_FINDS[i].weight/2)/total);
  span+=BUOY_FINDS[i].weight;
  assert.equal(find,BUOY_FINDS[i]);
  assert.equal(buoyFindById(find.id),find);
 }
 assert.equal(buoyFindAt(0),BUOY_FINDS[0]);
 assert.equal(buoyFindAt(-1),BUOY_FINDS[0]);
 assert.equal(buoyFindAt(1),BUOY_FINDS.at(-1));
 assert.equal(buoyFindAt(2),BUOY_FINDS.at(-1));
 for(const invalid of [NaN,Infinity,-Infinity,null,undefined,'0.5'])assert.equal(buoyFindAt(invalid),null);
 for(const invalid of [null,undefined,'', '__proto__','unlisted'])assert.equal(buoyFindById(invalid),null);
});

test('the catalogue and both nested text tables cannot be mutated',()=>{
 assert(Object.isFrozen(BUOY_FINDS));
 for(const find of BUOY_FINDS){
  assert(Object.isFrozen(find));
  assert(Object.isFrozen(find.name));
  assert(Object.isFrozen(find.description));
 }
});
