import test from 'node:test';
import assert from 'node:assert/strict';
import {STARTER,BOATS,boatById} from '../catalog.mjs';
import {potLauncherCompatible,potLauncherSide} from '../pot-launcher.mjs';
import {potReleasePoint} from '../crane-style.mjs';
import {hullWidthAt} from '../fenders.mjs';
import {deckSign} from '../vessel-profile.mjs';
import {potLauncherMount,potLauncherVisualPose} from '../pot-launcher-visual.mjs';
import {POT_LAUNCHER_PARTS,potLauncherMesh} from '../pot-launcher-blender-data.mjs';

test('Blender launcher export has six finite interleaved meshes with paint and metal, not glass',()=>{
 assert.deepEqual(POT_LAUNCHER_PARTS,['base','ready','cycle','cradle','sleeve','ram']);
 let triangles=0;
 for(const name of POT_LAUNCHER_PARTS){
  const mesh=potLauncherMesh(name);
  assert.equal(mesh.length%33,0);assert.ok(mesh.length>0&&mesh.every(Number.isFinite));
  assert.ok(mesh[9]>.3);assert.ok(mesh.slice(6,9).every(n=>n>=0&&n<=1));
  assert.ok(mesh[10]===0||mesh[10]>.7);
  triangles+=mesh.length/33;
 }
 assert.equal(potLauncherMesh('invalid'),null);
 assert.ok(triangles>=1000&&triangles<=5000);
});

test('every compatible catalog vessel fits the launcher without rack, fixture or work-station contact',()=>{
 const fleet=[STARTER,...BOATS].filter(potLauncherCompatible);
 assert.ok(fleet.length>170);
 for(const boat of fleet){
  const {matrix,anchor,bounds,contacts,score}=potLauncherMount(boat,potLauncherSide(boat));
  const rail=Math.min(hullWidthAt(bounds.min[0]*deckSign(boat),boat),hullWidthAt(bounds.max[0]*deckSign(boat),boat));
  assert.ok(matrix.every(Number.isFinite),boat.id);
  assert.ok(Math.max(Math.abs(bounds.min[2]),Math.abs(bounds.max[2]))<rail-.035,boat.id);
  assert.deepEqual(contacts,{fixed:0,rack:0,crowd:0},boat.id);
  assert.ok(score<100,boat.id);
  assert.ok(anchor[1]>=1.7&&anchor[1]<=2,boat.id);
 }
});

test('launcher loads one pot, tilts, clears gunwale, reaches the actual release and returns to idle',()=>{
 for(const id of ['nordvind','boat-14-1','boat-13-1','boat-22-1','boat-23-1','boat-24-1']){
  const design=boatById(id),side=potLauncherSide(design),vessel={x:22,y:32,heading:.92,deck:6};
  const draw=p=>potLauncherVisualPose({launcher:true,kind:'deploy',elapsed:p*10,duration:10},vessel,design,side);
  const supported=draw(.40),tipping=draw(.65),flying=draw(.79),release=draw(.8999);
  assert.equal(supported.pot.craneActive,true);
  assert.equal(tipping.pot.craneActive,false);
  assert.ok(tipping.tip>.5);
  assert.equal(flying.pot.craneActive,false);
  assert.ok(flying.pot.position[1]>2);
  assert.equal(draw(.90).pot,null);
  assert.equal(draw(1).tip,0);
  assert.equal(potLauncherVisualPose(null,vessel,design,side).pot,null);
  const [x,y,z]=release.pot.position,target=potReleasePoint(vessel,design,side,true);
  const dx=x*deckSign(design)*design.length/24,dz=z*design.beam/7.6;
  assert.ok(Math.hypot(vessel.x+dx*Math.cos(vessel.heading)-dz*Math.sin(vessel.heading)-target.x,
   vessel.y+dx*Math.sin(vessel.heading)+dz*Math.cos(vessel.heading)-target.y,y)<.002,id);
 }
});

test('port side and stern orientation make the authored cradle tip outboard, not across the deck',()=>{
 const port={...STARTER,id:'nordvind-port',hauler:'port'};
 const stern={...STARTER,id:'nordvind-stern',hauler:'stern'};
 assert.ok(potLauncherMount(port,-1).matrix[10]<0);
 assert.ok(potLauncherMount(stern,1).matrix[8]<0);
 assert.ok(potLauncherMount(STARTER,1).matrix[10]>0);
});

test('Full Circle launcher stays behind the rotary working area and points directly astern',()=>{
 for(const b of BOATS.filter(b=>b.hullStyle==='fullcircle')){
  const m=potLauncherMount(b);
  assert.ok(m.bounds.min[0]>-12&&m.bounds.max[0]<-10.9,b.id);
  assert.equal(m.anchor[2],0,b.id);
  assert.ok(m.matrix[8]<0&&m.matrix[10]===0,b.id);
  assert.deepEqual(m.drop,[-13.5,0,0],b.id);
 }
});
