import {test} from 'node:test';import assert from 'node:assert/strict';
import {SONAR_GRADES,scanSonar} from '../sonar.mjs';import {createGame} from '../simulation.mjs';import {groundsAt,crabHotspot} from '../fishing-grounds.mjs';
test('sonar remains locked until equipment is purchased and five grades improve its scan',()=>{const s=createGame();assert.equal(scanSonar(s),null);let last=null;for(let rank=1;rank<=5;rank++){s.career.parts.sonar=rank;const scan=scanSonar(s);assert.equal(scan.grade,rank);assert(scan.depth>0);assert(scan.bottom.every(p=>Number.isFinite(p.depth)));if(last){assert(scan.radius>last.radius);assert(scan.bottom.length>last.bottom.length);assert(scan.error<last.error);assert(scan.interval<last.interval);}last=scan;}assert.equal(SONAR_GRADES.length,5);});
test('sonar signals follow habitat and remain bounded and deterministic',()=>{const s=createGame();s.career.parts.sonar=5;const g=crabHotspot(groundsAt(s.hour)[0],5,s.hour);Object.assign(s,{x:g.x,y:g.y});const a=scanSonar(s);assert(a.crab.low>=0&&a.crab.high<=100);assert(a.crab.high>80);assert.deepEqual(scanSonar(s),a);Object.assign(s,{x:-32000,y:-44000});assert(scanSonar(s).crab.high<a.crab.high);});

test('all five sounder grades share the expanded range between the view and chart log',async()=>{
 const {sonarRadius}=await import('../sonar-signal.mjs');
 const s=createGame();
 for(const [index,radius] of [90,150,240,360,540].entries()){
  s.career.parts.sonar=index+1;
  const scan=scanSonar(s);
  assert.equal(sonarRadius(s),radius);
  assert.equal(scan.radius,radius);
  assert.equal(scan.bottom[0].offset,-radius);
  assert.equal(scan.bottom.at(-1).offset,radius);
 }
});
