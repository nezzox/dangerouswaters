import {polygonContact, vesselFootprint} from './vessel-collision.mjs?v=0.18.138';

// RareCloud's market hour is a server-owned, persistent game clock. Unlike the
// smoothed HUD display it never extrapolates differently on each peer.
export function createIceClock(){
 let room=null,shared;
 return (roomId,serverHour,waitingForRoom=false)=>{
  if(room!==roomId){room=roomId;shared=undefined;}
  if(Number.isFinite(serverHour)&&serverHour>=0)shared=serverHour;
  return shared??(waitingForRoom?null:undefined);
 };
}

export const iceHour=s=>s.iceWorldHour===null?NaN:s.iceWorldHour??s.hour;

export function icePolygon(floe){
 const c=Math.cos(floe.heading),s=Math.sin(floe.heading);
 return floe.shape.map(p=>({x:floe.x+c*p.x-s*p.y,y:floe.y+s*p.x+c*p.y}));
}

const contacts=new WeakMap();
const lerp=(a,b,t)=>a+(b-a)*t;
const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const projection=(x,y,n)=>x*n.x+y*n.y;
const pose=(a,b,t,turn)=>({x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t),heading:a.heading+turn*t});

function sweep(start,end,stats,floe){
 const dx=end.x-start.x,dy=end.y-start.y,turn=angleDelta(start.heading,end.heading);
 const reach=stats.length*.6+stats.beam*.25+floe.radius;
 const t=Math.max(0,Math.min(1,((floe.x-start.x)*dx+(floe.y-start.y)*dy)/(dx*dx+dy*dy||1)));
 if(Math.hypot(start.x+t*dx-floe.x,start.y+t*dy-floe.y)>reach)return null;
 const shape=icePolygon(floe), overlap=point=>polygonContact(vesselFootprint(point,stats),shape);
 const embedded=overlap(start);
 if(embedded)return {t:0,safe:start,contact:embedded,embedded:true,after:overlap(end)};
 // Sample the motion at less than half the narrower colliding object.
 const n=Math.max(1,Math.ceil((Math.hypot(dx,dy)+Math.abs(turn)*stats.length*.65)/Math.max(.5,Math.min(2,stats.beam*.22,floe.radius*.3))));
 for(let i=1;i<=n;i++){
  const contact=overlap(pose(start,end,i/n,turn));
  if(!contact)continue;
  let lo=(i-1)/n,hi=i/n;
  for(let k=0;k<8;k++){const mid=(lo+hi)*.5;if(overlap(pose(start,end,mid,turn)))hi=mid;else lo=mid;}
  return {t:hi,safe:pose(start,end,lo,turn),contact};
 }
 return null;
}

export function resolveIceContact(s,start,stats,floes,dt){
 const vesselSpeed=Math.abs(s.speed||0),end={x:s.x,y:s.y,heading:s.heading},dx=end.x-start.x,dy=end.y-start.y;
 const prior=contacts.get(s);
 // Leave a small clearance before arming another impact against the same floe.
 if(prior&&!floes.some(f=>f.id===prior&&Math.hypot(end.x-f.x,end.y-f.y)<f.radius+stats.length*.62+stats.beam*.28+4))contacts.delete(s);
 let best;
 for(const floe of floes){
  const hit=sweep(start,end,stats,floe);
  if(!hit)continue;
  if(hit.embedded&&(!hit.after||hit.after.depth<hit.contact.depth-1e-4))continue;
  if(!best||hit.t<best.t)best={...hit,floe};
 }
 if(!best)return null;
 const {contact:{normal,depth},embedded,safe,floe}=best;
 const move=projection(dx,dy,normal);
 if(embedded&&Math.hypot(dx,dy)<1e-4&&Math.abs(angleDelta(start.heading,end.heading))<1e-4)return null;
 Object.assign(s,safe);
 if(embedded){s.x+=normal.x*(depth+.06);s.y+=normal.y*(depth+.06);}
 const forward=projection(Math.cos(end.heading),Math.sin(end.heading),normal);
 if(s.speed*forward<0||(!embedded&&Math.abs(forward)<.12))s.speed=0;
 if((s.desiredKnots||0)*forward<0||s.autopilot)s.desiredKnots=0;
 s.throttle=0;
 s.autopilot=null;
 s.skipperMission=null;
 const closing=Math.max(0,Math.min(vesselSpeed,-move/Math.max(dt,.001))+projection(floe.vx||0,floe.vy||0,normal));
 const damage=embedded||contacts.get(s)===floe.id?0:Math.min(28,Math.max(0,closing-.18)**1.55*(.23+floe.thickness*.88)/(stats.protection||1));
 contacts.set(s,floe.id);
 const side=projection(-Math.sin(end.heading),Math.cos(end.heading),normal);
 return {damage,side:side<0?1:-1};
}

export function iceOnLeg(from,to,stats,floes){
 const heading=Math.atan2(to.y-from.y,to.x-from.x),a={...from,heading},b={...to,heading};
 return floes.some(f=>!!sweep(a,b,stats,f));
}
