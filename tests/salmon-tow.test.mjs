import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,handlePot,step} from '../simulation.mjs';
import {BOATS} from '../catalog.mjs';
import {vesselStats} from '../career.mjs';
import {restoreSeason,seasonJSON} from '../saves.mjs';
import {towNetLimit} from '../salmon-market.mjs';

function setup(available=500){
 const s=createGame();
 Object.assign(s,{x:20000,y:-35000,heading:0,paused:false,weatherOverride:'calm'});
 s.career.boat=BOATS.find(b=>b.name==='Swift 01').id;
 s.career.fishing='salmon';s.career.nextIncident=1e9;s.fuel=vesselStats(s).tank;
 s.cargo=vesselStats(s).capacity-available;
 handlePot(s);
 for(let i=0;i<60&&s.deckJob;i++)step(s,1,()=>1);
 return s;
}
test('a towed salmon net fills while moving and auto-hauls at 500 kg or remaining hold space',()=>{
 for(const capacity of [1000,180]){
  const s=setup(capacity),limit=Math.min(capacity,500);
  assert.equal(towNetLimit(s,vesselStats(s)),limit);
  assert.equal(s.nets[0].towKg,0);
  for(let i=0;i<10;i++)step(s,1,()=>1);
  assert.equal(s.nets[0].towKg,0);
  const x=s.nets[0].x;s.desiredKnots=4;
  for(let i=0;i<1400&&!s.deckJob;i++)step(s,1,()=>1);
  assert.equal(s.deckJob?.kind,'netHaul');
  assert(s.nets[0].x>x+50&&s.nets[0].x<s.x);
  assert.equal(s.deckJob.catchKg,limit);
  assert.equal(s.salmon,0);
  const renderedNet=s.nets[0];
  const reloaded=restoreSeason(JSON.parse(seasonJSON(s)));reloaded.paused=false;
  assert.equal(reloaded.nets[0].towKg,renderedNet.towKg);
  for(let i=0;i<120&&reloaded.deckJob;i++)step(reloaded,1,()=>1);
  assert.equal(reloaded.salmon,limit);
  assert.equal(reloaded.nets.length,0);
  assert.equal(reloaded.lastHaul.species,'salmon');
 }
});

test('the net spreads astern, lifts, then spills over an open hatch',async()=>{
 const {towedNetPose}=await import('../deck-work.mjs');
 const s=setup(500),out=towedNetPose(s);
 assert.equal(out.spread,1);assert.equal(out.bag,false);
 s.deckJob={kind:'netHaul',towed:true,duration:100,elapsed:36,catchKg:500};
 const lift=towedNetPose(s);assert(lift.bag&&lift.position[1]>out.position[1]);assert.equal(lift.spill,0);
 s.deckJob.elapsed=75;
 const dump=towedNetPose(s);assert(dump.bag&&dump.spill>0&&dump.hatch>0);assert(dump.position[2]<out.position[2]);
});
