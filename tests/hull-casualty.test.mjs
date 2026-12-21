import test from 'node:test';
import assert from 'node:assert/strict';
import {beginTow,buyDockServices,createGame,dock,dockServiceOptions,rescue,service,step,towDestination} from '../simulation.mjs';
import {buyBoat,switchOwnedBoat} from '../career.mjs';
import {hullCondition,damageHull,hullListPose} from '../hull-casualty.mjs';
import {restoreSeason,seasonJSON} from '../saves.mjs';

const reload=s=>restoreSeason(JSON.parse(seasonJSON(s)));
const tick=()=>1;
function disabled(side=-1){
 const s=Object.assign(createGame(),{money:1e6});
 s.career.nextIncident=1e8;
 damageHull(s,100,side);
 assert.equal(s.hull,0);
 return s;
}
function moor(s){
 s.paused=false;
 dock(s);
 assert.equal(s.deckJob?.kind,'unload');
 for(let i=0;i<2000&&s.deckJob;i++)step(s,1,tick);
 assert.ok(s.moored);
}

test('impact sets a stable list toward the damaged side without changing undamaged pose',()=>{
 const s=createGame(),waves={roll:.07,pitch:.035,height:.9};
 assert.deepEqual(hullListPose(waves,0,7.6),waves);
 damageHull(s,12,-1);
 assert.equal(hullCondition(s),0);
 damageHull(s,70,-1);
 const first=hullCondition(s);
 assert(first<0);
 damageHull(s,50,1);
 assert.equal(s.hull,0);
 assert.equal(hullCondition(s),-1);
 const pose=hullListPose(waves,hullCondition(s),7.6);
 assert.equal(pose.pitch,waves.pitch);
 assert(pose.roll<-.10&&pose.roll>-.23);
 assert(pose.height<waves.height);
 assert(hullListPose(waves,1,7.6).roll>.25);
});

test('both tow modes keep disabled appearance despite the hull floor until paid hull work',()=>{
 for(const mode of ['tow','rescue']){
  let s=disabled(1),destination=towDestination();
  Object.assign(s,{x:destination.x+180,y:destination.y+75,fuel:0,systemDamage:{tank:{wear:.8}}});
  if(mode==='tow'){
   s.tow={phase:'planning'};
   assert(beginTow(s,[destination]));
   for(let i=0;i<200&&s.tow;i++)step(s,1,tick);
   assert.equal(s.tow,null);
  }else rescue(s);
  assert.equal(s.hull,35);
  assert.equal(hullCondition(s),1);
  moor(s);
  s=reload(s);
  assert.ok(s.moored);
  assert.equal(hullCondition(s),1);
  const price=id=>dockServiceOptions(s).find(option=>option.id===id).cost;
  assert(buyDockServices(s,['tank','fuel'],price('tank')+price('fuel')));
  assert.equal(hullCondition(s),1);
  assert.equal(s.hull,35);
  const balance=s.money;
  s.money=0;
  service(s,'hull');
  assert.equal(hullCondition(s),1);
  s.money=160;
  service(s,'hull');
  assert.equal(s.hull,36);
  assert.equal(hullCondition(s),1);
  s.money=balance;
  assert(buyDockServices(s,['hull'],price('hull')));
  assert.equal(s.hull,100);
  assert.equal(hullCondition(reload(s)),0);
 }
});

test('legacy saves can tow from zero and corrupt damage metadata does not tilt a healthy boat',()=>{
 const s=createGame();
 s.hull=0;
 assert.equal(hullCondition(reload(s)),1);
 rescue(s);
 assert.equal(hullCondition(s),1);
 for(const bogus of [null,NaN,Infinity,-2,'1',{side:1,severity:1}]){
  const copy={...s,hull:100,hullCasualty:bogus};
  assert.equal(hullCondition(reload(copy)),0);
 }
});

test('stored hull retains list when the player switches between boats',()=>{
 let s=disabled(-1);
 rescue(s);
 moor(s);
 s.money=1e9;
 assert(buyBoat(s,'boat-3-1','keep').ok);
 assert.equal(hullCondition(s),0);
 s=reload(s);
 const prior=s.career.storedBoats[0];
 moor(s);
 assert.equal(hullCondition(prior),-1);
 assert(switchOwnedBoat(s,prior.id).ok);
 assert.equal(hullCondition(s),-1);
});
