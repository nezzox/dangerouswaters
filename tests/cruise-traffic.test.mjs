import test from 'node:test';
import assert from 'node:assert/strict';
import {CRUISE_LANES,cruisePassAt,cruiseTrafficAt,nearbyCruiseTraffic} from '../cruise-traffic.mjs';
import {geoToWorld,clearWater,inWorld} from '../world.mjs';
import {buildOpgWatchkeeper} from '../geometry.mjs';
import {createCruiseScene} from '../cruise-scene.mjs';
import {transform} from '../math3d.mjs';

const gulf=geoToWorld(-144.97,59.16);
const expanded=inWorld(gulf.x,gulf.y);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const valid=(lane)=>lane.waypoints.every(p=>inWorld(p.x,p.y));
function firstShowingHour(lane,cycle=0){
 for(let h=cycle*lane.period;h<(cycle+1)*lane.period;h+=.025){
  if(cruisePassAt(lane,h)?.emergence>.99)return h;
 }
 throw Error('Missing scheduled pass '+lane.id);
}
function closestPoint(a,b,p){
 const dx=b.x-a.x,dy=b.y-a.y;
 const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy)));
 return {x:a.x+dx*t,y:a.y+dy*t};
}
function laneSeparation(lane,p){
 return Math.min(...lane.waypoints.slice(1).map((b,i)=>dist(p,closestPoint(lane.waypoints[i],b,p))));
}

test('cruise traffic is sparse, stable across clients, and runs in both directions',()=>{
 for(const lane of CRUISE_LANES){
  assert(lane.duration/lane.period<.36,'single pass occupies less than 36% of its cycle');
  assert(lane.distance>50000);
  assert(lane.duration+lane.offset+16<lane.period);
  const a=firstShowingHour(lane),b=firstShowingHour(lane,1);
  const first=cruisePassAt(lane,a),second=cruisePassAt(lane,b);
  assert.deepEqual(cruisePassAt(lane,a),first);
  assert.notEqual(first.id,second.id);
  assert(dist(first,lane.waypoints[0])<3500);
  assert(dist(second,lane.waypoints.at(-1))<3500);
  const after=cruisePassAt(lane,a+.01);
  assert(Math.abs(dist(first,after)-lane.knots*1852*.01)<1);
  assert(Math.abs(first.speed*3600-lane.knots*1852)<1e-8);
  assert(!cruisePassAt(lane,lane.period-.01));
  assert.equal(cruisePassAt(lane,NaN),null);
 }
 assert.equal(CRUISE_LANES[0].model,'liner');
 assert(CRUISE_LANES.slice(1).every(l=>l.period>=2*CRUISE_LANES[0].period));
});

test('sighted ships follow the shared hour; local range, pauses and display do not move them',()=>{
 const lane=CRUISE_LANES.find(l=>l.id==='pribilof-expedition');
 const hour=firstShowingHour(lane)+1, p=cruisePassAt(lane,hour);
 const first=nearbyCruiseTraffic({x:p.x,y:p.y,hour:0,worldHour:hour});
 const second=nearbyCruiseTraffic({x:p.x,y:p.y,hour:800,worldHour:hour,paused:true});
 assert.equal(first.length,1);
 assert.deepEqual(first,second);
 assert.equal(nearbyCruiseTraffic({x:p.x+1800,y:p.y,hour}).length,0);
 assert.equal(first[0].opacity,1);
 assert.deepEqual(cruiseTrafficAt(-1),[]);
 assert(nearbyCruiseTraffic({...p,hour})[0].opacity===1);
});

test('in-world lanes use water only, maintain 1200 m of seabank separation and stay beyond service docks',()=>{
 const lanes=CRUISE_LANES.filter(valid);
 assert.equal(lanes.length,expanded?3:1,'the old map enables only its in-bounds expedition lane');
 const quays=[geoToWorld(-166.524,53.9034),geoToWorld(-170.28532,57.12557),geoToWorld(-153.30681,57.19972)];
 for(const lane of lanes){
  for(let i=1;i<lane.waypoints.length;i++){
   const a=lane.waypoints[i-1],b=lane.waypoints[i],n=Math.ceil(dist(a,b)/500);
   for(let j=0;j<=n;j++){
    const x=a.x+(b.x-a.x)*j/n,y=a.y+(b.y-a.y)*j/n;
    assert(inWorld(x,y)&&clearWater(x,y,1200),lane.id+' failed near '+x+','+y);
   }
  }
  assert(quays.every(q=>laneSeparation(lane,q)>9500),lane.id+' approached a working dock');
 }
});

