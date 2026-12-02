import {rackFootprints,potBounds} from './vessel-style.mjs?v=0.18.125';
import {fishingHullProfile,isLongwake,isSkybridge,isNightglass,workX,isSplitBow} from './vessel-profile.mjs?v=0.18.125';
import {hasDualCranes,hasRotaryCrane,isDeepwell} from './crane-style.mjs?v=0.18.125';
import {crewStations,crewAction} from './crew-stations.mjs?v=0.18.125';
import {haulerRunning} from './line-hauler.mjs?v=0.18.125';
import {walkableDeck,routeOnDeck,canStand,clearSegment,CREW_SPACING,crewCabin} from './deck-layout.mjs?v=0.18.125';
const jobs={
 secure:{label:'Lashing pots to transport racks',duration:12,targets:[]},
 undock:{label:'Letting go mooring lines',duration:30,targets:[[-10.8,2.8],[-3.8,2.8],[-.45,1.1]]},
 deploy:{label:'Setting pot',duration:14,targets:[[-3.8,2.65],[-5.2,1.5],[-.45,1.2]]},
 netSet:{label:'Setting salmon net',duration:28,targets:[]},
 netHaul:{label:'Hauling salmon net',duration:52,targets:[]},
 haul:{label:'Hauling pot',duration:32,targets:[[-3.8,2.65],[-3.4,1.2],[-.45,1.05]]},
 unload:{label:'Unloading catch',duration:11,targets:[[-10.8,1.5],[-7.8,1.5],[-3.6,1.5]]},
 fuel:{label:'Bunkering diesel',duration:9,targets:[[-.7,2.9],[-3.4,1.5],[-6.2,1.5]]},
 deice:{label:'Crew chipping ice off the deck',duration:24,targets:[]},
 repair:{label:'Repairing hull',duration:12,targets:[[-3.8,2.8],[-10.8,1.6],[-2.5,-2.9]]},
 upgrade:{label:'Installing equipment',duration:12,targets:[[-.45,1.0],[-4.5,1.5],[-2.5,-2.9]]}
};
const homes=[[-6,1.5],[-4,1.5],[-.45,1.65]];
export function createCrew(){return {members:homes.map(([x,z],i)=>({x,z,heading:i?Math.PI:0,velocity:0,phase:i*2.1,moving:false,working:false,route:[],home:[x,z],role:i,idle:0,patrol:0,hidden:false,resting:false,restUntil:0,nextRest:65+i*22,blocked:0,sick:null,sickTime:0})),pots:8,job:null,elapsed:0,cruise:0,rough:0,nextSick:150,sickCount:0,door:0,workTime:0,label:'Deck crew standing by',lastActivity:0};}
function syncLayout(crew,options){
 const design=options.design||crew.design||{},count=options.deck??crew.pots;
 const key=[design.id,design.hullStyle,count].join('/');
 if(crew.layoutKey===key)return;
 const newHull=crew.design?.id!==design.id||crew.design?.hullStyle!==design.hullStyle;
 const ready=(hasDualCranes(design)||hasRotaryCrane(design)||isDeepwell(design)||isSkybridge(design)||isNightglass(design)||isLongwake(design)||isSplitBow(design))&&newHull?crewStations(design,{kind:'deploy'}):null;
 crew.layoutKey=key;crew.design=design;crew.pots=count;
 for(const m of crew.members){
  if(newHull){
   const station=ready&&m.role<(isNightglass(design)||isSplitBow(design)?3:hasDualCranes(design)||isDeepwell(design)||isLongwake(design)?2:1)?ready[m.role]:null;
   m.home=station?.target||homes[m.role];
   // A new hull has its own watch: stage the two operators beside their own
   // controls rather than making them cross loaded racks during the first lift.
   if(station&&canStand(...m.home,count,false,design)){
    [m.x,m.z]=m.home;
    m.heading=Math.atan2(station.face[1]-m.z,station.face[0]-m.x);
    m.route=[];m.target=null;m.hidden=false;m.resting=false;m.exiting=false;
   }
  }
  const door=m.hidden||m.resting||m.exiting;
  if(!canStand(m.x,m.z,count,door,design)){
   let closest=null;
   for(const node of walkableDeck(count,design)){
    const d=Math.hypot(m.x-node.x,m.z-node.z);
    if((!closest||d<closest.d)&&!crew.members.some(p=>p!==m&&!p.hidden&&Math.hypot(p.x-node.x,p.z-node.z)<CREW_SPACING))closest={...node,d};
   }
   if(closest){m.x=closest.x;m.z=closest.z;m.route=[];m.hidden=false;}
  }
  if(m.target)assign(crew,m,m.target);
 }
}
function assign(crew,m,target,avoid=false){
 const people=avoid?crew.members.filter(p=>p!==m&&!p.hidden):[],door=m.hidden||m.resting||m.exiting,design=crew.design||{};
 if(!canStand(...target,crew.pots,door,design)){
  let nearest=null;
  for(const {x,z} of walkableDeck(crew.pots,design)){
   const d=Math.hypot(x-target[0],z-target[1]);
   if((!nearest||d<nearest.d)&&people.every(p=>Math.hypot(p.x-x,p.z-z)>=CREW_SPACING+.03))nearest={x,z,d};
  }
  if(nearest)target=[nearest.x,nearest.z];
 }
 m.target=target;
 m.route=Math.hypot(m.x-target[0],m.z-target[1])<.015?[]:routeOnDeck([m.x,m.z],target,crew.pots,people,door,design);
 m.blocked=0;
}
export function commandCrew(crew,kind,options={}){
 const job=jobs[kind];if(!job)return false;
 syncLayout(crew,options);
 const fishing=['deploy','haul','netSet','netHaul','secure'].includes(kind);
 let stations=fishing?crewStations(crew.design,{...options.operation,kind}):null;
 if(stations){
  if(kind==='secure')for(let i=0;i<2;i++)stations[i]={task:'watch',target:crew.members[i].home,face:null};
  const candidates=[],[lashX,lashZ]=fishingHullProfile(crew.design)?stations[2].target:[-4,1.25];
  for(const p of rackFootprints(crew.pots,crew.design)){
   const b=potBounds(p);
   for(const [x,z]of [[b.max[0]+.3,p.z],[b.min[0]-.3,p.z],[p.x,b.max[2]+.3],[p.x,b.min[2]-.3]])if(canStand(x,z,crew.pots,false,crew.design)&&!stations.slice(0,2).some(s=>Math.hypot(s.target[0]-x,s.target[1]-z)<CREW_SPACING+.1))candidates.push({task:'lash',target:[x,z],face:[p.x,p.z],distance:Math.hypot(x-lashX,z-lashZ)});
  }
  candidates.sort((a,b)=>a.distance-b.distance);
  const reach=crew.members[2],reachable=candidates.find(c=>routeOnDeck([reach.x,reach.z],c.target,crew.pots,[],reach.hidden||reach.resting||reach.exiting,crew.design).length);
  if(reachable)stations[2]=reachable;
 }
 if(kind==='deice')stations=[[-3.2,2.85,3.5],[-7.3,-2.8,-3.5],[-10.4,2.65,3.5]].map(([x,z,edge])=>({
  task:'ice',target:[workX(crew.design,x),z],face:[workX(crew.design,x-.15),edge]
 }));
 crew.job={...job,kind,live:!!options.operation,operation:options.operation,targets:stations?stations.map(s=>s.target):job.targets};crew.workTime=0;crew.label=job.label;crew.cruise=0;crew.members.forEach((m,i)=>{m.task=stations?.[i].task;m.face=stations?.[i].face;m.exiting=m.hidden;m.resting=false;m.sick=null;m.working=false;m.winchClearance=null;m.pendingWorkTarget=fishing&&i===2?crew.job.targets[i]:null;assign(crew,m,m.pendingWorkTarget?m.home:crew.job.targets[i]);});return true;}
