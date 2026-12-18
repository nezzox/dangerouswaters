import test from 'node:test';
import assert from 'node:assert/strict';
import {ST_PAUL_QUAY,MATTHEW_QUAY,isLand,worldToGeo} from '../world.mjs?v=0.18.132';
import {PORT_QUAYS,QUAY,quayPoint,berthsAt,canonicalBerth,vesselIntersectsHarbor} from '../harbor.mjs?v=0.18.132';
import {createGame,nearPort,dock,undock,step,service,dockServiceOptions,buyDockServices,replaceLostPots} from '../simulation.mjs?v=0.18.132';
import {inHarbor,shopReady} from '../career.mjs?v=0.18.132';
import {restoreSeason,seasonJSON} from '../saves.mjs?v=0.18.132';
import {BOATS} from '../catalog.mjs?v=0.18.132';
import {playerPresence} from '../multiplayer.mjs?v=0.18.132';
const fishingBoat=()=>Object.assign(createGame(),quayPoint(0,-95,ST_PAUL_QUAY),{
 heading:ST_PAUL_QUAY.heading,cargo:240,salmon:110,hull:75,fuel:100,lostPots:1,
 paused:false,weatherOverride:'calm',rareHold:{test:1},landed:20,
});
function finish(s){
 for(let i=0;i<450&&s.deckJob;i++){
  step(s,1);
  assert(!vesselIntersectsHarbor(s),`hull intersects the shoreline at second ${i+1}`);
 }
 assert.equal(s.deckJob,null);
}
test('St. Paul service berth preserves catch, rare cargo, cash, landing counter and contract',()=>{
 const s=fishingBoat();const before=s.money;
 s.systemDamage={winch:{stage:'warning',wear:.7}};
 assert.deepEqual(PORT_QUAYS,[QUAY]);
 assert.equal(nearPort(s),true);
 assert.equal(nearPort({...s,...MATTHEW_QUAY}),false);
 assert.equal(shopReady(s),false);
 assert.equal(service(s,'fuel'),'Dock in harbor first.');
 assert.equal(service(s,'hull'),'Dock in harbor first.');
 assert.equal(s.fuel,100);assert.equal(s.hull,75);assert.equal(s.money,before);
 dock(s);assert.equal(s.deckJob?.kind,'serviceDock');
 assert.equal(s.deckJob.cargoKg,undefined);
 assert.ok(berthsAt(ST_PAUL_QUAY).length);
 assert.deepEqual(playerPresence(s).berth,canonicalBerth(s.deckJob.berth,s.career.boat));
 finish(s);
 assert.ok(s.moored);
 assert.equal(inHarbor(s),false);
 assert.equal(s.cargo,240);assert.equal(s.salmon,110);assert.equal(s.landed,20);
 assert.deepEqual(s.rareHold,{test:1});assert.equal(s.money,before);assert.equal(s.lastLanding,undefined);
 assert.deepEqual(s.fleetLandings??[],[]);
 dock(s);assert.equal(s.deckJob,null);
 assert.equal(replaceLostPots(s),false);
 assert.deepEqual(dockServiceOptions(s).map(o=>o.id),['fuel','hull','winch']);
 assert.equal(buyDockServices(s,['pots'],999999),false);
 const quote=dockServiceOptions(s).reduce((sum,o)=>sum+o.cost,0);
 assert(buyDockServices(s,['fuel','hull','winch'],quote));
 assert.equal(s.systemDamage.winch,undefined);
 assert.equal(s.money,before-quote);assert.equal(s.fuel,500);assert.equal(s.hull,100);
 assert.equal(s.cargo,240);assert.equal(s.salmon,110);assert.equal(s.lostPots,1);
 assert(undock(s));finish(s);assert.equal(s.moored,null);
});
test('existing season resumes St. Paul docking but stale or forged cargo unloading can never pay there',()=>{
 const s=fishingBoat();
 dock(s);for(let i=0;i<5;i++)step(s,1);
 let resumed=restoreSeason(JSON.parse(seasonJSON(s)));
 assert.equal(resumed.deckJob?.kind,'serviceDock');
 Object.assign(resumed,{paused:false,weatherOverride:'calm'});
 finish(resumed);
 assert.ok(resumed.moored);assert.equal(resumed.cargo,240);
 const moored=restoreSeason(JSON.parse(seasonJSON(resumed)));
 assert.deepEqual(moored.moored,resumed.moored);assert.equal(moored.salmon,110);
 const fake=fishingBoat();dock(fake);
 Object.assign(fake.deckJob,{kind:'unload',approach:2,duration:3,elapsed:2,cargoKg:200,salmonKg:100});
 const cleaned=restoreSeason(JSON.parse(seasonJSON(fake)));
 assert.equal(cleaned.deckJob,null);assert.equal(cleaned.cargo,240);assert.equal(cleaned.salmon,110);
 step(fake,1);
 assert.equal(fake.deckJob,null);assert.equal(fake.cargo,240);assert.equal(fake.salmon,110);
 assert.equal(fake.money,48000);assert.equal(fake.landed,20);
});
test('multiplayer reservation delays movement, occupied berths block access and service berths share the standard berth key',()=>{
 const s=fishingBoat();s.multiplayerOnline=true;
 dock(s);const job=s.deckJob;
 assert.equal(job.kind,'serviceDock');assert.equal(job.reservationPending,true);
 assert.equal(restoreSeason(JSON.parse(seasonJSON(s))).deckJob,null);
 const start={x:s.x,y:s.y};step(s,1);
 assert.deepEqual({x:s.x,y:s.y},start);assert.equal(job.elapsed,0);
 job.reservationPending=false;
 s.remotePlayers=[{id:'other',boat:'nordvind',...job.berth}];step(s,1);
 assert.equal(s.deckJob,null);assert.equal(s.moored,null);assert.equal(s.cargo,240);
 assert.match(s.message,/unavailable/);
});

test('charted South Dock has a solid inland apron, navigable face, and a 61m boat limit',()=>{
 const {lat,lon}=worldToGeo(ST_PAUL_QUAY.x,ST_PAUL_QUAY.y);
 assert.ok(Math.abs(lat-57.1255657)<1e-7);
 assert.ok(Math.abs(lon-(-170.28531683))<1e-7);
 const deck=quayPoint(0,5,ST_PAUL_QUAY),water=quayPoint(0,-12,ST_PAUL_QUAY);
 assert.equal(isLand(deck.x,deck.y),true);
 assert.equal(isLand(water.x,water.y),false);
 const s=fishingBoat(),large=BOATS.find(b=>b.length>61);
 s.career.boat=large.id;
 dock(s);
 assert.equal(s.deckJob,null);
 assert.equal(ST_PAUL_QUAY.maxLength,61);
 assert.match(s.message,/too long/);
});
