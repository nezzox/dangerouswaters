import test from 'node:test';
import assert from 'node:assert/strict';
import {buildHerald,createHeraldInbox,readHerald,HERALD_VARIANTS} from '../herald.mjs';
import {createGame,dock,step} from '../simulation.mjs';
import {addCrabCatch} from '../catch-value.mjs';
import {seasonJSON} from '../saves.mjs';

const NOW=1_800_000_000_000;
const event={id:'09c9e264-794a-4611-9a9c-3aa812571ebf',name:'Captain Lee',boat:'nordvind',port:'dutch',crab:250,salmon:0,crabRate:40,gross:10000,net:8500,bonus:0,sentAt:NOW};

test('Herald stories are deterministic, varied and reflect actual catches and prices',()=>{
 assert(HERALD_VARIANTS>=10000);
 const cheap=buildHerald(event);
 assert.equal(cheap.tone,'cheap');
 assert.deepEqual(buildHerald({...event,sentAt:NOW+509}),cheap);
 assert.match(cheap.receipt,/250 kg crab/);
 assert.match(cheap.receipt,/\$850/);
 assert.equal(buildHerald({...event,crabRate:400}).tone,'prime');
 assert.equal(buildHerald({...event,bonus:300}).tone,'rare');
 assert.equal(buildHerald({...event,crab:0,salmon:250,crabRate:0}).tone,'salmon');
});

test('Herald rejects unknown vessels, empty unloads, bad amounts and stale issues',()=>{
 assert(readHerald(event,NOW));
 for(const fields of [{boat:'<svg>'},{crab:0},{net:20000},{port:'wrong'},{sentAt:NOW-181000},{name:''}])
  assert.equal(readHerald({...event,...fields},NOW),null);
});

test('Herald readers share one issue, queue it once, and skip yesterday’s front page',()=>{
 const first=createHeraldInbox(),second=createHeraldInbox();
 const old={...event,id:'33c9e264-794a-4611-9a9c-3aa812571ebf'};
 const initial={old:{herald:old}};
 for(const inbox of [first,second]){
  inbox.sync(initial,NOW);
  assert.equal(inbox.take(NOW),null);
  inbox.sync({...initial,p:{herald:event}},NOW);
  inbox.sync({...initial,p:{herald:event}},NOW);
 }
 assert.deepEqual(first.take(NOW),second.take(NOW));
 assert.equal(first.take(NOW),null);
 assert.equal(second.take(NOW),null);
});

test('a genuine multiplayer unload captures the vessel and final receipt but is not saved',()=>{
 const s=createGame();
 Object.assign(s,{x:160,y:80,paused:false,weatherOverride:'calm',multiplayerOnline:true,worldId:'TESTAA',playerName:'Captain Lee'});
 s.career.nextIncident=1e9;s.career.debt=1000;
 addCrabCatch(s,50,{x:0,y:0});
 const before=s.money;
 dock(s);
 if(s.deckJob)s.deckJob.reservationPending=false;
 for(let i=0;i<400&&s.deckJob;i++)step(s,1,()=>1);
 assert.equal(s.lastLanding.crab,50);
 assert.equal(s.lastLanding.net,s.money-before);
 assert.equal(s.lastLanding.boat,s.career.boat);
 assert.equal(s.lastLanding.worldId,'TESTAA');
 assert.equal(JSON.parse(seasonJSON(s)).lastLanding,undefined);
});

test('one settlement publishes once to the sender and same-world players, not other worlds',async()=>{
 const {createFirebaseMultiplayer}=await import('../multiplayer-firebase.mjs');
 const {playerPresence}=await import('../multiplayer.mjs');
 const values={'.info':{connected:true},worlds:{TESTAA:{host:'lee'},OTHERB:{host:'other'}}},listeners=new Map();
 const path=(key)=>key.split('/');
 const get=key=>path(key).reduce((obj,k)=>obj?.[k],values);
 const set=(key,value)=>{
  const chunks=path(key),last=chunks.pop(),parent=chunks.reduce((obj,k)=>obj[k]??={},values);
  if(value===null)delete parent[last];else parent[last]=value;
  for(const [k,list] of listeners)if(key===k||key.startsWith(k+'/'))for(const f of list)f(snap(k));
 };
 const snap=key=>({val:()=>structuredClone(get(key)),exists:()=>get(key)!=null});
 let broadcasts=0;
 function client(uid,world){
  const sdk={uid,database:{},ref:(_,key)=>key,get:async key=>snap(key),set:async(key,value)=>set(key,value),
   remove:async key=>set(key,null),serverTimestamp:Date.now,
   update:async(key,changes)=>{for(const [child,value] of Object.entries(changes)){if(child==='herald')broadcasts++;set(key+'/'+child,value);}},
   onDisconnect:()=>({remove:async()=>{},cancel:async()=>{}}),
   onValue(key,callback){if(!listeners.has(key))listeners.set(key,new Set());listeners.get(key).add(callback);callback(snap(key));return ()=>listeners.get(key).delete(callback);},
   onChildAdded:()=>()=>{},onChildChanged:()=>()=>{},onChildRemoved:()=>()=>{}};
  const player=createFirebaseMultiplayer(playerPresence,async()=>sdk),s=createGame();
  Object.assign(s,{worldId:world,ownWorldId:world,playerName:uid});
  return {player,s};
 }
 const lee=client('lee','TESTAA'),sam=client('sam','TESTAA'),other=client('other','OTHERB');
 for(const c of [lee,sam,other])assert(await c.player.sync(c.s));
 const {id,sentAt,...facts}=event;
 lee.s.lastLanding={...facts,name:lee.s.playerName,worldId:lee.s.worldId};
 lee.player.tick(lee.s,1000);
 lee.player.tick(lee.s,1100);
 await Promise.resolve();
 assert.equal(broadcasts,1);
 const a=lee.player.nextHerald(),b=sam.player.nextHerald();
 assert.equal(a.id,b.id);
 assert.deepEqual(buildHerald(a),buildHerald(b));
 assert.equal(other.player.nextHerald(),null);
 assert.equal(sam.player.nextHerald(),null);
 const late=client('late','TESTAA');
 assert(await late.player.sync(late.s));
 assert.equal(late.player.nextHerald(),null);
});
