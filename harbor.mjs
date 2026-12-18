import {boatById} from './catalog.mjs?v=0.18.132';
import {isLand,DUTCH_QUAY,SERVICE_ONLY_QUAYS} from './world.mjs?v=0.18.132';
import {planSeaRoute} from './navigation.mjs?v=0.18.132';
// Shared frame on the new geographic quay. Positive inland points onto its apron.
export const QUAY=DUTCH_QUAY;
export function quayPoint(along=0,inland=0,quay=QUAY){return{x:quay.x+quay.tx*along-quay.ty*inland,y:quay.y+quay.ty*along+quay.tx*inland};}
const berthOffsets=[0,68,-68,-136,-204,-272];
const slotsAt=quay=>quay.berthOffsets||berthOffsets;
const slotInset=(quay,offset)=>quay===QUAY&&offset===68?17:quay.inset||12;
const quayBerths=quay=>slotsAt(quay).map(along=>({...quayPoint(along,-slotInset(quay,along),quay),heading:quay.heading}));
export const BERTHS=quayBerths(QUAY);
export const BERTH=BERTHS[0];
export const PORT_QUAYS=[QUAY];
const serviceBerths=new Map(SERVICE_ONLY_QUAYS.map(q=>[q.id,quayBerths(q)]));
export const berthsAt=quay=>quay===QUAY?BERTHS:serviceBerths.get(quay?.id)||[];
const bowDock=boat=>boat.bowDock===true;
const hullAt=s=>boatById(s.career?.boat??s.boat);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
const across=(p,q)=>(p.x-q.x)*q.ty-(p.y-q.y)*q.tx;
const along=(p,q)=>(p.x-q.x)*q.tx+(p.y-q.y)*q.ty;
// Keep landing/fleet/home/rescue at Dutch. Only player service-berthing uses the second area.
export function nearestQuay(){return QUAY;}
export const nearestServiceQuay=s=>SERVICE_ONLY_QUAYS.reduce((nearest,q)=>distance(s,q)<distance(s,nearest)?q:nearest,QUAY);
export const serviceOnlyQuayAt=s=>s?SERVICE_ONLY_QUAYS.find(q=>distance(s,q)<=q.range):undefined;
export const serviceApproach=quay=>quayPoint(0,-95,quay);
export const isDockingJob=job=>job?.kind==='unload'||job?.kind==='serviceDock';

function berthPose(boat,quay,index){
 const slot=berthsAt(quay)[index],offset=slotsAt(quay)[index];
 if(!bowDock(boat)){
  if(!boat.offshore)return slot;
  const inland=-slotInset(quay,offset)-Math.max(0,boat.beam*.55-7.5);
  return {...quayPoint(offset,inland,quay),heading:quay.heading};
 }
 // Keep the entire conservative hull just outside the original slot's working edge.
 const bowClearance=(quay===QUAY&&index===1?10:4);
 return {...quayPoint(offset,-boat.length*.55-bowClearance,quay),heading:quay.heading+Math.PI/2};
}

function berthSlot(saved,boat){
 if(!saved)return null;
 const quay=nearestServiceQuay(saved);
 if(distance(saved,quay)>350||quay.maxLength&&boat.length>quay.maxLength)return null;
 const slots=berthsAt(quay);
 const index=slots.findIndex((slot,i)=>distance(saved,slot)<.1||(bowDock(boat)||boat.offshore)&&distance(saved,berthPose(boat,quay,i))<.1);
 return index<0?null:{quay,index};
}

// A mooring's center depends on the hull; server claims must use the same key
// for bow-in and alongside positions in the same slot (including old clients).
export function canonicalBerth(saved,boatId){
 const slot=berthSlot(saved,boatById(boatId));
 return slot?berthsAt(slot.quay)[slot.index]:saved;
}

