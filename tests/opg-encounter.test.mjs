import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step} from '../simulation.mjs?v=0.18.131';
import {tickOpg,opgMovementBlocked,OPG_HOLD_SECONDS} from '../opg-encounter.mjs?v=0.18.131';
import {advanceVoyage} from '../voyage.mjs';
import {createWake} from '../wake.mjs';
import {opgRadio,opgRadioVariant,OPG_RADIO_COUNT} from '../opg-radio.mjs?v=0.18.131';
import {restoreSeason,seasonJSON} from '../saves.mjs';
const water=()=>true;
const settings={water,random:()=>0};
function fishing(){return {...createGame(),x:-15000,y:12000,opgBoatLength:29,heading:0,paused:false,deckJob:{kind:'haul',potId:2,x:-15000,y:12000,catchKg:10,duration:3000,elapsed:0}};}
function arrival(s){tickOpg(s,1,settings);for(let n=0;n<48;n++)tickOpg(s,1,settings);assert.equal(s.opgVessel?.phase,'hold');}
test('rare roll is once per trip and ineligible while not hauling, in port, or with peers',()=>{
 const s=fishing();s.deckJob.kind='deploy';tickOpg(s,1,settings);assert.equal(s.opgTrip,undefined);
 s.deckJob.kind='haul';tickOpg(s,1,{...settings,port:true});s.multiplayerHasPeers=true;tickOpg(s,1,settings);assert.equal(s.opgTrip,undefined);
 s.multiplayerHasPeers=false;tickOpg(s,1,{...settings,random:()=>.05});tickOpg(s,1,settings);assert.equal(s.opgTrip,1);assert.equal(s.opgVessel,undefined);
});
test('route rejects land; boat approaches visibly, holds exactly five minutes and leaves under power',()=>{
 const s=fishing();tickOpg(s,1,{...settings,water:()=>false});
 assert.equal(s.opgVessel,undefined);
 const b=fishing();tickOpg(b,1,settings);const range=Math.hypot(b.x-b.opgVessel.x,b.y-b.opgVessel.y);
 tickOpg(b,20,settings);assert.ok(Math.hypot(b.x-b.opgVessel.x,b.y-b.opgVessel.y)<range);
 tickOpg(b,28,settings);assert.ok(opgMovementBlocked(b));
 b.desiredKnots=14;const start=b.x;step(b,.05,()=>.9);assert.equal(b.x,start);
 assert.equal(OPG_HOLD_SECONDS,300);for(let j=0;j<299;j++)tickOpg(b,1,settings);assert.ok(opgMovementBlocked(b));
 tickOpg(b,1,settings);assert.equal(opgMovementBlocked(b),false);assert.equal(b.opgVessel.phase,'depart');
 const startDepart=b.opgVessel.y;tickOpg(b,6,settings);assert.notEqual(b.opgVessel.y,startDepart);
 tickOpg(b,43,settings);assert.equal(b.opgVessel,undefined);
 tickOpg(b,1,{...settings,port:true});tickOpg(b,1,settings);assert.equal(b.opgVessel,undefined);assert.equal(b.opgTrip,1);
 tickOpg(b,1,{...settings,port:true});tickOpg(b,1,settings);assert.equal(b.opgVessel.phase,'approach');
});
test('emergency and peers release the helm; reload cannot leave a hidden blocker',()=>{
 for(const patch of [{multiplayerHasPeers:true},{incident:{system:'engine'}}]){
  const s=fishing();arrival(s);Object.assign(s,patch);tickOpg(s,1,settings);assert.equal(opgMovementBlocked(s),false);assert.equal(s.opgVessel.phase,'depart');
 }
 const s=fishing();arrival(s);tickOpg(s,12,settings);assert.ok(s.opgSignal);
 const restored=restoreSeason(JSON.parse(seasonJSON(s)));
 assert.equal(opgMovementBlocked(restored),false);assert.equal(restored.opgVessel,undefined);assert.equal(restored.opgSignal,undefined);assert.equal(restored.opgTrip,2);
});
test('time acceleration and pausing do not shorten the five-minute hold',()=>{
 const s=fishing();arrival(s);const w=createWake();
 for(let i=0;i<20;i++)advanceVoyage(s,w,.05,15,.10);
 assert.ok(opgMovementBlocked(s));
 s.paused=true;tickOpg(s,600,settings);assert.ok(opgMovementBlocked(s));s.paused=false;
 tickOpg(s,297,settings);assert.ok(opgMovementBlocked(s));tickOpg(s,1.01,settings);assert.equal(opgMovementBlocked(s),false);
});
test('radio has 2400 unique variants and does not repeat a statement within a visit',()=>{
 const all=new Set(Array.from({length:OPG_RADIO_COUNT},(_,i)=>opgRadioVariant(i)));
 assert.equal(OPG_RADIO_COUNT,2400);assert.equal(all.size,2400);
 assert.equal(new Set(Array.from({length:OPG_RADIO_COUNT},(_,i)=>opgRadio(i,0))).size,2400);
 assert.equal(new Set(Array.from({length:6},(_,i)=>opgRadio(81,i))).size,6);
});

test('replacement pots use the actual $2,500 harbor price and debit the ledger only once',async()=>{
 const {BERTH,dockServiceOptions,buyDockServices,LOST_POT_PRICE}=await import('../simulation.mjs?v=0.18.131');
 const {formatMoney}=await import('../i18n.mjs?v=0.18.131');
 const s={...createGame(),...BERTH,moored:{...BERTH},lostPots:2,money:66000};
 const q=dockServiceOptions(s).find(x=>x.id==='pots');
 assert.ok(q);assert.equal(formatMoney(LOST_POT_PRICE,'en'),'$2,500');assert.equal(formatMoney(q.cost,'en'),'$5,000');
 assert.equal(buyDockServices(s,['pots'],q.cost),true);assert.equal(s.money,16000);assert.equal(s.lostPots,0);
 assert.equal(buyDockServices(s,['pots'],q.cost),false);assert.equal(s.money,16000);
});

test('shared Watchkeeper cannot block until its own world lease is granted, never on a spectator',()=>{
 const s=fishing(), other=fishing();s.multiplayerHasPeers=other.multiplayerHasPeers=true;
 s.opgNet={room:'ABC123',busy:false,owner:false};
 other.opgNet={room:'ABC123',busy:true,owner:false};
 tickOpg(s,1,settings);tickOpg(other,1,settings);
 assert.equal(s.opgRequest,'ABC123');assert.equal(other.opgRequest,undefined);
 assert.equal(s.opgVessel,undefined);assert.equal(opgMovementBlocked(s),false);
 s.opgNet={room:'ABC123',busy:true,owner:true};
 tickOpg(s,49,settings);assert.equal(s.opgVessel?.room,'ABC123');
 other.opgObserved={...s.opgVessel};
 assert.equal(opgMovementBlocked(s),true);assert.equal(opgMovementBlocked(other),false);
 s.opgNet=null;
 assert.equal(opgMovementBlocked(s),false);
 tickOpg(s,1,settings);assert.equal(s.opgVessel?.phase,'depart');
});
