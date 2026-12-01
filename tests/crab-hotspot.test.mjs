import {test} from 'node:test';import assert from 'node:assert/strict';import {groundsAt,crabHotspot,crabAbundance} from '../fishing-grounds.mjs';import {clearWater} from '../world.mjs';
test('rank V reveals varied off-center crab cores that match actual habitat and remain inside the broad grounds',()=>{const bearings=new Set();for(const hour of [0,24,72,180,360])for(const g of groundsAt(hour)){assert.equal(crabHotspot(g,4,hour),null);const core=crabHotspot(g,5,hour),dx=core.x-g.x,dy=core.y-g.y,c=Math.cos(g.angle),s=Math.sin(g.angle),radius=Math.hypot((dx*c+dy*s)/g.rx,(-dx*s+dy*c)/g.ry);assert(radius>.15,'the broad center must not reveal the best spot');assert(radius+.3<1,'core must fit inside its broad ellipse');assert(clearWater(core.x,core.y,100));assert(crabAbundance(core.x,core.y,hour)>crabAbundance(g.x,g.y,hour));assert.deepEqual(crabHotspot(g,5,hour),core);bearings.add(Math.floor((Math.atan2(dy,dx)+Math.PI)/(Math.PI/4)));}assert(bearings.size>=6,'offsets must not all use the same direction');});
test('off-center cores migrate smoothly along the water-only ground routes',()=>{let previous=groundsAt(0).map(g=>crabHotspot(g,5,0));for(let hour=1;hour<=360;hour++){const now=groundsAt(hour).map(g=>crabHotspot(g,5,hour));for(let i=0;i<now.length;i++){assert(clearWater(now[i].x,now[i].y,100));assert(Math.hypot(now[i].x-previous[i].x,now[i].y-previous[i].y)<38);}previous=now;}});

test('each zone has one to three deterministic seabed hotspots that slowly move inside the zone',async()=>{
 const {crabHotspots,crabGroundAt}=await import('../fishing-grounds.mjs');
 const counts=new Set(),crosses=new Set();
 for(const hour of [12,57,195,245,485,725]){
  const grounds=groundsAt(hour),nearby=groundsAt(hour+1);
  for(const g of grounds){
   const spots=crabHotspots(g,hour);
   assert.deepEqual(spots,crabHotspots(g,hour));
   assert.deepEqual(spots[0],crabHotspot(g,5,hour));
   assert.equal(spots.length,crabHotspots(nearby[g.id],hour+1).length);
   counts.add(spots.length);
   for(const [i,p] of spots.entries()){
    assert(clearWater(p.x,p.y,100));
    assert(Math.hypot(p.x-g.x,p.y-g.y)<g.rx*.7);
    assert(crabGroundAt(p,hour));
    assert(crabAbundance(p.x,p.y,hour)>=p.potential-1e-8);
    const q=crabHotspots(nearby[g.id],hour+1)[i];
    assert(Math.hypot(p.x-q.x,p.y-q.y)<39);
   }
   if(spots.length!==crabHotspots(g,hour,99).length)crosses.add(g.id);
  }
 }
 assert.deepEqual([...counts].sort(),[1,2,3]);
 assert(crosses.size>=30);
});
