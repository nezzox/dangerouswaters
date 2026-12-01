import test from 'node:test';
import assert from 'node:assert/strict';
import {clearWater,inWorld} from '../world.mjs';
import {crabAbundance,crabHotspot,groundsAt} from '../fishing-grounds.mjs';
import {FLEET_SOUNDER_RADIUS,scanSounderTargets,readSounderPlan} from '../fleet-sounder.mjs';

test('the fleet sounder can rank separated open-water targets by real crab abundance within a ten kilometre circuit',()=>{
 const hour=44,core=crabHotspot(groundsAt(hour)[0],5,hour),center={x:core.x+900,y:core.y};
 const points=scanSounderTargets(center,hour,8);
 assert.equal(points.length,8);
 assert.deepEqual(points,scanSounderTargets(center,hour,8));
 assert.deepEqual(scanSounderTargets(center,hour,2),points.slice(0,2));
 assert.deepEqual(scanSounderTargets(center,hour,0),[]);
 assert.deepEqual(scanSounderTargets(center,hour,8,()=>false),[]);
 assert(points.some(p=>Math.hypot(p.x-center.x,p.y-center.y)>318));
 assert(Math.abs(2*Math.PI*FLEET_SOUNDER_RADIUS-10000)<25);
 for(const [i,p] of points.entries()){
  assert(Math.hypot(p.x-center.x,p.y-center.y)<=FLEET_SOUNDER_RADIUS);
  assert(inWorld(p.x,p.y)&&clearWater(p.x,p.y,45));
  assert.equal(p.score,crabAbundance(p.x,p.y,hour));
  if(i)assert(p.score<=points[i-1].score);
  for(const other of points.slice(0,i))assert(Math.hypot(p.x-other.x,p.y-other.y)>=80);
 }
 assert.deepEqual(scanSounderTargets({x:Infinity,y:0},hour,8),[]);
});
test('invalid or implausible sounder targets do not restore',()=>{
 const hour=44,core=crabHotspot(groundsAt(hour)[0],5,hour),origin={x:core.x+200,y:core.y},points=scanSounderTargets(origin,hour,8);
 assert.equal(points.length,8);
 const report={origin,points,hour};
 assert.deepEqual(readSounderPlan(report),report);
 assert.deepEqual(readSounderPlan({...report,points:[{x:core.x+1e6,y:core.y,score:1},...points]}),report);
 assert.equal(readSounderPlan({...report,hour:NaN}),null);
});
test('Auto Set Spacing limits the AI sounder plan to promising targets that fit',()=>{
 const hour=44,core=crabHotspot(groundsAt(hour)[0],5,hour);
 const origin={x:core.x+180,y:core.y+120};
 const withinArea=p=>Math.hypot(p.x-origin.x,p.y-origin.y)<=210;
 const surveys=[80,160,220].map(spacing=>{
  const points=scanSounderTargets(origin,hour,52,withinArea,spacing);
  for(const [i,p] of points.entries()){
   assert(withinArea(p));
   assert(p.score>=.16&&p.score>=points[0].score*.72);
   for(const other of points.slice(0,i))assert(Math.hypot(p.x-other.x,p.y-other.y)>=spacing);
  }
  return points;
 });
 assert(surveys[0].length>surveys[1].length);
 assert(surveys[1].length>surveys[2].length);
 assert(surveys[2].length>0&&surveys[2].length<52);
 assert.deepEqual(readSounderPlan({origin,hour,points:surveys[0]}).points,surveys[0]);
});

test('captains fit their survey to the installed sonar grade',()=>{
 const hour=44,core=crabHotspot(groundsAt(hour)[0],5,hour),origin={x:core.x+1400,y:core.y};
 const far=p=>Math.hypot(p.x-origin.x,p.y-origin.y)>1142;
 assert.deepEqual(scanSounderTargets(origin,hour,8,far,80,1),[]);
 assert(scanSounderTargets(origin,hour,8,far,80,5).length>0);
});
