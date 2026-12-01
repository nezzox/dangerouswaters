import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../simulation.mjs';
import {buyItem,vesselStats} from '../career.mjs';
import {PARTS} from '../catalog.mjs';
import {sounderMemoryCapacity,recordSounderTransit,forgetSounderCell,restoreFishingLog} from '../fishing-log.mjs';
import {restoreSeason,seasonJSON} from '../saves.mjs';
import {playerPresence} from '../multiplayer.mjs';

const limits=[3500,5000,7000,9500,12000,15000];
const oldest='-300,30',refresh='62,18',next='63,18';
function logWith(size){
 const log={[oldest]:{strength:10,hour:3,band:1},[refresh]:{strength:15,hour:4,band:1}};
 for(let i=0;i<size-2;i++)log[`${-600-i},100`]={strength:35,hour:10,band:2};
 return log;
}
const read=()=>({strength:72,band:5});
function newSounder(rank=0){
 const s=createGame();
 Object.assign(s,{paused:false,sonarAutolog:true,x:2007,y:600,hour:24});
 s.career.parts.sonar=1;s.career.parts.sounderMemory=rank;
 return s;
}
test('five electronics grades expand the private trail; without an upgrade the cap remains 3,500',()=>{
 const s=createGame();s.money=1e8;
 const parts=PARTS.filter(p=>p.key==='sounderMemory');
 assert.equal(parts.length,5);assert(parts.every(p=>p.group==='Electronics'));
 assert.equal(sounderMemoryCapacity(s),limits[0]);
 assert(!buyItem(s,'parts',parts[0].id).ok);
 assert(buyItem(s,'parts','part-sonar-1').ok);
 assert(!buyItem(s,'parts',parts[1].id).ok);
 for(const p of parts){
  assert(buyItem(s,'parts',p.id).ok);
  assert.equal(sounderMemoryCapacity(s),limits[p.rank]);
  assert.equal(vesselStats(s).sounderMemoryCapacity,limits[p.rank]);
 }
});
test('a full archive evicts the oldest unrefreshed cell, at the baseline and all five grades',()=>{
 for(const [rank,limit] of limits.entries()){
  const s=newSounder(rank);s.sounderLog=logWith(limit);
  recordSounderTransit(s,{x:2000,y:600},read);
  assert.equal(s.sounderLog[refresh].hour,24);
  s.x=2040;recordSounderTransit(s,{x:2007,y:600},read);
  assert.equal(Object.keys(s.sounderLog).length,limit);
  assert.equal(s.sounderLog[oldest],undefined);
  assert.equal(s.sounderLog[refresh].strength,72);
  assert.equal(s.sounderLog[next].band,5);
  forgetSounderCell(s,refresh);assert.equal(s.sounderLog[refresh],undefined);
 }
});
test('larger trails survive save and a change of helm, but are never sent to other players',()=>{
 const s=newSounder(5);s.sounderLog=logWith(limits[5]);
 recordSounderTransit(s,{x:2000,y:600},read);
 s.career.parts.sounderMemory=0;
 const copy=restoreSeason(JSON.parse(seasonJSON(s)));
 assert.equal(sounderMemoryCapacity(copy),limits[5]);
 assert.deepEqual(copy.sounderLog,s.sounderLog);
 assert.equal(playerPresence(copy).sounderLog,undefined);
 assert.equal(playerPresence(copy).sounderMemoryLevel,undefined);
 const legacy=newSounder();restoreFishingLog(legacy,{sounderLog:logWith(3500)});
 assert.equal(sounderMemoryCapacity(legacy),limits[0]);
 assert.equal(Object.keys(legacy.sounderLog).length,3500);
});
