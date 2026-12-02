import {test} from 'node:test';import assert from 'node:assert/strict';import {buildPortScenery} from '../port-scenery.mjs';
test('industrial waterfront contains finite geometry and remains local to Dutch Harbor',()=>{const data=buildPortScenery();assert(data.length>50000);assert.equal(data.length%11,0);for(let i=0;i<data.length;i+=11){assert([...data.subarray(i,i+11)].every(Number.isFinite));assert(Math.abs(data[i])<1500);assert(Math.abs(data[i+2])<1800);assert(Math.abs(Math.hypot(data[i+3],data[i+4],data[i+5])-1)<.001);}});

test('warm Dutch Harbor lamps have luminous lenses at the same positions used by the renderer',async()=>{
 const {dutchApronLamps}=await import('../port-scenery.mjs');
 const data=buildPortScenery(),lamps=dutchApronLamps();
 assert.equal(lamps.length,6);
 for(const [x,z,height,heading] of lamps){
  assert([x,z,height,heading].every(Number.isFinite));
  let lens=false;
  for(let i=0;i<data.length;i+=11)if(data[i+10]>1
   && Math.hypot(data[i]-x,data[i+1]-height,data[i+2]-z)<1) {lens=true;break;}
  assert(lens,'light position is inside the mounted lens');
 }
});

test('scenery unloading never takes a real, nearby or reserved Dutch Harbor berth',async()=>{
 const {dutchHarborShifts}=await import('../port-scenery.mjs');
 const {BERTHS,QUAY,quayPoint}=await import('../harbor.mjs');
 const empty={...QUAY,career:{fleet:[]}},[a,b]=dutchHarborShifts(empty,43);
 assert.deepEqual(a.berth,BERTHS[2]);
 assert.deepEqual(b.berth,BERTHS[4]);
 assert(a.progress>=0&&a.progress<1);
 assert.notEqual(a.progress,dutchHarborShifts(empty,52)[0].progress);
 const approaches={...empty,remotePlayers:[{...quayPoint(-204,-65),berth:b.berth}],deckJob:{kind:'unload',berth:a.berth}};
 assert.deepEqual(dutchHarborShifts(approaches,43),[]);
 assert.deepEqual(dutchHarborShifts({...empty,...a.berth},43).map(x=>x.berth),[b.berth]);
 assert.deepEqual(dutchHarborShifts({...empty,...quayPoint(1200,-130)},43),[]);
});

test('dockhand approaches the bollard only as the player is nearly secured',async()=>{
 const {dutchDockhandPose}=await import('../port-scenery.mjs');
 const {BERTH}=await import('../harbor.mjs');
 const entering={...BERTH,deckJob:{kind:'unload',berth:BERTH,approach:30,elapsed:20}};
 assert.equal(dutchDockhandPose(entering),null);
 assert.equal(dutchDockhandPose({...entering,deckJob:{...entering.deckJob,elapsed:28},y:entering.y-45}),null);
 let pose=dutchDockhandPose({...entering,deckJob:{...entering.deckJob,elapsed:28}});
 assert(pose.tension>0&&pose.tension<1);
 assert(pose.across>1.05);
 pose=dutchDockhandPose({...BERTH,moored:BERTH,deckJob:null});
 assert.equal(pose.tension,1);
 assert.equal(pose.bollardAcross,1.05);
});
