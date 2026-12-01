import {test} from 'node:test';
import assert from 'node:assert/strict';
import {clearWater,isLand} from '../world.mjs';
import {seaLane} from '../navigation.mjs';
import {createGame} from '../simulation.mjs';
import {restoreSeason,seasonJSON} from '../saves.mjs';
import route from '../rival-route.json' with {type:'json'};
import {rivalPose,rivalTrip,chooseRivalLine,rivalGear,applyRivalTheft,stepSoloRival,RIVAL_DESIGN} from '../rival.mjs';

test('the 100 m rival visits distinct grounds, works ten pots and only credits Dutch Harbor landings',()=>{
 const first=rivalPose(0);
 assert.equal(first.name,'Viktor Volkov');
 assert.equal(first.length,100);
 assert.equal(first.earned,0);
 assert.ok(!('skills' in first));
 let start=0,landed=0;
 for(const trip of route.trips){
  let from=route.start;
  for(const [at,x,y,mode] of trip.legs){
   const b=rivalPose(start+at-1e-6);
   if(mode==='landing'){
    assert.deepEqual([x,y],route.start);
    assert.deepEqual([b.x,b.y],route.start);
    assert.equal(b.landed,landed+trip.kg);
   }else if(!['castoff','docking','turn-in'].includes(mode)){
    assert.ok(seaLane({x:from[0],y:from[1]},{x,y},['entry','set','turn','haul','exit'].includes(mode)?420:62));
   }
   for(const a of [-.5,0,.5])for(const c of [-.5,0,.5])
    assert.equal(isLand(b.x+a*b.length*Math.cos(b.heading)-c*b.beam*Math.sin(b.heading),b.y+a*b.length*Math.sin(b.heading)+c*b.beam*Math.cos(b.heading)),false);
   from=[x,y];
  }
  assert.equal(trip.pots.length,10);
  const mid=(trip.pots.at(-1)[0]+trip.pots[0][3])/2;
  assert.equal(rivalPose(start+mid).pots.length,10);
  assert.equal(rivalPose(start+2).landed,landed);
  landed+=trip.kg;start+=trip.legs.at(-1)[0];
 }
 assert.equal(rivalPose(start+.1).landed,landed);
 assert.ok(clearWater(-500,-7900,420));
});
test('a rival string takes a safe parallel lane, does not replace player pots',()=>{
 const {trip}=rivalTrip(0),[a,b]=trip.pots;
 const dx=b[1]-a[1],dy=b[2]-a[2],d=Math.hypot(dx,dy),nx=-dy/d,ny=dx/d;
 const gear=[['first',a[1]+nx*75,a[2]+ny*75,2],['second',b[1]+nx*75,b[2]+ny*75,2]];
 const offset=chooseRivalLine(trip,gear);
 assert.ok(offset&&Math.hypot(...offset)>15&&Math.hypot(...offset)<290);
 const [p]=rivalPose(a[0]+.01,...offset).pots;
 assert.ok(Math.hypot(p.x-gear[0][1],p.y-gear[0][2])>=90);
});
test('one theft cannot destroy a reused pot number or a pot already on the crane',()=>{
 const s=createGame();s.pots=[{id:1,x:410,y:420,setAt:2}];s.deck=7;
 const [key]=rivalGear(s)[0];
 s.deckJob={kind:'haul',potId:1};
 assert.equal(applyRivalTheft(s,key),false);
 s.deckJob=null;
 assert.equal(applyRivalTheft(s,key),true);
 assert.equal(s.lostPots,1);
 assert.equal(applyRivalTheft(s,key),false);
 s.pots=[{id:1,x:410,y:420,setAt:4}];
 assert.equal(applyRivalTheft(s,key),false);
 assert.equal(s.pots.length,1);
});
test('solo rival progress survives saves without storing the rendered ship or using shared state',()=>{
 const s=createGame();s.rivalVessel=rivalPose(5);
 stepSoloRival(s,.5,()=>1);
 const copy=restoreSeason(JSON.parse(seasonJSON(s)));
 assert.equal(copy.soloRival.hours,.5);
 assert.equal(copy.rivalVessel,undefined);
 assert.ok(RIVAL_DESIGN.rival);
});

test('the rival supplies a finite hull roll and suppresses engine sound out of range',async()=>{
 const {rivalAudibility}=await import('../soundscape.mjs');
 assert.ok(Number.isFinite(RIVAL_DESIGN.roll));
 const rivalVessel=rivalPose(0);
 const near={...rivalVessel,rivalVessel},far={...near,x:near.x+800};
 assert.ok(rivalAudibility(near)>.5);
 assert.equal(rivalAudibility(far),0);
 assert.equal(rivalAudibility({...near,paused:true}),0);
});
