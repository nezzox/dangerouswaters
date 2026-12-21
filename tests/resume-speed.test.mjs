import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,handlePot,pickupAllPots,setAutopilot,step} from '../simulation.mjs';
import {restoreSeason,seasonJSON} from '../saves.mjs';

const K=1.94384;
function sea(){
 const s=Object.assign(createGame(),{x:-32000,y:-44000,heading:0,paused:false,hour:15,weatherOverride:'calm',desiredKnots:4,speed:4/K});
 s.career.nextIncident=1e9;
 return s;
}
function haul(s){
 s.deck--;
 s.pots=[{id:1,x:s.x,y:s.y+27,setAt:7}];
 handlePot(s,1,{lineRandom:()=>.9});
 assert.equal(s.deckJob?.kind,'haul');
}
function finish(s){
 for(let i=0;i<800&&s.deckJob;i++){
  step(s,.1,()=>1);
  assert(s.speed*K<5.2);
 }
 assert.equal(s.deckJob,null);
}
test('selected cruise target applies only after raising or setting a pot',()=>{
 for(const setting of [false,true]){
  const s=sea();s.cruiseKnots=12;
  if(setting)handlePot(s);else haul(s);
  assert.equal(s.deckJob?.kind,setting?'deploy':'haul');
  assert.equal(s.desiredKnots,4);
  finish(s);
  assert.equal(s.desiredKnots,12);
  for(let i=0;i<120;i++)step(s,.1,()=>1);
  assert(s.speed*K>10);
 }
});
test('hands-on helm changes and a stopped boat are not overridden',()=>{
 for(const override of [0,2,9,null]){
  const s=sea();s.cruiseKnots=12;
  if(override===null){s.speed=0;s.desiredKnots=0;}
  haul(s);
  if(override!==null)s.desiredKnots=override;
  if(override===9){
   for(let i=0;i<800&&s.deckJob;i++)step(s,.1,()=>1);
   assert.equal(s.deckJob,null);
  }else finish(s);
  assert.equal(s.desiredKnots,override??0);
 }
});
test('empty save keeps former behavior and saved settings never restore a moving helm',()=>{
 const s=sea();s.cruiseKnots=15;const raw=JSON.parse(seasonJSON(s)), restored=restoreSeason(raw);
 assert.equal(restored.cruiseKnots,15);
 assert.equal(restored.desiredKnots,0);
 assert(restored.paused);
 for(const bad of [false,'15',19,100,-3,null,undefined])assert.equal(restoreSeason({...raw,cruiseKnots:bad}).cruiseKnots,null);
 const legacy=sea();legacy.desiredKnots=0;
 assert(setAutopilot(legacy,legacy.x+1200,legacy.y));
 assert.equal(legacy.desiredKnots,6);
});
test('waypoints from a stop and pickup all pots use the preference, with a vessel cap',()=>{
 const s=sea();s.desiredKnots=0;s.cruiseKnots=18;
 assert(setAutopilot(s,s.x+1200,s.y));
 assert(s.desiredKnots>6&&s.desiredKnots<18);
 s.cruiseKnots=12;s.career.skills.pickupAll=1;s.career.skills.autoHaul=1;
 s.pots=[{id:2,x:s.x+1400,y:s.y+27,setAt:7}];
 assert(pickupAllPots(s));
 assert.equal(s.desiredKnots,12);
 assert(pickupAllPots(s));
 assert.equal(s.desiredKnots,0);
});
