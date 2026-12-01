import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dock,step} from '../simulation.mjs';
import {addCrabCatch} from '../catch-value.mjs';
import {crabCondition,recordCrabCondition,tickCrabCondition} from '../crab-condition.mjs';
import {restoreSeason,seasonJSON} from '../saves.mjs';
import {tickFleet} from '../fleet.mjs';
import {buyBoat} from '../career.mjs';

function cargo(rank=0){
 const s=createGame();s.career.parts.chiller=rank;s.hour=0;
 recordCrabCondition(s,10,0);addCrabCatch(s,10,{x:4300,y:-5500},0);
 return s;
}
function age(s,hours){for(let i=0;i<hours;i++){s.hour++;tickCrabCondition(s,1);}}
test('working refrigeration progressively slows cargo aging without changing stored catch prices',()=>{
 const conditions=Array.from({length:6},(_,rank)=>{
  const s=cargo(rank),value=s.crabValue;
  age(s,240);assert.equal(s.crabValue,value);
  assert.equal(crabCondition(restoreSeason(JSON.parse(seasonJSON(s)))),crabCondition(s));
  return crabCondition(s);
 });
 assert.equal(conditions[0],.5);
 assert(Math.abs(conditions[5]-.9)<1e-10);
 assert(conditions.every((n,i)=>i===0||n>conditions[i-1]));
});
test('newly fitted refrigeration never restores lost condition, and failed or patched circulation suspends cooling',()=>{
 const s=cargo();age(s,144);
 s.career.parts.chiller=5;assert.equal(crabCondition(s),.9);
 for(const stage of ['patched','failed']){
  const a=cargo(5),b=cargo();
  for(const sample of [a,b]){sample.systemDamage={tank:{stage,wear:1}};age(sample,12);}
  assert(crabCondition(a)<1);assert.equal(crabCondition(a),crabCondition(b));
 }
 age(s,24);assert(crabCondition(s)<.9&&crabCondition(s)>.8);
});
test('fleet cargo ages more slowly with fitted cooling, and a real unload pays for preserved condition',()=>{
 const ageFleet=rank=>{
  const s=createGame();s.money=1e8;
  assert(buyBoat(s,'boat-1-1','dispatch').ok);
  const b=s.career.fleet[0];b.parts.chiller=rank;
  recordCrabCondition(b,10,s.hour-144);b.cargo=10;
  tickFleet(s,1,{waves:0});return crabCondition(b,s.hour);
 };
 assert(ageFleet(5)>ageFleet(0));
 const sell=rank=>{
  const s=cargo(rank);age(s,240);s.weatherOverride='calm';s.career.nextIncident=1e8;
  s.paused=false;dock(s);const balance=s.money;
  for(let i=0;i<500&&s.deckJob;i++)step(s,1,()=>1);
  assert.equal(s.cargo,0);
  return s.money-balance;
 };
 assert(sell(5)>sell(0)*1.8);
});
