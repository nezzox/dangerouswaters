import {test} from 'node:test';import assert from 'node:assert/strict';import {hullContact,resolveFleetContact} from '../vessel-collision.mjs';import {createGame} from '../simulation.mjs';import {vesselStats} from '../career.mjs';
const fleet=(x,y,heading=0)=>({id:'b',name:'Test boat',boat:'boat-1-1',parts:{},x,y,heading});
test('oriented hulls block head-on and side contact but allow a close pass',()=>{const a={x:0,y:0,heading:0},stats={length:24,beam:7.6};assert(hullContact(a,stats,{x:15,y:0,heading:Math.PI},stats));assert(hullContact(a,stats,{x:0,y:4,heading:Math.PI/2},stats));assert.equal(hullContact(a,stats,{x:0,y:9,heading:0},stats),null);});
test('swept contact stops a fast vessel crossing another hull and cancels autopilot',()=>{const s=createGame();Object.assign(s,{x:1060,y:500,heading:0,speed:10,desiredKnots:15,autopilot:{x:2000,y:500}});const b=fleet(1030,500,Math.PI);s.career.fleet=[b];const hit=resolveFleetContact(s,{x:1000,y:500,heading:0},new Map([['b',{...b}]]));assert.equal(hit,b);assert(s.x<1030);assert.equal(s.speed,0);assert.equal(s.desiredKnots,0);assert.equal(s.autopilot,null);assert.equal(hullContact(s,vesselStats(s),b,vesselStats({...b,career:{boat:b.boat}})),null);});
test('a moving fleet vessel cannot pass through a stationary player',()=>{const s=createGame();Object.assign(s,{x:1000,y:500,heading:0});const b=fleet(1000,540,Math.PI/2);s.career.fleet=[b];assert(resolveFleetContact(s,{x:1000,y:500,heading:0},new Map([['b',{x:1000,y:460,heading:Math.PI/2}]])));assert(b.y<500);});
test('the player can reverse away from contact',()=>{const s=createGame();Object.assign(s,{x:995,y:500,heading:0,speed:-1});const b=fleet(1000+vesselStats(s).length*.55+vesselStats({career:{boat:'boat-1-1'}}).length*.5+.5,500);s.career.fleet=[b];assert.equal(resolveFleetContact(s,{x:1000,y:500,heading:0},new Map([['b',{...b}]])),null);assert.equal(s.speed,-1);});

test('overlapping vessels separate and a reverse-away command survives contact',()=>{const s=createGame();Object.assign(s,{x:999,y:500,heading:0,speed:-1,desiredKnots:-2});const b={...fleet(1015,500),hull:100};s.career.fleet=[b];resolveFleetContact(s,{x:1000,y:500,heading:0},new Map([['b',{...b}]]),1);assert.equal(s.desiredKnots,-2);assert(s.speed<0);assert.equal(hullContact(s,vesselStats(s),b,vesselStats({...b,career:{boat:b.boat}})),null);});
test('a hard impact damages both hulls but resting contact does not repeatedly inflict damage',()=>{const s=createGame();Object.assign(s,{x:1030,y:500,heading:0,speed:8,desiredKnots:15,hour:20});const b={...fleet(1025,500,Math.PI),hull:100};s.career.fleet=[b];resolveFleetContact(s,{x:1000,y:500,heading:0},new Map([['b',{...b}]]),1);assert(s.hull<100&&b.hull<100);const hull=s.hull;resolveFleetContact(s,{x:s.x,y:s.y,heading:s.heading},new Map([['b',{...b}]]),1);assert.equal(s.hull,hull);});
test('remote player hulls block the local vessel without moving the remote snapshot',async()=>{const {createGame,step}=await import('../simulation.mjs');const s=createGame();Object.assign(s,{x:1000,y:500,heading:0,speed:4,desiredKnots:8,paused:false,weatherOverride:'calm'});s.career.nextIncident=1e9;const other={id:'remote-test',boat:'nordvind',name:'Friend',x:1030,y:500,heading:Math.PI,parts:{},pots:[]};s.remotePlayers=[other];for(let i=0;i<10;i++)step(s,.5);assert.equal(other.x,1030);assert(s.x<1020);assert.equal(s.autopilot,null);});
test('the visible Volkov hull stops a fast vessel and damages the player without changing the scripted rival',async()=>{
 const {step}=await import('../simulation.mjs');
 const {rivalPose,RIVAL_DESIGN}=await import('../rival.mjs');
 const s=createGame();
 const rival={...rivalPose(5),x:4300,y:-5500,heading:Math.PI};
 const before={...rival};
 s.rivalVessel=rival;
 Object.assign(s,{x:rival.x-RIVAL_DESIGN.length*.55-vesselStats(s).length*.55-1,y:rival.y,heading:0,
  speed:6,desiredKnots:14,paused:false,weatherOverride:'calm'});
 s.career.nextIncident=1e9;
 step(s,.5,()=>1);
 assert.equal(s.speed,0);
 assert.ok(s.hull<100);
 assert.match(s.message,/Viktor Volkov/);
 assert.equal(hullContact(s,vesselStats(s),rival,RIVAL_DESIGN),null);
 assert.deepEqual(rival,before);
 const clear=createGame();
 Object.assign(clear,{x:rival.x,y:rival.y+RIVAL_DESIGN.beam/2+vesselStats(clear).beam/2+1,heading:0,
  speed:6,desiredKnots:14,paused:false,weatherOverride:'calm',rivalVessel:rival});
 clear.career.nextIncident=1e9;
 step(clear,.5,()=>1);
 assert.ok(clear.speed>0);
 assert.equal(clear.hull,100);
});
