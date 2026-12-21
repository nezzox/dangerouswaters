import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,depthAt} from '../simulation.mjs';
import {vesselStats} from '../career.mjs';
import {groundsAt} from '../fishing-grounds.mjs';
import {clearWater,inWorld} from '../world.mjs';
import {seaLane} from '../navigation.mjs';
import {rollOverboard,overboardRisk} from '../man-overboard.mjs';
import {
 PASSENGER_MISSIONS,passengerPotSet,rollPassengerRisk,diveLocksHelm,
 DIVE_TRAINING_HOURS,DIVE_DEPLOY_SECONDS,DIVE_RECOVERY_SECONDS,
} from '../harbor-passenger-missions.mjs';

const fixture=(kind,random=()=>.3)=>{
 const s=createGame(),mission=PASSENGER_MISSIONS[kind],m={id:'fixture',kind,acceptedAt:s.hour,deadline:s.hour+mission.duration};
 const notices=[],claims=[],failures=[],relics=[];
 const ctx={depthAt,random,notify:(...v)=>notices.push(v),complete:(bonus=0)=>claims.push(mission.reward+bonus),fail:(...v)=>failures.push(v),awardRelic:x=>relics.push(x)};
 mission.start(s,m,ctx);
 return {s,m,ctx,mission,notices,claims,failures,relics};
};
function findTrainingSite(s,m,ctx){
 const ground=groundsAt(s.hour)[0],p={id:1,x:ground.x,y:ground.y,setAt:s.hour};
 assert(passengerPotSet(s,m,p,ctx),'a crab pot in a real fishing ground reveals a site');
 return p;
}

test('influencer names and backstories vary; only a surviving Dutch arrival above 90% cargo qualifies',()=>{
 const a=fixture('influencer',()=>.12),b=fixture('influencer',()=>.94);
 assert.notEqual(a.m.passenger.name,b.m.passenger.name);
 assert.notEqual(a.m.passenger.backstory,b.m.passenger.backstory);
 const full=vesselStats(a.s).capacity;
 a.s.cargo=full*.8;a.s.salmon=full*.1;
 a.mission.dock(a.s,a.m,'dutch',a.ctx);assert.equal(a.claims.length,0);
 a.s.salmon+=1;
 a.mission.dock(a.s,a.m,'st-paul',a.ctx);assert.equal(a.claims.length,0);
 a.mission.dock(a.s,a.m,'dutch',a.ctx);a.mission.dock(a.s,a.m,'dutch',a.ctx);
 assert.deepEqual(a.claims,[1_000_000]);
 assert.equal(rollPassengerRisk(b.s,b.m,()=>0,{}),true);
 b.s.cargo=full;b.mission.dock(b.s,b.m,'dutch',b.ctx);
 assert.equal(b.claims.length,0);
});

test('passenger and crew use exactly the same per-work probability, independent of check order',()=>{
 for(const weather of [{wind:1,waves:.5},{wind:26,waves:2},{wind:42,waves:5.5},{wind:100,waves:15}]){
  const risk=overboardRisk(weather);
  for(const [draw,shouldLose] of [[risk,false],[risk*.999,true]]){
   const {s,m,ctx,mission,failures}=fixture('influencer');
   assert.equal(rollPassengerRisk(s,m,()=>draw,weather),shouldLose);
   assert.equal(rollOverboard({money:100,crewLosses:0},1,()=>draw,weather),shouldLose);
   assert.equal(s.crewLosses,undefined,'the passenger does not replace a crewmember');
   if(shouldLose){mission.tick(s,m,.1,ctx);mission.tick(s,m,.1,ctx);assert.equal(failures.length,1);}
  }
 }
});

