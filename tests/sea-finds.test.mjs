import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step,dock,handlePot,beginSeaFindRecovery} from '../simulation.mjs';
import {seaFindDisplay,seaFindCatchRate,seaFindGroundAt,trackSeaFindGround,tickSeaFinds,resolveSeaFind,takeSeaFindPayments} from '../sea-finds.mjs';
import {BUOY_FINDS} from '../buoy-loot.mjs';
import {addCrabCatch,crabHoldValue} from '../catch-value.mjs';
import {potCatchAt} from '../pot-soak.mjs';
import {restoreSeason,seasonJSON} from '../saves.mjs';
const water={x:4300,y:-5500};
const boat=()=>Object.assign(createGame(),water,{heading:0,paused:false,weatherOverride:'calm'});
function buoy(s,kind,roll=0){s.seaFinds={nextAt:s.hour+30,buoy:{...water,y:water.y+20,kind,roll,until:s.hour+24,spotted:true},sold:{},spent:[]};}
test('encounters are scheduled, spotted nearby, and cannot pay twice',()=>{
 const s=boat();
 tickSeaFinds(s,()=>0);assert(!s.seaFinds.buoy);
 s.hour=s.seaFinds.nextAt;s.speed=1;
 const sample=[0,0,0,0,0];tickSeaFinds(s,()=>sample.shift()??0);
 assert(s.seaFinds.buoy);assert(s.seaFinds.buoy.spotted);
 s.x=s.seaFinds.buoy.x+1200;assert(!beginSeaFindRecovery(s));
 assert.equal(resolveSeaFind(s,()=>0),null);
});
test('a marked pot is hauled with the deck crane and pays once through harbor settlement',()=>{
 let s=boat();buoy(s,'marked',0);
 assert.equal(beginSeaFindRecovery(s),true);assert.equal(s.deckJob.kind,'haul');
 s=restoreSeason(JSON.parse(seasonJSON(s)));s.paused=false;s.weatherOverride='calm';
 for(let i=0;s.deckJob&&i<200;i++)step(s,1,()=>1);
 assert.equal(s.deckJob,null);assert.equal(s.seaFinds.buoy,null);assert.equal(s.seaFinds.last.kind,'plate');
 Object.assign(s,{x:180,y:100,speed:0,throttle:0,desiredKnots:0});
 const balance=s.money;
 dock(s);assert.equal(s.deckJob?.kind,'unload');
 for(let i=0;s.deckJob&&i<400;i++)step(s,1,()=>1);
 assert(s.moored);assert.equal(s.money-balance,6500);
 assert.equal(s.seaFinds.last,null);
 assert.equal(takeSeaFindPayments(s),0);
});
test('old saves keep an unpaid nameplate, but remove a payout notice that was already settled',()=>{
 const s=boat();
 s.seaFinds={nextAt:s.hour+30,spent:[],sold:{nameplate:1},last:{kind:'plate',id:'nameplate'}};
 assert.equal(restoreSeason(JSON.parse(seasonJSON(s))).seaFinds.last?.id,'nameplate');
 s.seaFinds.sold={};
 const restored=restoreSeason(JSON.parse(seasonJSON(s)));
 assert.equal(restored.seaFinds.last,null);
 assert.equal(takeSeaFindPayments(restored),0);
});
test('the secret ground is visited once, carries a fixed price and loses any pots left soaking',()=>{
 const s=boat();s.seaFinds={spent:[],ground:{...water,visited:false}};
 assert(seaFindGroundAt(s,s));trackSeaFindGround(s);assert.equal(s.seaFinds.ground.visited,true);
 const p={...water,id:1,setAt:1,secretCrab:'rich'};s.pots=[p];
 assert(potCatchAt(p,16)>0);assert.equal(seaFindCatchRate(p),2000);
 addCrabCatch(s,20,p,400);assert.equal(crabHoldValue(s),40000);
 s.x+=2000;trackSeaFindGround(s);
 assert.equal(s.seaFinds.ground,null);assert.equal(p.secretCrab,'spent');assert.equal(potCatchAt(p,99),0);
 const restored=restoreSeason(JSON.parse(seasonJSON(s)));
 assert(!restored.seaFinds.ground);assert.equal(seaFindGroundAt(restored,p),'spent');assert.equal(potCatchAt(restored.pots[0],99),0);
});
test('logbook generates different unmarked open-water grounds from the recorded roll',()=>{
 const a=boat(),b=boat();buoy(a,'logbook',.05);buoy(b,'logbook',.65);
 for(const s of [a,b]){assert(beginSeaFindRecovery(s));for(let i=0;s.deckJob&&i<200;i++)step(s,1,()=>1);assert.equal(s.seaFinds.last.kind,'logbook');assert(s.seaFinds.ground);}
 assert.notDeepEqual(a.seaFinds.ground,b.seaFinds.ground);
});
test('all 120 marked buoy finds are recoverable by crane and paid once in Dutch Harbor',()=>{
 const total=BUOY_FINDS.reduce((n,f)=>n+f.weight,0);let span=0;
 for(const f of BUOY_FINDS){
  let s=boat();buoy(s,'marked',.28+.72*(span+f.weight/2)/total);span+=f.weight;
  assert(beginSeaFindRecovery(s));
  for(let i=0;s.deckJob&&i<200;i++)step(s,1,()=>1);
  assert.equal(s.seaFinds.last.kind,'item');assert.equal(s.seaFinds.last.id,f.id);
  s=restoreSeason(JSON.parse(seasonJSON(s)));s.paused=false;
  assert.equal(s.seaFinds.last.id,f.id);assert.equal(resolveSeaFind(s),null);
  Object.assign(s,{x:180,y:100,speed:0,throttle:0,desiredKnots:0});
  const balance=s.money;
  dock(s);assert.equal(s.deckJob?.kind,'unload');
  for(let i=0;s.deckJob&&i<400;i++)step(s,1,()=>1);
  assert(s.moored);assert.equal(s.money-balance,f.value,f.id);
  if(f.value)assert.equal(s.seaFinds.last,null);
  assert.equal(takeSeaFindPayments(s),0);
 }
});
test('a Volkov buoy still grants one specialist pot',()=>{
 const s=boat();buoy(s,'volkov');assert(beginSeaFindRecovery(s));
 assert.equal(resolveSeaFind(s).kind,'volkov');assert.equal(s.deck,9);assert.equal(s.volkovDeck,1);
});
test('a deployed pot in the spent area comes up empty even on a return visit',()=>{
 const s=boat();s.seaFinds={spent:[water],nextAt:s.hour+999};
 handlePot(s);
 for(let i=0;s.deckJob&&i<200;i++)step(s,1,()=>1);
 assert.equal(s.pots[0].secretCrab,'spent');
 assert.equal(potCatchAt(s.pots[0],s.hour+90),0);
});
test('sighting a private buoy and revealing the secret ground never broadcasts either destination',async()=>{
 const {playerPresence}=await import('../multiplayer.mjs');
 const s=boat();buoy(s,'logbook');
 s.seaFinds.ground={x:water.x+7000,y:water.y-13000,visited:false};
 const sent=JSON.stringify(playerPresence(s));assert(!sent.includes('seaFinds'));assert(!sent.includes(String(s.seaFinds.ground.x)));
});
test('the sounder paints the active ground dark, erases its old trace on exit, and reports zero on return',async()=>{
 const {AUTOMATION_MIN_BAND}=await import('../sonar-bands.mjs');
 const {sounderCellKey}=await import('../fishing-log.mjs');
 const {autologCrabContact,intelligentSetSignal}=await import('../sonar-signal.mjs');
 const s=boat();s.career.parts.sonar=5;s.seaFinds={ground:{...water,visited:false},spent:[]};
 const reading=autologCrabContact(s);
 assert(reading.band>=AUTOMATION_MIN_BAND);assert(intelligentSetSignal(s));
 const key=sounderCellKey(s);s.sounderLog={[key]:{band:reading.band,strength:reading.strength,hour:s.hour}};
 trackSeaFindGround(s);s.x+=2000;trackSeaFindGround(s);
 assert(!s.sounderLog[key]);
 assert.equal(autologCrabContact(s,water).strength,0);assert(!intelligentSetSignal(s,water));
});

