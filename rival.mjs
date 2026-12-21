import route from './rival-route.json?v=0.18.132' with {type:'json'};
import {boatById} from './catalog.mjs?v=0.18.132';
import {potSetPoint} from './storm-buoys.mjs?v=0.18.132';
import {nextPotNumber} from './pot-numbers.mjs?v=0.18.136';

export const RIVAL_DESIGN={...boatById('boat-9-7'),rival:true,length:100,beam:21,roll:.62,hauler:'starboard',potCapacity:100};
export const RIVAL_NAME='Viktor Volkov';
const {trips,slots,slotHours}=route,tripsById=new Map(trips.map(t=>[t.id,t]));
const history=[[0,0]];
for(const [id,rate] of slots){
 const [landed,earned]=history.at(-1),kg=tripsById.get(id).kg;
 history.push([landed+kg,earned+kg*rate]);
}
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v)),ease=t=>t*t*(3-2*t);
const mixHeading=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
const bounds=trip=>[trip.legs.findIndex(row=>row[3]==='entry'),trip.legs.findIndex(row=>row[3]==='exit')];

// The relay applies this same hotspot track before authorizing proximity events.
const tours=new Map();
function materializeTrip(base,ordinal){
 if(tours.has(ordinal))return tours.get(ordinal);
 const coreAt=time=>{
  const hour=ordinal*slotHours+time,phase=hour/36,i=Math.floor(phase)%base.cores.length,
    a=base.cores[i],b=base.cores[(i+1)%base.cores.length],p=ease(phase-Math.floor(phase)),wiggle=hour/175+base.id*1.7;
  return [a[0]+(b[0]-a[0])*p+42*Math.sin(wiggle)-base.cores[0][0],a[1]+(b[1]-a[1])*p+42*Math.cos(wiggle)-base.cores[0][1]];
 };
 const before=base.pots[0][0],after=base.pots.at(-1)[0],pots=base.pots.map(([set,x,y,haul])=>{
  const [dx,dy]=coreAt(set);return [set,x+dx,y+dy,haul];
 });
 let set=0,haul=0,returning=false;
 const legs=base.legs.map(([time,x,y,mode])=>{
  if(mode==='set')return [time,...pots[set++].slice(1,3),mode];
  if(mode==='haul')returning=true;
  if(mode==='haul')return [time,...pots[haul++].slice(1,3),mode];
  if(!['entry','turn','soak','exit'].includes(mode))return [time,x,y,mode];
  const sample=mode==='entry'?before:mode==='exit'?after:returning?(pots[Math.min(haul,99)][0]):clamp(time,before,after);
  const [dx,dy]=coreAt(sample);return [time,x+dx,y+dy,mode];
 });
 const trip={...base,pots,legs};
 if(tours.size>=4)tours.delete(tours.keys().next().value);
 tours.set(ordinal,trip);return trip;
}

export function rivalTrip(hours=0){
 hours=Number.isFinite(hours)?Math.max(0,hours):0;
 const index=Math.floor(hours/slotHours),repeat=slots.length-2,
  slot=index<2?index:2+(index-2)%repeat,cycles=Math.max(0,Math.floor((index-2)/repeat));
 const [id,rate]=slots[slot],rank=3+index%2,trip=materializeTrip(tripsById.get(id),index),[entry,exit]=bounds(trip);
 const [landed,earned]=history[slot],[totalKg,totalMoney]=history.at(-1),[initialKg,initialMoney]=history[2];
 return {trip,time:hours%slotHours,index,entry,exit,rank,rate,landed:landed+(totalKg-initialKg)*cycles,earned:earned+(totalMoney-initialMoney)*cycles};
}
export function rivalPose(hours=0,ox=0,oy=0){
 const {trip,time,index,entry,exit,rate,landed,earned}=rivalTrip(hours);
 const {legs,pots}=trip,i=legs.findIndex(leg=>time<leg[0]),[end,x,y,mode]=legs[i],[start,ax,ay]=legs[i-1]??[0,...route.start];
 const p=clamp((time-start)/(end-start),0,1),berth=route.berthHeading;
 const scale=['castoff','docking'].includes(mode)?ease(p):p;
 const weight=i===entry?scale:i===exit?1-scale:i>entry&&i<exit?1:0;
 const travelAngle=j=>{const [,bx,by]=legs[j-1]??[0,...route.start];return Math.atan2(legs[j][2]-by,legs[j][1]-bx);};
 let heading=travelAngle(i);
 if(['landing','docking','castoff'].includes(mode))heading=berth;
 else if(mode==='turn-in')heading=mixHeading(travelAngle(i-1),berth,ease(p));
 else if(i>1&&p<.18)heading=mixHeading(travelAngle(i-1),heading,ease(.5+.5*p/.18));
 else if(i===1&&p<.22)heading=mixHeading(berth,heading,ease(p/.22));
 if(p>.82&&i+1<legs.length&&!['turn-in','landing','docking','castoff'].includes(mode)&&legs[i+1][3]!=='turn-in')
  heading=mixHeading(heading,travelAngle(i+1),.5*ease((p-.82)/.18));
 const loaded=mode==='landing';
 const tourStart=index*slotHours;
 const gear=pots.flatMap(([set,x,y,haul],n)=>time>=set&&time<haul?
  [{id:n+1,x:x+ox,y:y+oy,trip:index,setAt:tourStart+set,haulAt:tourStart+haul,kg:trip.potKg[n],rate}]:[]);
 const working=mode==='set'||mode==='haul';
 const load=working?.48:loaded?.12:.79;
 let deckJob=null;
 if(working){
  const setting=mode==='set',stamp=setting?0:3,n=pots.findIndex(pot=>pot[stamp]>time);
  if(n>=0){
   const workStart=Math.max(start,pots[n-1]?.[stamp]??start);
   const completion=clamp((time-workStart)/(pots[n][stamp]-workStart),0,1);
   const duration=32;
   deckJob={kind:setting?'deploy':'haul',side:1,elapsed:completion*duration,duration,potId:n+1,catchKg:setting?0:trip.potKg[n]};
  }
 }
 return {id:'rival-volkov',name:RIVAL_NAME,ship:'Chyorny Volk',boat:RIVAL_DESIGN.id,rival:true,color:'#25272b',
  length:RIVAL_DESIGN.length,beam:RIVAL_DESIGN.beam,x:ax+(x-ax)*scale+weight*ox,y:ay+(y-ay)*scale+weight*oy,
  heading,mode,index,at:tourStart+time,landed:landed+(loaded?trip.kg:0),earned:earned+(loaded?trip.kg*rate:0),pots:gear,
  throttle:load,speed:loaded||mode==='turn-in'||mode==='soak'?0:working?4.7:mode==='travel'?30*1852/3600:4.1,
  deckJob,
  stage:i};
}

