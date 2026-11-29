import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step,handleNet,handlePot,potAction} from '../simulation.mjs';
import {ensureCareer} from '../career.mjs';
import {BOATS} from '../catalog.mjs';
import {INCIDENTS,triggerIncident} from '../incidents.mjs';
const sea=()=>{const s=createGame();ensureCareer(s);Object.assign(s,{x:1000,y:500,heading:0,paused:false,weatherOverride:'calm'});s.career.nextIncident=1e6;return s;};
test('auto set respects spacing and speed and auto haul does not deploy accidentally',()=>{const s=sea();s.career.skills.autoDeploy=1;s.career.autoDeploy=true;s.desiredKnots=4.5;s.speed=4.5/1.94384;for(let i=0;i<100;i++)step(s,1);assert(s.pots.length>=2);for(let i=1;i<s.pots.length;i++)assert(Math.hypot(s.pots[i].x-s.pots[i-1].x,s.pots[i].y-s.pots[i-1].y)>65);const t=sea();t.career.skills.autoHaul=1;t.career.autoHaul=true;step(t,1);assert(!t.deckJob);t.speed=6/1.94384;t.career.skills.autoDeploy=1;t.career.autoDeploy=true;step(t,.01);assert(!t.deckJob);});
test('dual and starboard haulers accept only their working bearings',()=>{const s=sea();s.career.boat=BOATS.find(b=>b.hauler==='both').id;s.pots=[{id:1,x:s.x,y:s.y-20,setAt:1}];assert(potAction(s).canHaul);s.career.boat=BOATS.find(b=>b.hauler==='starboard').id;assert(!potAction(s).canHaul);s.pots[0].x=s.x-20;s.pots[0].y=s.y;assert(!potAction(s).canHaul);s.pots[0].x=s.x;s.pots[0].y=s.y+20;assert(potAction(s).canHaul);});
test('salmon needs a compatible hull and a legacy fixed net still yields its soaked catch',()=>{
 const s=sea();handleNet(s);assert(!s.deckJob);
 s.career.boat=BOATS.find(b=>b.salmon).id;s.career.fishing='salmon';
 s.nets=[{id:1,x:s.x,y:s.y,setAt:s.hour-2}];
 handleNet(s);assert.equal(s.deckJob.kind,'netHaul');
 for(let i=0;i<60;i++)step(s,1);
 assert(s.salmon>0);assert.equal(s.cargo,0);assert.equal(s.nets.length,0);
});
test('all 53 incidents have bounded repairs and engine/crane failures affect their subsystem',()=>{assert.equal(INCIDENTS.length,53);assert.equal(new Set(INCIDENTS.map(e=>e.id)).size,53);for(const e of INCIDENTS){const s=sea();triggerIncident(s,e.id);assert(s.incident.remaining>0&&s.incident.remaining<=240);for(let i=0;i<250;i++)step(s,1);assert.equal(s.incident,null);assert(Number.isFinite(s.money));}const s=sea();triggerIncident(s,INCIDENTS.find(e=>e.system==='engine').id);s.desiredKnots=12;for(let i=0;i<10;i++)step(s,1);assert(s.speed<.01);});
test('incident cooldown and seeded replay are deterministic and repairs freeze on pause',()=>{const a=sea(),b=JSON.parse(JSON.stringify(a));a.career.nextIncident=b.career.nextIncident=.01;step(a,1);step(b,1);assert.deepEqual(a.incident,b.incident);a.paused=true;const remaining=a.incident.remaining;step(a,1);assert.equal(a.incident.remaining,remaining);a.paused=false;for(let i=0;i<240;i++)step(a,1);assert(!a.incident);assert(a.career.nextIncident>0);});
test('crane failure freezes an in-progress operation until crew repair it',()=>{const s=sea();s.career.skills.autoDeploy=1;s.career.autoDeploy=true;s.speed=2;step(s,.1);const elapsed=s.deckJob.elapsed;triggerIncident(s,INCIDENTS.find(e=>e.system==='crane').id);step(s,1);assert.equal(s.deckJob.elapsed,elapsed);for(let i=0;i<100;i++)step(s,1);assert(s.pots.length>0);});
test('auto set starts immediately outside the displayed pot ring',()=>{const s=sea();s.career.skills.autoDeploy=1;s.career.autoDeploy=true;s.speed=1;s.pots=[{id:1,x:s.x-81,y:s.y,setAt:s.hour}];step(s,0);assert.equal(s.deckJob?.kind,'deploy');});
test('auto haul selects a soaked pot even when a fresh pot is nearer',()=>{const s=sea();s.career.skills.autoHaul=1;s.career.autoHaul=true;s.pots=[{id:1,x:s.x,y:s.y+10,setAt:s.hour},{id:2,x:s.x,y:s.y+30,legacyAbundance:1,setAt:s.hour-3}];step(s,0);assert.equal(s.deckJob?.kind,'haul');assert.equal(s.deckJob.potId,2);for(let i=0;i<60;i++)step(s,1);assert(!s.pots.some(p=>p.id===2));assert(s.pots.some(p=>p.id===1));assert(s.cargo>0);});
test('auto set never retrieves an unsoaked pot inside the ring',()=>{const s=sea();s.career.skills.autoDeploy=1;s.career.autoDeploy=true;s.speed=1;s.pots=[{id:1,x:s.x,y:s.y+79,setAt:s.hour}];step(s,0);assert.equal(s.deckJob,null);});

test('Swift deploys and manually hauls a towed net with Space in salmon mode',()=>{
 const s=sea();s.career.boat=BOATS.find(b=>b.name==='Swift 01').id;s.career.fishing='salmon';
 handlePot(s);assert.equal(s.deckJob.kind,'netSet');
 for(let i=0;i<40;i++)step(s,1);
 assert.equal(s.nets.length,1);
 s.desiredKnots=4;
 for(let i=0;i<30;i++)step(s,1);
 handlePot(s);assert.equal(s.deckJob.kind,'netHaul');assert(s.deckJob.catchKg>0);
 for(let i=0;i<90;i++)step(s,1);
 assert(s.salmon>0);assert.equal(s.lastHaul.species,'salmon');assert.equal(s.nets.length,0);assert.equal(s.cargo,0);
});
