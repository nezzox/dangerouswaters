import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CRAWLER_RANGE,CRAWLER_SPEED,startCrawler,tickCrawler,readCrawler} from '../crawler-pots.mjs';
import {crabAbundance,crabGroundAt,crabHotspots,groundsAt} from '../fishing-grounds.mjs';
import {clearWater,geoToWorld} from '../world.mjs';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const startNearCore=(hour,groundId=0)=>{
 const ground=groundsAt(hour)[groundId],core=crabHotspots(ground,hour)[0];
 const a=.9+groundId*.7+hour*.013;
 return {x:core.x+1050*Math.cos(a),y:core.y+1050*Math.sin(a),id:1};
};

test('crawler seeks a near-peak reachable patch in its original ground, deterministically',()=>{
 for(const [hour,zone] of [[0,0],[24,3],[72,10],[180,20],[360,35],[720,55],[1440,76]]){
  const origin=startNearCore(hour,zone),pot={...origin};
  assert.equal(crabGroundAt(pot,hour)?.id,zone);
  assert(startCrawler(pot,hour),`expected crawl at ground ${zone}, hour ${hour}`);
  const {target}=pot.crawler;
  assert.equal(crabGroundAt(target,hour)?.id,zone);
  assert(dist(origin,target)<=CRAWLER_RANGE);
  assert(crabAbundance(target.x,target.y,hour)>crabAbundance(origin.x,origin.y,hour));
  assert.deepEqual({x:pot.x,y:pot.y}, {x:origin.x,y:origin.y},'deploy must not teleport');
  const rerun={...origin};assert(startCrawler(rerun,hour));assert.deepEqual(rerun.crawler,pot.crawler);
  for(let i=0;i<60;i++){
   tickCrawler(pot,4);
   assert.equal(crabGroundAt(pot,hour)?.id,zone);
   assert(clearWater(pot.x,pot.y,12));
  }
 }
});

test('travels at bounded speed, holds when paused and has one arrival signal across a save',()=>{
 const hour=24,pot=startNearCore(hour);
 assert(startCrawler(pot,hour));
 const {from,target}=pot.crawler;
 const before={...pot};
 assert.equal(tickCrawler(pot,0),false);
 assert.equal(tickCrawler(pot,-2),false);
 assert.equal(tickCrawler(pot,Infinity),false);
 assert.deepEqual(pot,before);
 assert.equal(tickCrawler(pot,15),false);
 assert(Math.abs(dist(from,pot)-CRAWLER_SPEED*15)<1e-8);
 assert.equal(startCrawler(pot,hour),false,'does not retarget mid-search');
 const saved=JSON.parse(JSON.stringify(pot));
 saved.crawler=readCrawler(saved.crawler,saved);
 assert.deepEqual(saved,pot);
 const times=Math.ceil(dist(saved,target)/CRAWLER_SPEED);
 assert.equal(tickCrawler(saved,times),true);
 assert.equal(saved.crawler,undefined);
 assert.deepEqual({x:saved.x,y:saved.y},target);
 assert.equal(tickCrawler(saved,2),false);
});

test('cannot move a special, linked, lost buoy, off-zone or already rich pot',()=>{
 const hour=0,pot=startNearCore(hour);
 for(const flags of [{longwake:3},{volkov:true},{secretCrab:'rich'},{drift:{found:false}}]){
  const tagged={...pot,...flags};assert.equal(startCrawler(tagged,hour),false);assert.equal(tagged.crawler,undefined);
 }
 const core=crabHotspots(groundsAt(hour)[0],hour)[0];
 assert.equal(startCrawler({...core},hour),false,'no credible improvement at the richest core');
 const dry=geoToWorld(-166.5309088,53.9143067);
 assert.equal(startCrawler(dry,hour),false);
 let outside={x:-3e6,y:1e6};
 assert.equal(startCrawler(outside,hour),false);
});

test('import validation rejects wrong positions, unbounded routes and cross-zone targets',()=>{
 const hour=24,pot=startNearCore(hour);
 assert(startCrawler(pot,hour));
 const raw=pot.crawler;
 assert(readCrawler(raw,pot));
 assert.equal(readCrawler({...raw,target:{x:raw.from.x+CRAWLER_RANGE*2,y:raw.from.y}},pot),null);
 assert.equal(readCrawler(raw,{...pot,y:pot.y+20}),null);
 assert.equal(readCrawler({...raw,hour:Infinity},pot),null);
 assert.equal(readCrawler({...raw,zone:raw.zone+1},pot),null);
 const from={x:175042.8977477619,y:-406494.2525797191};
 const target={x:175370.81625234714,y:-405937.6551257541};
 assert(dist(from,target)<CRAWLER_RANGE);
 assert.equal(crabGroundAt(from,0)?.id,28);assert.equal(crabGroundAt(target,0)?.id,29);
 assert.equal(readCrawler({from,target,hour:0,zone:28},from),null);
});
