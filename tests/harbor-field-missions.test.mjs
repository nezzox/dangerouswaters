import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FIELD_MISSIONS as F} from '../harbor-field-missions.mjs';
import {createGame} from '../simulation.mjs';
import {BOATS} from '../catalog.mjs';
import {QUAY,berthsAt,restoreBerth,serviceApproach} from '../harbor.mjs';
import {ST_PAUL_QUAY,OLD_HARBOR_QUAY,clearWater} from '../world.mjs';
import {planSeaRoute,seaLane} from '../navigation.mjs';

const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const start=(kind,id='test-round')=>{
 const s=createGame(),f=F[kind],m={id,kind,acceptedAt:s.hour,deadline:s.hour+f.duration};
 const notices=[],rewards=[],fails=[],ctx={
  notify:(...msg)=>notices.push(msg),complete:bonus=>rewards.push(f.reward+bonus),fail:(...msg)=>fails.push(msg)
 };
 return {s,m,f,ctx,notices,rewards,fails};
};
const move=(s,p)=>Object.assign(s,{x:p.x,y:p.y,moored:null,deckJob:null,paused:false,speed:0});
function moor(s,q){
 const m=restoreBerth(berthsAt(q)[0],s.career.boat);
 assert(m);
 Object.assign(s,m,{moored:m,speed:0,deckJob:null});
}
function discover(s,m,f,ctx){
 assert(m.target.approximate);
 const center=m.target;
 for(let dx=-360;dx<=360&&!m.found;dx+=90){
  for(let dy=-360;dy<=360&&!m.found;dy+=90){
   move(s,{x:center.x+dx,y:center.y+dy});f.tick(s,m,1,ctx);
  }
 }
 assert(m.found);
 assert(dist(center,m.target)>100&&dist(center,m.target)<center.radius);
 assert(clearWater(m.target.x,m.target.y,28));
 move(s,m.target);f.tick(s,m,1,ctx);
}

test('Last Radio Call gives three progressive local searches and an actual sheltered hand-off',()=>{
 for(const id of ['caseA','caseB']){
  let {s,m,f,ctx,notices,rewards}=start('radio',id);
  assert(f.start(s,m,ctx));
  assert.equal(f.act(s,m,ctx,'investigate'),false);
  for(let leg=0;leg<3;leg++){
   assert.equal(m.leg,leg);
   const target=m.target;
   f.tick(s,m,0,ctx);
   assert.equal(m.target,target);
   discover(s,m,f,ctx);
   s.speed=8;
   assert.equal(f.act(s,m,ctx,leg===2?'rescue':'investigate'),false);
   s.speed=0;
   assert(f.act(s,m,ctx,leg===2?'rescue':'investigate'));
   m=f.read({...m,target:{x:1,y:2,label:'tampered'}});
   assert(m);assert.notEqual(m.target.label,'tampered');
  }
  assert.equal(m.phase,'return');
  assert.equal(rewards.length,0);
  move(s,serviceApproach(QUAY));assert.equal(f.dock(s,m,'dutch',ctx),false);
  moor(s,ST_PAUL_QUAY);assert.equal(f.dock(s,m,'st-paul',ctx),false);
  moor(s,QUAY);assert(f.dock(s,m,'dutch',ctx));assert.equal(f.dock(s,m,'dutch',ctx),false);
  assert.deepEqual(rewards,[1500000]);assert(notices.length>=6);
 }
});

test('storms end a stalled search only in the actual area; time and hydration also gate awards',()=>{
 const {s,m,f,ctx,fails,rewards}=start('radio');
 f.start(s,m,ctx);
 ctx.weather={waves:7};s.hour+=12;
 f.tick(s,m,1,ctx);
 assert.equal(fails.length,0,'outside area on the way out');
 move(s,m.target);s.hour+=9;
 f.tick(s,m,1,ctx);
 assert.equal(m.phase,'failed');
 assert.equal(f.tick(s,m,1,ctx),false);
 assert.equal(fails.length,1);assert.deepEqual(rewards,[]);
 assert.equal(f.read(m),null);
 const late=start('radio');late.f.start(late.s,late.m,late.ctx);
 late.s.hour=late.m.deadline;
 assert.equal(late.f.act(late.s,late.m,late.ctx,'rescue'),false);
 assert.equal(late.fails.length,1);
});

