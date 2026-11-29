import {test} from 'node:test';import assert from 'node:assert/strict';import {crabPriceAt,crabHoldValue,addCrabCatch,landCrab} from '../catch-value.mjs';import {createGame} from '../simulation.mjs';import {restoreSeason,seasonJSON} from '../saves.mjs';
test('crab prices reward distance from the harbor, from the base rate to five times that rate',()=>{let last=0;for(const distance of [0,20000,100000,500000,1000000,1620000]){const price=crabPriceAt({x:distance,y:0});assert(price>=last);last=price;}assert.equal(crabPriceAt({x:0,y:0}),65);assert.equal(last,325);});
test('mixed crab cargo keeps its capture-location value through travel, saves and partial landings',()=>{const s=createGame();addCrabCatch(s,10,{x:0,y:0});addCrabCatch(s,10,{x:1620000,y:0});assert.equal(s.cargo,20);assert.equal(crabHoldValue(s),3900);s.x=180;s.y=100;const copy=restoreSeason(JSON.parse(seasonJSON(s)));assert.equal(crabHoldValue(copy),3900);assert.equal(landCrab(copy,5),975);assert.equal(copy.cargo,15);assert.equal(landCrab(copy,15),2925);assert.equal(copy.crabValue,0);});
test('legacy cargo without recorded provenance retains its base value',()=>{assert.equal(crabHoldValue({cargo:10}),650);assert.equal(crabHoldValue({cargo:10,crabValue:NaN}),650);});
test('harbor unloading settles the recorded mixed-location value and empties its accounting',async()=>{const {dock,step}=await import('../simulation.mjs');const s=createGame();Object.assign(s,{x:160,y:80,paused:false,weatherOverride:'calm'});s.career.nextIncident=1e9;addCrabCatch(s,10,{x:0,y:0});addCrabCatch(s,10,{x:1620000,y:0});const before=s.money;dock(s);assert.equal(s.deckJob?.kind,'unload');for(let i=0;i<400&&s.deckJob;i++)step(s,1);assert.equal(s.cargo,0);assert.equal(s.crabValue,0);assert.equal(s.money-before,3900);});
test('all five regional species use their own price while preserving the voyage premium',async()=>{const {CRAB_SPECIES}=await import('../crab-species.mjs');for(const [species,info] of Object.entries(CRAB_SPECIES)){assert.equal(crabPriceAt({x:0,y:0,crabSpecies:species}),info.usdKg*10);assert(Math.abs(crabPriceAt({x:1620000,y:0,crabSpecies:species})-info.usdKg*50)<1e-8);const s=createGame();addCrabCatch(s,90,{x:1620000,y:0,crabSpecies:species});const value=crabHoldValue(s),copy=restoreSeason(JSON.parse(seasonJSON(s)));assert.equal(crabHoldValue(copy),value);assert(Math.abs(landCrab(copy,90)-value)<1e-8);}assert(CRAB_SPECIES.red.usdKg>CRAB_SPECIES.tanner.usdKg);assert(CRAB_SPECIES.blue.usdKg>CRAB_SPECIES.snow.usdKg);});
test('regional species and origin prices are shared by player and fleet and survive saved gear',async()=>{const {groundsAt}=await import('../fishing-grounds.mjs'),{captureCrabSpecies}=await import('../catch-value.mjs');for(const g of groundsAt(100)){const pot={id:1,x:g.x,y:g.y,setAt:100,crabSpecies:captureCrabSpecies(g,100)};assert.equal(pot.crabSpecies,g.species);const player=createGame(),fleet={cargo:0};player.pots=[pot];assert.equal(restoreSeason(JSON.parse(seasonJSON(player))).pots[0].crabSpecies,g.species);addCrabCatch(player,40,pot);addCrabCatch(fleet,40,pot);assert.equal(crabHoldValue(player),crabHoldValue(fleet));}assert(Number.isFinite(crabPriceAt({x:0,y:0,crabSpecies:'__proto__'})));});
test('all species names have Swedish and English translations',async()=>{const {CRAB_SPECIES,crabSpeciesName}=await import('../crab-species.mjs'),{translateText}=await import('../i18n.mjs');for(const [id,s] of Object.entries(CRAB_SPECIES)){assert.equal(crabSpeciesName(id,'sv'),s.sv);assert.equal(translateText(s.en,'sv'),s.sv);assert.equal(translateText(s.en,'en'),s.en);}});

