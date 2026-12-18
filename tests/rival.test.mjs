import {test} from 'node:test';
import assert from 'node:assert/strict';
import {clearWater,isLand} from '../world.mjs';
import {seaLane} from '../navigation.mjs';
import {groundsAt} from '../fishing-grounds.mjs';
import {LEGACY_GROUND_COUNT} from '../crab-ground-data.mjs';
import {crabGroundQuote} from '../catch-value.mjs';
import {AUTOMATION_MIN_BAND} from '../sonar-bands.mjs';
import {autologCrabContact} from '../sonar-signal.mjs';
import {createGame} from '../simulation.mjs';
import {restoreSeason,seasonJSON} from '../saves.mjs';
import route from '../rival-route.json' with {type:'json'};
import {rivalPose,rivalTrip,chooseRivalLine,rivalGear,applyRivalTheft,stepSoloRival,RIVAL_DESIGN} from '../rival.mjs';

test('the 100 m rival visits distinct grounds, works 100 pots and only credits Dutch Harbor landings',()=>{
 const first=rivalPose(0);
 assert.equal(first.name,'Viktor Volkov');
 assert.equal(first.length,100);
 assert.equal(first.earned,0);
 assert.ok(!('skills' in first));
 for(const nth of [0,1,6,9,24,90]){
  const start=nth*route.slotHours,{trip,landed}=rivalTrip(start);
  let from=route.start;
  for(const [at,x,y,mode] of trip.legs){
   const b=rivalPose(start+at-1e-6);
   if(mode==='landing'){
    assert.deepEqual([x,y],route.start);
    assert.deepEqual([b.x,b.y],route.start);
    assert.equal(b.landed,landed+trip.kg);
   }else if(!['castoff','docking','turn-in'].includes(mode)){
    assert.ok(seaLane({x:from[0],y:from[1]},{x,y},['entry','set','turn','haul','exit','soak'].includes(mode)?125:62));
   }
   for(const a of [-.5,0,.5])for(const c of [-.5,0,.5])
    assert.equal(isLand(b.x+a*b.length*Math.cos(b.heading)-c*b.beam*Math.sin(b.heading),b.y+a*b.length*Math.sin(b.heading)+c*b.beam*Math.cos(b.heading)),false);
   from=[x,y];
  }
  assert.equal(trip.pots.length,100);
  const mid=(trip.pots.at(-1)[0]+trip.pots[0][3])/2;
  assert.equal(rivalPose(start+mid).pots.length,100);
  assert.equal(rivalPose(start+2).landed,landed);
  assert.equal(rivalPose(start+route.slotHours+.1).landed,landed+trip.kg);
 }

 assert.ok(clearWater(-500,-7900,420));
});
test('a rival string takes a safe parallel lane, does not replace player pots',()=>{
 const {trip}=rivalTrip(0),a=trip.pots[0],b=trip.pots[9];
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

test('Volkov works the extra pots individually and brings home substantially larger catches without exceeding gear capacity',()=>{
 const s=createGame();s.career.skills.crab=5;s.career.parts.sonar=5;
 for(const slot of [0,1,6,24,90,2019,3030,3031,3032,8003]){
  const offset=slot*route.slotHours,{trip}=rivalTrip(offset);
  const [,ax,ay]=trip.pots[0],[,bx,by]=trip.pots[9],d=Math.hypot(bx-ax,by-ay);
  assert(trip.kg>=15000);
  assert.equal(trip.potKg.length,trip.pots.length);
  assert.equal(trip.potKg.reduce((a,b)=>a+b,0),trip.kg);
  for(const [i,[set,x,y,haul]] of trip.pots.entries()){
   assert(trip.potKg[i]>0&&trip.potKg[i]<=200);
   assert(haul-set>10);
   if(i){
    assert(Math.hypot(x-trip.pots[i-1][1],y-trip.pots[i-1][2])>=55);
    assert.equal(rivalPose(offset+set+.001).pots.length,i+1);
   }
   s.hour=offset+set;
   for(const shift of [0,-220,220]){
    const {band}=autologCrabContact(s,{x:x-(by-ay)/d*shift,y:y+(bx-ax)/d*shift});
    assert(band>=AUTOMATION_MIN_BAND, `slot ${slot}, pot ${i+1}, band ${band}`);
   }
   for(const [end,mode,kind] of [[set,'set','deploy'],[haul,'haul','haul']]){
    const index=trip.legs.findIndex(row=>row[0]===end&&row[3]===mode);
    const frame=rivalPose(offset+end-.001);
    assert.equal(frame.deckJob.kind,kind);
    assert.equal(frame.deckJob.potId,i+1);
    assert(frame.deckJob.elapsed/frame.deckJob.duration>.97);
    if(kind==='haul')assert.equal(frame.deckJob.catchKg,trip.potKg[i]);
    const boundary=rivalPose(offset+trip.legs[index-1][0]+.001);
    assert(boundary.deckJob.elapsed/boundary.deckJob.duration<.04);
   }
  }

 }
});

test('the rival departs for the third or fourth highest live Bering ground quote and locks the choice for that voyage',()=>{
 for(const slot of [0,1,2,7,18,102,319,1009,2019,3029,3030,3031,3032,3033,6062,10265,31909]){
  const hour=slot*route.slotHours;
  const ranked=groundsAt(hour).slice(0,LEGACY_GROUND_COUNT).map(g=>({id:g.id,rate:crabGroundQuote({hour},g)})).sort((a,b)=>b.rate-a.rate||a.id-b.id);
  const a=rivalTrip(hour),b=rivalTrip(hour+route.slotHours-.001);
  assert.equal(a.rank,3+slot%2);
  assert.equal(a.trip.id,ranked[a.rank-1].id);
  assert.equal(a.rate,Math.round(ranked[a.rank-1].rate));
  assert.equal(a.trip,b.trip);
  assert.equal(rivalPose(hour).earned,a.earned);
  assert.equal(rivalPose(hour+route.slotHours).earned,a.earned+a.trip.kg*a.rate);
 }
});

test('Volkov cruises at 30 knots between the harbor approach and the fishing area',()=>{
 const {trip}=rivalTrip(0);
 assert.equal(route.slots.length,3032);
 for(const [i,[end,x,y,mode]] of trip.legs.entries()){
  if(mode!=='travel')continue;
  const [start,px,py]=trip.legs[i-1];
  assert(Math.abs(Math.hypot(x-px,y-py)/(end-start)/1852-30)<.02);
  assert.equal(rivalPose((start+end)/2).speed*3600/1852,30);
 }
 assert.equal(rivalPose(trip.pots[0][0]-.01).speed,4.7);
});
