import test from 'node:test';
import assert from 'node:assert/strict';
import {cargoHatchPosition,cargoHatchAperture,cargoUnloadHatch} from '../cargo-hatch.mjs';
import {buildDeckEquipment,buildVisualVessel} from '../geometry.mjs';
import {deckWorkPose,towedNetPose} from '../deck-work.mjs';
import {BOATS,STARTER} from '../catalog.mjs';
import {deckSign} from '../vessel-profile.mjs';
import {hullWidthAt} from '../fenders.mjs';

const bounds=(mesh,axis)=>{
 let low=Infinity,high=-Infinity;
 for(let i=axis;i<mesh.length;i+=11){low=Math.min(low,mesh[i]);high=Math.max(high,mesh[i]);}
 return [low,high];
};
test('real hatch mesh slides under the deck and clears the opening, including mirrored hulls',()=>{
 const leaf=buildDeckEquipment().lid, [x0,x1]=bounds(leaf,0),[y0,y1]=bounds(leaf,1),[z0,z1]=bounds(leaf,2);
 for(const boat of [STARTER,...BOATS]){
  const aperture=cargoHatchAperture(boat),closed=cargoHatchPosition(boat,0),open=cargoHatchPosition(boat,1);
  const xMin=Math.min((closed[0]+x0)*deckSign(boat),(closed[0]+x1)*deckSign(boat)),xMax=Math.max((closed[0]+x0)*deckSign(boat),(closed[0]+x1)*deckSign(boat));
  assert.ok(xMin<aperture.minX && xMax>aperture.maxX,boat.id+' covers deck cut');
  assert.ok(closed[2]+z0<aperture.minZ && closed[2]+z1>aperture.maxZ,boat.id+' closes opening');
  assert.ok(open[2]+z0>aperture.maxZ && open[2]+z1<Math.min(hullWidthAt(xMin,boat),hullWidthAt(xMax,boat)),boat.id+' hides inside hull');
  for(let i=0;i<=20;i++){
   const p=cargoHatchPosition(boat,i/20);
   assert.equal(p[0],closed[0]);assert.equal(p[1],closed[1]);
   assert.ok(p[1]+y1<aperture.deckY && p[1]+y0>aperture.deckY-.19,boat.id);
  }
  const mesh=buildVisualVessel(0,boat),samples=[-.78,0,.78].flatMap(dx=>[-.78,0,.78].map(dz=>[(aperture.minX+aperture.maxX)/2+dx,(aperture.minZ+aperture.maxZ)/2+dz]));
  // Check the actual static deck triangles, not just the drawing coordinates.
  for(let i=0;i<mesh.length;i+=33){
   if([1,12,23].some(j=>Math.abs(mesh[i+j]-aperture.deckY)>1e-5))continue;
   const ax=mesh[i],az=mesh[i+2],bx=mesh[i+11]-ax,bz=mesh[i+13]-az,cx=mesh[i+22]-ax,cz=mesh[i+24]-az,det=bx*cz-bz*cx;
   if(Math.abs(det)<1e-6)continue;
   for(const [x,z] of samples){
    const u=((x-ax)*cz-(z-az)*cx)/det,v=(bx*(z-az)-bz*(x-ax))/det;
    assert.ok(!(u>=0&&v>=0&&u+v<=1),boat.id+' opening obstructed by static deck');
   }
  }
 }
});
test('hatch fully clears before the crab or salmon spill and closes by the end of the job',()=>{
 for(let i=0;i<=100;i++){
  const p=i/100,crab=deckWorkPose({kind:'haul',elapsed:p*22,duration:22,catchKg:40});
  const salmon=towedNetPose({deckJob:{kind:'netHaul',towed:true,elapsed:p*22,duration:22,catchKg:200},nets:[{towKg:200}]});
  if(crab.crabs)assert.equal(crab.hatch,1);
  if(p>.62&&p<.87)assert.equal(salmon.hatch,1);
  if(i===0||i===100){assert.equal(crab.hatch,0);assert.equal(salmon.hatch,0);}
 }
 assert.equal(deckWorkPose({kind:'deploy',elapsed:9,duration:22}).hatch,0);
 const unload=elapsed=>cargoUnloadHatch({kind:'unload',elapsed,approach:10,duration:26});
 assert.equal(unload(9),0);assert.equal(unload(10),0);assert.equal(unload(16),1);assert.equal(unload(26),0);
 assert.equal(cargoUnloadHatch({kind:'unload',elapsed:15,approach:10,duration:26,reservationPending:true}),0);
});
