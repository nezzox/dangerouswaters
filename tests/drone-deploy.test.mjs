import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,startDroneSet,step,setRudder,handlePot,releasePoint} from '../simulation.mjs';
const setup=()=>{
 const s=createGame();
 Object.assign(s,{x:1200,y:500,heading:0,paused:false,weatherOverride:'calm'});
 s.career.parts.droneSurvey=1;s.career.parts.sonar=1;s.career.skills.crab=5;s.career.nextIncident=1e9;
 return s;
};
const fixed=()=>1;
test('Drone Survey sails to every mark and sets one normal baited pot per mark',()=>{
 const s=setup(),marks=[{x:1480,y:500},{x:1810,y:550}],money=s.money,deck=s.deck;
 s.droneSurvey={origin:{x:s.x,y:s.y},hour:s.hour,points:marks};
 assert(startDroneSet(s,marks));
 assert.deepEqual(s.autopilot.waypoints,marks);
 assert.equal(s.autopilot.route.filter(p=>p.surveyMark).length,2);
 assert.equal(s.droneSurvey.points.length,2);
 let steps=0,observedSetting=false; const releaseSpeeds=[]; let lastRelease;
 const tick=()=>{step(s,.25,fixed);const released=s.deckJob?.released;if(released&&released!==lastRelease){releaseSpeeds.push(s.speed);lastRelease=released;}};
 while(!s.pots.length&&steps++<5000){tick();if(s.deckJob?.kind==='deploy'&&!s.pots.length){observedSetting=true;assert.equal(s.droneSurvey.points.length,2);}}
 assert(observedSetting);
 assert.equal(s.pots.length,1);
 assert.equal(s.droneSurvey.points.length,1);
 while(s.skipperMission&&steps++<8000)tick();
 assert.equal(releaseSpeeds.length,2);
 assert(releaseSpeeds.every(speed=>speed>.6),String(releaseSpeeds));
 assert(!s.skipperMission,s.message);
 assert.equal(s.pots.length,2,s.message);
 assert.equal(s.droneSurvey.points.length,0);
 assert.equal(s.deck,deck-2);assert(s.money<money);assert.equal(s.autopilot,null);
 for(const mark of marks)assert.equal(s.pots.filter(p=>Math.hypot(p.x-mark.x,p.y-mark.y)<24).length,1);
});
test('the survey stops when out of pots, and manual helm cancels without an extra drop',()=>{
 const mark={x:1500,y:580},s=setup();s.deck=0;
 assert(!startDroneSet(s,[mark]));assert(!s.autopilot);assert.equal(s.pots.length,0);
 s.deck=2;assert(startDroneSet(s,[mark]));setRudder(s,8);
 for(let i=0;i<100;i++)step(s,.2,fixed);
 assert.equal(s.pots.length,0);assert.equal(s.skipperMission,null);
});


test('an unavailable pot leaves the unvisited mark and an ordinary manual drop clears its own mark',()=>{
 const s=setup(),marks=[{x:1380,y:500},{x:1610,y:550}];
 s.deck=1;s.droneSurvey={origin:{x:s.x,y:s.y},hour:s.hour,points:marks};
 assert(startDroneSet(s,marks));
 for(let i=0;i<5000&&s.skipperMission;i++)step(s,.25,fixed);
 assert.equal(s.pots.length,1,s.message);assert.deepEqual(s.droneSurvey.points,[marks[1]]);
 assert.match(s.message,/out of pots/);
 const m=setup(),target=releasePoint(m),other={x:target.x+300,y:target.y};
 m.droneSurvey={origin:{x:m.x,y:m.y},hour:m.hour,points:[target,other]};
 handlePot(m);for(let i=0;i<80&&m.deckJob;i++)step(m,.25,fixed);
 assert.equal(m.pots.length,1);assert.deepEqual(m.droneSurvey.points,[other]);
});

