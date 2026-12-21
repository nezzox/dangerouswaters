import {DUTCH_QUAY,MATTHEW_QUAY,SERVICE_ONLY_QUAYS,WORLD_LAND,geoToWorld,isLand,worldToGeo} from './world.mjs?v=0.18.132';

const TAU=2*Math.PI,CELL=270,REGION=48_000,OPEN_WATER=3600,DRIFT_MARGIN=124;
const topLeft=geoToWorld(169,65.82),bottomRight=geoToWorld(-159.5,57.5);
const iceWaters=(x,y)=>x>topLeft.x&&x<bottomRight.x&&y>topLeft.y&&y<bottomRight.y;
const clamp01=n=>Math.min(1,Math.max(0,n));
const smooth=n=>{const t=clamp01(n);return t*t*(3-2*t);};
const cleanClimate=Object.freeze({coverage:0,temperature:0,coldHours:0,warmHours:0});

// Regional gameplay climatology (not a navigation or weather forecast).
// Winter starts near the beginning of the fallback game calendar. Low-frequency
// regional fronts produce cold spans rather than using the short-cycle wind/rain model.
function temperatureAt(x,y,lat,hour){
 const day=hour/24;
 const season=7.65*Math.cos((day-28)*TAU/365.2425);
 const front=1.65*Math.sin(day*TAU/8.8+x/205000-y/270000)+1.2*Math.sin(day*TAU/19.4-x/195000+y/182000);
 return 2.8-season-(lat-59.2)*.92+front+1.5*Math.cos((hour-15)*TAU/24);
}

// Sample the preceding five game days, six hours at a time. At least two days
// of frost must have accumulated and warm water erodes the same cold budget.
// This deliberately does not read the individual player's live marine forecast.
export function iceThermalState(x,y,hour){
 if(![x,y,hour].every(Number.isFinite)||!iceWaters(x,y))return cleanClimate;
 const {lat}=worldToGeo(x,y);
 let coldHours=0,warmHours=0,thermalBalance=0;
 for(let ago=3;ago<120;ago+=6){
  const temperature=temperatureAt(x,y,lat,hour-ago);
  if(temperature<-.35){coldHours+=6;thermalBalance+=(-temperature-.35)*6;}
  else if(temperature>.35){warmHours+=6;thermalBalance-=(temperature-.35)*9;}
 }
 const coverage=smooth((coldHours-48)/36)*smooth((thermalBalance-52)/210);
 return {coverage,temperature:temperatureAt(x,y,lat,hour),coldHours,warmHours};
}

function randomCell(cx,cy,salt){
 let h=Math.imul(cx,0x1f123bb5)^Math.imul(cy,0x5f356495)^Math.imul(salt,0x7f4a7c15);
 h=Math.imul(h^h>>>16,0x45d9f3b);
 h=Math.imul(h^h>>>16,0x45d9f3b);
 return ((h^h>>>16)>>>0)/4294967296;
}

const nearHarbor=[DUTCH_QUAY,...SERVICE_ONLY_QUAYS,MATTHEW_QUAY];
function openSea(x,y){
 const limit=OPEN_WATER+DRIFT_MARGIN,limit2=limit**2;
 if(!iceWaters(x-limit,y-limit)||!iceWaters(x+limit,y+limit)||isLand(x,y))return false;
 if(nearHarbor.some(p=>(p.x-x)**2+(p.y-y)**2<limit2))return false;
 // Exact clearance from the shipped coastline, not a few land probes that could
 // miss a thin peninsula or a small island in a narrow channel.
 for(const land of WORLD_LAND){
  if(x+limit<land.left||x-limit>land.right||y+limit<land.top||y-limit>land.bottom)continue;
  for(const ring of [land.outer,...land.holes])for(let i=0,j=ring.length-1;i<ring.length;j=i++){
   const a=ring[j],b=ring[i];
   if(x+limit<Math.min(a.x,b.x)||x-limit>Math.max(a.x,b.x)||y+limit<Math.min(a.y,b.y)||y-limit>Math.max(a.y,b.y))continue;
   const dx=b.x-a.x,dy=b.y-a.y,t=clamp01(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1));
   if((x-a.x-dx*t)**2+(y-a.y-dy*t)**2<limit2)return false;
  }
 }
 return true;
}

