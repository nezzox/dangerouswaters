import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../simulation.mjs';
import {buyBoat} from '../career.mjs';
import {BOATS} from '../catalog.mjs';
import {captainCandidates,CAPTAIN_FEE,captainStyle} from '../captains.mjs';
import {dismissFleetCaptain,hireFleetCaptain,transferFleetCaptain,takeFleetCommand,tickFleet} from '../fleet.mjs';
import {restoreSeason,seasonJSON} from '../saves.mjs';

const reload=s=>restoreSeason(JSON.parse(seasonJSON(s)));
const park=b=>Object.assign(b,{phase:'service',timer:0,request:null,pots:[],nets:[],cargo:0,salmon:0});
function buyStaffed(s,id=BOATS[0].id){
 const candidate=captainCandidates(s)[0];
 assert(buyBoat(s,id,'dispatch',candidate.id).ok);
 return s.career.fleet.at(-1);
}

test('recruitment presents five distinct, stable choices across redraws and reloads',()=>{
 const s=createGame(),offers=captainCandidates(s);
 assert.equal(offers.length,5);
 assert.equal(new Set(offers.map(c=>c.personality)).size,5);
 assert.deepEqual(captainCandidates(reload(s)),offers);
 s.hour+=24;
 assert.notDeepEqual(captainCandidates(s),offers);
});

test('choosing a candidate on purchase is explicit, never double-charges and replaces the hired offer',()=>{
 const s=createGame();s.money=1e8;
 const before=s.money;
 assert(!buyBoat(s,BOATS[0].id,'dispatch','stale').ok);
 assert.equal(s.money,before);
 const offer=captainCandidates(s)[0];
 const b=buyStaffed(s);
 assert.equal(b.captain.name,offer.name);
 assert.equal(b.captain.personality,offer.personality);
 assert.deepEqual(b.skills,offer.skills);
 assert.equal(s.money,before-BOATS[0].price-CAPTAIN_FEE);
 assert.equal(captainCandidates(s).length,5);
 assert(!captainCandidates(s).some(c=>c.id===offer.id));
});

test('swap and dismissal follow the captain, not their hull; an empty vessel cannot spend or depart',()=>{
 let s=createGame();s.money=1e8;buyStaffed(s);buyStaffed(s,BOATS[1].id);let [a,b]=s.career.fleet;
 park(a);park(b);a.parts.engine=3;b.parts.winch=2;a.skills.work=4;
 const first=a.captain.id,second=b.captain.id,partsA=a.parts,partsB=b.parts,money=s.money;
 assert(transferFleetCaptain(s,a.id,b.id).ok);
 assert.equal(a.captain.id,second);assert.equal(b.captain.id,first);assert.equal(b.skills.work,4);
 assert.equal(a.parts,partsA);assert.equal(b.parts,partsB);
 assert(dismissFleetCaptain(s,b.id).ok);
 assert.equal(b.captain,null);assert.deepEqual(b.skills,{});
 tickFleet(s,.25,{waves:0});assert.equal(b.phase,'service');assert.equal(b.request,null);assert.equal(s.money,money);
 s=reload(s);b=s.career.fleet.find(ship=>ship.id===b.id);assert.equal(b.captain,null);
 const next=captainCandidates(s)[0];
 assert(hireFleetCaptain(s,b.id,next.id).ok);assert.equal(b.captain.name,next.name);
 assert.equal(s.money,money-CAPTAIN_FEE);assert.equal(b.parts.winch,2);
});

test('moving an AI captain while taking command preserves both personal training and hull equipment',()=>{
 const s=createGame();s.money=1e8;const b=buyStaffed(s);b.parts.sonar=2;b.skills.work=3;
 s.career.vesselSkills={fuel:2};s.career.parts={engine:3};
 const id=b.captain.id;
 assert(takeFleetCommand(s,b.id).ok);
 const [old]=s.career.fleet;
 assert.equal(old.captain.id,id);assert.equal(old.skills.work,3);
 assert.deepEqual(s.career.vesselSkills,{fuel:2});
 assert.deepEqual(s.career.parts,{sonar:2});assert.deepEqual(old.parts,{engine:3});
 assert.equal(reload(s).career.fleet[0].captain.id,id);
});

test('old saves keep their crew and training and have a neutral handling profile',()=>{
 const s=createGame();s.money=1e8;const b=buyStaffed(s);delete b.captain;b.skills={work:2};
 const restored=reload(s).career.fleet[0];
 assert(restored.captain);assert.equal(restored.skills.work,2);
 assert.equal(captainStyle(restored).reserve,1);
});

