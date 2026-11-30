import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step} from '../simulation.mjs';
import {buyBoat} from '../career.mjs';
import {BOATS} from '../catalog.mjs';
import {chooseFleetGround,fleetStats,tickFleet} from '../fleet.mjs';
import {groundsAt} from '../fishing-grounds.mjs';

const w={waves:0};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function setup(){
 const s=createGame();s.money=1e8;buyBoat(s,BOATS[0].id,'dispatch');
 Object.assign(s,{x:180,y:80,hour:12});
 const b=s.career.fleet[0];
 Object.assign(b,{x:270,y:140,started:true,phase:'outbound',moored:null,fuel:800,heading:0,autoService:true,inventoryTracked:true,deck:4});
 return {s,b};
}

test('captains prioritize a nearby productive ground rather than rotating through distant areas',()=>{
 const {s,b}=setup(),port={x:180,y:80};
 const nearest=Math.min(...groundsAt(s.hour).map(p=>distance(p,port)));
 for(let i=1;i<=12;i++)for(let trips=0;trips<4;trips++){
  const ground=chooseFleetGround(s,{...b,id:'fleet-'+i,trips});
  assert.ok(distance(ground,port)<=nearest*1.8);
 }
});

test('a captain can land normally with the old fixed unloading point occupied',()=>{
 const {s,b}=setup();Object.assign(b,{x:305,y:180,phase:'return',cargo:90});
 for(let i=0;i<160&&b.trips===0;i++)tickFleet(s,1,w);
 assert.equal(b.trips,1);
 assert.equal(b.cargo,0);
 assert.ok(distance(s,b)>25);
});

test('a captain moves toward the first string while the pots still soak',()=>{
 const {s,b}=setup();Object.assign(s,{x:50,y:80});
 Object.assign(b,{x:1500,y:900,phase:'soak',timer:0,pots:[{id:1,x:1280,y:900,setAt:11}]});
 const start=distance(b,b.pots[0]);
 for(let i=0;i<20;i++)tickFleet(s,1,w);
 assert.ok(distance(b,b.pots[0])<start-20);
 assert.equal(b.pots.length,1);
 assert.equal(b.cargo,0);
});

test('even a captain without Pickup All leaves pots intact on returning to unload a full hold',()=>{
 const {s,b}=setup();b.phase='haul';b.cargo=fleetStats(s,b).capacity;
 b.pots=[{id:1,x:b.x,y:b.y,setAt:0,haul:1000}];
 tickFleet(s,1,w);
 assert.equal(b.phase,'return');
 assert.equal(b.pots.length,1);
});

test('the shorter-route policy helps an existing outbound trip without turning back a boat that is nearly there',()=>{
 const {s,b}=setup(),old={x:b.x+90000,y:b.y};
 b.groundTarget=old;
 tickFleet(s,0,w);
 assert.ok(distance(b,b.groundTarget)<20000);
 const next=setup();
 next.b.groundTarget={x:next.b.x+8500,y:next.b.y};
 const retained=next.b.groundTarget;
 tickFleet(next.s,0,w);
 assert.equal(next.b.groundTarget,retained);
});

test('three automatically supplied captains each set, haul and land catch despite an occupied unloading point',()=>{
 const s=createGame();s.money=1e7;s.paused=false;s.weatherOverride='calm';s.career.nextIncident=1e9;
 for(let i=0;i<3;i++)assert(buyBoat(s,BOATS[0].id,'dispatch').ok);
 for(const [i,b] of s.career.fleet.entries())Object.assign(b,{x:270,y:40+85*i,autoService:true});
 Object.assign(s,{x:180,y:80,speed:0});
 const peaks=s.career.fleet.map(()=>0);
 for(let t=0;t<9000&&!s.career.fleet.every(b=>b.trips>0);t++){
  step(s,1,()=>.999);
  for(const [i,b] of s.career.fleet.entries())peaks[i]=Math.max(peaks[i],b.pots.length);
 }
 assert.ok(peaks.every(n=>n>0));
 assert.ok(s.career.fleet.every(b=>b.trips>0&&b.lastLanding?.gross>0));
});
