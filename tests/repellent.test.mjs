import {test} from 'node:test';
import assert from 'node:assert/strict';
import {acceptRemoteRepellent,acceptSharedRivalRepellent,applyRivalRepellentStanding,deployRepellent,readRepellentIntervals,readRivalRepellent,repellentTarget} from '../repellent.mjs';
import {rivalPose,rivalTrip} from '../rival.mjs';

test('repellent requires accessible competitor gear; own and fleet pots do not qualify',async()=>{
 const s={x:0,y:0,hour:20,pots:[{id:1,x:0,y:0,setAt:2}],career:{fleet:[{id:'fleet-4',pots:[{id:1,x:1,y:0,setAt:2}]}]},equipment:{repellent:2}};
 assert.deepEqual(await deployRepellent(s),{ok:false,reason:'no-competitor'});
 assert.equal(s.equipment.repellent,2);
 assert.equal(s.pots[0].repellent,undefined);
 assert.equal(s.career.fleet[0].pots[0].repellent,undefined);
});

test('near an active Volkov pot, one charge affects eight hours only and cannot stack',async()=>{
 const {trip}=rivalTrip(0),time=trip.pots[40][0]+5;
 const rival=rivalPose(time),p=rival.pots.find(v=>v.id===41);
 const s={x:p.x,y:p.y,equipment:{repellent:2},rivalVessel:{...rival,pots:[p]}};
 const target=repellentTarget(s);
 assert.equal(target.id,p.id);assert.equal(target.kind,'rival');
 assert.equal((await deployRepellent(s)).ok,true);
 assert.equal(s.equipment.repellent,1);
 assert.equal((await deployRepellent(s)).ok,false);
 assert.equal(s.equipment.repellent,1);
 const [effect]=readRivalRepellent(s.repellentRival);
 assert.equal(effect.start,time);assert.equal(effect.end,time+8);assert.ok(effect.start-p.setAt>4);
 const original=rivalPose(124),changed=applyRivalRepellentStanding(s,rivalPose(124));
 const lost=p.kg*.5*8/(p.haulAt-p.setAt);
 assert.ok(Math.abs((original.landed-changed.landed)-lost)<1e-8);
 assert.ok(Math.abs((original.earned-changed.earned)-lost*p.rate)<1e-6);
 assert.ok(changed.landed>original.landed-p.kg*.5,'catch before activation is not erased');
 assert.deepEqual(readRivalRepellent(JSON.parse(JSON.stringify(s.repellentRival))),s.repellentRival);
 assert.deepEqual(readRivalRepellent([{...effect,end:time+27},null]),[]);
});

test('one valid remote action treats the selected competitor’s nearby pots in the receiving clock',()=>{
 const p={id:1,x:250,y:0,setAt:9},near={id:2,x:250,y:100,setAt:9},far={id:3,x:250,y:135,setAt:9},s={hour:20,pots:[p,near,far],career:{fleet:[{id:'fleet-2',pots:[{id:1,x:250,y:70,setAt:9}]}]}};
 const request={id:1,x:250,y:0,boat:''};
 assert.equal(acceptRemoteRepellent(s,request,{x:10,y:0}),false);
 assert.equal(acceptRemoteRepellent(s,{...request,boat:'fleet-2'},{x:190,y:0}),false);
 assert.equal(acceptRemoteRepellent(s,{...request,x:249},{x:190,y:0}),false);
 assert.equal(acceptRemoteRepellent(s,request,{x:190,y:0}),true);
 assert.deepEqual(p.repellent,[[20,28]]);
 assert.deepEqual(near.repellent,[[20,28]]);
 assert.equal(far.repellent,undefined);
 assert.equal(acceptRemoteRepellent(s,request,{x:190,y:0}),false);
 assert.equal(s.career.fleet[0].pots[0].repellent,undefined);
 s.hour=29;s.deckJob={kind:'haul',potId:1};
 assert.equal(acceptRemoteRepellent(s,request,{x:190,y:0}),false);
 assert.deepEqual(readRepellentIntervals([[20,28],[22,30],[-5,1],[9,400],[40,48]],9),[[20,28],[28,30],[40,45]]);
});

test('Deep Basket repellent can run after hour 36 and never beyond hour 70',()=>{
 const p={id:1,x:250,y:0,setAt:2,potModel:'deepbasket'},s={hour:68,pots:[p],career:{}};
 const request={id:1,x:250,y:0,boat:''};
 assert.equal(acceptRemoteRepellent(s,request,{x:190,y:0}),true);
 assert.deepEqual(p.repellent,[[68,72]]);
 assert.deepEqual(readRepellentIntervals(p.repellent,p.setAt,70),[[68,72]]);
 assert.deepEqual(readRepellentIntervals(p.repellent,p.setAt,36),[]);
});

test('remote delivery validates stale actions and charges only on acknowledged application',async()=>{
 const s={x:1,y:0,equipment:{repellent:1}};
 let ack;
 const multiplayer={peers:[{id:'captain',name:'Captain',pots:[{id:3,x:0,y:0}]}],canRepel:()=>true,
  sendRepellent:()=>new Promise(resolve=>{ack=resolve;})};
 const p=deployRepellent(s,{multiplayer});
 assert.equal(s.equipment.repellent,1);
 assert.equal((await deployRepellent(s,{multiplayer})).reason,'busy');
 ack(false);assert.equal((await p).reason,'target-changed');assert.equal(s.equipment.repellent,1);
 const q=deployRepellent(s,{multiplayer});ack(true);assert.equal((await q).ok,true);assert.equal(s.equipment.repellent,0);
});

test('a shared rival event must match a nearby live rig and the current shared time',()=>{
 const {trip}=rivalTrip(0),time=trip.pots[40][0]+5,p=rivalPose(time).pots.find(v=>v.id===41);
 const s={rivalVessel:rivalPose(time)};
 const target={...p,start:time};
 assert.equal(acceptSharedRivalRepellent(s,target,{x:p.x+400,y:p.y}),false);
 assert.equal(acceptSharedRivalRepellent(s,{...target,start:time-2},p),false);
 assert.equal(acceptSharedRivalRepellent(s,target,p),true);
 assert.equal(acceptSharedRivalRepellent(s,target,p),false);
});
