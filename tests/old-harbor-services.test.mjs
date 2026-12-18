import test from 'node:test';
import assert from 'node:assert/strict';
import {OLD_HARBOR_QUAY,ST_PAUL_QUAY,inWorld,clearWater,isLand,geoToWorld,worldToGeo} from '../world.mjs?v=0.18.132';
import {PORT_QUAYS,QUAY,berthsAt,quayPoint,serviceApproach,serviceOnlyQuayAt,nearestServiceQuay,vesselIntersectsHarbor} from '../harbor.mjs?v=0.18.132';
import {createGame,dock,undock,step,service,dockServiceOptions,buyDockServices,nearPort} from '../simulation.mjs?v=0.18.132';
import {inHarbor,shopReady} from '../career.mjs?v=0.18.132';
import {restoreSeason,seasonJSON} from '../saves.mjs?v=0.18.132';
import {playerPresence} from '../multiplayer.mjs?v=0.18.132';
const q=OLD_HARBOR_QUAY;
const starter=()=>Object.assign(createGame(),quayPoint(0,-95,q),{
 heading:q.heading,paused:false,weatherOverride:'calm',cargo:240,salmon:110,rareHold:{'rare-1':1},landed:20,
 money:60000,fuel:100,hull:75,lostPots:1,systemDamage:{winch:{wear:.7,stage:'warning'}},
});
function finish(s){
 for(let i=0;i<450&&s.deckJob;i++){
  step(s,1);
  assert(!vesselIntersectsHarbor(s),`hull intersects the South Kodiak shoreline at second ${i+1}`);
 }
 assert.equal(s.deckJob,null);
}
test('Old Harbor charted ferry head uses the Gulf map and is distinct from other berths',()=>{
 const {lat,lon}=worldToGeo(q.x,q.y);
 assert.ok(Math.abs(lat-57.1997175)<1e-7);
 assert.ok(Math.abs(lon-(-153.3068125))<1e-7);
 assert(inWorld(q.x,q.y),'Old Harbor must be inside the Gulf map extension');
 const deck=quayPoint(0,5,q),water=quayPoint(0,-12,q);
 assert.equal(isLand(deck.x,deck.y),true);
 assert.equal(isLand(water.x,water.y),false);
 const dolphin=geoToWorld(-153.3073675,57.1994475),trestle=geoToWorld(-153.30757,57.20007375);
 assert(isLand(dolphin.x,dolphin.y));assert(isLand(trestle.x,trestle.y));
 assert.deepEqual(PORT_QUAYS,[QUAY]);
 assert.equal(berthsAt(q).length,1);
 assert.equal(berthsAt(ST_PAUL_QUAY).length,1);
 assert.equal(serviceOnlyQuayAt(QUAY),undefined);
 assert.equal(serviceOnlyQuayAt(ST_PAUL_QUAY),ST_PAUL_QUAY);
 assert.equal(serviceOnlyQuayAt(water),q);
 assert.equal(nearestServiceQuay(water),q);
 for(const port of [q,ST_PAUL_QUAY]){
  const approach=serviceApproach(port);
  assert(clearWater(approach.x,approach.y,28),'charted approach must be valid for autopilot');
  assert.equal(serviceOnlyQuayAt(approach),port);
 }
});
test('Old Harbor docks, resumes, fuels and repairs, with no sale of any held catch',()=>{
 const s=starter(),cash=s.money;
 assert(nearPort(s));assert.equal(inHarbor(s),false);assert.equal(shopReady(s),false);
 assert.equal(service(s,'fuel'),'Dock in harbor first.');
 assert.equal(service(s,'hull'),'Dock in harbor first.');
 dock(s);
 assert.equal(s.deckJob?.kind,'serviceDock');
 assert.equal(serviceOnlyQuayAt(playerPresence(s).berth),q);
 step(s,1);
 const resumed=restoreSeason(JSON.parse(seasonJSON(s)));
 assert.equal(resumed.deckJob?.kind,'serviceDock');
 Object.assign(resumed,{paused:false,weatherOverride:'calm'});
 finish(resumed);
 assert(resumed.moored);assert.equal(serviceOnlyQuayAt(resumed.moored),q);
 assert.equal(cash,resumed.money);assert.equal(resumed.landed,20);assert.equal(resumed.lastLanding,undefined);
 assert.equal(resumed.cargo,240);assert.equal(resumed.salmon,110);
 assert.deepEqual(resumed.rareHold,{'rare-1':1});
 dock(resumed);
 assert.equal(resumed.deckJob,null);
 const quote=dockServiceOptions(resumed);
 assert.deepEqual(quote.map(o=>o.id),['fuel','hull','winch']);
 const total=quote.reduce((sum,o)=>sum+o.cost,0);
 assert(buyDockServices(resumed,quote.map(o=>o.id),total));
 assert.equal(resumed.fuel,500);assert.equal(resumed.hull,100);assert.equal(resumed.money,cash-total);
 assert.equal(resumed.systemDamage.winch,undefined);assert.equal(resumed.lostPots,1);
 assert.equal(resumed.cargo,240);assert.equal(resumed.salmon,110);assert.deepEqual(resumed.rareHold,{'rare-1':1});
 assert(undock(resumed));finish(resumed);assert.equal(resumed.moored,null);
});
test('Old Harbor refuses stale unloading, an occupied berth, and a cross-port save claim',()=>{
 const s=starter();dock(s);const b=s.deckJob?.berth;assert(b);
 const client=starter();client.multiplayerOnline=true;dock(client);
 assert.equal(client.deckJob?.reservationPending,true);
 assert.equal(restoreSeason(JSON.parse(seasonJSON(client))).deckJob,null);
 client.deckJob.reservationPending=false;
 client.remotePlayers=[{id:'roommate',boat:'nordvind',...b}];
 step(client,1);assert.equal(client.deckJob,null);assert.equal(client.moored,null);
 const cross=starter();dock(cross);cross.deckJob.berth=berthsAt(ST_PAUL_QUAY)[0];
 assert.equal(restoreSeason(JSON.parse(seasonJSON(cross))).deckJob,null);
 const wrong=starter();dock(wrong);Object.assign(wrong.deckJob,{kind:'unload',approach:2,duration:3,elapsed:2,cargoKg:200,salmonKg:100});
 assert.equal(restoreSeason(JSON.parse(seasonJSON(wrong))).deckJob,null);
 step(wrong,1);assert.equal(wrong.deckJob,null);assert.equal(wrong.money,60000);
 assert.equal(wrong.cargo,240);assert.equal(wrong.salmon,110);assert.deepEqual(wrong.rareHold,{'rare-1':1});
});
