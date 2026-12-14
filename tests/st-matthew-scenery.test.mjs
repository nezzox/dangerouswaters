import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PORT_QUAYS,quayPoint,berthsAt,canonicalBerth} from '../harbor.mjs?v=0.18.130';
import {SERVICE_APRON} from '../world.mjs?v=0.18.130';
import {buildPortScenery} from '../port-scenery.mjs';
import {buildMatthewCraneHead,buildMatthewBoom,matthewApronLamps,MATTHEW_YARD_LAYOUT} from '../st-matthew-scenery.mjs';

const quay=PORT_QUAYS[1];
test('St Matthew has a detailed remote service yard inside the original quay and mounted floodlights',()=>{
 const data=buildPortScenery(quay,true);
 assert(data.length>500000&&data.length<4200000,'keep the second static harbor mesh within budget');
 assert.equal(data.length%33,0);
 const localLight=matthewApronLamps(quay).map(([x,z,y])=>[x-quay.x,y,z-quay.y]);
 assert.equal(localLight.length,4);
 const lamps=localLight.map(()=>false);
 for(let i=0;i<data.length;i+=11){
  const [x,y,z,nx,ny,nz,,, , ,emit]=data.subarray(i,i+11);
  const u=x*quay.tx+z*quay.ty,v=-x*quay.ty+z*quay.tx;
  assert([x,y,z,nx,ny,nz,emit].every(Number.isFinite));
  assert(Math.abs(Math.hypot(nx,ny,nz)-1)<.001);
  assert(u>=SERVICE_APRON.start-.045&&u<=SERVICE_APRON.end+.045);
  assert(v>=-1.10&&v<=SERVICE_APRON.depth+.015,'visual fender tolerance at water edge');
  if(emit>.5)for(let k=0;k<lamps.length;k++)if(Math.hypot(x-localLight[k][0],y-localLight[k][1],z-localLight[k][2])<.40)lamps[k]=true;
 }
 assert(lamps.every(Boolean));
 const names=new Set(MATTHEW_YARD_LAYOUT.map(p=>p[0]));
 for(const id of ['shed','repairShop','tank','forklift','pickup','crabPot','bollard','tire'])assert(names.has(id),id);
 for(const berth of berthsAt(quay))assert.equal(canonicalBerth(berth,'nordvind'),berth);
});
test('St Matthew crane retains the physical pivot and the original unloading sheave',()=>{
 const boom=buildMatthewBoom(),head=buildMatthewCraneHead();
 for(const mesh of [boom,head])assert(mesh.length>3200&&mesh.length<40000&&mesh.every(Number.isFinite));
 let aligned=false;
 for(let i=0;i<boom.length;i+=11)if(Math.hypot(boom[i]-3,boom[i+1]-1.1,boom[i+2])<.13)aligned=true;
 assert(aligned,'local [3,1.10,0] meets the 25.1 m crane cable after scaling to reach');
 assert.deepEqual(berthsAt(quay).map(b=>b.heading),Array(6).fill(quay.heading));
 const p=quayPoint(0,8,quay);assert(Math.hypot(p.x-quay.x,p.y-quay.y)>7.99);
});

test('a loaded Nordvind can dock and complete one sale at St Matthew',async()=>{
 const {createGame,dock,step}=await import('../simulation.mjs');
 const {nearestQuay,vesselIntersectsHarbor}=await import('../harbor.mjs?v=0.18.130');
 const s=createGame();
 Object.assign(s,quayPoint(0,-30,quay),{heading:quay.heading,paused:false,speed:0,cargo:240,weatherOverride:'calm'});
 const before=s.money;
 dock(s);
 assert.equal(s.deckJob?.kind,'unload');
 assert.equal(nearestQuay(s.deckJob.berth),quay);
 for(let i=0;i<800&&s.deckJob;i++){
  step(s,.5);
  assert(!vesselIntersectsHarbor(s),i+' harbour approach remains clear');
 }
 assert(!s.deckJob&&s.moored);
 assert.equal(nearestQuay(s.moored),quay);
 assert.equal(s.cargo,0);
 assert.equal(s.landed,240);
 const settled=s.money;
 assert(settled>before);
 for(let i=0;i<20;i++)step(s,1);
 assert.equal(s.money,settled);
});
