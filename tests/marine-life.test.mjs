import test from 'node:test';
import assert from 'node:assert/strict';
import {createMarineLife, whalePose} from '../marine-life.mjs';
import {BERTHS, PORT_QUAYS} from '../harbor.mjs';
import {clearWater, geoToWorld} from '../world.mjs';

const see = (watch, boat, time, waves=1) => watch(boat,{waves},time);
const offshore = {...geoToWorld(-166.42,54.01),heading:0};
const fixed = () => .1;

test('otters drift in water beside every Dutch Harbor berth, then disappear', () => {
 for(const berth of BERTHS){
  const watch=createMarineLife(fixed);
  assert.equal(see(watch,berth,0),null);
  for(let t=34;t<54;t++){
   const encounter=see(watch,berth,t);
   assert.equal(encounter?.kind,'otter');
   for(const otter of encounter.animals){
    assert.ok(clearWater(otter.x,otter.y,1.5));
    assert.ok(Math.hypot(otter.x-berth.x,otter.y-berth.y)<42);
   }
  }
  assert.equal(see(watch,berth,60),null);
 }
});

test('humpback travels through open water and does not spawn at St Matthew quay or in heavy weather', () => {
 const watch=createMarineLife(fixed);
 assert.equal(see(watch,offshore,0),null);
 const first=see(watch,offshore,34);
 assert.equal(first?.kind,'whale');
 const next=see(watch,offshore,42);
 assert.ok(Math.hypot(next.x-first.x,next.y-first.y)>10);
 assert.ok(clearWater(next.x,next.y,20));
 assert.equal(see(watch,offshore,52),null);
 assert.equal(see(watch,offshore,53),null);
 for(const [boat,waves] of [[{...PORT_QUAYS[1]},1],[offshore,6]]){
  const nearby=createMarineLife(fixed);
  see(nearby,boat,0,waves);
  assert.equal(see(nearby,boat,34,waves),null);
 }
});

test('whale blows before arching and raises its flukes only on the final dive', () => {
 assert.ok(whalePose(.7).blow>0);
 assert.equal(whalePose(.7).fluke,0);
 assert.ok(whalePose(5).rise>whalePose(0).rise);
 assert.equal(whalePose(5).blow,0);
 assert.ok(whalePose(10).fluke>.7);
 assert.equal(whalePose(14).fluke,0);
 assert.ok(whalePose(14).rise< -2);
});