// Choose one bounded offset for the whole voyage, in a pre-validated open water
// corridor. Follow only recognizable rows, not isolated buoys.
export function chooseRivalLine(trip,gear){
 const [,ax,ay]=trip.pots[0],[,bx,by]=trip.pots[9],d=Math.hypot(bx-ax,by-ay),fx=(bx-ax)/d,fy=(by-ay)/d;
 const lane=gear.map(([,x,y])=>[(x-ax)*fx+(y-ay)*fy,(y-ay)*fx-(x-ax)*fy])
  .filter(([u,v])=>u>=-100&&u<=d+100&&Math.abs(v)<=185).sort((a,b)=>a[0]-b[0]);
 for(let i=0;i<lane.length;i++)for(let j=i+1;j<lane.length;j++){
  const [a,v]=lane[i],[b,w]=lane[j];if(b-a<85||Math.abs(v-w)>Math.min(50,(b-a)*.35))continue;
  const avg=(v+w)/2,offset=avg+(avg<0?-115:115);
  if(Math.abs(offset)>220)continue;
  return [-fy*offset,fx*offset];
 }
 return null;
}
export function readSoloRival(raw){
 const n=(v,min,max,fallback)=>Number.isFinite(v)?clamp(v,min,max):fallback;
 return {hours:n(raw?.hours,0,1e8,0),lastTheft:n(raw?.lastTheft,-48,1e8,-48),lineTrip:n(raw?.lineTrip,-1,1e7,-1),
  ox:n(raw?.ox,-300,300,0),oy:n(raw?.oy,-300,300,0)};
}
const gearKey=pot=>{const p=potSetPoint(pot);return [p.setAt,p.x,p.y].join('/');};
function availablePots(s){
 return [s,...(s.career?.fleet||[])].flatMap(b=>(b.pots||[]).filter(p=>
  !p.crawler&&Number.isFinite(p.setAt)&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&!(p.haul>0)
  &&![b.deckJob,b.suspendedDeckWork].some(j=>j?.kind==='haul'&&j.potId===p.id)).map(p=>[b,p]));
}
export function rivalGear(s){
 return availablePots(s)
  .slice(0,500).map(([,p])=>[gearKey(p),p.x,p.y,s.hour-p.setAt]);
}
export function applyRivalTheft(s,key){
 const target=availablePots(s).find(([,pot])=>gearKey(pot)===key);
 if(!target)return false;
 const [b,pot]=target;b.pots.splice(b.pots.indexOf(pot),1);b.lostPots=(b.lostPots||0)+1;
 if(b===s)s.nextPot=nextPotNumber(s.pots);
 const text=`Viktor Volkov stole a pot. Pot #${pot.id} · ${b===s?boatById(s.career.boat).name:b.name}`;
 s.message=text;
 (s.log??=[]).unshift({hour:s.hour,text});s.log=s.log.slice(0,8);
 (s.popupEvents??=[]).push({text,hour:s.hour,kind:'fishing'});
 return true;
}
export function stepSoloRival(s,elapsed,random=Math.random,allowTheft=true){
 const r=s.soloRival??=readSoloRival();
 const market=Math.max(0,s.crabMarketHour??s.worldHour??s.hour),delta=clamp(elapsed,0,.5);
 const previous=rivalPose(Math.max(0,market-delta),r.ox,r.oy);
 r.hours+=delta;
 const after=rivalTrip(market),entryAt=after.trip.legs[after.entry-1][0],lineTrip=1e6+after.index;
 if(lineTrip!==r.lineTrip){
  [r.ox,r.oy]=[0,0];
  if(after.time>=entryAt){r.lineTrip=lineTrip;[r.ox,r.oy]=chooseRivalLine(after.trip,rivalGear(s))||[0,0];}
 }
 const current=rivalPose(market,r.ox,r.oy);
 // Sample every tenth haul to preserve the original ten theft rolls per trip.
 if(allowTheft&&current.mode==='haul'&&current.deckJob?.potId%10===1&&current.stage!==previous.stage&&r.hours-r.lastTheft>=30&&random()<.34){
  const found=rivalGear(s).filter(row=>row[3]>=1).map(([key,x,y])=>[key,Math.hypot(current.x-x,current.y-y)]).filter(([,d])=>d<160).sort((a,b)=>a[1]-b[1])[0];
  if(found&&applyRivalTheft(s,found[0]))r.lastTheft=r.hours;
 }
 return current;
}
