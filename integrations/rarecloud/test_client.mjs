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
