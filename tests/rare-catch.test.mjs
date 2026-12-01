import {test} from 'node:test';import assert from 'node:assert/strict';
import {RARE_CATCHES,rareAtRoll,prepareRareCatch,awardRareCatch,rareValue,ensureRareState} from '../rare-catch.mjs';
import {createGame,step,dock,handlePot} from '../simulation.mjs';import {restoreSeason,seasonJSON} from '../saves.mjs';
test('75 unique special catches have exact per-type odds and increasing reward tiers',()=>{assert.equal(RARE_CATCHES.length,75);assert.equal(new Set(RARE_CATCHES.map(r=>r.id)).size,75);for(const species of ['crab','salmon']){let edge=0;for(const r of RARE_CATCHES.filter(r=>r.species===species)){assert(r.odds>=10000&&r.odds<=100000);assert.equal(rareAtRoll(species,edge+.5/r.odds)?.id,r.id);edge+=1/r.odds;}assert.equal(rareAtRoll(species,.5),null);}assert(RARE_CATCHES.find(r=>r.odds===100000).value>RARE_CATCHES.find(r=>r.odds===10000).value);});
test('a gear roll is cached and survives reloading without rerolling',()=>{const s=createGame(),p={rareId:RARE_CATCHES[0].id};assert.equal(prepareRareCatch(s,p,'crab',20),p.rareId);const seed=s.career.rareSeed;assert.equal(prepareRareCatch(s,p,'crab',20),p.rareId);assert.equal(s.career.rareSeed,seed);assert.equal(prepareRareCatch(s,{},'crab',0),null);const raw=JSON.parse(seasonJSON(s));raw.pots=[{id:1,x:1000,y:500,setAt:1,...p}];assert.equal(restoreSeason(raw).pots[0].rareId,p.rareId);});
test('special catch pays only on landing, repays loans and cannot pay twice',()=>{const s=createGame();s.paused=false;s.career.nextIncident=1e9;const r=RARE_CATCHES[0],cash=s.money;s.career.debt=1000;awardRareCatch(s,s,r.id);assert.equal(s.money,cash);assert.equal(rareValue(s),r.value);dock(s);while(s.deckJob)step(s,1);assert.equal(rareValue(s),0);assert.equal(s.money,cash+r.value-Math.min(1000,r.value*.15));const after=s.money;dock(s);while(s.deckJob)step(s,1);assert.equal(s.money,after);assert.equal(s.career.rareCollection[r.id],1);});
test('a hauled pot reveals its special catch once when sorting finishes, including after save',()=>{let s=createGame();Object.assign(s,{x:1000,y:500,heading:0,paused:false,hour:5});s.career.nextIncident=1e9;const r=RARE_CATCHES[0];s.pots=[{id:1,x:1000,y:520,legacyAbundance:1,setAt:1,rareId:r.id}];handlePot(s);assert.equal(rareValue(s),0);s=restoreSeason(JSON.parse(seasonJSON(s)));s.paused=false;for(let i=0;i<60;i++)step(s,1);assert.equal(s.rareHold[r.id],1);assert.equal(s.career.rareCollection[r.id],1);assert.equal(s.pots.length,0);});
test('malformed and unknown rare inventory cannot create money',()=>{const s=createGame();s.rareHold={bogus:1,[RARE_CATCHES[0].id]:-10};ensureRareState(s);assert.equal(rareValue(s),0);assert.equal(awardRareCatch(s,s,'bogus'),null);});
test('a salmon net uses the salmon pool and reveals the result only after retrieval',async()=>{const {handleNet}=await import('../simulation.mjs'),{BOATS}=await import('../catalog.mjs');let s=createGame();Object.assign(s,{x:1000,y:500,hour:5,paused:false});s.career.boat=BOATS.find(b=>b.salmon).id;s.career.fishing='salmon';s.career.rareSeed=1;s.career.nextIncident=1e9;s.nets=[{id:1,x:1000,y:500,setAt:1}];handleNet(s);const r=RARE_CATCHES.find(r=>r.species==='salmon');assert.equal(s.deckJob.rareId,r.id);assert.equal(rareValue(s),0);s=restoreSeason(JSON.parse(seasonJSON(s)));s.paused=false;for(let i=0;i<70;i++)step(s,1);assert.equal(s.rareHold[r.id],1);assert(s.salmon>0);assert.equal(s.nets.length,0);});
test('fleet specials are discovered and settled through normal crew and debt shares',async()=>{const {tickFleet}=await import('../fleet.mjs'),{BOATS}=await import('../catalog.mjs');const s=createGame();s.career.rareSeed=1;const boat=BOATS.find(b=>b.salmon),b={id:'fleet-1',boat:boat.id,name:boat.name,parts:{},x:1000,y:500,heading:0,started:true,phase:'netHaul',timer:1000,fuel:500,hull:100,pots:[],nets:[{id:1,x:1000,y:500,setAt:4,towKg:250,haul:1000}],cargo:0,salmon:0,expenses:0,earnings:0,trips:0,fishing:'salmon'};s.career.fleet=[b];tickFleet(s,1,{waves:0});assert(rareValue(b)>0);const value=rareValue(b);b.phase='landing';b.timer=1000;tickFleet(s,1,{waves:0});assert.equal(rareValue(b),0);assert(b.lastLanding.gross>=value);const cash=s.money;tickFleet(s,1,{waves:0});assert.equal(s.money,cash);});

