import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dock,step,dockServiceOptions,buyDockServices} from '../simulation.mjs';
import {vesselStats} from '../career.mjs';

function arrival(overrides={}){
 const s=Object.assign(createGame(),{paused:false,money:1e6},overrides);
 s.career.nextIncident=1e8;
 dock(s);
 assert.equal(s.deckJob?.kind,'unload');
 assert.deepEqual(dockServiceOptions(s),[]);
 for(let i=0;i<2000&&s.deckJob;i++)step(s,1,()=>1);
 assert.ok(s.moored);
 return s;
}
test('after tying up, quote diesel, hull, lost pots and all four damaged systems',()=>{
 const damage={engine:{wear:1,stage:'patched'},crane:{wear:.8,stage:'warning'},winch:{wear:1,stage:'failed'},tank:{wear:.2}};
 const s=arrival({fuel:100,hull:75,lostPots:2,systemDamage:damage});
 const prices=Object.fromEntries(dockServiceOptions(s).map(x=>[x.id,x.cost]));
 assert.deepEqual(Object.keys(prices),['fuel','hull','engine','crane','winch','tank','pots']);
 assert.ok(prices.engine>0&&prices.tank>0);
 const money=s.money,deck=s.deck;
 assert.ok(buyDockServices(s,['hull','winch'],prices.hull+prices.winch));
 assert.equal(s.hull,100);
 assert.equal(s.systemDamage.winch,undefined);
 assert.ok(s.systemDamage.engine);
 assert.equal(s.lostPots,2);
 assert.equal(s.money,money-prices.hull-prices.winch);
 const remaining=dockServiceOptions(s);
 assert.ok(buyDockServices(s,remaining.map(x=>x.id),remaining.reduce((total,x)=>total+x.cost,0)));
 assert.equal(s.fuel,vesselStats(s).tank);
 assert.equal(s.deck,deck+2);
 assert.deepEqual(dockServiceOptions(s),[]);
});
test('full tank still offers repairs; declining does not charge, and an unaffordable or stale selection never partially buys',()=>{
 const s=arrival({systemDamage:{tank:{wear:.8}}});
 s.fuel=vesselStats(s).tank;
 const options=dockServiceOptions(s);
 assert.deepEqual(options.map(x=>x.id),['tank']);
 assert.equal(s.money,1e6);
 assert.equal(buyDockServices(s,[],0),false);
 s.money=options[0].cost-1;
 assert.equal(buyDockServices(s,['tank'],options[0].cost),false);
 assert.ok(s.systemDamage.tank);
 assert.equal(s.money,options[0].cost-1);
 s.money=options[0].cost;
 assert.equal(buyDockServices(s,['tank'],options[0].cost+1),false);
 assert.equal(buyDockServices(s,['tank','tank'],2*options[0].cost),false);
 assert.ok(s.systemDamage.tank);
 assert.ok(buyDockServices(s,['tank'],options[0].cost));
 assert.equal(s.money,0);
});
test('electric vessels get shore charging instead of diesel, and undocked boats cannot purchase',()=>{
 const s=arrival();
 s.career.boat='boat-6-8';
 s.fuel=100;
 const [charge]=dockServiceOptions(s);
 assert.equal(charge.label,'Charge battery');
 assert.ok(buyDockServices(s,['fuel'],charge.cost));
 assert.equal(s.fuel,vesselStats(s).tank);
 s.moored=null;s.fuel=100;
 assert.deepEqual(dockServiceOptions(s),[]);
 assert.equal(buyDockServices(s,['fuel'],charge.cost),false);
});
