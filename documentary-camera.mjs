import {canStand,clearSegment,routeOnDeck,walkableDeck} from './deck-layout.mjs?v=0.18.132';
import {crewStations} from './crew-stations.mjs?v=0.18.132';

const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const clamp=n=>Math.max(0,Math.min(1,n));
function filmPoints(design,deck,job,peers){
 const stations=crewStations(design,job||{kind:'deploy'}),nodes=walkableDeck(deck,design);
 const action=stations[1]?.face??[-4,0];
 const wanted=[[-2.2,-2.8],[-8.9,1.9],[-6.3,-1.8],[-4.5,2.1]];
 const key=design.forwardWork||String(design.hullStyle).includes('bow')?
  wanted.map(([x,z])=>[-x,z]):wanted;
 const clear=nodes.filter(n=>peers.every(p=>Math.hypot(n.x-p.x,n.z-p.z)>=.70));
 const points=key.map(p=>[...clear].sort((a,b)=>d([a.x,a.z],p)-d([b.x,b.z],p))[0])
  .filter(Boolean).map(p=>[p.x,p.z]);
 const unique=points.filter((p,i)=>!points.slice(0,i).some(q=>d(q,p)<.65));
 return {points:unique,action};
}
export function cameraOperatorPose(motion,seconds,dt,design,deck,peers=[],job=null){
 const people=peers.filter(p=>!p.hidden&&Number.isFinite(p.x)&&Number.isFinite(p.z));
 if(!Number.isFinite(seconds)||!design)return null;
 const turn=Math.floor(seconds/11)+(job?.kind==='haul'?1:0),cut=design.id+'/'+deck+'/'+turn;
 if(cut!==motion.cut||!motion.point||!canStand(...motion.point,deck,false,design)){
  const {points,action}=filmPoints(design,deck,job,people);
  if(!points.length){motion.point=null;motion.route=[];return null;}
  if(!motion.point||!canStand(...motion.point,deck,false,design)){motion.point=points[0];motion.route=[];}
  const index=Math.max(0,turn)%points.length;
  for(let i=0;i<points.length;i++){
   const to=points[(index+i)%points.length];
   if(d(to,motion.point)<.65)continue;
   const route=routeOnDeck(motion.point,to,deck,people,false,design);
   if(route.length){motion.route=route;motion.target=to;break;}
  }
  motion.action=action;motion.cut=cut;
 }
 let walk=0,travel=Math.max(0,Math.min(.2,dt))*2.35;
 while(motion.route?.length&&travel>0){
  const to=motion.route[0],here=motion.point,left=d(here,to);
  if(left<.01){motion.route.shift();continue;}
  const step=Math.min(left,travel),next=here.map((v,i)=>v+(to[i]-v)*step/left);
  if(!clearSegment(here,next,deck,false,design)||people.some(p=>Math.hypot(p.x-next[0],p.z-next[1])<.52))break;
  motion.heading=Math.atan2(to[1]-here[1],to[0]-here[0]);motion.point=next;
  travel-=step;walk+=step;
  if(step>=left-.001)motion.route.shift();
 }
 const running=walk>.0001;
 if(!running){
  const face=motion.action??[0,0],angle=Math.atan2(face[1]-motion.point[1],face[0]-motion.point[0]);
  const turn=Math.atan2(Math.sin(angle-(motion.heading||0)),Math.cos(angle-(motion.heading||0)));
  motion.heading=(motion.heading||0)+turn*clamp(dt*4);
 }
 motion.stride=((motion.stride||0)+walk*6.6)%(Math.PI*2);
 return {x:motion.point[0],z:motion.point[1],heading:motion.heading||0,running,stride:motion.stride};
}