test('market rotates species ranks and individual ground prices at ten-day boundaries',async()=>{
 const {crabMarketRate,crabGroundPriceFactor}=await import('../catch-value.mjs');
 const {CRAB_SPECIES}=await import('../crab-species.mjs');
 const order=hour=>Object.keys(CRAB_SPECIES).sort((a,b)=>crabMarketRate(b,hour)-crabMarketRate(a,hour));
 assert.deepEqual(order(239.99),order(0));
 assert.notEqual(order(240)[0],order(0)[0]);
 assert.notEqual(order(240).at(-1),order(0).at(-1));
 const values=hour=>['ground-a','ground-b','ground-c'].map(id=>crabGroundPriceFactor(id,hour));
 assert.deepEqual(values(479),values(240));
 assert(values(480).every((factor,i)=>factor!==values(240)[i]));
 const holder={cargo:0};
 addCrabCatch(holder,10,{x:0,y:0,crabSpecies:'golden'},239);
 const recorded=crabHoldValue(holder);
 assert.notEqual(crabMarketRate('golden',240)*10,recorded);
 assert(Math.abs(landCrab(holder,10)-recorded)<1e-8);
});

test('shared fishing quotes and recorded haul prices use the same market day',async()=>{
 const {crabGroundQuote}=await import('../catch-value.mjs');
 const {groundsAt}=await import('../fishing-grounds.mjs');
 const s=createGame();s.hour=239;s.worldHour=240;
 const ground=groundsAt(s.worldHour).find(g=>g.species==='golden');
 assert(ground);
 const pot={...ground,groundId:ground.id,crabSpecies:ground.species,setAt:200,groundSetAt:s.worldHour};
 addCrabCatch(s,18,pot,s.worldHour);
 assert.equal(crabGroundQuote(s,ground),crabHoldValue(s)/s.cargo);
 assert.notEqual(crabGroundQuote({...s,worldHour:undefined},ground),crabGroundQuote(s,ground));
});

test('cargo quotes show the recorded weighted average with the same bonus as landing',async()=>{
 const {crabCargoQuote,crabGroundQuote}=await import('../catch-value.mjs');
 const {dock,step}=await import('../simulation.mjs');
 const {vesselStats}=await import('../career.mjs');
 const {groundsAt}=await import('../fishing-grounds.mjs');
 const s=createGame();Object.assign(s,{x:160,y:80,paused:false,hour:482,worldHour:482});
 s.career.nextIncident=1e9;s.career.skills.price=5;s.career.parts.chiller=4;
 const stats=vesselStats(s),ground=groundsAt(s.worldHour)[0];
 const price=crabGroundQuote(s,ground,stats.priceBonus);
 assert.equal(crabCargoQuote(s,stats.priceBonus),crabPriceAt(s,s.worldHour)*stats.priceBonus);
 addCrabCatch(s,10,{...ground,groundId:ground.id,crabSpecies:ground.species},s.worldHour);
 assert(Math.abs(crabCargoQuote(s,stats.priceBonus)-price)<1e-9);
 addCrabCatch(s,20,{x:s.x,y:s.y},s.worldHour);
 const totalQuote=crabCargoQuote(s,stats.priceBonus)*s.cargo;
 assert.notEqual(totalQuote/s.cargo,price);
 const initial=s.money;
 dock(s);assert.equal(s.deckJob?.kind,'unload');
 for(let i=0;i<400&&s.deckJob;i++)step(s,1,()=>1);
 assert(Math.abs(s.money-initial-totalQuote)<1e-8);
});

test('the crab price countdown uses the same ten-day boundary as the market',async()=>{
 const {crabMarketHoursRemaining,crabMarketRate}=await import('../catch-value.mjs');
 assert.equal(crabMarketHoursRemaining(0),240);
 assert.equal(crabMarketHoursRemaining(24),216);
 assert.equal(crabMarketHoursRemaining(239.5),0.5);
 assert.equal(crabMarketHoursRemaining(240),240);
 assert.equal(crabMarketHoursRemaining(479),1);
 assert.equal(crabMarketHoursRemaining(480),240);
 assert.notEqual(crabMarketRate('golden',239.5),crabMarketRate('golden',240));
});
