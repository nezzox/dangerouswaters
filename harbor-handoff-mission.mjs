import {boatById} from './catalog.mjs?v=0.18.132';
import {vesselStats} from './career.mjs?v=0.18.137';
import {QUAY,restoreBerth,serviceApproach} from './harbor.mjs?v=0.18.132';
import {geoToWorld} from './world.mjs?v=0.18.132';
import {hullContact} from './vessel-collision.mjs?v=0.18.137';

const TENDER=boatById('boat-1-2');
const SPEED=3/1.94384, WINDOW=10, HOUR_SECONDS=45, TRANSFER_SECONDS=13;
const RUN=SPEED*WINDOW*HOUR_SECONDS, TURN=84, DAY_LENGTH=RUN+2*Math.PI*TURN;
const ZONES=[
 [-166.49,53.953,.44],[-166.48,53.966,-.28],[-166.46,53.97,.78],[-166.45,53.977,.21]
].map(([lon,lat,heading])=>({...geoToWorld(lon,lat),heading}));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const finite=n=>Number.isFinite(n)&&n>=0&&n<=1e8;
const clock=h=>((h-20)%24+24)%24;
const night=h=>clock(h)<WINDOW;
const routeIndex=id=>{
 let h=0x811c9dc5;
 for(const c of String(id??'').slice(0,128))h=Math.imul(h^c.charCodeAt(0),0x01000193);
 return (h>>>0)%ZONES.length;
};
const point=(p,label,labelSv)=>({x:p.x,y:p.y,label,labelSv});
const DUTCH=point(serviceApproach(QUAY),'Dutch Harbor','Dutch Harbor');
const failure=['The transfer charter expired before the component reached Dutch Harbor.','Tiden gick ut innan reservdelen kom fram till Dutch Harbor.'];
const done=m=>m.phase==='complete'||m.phase==='failed';

// The tender traverses a continuous stadium loop. The open night leg is
// straight at precisely 3 kn; the wide daytime turns stay inside offshore water.
export function handoffPoseAt(m,hour){
 const zone=ZONES[routeIndex(m.id)],clockHour=clock(hour);
 let u=clockHour*SPEED*HOUR_SECONDS,v=0,heading=0,speed=SPEED;
 if(clockHour>=WINDOW){
  const progress=(clockHour-WINDOW)/14*DAY_LENGTH,arc=Math.PI*TURN;
  speed=DAY_LENGTH/(14*HOUR_SECONDS);
  if(progress<arc){
   const th=progress/TURN;u=RUN+TURN*Math.sin(th);v=TURN*(1-Math.cos(th));heading=th;
  }else if(progress<arc+RUN){
   u=RUN-(progress-arc);v=2*TURN;heading=Math.PI;
  }else {
   const th=(progress-arc-RUN)/TURN;u=-TURN*Math.sin(th);v=TURN*(1+Math.cos(th));heading=Math.PI+th;
  }
 }
 const c=Math.cos(zone.heading),s=Math.sin(zone.heading);
 return {id:'remote-harbor-handoff',name:'F/V Night Relay',boat:TENDER.id,color:'#6e9a98',
  x:zone.x+c*(u-RUN/2)-s*v,y:zone.y+s*(u-RUN/2)+c*v,heading:angle(zone.heading+heading),
  speed,throttle:.34,lights:true,length:TENDER.length,beam:TENDER.beam,pots:[]};
}
function ready(s){
 return !s.paused&&!s.deckJob&&!s.tow&&!s.overboard&&!s.moored&&!s.autopilot&&
  (s.fuel??0)>0&&(s.hull??0)>0;
}
const names={port:{en:'port',sv:'babord'},starboard:{en:'starboard',sv:'styrbord'}};

