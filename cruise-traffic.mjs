import {geoToWorld,inWorld} from './world.mjs?v=0.18.132';

// Fictional offshore game lanes inspired by public Alaska itineraries.
// They are not live traffic, nautical routing or port approaches.
const details=[
 {id:'gulf-passage', name:'M/V Gulf Meridian', model:'liner', knots:19, period:120, offset:13, length:260, beam:35, slowAt:[3,4,5],
  points:[[-135.45,55.55],[-137.9,57.48],[-141.6,58.32],[-144.97,59.1705],[-146.48,59.041],[-148.36,59.0008],[-148.98,59.61],[-148.69,59.90]]},
 {id:'kodiak-expedition', name:'M/V Kodiak Solstice', model:'expedition', knots:14, period:246, offset:56, length:120, beam:23, slowAt:[1,5,7,9],
  points:[[-157.5,55.25],[-154.74,55.97],[-153.62,56.365],[-152.65,56.775],[-152.95,57.01],[-152.82,57.10],[-152.62,57.11],[-151.28,57.042],[-150.88,57.69],[-150.34,58.66],[-149.9,59]]},
 {id:'pribilof-expedition', name:'M/V Pribilof Venture', model:'expedition', knots:13, period:304, offset:131, length:120, beam:23, slowAt:[2,3],
  points:[[-173.3,56.55],[-171.3,56.67],[-170.3,56.845],[-169.8,57.04],[-168.7,57.57],[-165.5,59]]}
];
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const smooth=z=>z*z*(3-2*z);
const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
const metres=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const CURVE_METRES=1800;
const END_FADE_METRES=1800;
export const CRUISE_DRAW_RANGE=1580;
export const KNOT_TO_MPS=1852/3600;

// The whole world's clock runs fast (an hour can pass in 45 real seconds).
// Pace the last few kilometres around shelf grounds more gently, just as
// leisure ships reduce speed for close scenic passage. The time map is shared.
const SIGHTSEEING_METRES=2600;
const PASS_PACING=27;
function passageClock(distance,stops){
 const distances=new Set([0,distance]);
 for(const d of stops)for(let i=-13;i<=13;i++)distances.add(clamp(d+i*200,0,distance));
 const breaks=[...distances].sort((a,b)=>a-b);
 const scaleAt=d=>1+(PASS_PACING-1)*Math.max(0,
  ...stops.map(p=>smooth(clamp((SIGHTSEEING_METRES-Math.abs(p-d))/800,0,1))));
 let travel=0;
 return breaks.map((d,i)=>{
  if(i)travel+=(d-breaks[i-1])*scaleAt((d+breaks[i-1])*.5);
  return Object.freeze({distance:d,travel});
 });
}

function toLane({points,slowAt,...spec}){
 const corners=points.map(([lon,lat])=>geoToWorld(lon,lat)),path=[corners[0]],scenicIndices=[];
 for(let i=1;i<corners.length-1;i++){
  const a=corners[i-1],b=corners[i],c=corners[i+1];
  const before=mix(b,a,Math.min(.22,CURVE_METRES/metres(b,a)));
  const after=mix(b,c,Math.min(.22,CURVE_METRES/metres(b,c)));
  for(let n=0;n<=12;n++){
   if(n===6&&slowAt.includes(i))scenicIndices.push(path.length);
   const t=n/12;
   path.push(mix(mix(before,b,t),mix(b,after,t),t));
  }
 }
 path.push(corners.at(-1));
 let distance=0;
 const waypoints=path.map((point,i)=>{
  if(i)distance+=metres(path[i-1],point);
  return Object.freeze({...point,distance});
 });
 const clock=Object.freeze(passageClock(distance,scenicIndices.map(i=>waypoints[i].distance)));
 return Object.freeze({...spec,waypoints:Object.freeze(waypoints),clock,distance,duration:clock.at(-1).travel/(spec.knots*1852)});
}
export const CRUISE_LANES=Object.freeze(details.map(toLane));
const enabledLanes=CRUISE_LANES.filter(lane=>lane.waypoints.every(p=>inWorld(p.x,p.y)));

function positionAt(lane,distance){
 const {waypoints}=lane;
 let lo=0,hi=waypoints.length-1;
 distance=clamp(distance,0,lane.distance);
 while(hi-lo>1){
  const mid=(hi+lo)>>1;
  if(waypoints[mid].distance<distance)lo=mid;else hi=mid;
 }
 const a=waypoints[lo],b=waypoints[hi];
 return mix(a,b,(distance-a.distance)/(b.distance-a.distance));
}

function stablePhase(id,cycle){
 let value=2166136261;
 for(const c of id+'/'+cycle)value=Math.imul(value^c.charCodeAt(0),16777619);
 return (value>>>0)/4294967296;
}

export function cruisePassAt(lane,hour){
 if(!Number.isFinite(hour)||hour<0)return null;
 const cycle=Math.floor(hour/lane.period);
 const start=cycle*lane.period+lane.offset+stablePhase(lane.id,cycle)*Math.min(16,lane.period*.1);
 const age=hour-start;
 if(age<0||age>=lane.duration)return null;
 const reverse=cycle%2!==0,moving=age*lane.knots*1852;
 const budget=reverse?lane.clock.at(-1).travel-moving:moving;
 const slice=lane.clock.findIndex(mark=>mark.travel>budget);
 const next=lane.clock[slice<1?lane.clock.length-1:slice],previous=lane.clock[slice<1?lane.clock.length-2:slice-1];
 const fraction=clamp((budget-previous.travel)/(next.travel-previous.travel),0,1);
 const progress=previous.distance+(next.distance-previous.distance)*fraction;
 const p=positionAt(lane,progress);
 const a=positionAt(lane,progress+(reverse?1:-1)*80),b=positionAt(lane,progress+(reverse?-1:1)*80);
 return {...p,id:lane.id+'/'+cycle,routeId:lane.id,name:lane.name,model:lane.model,length:lane.length,beam:lane.beam,
  heading:Math.atan2(b.y-a.y,b.x-a.x),speed:lane.knots*KNOT_TO_MPS,
  emergence:smooth(clamp(Math.min(progress,lane.distance-progress)/END_FADE_METRES,0,1))};
}

// The authoritative room clock picks the same ship and position for everyone.
export function cruiseTrafficAt(hour){
 const traffic=[];
 for(const lane of enabledLanes){
  const pass=cruisePassAt(lane,hour);
  if(pass)traffic.push(pass);
 }
 return traffic;
}
export function nearbyCruiseTraffic(state, range=CRUISE_DRAW_RANGE){
 const traffic=[];
 for(const ship of cruiseTrafficAt(state.worldHour??state.hour)){
  const distance=metres(ship,state);
  if(distance>=range)continue;
  const opacity=ship.emergence*smooth(clamp((range-distance)/300,0,1));
  if(opacity>.005)traffic.push({...ship,distance,opacity});
 }
 return traffic;
}
