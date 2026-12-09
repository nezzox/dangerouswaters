import test from 'node:test';
import assert from 'node:assert/strict';
import {BOATS,STARTER} from '../catalog.mjs?v=0.18.129';
import {vesselStats} from '../career.mjs?v=0.18.129';
import {fuelEconomy} from '../fuel-economy.mjs?v=0.18.129';
import {createGame,conditions,handlePot,holdingPosition,setRudder,step,togglePositionHold} from '../simulation.mjs?v=0.18.129';
import {restoreSeason,seasonJSON} from '../saves.mjs?v=0.18.129';
import {supportsStationKeeping,STATION_KEEPING_WAVE_LIMIT} from '../station-keeping.mjs?v=0.18.129';

const real=BOATS.find(supportsStationKeeping);
const design=real||{...STARTER,id:'boat-22-99',name:'Stillwater test fixture',hullStyle:'stillwater'};
if(!real)BOATS.push(design);
function game(boat=design.id){
 const s=createGame();
 Object.assign(s,{x:1000,y:500,paused:false,heading:0,weatherOverride:'calm'});
 s.career.boat=boat;
 s.career.nextIncident=1e6;
 return s;
}
const simulate=(s,seconds)=>{for(let i=0;i<seconds;i++)step(s,1,()=>1);};
test('Stillwater holds at a recovered buoy during a full haul and burns more diesel than drifting',()=>{
 const s=game(),drifting=game();
 const pot={id:1,x:s.x,y:s.y+24,setAt:s.hour-6,legacyAbundance:1,drift:{originX:s.x-180,originY:s.y+24,bearing:2,found:true}};
 assert.match(togglePositionHold(s),/engaged/);
 assert.equal(holdingPosition(s).active,true);
 assert.ok(fuelEconomy(s,vesselStats(s),conditions(s)).rate>fuelEconomy(drifting,vesselStats(drifting),conditions(drifting)).rate);
 for(const boat of [s,drifting]){
  boat.pots=[structuredClone(pot)];
  handlePot(boat,1,{lineRandom:()=>1});
  assert.equal(boat.deckJob?.kind,'haul');
  simulate(boat,45);
  assert.equal(boat.pots.length,0);
 }
 assert.deepEqual([s.x,s.y,s.heading],[1000,500,0]);
 assert.ok(Math.hypot(drifting.x-s.x,drifting.y-s.y)>1);
 assert.ok(s.fuel<drifting.fuel);
});
test('staying stopped is required; command, engine and wave limits release without re-engaging',()=>{
 const s=game();
 s.desiredKnots=1;
 assert.match(togglePositionHold(s),/center the rudder/);
 s.desiredKnots=0;togglePositionHold(s);
 s.desiredKnots=2;step(s,1);
 assert.equal(holdingPosition(s).active,false);
 assert.ok(s.speed>0);
 s.desiredKnots=s.speed=0;togglePositionHold(s);
 setRudder(s,5);assert.equal(holdingPosition(s).active,false);
 setRudder(s,0);assert.equal(holdingPosition(s).active,false);
 togglePositionHold(s);
 s.weatherOverride=null;s.realWeather={value:{wind:30,waves:STATION_KEEPING_WAVE_LIMIT,rain:0,fog:0,front:1}};
 const prior=s.y;step(s,1);
 assert.ok(s.y>prior);
 assert.match(s.message,/sea too rough/);
 assert.equal(holdingPosition(s).active,false);
 s.weatherOverride='calm';step(s,1);
 assert.equal(holdingPosition(s).active,false);
 togglePositionHold(s);s.systemDamage={engine:{stage:'failed',wear:1}};step(s,1);
 assert.match(holdingPosition(s).blocked,/working propulsion/);
});
test('standard hulls, port, autopilot, and a restored save do not use station keeping',()=>{
 const standard=game('nordvind');
 assert.equal(holdingPosition(standard).active,false);
 assert.match(togglePositionHold(standard),/only fitted/);
 const s=game();
 s.moored={x:s.x,y:s.y,heading:s.heading};assert.match(togglePositionHold(s),/offshore/);
 s.moored=null;s.autopilot={x:1500,y:500};assert.match(togglePositionHold(s),/center the rudder/);
 s.autopilot=null;assert.match(togglePositionHold(s),/engaged/);
 const restored=restoreSeason(JSON.parse(seasonJSON(s)));
 assert.equal(restored.career.boat,s.career.boat);
 assert.equal(holdingPosition(restored).active,false);
});