test('first eligible pot marks nearby charted deep water and no later pot moves the objective',()=>{
 const {s,m,ctx}=fixture('dive');
 assert.equal(passengerPotSet(s,m,{id:1,x:180,y:80},ctx),false);
 const p=findTrainingSite(s,m,ctx),target={...m.target};
 assert.equal(m.phase,'sail-to-site');assert(inWorld(target.x,target.y));assert(clearWater(target.x,target.y,220));
 assert(seaLane(p,target,28));assert(depthAt(target.x,target.y)>=95);
 assert(Math.hypot(target.x-p.x,target.y-p.y)>350&&Math.hypot(target.x-p.x,target.y-p.y)<3000);
 assert.equal(passengerPotSet(s,m,{...p,id:2,x:p.x+500},ctx),false);
 assert.deepEqual(m.target,target);
});

test('diver anchors without a jump, spends 36 game hours down, recovers over time and rolls a relic only once',()=>{
 const {s,m,ctx,mission,claims,relics}=fixture('dive');
 const p=findTrainingSite(s,m,ctx);Object.assign(s,p,{paused:false});
 assert.equal(mission.act(s,m,ctx,'anchor'),false);
 Object.assign(s,{x:m.target.x+34,y:m.target.y,speed:2});
 assert.equal(mission.act(s,m,ctx,'anchor'),false);
 const at={x:s.x,y:s.y};s.speed=0;
 let draws=0;ctx.random=()=>{draws++;return .0099;};
 assert.equal(mission.act(s,m,ctx,'anchor'),true);
 assert.deepEqual({x:s.x,y:s.y},at);assert(diveLocksHelm(m));assert.equal(m.phase,'divers-entering');
 mission.tick(s,m,DIVE_DEPLOY_SECONDS*.5,ctx);assert.equal(m.pose.progress,.5);
 mission.tick(s,m,DIVE_DEPLOY_SECONDS*.5,ctx);assert.equal(m.phase,'divers-down');
 assert.deepEqual(relics,[]);assert.equal(draws,0);
 assert.ok(mission.read(m),'can save and resume an active dive');
 s.hour+=DIVE_TRAINING_HOURS-.001;mission.tick(s,m,1,ctx);assert.equal(m.phase,'divers-down');
 s.hour+=.0011;mission.tick(s,m,1,ctx);assert.equal(m.phase,'divers-recovering');assert.equal(m.pose.progress,0);
 mission.tick(s,m,DIVE_RECOVERY_SECONDS*.5,ctx);assert.equal(draws,0);
 mission.tick(s,m,DIVE_RECOVERY_SECONDS*.5,ctx);assert.equal(m.phase,'return-to-dutch');assert(!diveLocksHelm(m));
 mission.tick(s,m,10,ctx);assert.equal(draws,1);assert.deepEqual(relics,['abyssal-sextant']);assert.equal(m.special,true);
 mission.dock(s,m,'old-harbor',ctx);assert.deepEqual(claims,[]);
 mission.dock(s,m,'dutch',ctx);mission.dock(s,m,'dutch',ctx);assert.deepEqual(claims,[500_000]);
});

test('0.01 is not a relic success, malformed anchor progress cannot be restored, and leave/abort releases helm',()=>{
 const context=fixture('dive',()=>.01),{s,m,ctx,mission,relics}=context;
 findTrainingSite(s,m,ctx);Object.assign(s,{x:m.target.x,y:m.target.y,paused:false,speed:0});
 assert(mission.act(s,m,ctx,'anchor'));
 mission.tick(s,m,DIVE_DEPLOY_SECONDS,ctx);
 assert.equal(mission.read({...m,anchorAt:{x:Infinity,y:0}}),null);
 s.hour+=DIVE_TRAINING_HOURS+.00001;mission.tick(s,m,1,ctx);mission.tick(s,m,DIVE_RECOVERY_SECONDS,ctx);
 assert.deepEqual(relics,[]);assert.equal(m.special,false);
 const b=fixture('dive');findTrainingSite(b.s,b.m,b.ctx);Object.assign(b.s,{x:b.m.target.x,y:b.m.target.y,paused:false,speed:0});
 assert(b.mission.act(b.s,b.m,b.ctx,'anchor'));
 assert(b.mission.act(b.s,b.m,b.ctx,'abort-dive'));
 assert(!diveLocksHelm(b.m));assert.equal(b.failures.length,1);
});
