import {test} from 'node:test';import assert from 'node:assert/strict';
import {inverseTransform,identity,multiply,transform} from '../math3d.mjs';
import {insideHullWater,createDeckWater,stepDeckWater} from '../deck-water.mjs';
test('inverse hull transform remains correct with heave, pitch, roll and nonuniform ship scale',()=>{const m=transform(183,2,-847,.6,.2,-.3);for(let i=0;i<3;i++){m[i]*=1.8;m[4+i]*=1.2;m[8+i]*=1.1;}const result=multiply(m,inverseTransform(m));for(let i=0;i<16;i++)assert(Math.abs(result[i]-identity()[i])<.001);});
test('ocean is excluded from the hull interior but not the outside waves or above the bow tip',()=>{assert(insideHullWater([-6,3,0]));assert(!insideHullWater([-6,3,5]));assert(!insideHullWater([12,3,1]));assert(!insideHullWater([14,3,0]));});
test('green water only enters over the rail, stays thin and drains after the crest passes',()=>{const water=createDeckWater();for(let i=0;i<100;i++)stepDeckWater(water,0,0,.05);assert.equal(water.port,0);for(let i=0;i<100;i++)stepDeckWater(water,1.5,0,.05);assert(water.port>0&&water.port<=.09);assert.equal(water.starboard,0);const wet=water.port;for(let i=0;i<300;i++)stepDeckWater(water,0,0,.05);assert(water.port<wet*.01);const before={...water};stepDeckWater(water,2,2,0);assert.deepEqual(water,before);});
test('water masking follows the narrowing underwater hull instead of cutting a flat blue collar around it',()=>{assert(!insideHullWater([-6,-1.2,2.8]));assert(insideHullWater([-6,-1.2,1]));assert(insideHullWater([-6,.5,3]));assert(!insideHullWater([-6,-1.4,0]));});
test('a rising crest gives one bow impact; standing water and mooring cannot replay the knock',async()=>{
 const {createBowImpact,stepBowImpact}=await import('../deck-water.mjs');
 const bow=createBowImpact();
 assert.equal(stepBowImpact(bow,-1,.1,1,1),0);
 assert(stepBowImpact(bow,.55,.1,1,1)>.55);
 for(let i=0;i<35;i++)assert.equal(stepBowImpact(bow,.8,.1,1,1),0);
 assert.equal(stepBowImpact(bow,-1,.1,1,1),0);
 assert.equal(stepBowImpact(bow,.65,0,1,1),0);
 assert.equal(stepBowImpact(bow,.65,.1,0,1),0,'no impacts when moored');
 assert.equal(stepBowImpact(bow,.65,.1,1,1),0,'no synthesized impact on resuming');
 assert.equal(stepBowImpact(bow,-.4,.1,1,1),0);
 assert(stepBowImpact(bow,.65,.1,1,1)>.55);
});
test('flat bow sheets stay inside the actual hull, and raised foredecks keep the working-deck mask',async()=>{
 const {STARTER,BOATS}=await import('../catalog.mjs');
 const {buildDeckWash}=await import('../geometry.mjs');
 const {hullWidthAt}=await import('../fenders.mjs');
 const wash=buildDeckWash(STARTER,true);
 let found=false;
 for(let i=0;i<wash.length;i+=11)if(wash[i]>=7.5){
  assert(Math.abs(wash[i+2])<=hullWidthAt(wash[i],STARTER));
  found=true;
 }
 assert(found);
 const high=BOATS.find(b=>b.powertrain==='electric');
 assert.equal(buildDeckWash(high,true).length,buildDeckWash(high).length);
});
