import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BOATS} from '../catalog.mjs';
import {buildVessel} from "../geometry.mjs";
import {createGame} from '../simulation.mjs';
import {vesselStats} from '../career.mjs';
import {PORT_QUAYS,quayPoint,chooseBerth,buildDockRoute,buildCastOffRoute,dockRouteDuration,dockingPose,vesselIntersectsHarbor,restoreBerth,canonicalBerth} from '../harbor.mjs';
import {crewCabin,canStand,routeOnDeck} from '../deck-layout.mjs';
import {crewStations} from '../crew-stations.mjs';
import {rackPositions} from '../vessel-style.mjs';
import {OFFSHORE_HULL_STYLES,fishingHullProfile,FULL_CIRCLE_CABIN_OUTLINE,waterOpening} from '../vessel-profile.mjs';
import {insideHullWater,hullWaterKind} from '../deck-water.mjs';
import {tickStormSystems} from '../storm-systems.mjs';

const boats=BOATS.filter(b=>b.offshore);
test('all offshore hulls fit the complete inventory and each crew station accessible at full load',()=>{
 assert.equal(boats.length,64);
 assert.deepEqual([...new Set(boats.map(hullWaterKind))],[6,7,8,9,10,11,12,13,14,15]);
 for(const style of OFFSHORE_HULL_STYLES)assert.equal(boats.filter(b=>b.hullStyle===style).length,['skybridge','nightglass','longwake','splitbow'].includes(style)?1:10,style);
 for(const b of boats){
  const count=b.pots?b.pots+32:0,cabin=crewCabin(b);
  assert.equal(rackPositions(count,b).length,count,b.name);
  assert(fishingHullProfile(b).camera.eye.every(Number.isFinite));
  if(!b.pots)continue;
  for(const side of b.hauler==='both'||b.hauler==='rotary'?[-1,1]:[1]){
   for(const {target} of crewStations(b,{side,kind:'haul'})){
    assert(canStand(...target,count,false,b),b.name+' '+target.join('/'));
    assert(routeOnDeck([cabin.insideX,cabin.z],target,count,[],true,b).length,b.name+' '+target.join('/'));
   }
  }
 }
});
test('all offshore hull sizes reach and leave both quays with a neighboring occupied berth',()=>{
 for(const b of boats)for(const q of PORT_QUAYS){
  const start={...quayPoint(0,-110,q),heading:q.heading,boat:b.id},neighbor=chooseBerth({...start,boat:'boat-16-10'});
  const berth=chooseBerth(start,[{...neighbor,boat:'boat-16-10',berth:neighbor}]);
  assert(berth,b.name);
  assert.deepEqual(restoreBerth(canonicalBerth(berth,b.id),b.id),berth,b.name);
  for(const route of [buildDockRoute(start,berth),buildCastOffRoute({...start,...berth,moored:berth})]){
   assert(route.length,b.name);
   for(let t=0;t<=dockRouteDuration(route);t+=1)assert(!vesselIntersectsHarbor({...start,...dockingPose(route,t)}),b.name);
  }
 }
});
test('the working well and the bow and stern openings expose sea, not the hull water mask',()=>{
 for(const b of boats.filter(waterOpening)){
  const [a,c,z]=waterOpening(b);
  for(const y of [-.9,.25,1.25])for(const x of [a+.01,(a+c)/2,c-.01]){
   assert(!insideHullWater([x,y,0],b),b.name);
   assert(insideHullWater([x,y,z+(b.hauler==='bow'?.045:.30)],b),b.name);
  }
 }
});
test('Stormbreaker delays machinery strain, not propulsion strain, and burns more diesel',()=>{
 const s=createGame();s.career.boat='boat-18-1';const stats=vesselStats(s);
 const normal={...stats,hullStyle:'ironline'},weather={waves:7};
 assert(stats.fuelUse>1.2);
 const a={},b={},loads={crane:1,winch:1,engine:1};
 tickStormSystems(a,1,weather,stats,false,loads);tickStormSystems(b,1,weather,normal,false,loads);
 assert(a.systemDamage.engine.wear>0);
 assert.equal(a.systemDamage.engine.wear,b.systemDamage.engine.wear);
 assert(!a.systemDamage.crane&&!a.systemDamage.winch&&b.systemDamage.crane.wear>0);
 tickStormSystems(a,1,{waves:9},stats,false,loads);
 assert(a.systemDamage.crane.wear>0&&a.systemDamage.winch.wear>0);
});

test('Full Circle nameplates sit flush on both aft side panels of every wheelhouse',()=>{
 const [[ax,az],[bx,bz]]=FULL_CIRCLE_CABIN_OUTLINE.slice(-2).reverse();
 const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz);
 for(const boat of boats.filter(b=>b.hullStyle==='fullcircle')){
  const mesh=buildVessel(0,boat),counts=[0,0],{sill}=fishingHullProfile(boat).cabin;
  for(let i=0;i<mesh.length;i+=11){
   const [x,y,z]=mesh.subarray(i,i+3);
   if(y<sill-.55||y>sill-.12||x<5||Math.abs(z)<2.8||
      Math.abs(mesh[i+6]-.045)>1e-5||Math.abs(mesh[i+9]-.63)>1e-5)continue;
   const along=((x-ax)*dx+(Math.abs(z)-az)*dz)/length;
   const gap=(-(x-ax)*dz+(Math.abs(z)-az)*dx)/length;
   assert(along>.09&&along<length-.09,`${boat.name}: nameplate overhangs its panel`);
   assert(gap>.008&&gap<.035,`${boat.name}: nameplate sits ${gap} from the panel`);
   assert(Math.sign(mesh[i+5])===Math.sign(z),`${boat.name}: nameplate faces inward`);
   counts[Number(z>0)]++;
  }
  assert(counts.every(n=>n>=6),boat.name+' must have a face on each side');
 }
});
