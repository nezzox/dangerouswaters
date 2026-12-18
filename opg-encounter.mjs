import {clearWater,inWorld} from './world.mjs?v=0.18.132';
import {opgRadio} from './opg-radio.mjs?v=0.18.132';

export const OPG_HOLD_SECONDS=300;
const ODDS=.05, EXIT_RANGE=1800, DISTANT_SECONDS=49;
const active=new WeakMap(),pending=new WeakMap();
const range=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const blend=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
const point=(p,t)=>blend(blend(p[0],p[1],t),blend(p[1],p[2],t),t);
function pose(path,t,reverse=false){
 const p=point(path,t),a=blend(path[0],path[1],t),b=blend(path[1],path[2],t);
 return {...p,heading:Math.atan2(b.y-a.y,b.x-a.x)+(reverse?Math.PI:0)};
}
const safeWater=(x,y)=>inWorld(x,y)&&clearWater(x,y,24);
function safePath(path,water){
 return Array.from({length:65},(_,i)=>point(path,i/64)).every(p=>water(p.x,p.y));
}
function makeRoutes(s,water){
 const c=Math.cos(s.heading),d=Math.sin(s.heading);
 const at=(fwd,side)=>({x:s.x+c*fwd-d*side,y:s.y+d*fwd+c*side});
 const clearance=Math.max(34,Math.min(89,(s.opgBoatLength||30)*.53+20));
 for(const side of [1,-1]){
  const station=at(clearance,0);
  const approach=[at(EXIT_RANGE,side*850),at(clearance,side*245),station];
  const departure=[station,at(clearance,-side*245),at(EXIT_RANGE,-side*850)];
  if(safePath(approach,water)&&safePath(departure,water))return {approach,departure};
 }
}
const allowed=(s,e)=>e.room?s.opgNet?.room===e.room&&s.opgNet.owner:!s.multiplayerHasPeers;
export function opgMovementBlocked(s){const e=active.get(s);return e?.phase==='hold'&&allowed(s,e);}
export const opgNeedsStep=s=>active.has(s)||pending.has(s);
export const visibleOpg=s=>s.opgObserved??s.opgVessel;
const unsafe=(s,port)=>port||s.moored||s.overboard||s.tow||s.incident||s.hull<=0||s.deckJob?.kind==='undock'||s.deckJob?.kind==='unload';
function display(s,e,p){s.opgVessel={name:'OPG Watchkeeper',...p,phase:e.phase,room:e.room};}
function radio(s,text){s.opgSignal={text};}
function clear(s){delete s.opgVessel;delete s.opgSignal;active.delete(s);}
function holdPlot(s,e){
 const b=e.approach[2],dx=b.x-s.x,dy=b.y-s.y,len=Math.hypot(dx,dy);
 return len>=20&&len<=114&&(dx*Math.cos(s.heading)+dy*Math.sin(s.heading))/len>=.75;
}
// dt is actual unpaused play time, independent of the voyage speed setting.
export function tickOpg(s,dt,{random=Math.random,port=false,water=safeWater}={}){
 if(s.paused||!Number.isFinite(dt)||dt<=0)return;
 let e=active.get(s);
 if(port||s.moored){
  if(s.opgTrip){s.opgPriorTrip=s.opgTrip===2;s.opgTrip=0;}
 }
 if(!e){
  let candidate=pending.get(s);
  if(candidate){
   candidate.wait+=dt;
   if(unsafe(s,port)||(candidate.wait>7&&!s.opgNet?.owner)||s.opgNet?.room!==candidate.room){pending.delete(s);return;}
   if(!s.opgNet.owner)return;
   pending.delete(s);
  }else{
   if(unsafe(s,port)||s.opgTrip||s.deckJob?.kind!=='haul'||s.deckJob?.seaFind||s.career?.fishing!=='crab'||!Number.isFinite(s.heading))return;
   if(s.multiplayerHasPeers&&!s.opgNet)return; // Older relay: do not create unsynchronized events.
   s.opgTrip=1;
   if(s.opgPriorTrip||random()>=ODDS||s.opgNet?.busy)return;
   const routes=makeRoutes(s,water);
   if(!routes)return;
   candidate={...routes,seed:Math.min(2399,Math.floor(random()*2400))};
   if(s.multiplayerHasPeers){
    candidate.room=s.opgNet.room;candidate.wait=0;pending.set(s,candidate);s.opgRequest=candidate.room;
    return;
   }
  }
  e={...candidate,phase:'approach',time:0};
  active.set(s,e);s.opgTrip=2;
 }
 if(e.phase==='approach'){
  e.time=Math.min(DISTANT_SECONDS,e.time+dt);
  const q=e.time/DISTANT_SECONDS,t=q*(2-q),p=pose(e.approach,t);
  display(s,e,p);
  if(unsafe(s,port)||!allowed(s,e)||range(s,e.approach[2])>200){
   e.phase='return';e.returnAt=t;e.time=0;delete s.opgSignal;return;
  }
  if(e.time<DISTANT_SECONDS)return;
  e.time=0;
  if(holdPlot(s,e)){e.phase='hold';s.speed=0;s.throttle=0;s.rudder=0;s.desiredKnots=0;display(s,e,p);}
  else e.phase='depart';
  return;
 }
 if(e.phase==='hold'){
  if(!unsafe(s,port)&&allowed(s,e)&&holdPlot(s,e)&&e.time<OPG_HOLD_SECONDS){
   const line=e.time<18?-1:Math.min(5,Math.floor((e.time-18)/50));
   if(e.visibleLine!==line){e.visibleLine=line;radio(s,line<0?'Fishing vessel, this is Ocean Preservation Group. Hold your position.':opgRadio(e.seed,line));}
   e.time=Math.min(OPG_HOLD_SECONDS,e.time+dt);
   if(e.time<OPG_HOLD_SECONDS)return;
  }
  e.phase='depart';e.time=0;
  s.desiredKnots=0;
  radio(s,'OPG Watchkeeper signing off. We are clearing your bow.');
  display(s,e,pose(e.departure,0));
  return;
 }
 if(e.phase==='depart'||e.phase==='return'){
  e.time+=dt;
  const returning=e.phase==='return';
  const q=Math.min(1,e.time/DISTANT_SECONDS);
  const t=returning?Math.max(0,e.returnAt-q):q*(.28+.72*q);
  if((returning&&t===0)||(!returning&&t===1)){clear(s);return;}
  display(s,e,pose(returning?e.approach:e.departure,t,returning));
  if(e.time>=12)delete s.opgSignal;
 }
}
