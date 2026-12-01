import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step} from '../simulation.mjs';
import {restoreSeason,seasonJSON} from '../saves.mjs';
import {playerPresence} from '../multiplayer.mjs';
import {PARTS} from '../catalog.mjs';
import {recordSounderTransit,recordStringSet,recordStringHaul,saveRecentString,recordFishingPressure,
 fishingPressureMultiplier,FISHING_PRESSURE_RECOVERY_HOURS,SOUNDER_CELL} from '../fishing-log.mjs';

test('autolog records only actual passes, not tied-up vessels, teleports, or untraveled cells',()=>{
 const s=createGame();s.career.parts.sonar=2;s.sonarAutolog=true;
 Object.assign(s,{x:2000,y:600,paused:false,hour:15});
 const measure=p=>({strength:p.x<2030?20:70});
 recordSounderTransit(s,{x:2000,y:600},measure);
 assert.equal(Object.keys(s.sounderLog||{}).length,0);
 s.x=2007;recordSounderTransit(s,{x:2000,y:600},measure);
 s.x=2040;recordSounderTransit(s,{x:2007,y:600},measure);
 const cell=(x,y)=>[Math.floor(x/SOUNDER_CELL),Math.floor(y/SOUNDER_CELL)].join(',');
 assert.notEqual(s.sounderLog[cell(2007,600)].strength,s.sounderLog[cell(2040,600)].strength);
 s.x=8000;recordSounderTransit(s,{x:2040,y:600},measure);
 assert.equal(s.sounderLog[cell(8000,600)],undefined);
 s.sonarAutolog=false;s.x=8007;recordSounderTransit(s,{x:8000,y:600},measure);
 assert.equal(s.sounderLog[cell(8007,600)],undefined);
 assert(playerPresence(s).sounderLog===undefined);
 assert.deepEqual(restoreSeason(JSON.parse(seasonJSON(s))).sounderLog,s.sounderLog);
});
test('recent tinrader retain catch after the pot disappears and stay out of multiplayer presence',()=>{
 const s=createGame(),p1={id:1,x:2000,y:600,setAt:10},p2={id:2,x:2160,y:600,setAt:11};
 recordStringSet(s,p1);recordStringSet(s,p2);
 s.hour=26;recordStringHaul(s,p1,30);
 const str=saveRecentString(s,'  Nordvinds sjö  ');
 assert.equal(str.name,'Nordvinds sjö');
 assert.equal(str.points.length,2);
 assert.equal(str.points[0].kg,30);
 recordStringHaul(s,p2,45);
 assert.equal(str.points[1].kg,45);
 const p3={...p1,id:12,setAt:32,x:2020};recordStringSet(s,p3);s.hour=43;recordStringHaul(s,p3,57);
 assert.equal(str.points[0].kg,57);
 assert(playerPresence(s).potStrings===undefined);
 assert.deepEqual(restoreSeason(JSON.parse(seasonJSON(s))).potStrings,s.potStrings);
});
test('fishing only removes stock for landed-on-deck kg; nearby pressure falls away and fully recovers',()=>{
 const s=createGame(),point={x:2000,y:600};
 assert.equal(fishingPressureMultiplier(s,point),1);
 recordFishingPressure(s,point,0);
 assert.equal(fishingPressureMultiplier(s,point),1);
 for(let i=0;i<20;i++)recordFishingPressure(s,point,60);
 const depleted=fishingPressureMultiplier(s,point);
 assert(depleted<.8&&depleted>=.18);
 assert(fishingPressureMultiplier(s,{x:2010,y:600})<.82);
 assert.equal(fishingPressureMultiplier(s,{x:4600,y:600}),1);
 const restored=restoreSeason(JSON.parse(seasonJSON(s)));
 assert.equal(fishingPressureMultiplier(restored,point),depleted);
 restored.hour+=FISHING_PRESSURE_RECOVERY_HOURS/2;
 assert(fishingPressureMultiplier(restored,point)>depleted);
 restored.hour+=FISHING_PRESSURE_RECOVERY_HOURS/2;
 assert.equal(fishingPressureMultiplier(restored,point),1);
 assert(playerPresence(restored).fishingPressure===undefined);
});
test('obsolete survey purchase and prepaid request are refunded exactly once; a released pot survives',()=>{
 const s=createGame(),droneId='part-droneSurvey-1';
 assert(!PARTS.some(p=>p.id===droneId));
 s.career.parts.droneSurvey=1;
 s.career.fleet=[{id:'fleet-1',x:2000,y:600,boat:'nordvind',fuel:500,hull:100,upgradeRequest:{itemId:droneId,status:'approved'}}];
 s.fleetCommand={id:'fleet-2',upgradeRequest:{itemId:droneId,status:'pending'}};
 s.droneSurvey={origin:{x:2000,y:600},hour:s.hour};
 s.deckJob={kind:'deploy',x:2000,y:600,elapsed:12.9,duration:14,surveyPrep:true,released:{x:2000,y:600,at:s.hour}};
 const loaded=restoreSeason(JSON.parse(seasonJSON(s)));
 assert.equal(loaded.money,s.money+10_000_000);
 assert.equal(loaded.droneSurvey,undefined);
 assert.equal(loaded.career.parts.droneSurvey,undefined);
 assert.equal(loaded.career.fleet[0].upgradeRequest,null);
 assert(!loaded.fleetCommand.upgradeRequest);
 assert(loaded.deckJob.released);
 loaded.paused=false;
 for(let i=0;i<20;i++)step(loaded,.1,()=>1);
 assert.equal(loaded.pots.length,1);
 assert.equal(restoreSeason(JSON.parse(seasonJSON(loaded))).money,loaded.money);
});

