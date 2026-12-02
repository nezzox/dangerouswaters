import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,undock,step,BERTH,setAutopilot} from '../simulation.mjs';
import {vesselIntersectsHarbor,quayPoint,restoreBerth} from '../harbor.mjs';
import {BOATS} from '../catalog.mjs';
const moored=()=>{const s=createGame();Object.assign(s,BERTH,{moored:{...BERTH},paused:false,weatherOverride:'calm'});return s;};
test('undocking moves offshore and gives every boat room to turn without changing its inventory',()=>{for(const boat of BOATS){const s=moored();s.career.boat=boat.id;const berth=restoreBerth(BERTH,boat.id);Object.assign(s,berth,{moored:berth});const before=[s.money,s.fuel,s.hull,s.cargo,s.deck];assert(undock(s));assert(!s.moored);assert.equal(s.x,berth.x);assert(s.deckJob?.kind==='undock');while(s.deckJob){step(s,.25);assert(!vesselIntersectsHarbor(s),boat?.name);}assert(Math.hypot(s.x-berth.x,s.y-berth.y)>10);for(let a=0;a<Math.PI*2;a+=.1)assert(!vesselIntersectsHarbor({...s,heading:a}));if(boat.powertrain==='electric'){assert(s.fuel>=before[1]&&s.fuel<=boat.tank);assert.deepEqual([s.money,s.hull,s.cargo,s.deck],[before[0],before[2],before[3],before[4]]);}else assert.deepEqual([s.money,s.fuel,s.hull,s.cargo,s.deck],before);}});
test('setting speed while moored clears the quay before manual steering',()=>{const s=moored();s.desiredKnots=3;step(s,1);assert(s.deckJob?.kind==='undock');while(s.deckJob)step(s,.25);step(s,1);assert(Math.hypot(s.x-BERTH.x,s.y-BERTH.y)>10);s.rudder=1;for(let i=0;i<30;i++)step(s,1);assert(s.speed>.5);assert.equal(s.hull,100);});
test('autopilot also casts off before planning its route',()=>{const s=moored(),goal=quayPoint(0,-200);assert(setAutopilot(s,goal.x,goal.y));assert(!s.moored);assert.equal(s.x,BERTH.x);assert(s.deckJob?.kind==='undock');while(s.deckJob)step(s,.25);assert(Math.hypot(s.x-BERTH.x,s.y-BERTH.y)>10);assert(s.autopilot);});
test('undock cannot interrupt work or move a vessel at sea or at speed',()=>{for(const adjust of [s=>s.deckJob={kind:'unload'},s=>s.speed=2,s=>{s.x=1000;s.y=500;s.moored=null;}]){const s=moored();adjust(s);const before=JSON.stringify(s);assert(!undock(s));assert.equal(JSON.stringify(s),before);}});
test('cast-off position survives saving without snapping back to the quay',async()=>{const {restoreSeason,seasonJSON}=await import('../saves.mjs');const s=moored();undock(s);for(let i=0;i<8;i++)step(s,1);const restored=restoreSeason(JSON.parse(seasonJSON(s)));assert(!restored.moored);assert.equal(restored.x,s.x);assert.equal(restored.y,s.y);restored.paused=false;step(restored,1);assert(!vesselIntersectsHarbor(restored));});

test('cast off is gradual, pause-safe and stays clear of the quay while turning',()=>{const s=moored();undock(s);assert.equal(s.deckJob?.kind,'undock');let previous={x:s.x,y:s.y,heading:s.heading};for(let i=0;s.deckJob&&i<1000;i++){step(s,.1);assert(Math.hypot(s.x-previous.x,s.y-previous.y)<.3);assert(Math.abs(s.heading-previous.heading)<.03);assert(!vesselIntersectsHarbor(s));previous={x:s.x,y:s.y,heading:s.heading};}assert(!s.deckJob);s.paused=true;const raw=JSON.stringify(s);step(s,1);assert.equal(JSON.stringify(s),raw);});

test('a saved cast off resumes continuously and pause freezes mid-maneuver',async()=>{const {restoreSeason,seasonJSON}=await import('../saves.mjs');let s=moored();undock(s);for(let i=0;i<10;i++)step(s,.5);s.paused=true;const saved=seasonJSON(s);step(s,1);assert.equal(seasonJSON(s),saved);s=restoreSeason(JSON.parse(saved));assert.equal(s.deckJob.kind,'undock');const p={x:s.x,y:s.y,heading:s.heading};s.paused=false;step(s,.1);assert(Math.hypot(s.x-p.x,s.y-p.y)<.3);assert(Math.abs(s.heading-p.heading)<.03);while(s.deckJob)step(s,.1);assert(!vesselIntersectsHarbor(s));});

test('a slower cast-off save keeps its position when the faster timing is restored',async()=>{
 const {restoreSeason,seasonJSON}=await import('../saves.mjs');
 const s=moored();undock(s);for(let i=0;i<6;i++)step(s,.5);
 const p={x:s.x,y:s.y,heading:s.heading};
 const old=JSON.parse(seasonJSON(s));old.deckJob.duration*=1.55;old.deckJob.elapsed*=1.55;
 const restored=restoreSeason(old);restored.paused=false;step(restored,0);
 assert(Math.hypot(restored.x-p.x,restored.y-p.y)<.001);
 assert(Math.abs(restored.heading-p.heading)<.001);
});