test('The Bering Sea Post has fuel and hull gates, real routes and a concealed second hop',()=>{
 const blocked=start('post');
 assert(!blocked.f.eligible(blocked.s),'starter cannot traverse open-ocean leg on one tank');
 assert.equal(blocked.f.start(blocked.s,blocked.m,blocked.ctx),false);
 blocked.s.career.boat=BOATS.find(b=>b.length>61).id;
 assert.match(blocked.f.block(blocked.s),/61/);

 let {s,m,f,ctx,rewards,fails}=start('post');
 s.career.boat='boat-1-8';
 assert(f.eligible(s));assert(f.start(s,m,ctx));
 assert.equal(m.target.label,'St. Paul Harbor');
 assert(m.deadline-m.acceptedAt>f.duration);
 const validRoute=(origin,waypoints)=>{
  let from=origin,end=waypoints.at(-1),length=0;
  for(const p of waypoints){
   const route=dist(from,p)<35e3?planSeaRoute(from,p):seaLane(from,p,28)?[p]:null;
   assert(route,`No safe leg to ${p.label}, ${Math.round(dist(from,p))} m`);
   for(const to of route){assert(seaLane(from,to,28));length+=dist(from,to);from=to;}
  }
  assert.deepEqual(from,end);return length;
 };
 const km1=validRoute(serviceApproach(QUAY),[...m.via,m.target])/1000;
 assert(km1>400);
 moor(s,OLD_HARBOR_QUAY);assert.equal(f.dock(s,m,'old-harbor',ctx),false);
 move(s,m.target);assert.equal(f.dock(s,m,'st-paul',ctx),false);
 moor(s,ST_PAUL_QUAY);assert(f.dock(s,m,'st-paul',ctx));
 assert.equal(m.target.label,'Old Harbor Ferry Dock');
 m=f.read(JSON.parse(JSON.stringify(m)));assert.equal(m.leg,1);
 const km2=validRoute(serviceApproach(ST_PAUL_QUAY),[...m.via,m.target])/1000;
 assert(km2>1000);
 // At 5 m/s, including the game's voyage multiplier, the route still has slack.
 const pace=5*(1+Math.max(0,5*1.94384-5)**2*.018);
 s.hour+=(km1+km2)*1000/pace/45+24;
 assert(s.hour<m.deadline);
 moor(s,OLD_HARBOR_QUAY);assert(f.dock(s,m,'old-harbor',ctx));
 assert.deepEqual(rewards,[350000]);assert.equal(fails.length,0);
});

test('Ghost Gear Bounty needs three separate recoveries and resolves its Volkov choice once',()=>{
 for(const keep of [false,true]){
  let {s,m,f,ctx,rewards}=start('ghost');
  const deck=s.deck;
  f.start(s,m,ctx);
  const old=m.target;
  assert.equal(f.act(s,m,ctx,'recover'),false);
  for(let leg=0;leg<3;leg++){
   assert.equal(m.leg,leg);
   const saved=f.read(JSON.parse(JSON.stringify(m)));assert(saved);m=saved;
   discover(s,m,f,ctx);
   assert(f.act(s,m,ctx,'recover'));
   if(m.phase==='tag'){
    assert(f.read(m));assert.equal(f.act(s,m,ctx,'bad'),false);
    assert(f.act(s,m,ctx,keep?'keep-tag':'return-tag'));
   }
  }
  assert.equal(m.phase,'return');
  assert.notDeepEqual(m.target,old);assert.equal(s.deck,deck);assert.deepEqual(rewards,[]);
  moor(s,QUAY);assert(f.dock(s,m,'dutch',ctx));
  assert.equal(f.dock(s,m,'dutch',ctx),false);
  assert.deepEqual(rewards,[keep?800000:900000]);
  assert.equal(s.deck,deck+(keep?1:0));
  assert.equal(s.volkovDeck??0,keep?1:0);
 }
});

test('upgraded sonar finds ghost gear from farther out, but still requires working range',()=>{
 const a=start('ghost');a.f.start(a.s,a.m,a.ctx);
 discover(a.s,a.m,a.f,a.ctx);
 const contact=a.m.target,b=start('ghost');b.f.start(b.s,b.m,b.ctx);
 move(b.s,{x:contact.x+265,y:contact.y});
 b.f.tick(b.s,b.m,1,b.ctx);assert.equal(b.m.found,false);
 b.s.career.parts.sonar=5;
 b.f.tick(b.s,b.m,1,b.ctx);assert.equal(b.m.found,true);assert.equal(b.m.actions.length,0);
 assert.equal(b.f.act(b.s,b.m,b.ctx,'recover'),false);
});

test('all mail-eligible catalog hulls can restore their calculated travel deadline',()=>{
 let eligible=0;
 for(const boat of BOATS){
  const {s,m,f,ctx}=start('post');s.career.boat=boat.id;
  if(!f.eligible(s))continue;
  eligible++;
  assert(f.start(s,m,ctx),boat.name);
  assert.equal(f.read(JSON.parse(JSON.stringify(m)))?.deadline,m.deadline,boat.name);
 }
 assert(eligible>100);
});