test('a restored owned drone cannot launch without a sounder on the active vessel',async()=>{
 const {seasonJSON,restoreSeason}=await import('../saves.mjs');
 const s=setup();s.career.parts.sonar=0;s.career.storedBoats=[{id:'stored-1',boat:s.career.boat,parts:{sonar:2},deck:8,fuel:500,hull:100,capacity:900}];
 const loaded=restoreSeason(JSON.parse(seasonJSON(s))),mark={x:1480,y:500};
 assert.equal(loaded.career.parts.droneSurvey,1);
 assert.equal(loaded.career.storedBoats[0].parts.sonar,2);
 assert.equal(startDroneSet(loaded,[mark]),false);
 loaded.career.parts.sonar=1;
 assert.equal(startDroneSet(loaded,[mark]),true);
});

test('eight survey marks are cleared by actual moving releases on one plotted route',async()=>{
 const {crabHotspot,groundsAt}=await import('../fishing-grounds.mjs');
 const {scanCrab}=await import('../drone-survey.mjs');
 const s=setup(),hour=44,core=crabHotspot(groundsAt(hour)[0],5,hour);
 Object.assign(s,{x:core.x+180,y:core.y+120,hour,heading:3,deck:8});
 const points=scanCrab(s,hour,s.deck);
 assert.equal(points.length,8);
 s.droneSurvey={origin:{x:s.x,y:s.y},hour,points};
 assert(startDroneSet(s,points));
 const releases=new Set();
 for(let i=0;i<7000&&s.skipperMission;i++){
  step(s,.25,fixed);
  const job=s.deckJob;
  if(job?.released&&!releases.has(job)){
   releases.add(job);
   assert(s.speed>.6,'crew dropped a pot while stationary');
   assert(s.speed*1.94384<=9,'crew exceeded the prepared-pot setting speed');
   assert(Math.hypot(job.released.x-job.surveyTarget.x,job.released.y-job.surveyTarget.y)<=20);
  }
 }
 assert.equal(releases.size,8);
 assert.equal(s.pots.length,8);
 assert.equal(s.droneSurvey.points.length,0);
 assert.equal(s.skipperMission,null);
});

test('a 52-pot survey cruises between drops without sacrificing placement or deck speed',async()=>{
 const {crabHotspot,groundsAt}=await import('../fishing-grounds.mjs');
 const {scanCrab}=await import('../drone-survey.mjs');
 const {BOATS}=await import('../catalog.mjs');
 const s=setup(),hour=44,c=crabHotspot(groundsAt(hour)[0],5,hour),boat=BOATS.find(b=>b.id==='boat-3-10');
 Object.assign(s,{x:c.x+180,y:c.y+120,hour,deck:52,money:8e6,fuel:boat.tank});
 s.career.boat=boat.id;
 // Preserve the established long-route benchmark independently of the selected spacing.
 const points=scanCrab(s,hour,s.deck,undefined,140);
 assert.equal(points.length,52);
 s.droneSurvey={origin:{x:s.x,y:s.y},hour,points};
 assert(startDroneSet(s,points));
 let steps=0,cruising=0;const fastDrops=new Set();
 while(s.skipperMission&&steps++<6500){
  step(s,.25,fixed);
  if((!s.deckJob||s.deckJob.surveyPrep)&&s.speed*1.94384>8)cruising++;
  if(s.deckJob?.kind==='deploy'&&s.deckJob.released){
   assert(s.speed>0&&s.speed*1.94384<=9);
   const {released,surveyTarget}=s.deckJob;
   if(s.speed*1.94384>8)fastDrops.add(released);
   assert(Math.hypot(released.x-surveyTarget.x,released.y-surveyTarget.y)<=20);
  }
 }
 assert(!s.skipperMission,'52-pot time budget exceeded');
 assert.equal(s.pots.length,52);
 for(const [i,p] of s.pots.entries())for(const q of s.pots.slice(0,i))assert(Math.hypot(p.x-q.x,p.y-q.y)>=80);
 assert.equal(s.droneSurvey.points.length,0);
 assert(cruising>1200,'expected at least five simulated minutes above eight knots');
 assert(fastDrops.size>=45,'most drops should take place near the new speed limit');
});

