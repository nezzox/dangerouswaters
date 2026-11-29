import {test} from 'node:test';import assert from 'node:assert/strict';import {createGame,setAutopilot,step} from '../simulation.mjs';import {geoToWorld} from '../world.mjs';
const boat=()=>{const s=createGame();Object.assign(s,{x:-32000,y:-44000,heading:0,paused:false,weatherOverride:'calm'});return s;};
test('shift append plans from the last waypoint and preserves the queued route',()=>{const s=boat();assert(setAutopilot(s,-31800,-44000));const route=structuredClone(s.autopilot.route);assert(setAutopilot(s,-31800,-43800,true));assert.equal(s.autopilot.waypoints.length,2);assert.deepEqual(s.autopilot.route.slice(0,route.length),route);assert.deepEqual({x:s.autopilot.x,y:s.autopilot.y},{x:-31800,y:-43800});});
test('normal selection replaces the route and an invalid append leaves it intact',()=>{const s=boat();setAutopilot(s,-31800,-44000);setAutopilot(s,-31800,-43800,true);const before=JSON.stringify(s.autopilot),land=geoToWorld(-166.5309088,53.9143067);assert(!setAutopilot(s,land.x,land.y,true));assert.equal(JSON.stringify(s.autopilot),before);assert(setAutopilot(s,-31900,-44100));assert.equal(s.autopilot.waypoints.length,1);});
test('autopilot sails through intermediate waypoints and stops only at the final destination',()=>{const s=boat();setAutopilot(s,-31800,-44000);setAutopilot(s,-31800,-43800,true);setAutopilot(s,-31600,-43800,true);let turned=false,first=false,second=false;for(let i=0;i<4500&&s.autopilot;i++){step(s,.1);turned||=s.y> -43900;first||=Math.hypot(s.x+31800,s.y+44000)<25;second||=Math.hypot(s.x+31800,s.y+43800)<25;}assert(turned&&first&&second);assert.equal(s.autopilot,null);assert(Math.hypot(s.x+31600,s.y+43800)<18);assert.equal(s.desiredKnots,0);});
test('remaining markers follow the simulation and skip in actual route order',async()=>{
 const {remainingWaypoints}=await import('../chart.mjs');
 const {startWaypointTravel,advanceWaypointTravel}=await import('../time-to-waypoint.mjs');
 const s=boat(),a={x:-31800,y:-44000},b={x:-31800,y:-43800};
 assert(setAutopilot(s,a.x,a.y));assert(setAutopilot(s,b.x,b.y,true));assert(setAutopilot(s,a.x,a.y,true));
 const markerPositions=()=>remainingWaypoints(s.autopilot).map(({x,y})=>({x,y}));
 assert.deepEqual(markerPositions(),[a,b,a]);
 s.autopilot.index=s.autopilot.route.findIndex(n=>n.chartWaypoint);Object.assign(s,a);step(s,.1);
 assert.deepEqual(markerPositions(),[b,a]);
 const travel=startWaypointTravel(s);assert.equal(travel.waypoint.y,b.y);
 assert.equal(advanceWaypointTravel(s,travel).reason,'arrived');
 assert.deepEqual(markerPositions(),[a]);
});
