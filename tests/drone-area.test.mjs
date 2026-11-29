import test from 'node:test';
import assert from 'node:assert/strict';
import {completeDroneSurvey,scanCrabArea,DRONE_RADIUS,SURVEY_CELL} from '../drone-survey.mjs';
import {createGame,step,setAutopilot} from '../simulation.mjs';
import {seasonJSON,restoreSeason} from '../saves.mjs';
import {crabAbundance,groundsAt,crabHotspot} from '../fishing-grounds.mjs';
import {clearWater} from '../world.mjs';
const hour=12,core=crabHotspot(groundsAt(hour)[0],5,hour),origin={x:core.x+700,y:core.y};

test('drone maps one connected cluster of the strongest sampled crab habitat, not waypoints',()=>{
 const area=scanCrabArea(origin,hour);
 assert(area.cells.length>5);
 assert.equal(area.points,undefined);
 const peak=crabAbundance(area.peak.x,area.peak.y,hour);
 const seen=new Set();
 for(const [ix,iy] of area.cells){
  const x=origin.x+ix*SURVEY_CELL,y=origin.y+iy*SURVEY_CELL;
  assert(Math.hypot(x-origin.x,y-origin.y)<DRONE_RADIUS);
  assert(clearWater(x,y,45));
  assert(crabAbundance(x,y,hour)>=peak*.86);
  assert(!seen.size||[[ix-1,iy],[ix+1,iy],[ix,iy-1],[ix,iy+1]].some(p=>seen.has(String(p))));
  seen.add(String([ix,iy]));
 }
 assert.deepEqual(scanCrabArea(origin,hour),area);
 assert.equal(scanCrabArea({x:2000,y:600},hour).cells.length,0);
});

test('an empty deck can receive a survey; helm, fishing mode, gear and money are unchanged',()=>{
 const s=createGame();
 Object.assign(s,{...origin,hour,paused:false,deck:0,weatherOverride:'calm'});
 s.career.nextIncident=1e9;
 const routeX=origin.x+250;
 assert(setAutopilot(s,routeX,origin.y));
 const ap=s.autopilot,balance=s.money;
 assert(completeDroneSurvey(s,origin,hour).cells.length>0);
 assert.equal(s.autopilot,ap);assert.equal(s.autopilot.x,routeX);
 assert.equal(s.skipperMission,null);
 for(let i=0;i<200;i++)step(s,.1,()=>1);
 assert.equal(s.money,balance);assert.equal(s.deck,0);assert.deepEqual(s.pots,[]);
});

test('old drone reports restore as areas and an unlaunched legacy survey pot is refunded once',()=>{
 const s=createGame(),cost=150;
 Object.assign(s,{...origin,hour,deck:3,money:1850,droneSurvey:{origin,hour,points:[{...core,score:1}]},
  skipperMission:{kind:'droneSet'},deckJob:{kind:'deploy',surveyPrep:true,elapsed:1,duration:14,baitCost:cost,x:s.x,y:s.y}});
 const old=restoreSeason(JSON.parse(JSON.stringify(s)));
 assert.equal(old.deck,4);assert.equal(old.money,2000);assert.equal(old.deckJob,null);
 assert.equal(old.skipperMission,null);assert.equal(old.autopilot,null);
 assert(old.droneSurvey.cells.length>0);assert.equal(old.droneSurvey.points,undefined);
 const next=restoreSeason(JSON.parse(seasonJSON(old)));
 assert.deepEqual(next.droneSurvey,old.droneSurvey);assert.equal(next.deck,4);assert.equal(next.money,2000);
});

test('survey is saved locally but is never included in multiplayer presence for the player or their fleet',async()=>{
 const {playerPresence}=await import('../multiplayer.mjs');
 const s=createGame();const report=completeDroneSurvey(s,origin,hour);
 s.career.fleet=[{id:'fleet-1',name:'Example',boat:'nordvind',...origin,heading:0,pots:[],fleetScan:report,droneSurvey:report}];
 assert.deepEqual(restoreSeason(JSON.parse(seasonJSON(s))).droneSurvey,report);
 const presence=playerPresence(s);
 assert.equal(presence.droneSurvey,undefined);
 assert.equal(presence.fleet[0].fleetScan,undefined);
 assert.equal(presence.fleet[0].droneSurvey,undefined);
});

test('an already released pot in a legacy survey is preserved without a refund or duplicate',()=>{
 const s=createGame(),cost=150,released={x:origin.x,y:origin.y,at:hour,groundHour:hour};
 Object.assign(s,{...origin,hour,deck:3,money:1850,skipperMission:{kind:'droneSet'},
  deckJob:{kind:'deploy',surveyTarget:{...origin},elapsed:12.8,duration:14,baitCost:cost,x:origin.x,y:origin.y,released}});
 const loaded=restoreSeason(JSON.parse(JSON.stringify(s)));
 assert.equal(loaded.deck,3);assert.equal(loaded.money,1850);
 assert.equal(loaded.deckJob.surveyTarget,undefined);
 loaded.paused=false;loaded.weatherOverride='calm';loaded.career.nextIncident=1e9;
 for(let i=0;i<40;i++)step(loaded,.1,()=>1);
 assert.equal(loaded.pots.length,1);
 assert.equal(loaded.pots[0].x,released.x);assert.equal(loaded.pots[0].y,released.y);
});
