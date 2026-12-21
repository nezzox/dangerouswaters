import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step,beginTow} from '../simulation.mjs';
import {startWaypointTravel,advanceWaypointTravel} from '../time-to-waypoint.mjs';
import {seaIceNear} from '../sea-ice.mjs';
import {geoToWorld} from '../world.mjs';
import {seasonJSON,restoreSeason} from '../saves.mjs';
import {buildSeaIce} from '../sea-ice-mesh.mjs';
const hour=600;
const floe=seaIceNear({...geoToWorld(-174,59.4),hour,radius:420})[0];
function approachAt(hull=100){
 const s=createGame();
 Object.assign(s,{x:floe.x-44,y:floe.y,heading:0,paused:false,hour,iceWorldHour:hour,speed:5.4,desiredKnots:14,throttle:1,weatherOverride:'calm',hull,money:1e6});
 return s;
}
test('driving into visible drift ice damages the hull and does not repeat when resting',()=>{
 const s=approachAt();
 for(let i=0;i<150&&s.hull===100;i++)step(s,.05,()=>.999);
 assert.ok(s.hull<100&&s.hull>0);
 assert.equal(s.desiredKnots,0);
 assert.match(s.message,/Drift ice struck/);
 const damage=s.hull;
 for(let i=0;i<40;i++)step(s,.05,()=>.999);
 assert.equal(s.hull,damage);
});
test('drift ice impact can disable without sinking and retains standard tow',()=>{
 const s=approachAt(3);
 for(let i=0;i<150&&!s.paused;i++)step(s,.05,()=>.999);
 assert.equal(s.hull,0);
 assert.match(s.message,/Request a tow/);
 s.tow={phase:'planning'};
 assert.equal(beginTow(s,[{x:s.x-100,y:s.y}]),true);
 assert.ok(s.tow);
});
test('skipping is blocked by ice before taking fuel or teleporting; the same route works in summer',()=>{
 const s=approachAt(),end={x:floe.x+48,y:floe.y,chartWaypoint:true};
 const before={x:s.x,fuel:s.fuel};
 s.autopilot={...end,route:[end],index:0};
 assert.equal(advanceWaypointTravel(s,startWaypointTravel(s)).reason,'ice');
 assert.deepEqual({x:s.x,fuel:s.fuel},before);
 s.iceWorldHour=24*180;
 s.autopilot={...end,route:[end],index:0};
 assert.equal(advanceWaypointTravel(s,startWaypointTravel(s)).reason,'arrived');
 assert.equal(s.x,end.x);
});
test('network clock is not saved and new solo load regenerates from saved game hour',()=>{
 const s=approachAt();
 s.iceWorldHour=775;
 const raw=JSON.parse(seasonJSON(s)), restored=restoreSeason(raw);
 assert.equal(raw.iceWorldHour,undefined);
 assert.ok(restored);
 assert.deepEqual(seaIceNear({...restored,radius:500}),seaIceNear({...s,radius:500}));
});
test('procedural ice mesh is finite, faceted and fits its collision radius',()=>{
 const data=buildSeaIce(floe.shape,floe.thickness,floe.variant);
 assert.ok(data.length>600);
 let up=0;
 for(let i=0;i<data.length;i+=11){
  assert.ok(data.subarray(i,i+11).every(Number.isFinite));
  assert.ok(Math.hypot(data[i],data[i+2])<=floe.radius+.00001);
  if(data[i+4]>.8)up++;
 }
 assert.ok(up>30);
});
