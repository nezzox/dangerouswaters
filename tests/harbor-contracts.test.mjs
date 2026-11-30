import test from 'node:test';
import assert from 'node:assert/strict';
import {contractOffer,acceptContract,creditContract,readContract,recordSpecies,landSpecies} from '../harbor-contracts.mjs';

test('offer varies by port and changes on a predictable deadline',()=>{
 const s={hour:26};
 assert.notEqual(contractOffer(s,'dutch').species,contractOffer(s,'matthew').species);
 assert.deepEqual(contractOffer(s,'dutch'),contractOffer({...s,hour:61},'dutch'));
 assert.notDeepEqual(contractOffer(s,'dutch'),contractOffer({...s,hour:97},'dutch'));
});
test('contract pays a one-time premium on fulfillment at the right quay before deadline',()=>{
 const s={hour:0};
 assert.equal(acceptContract(s,'dutch'),true);
 assert.equal(acceptContract(s,'matthew'),false);
 const {species,target}=s.harborContract;
 assert.equal(creditContract(s,'matthew',{[species]:{kg:target,value:target*100}},1),0);
 assert.equal(creditContract(s,'dutch',{[species]:{kg:target/2,value:target*50}},.8),0);
 assert.equal(creditContract(s,'dutch',{[species]:{kg:target,value:target*200}},.5),target*27);
 assert.equal(creditContract(s,'dutch',{[species]:{kg:target,value:target*100}},1),0);
});
test('expired or fabricated imported contracts cannot award bonuses',()=>{
 const s={hour:1};acceptContract(s,'dutch');
 const {species,target,deadline}=s.harborContract;
 assert.equal(readContract({...s.harborContract,target:1}),null);
 s.hour=deadline;
 assert.equal(creditContract(s,'dutch',{[species]:{kg:target,value:target*100}},1),0);
});
test('only identified catch can qualify and partial landing preserves remaining quantities',()=>{
 const h={cargo:200};
 recordSpecies(h,'snow',100,200);
 h.cargo+=100;
 assert.deepEqual(landSpecies(h,150),{snow:{kg:50,value:100}});
 assert.deepEqual({...h.crabSpeciesCargo},{snow:{kg:50,value:100}});
});

test('actual harbor unloading after restoring a season pays the correct species premium',async()=>{
 const {createGame,dock,step}=await import('../simulation.mjs');
 const {addCrabCatch,crabHoldValue}=await import('../catch-value.mjs');
 const {seasonJSON,restoreSeason}=await import('../saves.mjs');
 const s=createGame();
 Object.assign(s,{x:160,y:80,paused:false,weatherOverride:'calm'});
 s.career.nextIncident=1e9;
 assert(acceptContract(s,'dutch'));
 const {species,target}=s.harborContract;
 addCrabCatch(s,target,{x:0,y:0,crabSpecies:species},s.hour);
 const gross=crabHoldValue(s),loaded=restoreSeason(JSON.parse(seasonJSON(s)));
 Object.assign(loaded,{paused:false,weatherOverride:'calm'});
 const before=loaded.money;
 dock(loaded);
 assert.equal(loaded.deckJob?.kind,'unload');
 for(let i=0;i<400&&loaded.deckJob;i++)step(loaded,1);
 assert.equal(loaded.cargo,0);
 assert.equal(loaded.harborContract.completed,true);
 assert.equal(loaded.money-before,gross+Math.round(.3*gross));
 assert.match(loaded.message,/Contract complete/);
});

test('discarded catch cannot count towards a later contract or stay in its value ledger',async()=>{
 const {triggerIncident}=await import('../incidents.mjs');
 const {createGame}=await import('../simulation.mjs');
 const {addCrabCatch,crabHoldValue}=await import('../catch-value.mjs');
 const s=createGame();
 addCrabCatch(s,100,{x:0,y:0,crabSpecies:'snow'},s.hour);
 const gross=crabHoldValue(s);
 assert(triggerIncident(s,'incident-7-1'));
 assert.equal(s.cargo,96);
 assert.equal(s.crabSpeciesCargo.snow.kg,96);
 assert.equal(crabHoldValue(s),gross*.96);
});
