import {test} from 'node:test';
import assert from 'node:assert/strict';
import {clearWater, geoToWorld, inWorld, isLand, WORLD_VERSION, PLACES} from '../world.mjs';
import {createChartView, panChart} from '../chart.mjs';
import {groundHeight, buildGeography} from '../geography-mesh.mjs';
import {groundsAt, crabHotspots, salmonAbundance} from '../fishing-grounds.mjs';
import {LEGACY_GROUND_COUNT} from '../crab-ground-data.mjs';
import {planSeaRoute, seaLane} from '../navigation.mjs';

test('the Gulf is playable without changing the existing world coordinate or save version',()=>{
 const kodiak=geoToWorld(-153.7,57.4), gulf=geoToWorld(-145.7,56.9), east=geoToWorld(-134.9,55);
 assert.deepEqual(geoToWorld(-166.524,53.9034),{x:0,y:0});
 assert.equal(WORLD_VERSION,2);
 assert(inWorld(kodiak.x,kodiak.y)&&isLand(kodiak.x,kodiak.y));
 assert(inWorld(gulf.x,gulf.y)&&clearWater(gulf.x,gulf.y,2000));
 assert(!inWorld(east.x,east.y));
 assert(PLACES.some(p=>p.name==='Gulf of Alaska'));
 const view=createChartView();
 panChart(view,-1e8,0);
 assert(view.x>gulf.x);
});

test('the former eastern cutoff does not leave a water barrier or broken coastal terrain',()=>{
 const a=geoToWorld(-155.1,54.4), b=geoToWorld(-154.9,54.4);
 assert(seaLane(a,b));
 assert.deepEqual(planSeaRoute(a,b),[b]);
 const land=geoToWorld(-153.75,57.47);
 assert.equal(planSeaRoute(b,land),null);
 assert(groundHeight(land.x,land.y)>10);
 const vertices=buildGeography(land.x,land.y,2200,true);
 assert(vertices.length>0&&vertices.every(Number.isFinite));
});

test('new Gulf fishing grounds keep the legacy indexes and cycle offshore in navigable water',()=>{
 assert.equal(LEGACY_GROUND_COUNT,69);
 const gulf=groundsAt(0).slice(LEGACY_GROUND_COUNT);
 assert.equal(gulf.length,10);
 assert.deepEqual(new Set(gulf.map(g=>g.region)),new Set(['kodiak','barren','pws']));
 for(const hour of [0,20,36,180,359]){
  for(const g of groundsAt(hour).slice(LEGACY_GROUND_COUNT)){
   assert(inWorld(g.x,g.y)&&clearWater(g.x,g.y,150));
   for(const core of crabHotspots(g,hour))assert(clearWater(core.x,core.y,50));
   assert(salmonAbundance(g.x,g.y,hour)>.15);
  }
 }
});

test('long passages work both ways between Dutch Harbor, the Gulf shelf and the Old Harbor approach',()=>{
 const dutch={x:180,y:100};
 for(const target of [geoToWorld(-153.3055,57.1978),geoToWorld(-144.97,59.18)]){
  for(const [a,b] of [[dutch,target],[target,dutch]]){
   const route=planSeaRoute(a,b,false,{remaining:1200000});
   assert(route?.length);
   let from=a;
   for(const to of route){assert(seaLane(from,to));from=to;}
   assert.deepEqual(from,b);
  }
 }
});
