import test from 'node:test';
import assert from 'node:assert/strict';
import {harborhandQuote,applyHarborhandRepair,isHarborhand} from '../harborhand.mjs';
import {engineLimit,deckWorkRate,normalizeSystemDamage,systemServiceCost} from '../storm-systems.mjs';
const workshop={x:1000,y:1000};
const damaged=(key,stage='failed')=>({x:1050,y:1000,systemDamage:{[key]:{wear:1,stage}}});
const calm={waves:1};

test('Harborhand variants are recognised without affecting fishing vessels',()=>{
 assert.equal(isHarborhand({id:'21-10'}),true);
 assert.equal(isHarborhand({hullStyle:'harborhand'}),true);
 assert.equal(isHarborhand({id:'17-2'}),false);
});
test('support requires protected sea transfer conditions and reasonable distance',()=>{
 const target=damaged('crane');
 assert.deepEqual(harborhandQuote(workshop,target,calm),{key:'crane',cost:4500,range:50,reason:''});
 assert.match(harborhandQuote(workshop,{...target,x:1121},calm).reason,/120 m/);
 assert.match(harborhandQuote(workshop,target,{waves:2.1}).reason,/seas/);
 assert.match(harborhandQuote(workshop,target,calm,{supportSpeed:1.04}).reason,/slow/);
 assert.match(harborhandQuote(workshop,target,calm,{targetSpeed:1.04}).reason,/slow/);
 assert.match(harborhandQuote(workshop,target,calm,{unsafe:true}).reason,/clear/);
});
test('assisted propulsion patch clears concurrent repair, survives reload and still requires full harbor service',()=>{
 const target=damaged('engine');
 target.fieldRepair={key:'engine',elapsed:1};
 assert.equal(applyHarborhandRepair(target,'engine'),true);
 assert.equal(target.fieldRepair,null);
 assert.equal(applyHarborhandRepair(target,'engine'),false);
 assert.equal(harborhandQuote(workshop,target,calm).key,undefined);
 target.systemDamage=normalizeSystemDamage(target.systemDamage);
 assert.equal(engineLimit(target),8/1.94384);
 assert.equal(systemServiceCost(target,'engine'),42000);
});
test('support improves existing field patch, and neither patches tank nor revives broken unrelated machinery',()=>{
 const target=damaged('winch','patched');
 target.systemDamage.tank={wear:1,stage:'failed'};
 assert.equal(deckWorkRate(target,'haul'),.2);
 assert.equal(applyHarborhandRepair(target,'winch'),true);
 assert.equal(deckWorkRate(target,'haul'),.65);
 assert.equal(applyHarborhandRepair(target,'tank'),false);
 assert.equal(target.systemDamage.tank.stage,'failed');
 assert.equal(harborhandQuote(workshop,target,calm).key,undefined);
});

import {BOATS,STARTER} from '../catalog.mjs?v=0.18.127';
import {harborhandFleetOffer,tickFleet,useHarborhand} from '../fleet.mjs';
import {createGame,handlePot,pickupAllPots,tickAutomation} from '../simulation.mjs';
import {vesselStats} from '../career.mjs';

const workboat=BOATS.find(isHarborhand)||{...STARTER,id:'21-1',name:'Harborhand',pots:0};
const added=!BOATS.includes(workboat);
if(added){BOATS.push(workboat);test.after(()=>BOATS.splice(BOATS.indexOf(workboat),1));}
function season(){
 const s=Object.assign(createGame(),{x:1000,y:1000,speed:0,money:30000,paused:false});
 const b={id:'fleet-harborhand-fixture',name:'NORDVIND',boat:'nordvind',x:1050,y:1000,heading:Math.PI/2,
  hull:100,deck:8,fuel:100,phase:'outbound',started:true,pots:[],nets:[],parts:{},skills:{},
  cargo:0,salmon:0,captain:{name:'Captain QA'},systemDamage:{engine:{wear:1,stage:'failed'}}};
 s.career.fleet.push(b);
 return {s,b};
}
test('repair button settles exactly one explicitly approved quote from own repair ship',()=>{
 const {s,b}=season();
 s.heading=Math.PI/2;
 assert.equal(harborhandFleetOffer(s,b.id,calm),null);
 s.career.boat=workboat.id;
 const q=harborhandFleetOffer(s,b.id,calm);
 assert.equal(q.cost,6300);
 assert.equal(q.reason,'');
 assert.equal(useHarborhand(s,b.id,calm,q.key,q.cost-1).ok,false);
 assert.equal(useHarborhand(s,b.id,{waves:4},q.key,q.cost).ok,false);
 assert.equal(s.money,30000);
 assert.equal(useHarborhand(s,b.id,calm,q.key,q.cost).ok,true);
 assert.equal(b.expenses,6300);
 assert.equal(s.money,23700);
 assert.equal(useHarborhand(s,b.id,calm,q.key,q.cost).ok,false);
 assert.equal(s.money,23700);
});
test('fleet Harborhand can assist a nearby player and stands by without fishing or spending',()=>{
 const {s,b}=season();
 s.heading=Math.PI/2;
 b.boat=workboat.id;b.name=workboat.name;b.systemDamage={};b.autoService=true;
 s.systemDamage={crane:{wear:1,stage:'failed'}};
 tickFleet(s,.25,calm);tickFleet(s,.25,calm);
 assert.equal(b.phase,'service');assert.equal(b.pots.length,0);assert.equal(b.x,1050);
 assert.equal(s.money,30000);
 const q=harborhandFleetOffer(s,b.id,calm);
 assert.equal(q.reason,'');
 assert.equal(useHarborhand(s,b.id,calm,q.key,q.cost).ok,true);
 assert.equal(s.systemDamage.crane.assisted,true);
});
test('manual setting, autonomous fishing and pickup orders cannot use Harborhand even with parts',()=>{
 const {s}=season();
 s.career.boat=workboat.id;s.career.parts.racks=5;
 Object.assign(s.career,{autoDeploy:true,autoHaul:true,fishing:'crab'});
 Object.assign(s.career.skills,{autoDeploy:1,autoHaul:1,pickupAll:1});
 assert.equal(vesselStats(s).potCapacity,0);
 handlePot(s);tickAutomation(s);pickupAllPots(s);
 assert.equal(s.deckJob,null);
 assert.ok(!s.skipperMission);
 assert.equal(s.money,30000);
 assert.match(s.message,/does not fish/);
});
