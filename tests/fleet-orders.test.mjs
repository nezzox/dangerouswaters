import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,potSpeedLimit} from '../simulation.mjs';
import {buyBoat,buyItem} from '../career.mjs';
import {BOATS,PARTS,SKILLS} from '../catalog.mjs';
import {tickFleet,takeFleetCommand,sellFleetVessel,fleetStats,queueFleetUpgrade,cancelFleetUpgrade} from '../fleet.mjs';
import {restoreSeason,seasonJSON} from '../saves.mjs';
import {BERTH} from '../harbor.mjs';

const waves={waves:0},catalog=[...PARTS,...SKILLS],price=id=>catalog.find(p=>p.id===id).price;
const port={x:270,y:60},atSea={x:2000,y:500};
function setup(){
 const s=createGame();s.money=1e8;
 assert(buyBoat(s,BOATS[0].id,'dispatch').ok);
 assert(buyBoat(s,BOATS[1].id,'dispatch').ok);
 const [b,other]=s.career.fleet;
 for(const ship of [b,other])Object.assign(ship,{started:true,phase:'soak',...atSea,pots:[]});
 return {s,b,other};
}
const arrive=b=>Object.assign(b,{...port,phase:'service',request:null});

test('parts and training are saved without payment at sea, then purchased only in the selected harbor visit',()=>{
 let {s,b,other}=setup();
 const money=s.money;
 for(const id of ['skill-work-1','part-engine-1','part-engine-2'])assert(queueFleetUpgrade(s,b.id,id).ok);
 assert.equal(s.money,money);assert.equal(b.parts.engine,undefined);assert.equal(s.career.skills.work,undefined);
 arrive(other);tickFleet(s,1,waves);assert.equal(s.money,money);assert.equal(other.parts.engine,undefined);
 s=restoreSeason(JSON.parse(seasonJSON(s)));[b,other]=s.career.fleet;
 assert.deepEqual(b.upgradeOrders,['skill-work-1','part-engine-1','part-engine-2']);
 arrive(b);tickFleet(s,1,waves);
 assert.equal(b.parts.engine,2);assert.equal(other.parts.engine,undefined);assert.equal(s.career.skills.work,undefined);assert.equal(b.skills.work,1);
 assert.equal(s.money,money-price('skill-work-1')-price('part-engine-1')-price('part-engine-2'));
 assert.equal(fleetStats(s,other).work,1);assert.equal(fleetStats(s,b).work,1.08);
 assert.equal(b.upgradeOrders.length,0);
 const after=s.money;tickFleet(s,1,waves);assert.equal(s.money,after);
});

test('duplicate orders per hull, invalid prerequisites, and incompatible parts are not queued',()=>{
 const {s,b,other}=setup();
 s.career.skills.work=1;
 assert(!queueFleetUpgrade(s,b.id,'skill-work-1').ok);
 assert(queueFleetUpgrade(s,b.id,'skill-work-2').ok);
 assert(!queueFleetUpgrade(s,b.id,'part-unknown-1').ok);
 assert(!queueFleetUpgrade(s,b.id,'part-engine-2').ok);
 assert(!queueFleetUpgrade(s,b.id,'part-nets-1').ok);
 assert(!queueFleetUpgrade(s,b.id,'part-droneSurvey-1').ok);
 assert(!queueFleetUpgrade(s,b.id,'skill-pickupAll-1').ok);
 assert(queueFleetUpgrade(s,b.id,'skill-autoHaul-1').ok);
 assert(queueFleetUpgrade(s,b.id,'skill-pickupAll-1').ok);
 assert(queueFleetUpgrade(s,other.id,'skill-autoHaul-1').ok);
 assert(!queueFleetUpgrade(s,b.id,'skill-pickupAll-1').ok);
});

test('insufficient funds wait safely in harbor; racks replenish four physical pot slots',()=>{
 const {s,b}=setup();
 Object.assign(b,{inventoryTracked:true,deck:4});
 assert(queueFleetUpgrade(s,b.id,'part-racks-1').ok);
 s.money=200;arrive(b);tickFleet(s,1,waves);
 assert.equal(s.money,200);assert.equal(b.parts.racks,undefined);assert.equal(b.upgradeOrders.length,1);
 s.money=price('part-racks-1')+200;tickFleet(s,1,waves);
 assert.equal(s.money,200);assert.equal(b.parts.racks,1);assert.equal(b.deck,8);
});

