import test from 'node:test';
import assert from 'node:assert/strict';
import {buildHerald,createHeraldInbox,readHerald} from '../herald.mjs';
import {createGame,dock,step} from '../simulation.mjs';
import {addCrabCatch} from '../catch-value.mjs';
import {seasonJSON} from '../saves.mjs';

const NOW=1_800_000_000_000;
const event={id:'09c9e264-794a-4611-9a9c-3aa812571ebf',name:'Captain Lee',boat:'nordvind',port:'dutch',crab:760,salmon:0,crabRate:40,gross:10000,net:8500,bonus:0,sentAt:NOW};

test('Herald stories are deterministic, varied and reflect actual catches and prices',()=>{

 const cheap=buildHerald(event);
 assert.equal(cheap.tone,'cheap');
 assert.deepEqual(buildHerald({...event,sentAt:NOW+509}),cheap);
 assert.match(cheap.receipt,/760 kg crab/);
 assert.match(cheap.receipt,/\$850/);
 const more=[...Array(20)].map((_,i)=>buildHerald({...event,id:event.id.slice(0,-2)+i.toString(16).padStart(2,'0')}).headline);
 assert(new Set(more).size>=3);
 assert.equal(buildHerald({...event,crabRate:400}).tone,'prime');
 assert.equal(buildHerald({...event,bonus:300}).tone,'rare');
 assert.equal(buildHerald({...event,crab:0,salmon:760,crabRate:0}).tone,'salmon');
});

test('a harbor contract takes the front page and its premium is not a special-catch bonus',()=>{
 const raw={...event,crab:100,bonus:100,contractBonus:1800};
 const issue=readHerald(raw,NOW);
 assert.equal(issue.contractBonus,1800);
 const article=buildHerald(issue);
 assert.equal(article.tone,'contract');
 assert.match(article.headline,/contract|bonus|crate/i);
 assert.match(article.receipt,/\$180 harbor contract bonus/);
 assert.match(article.receipt,/\$10 special-catch bonus/);
 for(const contractBonus of [-1,NaN,9950,'1800'])assert.equal(readHerald({...raw,contractBonus},NOW),null);
});
test('Herald rejects unknown vessels, empty unloads, bad amounts and stale issues',()=>{
 assert(readHerald(event,NOW));
 for(const fields of [{boat:'<svg>'},{crab:0},{net:20000},{port:'wrong'},{sentAt:NOW-181000},{name:''}])
  assert.equal(readHerald({...event,...fields},NOW),null);
});

test('a queued local contract survives a long modal, while remote receipts still expire',()=>{
 const local=createHeraldInbox(),remote=createHeraldInbox(),raw={...event,contractBonus:1800};
 local.offer(raw,NOW);remote.offer(raw,NOW);
 assert.equal(local.take(NOW+181000,true)?.id,raw.id);
 assert.equal(local.take(NOW+181000,true),null);
 assert.equal(remote.take(NOW+181000),null);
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
 s.career.nextIncident=1e9;s.career.debt=1000;s.hold=1;
 addCrabCatch(s,50,{x:0,y:0});
 const before=s.money;
 dock(s);
 if(s.deckJob)s.deckJob.reservationPending=false;
 for(let i=0;i<400&&s.deckJob;i++)step(s,1,()=>1);
 assert.equal(s.lastLanding.crab,50);
 assert.equal(s.lastLanding.net,s.money-before);
 assert.equal(s.lastLanding.boat,s.career.boat);
 assert.equal(s.lastLanding.capacity,1300);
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
 const {id,sentAt,...facts}={...event,capacity:1300};
 lee.s.lastLanding={...facts,id,contractBonus:1800,name:lee.s.playerName,worldId:lee.s.worldId};
 lee.player.tick(lee.s,1000);
 lee.player.tick(lee.s,1100);
 await Promise.resolve();
 assert.equal(broadcasts,1);
 const a=lee.player.nextHerald(),b=sam.player.nextHerald();
 assert.equal(a.id,id);assert.equal(a.id,b.id);
 assert.equal(b.contractBonus,1800);
 assert.equal(b.capacity,1300);
 assert.deepEqual(buildHerald(a),buildHerald(b));
 assert.equal(other.player.nextHerald(),null);
 assert.equal(sam.player.nextHerald(),null);
 const late=client('late','TESTAA');
 assert(await late.player.sync(late.s));
 assert.equal(late.player.nextHerald(),null);
 await Promise.resolve();
 lee.s.fleetLandings=[{...facts,boat:'boat-1-1',fleet:true,crew:500,worldId:'TESTAA'},
                    {...facts,boat:'boat-2-1',fleet:true,crew:400,worldId:'TESTAA'}];
 lee.player.tick(lee.s,3000);await Promise.resolve();await Promise.resolve();await Promise.resolve();
 lee.player.tick(lee.s,3200);assert.equal(broadcasts,2);
 lee.player.tick(lee.s,5000);await Promise.resolve();
 assert.equal(broadcasts,3);
 assert.deepEqual([sam.player.nextHerald().boat,sam.player.nextHerald().boat],['boat-1-1','boat-2-1']);
 assert.equal(other.player.nextHerald(),null);

});