test('the crane gets the first pot ready before arrival, and manual takeover or reload returns the pot and bait',async()=>{
 const {seasonJSON,restoreSeason}=await import('../saves.mjs');
 const {deckWorkPose}=await import('../deck-work.mjs');
 const s=setup(),mark={x:1650,y:500},deck=s.deck,money=s.money;
 s.droneSurvey={origin:{x:s.x,y:s.y},hour:s.hour,points:[{...mark,score:.7}]};
 assert(startDroneSet(s,[mark]));
 while(s.hour<7&&deckWorkPose(s.deckJob,s)?.stage!=='Pot ready in crane')step(s,.1,fixed);
 assert.equal(deckWorkPose(s.deckJob,s)?.stage,'Pot ready in crane');
 assert(s.deckJob.surveyPrep&&!s.deckJob.released);
 assert(s.speed>1&&Math.hypot(s.x-mark.x,s.y-mark.y)>100);
 assert.equal(s.deck,deck-1);assert(s.money<money);
 const loaded=restoreSeason(JSON.parse(seasonJSON(s)));
 assert.equal(loaded.deck,deck);assert.equal(loaded.money,money);assert.equal(loaded.deckJob,null);
 assert.equal(loaded.droneSurvey.points.length,1);
 setRudder(s,4);
 assert.equal(s.deck,deck);assert.equal(s.money,money);assert.equal(s.deckJob,null);
 assert.equal(s.pots.length,0);
});

test('survey drops honor the selected spacing at the real release point',()=>{
 const s=setup(),marks=[{x:1480,y:500},{x:1810,y:550}];
 s.career.potSpacing=220;
 const existing={id:1,x:marks[0].x,y:marks[0].y,setAt:0};
 s.pots=[existing];
 const deck=s.deck,money=s.money;
 s.droneSurvey={origin:{x:s.x,y:s.y},hour:s.hour,points:marks};
 assert(startDroneSet(s,marks));
 for(let i=0;i<5000&&s.skipperMission;i++)step(s,.25,fixed);
 assert.equal(s.skipperMission,null);
 assert.equal(s.pots.length,2);
 assert.equal(s.deck,deck-1);
 assert(s.money<money);
 const dropped=s.pots.at(-1);
 assert(Math.hypot(dropped.x-existing.x,dropped.y-existing.y)>=220);
 assert(Math.hypot(dropped.x-marks[1].x,dropped.y-marks[1].y)<=20);
});

test('Drone Survey links aligned marks and takes advantage of the 13-knot skill',async()=>{
 const {BOATS}=await import('../catalog.mjs');
 const boat=BOATS.find(b=>b.id==='boat-3-10');
 function run(maxSpeedHauling){
  const s=setup(),marks=Array.from({length:6},(_,i)=>({x:80000+240*(i+1),y:-35000}));
  Object.assign(s,{x:80000,y:-35000,hour:30,deck:6,money:1e6,fuel:boat.tank});
  s.career.boat=boat.id;s.career.potSpacing=220;s.career.skills.maxSpeedHauling=maxSpeedHauling;
  s.droneSurvey={origin:{x:s.x,y:s.y},hour:s.hour,points:marks};
  assert(startDroneSet(s,marks));
  assert.equal(s.autopilot.route.filter(p=>p.surveyEntry).length,1);
  let ticks=0;const speeds=new Map();
  while(s.skipperMission&&ticks++<3000){
   step(s,.25,fixed);
   const job=s.deckJob;
   if(job?.released&&!speeds.has(job.released)){
    speeds.set(job.released,s.speed*1.94384);
    assert(Math.hypot(job.released.x-job.surveyTarget.x,job.released.y-job.surveyTarget.y)<=20);
   }
  }
  assert.equal(s.pots.length,6,s.message);
  assert.equal(s.droneSurvey.points.length,0);
  for(const [i,p] of s.pots.entries())for(const q of s.pots.slice(0,i))assert(Math.hypot(p.x-q.x,p.y-q.y)>=220);
  return {ticks,speeds:[...speeds.values()]};
 }
 const base=run(0),fast=run(1);
 assert(base.speeds.every(v=>v<=9));
 assert(fast.speeds.every(v=>v<=13));
 assert(fast.speeds.filter(v=>v>11).length>=4,JSON.stringify(fast.speeds));
 assert(fast.ticks<base.ticks*.8,`normal ${base.ticks}, skilled ${fast.ticks}`);
});