test('unlaunched legacy survey pot is refunded once',()=>{
 const s=createGame(),cost=150,origin={x:2000,y:600},hour=10;
 Object.assign(s,{...origin,hour,deck:3,money:1850,droneSurvey:{origin,hour,points:[{...origin,score:1}]},
  skipperMission:{kind:'droneSet'},deckJob:{kind:'deploy',surveyPrep:true,elapsed:1,duration:14,baitCost:cost,x:s.x,y:s.y}});
 const old=restoreSeason(JSON.parse(JSON.stringify(s)));
 assert.equal(old.deck,4);assert.equal(old.money,2000);assert.equal(old.deckJob,null);
 assert.equal(old.skipperMission,null);assert.equal(old.autopilot,null);
 assert.equal(old.droneSurvey,undefined);
 const next=restoreSeason(JSON.parse(seasonJSON(old)));
 assert.deepEqual(next.droneSurvey,old.droneSurvey);assert.equal(next.deck,4);assert.equal(next.money,2000);
});


test('a later gear set snapshots depleted habitat without making an existing soak decay',async()=>{
 const {crabHotspot,groundsAt}=await import('../fishing-grounds.mjs');
 const {catchAt}=await import('../simulation.mjs');
 const s=createGame();s.hour=12;s.paused=false;s.weatherOverride='calm';s.career.nextIncident=1e9;
 const point=crabHotspot(groundsAt(s.hour)[0],5,s.hour);
 Object.assign(s,{x:point.x,y:point.y});
 const set=()=>{s.deckJob={kind:'deploy',elapsed:.9,duration:1,x:s.x,y:s.y,
  released:{...point,at:s.hour,groundHour:s.hour}};step(s,.2,()=>1);return s.pots.at(-1);};
 const fresh=set();
 for(let i=0;i<20;i++)recordFishingPressure(s,point,70);
 const later=set(),age=18;
 assert.equal(fresh.stockAtSet,1);
 assert(later.stockAtSet<.65);
 assert(catchAt(fresh,fresh.setAt+age)>catchAt(later,later.setAt+age));
 assert(catchAt(later,later.setAt+age+1)>=catchAt(later,later.setAt+age));
 s.hour+=FISHING_PRESSURE_RECOVERY_HOURS;
 assert.equal(set().stockAtSet,1);
});

test('voyage emits on-route sounder samples and stops recording when toggled off',async()=>{
 const {advanceVoyage}=await import('../voyage.mjs'),{createWake}=await import('../wake.mjs');
 const s=createGame();Object.assign(s,{paused:false,sonarAutolog:true,x:2000,y:600,heading:0,desiredKnots:10,weatherOverride:'calm'});
 s.career.parts.sonar=3;s.career.nextIncident=1e9;
 const wake=createWake();
 for(let i=0;i<80;i++)advanceVoyage(s,wake,.1,3);
 assert(Object.keys(s.sounderLog).length>=2);
 s.sonarAutolog=false;const old=JSON.stringify(s.sounderLog);
 for(let i=0;i<50;i++)advanceVoyage(s,wake,.1,3);
 assert.equal(JSON.stringify(s.sounderLog),old);
});