test('ten fresh kilos of secret-ground crab retain $2,000 value across save, unload and Herald',async()=>{
 const {crabCondition,recordCrabCondition}=await import('../crab-condition.mjs');
 const {createSoloHerald}=await import('../herald.mjs');
 let s=createGame();s.paused=false;s.weatherOverride='calm';s.career.nextIncident=1e8;
 recordCrabCondition(s,10,s.hour);
 addCrabCatch(s,10,{...water,secretCrab:'rich'},s.hour);
 assert.equal(crabHoldValue(s),20000);
 dock(s);assert.equal(s.deckJob?.kind,'unload');
 s=restoreSeason(JSON.parse(seasonJSON(s)));s.paused=false;
 assert.equal(crabHoldValue(s),20000);
 assert.equal(crabCondition(s),1);
 const balance=s.money;
 for(let i=0;s.deckJob&&i<500;i++)step(s,1,()=>1);
 assert.equal(s.cargo,0);
 assert.equal(s.money-balance,20000);
 const herald=createSoloHerald();herald.sync(s);
 const story=herald.take();
 assert.equal(story?.gross,20000);
 assert.equal(story?.crabRate,2000);
});

test('fresh blinking buoys are usually marked finds, with rare logbooks and no duplicate active ground',()=>{
 const seen={logbook:0,marked:0,volkov:0};
 for(let i=0;i<100;i++){
  const s=boat();s.speed=2;s.seaFinds={nextAt:s.hour,buoy:null,ground:null};
  const type=(i+.5)/100,draws=[.5,.1,type,.55,.5];
  tickSeaFinds(s,()=>draws.shift()??.5);
  seen[s.seaFinds.buoy.kind]++;
 }
 assert.deepEqual(seen,{logbook:3,marked:86,volkov:11});
 const s=boat();s.speed=2;s.seaFinds={nextAt:s.hour,ground:{x:s.x+20000,y:s.y}};
 const draws=[.5,.1,0,.55,.5];
 tickSeaFinds(s,()=>draws.shift()??.5);
 assert.equal(s.seaFinds.buoy.kind,'marked');
});

test('sighting another buoy does not show the previous logbook as its result',()=>{
 let s=boat();buoy(s,'logbook',.05);
 assert(beginSeaFindRecovery(s));assert.equal(resolveSeaFind(s).kind,'logbook');s.deckJob=null;
 const ground=s.seaFinds.ground;
 assert.equal(seaFindDisplay(s).last.kind,'logbook');
 s.seaFinds.buoy={...water,y:water.y+20,kind:'marked',roll:.55,spotted:true,until:s.hour+30};
 const view=seaFindDisplay(s);assert.equal(view.buoy.kind,'marked');
 assert.equal(view.last,null);assert.equal(view.ground,ground);
 assert(beginSeaFindRecovery(s));assert.equal(resolveSeaFind(s).kind,'item');
 assert.equal(seaFindDisplay(s).last.kind,'item');
 assert.equal(seaFindDisplay(s).ground,ground);
});
