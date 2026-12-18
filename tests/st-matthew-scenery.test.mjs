import {test} from 'node:test';
import assert from 'node:assert/strict';
import {QUAY,PORT_QUAYS,quayPoint,berthsAt,restoreBerth,vesselIntersectsHarbor} from '../harbor.mjs?v=0.18.131';
import {MATTHEW_QUAY,geoToWorld,isLand,PLACES} from '../world.mjs?v=0.18.131';
import {buildPortScenery} from '../port-scenery.mjs';
import {createGame,dock,nearPort} from '../simulation.mjs';
import {restoreSeason,seasonJSON} from '../saves.mjs';
import {inHarbor,shopReady} from '../career.mjs?v=0.18.131';
const old={...quayPoint(0,-12,MATTHEW_QUAY),heading:MATTHEW_QUAY.heading};
test('St. Matthew keeps land and its map marker but has no working harbor or collision apron',()=>{
 assert.deepEqual(PORT_QUAYS,[QUAY]);assert.deepEqual(berthsAt(MATTHEW_QUAY),[]);
 assert.equal(restoreBerth(old,'nordvind'),null);
 assert.equal(buildPortScenery(MATTHEW_QUAY,true).length,0);
 assert.equal(isLand(...Object.values(geoToWorld(-172.85,60.46))),true);
 assert(PLACES.some(p=>p.name==='St. Matthew Island'));
 const apron=quayPoint(-250,30,MATTHEW_QUAY);assert.equal(isLand(apron.x,apron.y),false);
 const s={...createGame(),...quayPoint(0,-60,MATTHEW_QUAY),heading:old.heading,cargo:240,paused:false};
 assert.equal(nearPort(s),false);assert.equal(inHarbor(s),false);assert.equal(shopReady(s),false);
 dock(s);assert.equal(s.deckJob,null);assert.equal(s.cargo,240);
});
test('recovering saves at St. Matthew removes obsolete berths and work but retains the boat, money and catch',()=>{
 for(const slot of [old,{...quayPoint(-272,-12,MATTHEW_QUAY),heading:old.heading}]){
  const legacy={...createGame(),...slot,moored:slot,cargo:240};
  for(const kind of ['unload','undock']){
   legacy.deckJob={kind,...slot,elapsed:.1,duration:20,approach:10,startHeading:slot.heading,
    cargoKg:240,berth:slot,targetX:slot.x+32,targetY:slot.y,targetHeading:slot.heading};
   const s=restoreSeason(JSON.parse(seasonJSON(legacy)));
   assert.ok(s);assert.equal(s.moored,null);assert.equal(s.deckJob,null);
   assert.equal(s.cargo,240);assert.equal(s.money,legacy.money);assert.equal(s.career.boat,legacy.career.boat);
   assert.ok(Math.hypot(s.x-legacy.x,s.y-legacy.y)<1200);assert.equal(vesselIntersectsHarbor(s),false);
  }
 }
});