test('available port upgrades install immediately and reprice pending services',()=>{
 const {s,b}=setup();arrive(b);tickFleet(s,1,waves);
 const {cost}=b.request;const money=s.money;
 assert(queueFleetUpgrade(s,b.id,'part-tank-1').ok);
 assert.equal(b.parts.tank,1);assert.equal(s.money,money-price('part-tank-1'));assert(b.request.cost>cost);
});

test('orders follow the hull into player command and can be canceled without payment',()=>{
 const {s,b}=setup(),money=s.money;
 assert(queueFleetUpgrade(s,b.id,'part-engine-1').ok);
 assert(queueFleetUpgrade(s,b.id,'part-tank-1').ok);
 assert(takeFleetCommand(s,b.id).ok);
 assert(cancelFleetUpgrade(s,b.id,'part-tank-1').ok);
 tickFleet(s,1,waves);
 assert.equal(s.career.parts.engine,undefined);assert.equal(s.money,money);
 Object.assign(s,BERTH,{moored:{...BERTH}});
 tickFleet(s,1,waves);
 assert.equal(s.career.parts.engine,1);assert.equal(s.career.parts.tank,undefined);
 assert.equal(s.money,money-price('part-engine-1'));
});

test('selling a hull drops unbilled orders; malformed imported order entries never create purchases',()=>{
 let {s,b}=setup(),money=s.money;
 assert(queueFleetUpgrade(s,b.id,'part-engine-1').ok);
 assert(sellFleetVessel(s,b.id).ok);assert.equal(s.money,money);
 assert.equal(b.upgradeOrders.length,0);
 const raw=JSON.parse(seasonJSON(s));raw.career.fleet[1].upgradeOrders=['bogus','part-tank-1','part-tank-1',{id:'part-engine-1',cost:0}];
 s=restoreSeason(raw);assert.deepEqual(s.career.fleet[1].upgradeOrders,['part-tank-1']);
});


test('a stale harbor phase or saved berth never pays at sea or while casting off',()=>{
 const {s,b}=setup(),money=s.money;
 Object.assign(b,{phase:'service',moored:{...BERTH}});
 assert(queueFleetUpgrade(s,b.id,'part-engine-1').ok);
 tickFleet(s,1,waves);assert.equal(s.money,money);assert.equal(b.parts.engine,undefined);
 Object.assign(b,BERTH,{castOff:{route:[],elapsed:1}});
 tickFleet(s,1,waves);assert.equal(s.money,money);assert.equal(b.parts.engine,undefined);
 b.castOff=null;tickFleet(s,1,waves);assert.equal(s.money,money-price('part-engine-1'));assert.equal(b.parts.engine,1);
});

test('personal skills follow the captain at takeover and persist separately from company training',()=>{
 let {s,b,other}=setup();
 arrive(b);
 s.career.skills.highSpeedHaul=1;
 assert(!queueFleetUpgrade(s,b.id,'skill-highSpeedHaul-1').ok);
 assert(queueFleetUpgrade(s,b.id,'skill-maxSpeedHauling-1').ok);
 assert(fleetStats(s,b).maxSpeedHauling);
 assert(!fleetStats(s,other).maxSpeedHauling);
 assert.equal(potSpeedLimit(s),7);
 const skipper=b.captain.id;
 assert(takeFleetCommand(s,b.id).ok);assert.equal(potSpeedLimit(s),7);
 s=restoreSeason(JSON.parse(seasonJSON(s)));assert.equal(potSpeedLimit(s),7);
 assert(takeFleetCommand(s,other.id).ok);assert.equal(potSpeedLimit(s),7);
 assert(fleetStats(s,s.career.fleet.find(ship=>ship.captain.id===skipper)).maxSpeedHauling);
});


test('training bought company-wide before arrival satisfies the order without a second charge',()=>{
 const {s,b,other}=setup(),money=s.money;
 assert(queueFleetUpgrade(s,b.id,'skill-work-1').ok);
 assert(buyItem(s,'skills','skill-work-1').ok);
 const [target,rest]=s.career.fleet;
 assert.equal(rest.id,other.id);
 arrive(target);tickFleet(s,1,waves);
 assert.equal(s.money,money-price('skill-work-1'));assert.equal(target.upgradeOrders.length,0);
 assert.equal(fleetStats(s,target).work,1.08);assert.equal(fleetStats(s,rest).work,1.08);
});
