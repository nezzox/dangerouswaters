import {test} from 'node:test';import assert from 'node:assert/strict';import {createGame,step,tickAutomation} from '../simulation.mjs';import {buyItem,toggleAutomation} from '../career.mjs';import {SKILLS} from '../catalog.mjs';import {groundsAt,crabHotspot} from '../fishing-grounds.mjs';import {intelligentSetSignal,sonarContact} from '../sonar-signal.mjs';import {recordFishingPressure} from '../fishing-log.mjs';import {scanSonar} from '../sonar.mjs';import {restoreSeason,seasonJSON} from '../saves.mjs';
const configured=()=>{const s=createGame(),g=crabHotspot(groundsAt(s.hour)[0],5,s.hour);Object.assign(s,{x:g.x,y:g.y,speed:1,desiredKnots:2});Object.assign(s.career,{skills:{autoDeploy:1,intelligentAutoSet:1},parts:{sonar:5},autoDeploy:false,intelligentAutoSet:true});return s;};
test('a strong reading for a modest ground triggers setting below the old fixed threshold',()=>{
 const s=configured(),hour=s.hour;
 const core=crabHotspot(groundsAt(hour)[23],5,hour);
 Object.assign(s,{x:core.x-2200,y:core.y,heading:0,speed:6,desiredKnots:12,paused:false,weatherOverride:'calm'});
 s.career.nextIncident=1e9;
 assert(!intelligentSetSignal(s));
 step(s,1,()=>.5);assert(!s.autoSetSlowing);assert.equal(s.deckJob,null);
 for(let i=0;i<500&&!s.pots.length;i++)step(s,1,()=>.5);
 assert.equal(s.pots.length,1);
 assert(sonarContact(s).low<=50);
 const pot=s.pots[0];
 assert(intelligentSetSignal({...s,hour:pot.setAt,worldHour:pot.groundSetAt},pot));
 assert(Math.hypot(pot.x-core.x,pot.y-core.y)<2200);
});
test('a middling reading in a rich ground is passed over',()=>{
 const s=configured();
 s.x+=3000;
 assert(sonarContact(s).low>50);
 assert(!intelligentSetSignal(s));
 tickAutomation(s);assert.equal(s.deckJob,null);
});
test('local fishing pressure can disqualify an otherwise strong spot',()=>{
 const s=configured();
 assert(intelligentSetSignal(s));
 recordFishingPressure(s,s,1500);
 assert(!intelligentSetSignal(s));
 tickAutomation(s);assert.equal(s.deckJob,null);
});
test('intelligent automation uses the displayed sonar range and preserves spacing and speed restrictions',()=>{const s=configured();assert.deepEqual(scanSonar(s).crab,sonarContact(s));assert(sonarContact(s).low>50);tickAutomation(s);assert.equal(s.deckJob.kind,'deploy');const weak=configured();weak.x+=5000;assert(sonarContact(weak).low<=50);tickAutomation(weak);assert.equal(weak.deckJob,null);const fast=configured();fast.speed=3;tickAutomation(fast);assert.equal(fast.deckJob,null);const close=configured();close.pots=[{id:1,x:close.x,y:close.y,setAt:close.hour}];tickAutomation(close);assert.equal(close.deckJob,null);const absent=configured();absent.career.parts.sonar=0;tickAutomation(absent);assert.equal(absent.deckJob,null);});
test('skill is a costly separate purchase, needs ordinary Auto Set, and survives saving',()=>{const s=createGame(),item=SKILLS.find(i=>i.key==='intelligentAutoSet');s.money=1e8;assert(item.price>=1e6);assert(!buyItem(s,'skills',item.id).ok);s.career.skills.autoDeploy=1;assert(!buyItem(s,'skills',item.id).ok);assert(!toggleAutomation(s,'intelligentAutoSet').ok);s.career.parts.sonar=1;assert(buyItem(s,'skills',item.id).ok);assert(toggleAutomation(s,'intelligentAutoSet').ok);assert(!s.career.autoDeploy&&s.career.intelligentAutoSet);const copy=restoreSeason(JSON.parse(seasonJSON(s)));assert(copy.career.intelligentAutoSet);assert.equal(copy.career.skills.intelligentAutoSet,1);assert(toggleAutomation(copy,'intelligentAutoSet').ok);assert(!copy.career.autoDeploy);});