test('Crab Knowledge V improves the logged reading, not live sonar or untraveled cells',async()=>{
 const signal=await import('../sonar-signal.mjs');
 const {crabAbundance}=await import('../fishing-grounds.mjs');
 assert.equal(typeof signal.autologCrabContact,'function');
 const s=createGame();
 Object.assign(s,{sonarAutolog:true,hour:15,paused:false,x:2007,y:600});
 s.career.parts.sonar=1;
 const from={x:2000,y:600};
 let errIV=0,errV=0;
 for(let h=15;h<35;h++){
  s.hour=h;s.sounderLog={};s.career.skills.crab=4;
  const live=signal.sonarContact(s);
  recordSounderTransit(s,from,signal.autologCrabContact);
  const keys=Object.keys(s.sounderLog);
  assert.deepEqual(keys,[`${Math.floor(s.x/SOUNDER_CELL)},${Math.floor(s.y/SOUNDER_CELL)}`]);
  const key=keys[0],truth=crabAbundance(s.x,s.y,s.worldHour??s.hour)*100;
  assert.equal(s.sounderLog[key].strength,live.strength);
  errIV+=Math.abs(s.sounderLog[key].strength-truth);
  s.sounderLog={};s.career.vesselSkills={crab:5};
  recordSounderTransit(s,from,signal.autologCrabContact);
  assert.deepEqual(Object.keys(s.sounderLog),keys);
  assert.deepEqual(signal.sonarContact(s),live);
  errV+=Math.abs(s.sounderLog[key].strength-truth);
  s.career.vesselSkills={};
 }
 assert(errV<errIV*.65,`expected smaller logging error: ${errIV} vs ${errV}`);
 assert.equal(playerPresence(s).sounderLog,undefined);
});

test('survey logging widens with the installed sounder and reads each wet cell independently',async()=>{
 const {sonarRadius}=await import('../sonar-signal.mjs');
 const s=createGame();
 Object.assign(s,{sonarAutolog:true,hour:15,paused:false,x:2007,y:600});
 const from={x:2000,y:600};
 const readings=grade=>{
  s.career.parts.sonar=grade;s.sounderLog={};
  recordSounderTransit(s,from,(state,p)=>({strength:p.y<state.y?30:70}),sonarRadius(s));
  return s.sounderLog;
 };
 const basic=readings(1),precision=readings(5);
 const key=(x,y)=>[Math.floor(x/SOUNDER_CELL),Math.floor(y/SOUNDER_CELL)].join(',');
 assert(Object.keys(basic).length>1);
 assert(Object.keys(precision).length>Object.keys(basic).length*2);
 assert.equal(precision[key(s.x,s.y-320)].strength,30);
 assert.equal(precision[key(s.x,s.y+320)].strength,70);
 assert.equal(precision[key(s.x,s.y+600)],undefined);
 assert.equal(precision[key(s.x+320,s.y)],undefined);
 assert.equal(playerPresence(s).sounderLog,undefined);
});


test('saved sonar colors preserve survey time and can migrate pre-band records',async()=>{
 const {crabSounderBand}=await import('../sonar-bands.mjs');
 const {sounderCellCenter}=await import('../fishing-log.mjs');
 const s=createGame(),hour=s.hour;
 const key=`${Math.floor(s.x/SOUNDER_CELL)},${Math.floor(s.y/SOUNDER_CELL)}`;
 s.sounderLog={[key]:{strength:81,hour}};
 const migrated=restoreSeason(JSON.parse(seasonJSON(s)));
 assert.equal(migrated.sounderLog[key].band,crabSounderBand(81,sounderCellCenter(key),hour));
 s.sounderLog[key].band=4;
 const loaded=restoreSeason(JSON.parse(seasonJSON(s)));
 assert.equal(loaded.sounderLog[key].band,4);
});
