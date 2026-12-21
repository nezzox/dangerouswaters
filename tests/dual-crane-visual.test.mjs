import test from 'node:test';
import assert from 'node:assert/strict';
import {boatById,BOATS} from '../catalog.mjs';
import {deckWorkPose} from '../deck-work.mjs';
import {dualCranePose,armClearanceSquared} from '../dual-crane-visual.mjs';

const mock=(id='boat-3-1',deck=6,side=1)=>({x:0,y:0,heading:0,deck,hour:50,career:{boat:id},
 deckJob:{kind:'haul',layout:'both',side,elapsed:4,duration:28},
 secondaryDeckJob:{kind:'deploy',layout:'both',side:-side,elapsed:4,duration:7}});
const design=id=>({...boatById(id),dualDeckCrane:true});
const render=(state,d=design(state.career.boat),lastSide=1)=>dualCranePose(state,d,deckWorkPose(state.deckJob,state,d),lastSide);

test('the installed crane has one mast, independent arm targets and its own lifted second pot',()=>{
 const s=mock(),a=render(s);
 assert(a.parallel);assert(a.lower.main);assert(a.upper.secondary);
 assert.deepEqual([a.lower.base[0],a.lower.base[2]],[a.upper.base[0],a.upper.base[2]]);
 assert(a.lower.base[1]<a.upper.base[1]);assert(a.upper.pose.visible);
 assert(a.upper.pose.position[2]<0&&a.lower.pose.position[2]>0);
 assert.equal(a.upper.tip[0],a.upper.pose.position[0]);assert.equal(a.upper.tip[2],a.upper.pose.position[2]);
 assert.notEqual(a.upper.tip[2],a.lower.tip[2]);
 assert.equal(render(s,boatById(s.career.boat)),null);
 const before=a.upper.tip;
 s.secondaryDeckJob.elapsed=1;
 assert.notDeepEqual(render(s).upper.tip,before);
 assert.deepEqual(render(s).lower.tip,a.lower.tip);
 s.secondaryDeckJob.released={x:1,y:2,at:s.hour};
 s.secondaryDeckJob.elapsed=s.secondaryDeckJob.duration*.93;
 const released=render(s);
 assert(released.lower.main);assert(released.upper.returning);assert(!released.upper.secondary);assert(!released.upper.pose.visible);
});

test('solo setting uses the upper arm and inconsistent same-side jobs do not duplicate pots',()=>{
 const s=mock();
 s.secondaryDeckJob.side=s.deckJob.side;
 assert(!render(s).parallel);assert(!render(s).upper.secondary);
 s.deckJob={...s.deckJob,kind:'deploy'};
 const set=render(s);
 assert(set.upper.main);assert(!set.lower.main);
 s.deckJob=null;
 const rest=render(s);
 assert(!rest.lower.main&&!rest.upper.main&&!rest.upper.secondary);
});

test('distance detects crossing boom sections independent of pivot separation',()=>{
 const across={base:[2,0,0],elbow:[0,0,0],tip:[-2,0,0]};
 const fore={base:[1,0,3],elbow:[1,0,0],tip:[1,0,-3]};
 assert(armClearanceSquared(across,fore)<1e-8);
 assert.equal(armClearanceSquared(across,Object.fromEntries(Object.entries(fore).map(([k,p])=>[k,[p[0],p[1]+1,p[2]]]))),1);
});

test('full rack clearance sample across all eligible Twin, Frontier, Atlas and Oceanic hulls',()=>{
 const hulls=BOATS.filter(b=>b.hauler==='both'&&!b.hullStyle&&!b.rampBow&&b.length>=32&&b.beam>=9&&b.crew>=4);
 assert.equal(hulls.length,40);
 for(const hull of hulls)for(const side of [-1,1])for(const deck of [1,9,Math.ceil(hull.pots*.55),hull.pots,hull.pots+24]){
  for(const start of [0,.13,.27,.54,.72])for(const p of [.05,.17,.28,.44,.63,.77,.89]){
   const s=mock(hull.id,deck,side);
   s.deckJob.elapsed=start*28+p*7;s.secondaryDeckJob.elapsed=p*7;
   const v=render(s,{...hull,dualDeckCrane:true});
   const expected=[v.lower.tip,v.upper.tip];
   assert(v.clearanceSquared>=.59**2,`${hull.name}: ${side}/${deck}/${start}/${p} ${Math.sqrt(v.clearanceSquared).toFixed(3)} m`);
   assert(expected.every(tip=>tip.every(Number.isFinite)));
  }
 }
});
