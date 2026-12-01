import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildVessel,buildDeckWash} from '../geometry.mjs';
import {hullWidthAt} from '../fenders.mjs';
import {hullWaterKind,insideHullWater} from '../deck-water.mjs';
import {exhaustOutlets,workLights} from '../deck-effects.mjs';
import {fishingHullProfile,FISHING_HULL_STYLES,LANDING_RAMP_HALF_WIDTH,LANDING_RAMP_HINGE} from '../vessel-profile.mjs';
import {rackPositions,potBounds} from '../vessel-style.mjs';

const designs=FISHING_HULL_STYLES.map((hullStyle,i)=>({
 id:`boat-${14+i}-1`,hullStyle,length:[40,45,46,37.2][i],beam:[13.8,12.6,13.6,11.6][i],
 name:`${hullStyle} 01`,pots:72,hauler:i===1?'starboard':'both',
 powertrain:'diesel',rampBow:i===3,bowDock:i===3,
}));
const cat=designs[0],barge=designs[1],island=designs[2],landing=designs[3];
const meshes=designs.map(design=>buildVessel(0,design));
function hasVertex(mesh,fn){for(let i=0;i<mesh.length;i+=11)if(fn(mesh[i],mesh[i+1],mesh[i+2],mesh[i+10]))return true;return false;}

test('the four distinct deck outlines share the rendered hull and ocean mask dimensions',()=>{
 assert.deepEqual(designs.map(hullWaterKind),[2,3,4,5]);
 assert.equal(hullWaterKind({rampBow:true}),1);
 assert.equal(insideHullWater([0,.18,0],cat),false,'open water physically traverses the catamaran tunnel');
 for(const z of [-2.18,2.18])assert(insideHullWater([0,.18,z],cat),'two separated demi-hulls');
 assert(insideHullWater([0,1.25,0],cat),'upper cross deck keeps water outside');
 assert(insideHullWater([0,.18,0],barge),'barge is one enclosed flat-bottomed hull');
 assert(hullWidthAt(12.2,barge)>2.8&&hullWidthAt(12.2,island)<1.5);
 assert(hullWidthAt(12.2,landing)>LANDING_RAMP_HALF_WIDTH);
});

test('each family builds a finite deck mesh and has firmly placed lamps and stack outlets',()=>{
 for(const [index,boat] of designs.entries()){
  const profile=fishingHullProfile(boat),mesh=meshes[index],wash=buildDeckWash(boat);
  assert(mesh.length>0&&wash.length>0);
  assert(!hasVertex(mesh,(x,y,z)=>![x,y,z].every(Number.isFinite)));
  assert(hasVertex(mesh,(x,y,z)=>x>12.199&&Math.abs(z)>.2&&y>1.6&&y<3.1),boat.name+' finished bow');
  assert(profile.camera.eye[0]<profile.cabin.aft&&profile.door.x>profile.cabin.aft);
  for(const l of workLights(boat))assert(hasVertex(mesh,(x,y,z,emit)=>emit>1.65&&Math.hypot(x-l.origin[0],y-l.origin[1],z-l.origin[2])<.032),boat.name+' attached lamp lens');
  for(const [x0,y0,z0] of exhaustOutlets(boat))assert(hasVertex(mesh,(x,y,z)=>Math.hypot(x-x0,y-y0,z-z0)<.032),boat.name+' finished exhaust');
 }
 assert(!hasVertex(meshes[0],(x,y,z)=>Math.abs(x)<4&&y<1.17&&y>-.8&&Math.abs(z)<.50),'catamaran centerline has no submerged skin');
 assert(fishingHullProfile(island).cabin.z-fishingHullProfile(island).cabin.halfWidth>1,'island must leave the entire center freight lane open');
 assert(hasVertex(meshes[3],(x,y,z)=>x>=LANDING_RAMP_HINGE[0]&&y>2.65&&Math.abs(z)<LANDING_RAMP_HALF_WIDTH),'the closed landing ramp spans the visible bow opening');
});

test('new hull racks hold the maximum inventory without blocking aft work or landing ramp approach',()=>{
 for(const boat of designs){
  const pots=rackPositions(200,boat);
  assert.equal(pots.length,200);
  assert(pots.footprints.length>=20,boat.name+' distributes heavy loads');
  for(const pot of pots){
   const b=potBounds(pot),width=Math.min(hullWidthAt(b.min[0],boat),hullWidthAt(b.max[0],boat));
   assert(Math.max(-b.min[2],b.max[2])<width,boat.name);
   assert(b.max[0]<-3.8||b.min[0]>0,boat.name+' keeps working aisle clear');
   if(boat===landing&&b.min[0]>0)assert(b.min[0]>4.5&&b.max[0]<8.5&&Math.abs(pot.z)>2,'leave open space for boat approach and ramp');
  }
 }
});
