import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step} from '../simulation.mjs';
import {buyBoat} from '../career.mjs';
import {tickFleet} from '../fleet.mjs';
import {BOATS} from '../catalog.mjs';
import {groundsAt,crabHotspot} from '../fishing-grounds.mjs';
import {restoreSeason,seasonJSON} from '../saves.mjs';

function boatAt(point,skills={},parts={},pots=3){
 const s=createGame();
 s.money=1e8;buyBoat(s,BOATS[0].id,'captain');
 Object.assign(s,{paused:false,weatherOverride:'calm',x:2000,y:-400,hour:12});
 Object.assign(s.career,{skills,potSpacing:220});
 const b=s.career.fleet[0];
 Object.assign(b,{...point,groundTarget:{x:point.x,y:point.y},parts,phase:'outbound',timer:0,waypoint:1,
  started:true,moored:null,inventoryTracked:true,deck:pots,fuel:800});
 return {s,b};
}
const good=crabHotspot(groundsAt(12)[0],5,12);
const run=(s,until,max=1600)=>{for(let i=0;i<max&&!until();i++)step(s,1);assert(until());};
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

test('eligible AI with a bottom sounder fishes a safe separated string across reload',()=>{
 let {s,b}=boatAt(good,{crab:5,maxSpeedHauling:1,autoDeploy:1,intelligentAutoSet:1},{sonar:5});
 run(s,()=>b.fleetSurvey?.points.length>0);
 const target=b.fleetSurvey.points[0];
 s=restoreSeason(JSON.parse(seasonJSON(s)));s.paused=false;s.weatherOverride='calm';b=s.career.fleet[0];
 run(s,()=>b.phase==='soak');
 assert.equal(b.pots.length,3);assert.equal(b.deck,0);
 assert(b.pots.some(p=>d(p,target)<1));
 assert(b.pots.every((p,i)=>b.pots.slice(0,i).every(q=>d(p,q)>=220)));
 assert(!s.droneSurvey);
});
test('AI without a sounder plan uses normal spacing and the unlocked working speed',()=>{
 const trip=skills=>{
  const {s,b}=boatAt(good,skills);
  run(s,()=>b.pots.length===1);
  let peak=0;
  for(let i=0;i<1500&&b.pots.length<2;i++){const from={x:b.x,y:b.y};step(s,1);peak=Math.max(peak,d(from,b));}
  assert.equal(b.pots.length,2);assert(!b.fleetSurvey);assert(d(b.pots[0],b.pots[1])>=220);
  return peak*1.94384;
 };
 assert(trip({})<=5);
 assert(trip({highSpeedHaul:1})>6);
 assert(trip({maxSpeedHauling:1})>10);
});
test('Intelligent Auto Set with a sounder will not waste pots on weak signals',()=>{
 const {s,b}=boatAt({x:2000,y:600},{autoDeploy:1,intelligentAutoSet:1},{sonar:5});
 run(s,()=>b.phase==='return',50);
 assert.equal(b.deck,3);assert.equal(b.pots.length,0);
});

test('fleet salmon net fills while underway and hauls at remaining hold capacity',()=>{
 const {s,b}=boatAt(groundsAt(12)[0],{net:5},{nets:4});
 const hull=BOATS.find(h=>h.salmon);Object.assign(b,{boat:hull.id,fishing:'salmon',cargo:hull.capacity-20,capacity:hull.capacity});
 run(s,()=>!!b.nets?.[0],80);
 const from={x:b.x,y:b.y};
 run(s,()=>b.phase==='netHaul',240);
 assert(d(from,b)>1);assert(b.nets[0].towKg>=20);
 run(s,()=>b.salmon>0,100);
 assert.equal(b.nets.length,0);assert.equal(b.cargo+b.salmon, b.capacity);
});

test('Pickup All returns with a full hold and resumes remaining gear after unloading',async()=>{
 const {answerCaptain}=await import('../fleet.mjs');
 const {s,b}=boatAt(good,{autoHaul:1,pickupAll:1});
 b.phase='haul';b.cargo=b.capacity;
 b.pots=[{id:1,x:b.x,y:b.y,setAt:0}];
 run(s,()=>b.phase==='return',2);
 assert.equal(b.pots.length,1);
 Object.assign(b,{phase:'landing',timer:120});
 run(s,()=>b.request,4);
 assert.equal(b.request.bait,0);
 assert(answerCaptain(s,b.id,true).ok);
 assert.equal(b.phase,'haul');assert.equal(b.pots.length,1);
});

test('fleet maintenance and communications slow actual storm system wear',()=>{
 const wear=(skills,parts)=>{
  const {s,b}=boatAt(good,skills,parts);
  tickFleet(s,1,{waves:9});
  return b.systemDamage?.engine?.wear;
 };
 const normal=wear({},{});
 assert(normal>0);
 assert(Math.abs(wear({risk:5},{radio:5})/normal-.55)<1e-8);
});
test('fleet deck work upgrades shorten actual harbor unloading',()=>{
 const land=skills=>{
  const {s,b}=boatAt(good,skills);
  Object.assign(b,{phase:'landing',timer:35,cargo:20,crabValue:1500});
  step(s,1,()=>1);
  return b.phase;
 };
 assert.equal(land({}),'landing');
 assert.equal(land({work:5}),'service');
});