const anchorCache=new Map(),climateCache=new Map();
function boundedMemo(cache,key,create,limit){
 if(cache.has(key))return cache.get(key);
 const value=create();
 if(cache.size>=limit)cache.delete(cache.keys().next().value);
 cache.set(key,value);
 return value;
}

function iceAnchor(cx,cy){
 const id=`ice:${cx}:${cy}`;
 return boundedMemo(anchorCache,id,()=>{
  const r=salt=>randomCell(cx,cy,salt),eligibility=r(1);
  if(eligibility>=.56)return null;
  const x=(cx+.5)*CELL+(r(2)-.5)*90,y=(cy+.5)*CELL+(r(3)-.5)*90;
  if(!openSea(x,y))return null;
  const n=9+Math.floor(r(4)*5),a=8+r(5)*15,b=a*(.59+r(6)*.37);
  // Perturbed angular spacing on an ellipse leaves a convex silhouette.
  const shape=Object.freeze(Array.from({length:n},(_,i)=>{
   const angle=(i+(r(12+i)-.5)*.51)*TAU/n;
   return Object.freeze({x:Math.cos(angle)*a,y:Math.sin(angle)*b});
  }));
  const radius=Math.max(...shape.map(p=>Math.hypot(p.x,p.y)));
  return {id,x,y,shape,radius,threshold:eligibility/.56,phase:r(7)*TAU,heading:r(8)*TAU,thickness:.45+r(9)*1.6,variant:Math.floor(r(10)*6)};
 },4096);
}

function coverageAt(x,y,hour){
 const rx=Math.floor(x/REGION),ry=Math.floor(y/REGION),time=Math.floor(hour*2);
 return boundedMemo(climateCache,`${rx}:${ry}:${time}`,()=>iceThermalState((rx+.5)*REGION,(ry+.5)*REGION,time/2).coverage,180);
}

// Smooth, bounded drift is evaluated from absolute shared game time. The
// derivatives use 45 simulation seconds per game hour, matching simulation.step.
function pose(anchor,hour){
 const a=hour*TAU/35+anchor.phase,b=hour*TAU/47-anchor.phase;
 return {id:anchor.id,x:anchor.x+31*Math.sin(a),y:anchor.y+39*Math.sin(b),heading:anchor.heading+.32*Math.sin((a+b)*.5),
  vx:31*TAU/(35*45)*Math.cos(a),vy:39*TAU/(47*45)*Math.cos(b),radius:anchor.radius,
  thickness:anchor.thickness,shape:anchor.shape,variant:anchor.variant};
}

export function seaIceNear({x,y,hour,radius=700}={}){
 if(![x,y,hour,radius].every(Number.isFinite)||radius<0)return [];
 radius=Math.min(3200,radius);
 const extent=radius+DRIFT_MARGIN;
 if(x+extent<topLeft.x||x-extent>bottomRight.x||y+extent<topLeft.y||y-extent>bottomRight.y)return [];
 const result=[];
 for(let cy=Math.floor((y-extent)/CELL);cy<=Math.floor((y+extent)/CELL);cy++)for(let cx=Math.floor((x-extent)/CELL);cx<=Math.floor((x+extent)/CELL);cx++){
  const climate=coverageAt((cx+.5)*CELL,(cy+.5)*CELL,hour);
  if(climate===0)continue;
  const anchor=iceAnchor(cx,cy);
  if(!anchor||anchor.threshold>=climate)continue;
  const floe=pose(anchor,hour);
  if((floe.x-x)**2+(floe.y-y)**2<=(radius+floe.radius)**2)result.push(floe);
 }
 return result;
}
