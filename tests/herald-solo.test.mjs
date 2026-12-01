import test from 'node:test';
import assert from 'node:assert/strict';
import {createSoloHerald,recordHeraldLanding} from '../herald.mjs';
import {acceptContract,recordSpecies} from '../harbor-contracts.mjs';
import {createGame,dock,step} from '../simulation.mjs';
import {tickFleet} from '../fleet.mjs';
import {buyBoat} from '../career.mjs';
import {BOATS} from '../catalog.mjs';
import {restoreSeason,seasonJSON} from '../saves.mjs';

const issue={boat:'nordvind',port:'dutch',crab:70,salmon:0,crabRate:100,gross:7000,net:7000,bonus:0,capacity:900};

test('the solo Herald publishes one issue after the actual player catch is unloaded',()=>{
 const s=createGame();s.paused=false;s.career.nextIncident=1e9;s.cargo=70;s.crabValue=7000;
 dock(s);assert.equal(s.deckJob?.kind,'unload');const paper=createSoloHerald();
 paper.sync(s);assert.equal(paper.take(),null);
 for(let i=0;i<500&&s.deckJob;i++)step(s,1);
 paper.sync(s);
 const article=paper.take();assert.equal(article.crab,70);assert.equal(article.fleet,undefined);
 paper.sync(s);assert.equal(paper.take(),null);
});

test('a fleet landing produces its own solo issue, while an empty landing produces none',()=>{
 const s=createGame();s.money=1e8;assert(buyBoat(s,BOATS[0].id,'dispatch').ok);
 const b=s.career.fleet[0];Object.assign(b,{phase:'landing',started:true,timer:100,cargo:70,crabValue:7000,autoService:true});
 tickFleet(s,1,{waves:0});
 const paper=createSoloHerald();paper.sync(s);
 const article=paper.take();assert.equal(article.crab,70);assert.equal(article.fleet,true);assert.equal(article.boat,b.boat);
 Object.assign(b,{phase:'landing',timer:100});tickFleet(s,1,{waves:0});
 paper.sync(s);assert.equal(paper.take(),null);
});

test('online alone sees a local issue, multiplayer uses its own transport, and solo issues are not saved',()=>{
 const s=createGame();Object.assign(s,{multiplayerOnline:true,worldId:'QWERTY',multiplayerHasPeers:false,playerName:'Tester'});
 recordHeraldLanding(s,issue);
 assert.equal(s.lastLanding,undefined);
 const paper=createSoloHerald();paper.sync(s);
 assert.equal(paper.take().name,'Tester');
 s.multiplayerHasPeers=true;
 recordHeraldLanding(s,issue);recordHeraldLanding(s,{...issue,fleet:true,crew:0});
 assert.equal(s.lastLanding.worldId,'QWERTY');
 assert.equal(s.fleetLandings.length,1);
 paper.sync(s);assert.equal(paper.take(),null);
 s.multiplayerOnline=false;
 recordHeraldLanding(s,issue);
 const stored=JSON.parse(seasonJSON(s));assert.equal(stored.soloLandings,undefined);
 paper.sync(restoreSeason(stored));assert.equal(paper.take(),null);
});

test('a completed multiplayer contract gets a local issue immediately and a matching broadcast ID',()=>{
 const s=Object.assign(createGame(),{multiplayerOnline:true,worldId:'QWERTY',multiplayerHasPeers:true});
 recordHeraldLanding(s,{...issue,contractBonus:1000});
 const paper=createSoloHerald();paper.sync(s);const article=paper.take();
 assert.equal(article?.contractBonus,1000);
 assert.equal(article.id,s.lastLanding.id);
 assert.equal(paper.take(),null);
});

test('a fleet delivery that fills a harbor contract earns one contract issue',()=>{
 const s=createGame();s.money=1e8;assert(buyBoat(s,BOATS[0].id,'dispatch').ok);
 assert(acceptContract(s,'dutch'));
 const {species,target}=s.harborContract,b=s.career.fleet[0];
 Object.assign(b,{phase:'landing',started:true,timer:100,cargo:target,crabValue:target*100,autoService:true});
 recordSpecies(b,species,target,b.crabValue);
 tickFleet(s,1,{waves:0});assert(s.harborContract.completed);
 const paper=createSoloHerald();paper.sync(s);const article=paper.take();
 assert.equal(article?.contractBonus,target*30);assert.equal(article.fleet,true);
 assert.equal(paper.take(),null);
});
