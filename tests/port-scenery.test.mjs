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

test('Blender service-apron details include corrugated sheds and proper working yard props',async()=>{
 const {DUTCH_YARD_LAYOUT}=await import('../dutch-yard-visual.mjs');
 const {dutchYardAssets}=await import('../dutch-yard-assets.mjs');
 const names=new Set(DUTCH_YARD_LAYOUT.map(p=>p[0]));
 for(const name of ['shed','forklift','pickup','crabPot','bollard','tire','pallet','lamp','crane'])assert(names.has(name),name);
 let triangles=0;
 for(const [name,positions,faces] of dutchYardAssets){
  assert(positions.every(Number.isFinite),name);
  assert.equal(positions.length%3,0);
  assert.equal(faces.length%4,0);
  triangles+=faces.length/4;
  for(let i=0;i<faces.length;i+=4)for(let k=0;k<3;k++)assert(faces[i+k]<positions.length/3,name);
 }
 assert(triangles>1800&&triangles<14000,triangles+' asset triangles');
 assert(buildPortScenery().length<6500000,'keep the combined static harbor mesh within budget');
});

test('working quay keeps its animated crane tip and adds detailed industrial architecture',async()=>{
 const {buildPortBoom,PORT_CRANE_SHEAVE_HEIGHT}=await import('../port-scenery.mjs');
 const vertices=buildPortBoom();
 assert(vertices.length>40000,'real lattice, winch, lights and access panels');
 const points=Array.from({length:vertices.length/11},(_,i)=>vertices.subarray(i*11,i*11+11));
 assert(points.every(p=>[...p].every(Number.isFinite)));
 assert(points.some(([x,y,z])=>Math.abs(x-3)<.03&&Math.abs(y-PORT_CRANE_SHEAVE_HEIGHT)<.12&&Math.abs(z)<.35),'rendered cable starts at the taller sheave');
 const {DUTCH_YARD_LAYOUT}=await import('../dutch-yard-visual.mjs');
 const {dutchYardAssets}=await import('../dutch-yard-assets.mjs');
 for(const id of ['repairShop','boxTruck','forklift']){
  const model=dutchYardAssets.find(m=>m[0]===id);
  assert(model?.[2].length>1200,id);
  assert(DUTCH_YARD_LAYOUT.some(([name,u,v])=>name===id&&u>=-50&&u<=50&&v<=33),id+' placed in the visible working yard');
 }
});

test('crane tower has independent rotating machinery and a hook at the existing cable end',async()=>{
 const {buildPortCraneHead,buildPortCraneHook,PORT_CRANE_STAY}=await import('../port-scenery.mjs');
 const head=buildPortCraneHead(),hook=buildPortCraneHook();
 assert(head.length>30000&&hook.length>2500);
 assert([head,hook].every(mesh=>mesh.length%33===0&&mesh.every(Number.isFinite)));
 function at(data,x,y,z,tolerance){
  for(let i=0;i<data.length;i+=11)if(Math.hypot(data[i]-x,data[i+1]-y,data[i+2]-z)<tolerance)return true;
  return false;
 }
 for(const side of [-1,1])assert(at(head,0,PORT_CRANE_STAY.height,side*PORT_CRANE_STAY.halfWidth,.1),'boom pendants meet the head frame');
 assert(at(hook,0,1.10,0,.03),'separate hook block reaches the existing cable endpoint');
});