export function restoreBerth(saved,boatId){
 const boat=boatById(boatId),slot=berthSlot(saved,boat);
 if(slot)return berthPose(boat,slot.quay,slot.index);
 if(distance(saved,quayPoint(68,-12))<.1)return berthPose(boat,QUAY,1);
 for(const quay of PORT_QUAYS){
  const old=[0,50,-50,-100,-150,-200].findIndex(u=>distance(saved,quayPoint(u,quay===QUAY?-6:-7,quay))<.1);
  if(old>=0)return berthPose(boat,quay,old);
 }
 return null;
}

export function chooseBerth(s,boats=[],quay=QUAY){
 const boat=hullAt(s),slots=berthsAt(quay),preferred=berthSlot(s.moored,boat);
 if(quay.maxLength&&boat.length>quay.maxLength)return null;
 const order=slots.map((_,i)=>i);
 if(preferred?.quay===quay)order.unshift(...order.splice(preferred.index,1));
 const occupied=boats.map(o=>({o,hull:hullAt(o),claim:canonicalBerth(o.berth||o.moored||o.dockApproach?.berth,o.boat)}));
 for(const i of order){
  const b=berthPose(boat,quay,i);
  if(vesselIntersectsHarbor({...s,...b})||occupied.some(({o,hull,claim})=>
   distance(o,b)<=Math.max(45,(boat.length+hull.length)*.55)||claim&&distance(claim,slots[i])<40))continue;
  return b;
 }
 return null;
}

const DOCK_PACE=1.65,CAST_OFF_PACE=1.55;
// Only real geographic land and piers obstruct navigation; the retired timber docks have no hitboxes.
export function vesselIntersectsHarbor(s){const boat=hullAt(s),c=Math.cos(s.heading),n=Math.sin(s.heading),hx=boat.length*.55,hz=boat.beam*.55;for(const u of [-hx,0,hx])for(const v of [-hz,0,hz])if(isLand(s.x+c*u-n*v,s.y+n*u+c*v))return true;return false;}

function clearDockLeg(s,from,to){
 const d=distance(from,to),turn=angle(to.heading-from.heading);
 const count=Math.max(1,Math.ceil(d/2),Math.ceil(Math.abs(turn)/(Math.PI/36)));
 for(let i=0;i<=count;i++){
  const t=i/count;
  if(vesselIntersectsHarbor({...s,x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t,heading:from.heading+turn*t}))return false;
 }
 return true;
}

