import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BOATS,STARTER} from '../catalog.mjs';
import {buildVessel} from '../geometry.mjs';
import {workLights,exhaustOutlets,haulEffects,deckDamageMix} from '../deck-effects.mjs';
import {deckSign} from '../vessel-profile.mjs';

test('lamp origins are attached to emitter lenses on every catalog geometry',()=>{
 for(const b of [STARTER,...BOATS]){
  const lamps=workLights(b),geometry=buildVessel(0,b),emitter=[];
  for(let i=0;i<geometry.length;i+=11)if(geometry[i+10]>1.65)emitter.push([geometry[i],geometry[i+1],geometry[i+2]]);
  assert.equal(lamps.filter(l=>l.deck).length,2,b.name);
  for(const l of lamps){
   const origin=l.origin.map((v,i)=>i===0?v*deckSign(b):v);
   assert(emitter.some(p=>Math.hypot(...p.map((v,i)=>v-origin[i]))<.032),b.name+' glow detached from lens');
   if(l.deck){assert(l.direction[1]<-.4);assert(l.origin[0]<l.attachment[0]||b.forwardWork);}
  }
 }
});
test('stack outlets match the open mesh and never appear on electric boats',()=>{
 for(const b of [STARTER,...BOATS]){
  const outlets=exhaustOutlets(b);
  if(b.powertrain==='electric'){assert.deepEqual(outlets,[],b.id);continue;}
  assert(outlets.length>=1,b.id);
  const a=buildVessel(0,b);
  for(const [x,y,z] of outlets){
   let match=false;for(let i=0;i<a.length;i+=11)if(Math.hypot(a[i]-x*deckSign(b),a[i+1]-y,a[i+2]-z)<.23){match=true;break;}
   assert(match,b.id);
  }
 }
});
test('haul drains on lifting and plays impact only at the end of stowing',()=>{
 assert.equal(haulEffects({kind:'deploy',elapsed:2,duration:10}).drain,0);
 assert.equal(haulEffects({kind:'haul',elapsed:1,duration:10,grapple:true}).drain,0);
 assert(haulEffects({kind:'haul',elapsed:2.5,duration:10}).drain>.7);
 assert.equal(haulEffects({kind:'haul',elapsed:8,duration:10}).drain,0);
 assert(!haulEffects({kind:'haul',elapsed:9.6,duration:10}).impact);
 assert(haulEffects({kind:'haul',elapsed:9.95,duration:10}).impact);
});
test('wear changes audio and visuals only for the affected component',()=>{
 assert.deepEqual(deckDamageMix({}),{engine:0,winch:0,crane:0});
 assert.deepEqual(deckDamageMix({systemDamage:{engine:{stage:'patched'},winch:{stage:'warning'},crane:{stage:'failed'}}}),{engine:1,winch:.38,crane:1});
});
