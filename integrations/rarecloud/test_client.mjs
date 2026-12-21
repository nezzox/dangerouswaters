import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRareCloudMultiplayer} from '../../multiplayer-rarecloud.mjs';

const {DW_RARECLOUD_TEST_URL:url,DW_RARECLOUD_STAGE_KEY:key}=process.env;
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(check){
 const end=Date.now()+3000;
 while(Date.now()<end){const result=check();if(result)return result;await sleep(20);}
 throw Error('timed out');
}
const presence=s=>({name:s.name,boat:'nordvind',lights:true,x:s.x,y:40,heading:1,hour:s.hour,earned:20,landed:50,
 pots:[{id:1,x:41,y:42}],fleet:[],berth:s.berth});
const state=(name,token,code)=>({name,playerToken:token.repeat(32),worldId:code,ownWorldId:code,x:1,hour:5});
test('game transport preserves world clock, fallback, berth, private radio, and Herald',{skip:!url||!key},async t=>{
 const clients=Array.from({length:4},()=>createRareCloudMultiplayer(presence,{url,key,Peer:null}));
 const [a,b,c,d]=clients;
 t.after(()=>clients.forEach(x=>x.reset()));
 const code=crypto.randomUUID().slice(0,6).toUpperCase(),other=crypto.randomUUID().slice(0,6).toUpperCase();
 const A=state('Alice','a',code), B=state('Bob','b',code), C=state('Carol','c',code), D=state('Dan','d',other);
 assert(await a.sync(A,true));assert(await b.sync(B));assert(await c.sync(C));assert(await d.sync(D,true));
 await until(()=>a.peers.length===2&&b.peers.length===2&&c.peers.length===2);
 assert.equal(d.peers.length,0);
 assert.equal(b.clockHost.hour,5);
 assert.equal(b.peers.find(p=>p.name==='Alice').pots[0].id,1);
 A.x=30;A.hour=17;a.tick(A,1000);
 await until(()=>b.clockHost?.hour===17&&b.peers.some(p=>p.name==='Alice'&&p.x===30&&p.positionSample));
 const bob=a.peers.find(p=>p.name==='Bob').id;
 await a.sendRadio(bob,'Radio test');
 const message=await until(()=>b.radioCalls[0]);
 assert.equal(message.name,'Alice');assert.equal(message.text,'Radio test');
 assert.equal(c.radioCalls.length,0);assert.equal(d.radioCalls.length,0);
 await b.dismissRadio(message);assert.equal(b.radioCalls.length,0);
 A.berth=B.berth={x:100,y:200};
 A.deckJob={reservationPending:true};B.deckJob={reservationPending:true};
 a.tick(A,1800);await until(()=>A.deckJob.reservationPending===false);
 b.tick(B,1800);await until(()=>B.deckJob===null);
 A.lastLanding={worldId:code,boat:'nordvind',port:'dutch',crab:50,salmon:0,crabRate:200,gross:200,net:180,bonus:0};
 a.tick(A,2500);
 assert.equal((await until(()=>b.nextHerald())).name,'Alice');
 assert.equal((await until(()=>c.nextHerald())).name,'Alice');
 assert.equal(d.nextHerald(),null);
 a.reset();
 await until(()=>b.peers.length===1);
 B.deckJob={reservationPending:true};b.tick(B,2600);
 await until(()=>B.deckJob.reservationPending===false);
});

test('OPG is one shared passing boat, one target, no leakage and no observer helm lock',{skip:!url||!key},async t=>{
 const {tickOpg,opgMovementBlocked,visibleOpg}=await import('../../opg-encounter.mjs?v=0.18.132');
 const clients=Array.from({length:3},()=>createRareCloudMultiplayer(presence,{url,key,Peer:null}));
 const [a,b,c]=clients;t.after(()=>clients.forEach(c=>c.reset()));
 const code=crypto.randomUUID().slice(0,6).toUpperCase(),other=crypto.randomUUID().slice(0,6).toUpperCase();
 const A=state('OPG Test 1','a',code),B=state('OPG Test 2','b',code),C=state('Unrelated','c',other);
 for(const s of [A,B,C])Object.assign(s,{y:40,heading:1,speed:0,hull:100,deckJob:{kind:'haul'},career:{fishing:'crab'}});
 assert(await a.sync(A,true));assert(await b.sync(B));assert(await c.sync(C,true));
 await until(()=>a.peers.length===1&&b.peers.length===1);
 A.multiplayerHasPeers=B.multiplayerHasPeers=true;
 const opt={random:()=>0,water:()=>true};
 a.tick(A,performance.now());b.tick(B,performance.now());
 tickOpg(A,1,opt);tickOpg(B,1,opt);
 a.tick(A,performance.now());b.tick(B,performance.now());
 await until(()=>{a.tick(A,performance.now());b.tick(B,performance.now());return A.opgNet.owner||B.opgNet.owner;});
 const [[target,T],[watch,W]]=A.opgNet.owner?[[a,A],[b,B]]:[[b,B],[a,A]];
 tickOpg(T,49,opt);
 assert.equal(opgMovementBlocked(T),true);
 assert.equal(opgMovementBlocked(W),false);
 target.tick(T,performance.now());
 await until(()=>{watch.tick(W,performance.now());return visibleOpg(W);});
 c.tick(C,performance.now());assert.equal(visibleOpg(C),undefined);
 assert.equal(opgMovementBlocked(W),false);
 target.reset();target.tick(T,performance.now());
 assert.equal(opgMovementBlocked(T),false);
 await until(()=>{watch.tick(W,performance.now());return !visibleOpg(W);});
});

test('two game clients cannot claim the same voyage and reconnect receives only its own receipt',{skip:!url||!key},async t=>{
 const [a,b]=Array.from({length:2},()=>createRareCloudMultiplayer(presence,{url,key,Peer:null}));
 t.after(()=>[a,b].forEach(c=>c.reset()));
 const code=crypto.randomUUID().slice(0,6).toUpperCase();
 const A=state('Voyage Alice','a',code),B=state('Voyage Bob','b',code);A.hour=B.hour=210;
 assert(await a.sync(A,true));assert(await b.sync(B));
 await until(()=>a.voyageBoard?.offer?.id==='voyage-2'&&b.voyageBoard?.offer?.id==='voyage-2');
 assert(Object.isFrozen(a.voyageBoard.offer));
 assert.equal(a.voyageBoard.offer.kind,'auction');
 const claims=await Promise.all([a.claimVoyageContract('voyage-2'),b.claimVoyageContract('voyage-2')]);
 const winner=claims[0].ok?a:b, loser=claims[0].ok?b:a;
 const leader=claims[0].ok?A:B;
 assert.equal(claims.filter(c=>c.ok).length,1);
 assert.equal(claims.find(c=>!c.ok).reason,'taken');
 const won=claims.find(c=>c.ok).active;
 assert(Object.isFrozen(won));
 assert.equal(won.expiresAt-won.claimedAt,720);
 await until(()=>loser.voyageBoard.offer.claimed);
 assert(!loser.voyageBoard.offer.claimedBySelf);
 assert.equal(loser.voyageBoard.active,null);
 assert(winner.voyageBoard.offer.claimedBySelf);
 assert.deepEqual((await winner.claimVoyageContract('voyage-2')).active,won);
 winner.reset();
 await until(()=>loser.peers.length===0);
 assert(await winner.sync(leader));
 assert.deepEqual(winner.voyageBoard.active,won);
 assert(await winner.completeVoyageContract('voyage-2'));
 assert.equal(winner.voyageBoard.active,null);
 assert.equal((await loser.claimVoyageContract('voyage-2')).reason,'taken');
});
