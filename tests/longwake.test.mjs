import {test} from 'node:test';
import assert from 'node:assert/strict';
import {boatById} from '../catalog.mjs';
import {createGame,startLongwakeSet,startLongwakeHaul,cancelLongwake,step} from '../simulation.mjs';
import {restoreSeason,seasonJSON} from '../saves.mjs';
import {longwakeGroups,longwakeEndpointIds,LONGWAKE_SPACING} from '../longwake.mjs';

const ship=boatById('boat-26-1');
const sea=()=>{
 const s=Object.assign(createGame(),{x:4300,y:-5500,hour:50,heading:0,paused:false,speed:2,desiredKnots:4,deck:18,money:1e6,weatherOverride:'calm'});
 s.career.boat=ship.id;s.career.nextIncident=1e9;s.career.seed=7;return s;
};
const run=(s,end,n=18000)=>{for(let i=0;i<n&&!end(s);i++)step(s,.1,()=>1);assert(end(s),s.message);};
const reload=s=>Object.assign(restoreSeason(JSON.parse(seasonJSON(s))),{paused:false,desiredKnots:4,weatherOverride:'calm',speed:2});

test('Longwake lays one paid string with individually spaced real pots and two marked ends',()=>{
 let s=sea(),cash=s.money;
 assert.equal(ship.hullStyle,'longwake');
 assert(startLongwakeSet(s,4));
 run(s,()=>!!s.deckJob);
 s=reload(s);
 run(s,()=>!s.longwakeWork&&!s.deckJob);
 assert.equal(s.deck,14);assert.equal(s.money,cash-600);
 const [row]=longwakeGroups(s.pots);
 assert.equal(row.length,4);assert.equal(longwakeEndpointIds(s.pots).size,2);
 for(let i=1;i<row.length;i++){
  assert.equal(row[i].longwake.order,i);
  assert(row[i].x-row[i-1].x>=LONGWAKE_SPACING-1);
  assert(Math.abs(row[i].y-row[i-1].y)<4);
 }
 const restored=reload(s);
 assert.deepEqual(restored.pots.map(p=>p.longwake),s.pots.map(p=>p.longwake));
});
test('Longwake can recover from either end in order, even after reloading mid-haul',()=>{
 for(const reverse of [false,true]){
  let s=sea();s.deck=14;
  s.pots=Array.from({length:4},(_,i)=>({id:i+1,setAt:2,x:4300+i*55,y:-5500,legacyAbundance:1,longwake:{id:5,order:i}}));
  s.x=reverse?4445:4320;s.heading=reverse?Math.PI:0;
  assert(startLongwakeHaul(s));
  run(s,()=>!!s.deckJob);
  s=reload(s);s.heading=reverse?Math.PI:0;
  const order=[];let last=null;
  for(let i=0;i<18000&&(s.longwakeWork||s.deckJob);i++){
   const j=s.deckJob;
   if(j&&j!==last){last=j;order.push(j.potId);}
   step(s,.1,()=>1);
  }
  assert.deepEqual(order,reverse?[4,3,2,1]:[1,2,3,4]);
  assert.equal(s.deck,18);assert.equal(s.pots.length,0);assert(s.cargo>0);
 }
});
test('cancelling a Longwake line preserves the already paid pot and does not reserve another',()=>{
 const s=sea();assert(startLongwakeSet(s,12));run(s,()=>!!s.deckJob);
 assert(cancelLongwake(s));run(s,()=>!s.deckJob);
 assert.equal(s.pots.length,1);assert.equal(s.deck,17);
 assert.equal(longwakeEndpointIds(s.pots).size,1);
});
