import test from 'node:test';
import assert from 'node:assert/strict';
import {EQUIPMENT,readEquipment,equipmentStatus,useEquipmentPurchase} from '../equipment.mjs';
import {BOATS} from '../catalog.mjs';
import {vesselStats} from '../career.mjs';
import {BERTH} from '../harbor.mjs';
import {heatedDeckStatus} from '../vessel-ice.mjs';
import {createGame,service,step} from '../simulation.mjs';
import {restoreSeason,seasonJSON} from '../saves.mjs';

const cold=Object.freeze({temperature:-9,wind:37,waves:4,rain:0,snow:.7,fog:0,front:.8});
const electric=BOATS.find(b=>b.powertrain==='electric').id;
function vessel({heated=true,boat='nordvind',moored=false,temp=-9,fuel=500,hour=3}={}){
 const s=createGame();
 if(moored)Object.assign(s,BERTH,{moored:{...BERTH}});
 else Object.assign(s,{x:1000,y:500,heading:0});
 Object.assign(s,{equipment:{heatedDeck:heated},ice:0,paused:false,hour,fuel,money:300000,
  realWeather:{value:{...cold,temperature:temp}}});
 s.career.boat=boat;
 s.career.nextIncident=1e9;
 return s;
}
const status=s=>heatedDeckStatus(s,vesselStats(s),s.realWeather.value);
test('one-time heater tariff, ownership, and old save compatibility',()=>{
 const s=vessel({heated:false,moored:true});
 const price=EQUIPMENT.find(i=>i.id==='heated-deck').price;
 assert.equal(price,175000);
 assert(useEquipmentPurchase(s,'heated-deck').ok);
 assert.equal(s.money,125000);
 assert(!useEquipmentPurchase(s,'heated-deck').ok);
 assert.equal(s.money,125000);
 assert(restoreSeason(JSON.parse(seasonJSON(s))).equipment.heatedDeck);
 assert(!readEquipment({heatedDeck:'true'}).heatedDeck);
 assert(!readEquipment(undefined).heatedDeck);
 const off=vessel({heated:false});assert(!useEquipmentPurchase(off,'heated-deck').ok);
 assert.equal(equipmentStatus(s,'heated-deck').equipped,true);
 assert.equal(s.equipment.sensor,false);
});
test('Nordvind automatically prevents new ice, gradually clears residual ice and consumes displayed diesel rate',()=>{
 const heated=vessel({moored:true}),base=vessel({heated:false,moored:true});
 heated.ice=.5;base.ice=.5;
 const load=status(heated);assert.equal(load.mode,'heating');assert.equal(load.unit,'L/game h');
 step(heated,1);step(base,1);
 assert(heated.ice>0&&heated.ice<.5);
 assert.equal(base.ice,.5);
 assert(Math.abs(base.fuel-heated.fuel-load.load/45)<1e-10);
 const active=vessel(),bare=vessel({heated:false});
 for(let i=0;i<20;i++){step(active,1);step(bare,1);}
 assert.equal(active.ice,0);assert(bare.ice>0);assert.equal(active.deckJob,null);
});
test('even dense ice in extreme freezing spray melts gradually without re-triggering manual work',()=>{
 const s=vessel({temp:-35});s.realWeather.value={...s.realWeather.value,wind:90,waves:12,snow:1,rain:1};s.ice=.94;
 step(s,1);assert(s.ice<.94&&s.ice>.9);assert.equal(s.deckJob,null);
 for(let i=0;i<60;i++)step(s,1);
 assert(s.ice<.25&&s.ice>0);assert.equal(s.deckJob,null);
 for(let i=0;i<60;i++)step(s,1);
 assert.equal(s.ice,0);assert.equal(s.deckJob,null);
});
test('the heater operates at slightly below zero and never uses reserve at zero or warmer',()=>{
 const s=vessel({temp:-.01,moored:true});
 assert.equal(status(s).mode,'heating');step(s,1);assert(s.fuel<500);
 for(const temp of [0,.01,12]){
  const h=vessel({temp,moored:true}),b=vessel({temp,moored:true,heated:false});
  assert.equal(status(h).mode,'standby');step(h,1);step(b,1);assert.equal(h.fuel,b.fuel);
 }
});
test('electric batteries and solar carry their measured extra kW load without free heat at night',()=>{
 const h=vessel({boat:electric,moored:true}),b=vessel({boat:electric,moored:true,heated:false});
 assert.equal(status(h).unit,'kW');
 const load=status(h).load;
 step(h,1);step(b,1);assert(Math.abs(b.fuel-h.fuel-load/3600)<1e-10);
 const dark=vessel({boat:electric,fuel:0,hour:3});assert.equal(status(dark).mode,'unpowered');
 step(dark,1);assert(dark.ice>0);assert.equal(dark.fuel,0);
 const sun=vessel({boat:electric,moored:true,fuel:0,hour:12});sun.realWeather.value.front=0;
 sun.ice=.1;step(sun,1);assert(sun.fuel>=0);assert(sun.ice<.1);
});
test('no energy means ordinary icing, repair/refuel resumes the heater, and one last drop cannot heat a whole tick',()=>{
 const h=vessel({fuel:0});step(h,1);assert(h.ice>0);
 assert.equal(status(h).mode,'unpowered');assert.equal(h.fuel,0);
 h.fuel=.00001;step(h,1);assert.equal(h.fuel,0);assert(h.ice>0);
 const s=vessel({fuel:0,moored:true});s.ice=.1;service(s,'fuel');assert.equal(status(s).mode,'heating');step(s,1);assert(s.ice<.1);
 for(const failure of [{incident:{id:'engine-test',system:'engine',remaining:60,cost:0}}, {systemDamage:{engine:{wear:1,stage:'failed'}}}]) {
  const damaged=vessel({moored:true});Object.assign(damaged,failure);damaged.ice=.1;
  assert.equal(status(damaged).mode,'unpowered');step(damaged,1);assert.equal(damaged.fuel,500);assert.equal(damaged.ice,.1);
 }
 const dock=vessel({moored:true});dock.tow={phase:'waiting'};
 assert.equal(status(dock).mode,'suspended');
});
