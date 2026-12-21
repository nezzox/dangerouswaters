import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DUTCH_QUAY,MATTHEW_QUAY,OLD_HARBOR_QUAY,ST_PAUL_QUAY,geoToWorld,isLand} from '../world.mjs';
import {iceThermalState,seaIceNear} from '../sea-ice.mjs';

const bering=geoToWorld(-174,59.4);
const winter=24*25;

test('normal northern winter creates sparse floes, while several warm days clear the field',()=>{
 const cold=iceThermalState(bering.x,bering.y,winter),warm=iceThermalState(bering.x,bering.y,24*200);
 assert.ok(cold.coldHours>=48&&cold.coverage>.3);
 assert.equal(warm.coverage,0);
 const floes=seaIceNear({...bering,hour:winter,radius:1000});
 assert.ok(floes.length>=3&&floes.length<=30,floes.length);
 assert.equal(seaIceNear({...bering,hour:24*200,radius:1000}).length,0);
});

test('a brief cold spell does not create ice',()=>{
 const findShortFrost=()=>{
  for(let hour=24*72;hour<24*360;hour+=6){
   const conditions=iceThermalState(bering.x,bering.y,hour);
   if(conditions.temperature<-.3&&conditions.coldHours>0&&conditions.coldHours<36&&conditions.warmHours>=72)return hour;
  }
 };
 const hour=findShortFrost();
 assert.ok(Number.isFinite(hour),'the normal seasonal weather includes occasional short cold spells');
 assert.equal(iceThermalState(bering.x,bering.y,hour).coverage,0);
 assert.equal(seaIceNear({...bering,hour,radius:450}).length,0);
});

test('regional thermal history is local and can form ice on its northern side first',()=>{
 const north=geoToWorld(-174,62),south=geoToWorld(-174,57.7);
 const found=Array.from({length:18},(_,week)=>(70+week*7)*24)
  .find(hour=>iceThermalState(north.x,north.y,hour).coverage>.25&&iceThermalState(south.x,south.y,hour).coverage===0);
 assert.ok(found);
 assert.ok(seaIceNear({...north,hour:found,radius:1000}).length>0);
 assert.equal(seaIceNear({...south,hour:found,radius:1000}).length,0);
});

test('independent neighbor views agree on overlapping floes after other times have been queried',()=>{
 const view={...bering,hour:winter+.071,radius:1200};
 const first=seaIceNear(view),visibleFromOtherBoat=seaIceNear({...view,x:view.x+410,y:view.y-220});
 const overlapping=visibleFromOtherBoat.filter(f=>first.some(g=>g.id===f.id));
 assert.ok(overlapping.length>=2);
 for(const floe of overlapping)assert.deepEqual(floe,first.find(f=>f.id===floe.id));
 seaIceNear({...view,hour:winter+6});
 seaIceNear({...view,hour:24*210});
 assert.deepEqual(seaIceNear(view),first);
});

test('drift is continuous through midnight and velocity matches the shared game clock',()=>{
 const query={...bering,hour:winter,radius:1000};
 const before=seaIceNear({...query,hour:query.hour-.0005});
 const after=seaIceNear({...query,hour:query.hour+.0005});
 const pair=before.find(f=>after.some(g=>g.id===f.id));
 assert.ok(pair);
 const next=after.find(f=>f.id===pair.id);
 assert.ok(Math.hypot(next.x-pair.x,next.y-pair.y)>.0005);
 assert.ok(Math.abs((next.x-pair.x)/.045-pair.vx)<.002);
 assert.ok(Math.abs((next.y-pair.y)/.045-pair.vy)<.002);
 assert.ok(Math.hypot(pair.vx,pair.vy)<1.2);
});

test('each floe has a convex and bounded polygon and has safely navigable gaps',()=>{
 const floes=seaIceNear({...bering,hour:winter,radius:2000});
 assert.ok(floes.length>=6);
 assert.ok(new Set(floes.map(f=>f.variant)).size>3);
 for(let i=0;i<floes.length;i++){
  const floe=floes[i],p=floe.shape.map(v=>({x:floe.x+v.x*Math.cos(floe.heading)-v.y*Math.sin(floe.heading),y:floe.y+v.x*Math.sin(floe.heading)+v.y*Math.cos(floe.heading)}));
  assert.ok(p.length>=9&&p.length<=13);
  assert.ok(p.every(v=>Number.isFinite(v.x)&&Number.isFinite(v.y)&&Math.hypot(v.x-floe.x,v.y-floe.y)<=floe.radius+.001));
  for(let j=0;j<p.length;j++){
   const a=p[j],b=p[(j+1)%p.length],c=p[(j+2)%p.length];
   assert.ok((b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x)>0);
  }
  for(const other of floes.slice(0,i))assert.ok(Math.hypot(floe.x-other.x,floe.y-other.y)>floe.radius+other.radius+35);
 }
});

test('ice stays out of docks, tight coastal channels, and the Gulf of Alaska',()=>{
 for(const quay of [DUTCH_QUAY,ST_PAUL_QUAY,OLD_HARBOR_QUAY,MATTHEW_QUAY]){
  const near=seaIceNear({...quay,hour:winter,radius:2000});
  assert.equal(near.length,0,quay.name);
 }
 assert.equal(seaIceNear({...geoToWorld(-150,59.2),hour:winter,radius:2000}).length,0);
 const offshore=geoToWorld(-172.53,60.43);
 const offshoreFloes=seaIceNear({...offshore,hour:winter,radius:1800});
 assert.ok(offshoreFloes.length>0,'the safe side of the coastline still has ice');
 for(const floe of offshoreFloes){
  for(let i=0;i<16;i++){
   const a=i*Math.PI/8;
   assert.equal(isLand(floe.x+Math.cos(a)*2800,floe.y+Math.sin(a)*2800),false);
  }
 }
});

test('invalid input safely returns no candidates',()=>{
 for(const point of [{x:NaN,y:0,hour:winter},{x:0,y:0,hour:Infinity},{x:0,y:0,hour:winter,radius:-440},{...bering,hour:NaN}]){
  assert.deepEqual(seaIceNear(point),[]);
 }
});
