import {test} from 'node:test';
import assert from 'node:assert/strict';
import {catchAt,createGame,handlePot,step} from '../simulation.mjs';
import {grantVolkovPot,volkovPotsOnDeck} from '../volkov-pots.mjs';
import {restoreSeason,seasonJSON} from '../saves.mjs';
import {redeemDeveloperCode} from '../developer-code.mjs';
import {takeFleetCommand} from '../fleet.mjs';
import {commissionFleetVessel} from '../career.mjs';

const pot={id:1,x:1000,y:500,setAt:0,legacyAbundance:1};
const awake=()=>Object.assign(createGame(),{x:4300,y:-5500,heading:0,paused:false,hour:50,deck:1,weatherOverride:'calm'});
function finishJob(s){
 for(let i=0;i<120&&s.deckJob;i++)step(s,1,()=>1);
 assert.equal(s.deckJob,null);
}
test('Volkov pots fill at triple rate before rounding, capped at 200 kg',()=>{
 const special={...pot,volkov:true};
 assert.equal(catchAt(pot,5),18);
 assert.equal(catchAt(special,5),54);
 assert.equal(catchAt(special,36),200);
 assert.equal(catchAt(special,96,10),200);
 assert.equal(catchAt({...special,legacyAbundance:0},36),0);
});
test('regular gear gets deployed first, and a Volkov pot returns intact after a haul',()=>{
 let s=awake();
 assert.equal(grantVolkovPot(s),1);
 assert.equal(s.deck,2);
 handlePot(s,null,{automatic:true});
 assert.notEqual(s.deckJob.volkov,true);
 assert.equal(volkovPotsOnDeck(s),1);
 finishJob(s);
 assert.notEqual(s.pots[0].volkov,true);
 s.x+=350;
 handlePot(s,null,{automatic:true});
 assert.equal(s.deckJob.volkov,true);
 assert.equal(volkovPotsOnDeck(s),0);
 s=restoreSeason(JSON.parse(seasonJSON(s)));s.paused=false;s.weatherOverride='calm';
 finishJob(s);
 const special=s.pots.find(p=>p.volkov);
 assert(special);
 Object.assign(special,{x:1000,y:500,setAt:0,legacyAbundance:1});
 Object.assign(s,{x:1000,y:480,heading:0,speed:0});
 handlePot(s,special.id,{lineRandom:()=>1});
 assert.equal(s.deckJob.catchKg,200);
 finishJob(s);
 assert.equal(s.cargo,200);
 assert.equal(s.lastHaul.potKg,200);
 assert.equal(volkovPotsOnDeck(s),1);
 assert.equal(s.deck,1);
});
test('an aborted deployment refunds the reserved Volkov pot',()=>{
 const s=awake();s.deck=0;grantVolkovPot(s);
 handlePot(s,null,{automatic:true});
 assert.equal(s.deck,0);
 assert.equal(redeemDeveloperCode(s,'Go to harbor'),true);
 assert.equal(s.deck,1);
 assert.equal(volkovPotsOnDeck(s),1);
});
test('deck inventory stays on its hull through save and fleet handoff',()=>{
 let s=awake();grantVolkovPot(s);
 const b=commissionFleetVessel(s,{boat:'boat-1-1',deck:3,capacity:900,fuel:100,hull:100},false);
 s=restoreSeason(JSON.parse(seasonJSON(s)));
 assert.equal(volkovPotsOnDeck(s),1);
 assert(takeFleetCommand(s,b.id).ok);
 assert.equal(volkovPotsOnDeck(s),0);
 assert.equal(volkovPotsOnDeck(s.career.fleet[0]),1);
 assert(takeFleetCommand(s,s.career.fleet[0].id).ok);
 assert.equal(volkovPotsOnDeck(s),1);
});
test('a captain fishing a tracked hull sets its regular pot before the Volkov pot',()=>{
 const s=awake(),ground={x:1000,y:500};
 const b=commissionFleetVessel(s,{boat:'boat-1-1',deck:1,capacity:900,fuel:800,hull:100,inventoryTracked:true},false);
 grantVolkovPot(b);
 Object.assign(b,ground,{started:true,groundTarget:ground,phase:'deploy',timer:900});
 for(let i=0;i<300&&b.pots.length<2;i++)step(s,1,()=>1);
 assert.equal(b.pots.length,2);
 assert.notEqual(b.pots[0].volkov,true);
 assert.equal(b.pots[1].volkov,true);
 assert.equal(b.deck,0);
});
test('grant respects save inventory limits',()=>{
 const s=awake();s.deck=200;
 assert.equal(grantVolkovPot(s),0);
 assert.equal(s.deck,200);
 assert.equal(volkovPotsOnDeck(s),0);
});
test('aborting an intelligent drop returns the reserved Volkov pot',()=>{
 const s=Object.assign(createGame(),{x:4300,y:-5500,heading:0,paused:false,weatherOverride:'calm',deck:0});
 s.career.parts.sonar=5;s.career.intelligentAutoSet=true;s.career.nextIncident=1e9;
 grantVolkovPot(s);handlePot(s,null,{automatic:true});
 assert.equal(s.deckJob?.volkov,true);s.deckJob.elapsed=s.deckJob.duration*.9;
 step(s,.1,()=>1);assert.equal(s.deckJob,null);
 assert.equal(s.deck,1);assert.equal(s.volkovDeck,1);assert.equal(s.pots.length,0);
});
