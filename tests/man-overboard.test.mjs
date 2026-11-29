import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step} from '../simulation.mjs';
import {rollOverboard,settleOverboard,dispatchReplacement,stepOverboard,REPLACEMENT_HOVER,REPLACEMENT_DEPARTURE} from '../man-overboard.mjs';
test('rare casualty stops the ship, pays ten percent of the balance once and releases the helm after replacement',()=>{
 const state={x:1000,y:500,money:50000,speed:3,career:{borrowed:0,debt:0}};
 assert.equal(rollOverboard(state,1,()=>1/2500),false);
 assert(rollOverboard(state,-1,()=>0));
 assert.equal(state.speed,0);
 stepOverboard(state,5);
 assert.equal(state.overboard.phase,'film');
 settleOverboard(state);
 settleOverboard(state);
 assert.equal(state.money,45000);
 assert.equal(state.overboard.cost,5000);
 assert.equal(state.career.borrowed,0);
 assert.equal(state.career.debt,0);
 dispatchReplacement(state,{x:0,y:0});
 assert(stepOverboard(state,state.overboard.flightSeconds));
 assert.equal(state.overboard.phase,'flight');
 stepOverboard(state,REPLACEMENT_HOVER);
 assert.equal(state.overboard.phase,'flight');
 stepOverboard(state,REPLACEMENT_DEPARTURE);
 assert.equal(state.overboard,null);
});


test('live wind and waves increase the overboard risk once per completed pot operation',()=>{
 const run=(kind,wind,waves,draw=.0009)=>{
  const s=createGame();
  const weather={wind,waves,rain:0,fog:0,front:0,temperature:4};
  Object.assign(s,{x:1000,y:500,paused:false,realWeather:{value:weather},pots:kind==='haul'?[{id:1,x:1005,y:500,setAt:0}]:[],deckJob:{kind,duration:2,elapsed:0,potId:1,catchKg:10,side:-1}});
  s.career.nextIncident=1e9;
  let rolls=0;
  const random=()=>{rolls++;return draw;};
  step(s,1,random);
  assert.equal(rolls,0);
  step(s,1,random);
  assert.equal(rolls,1);
  assert.equal(s.deckJob,null);
  assert.equal(s.pots.length,kind==='haul'?0:1);
  return s.overboard;
 };
 for(const kind of ['deploy','haul']){
  assert(!run(kind,7,.5));
  assert.equal(run(kind,42,.5)?.side,-1);
  assert.equal(run(kind,7,5.5)?.side,-1);
  assert.equal(run(kind,42,5.5,.0018)?.side,-1);
  assert(!run(kind,150,20,.002));
 }
});

test('rough weather does not roll for an overboard event while cruising',()=>{
 const s=createGame();
 Object.assign(s,{x:1000,y:500,paused:false,speed:2,desiredKnots:5,weatherOverride:'rough'});
 step(s,1,()=>assert.fail('rolled without handling a pot'));
 assert(!s.overboard);
});

test('the replacement helicopter and drop point are framed even at maximum zoom on a narrow screen',async()=>{
 const {replacementPose,replacementCamera}=await import('../man-overboard.mjs');
 const {lookAt,multiply,perspective,project}=await import('../math3d.mjs');
 const w=390,h=860;
 for(const angle of [0,Math.PI/2,Math.PI,Math.PI*1.5])for(const elapsed of [24,29,34]){
  const s={x:5000,y:5000,heading:angle,overboard:{phase:'flight',x:5000+20000*Math.cos(angle),y:5000+20000*Math.sin(angle),flightSeconds:24,elapsed}};
  const deck={x:s.x-4,y:s.y,height:2},pose=replacementPose(s.overboard,s,deck);
  const {target,fit}=replacementCamera(s,pose,.22,w/h);
  for(const tilt of [1,1.9]){
   const eye=[target[0]+36*fit*1.2,62*fit*tilt+target[1]-1.8,target[2]+62*fit*1.2];
   const m=multiply(perspective(Math.PI/4,w/h,.3,1500),lookAt(eye,target));
   for(const point of [[deck.x,deck.height,deck.y],[pose.x,pose.height,pose.y]]){
    const p=project(m,point,w,h);
    assert(p.visible&&p.x>24&&p.x<w-24&&p.y>24&&p.y<h-24,JSON.stringify(p));
   }
  }
 }
});

test('high game speed cannot skip or rush the nearby approach and crew lowering',async()=>{
 const {advanceVoyage}=await import('../voyage.mjs'),{createWake}=await import('../wake.mjs');
 const s=createGame(),w=createWake();
 Object.assign(s,{paused:false,overboard:{phase:'flight',elapsed:16,flightSeconds:24,x:10000,y:2000}});
 advanceVoyage(s,w,.1,15);
 assert(Math.abs(s.overboard.elapsed-16.2)<1e-9);
 let frames=1;while(s.overboard&&frames++<200)advanceVoyage(s,w,.1,15);
 assert(frames>=168&&frames<=173);
});

test('funeral and family payment uses positive cash only and does not change loan balances',()=>{
 for(const money of [-100,0,1000000]){
  const s={money,overboard:{phase:'film'},career:{borrowed:234,debt:345}};
  settleOverboard(s);settleOverboard(s);
  assert.equal(s.overboard.cost,Math.max(0,money)*.10);
  assert.equal(s.money,money-s.overboard.cost);assert.deepEqual(s.career,{borrowed:234,debt:345});
 }
});

test('at maximum zoom the helicopter crosses both frame edges and departs without the lowered crew',async()=>{
 const {replacementPose,replacementCamera,REPLACEMENT_HOVER,REPLACEMENT_DEPARTURE}=await import('../man-overboard.mjs');
 const {lookAt,multiply,perspective,project}=await import('../math3d.mjs');
 const boat={x:5000,y:5000,heading:0},deck={x:4996,y:5000,height:2},arrival=24;
 for(const [width,height] of [[390,860],[1920,1080],[3840,1080]])for(const tilt of [1,1.9])for(const portSide of [-1,1]){
  const event={phase:'flight',x:boat.x+portSide*1400,y:5600,flightSeconds:arrival,elapsed:0};
  const samples=[];
  for(let elapsed=0;elapsed<=arrival+REPLACEMENT_HOVER+REPLACEMENT_DEPARTURE;elapsed+=.125){
   event.elapsed=elapsed;
   const pose=replacementPose(event,boat,deck),fitView=replacementCamera(boat,pose,8,width/height);
   const {target,fit}=fitView??{target:[boat.x,1.8,boat.y],fit:8},mobile=width<760?1.2:1;
   const eye=[target[0]+36*fit*mobile,62*fit*tilt+target[1]-1.8,target[2]+62*fit*mobile];
   const m=multiply(perspective(Math.PI/4,width/height,.3,2400),lookAt(eye,target));
   const p=project(m,[pose.x,pose.height,pose.y],width,height);
   samples.push({elapsed,pose,p,onScreen:p.visible&&p.x>=0&&p.x<=width&&p.y>=0&&p.y<=height});
  }
  assert(!samples[0].onScreen);assert(!samples.at(-1).onScreen);
  assert(samples.filter(s=>s.elapsed<arrival&&s.onScreen).length>=12);
  assert(samples.some(s=>s.elapsed===arrival+5&&s.onScreen&&s.pose.crewHeight!==null));
  assert(samples.filter(s=>s.pose.stage==='depart'&&s.onScreen&&s.pose.crewHeight===null).length>=12);
  assert((samples[0].p.x-width/2)*(samples.at(-1).p.x-width/2)<0);
 }
});