export function buildDockRoute(s,berth){
 const boat=hullAt(s),bow=bowDock(boat);
 const quay=nearestServiceQuay(berth||(bow?s:BERTH));
 if(!berth)berth=berthPose(boat,quay,0);
 else if(bow||boat.offshore)berth=restoreBerth(berth,boat.id)||berth;
 const legs=[];let at={x:s.x,y:s.y,heading:s.heading},safe=true;
 const add=(x,y,h,label)=>{
  const d=Math.hypot(x-at.x,y-at.y),turn=angle(h-at.heading);
  if(d<.01&&Math.abs(turn)<.01)return;
  const to={x,y,heading:at.heading+turn},duration=Math.max(1.5*d/1.7,Math.abs(turn)/.23,1)/DOCK_PACE;
  if((quay.serviceOnly||bow||boat.offshore)&&safe&&!clearDockLeg(s,at,to))safe=false;
  legs.push({from:{...at},to,duration,label});at=to;
 };
 const opening=bow?'Lining up bow-first':'Aligning alongside the quay',
  closing=bow?'Berthing bow-first':'Closing alongside the quay',
  localU=along(s,quay)-along(berth,quay),localN=across(s,quay);
 if(distance(s,berth)<.01&&Math.abs(angle(s.heading-berth.heading))<.01)
  return [{from:at,to:{...at},duration:.01,label:'Securing mooring lines'}];
 if(Math.abs(localU)<(bow?.1:1)&&localN>=(bow?across(berth,quay)-.01:11.9)&&Math.abs(angle(s.heading-berth.heading))<.03){
  add(berth.x,berth.y,berth.heading,closing);if(safe)return legs;
  legs.length=0;at={x:s.x,y:s.y,heading:s.heading};safe=true;
 }
 // Move away from shore before turning. A landing vessel on the centerline
 // reverses straight out; only an unaligned vessel needs thruster assist.
 const escape=Math.max(0,70-localN);
 if(escape>0)add(at.x+quay.ty*escape,at.y-quay.tx*escape,at.heading,'Clearing the quay');
 const staging=quayPoint(along(berth,quay),-75,quay),route=planSeaRoute(at,staging);
 if(!route||!safe)return [];
 for(const waypoint of route){const heading=Math.atan2(waypoint.y-at.y,waypoint.x-at.x);if(distance(waypoint,at)>.1){add(at.x,at.y,heading,'Aligning clear of the quay');add(waypoint.x,waypoint.y,heading,'Approaching the service quay');}}
 add(at.x,at.y,berth.heading,opening);add(berth.x,berth.y,berth.heading,closing);return safe?legs:[];
}
export function dockRouteDuration(route){return route.reduce((sum,l)=>sum+l.duration,0);}
export function dockingPose(route,elapsed){let time=elapsed;for(const leg of route){if(time>leg.duration){time-=leg.duration;continue;}const t=Math.max(0,Math.min(1,time/leg.duration)),u=t*t*(3-2*t),a=leg.from,b=leg.to,dx=b.x-a.x,dy=b.y-a.y,heading=a.heading+(b.heading-a.heading)*u;return {x:a.x+dx*u,y:a.y+dy*u,heading,speed:(dx*Math.cos(heading)+dy*Math.sin(heading))*6*t*(1-t)/leg.duration};}return {...(route.at(-1)?.to||BERTH),speed:0};}

export function dockingStage(route,elapsed){let time=elapsed;for(const leg of route){if(time>leg.duration){time-=leg.duration;continue;}return leg.label||'Approaching the unloading berth';}return 'Securing mooring lines';}

// Pilot/thruster assist: move broadside offshore before allowing a turn.
export function castOffPosition(s){
 const quay=nearestServiceQuay(s);
 const boat=hullAt(s),offshore=across(s,quay);
 if(!berthSlot(s,boat)&&(Math.min(...berthsAt(quay).map(b=>distance(s,b)))>120||offshore>Math.max(25,boat.length*.7)))return null;
 for(let d=12;d<=140;d+=2){const at={...s,x:s.x+quay.ty*d,y:s.y-quay.tx*d};let clear=true;
  for(let a=0;a<Math.PI*2;a+=Math.PI/24)if(vesselIntersectsHarbor({...at,heading:a})){clear=false;break;}
  if(clear){
   const target={x:at.x,y:at.y,heading:Math.atan2(-quay.tx,quay.ty)};
   if(!quay.serviceOnly&&!bowDock(boat)&&!boat.offshore||clearDockLeg(s,s,{...target,heading:s.heading})&&clearDockLeg(s,{...target,heading:s.heading},target))return target;
  }
 }
 return null;
}
// Three pilot-assisted phases: let go, translate broadside, then turn in clear water.
export function buildCastOffRoute(s,target=castOffPosition(s)){if(!target)return [];const start={x:s.x,y:s.y,heading:s.heading},sideways={x:target.x,y:target.y,heading:s.heading},end={...target,heading:s.heading+angle(target.heading-s.heading)};return [{from:start,to:{...start},duration:2/CAST_OFF_PACE,label:'Letting go mooring lines'},{from:{...start},to:sideways,duration:Math.max(8,Math.hypot(target.x-s.x,target.y-s.y)*1.5)/CAST_OFF_PACE,label:bowDock(hullAt(s))&&Math.abs(angle(target.heading-s.heading))>Math.PI*.98?'Backing away from the quay':'Moving clear of the quay'},{from:{...sideways},to:end,duration:Math.max(4,Math.abs(end.heading-start.heading)/.12)/CAST_OFF_PACE,label:'Turning toward open water'}];}
