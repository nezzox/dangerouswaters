import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../simulation.mjs';
import {BERTH,berthsAt} from '../harbor.mjs';
import {clearWater,OLD_HARBOR_QUAY,ST_PAUL_QUAY} from '../world.mjs';
import {seaLane} from '../navigation.mjs';
import {SUPPORT_MISSIONS,supportVoyageBlocksSkip} from '../harbor-support-missions.mjs';

const fixture=(kind,weather={wind:5,waves:.3})=>{
 const s=createGame();Object.assign(s,BERTH,{moored:{...BERTH},paused:false});
 const mission=SUPPORT_MISSIONS[kind],m={id:'fixture',kind,acceptedAt:s.hour,deadline:s.hour+mission.duration,seed:519422},claims=[],failures=[],radio=[];
 const ctx={weather,random:()=>.34,complete:(extra=0)=>claims.push(mission.reward+extra),fail:(...v)=>failures.push(v),radio:(...v)=>radio.push(v)};
 mission.start(s,m,ctx);s.moored=null;
 return {s,m,ctx,mission,claims,failures,radio};
};

test('retired captain needs the indicated water-side approach and wreath, then Dutch Harbor once',()=>{
 const {s,m,ctx,mission,claims,radio}=fixture('last-voyage');
 assert.ok(m.passenger.name&&m.passenger.backstory);
 const point=m.memorial,d=115;
 assert(clearWater(point.x,point.y,110));
 mission.dock(s,m,'dutch',ctx);assert.deepEqual(claims,[]);
 Object.assign(s,{x:point.x-point.sideX*d,y:point.y-point.sideY*d,speed:0});
 assert.equal(mission.act(s,m,ctx,'lay-wreath'),false);
 Object.assign(s,{x:point.x+point.sideX*d,y:point.y+point.sideY*d});
 mission.tick(s,m,.1,ctx);assert(m.actions.some(v=>v.id==='lay-wreath'));
 assert.equal(mission.act(s,m,ctx,'lay-wreath'),true);
 assert.equal(m.phase,'return-retired-captain');assert.ok(m.wreathPlaced);
 mission.dock(s,m,'st-paul',ctx);assert.deepEqual(claims,[]);
 for(let i=0;i<2;i++)mission.dock(s,m,'dutch',ctx);
 assert.deepEqual(claims,[550_000]);assert.ok(radio.length>=2);
});

test('quiet tow has two navigable routes, follows real positions and only releases inside shelter',()=>{
 for(const choice of ['tow-offshore','tow-channel']){
  const {s,m,ctx,mission,claims}=fixture('quiet-tow');
  assert(!supportVoyageBlocksSkip(m));assert(clearWater(m.towBoat.x,m.towBoat.y,180));
  assert.equal(mission.act(s,m,ctx,'attach-tow'),false);
  Object.assign(s,{x:m.towBoat.x+45,y:m.towBoat.y,heading:0,speed:.1});
  assert.equal(mission.act(s,m,ctx,'attach-tow'),true);assert(supportVoyageBlocksSkip(m));assert(!s.tow);
  const oldX=m.towBoat.x;assert.equal(mission.act(s,m,ctx,choice),true);
  assert(m.route.every((q,i)=>seaLane(i?m.route[i-1]:m.towBoat,q,28)));
  s.x+=30;s.speed=2;mission.tick(s,m,.3,ctx);
  assert(m.towBoat.x>oldX&&m.towBoat.x<s.x);
  assert.equal(mission.act(s,m,ctx,'release-tow'),false);
  assert.ok(mission.read(m),'attached position and route survive a reload');
  const end=m.route.at(-1),origin={x:m.towBoat.x,y:m.towBoat.y};
  assert.notDeepEqual(origin,end);
  Object.assign(s,end,{speed:0});Object.assign(m.towBoat,end);m.routeIndex=m.route.length-1;
  mission.tick(s,m,.15,ctx);
  assert.equal(mission.act(s,m,ctx,'release-tow'),true);
  assert.equal(mission.act(s,m,ctx,'release-tow'),false);
  assert.deepEqual(claims,[1_400_000]);assert(!supportVoyageBlocksSkip(m));assert(!s.tow);
 }
});

test('a stretched research tow slips without failing and can be reattached',()=>{
 const {s,m,ctx,mission,failures}=fixture('quiet-tow');
 Object.assign(s,{x:m.towBoat.x+45,y:m.towBoat.y,heading:0,speed:.1});
 assert(mission.act(s,m,ctx,'attach-tow'));assert(mission.act(s,m,ctx,'tow-channel'));
 s.x+=1000;mission.tick(s,m,1,ctx);
 assert(!m.towBoat.attached);assert.equal(failures.length,0);
 Object.assign(s,{x:m.towBoat.x+25,y:m.towBoat.y,speed:0});
 assert(mission.act(s,m,ctx,'attach-tow'));assert(m.towBoat.attached);
});

test('cold cargo is separate, loses viability faster in rough weather, and pays only at the destination berth',()=>{
 const calm=fixture('cold-cargo',{wind:5,waves:.3}),rough=fixture('cold-cargo',{wind:41,waves:6,temperature:10});
 for(const c of [calm,rough]){
  assert.equal(c.m.destination,'st-paul');assert(c.m.coldCargo.kg>0);
  assert.equal(c.s.cargo,0);assert.equal(c.s.salmon,0);
  c.s.hour+=174;c.mission.tick(c.s,c.m,1,c.ctx);
 }
 assert(rough.m.coldCargo.condition<calm.m.coldCargo.condition);
 const {s,m,ctx,mission,claims}=calm;
 mission.dock(s,m,'dutch',ctx);assert.deepEqual(claims,[]);
 Object.assign(s,berthsAt(OLD_HARBOR_QUAY)[0],{moored:berthsAt(OLD_HARBOR_QUAY)[0]});
 mission.dock(s,m,'old-harbor',ctx);assert.deepEqual(claims,[]);
 mission.dock(s,m,'st-paul',ctx);assert.deepEqual(claims,[],'calling at the wrong berth is not delivery');
 Object.assign(s,berthsAt(ST_PAUL_QUAY)[0],{moored:berthsAt(ST_PAUL_QUAY)[0]});
 assert.ok(mission.read(m),'unloaded research cargo can survive reload');
 for(let i=0;i<2;i++)mission.dock(s,m,'st-paul',ctx);
 assert.deepEqual(claims,[850_000]);assert.equal(s.cargo,0);assert.equal(s.salmon,0);
 assert.equal(m.coldCargo.kg,0);
});

test('ships too long for both service docks cannot start cold cargo and ruined research stock cannot sell',()=>{
 const blocked=fixture('cold-cargo');
 assert.equal(SUPPORT_MISSIONS['cold-cargo'].available(blocked.s,{stats:{length:110}}),false);
 assert.equal(SUPPORT_MISSIONS['cold-cargo'].available(blocked.s,{stats:{length:76}}),true);
 const {s,m,ctx,mission,claims,failures}=fixture('cold-cargo',{wind:200,waves:30,temperature:16});
 s.hour+=3100;mission.tick(s,m,1,ctx);assert.equal(failures.length,1);assert.equal(s.cargo,0);
 Object.assign(s,berthsAt(ST_PAUL_QUAY)[0],{moored:berthsAt(ST_PAUL_QUAY)[0]});
 mission.dock(s,m,'st-paul',ctx);assert.deepEqual(claims,[]);
});