// Invert the production RNG at a midpoint of each non-overlapping interval. This
// exercises the real roll and retrieval pipeline without relying on random luck.
function seedForRoll(roll){
 let n=Math.floor(roll*4294967296);
 for(let shift=5;shift<32;shift*=2)n^=n<<shift;
 n^=n>>>17;
 for(let shift=13;shift<32;shift*=2)n^=n<<shift;
 return n>>>0;
}
test('all 75 special catches are obtainable through real crab pots or towed salmon nets and pay on unloading',async()=>{
 const {BOATS}=await import('../catalog.mjs');
 const totals={crab:0,salmon:0},edge={crab:0,salmon:0};
 for(const r of RARE_CATCHES){
  const {species,id}=r;totals[species]++;
  let s=createGame();Object.assign(s,{x:1000,y:500,heading:0,paused:false,hour:5,weatherOverride:'calm'});
  s.career.nextIncident=1e9;s.career.rareSeed=seedForRoll(edge[species]+.5/r.odds);edge[species]+=1/r.odds;
  s.career.fishing=species;
  if(species==='crab')s.pots=[{id:1,x:1000,y:520,legacyAbundance:1,setAt:1}];
  else{s.career.boat=BOATS.find(b=>b.salmon).id;s.nets=[{id:1,x:1000,y:500,setAt:1,towKg:60}];}
  handlePot(s);assert.equal(s.deckJob?.rareId,id,r.name);assert.equal(rareValue(s),0,r.name);
  s=restoreSeason(JSON.parse(seasonJSON(s)));s.paused=false;s.weatherOverride='calm';
  for(let i=0;s.deckJob&&i<200;i++)step(s,1,()=>1);
  assert.equal(s.career.rareCollection[id],1,r.name);assert.equal(rareValue(s),r.value,r.name);
  Object.assign(s,{x:180,y:100,speed:0,throttle:0,desiredKnots:0});
  const before=s.money;dock(s);assert.equal(s.deckJob?.kind,'unload',r.name);
  for(let i=0;s.deckJob&&i<500;i++)step(s,1,()=>1);
  assert(s.moored,r.name);assert.equal(s.soloLandings?.at(-1)?.bonus,r.value,r.name);
  assert(s.money-before>=r.value,r.name);assert.equal(rareValue(s),0,r.name);
  assert.equal(restoreSeason(JSON.parse(seasonJSON(s))).career.rareCollection[id],1,r.name);
 }
 assert.deepEqual(totals,{crab:45,salmon:30});
});