test('recall pauses an already parked captain and blocks automatic spending until released',async()=>{
 const {recallFleetCaptain,releaseFleetCaptain}=await import('../fleet.mjs');
 let s=createGame();s.money=1e8;
 let b=buyStaffed(s),id=b.id;
 b.autoService=true;
 assert(recallFleetCaptain(s,id).ok);
 assert.equal(b.phase,'service');
 s=reload(s);b=s.career.fleet.find(ship=>ship.id===id);
 const money=s.money;
 for(let i=0;i<5;i++)tickFleet(s,1,{waves:0});
 assert.equal(s.money,money);assert.equal(b.request,null);assert(b.pausedByCompany);
 assert(releaseFleetCaptain(s,id).ok);
 tickFleet(s,1,{waves:0});
 assert(s.money<money);assert.equal(b.phase,'outbound');
});

test('transfer to a stored boat retains the captain’s skills and leaves the original hull vacant',()=>{
 const s=createGame();s.money=1e8;
 assert(buyBoat(s,BOATS[0].id,'keep').ok);
 s.moored={x:180,y:100,heading:0};s.x=180;s.y=100;
 const b=buyStaffed(s,BOATS[1].id);park(b);b.skills.work=4;
 const candidate=b.captain.id,money=s.money,stored=s.career.storedBoats[0];
 assert(transferFleetCaptain(s,b.id,stored.id).ok);
 assert.equal(b.captain,null);
 assert.equal(s.career.storedBoats.length,0);
 const target=s.career.fleet.at(-1);
 assert.equal(target.boat,'nordvind');assert.equal(target.captain.id,candidate);assert.equal(target.skills.work,4);
 assert.equal(s.money,money);
});

test('a captain cannot be dismissed at sea, and a stale candidate never changes a parked vessel or balance',()=>{
 const s=createGame();s.money=1e8;const b=buyStaffed(s);
 const cash=s.money;const who=b.captain.id;
 assert(!dismissFleetCaptain(s,b.id).ok);
 assert.equal(b.captain.id,who);
 park(b);assert(dismissFleetCaptain(s,b.id).ok);
 assert(!hireFleetCaptain(s,b.id,'not-an-offer').ok);
 assert.equal(b.captain,null);assert.equal(s.money,cash);
});

test('change captain recalls first and replaces the captain atomically only after landing',async()=>{
 const {replaceFleetCaptain,recallFleetCaptain}=await import('../fleet.mjs');
 let s=createGame();s.money=1e8;
 let b=buyStaffed(s);const id=b.id,original=b.captain.id,cash=s.money;
 Object.assign(b,{phase:'return',x:2000,y:600,cargo:180,salmon:0});
 b.parts.winch=2;b.upgradeOrders=['part-engine-1','skill-work-1'];
 const next=captainCandidates(s)[0];
 assert(!replaceFleetCaptain(s,id,next.id).ok);
 assert(recallFleetCaptain(s,id).ok);assert.equal(b.captain.id,original);
 assert.equal(s.money,cash);
 Object.assign(s,{x:4300,y:-5500});
 Object.assign(b,{x:180,y:100,phase:'landing',timer:50,started:true});
 tickFleet(s,1,{waves:0});assert.equal(b.phase,'service');assert.equal(b.cargo,0);
 b.upgradeOrders=['part-engine-1','skill-work-1'];
 s=reload(s);b=s.career.fleet.find(ship=>ship.id===id);
 const balance=s.money;
 assert(!replaceFleetCaptain(s,id,'stale').ok);assert.equal(b.captain.id,original);assert.equal(s.money,balance);
 s.money=CAPTAIN_FEE-1;
 assert(!replaceFleetCaptain(s,id,next.id).ok);assert.equal(b.captain.id,original);assert.equal(s.money,CAPTAIN_FEE-1);
 s.money=balance;
 assert(replaceFleetCaptain(s,id,next.id).ok);
 assert.equal(b.captain.id,next.id);assert.deepEqual(b.skills,next.skills);assert.equal(b.parts.winch,2);
 assert.deepEqual(b.upgradeOrders,['part-engine-1']);
 assert.equal(s.money,balance-CAPTAIN_FEE);
 assert.equal(b.pausedByCompany,false);
 assert.equal(reload(s).career.fleet[0].captain.id,next.id);
});
