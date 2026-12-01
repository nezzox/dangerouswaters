import route from './rival-route.json?v=0.18.110' with {type:'json'};
import {boatById} from './catalog.mjs?v=0.18.110';
import {potSetPoint} from './storm-buoys.mjs?v=0.18.110';
import {nextPotNumber} from './pot-numbers.mjs?v=0.18.110';

export const RIVAL_DESIGN={...boatById('boat-9-7'),rival:true,length:100,beam:21,roll:.62,hauler:'starboard',potCapacity:48};
export const RIVAL_NAME='Viktor Volkov';
const trips=route.trips,total=trips.reduce((sum,t)=>sum+t.legs.at(-1)[0],0);
const cycleKg=trips.reduce((sum,t)=>sum+t.kg,0),cycleEarned=trips.reduce((sum,t)=>sum+t.kg*t.rate,0);
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v)),ease=t=>t*t*(3-2*t);
const mixHeading=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
const bounds=trip=>[trip.legs.findIndex(row=>row[3]==='entry'),trip.legs.findIndex(row=>row[3]==='exit')];

export function rivalTrip(hours){
 const cycles=Math.floor(hours/total);let time=hours%total,index=0,landed=cycles*cycleKg,earned=cycles*cycleEarned;
 for(const trip of trips){const end=trip.legs.at(-1)[0];
  if(time<end){const [entry,exit]=bounds(trip);return {trip,time,index:cycles*trips.length+index,entry,exit,landed,earned};}
  time-=end;landed+=trip.kg;earned+=trip.kg*trip.rate;index++;
 }
}
export function rivalPose(hours=0,ox=0,oy=0){
 const {trip,time,index,entry,exit,landed,earned}=rivalTrip(hours);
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
 const gear=pots.flatMap(([set,x,y,haul],n)=>time>=set&&time<haul?[{id:n+1,x:x+ox,y:y+oy}]:[]);
 const working=mode==='set'||mode==='haul';
 const load=working?.48:loaded?.12:.79;
 return {id:'rival-volkov',name:RIVAL_NAME,ship:'Chyorny Volk',boat:RIVAL_DESIGN.id,rival:true,color:'#25272b',
  length:RIVAL_DESIGN.length,beam:RIVAL_DESIGN.beam,x:ax+(x-ax)*scale+weight*ox,y:ay+(y-ay)*scale+weight*oy,
  heading,mode,index,landed:landed+(loaded?trip.kg:0),earned:earned+(loaded?trip.kg*trip.rate:0),pots:gear,
  throttle:load,speed:loaded||mode==='turn-in'?0:working?4.7:8,
  deckJob:working?{kind:mode==='set'?'deploy':'haul',side:1,elapsed:p*32,duration:32,catchKg:Math.round(trip.kg/pots.length)}:null,
  stage:i};
}

// Choose one bounded offset for the whole voyage, in a pre-validated open water
// corridor. Follow only recognizable rows, not isolated buoys.
export function chooseRivalLine(trip,gear){
 const [,ax,ay]=trip.pots[0],[,bx,by]=trip.pots.at(-1),d=Math.hypot(bx-ax,by-ay),fx=(bx-ax)/d,fy=(by-ay)/d;
 const lane=gear.map(([,x,y])=>[(x-ax)*fx+(y-ay)*fy,(y-ay)*fx-(x-ax)*fy])
  .filter(([u,v])=>u>=-100&&u<=d+100&&Math.abs(v)<=185).sort((a,b)=>a[0]-b[0]);
 for(let i=0;i<lane.length;i++)for(let j=i+1;j<lane.length;j++){
  const [a,v]=lane[i],[b,w]=lane[j];if(b-a<85||Math.abs(v-w)>Math.min(50,(b-a)*.35))continue;
  const avg=(v+w)/2,offset=avg+(avg<0?-115:115);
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
  Number.isFinite(p.setAt)&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&!(p.haul>0)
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
 const previous=rivalPose(r.hours,r.ox,r.oy);
 r.hours+=Math.min(.5,Math.max(0,elapsed));
 const after=rivalTrip(r.hours),entryAt=after.trip.legs[after.entry-1][0];
 if(after.index!==r.lineTrip&&after.time>=entryAt){r.lineTrip=after.index;const offset=chooseRivalLine(after.trip,rivalGear(s));[r.ox,r.oy]=offset||[0,0];}
 else if(after.index!==r.lineTrip){r.ox=0;r.oy=0;}
 const current=rivalPose(r.hours,r.ox,r.oy);
 // One lottery per sampled haul leg, never a fresh chance every frame.
 if(allowTheft&&current.mode==='haul'&&current.stage!==previous.stage&&r.hours-r.lastTheft>=30&&random()<.34){
  const found=rivalGear(s).filter(row=>row[3]>=1).map(([key,x,y])=>[key,Math.hypot(current.x-x,current.y-y)]).filter(([,d])=>d<160).sort((a,b)=>a[1]-b[1])[0];
  if(found&&applyRivalTheft(s,found[0]))r.lastTheft=r.hours;
 }
 return current;
}
