import {test} from 'node:test';import assert from 'node:assert/strict';import {createChartView,chartPoint,chartWorld,panChart,zoomChart} from '../chart.mjs';
test('cursor anchored zoom preserves the world point beneath the mouse',()=>{const v=createChartView(850,-650),before=chartWorld(v,210,70,280,230);zoomChart(v,2,210,70,280,230);const after=chartWorld(v,210,70,280,230);assert(Math.hypot(before.x-after.x,before.y-after.y)<1e-8);const p=chartPoint(v,after.x,after.y,280,230);assert(Math.abs(p.x-210)<1e-8);});
test('dragging pans map in screen direction and zoom stays bounded',()=>{const v=createChartView();panChart(v,64,-32);assert.equal(v.x,-1000);assert.equal(v.y,500);zoomChart(v,1e8,140,115,280,230);assert.equal(v.scale,1.2);zoomChart(v,1e-10,140,115,280,230);assert.equal(v.scale,.000045);});

test('centering follows a moving vessel until the chart is manually panned',async()=>{const {followVessel,updateChartFollow}=await import('../chart.mjs'),v=createChartView(),boat={x:20,y:30};followVessel(v,boat);boat.x=150;boat.y=-70;updateChartFollow(v,boat);assert.equal(v.x,150);assert.equal(v.y,-70);panChart(v,10,0);const x=v.x;boat.x=200;updateChartFollow(v,boat);assert.equal(v.x,x);assert.equal(v.follow,false);});

test('remaining chart markers drop reached stops but keep later stops and hide navigation bends',async()=>{
 const {remainingWaypoints}=await import('../chart.mjs');
 const a={x:100,y:10},b={x:300,y:10},route=[{x:60,y:40},{...a,chartWaypoint:true},{x:200,y:40},{...b,chartWaypoint:true}];
 const ap={...b,route,waypoints:[a,b],index:0};
 assert.deepEqual(remainingWaypoints(ap).map(p=>[p.x,p.y]),[[100,10],[300,10]]);
 ap.index=2;
 assert.deepEqual(remainingWaypoints(ap).map(p=>[p.x,p.y]),[[300,10]]);
 ap.route=[{...a,pickupId:1},{...b,pickupId:2}];ap.index=1;
 assert.deepEqual(remainingWaypoints(ap),[{...b,pickupId:2}]);
 assert.deepEqual(remainingWaypoints(null),[]);
});

test('sonar remains visible at full zoom-out but uses true scale when zoomed in',async()=>{
 const {drawSonarRange}=await import('../chart.mjs'),rings=[],labels=[];
 const ctx={canvas:{width:420},save(){},restore(){},beginPath(){},setLineDash(){},stroke(){},strokeText(){},measureText:()=>({width:42}),
  arc:(x,y,r)=>rings.push([x,y,r]),fillText:t=>labels.push(t)};
 const boat={x:210,y:100};
 drawSonarRange(ctx,boat,0,.000045,1.5);
 assert.equal(rings.length,0);
 drawSonarRange(ctx,boat,90,.000045,1.5);
 assert.deepEqual(rings,[[210,100,16.5]]);
 assert.deepEqual(labels,['90 m']);
 drawSonarRange(ctx,boat,540,.064,1.5);
 assert.deepEqual(rings.at(-1),[210,100,540*.064]);
 assert.deepEqual(labels,['90 m']);
});