export function handoffLimits(s,m,waves=0,relaxed=m.phase==='transfer'){
 const b=handoffPoseAt(m,s.hour),stats=vesselStats(s),c=Math.cos(b.heading),n=Math.sin(b.heading);
 const offsetX=s.x-b.x,offsetY=s.y-b.y,along=offsetX*c+offsetY*n;
 const side=m.side===1?1:-1,lateral=(-offsetX*n+offsetY*c)*side;
 const hullClearance=(stats.beam+TENDER.beam)/2,gap=lateral-hullClearance;
 const courseError=angle(s.heading-b.heading),speedError=s.speed-b.speed;
 const targetGap=hullClearance+5.6;
 const alongside={x:b.x-n*side*targetGap,y:b.y+c*side*targetGap};
 const windowOpen=night(s.hour),sideName=names[side<0?'port':'starboard'];
 let why='';
 if(!windowOpen)why='daylight';
 else if(waves>6.2)why='rough';
 else if(!ready(s))why='manual';
 else if(!Number.isFinite(gap)||Math.abs(along)>(relaxed?10:7)||gap<(relaxed?2:3)||gap>(relaxed?10:8)||
  hullContact(s,stats,b,TENDER))why='alongside';
 else if(!Number.isFinite(courseError)||Math.abs(courseError)>(relaxed?.23:.15))why='course';
 else if(!Number.isFinite(speedError)||s.speed<=.45||Math.abs(speedError)>(relaxed?.55:.33))why='speed';
 return {boat:b,alongside,windowOpen,sideName,gap,along,courseError,speedError,ready:!why,why};
}
function moveBoat(m,boat){
 if(m.handoffBoat)Object.assign(m.handoffBoat,boat);
 else m.handoffBoat=boat;
}
function pose(m,p){
 const stages=[[.21,'hook'],[.46,'lift'],[.73,'swing'],[.94,'lower'],[1,'secure']];
 let lo=0;
 for(const [hi,phase] of stages){
  if(p<=hi){m.pose={phase,progress:p,stageProgress:clamp((p-lo)/(hi-lo),0,1),side:m.side};return;}
  lo=hi;
 }
}
const courseWord=heading=>String(Math.round((heading*180/Math.PI+450)%360)%360).padStart(3,'0')+'°';
const weather=(s,ctx)=>ctx.weather?.waves??s.realWeather?.value?.waves??0;
function view(s,m,w=0){
 m.actions=[];m.via=[];
 if(m.phase==='return'){
  m.target=DUTCH;m.objective='Spare component secured. Deliver it at Dutch Harbor.';
  m.objectiveSv='Reservdelen är säkrad. Lämna av den i Dutch Harbor.';return;
 }
 if(!['intercept','transfer'].includes(m.phase)){m.target=null;return;}
 const limits=handoffLimits(s,m,w);moveBoat(m,limits.boat);
 const side=limits.sideName;
 const from=s.hour-clock(s.hour);
 const next=limits.windowOpen?limits.boat:handoffPoseAt(m,from+24);
 if(!limits.windowOpen){
  m.opensAt=from+24;
  m.target=point(next,'Night rendezvous · 20:00–06:00','Nattmöte · 20.00–06.00');
  m.objective='The tender is off-watch. Meet it between 20:00 and 06:00 (game time).';
  m.objectiveSv='Tendern är ur tjänst. Möt den mellan 20.00 och 06.00 (speltid).';
  return;
 }
 m.opensAt=from;
 m.target=point(limits.alongside,`Night Relay · ${side.en} side`,`Night Relay · ${side.sv}`);
 const course=courseWord(limits.boat.heading);
 if(m.phase==='transfer'){
  m.objective='Crane transfer in progress. Hold your course and speed alongside.';
  m.objectiveSv='Kranöverföring pågår. Håll kurs och fart längs tendern.';
  pose(m,clamp(m.transferSeconds/TRANSFER_SECONDS,0,1));return;
 }
 if(limits.why==='rough'){
  m.objective='Sea state is too rough for a safe crane transfer.';
  m.objectiveSv='Sjön är för grov för en säker kranöverföring.';
 }else{
  m.objective=`Come alongside Night Relay on its ${side.en} side. Match course ${course} and 3.0 kn under manual helm.`;
  m.objectiveSv=`Gå jämsides med Night Relay på dess ${side.sv}sida. Matcha kurs ${course} och 3,0 knop med manuell styrning.`;
 }
 if(limits.ready)m.actions=[{id:'transfer',label:'Start crane handoff',labelSv:'Påbörja kranöverföring'}];
}
function expire(s,m,ctx){
 if(done(m))return true;
 if(finite(s.hour)&&s.hour<m.deadline)return false;
 Object.assign(m,{phase:'failed',target:null,actions:[],via:[],handoffBoat:null,pose:null});
 ctx.fail(...failure);return true;
}
function start(s,m){
 const side=vesselStats(s).hauler==='port'?1:-1;
 Object.assign(m,{phase:'intercept',side,railHour:s.hour,transferSeconds:0,unstableSeconds:0,pose:null});
 view(s,m);return true;
}
function interrupt(s,m,ctx,en,sv){
 Object.assign(m,{phase:'intercept',transferSeconds:0,unstableSeconds:0,pose:null});
 view(s,m,weather(s,ctx));ctx.notify(en,sv);
}
function tick(s,m,dt,ctx){
 if(expire(s,m,ctx)||s.paused)return false;
 const elapsed=clamp((s.hour-(m.railHour??s.hour))*HOUR_SECONDS,0,2);
 m.railHour=s.hour;
 if(m.phase==='return'){
  if(s.hour-m.departedAt<=3)moveBoat(m,handoffPoseAt(m,s.hour));
  else m.handoffBoat=null;
  return true;
 }
 const w=weather(s,ctx);
 if(m.phase==='transfer'){
  const limits=handoffLimits(s,m,w,true);
  if(!limits.windowOpen){
   interrupt(s,m,ctx,'Daybreak paused the charter. Try again on the next night watch.','Gryningen avbröt uppdraget. Försök igen under nästa nattvakt.');
   return false;
  }
  if(limits.ready){
   m.unstableSeconds=0;m.transferSeconds=Math.min(TRANSFER_SECONDS,m.transferSeconds+elapsed);
   if(m.transferSeconds===TRANSFER_SECONDS){
    Object.assign(m,{phase:'return',departedAt:s.hour});moveBoat(m,limits.boat);pose(m,1);view(s,m,w);
    ctx.notify('Component aboard. Deliver it at Dutch Harbor.','Reservdelen är ombord. Lämna den i Dutch Harbor.');
    return true;
   }
  }else{
   m.unstableSeconds+=elapsed;
   if(m.unstableSeconds>=2){
    interrupt(s,m,ctx,'Transfer stopped. Regain a safe alongside position and try again.','Överföringen avbröts. Hitta tillbaka till ett säkert jämsidesläge och försök igen.');
    return false;
   }
  }
 }
 view(s,m,w);return true;
}
function act(s,m,ctx,choice){
 if(expire(s,m,ctx)||m.phase!=='intercept'||choice!=='transfer')return false;
 const w=weather(s,ctx);
 if(!handoffLimits(s,m,w).ready)return false;
 Object.assign(m,{phase:'transfer',transferSeconds:0,unstableSeconds:0,railHour:s.hour});view(s,m,w);
 return true;
}
function dock(s,m,port,ctx){
 if(expire(s,m,ctx)||m.phase!=='return'||port!=='dutch'||!s.moored||s.deckJob||
  dist(s,s.moored)>=1||dist(s.moored,QUAY)>=350||!restoreBerth(s.moored,s.career?.boat))return false;
 Object.assign(m,{phase:'complete',target:null,actions:[],via:[],handoffBoat:null,pose:null});ctx.complete(0);return true;
}
function read(raw){
 if(!raw||!['intercept','transfer','return'].includes(raw.phase)||![raw.acceptedAt,raw.deadline].every(finite)||
  raw.acceptedAt>=raw.deadline||raw.deadline-raw.acceptedAt>180)return null;
 const {phase,id,railHour,departedAt,transferSeconds,unstableSeconds,side}=raw;
 const hour=finite(railHour)?clamp(railHour,raw.acceptedAt,raw.deadline):raw.acceptedAt;
 const settled=phase==='return'&&finite(departedAt)&&departedAt>=raw.acceptedAt&&departedAt<=hour;
 if(phase==='return'&&!settled)return null;
 const transferring=phase==='transfer'&&night(hour)&&Number.isFinite(transferSeconds)&&transferSeconds>=0&&transferSeconds<TRANSFER_SECONDS;
 const m={...raw,id,phase:settled?'return':transferring?'transfer':'intercept',side:side===1?1:-1,
  railHour:hour,transferSeconds:settled?TRANSFER_SECONDS:transferring?transferSeconds:0,
  unstableSeconds:transferring&&Number.isFinite(unstableSeconds)?clamp(unstableSeconds,0,1.999):0,
  handoffBoat:null,pose:null,departedAt:settled?departedAt:null};
 view({hour,paused:true,x:0,y:0,speed:0},m);
 if(settled&&hour-departedAt<3){m.handoffBoat=handoffPoseAt(m,hour);pose(m,1);}
 return m;
}

export const HANDOFF_MISSIONS=Object.freeze({
 handoff:Object.freeze({name:'Midnight Handoff',nameSv:'Midnattsöverlämning',reward:1100000,duration:174,
  start,tick,act,dock,read})
});