test('no-debt issues state the sale once; debt issues explain the distinct figures',()=>{
 const even=buildHerald({...event,net:event.gross,crabRate:112});
 assert.equal(even.receipt.split('$1,000').length-1,1);
 assert.doesNotMatch(even.receipt,/profit|repayment/);
 const debt=buildHerald(event);
 assert.match(debt.receipt,/\$1,000/);assert.match(debt.receipt,/\$150.+loan/);assert.match(debt.receipt,/\$850.+credited/);
});

test('under 80% is critical even with expensive crab or a bonus, and the actual upgraded hold sets the bar',()=>{
 const light=buildHerald({...event,crab:790,capacity:1000,crabRate:400,bonus:100});
 assert.equal(light.tone,'short');
 assert.equal(light.loadPercent,79);assert.match(light.receipt,/79%/);
 assert.equal(buildHerald({...event,crab:800,capacity:1000,crabRate:400}).tone,'prime');
 assert.equal(buildHerald({...event,crab:440,capacity:1000}).tone,'light');
 assert.equal(buildHerald({...event,crab:790,capacity:1500}).tone,'short');
 assert.match(buildHerald(event).receipt,/standard 900 kg hold/);
});

test('Herald accepts old and new wire receipts but rejects bogus hold capacity',()=>{
 assert.equal(readHerald(event,NOW).capacity,undefined);
 assert.equal(readHerald({...event,capacity:1800},NOW).capacity,1800);
 for(const capacity of [null,'900',0,1e7,Infinity])assert.equal(readHerald({...event,capacity},NOW),null);
 assert.equal(readHerald({...event,crab:950,capacity:900},NOW),null);
});

test('fleet receipts attribute the boat to its owner and distinguish crew pay from loan repayment',async()=>{
 const {tickFleet}=await import('../fleet.mjs'),{buyBoat}=await import('../career.mjs'),{BOATS}=await import('../catalog.mjs');
 const s=createGame();
 Object.assign(s,{money:1e7,playerName:'Captain Lee',worldId:'TESTAA',multiplayerOnline:true});
 assert(buyBoat(s,BOATS[0].id,'captain').ok);
 const b=s.career.fleet[0];s.career.debt=1e5;
 Object.assign(b,{x:180,y:80,phase:'landing',timer:100,started:true,capacity:1300});
 addCrabCatch(b,790,{x:0,y:0});
 const before=s.money;
 tickFleet(s,1,{waves:.5});
 const [receipt]=s.fleetLandings;
 assert.equal(receipt.net,s.money-before);
 assert.equal(receipt.name,'Captain Lee');assert.equal(receipt.boat,b.boat);
 assert.equal(receipt.crew,b.lastLanding.crew);assert(receipt.crew>0);
 assert.equal(JSON.parse(seasonJSON(s)).fleetLandings,undefined);
 const wire={...event,...receipt},accepted=readHerald(wire,NOW);
 assert(accepted);const article=buildHerald(accepted);
 assert.match(article.receipt,/part of Captain Lee’s fleet/);
 assert.match(article.receipt,/in crew share.*loan repayment/);
 assert.doesNotMatch(article.receipt,/Captain Lee, aboard/);
 assert.equal(readHerald({...wire,fleet:false},NOW),null);
 assert.equal(readHerald({...wire,crew:wire.gross},NOW),null);
});