test('the main cruise lane passes fishing grounds, not just the far horizon',()=>{
 const lane=CRUISE_LANES[0];
 for(const [lon,lat] of [[-144.97,59.18],[-146.48,59.05],[-148.36,59.01]]){
  assert(laneSeparation(lane,geoToWorld(lon,lat))<1340);
  assert(laneSeparation(lane,geoToWorld(lon,lat-.010))<600);
 }
});

test('Blender meshes decode with real dimensions and a bounded detail budget',async()=>{
 for(const [path,len,beam,triLimit] of [
  ['../cruise-gulf-meridian-data.mjs',260,35,60000],
  ['../cruise-expedition-data.mjs',120,23,18000],
 ]){
  const {positions,skin}=await import(path);
  const geometry=buildOpgWatchkeeper(positions,skin);
  assert(geometry.length<triLimit*33);
  assert(geometry.length>30000&&geometry.length%33===0);
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<geometry.length;i++){
   assert(Number.isFinite(geometry[i]),'non-finite packed mesh vertex data');
   const axis=i%11;
   if(axis<3){
    min[axis]=Math.min(min[axis],geometry[i]*10);
    max[axis]=Math.max(max[axis],geometry[i]*10);
   }
  }
  assert(Math.abs(max[0]-min[0]-len)<.40);
  assert(Math.abs(max[2]-min[2]-beam)<4);
  assert(min[1]<=-5&&max[1]>=28);
  let shoulders=0;
  for(let i=0;i<geometry.length;i+=11){
   const [x,y,z,,,normalZ,red]=geometry.subarray(i,i+7);
   if(Math.abs(x)<len*.02&&y>.20&&y<.83&&Math.abs(z)>beam*.045&&red<.25){
    shoulders++;
    assert(z*normalZ>0,'flank normals must face out through the painted hull');
   }
  }
  assert(shoulders>8,'expected sample triangles on both midship flanks');
 }
});

test('scene lazily uploads one passing ship and draws it at world metre scale',async()=>{
 const lane=CRUISE_LANES.find(l=>l.id==='pribilof-expedition');
 const hour=firstShowingHour(lane)+1, ship=cruisePassAt(lane,hour),calls=[];
 let uploaded;
 const modelReady=new Promise(resolve=>{uploaded=resolve;});
 const scene=createCruiseScene({
  mesh(data){uploaded();return {size:data.length};},
  decode:buildOpgWatchkeeper,transform,surfaceHeight:()=>0,contactMaterial(){},
  drawMesh(_program,model,matrix){calls.push([model,matrix]);},running:()=>true
 });
 const s={...ship,hour:0,worldHour:hour};
 scene.prepare(s,{fog:0,waves:0},1,1);
 await modelReady;
 scene.prepare(s,{fog:0,waves:0},2,1);
 scene.draw({u:{uContact:123}});
 assert.equal(calls.length,1);
 const [,m]=calls[0];
 assert.equal(m[12],ship.x);
 assert.equal(m[14],ship.y);
 assert(Math.abs(Math.hypot(m[0],m[1],m[2])-10)<1e-6);
 scene.prepare({...s,x:s.x+2000},{fog:0,waves:0},3,1);
 scene.draw({u:{uContact:123}});
 assert.equal(calls.length,1);
});

test('liner and expedition ships glide past a fishing viewpoint for 10–25 seconds at 3×',()=>{
 for(const [id,lon,lat] of [
  ['gulf-passage',-146.48,59.041],['pribilof-expedition',-170.3,56.845],
 ]){
  const lane=CRUISE_LANES.find(l=>l.id===id),p=geoToWorld(lon,lat);
  const begin=firstShowingHour(lane);
  let hour=begin,closest=Infinity;
  for(let h=begin;h<begin+lane.duration;h+=.002){
   const ship=cruisePassAt(lane,h);
   if(!ship)break;
   const d=dist(ship,p);
   if(d<closest){closest=d;hour=h;}
  }
  assert(closest<400);
  const one=cruisePassAt(lane,hour),two=cruisePassAt(lane,hour+3/45);
  const distance=dist(one,two);
  assert(distance>50&&distance<95,'steady motion between frames on the shared 3× clock');
  // Within an ordinary 1.4 km viewing span around a boat on the shelf.
  let seen=0;
  for(let sec=-25;sec<=25;sec++){
   const ship=cruisePassAt(lane,hour+sec*3/45);
   if(ship&&dist(ship,p)<700)seen++;
  }
  assert(seen>=10&&seen<=25,`${id} visible for ${seen} real seconds`);
 }
});