function finishWork(crew){crew.securePending=!!crew.job?.live&&['deploy','haul','netHaul'].includes(crew.job.kind);crew.job=null;crew.label='Clearing the deck';for(const m of crew.members){m.working=false;m.task=null;m.face=null;m.winchClearance=null;assign(crew,m,m.home);}}

function stepBackFromWinch(crew,m){
 const station=m.target,face=m.face;
 // Keep the operator facing the loaded line while backing a step inboard.
 // If the aisle is blocked, brace in place rather than jump through the rack.
 const away=Math.atan2(m.z-face[1],m.x-face[0]);
 const peers=crew.members.filter(p=>p!==m&&!p.hidden);
 m.winchClearance={station};
 for(const step of [.91,.70,.53])for(const offset of [0,.38,-.38,.8,-.8,1.25,-1.25,1.57,-1.57]){
  const dir=away+offset,dx=Math.cos(dir)*step,dz=Math.sin(dir)*step,target=[m.x+dx,m.z+dz];
  if(Math.abs(target[1])>=Math.abs(m.z)-.10||!clearSegment([m.x,m.z],target,crew.pots,false,crew.design))continue;
  if(peers.some(p=>{
   const f=Math.max(0,Math.min(1,((p.x-m.x)*dx+(p.z-m.z)*dz)/(step*step)));
   return Math.hypot(p.x-m.x-f*dx,p.z-m.z-f*dz)<CREW_SPACING+.035
    ||p.target&&Math.hypot(p.target[0]-target[0],p.target[1]-target[1])<CREW_SPACING+.035;
  }))continue;
  m.target=target;m.route=[target];m.blocked=0;
  return;
 }
}
function tick(crew,dt,waves,options){
 syncLayout(crew,options);
 const cabin=crewCabin(crew.design),profile=fishingHullProfile(crew.design),cabinX=x=>workX(crew.design,x);
 const direction=cabin.direction??1,doorOffset=x=>direction*(cabinX(x)-cabin.faceX),sickTarget=profile?[-10.6,Math.min(2.9,profile.stations[1][1]-.65)]:[-10.9,2.9];
 if(crew.job?.live&&options.operation===null)finishWork(crew);if(crew.securePending&&!options.operation){crew.securePending=false;commandCrew(crew,'secure',{design:crew.design,deck:crew.pots});}
 if(crew.job&&crew.members.slice(0,2).every(m=>m.working))for(const m of crew.members)if(m.pendingWorkTarget){const target=m.pendingWorkTarget;m.pendingWorkTarget=null;assign(crew,m,target);}
 crew.elapsed+=dt;const speed=Math.abs(options.speed||0),cruising=!crew.job&&speed>2;
 crew.cruise=cruising?crew.cruise+dt:0;crew.rough=waves>4&&speed>1&&!crew.job?crew.rough+dt:0;
 const pace=2.1*Math.min(2,options.pace||1)/(1+waves*.11);
 const loadedFault=haulerRunning(options.operation)&&['patched','failed'].includes(options.winchStage);
 for(const m of crew.members){
  if(m.task==='winch'){
   if(loadedFault&&m.working&&!m.winchClearance&&m.face&&m.target)stepBackFromWinch(crew,m);
   else if(!loadedFault&&m.winchClearance){
    const {station}=m.winchClearance;m.winchClearance=null;
    assign(crew,m,station,true);
   }
  }
  // Central working cranes have a dedicated watch at their fixed console.
  const craneWatch=(hasRotaryCrane(crew.design)||isDeepwell(crew.design)||isSkybridge(crew.design)||isNightglass(crew.design)||isLongwake(crew.design)||isSplitBow(crew.design))&&m.role===0;
  if(!crew.job&&!m.sick&&!craneWatch){
   if(m.hidden&&m.resting&&m.restUntil>0&&crew.elapsed>=m.restUntil){m.exiting=true;m.resting=false;assign(crew,m,m.home);}
   if(cruising&&crew.cruise>m.nextRest&&!m.resting&&!m.hidden&&crew.members.filter(p=>p.resting).length<2&&!crew.members.some(p=>p.exiting||(p.resting&&!p.hidden))){m.resting=true;m.restUntil=0;m.nextRest=crew.cruise+120+m.role*19;assign(crew,m,[cabin.insideX,cabin.z]);}
   if(!m.resting&&!m.hidden&&!m.route.length){m.idle+=dt;if(m.idle>10+m.role*3){m.idle=0;m.patrol++;const stops=[[-9.5,1.5],[-4,2.5],[cabin.faceX-.35*direction,profile?cabin.z-.3:1.1],m.home];assign(crew,m,stops[(m.patrol+m.role)%stops.length],true);}}
  }
  if(!craneWatch&&!crew.job&&crew.rough>=crew.nextSick&&!crew.members.some(p=>p.sick)&&!m.hidden&&!m.resting&&m.role===crew.sickCount%3){m.sick='walking';crew.sickCount++;crew.nextSick=crew.rough+240+m.role*31;assign(crew,m,sickTarget);}
  if(m.sick==='retching'){m.sickTime+=dt;m.heading=Math.PI/2;if(m.sickTime>=7){m.sick=null;m.sickTime=0;assign(crew,m,m.home);}}
  if(!m.route.length&&m.target&&Math.hypot(m.x-m.target[0],m.z-m.target[1])>.25){m.blocked+=dt;if(m.blocked>.65)assign(crew,m,m.target,true);}
  m.moving=false;const targetPace=m.route.length?Math.min(pace,Math.max(.35,Math.hypot(m.route.at(-1)[0]-m.x,m.route.at(-1)[1]-m.z)*2.5)):0;m.velocity+=(targetPace-m.velocity)*(1-Math.exp(-dt*6));let budget=m.velocity*dt;
  while(m.route.length&&budget>0){if((m.resting||m.exiting)&&doorOffset(m.x)>-.85&&Math.abs(m.z-cabin.z)<.5&&crew.door<.9)break;const [x,z]=m.route[0],dx=x-m.x,dz=z-m.z,d=Math.hypot(dx,dz);if(d<.015){m.route.shift();continue;}const travel=Math.min(d,budget),nx=m.x+dx/d*travel,nz=m.z+dz/d*travel,visible=isSplitBow(crew.design)
    ?nx<cabin.hideX||nx>profile.cabin.bow||Math.abs(nz-cabin.z)>.54
    :direction*(cabinX(nx)-cabin.hideX)<0||direction===-1&&Math.abs(nz-cabin.z)>.57;
   if(visible&&crew.members.some(p=>p!==m&&!p.hidden&&Math.hypot(p.x-nx,p.z-nz)<CREW_SPACING)){m.blocked+=dt;break;}
   if(!canStand(nx,nz,crew.pots,m.hidden||m.resting||m.exiting,crew.design||{})){m.blocked+=dt;break;}
   const turn=(m.winchClearance?Math.atan2(m.face[1]-nz,m.face[0]-nx):Math.atan2(dz,dx))-m.heading;m.heading+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*9);m.x=nx;m.z=nz;if(doorOffset(m.x)<-.9)m.exiting=false;m.hidden=!visible;m.phase+=travel*3.8;budget-=travel;m.moving=true;m.blocked=0;if(travel===d)m.route.shift();
  }
  if(m.blocked>.65&&m.target)assign(crew,m,m.target,true);
  if(m.resting&&Math.abs(m.x-cabin.insideX)<.2&&Math.abs(m.z-cabin.z)<.25&&!m.route.length){if(!m.hidden)m.hidden=true;if(!m.restUntil||m.restUntil<crew.elapsed)m.restUntil=crew.elapsed+40+m.role*12;}
  if(m.sick==='walking'&&!m.route.length&&m.target&&Math.hypot(m.x-m.target[0],m.z-m.target[1])<.2){m.sick='retching';m.sickTime=0;}
  m.working=!!crew.job&&!m.winchClearance&&!m.pendingWorkTarget&&!m.hidden&&!m.route.length&&!m.moving&&m.target&&Math.hypot(m.x-m.target[0],m.z-m.target[1])<.25;if(m.working)m.heading=m.face?Math.atan2(m.face[1]-m.z,m.face[0]-m.x):crew.job.kind==='repair'&&m.role===2?-Math.PI/2:Math.PI/2;
 }
 const doorWanted=crew.members.some(m=>(m.exiting||(m.resting&&m.restUntil===0))&&doorOffset(m.x)>-1.2&&Math.abs(m.z-cabin.z)<1.1);crew.door+=(Number(doorWanted)-crew.door)*(1-Math.exp(-dt*6));
 if(crew.job&&crew.members.every(m=>!m.route.length&&!m.hidden)){crew.workTime+=dt;if(!crew.job.live&&crew.workTime>=crew.job.duration)finishWork(crew);}
 if(!crew.job){const resting=crew.members.filter(m=>m.hidden).length;crew.label=crew.members.some(m=>m.sick==='retching')?'A deckhand is seasick':resting?`${resting} resting in the cabin · watch on deck`:waves>3.5?'Bracing in heavy seas':'Deck crew standing by';}
}
export function stepCrew(crew,dt,waves=0,options={}){dt=Math.max(0,Math.min(dt,1.5));const count=Math.ceil(dt/.05);for(let i=0;i<count;i++)tick(crew,dt/count,waves,options);return crew;}
export function crewPose(m,time,waves,job=null){const swing=m.moving?Math.sin(m.phase):0,phase=job?job.elapsed/job.duration:0,sequence=job?.grapple?Math.max(0,(phase-.3)/.7):phase,sorting=job?.kind==='haul'&&sequence>.45&&sequence<.8,action=m.task==='ice'?'ice':m.task?crewAction(m.task,job):null,active=m.working&&action!=='watch',work=active?Math.sin(time*(action==='lash'?2.7:2.1)+m.role*1.7):0,sick=m.sick==='retching';return {bob:m.moving?Math.abs(Math.sin(m.phase))*.035:Math.sin(time*.9+m.role)*.008,lean:m.winchClearance?.14+Math.sin(time*1.4)*.03:sick?-.65-Math.max(0,Math.sin(m.sickTime*3))*.16:m.moving?-.09:active?-(action==='lash'?.3:action==='controls'?.06:.12)-work*.045:Math.sin(time*.8+m.role)*waves*.009,leg:swing*.48,knee:m.moving?Math.max(0,-swing)*.6:0,action,arm:sick?.85:active?(action==='throw'?-.4+phase/.12*2.7:action==='controls'?.45+work*.07:action==='lash'?.85+work*.25:action==='ice'?1.03+work*.94:1.1+work*.3):-swing*.42,brace:m.winchClearance?.65:!m.moving&&!m.working?Math.min(.55,waves*.08):0};}