test('ordinary Auto Set replaces intelligent mode when enabled',()=>{const s=configured();s.career.autoDeploy=false;assert(toggleAutomation(s,'autoDeploy').ok);assert(s.career.autoDeploy);assert(!s.career.intelligentAutoSet);const copy=restoreSeason(JSON.parse(seasonJSON(s)));assert(copy.career.autoDeploy);});

test('legacy saves with both modes enabled restore intelligent mode alone',()=>{const s=configured();s.career.autoDeploy=true;const copy=restoreSeason(JSON.parse(seasonJSON(s)));assert(!copy.career.autoDeploy);assert(copy.career.intelligentAutoSet);});

test('the remaining intelligent working distance survives saving and rejects invalid values',()=>{const s=configured();s.intelligentSetRunout=175;let raw=JSON.parse(seasonJSON(s));assert.equal(restoreSeason(raw).intelligentSetRunout,175);delete raw.intelligentSetRunout;assert.equal(restoreSeason(raw).intelligentSetRunout,0);raw.intelligentSetRunout='bad';assert.equal(restoreSeason(raw).intelligentSetRunout,0);raw.intelligentSetRunout=1e9;assert.equal(restoreSeason(raw).intelligentSetRunout,300);});

test('the dark-band decision uses the exact live color rule, relative to natural local potential',async()=>{
 const {AUTOMATION_MIN_BAND,crabSounderBand}=await import('../sonar-bands.mjs');
 const {groundPotential}=await import('../fishing-grounds.mjs');
 const {autologCrabContact}=await import('../sonar-signal.mjs');
 const s=configured(),hour=s.hour,rich=groundsAt(hour)[0],modest=groundsAt(hour)[23];
 const richCore=crabHotspot(rich,5,hour),modestCore=crabHotspot(modest,5,hour);
 assert(groundPotential(modest,'crab',hour)<.65);
 assert(crabSounderBand(45,richCore,hour)<AUTOMATION_MIN_BAND);
 assert(crabSounderBand(45,modestCore,hour)>=AUTOMATION_MIN_BAND);
 assert(crabSounderBand(20,modestCore,hour)<AUTOMATION_MIN_BAND);
 assert(crabSounderBand(100,{x:2000,y:600},hour)<AUTOMATION_MIN_BAND);
 for(const core of [richCore,modestCore])for(let x=-2500;x<=2500;x+=79){
  Object.assign(s,{x:core.x+x,y:core.y});s.career.skills.crab=5;
  assert.equal(intelligentSetSignal(s),autologCrabContact(s).band>=AUTOMATION_MIN_BAND);
 }
});

test('intelligent deployment returns primed gear if the actual drop leaves dark water; manual sets still work',async()=>{
 const {handlePot}=await import('../simulation.mjs');
 const s=configured();s.paused=false;s.weatherOverride='calm';s.career.nextIncident=1e9;
 const from={x:s.x,y:s.y},cost=s.money,before=s.deck;
 handlePot(s,null,{automatic:true});assert.equal(s.deckJob?.kind,'deploy');
 s.x+=6000;s.deckJob.elapsed=s.deckJob.duration*.9;
 step(s,.1,()=>1);
 assert.equal(s.deckJob,null);
 assert.equal(s.pots.length,0);
 assert.equal(s.deck,before);
 assert.equal(s.money,cost);
 handlePot(s,null);assert.equal(s.deckJob?.kind,'deploy');
 for(let i=0;i<20;i++)step(s,1,()=>1);
 assert.equal(s.pots.length,1);
 assert(Math.hypot(s.pots[0].x-from.x,s.pots[0].y-from.y)>5000);
});


test('a fresh light chart cell can veto a borderline live drop; old readings cannot direct gear',async()=>{
 const {AUTOMATION_MIN_BAND}=await import('../sonar-bands.mjs');
 const {sounderCellKey,SOUNDER_REFRESH_HOURS}=await import('../fishing-log.mjs');
 const s=configured(),hour=s.hour;
 assert(intelligentSetSignal(s));
 s.sounderLog={[sounderCellKey(s)]:{strength:40,band:AUTOMATION_MIN_BAND-1,hour}};
 assert(!intelligentSetSignal(s));
 s.hour+=SOUNDER_REFRESH_HOURS*2;
 assert(intelligentSetSignal(s));
});
