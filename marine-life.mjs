import {clearWater,inWorld} from './world.mjs?v=0.18.102';
import {BERTHS,PORT_QUAYS,QUAY} from './harbor.mjs?v=0.18.102';

const clamp=value=>Math.max(0,Math.min(1,value));
const smooth=value=>{const u=clamp(value);return u*u*(3-2*u);};
const otterRafts=BERTHS.map((berth,i)=>({x:berth.x+QUAY.ty*(15+i%2*5),y:berth.y-QUAY.tx*(15+i%2*5)}));
export function whalePose(age){
 const rise=-2.4+2.85*smooth(age/4)-4.1*smooth((age-7)/5.5);
 return {rise,pitch:.12*smooth(age/3)-.67*smooth((age-6)/4.5),blow:age>0&&age<2.4?Math.sin(Math.PI*age/2.4):0,
  fluke:smooth((age-7.6)/2)* (1-smooth((age-10)/3))};
}

// Local scenery only: no simulation, save or multiplayer state is changed.
export function createMarineLife(random=Math.random){
 let next=null,active=null,last=0;
 return (boat,weather,time)=>{
  const harbor=otterRafts.findIndex(p=>Math.hypot(p.x-boat.x,p.y-boat.y)<45);
  const habitat=harbor>=0?'otter':PORT_QUAYS.every(q=>Math.hypot(q.x-boat.x,q.y-boat.y)>5000)?'whale':null;
  if(next===null||time<last){next=time+25+random()*85;active=null;}
  last=time;
  if(active&&(time>=active.until||Math.hypot(active.x-boat.x,active.y-boat.y)>210))active=null;
  if(!active&&time>=next&&habitat){
   next=time+135+random()*230;
   if(habitat==='otter'&&weather.waves<3){
    const p=otterRafts[harbor];
    active={...p,kind:'otter',at:time,until:time+24};
   }else if(habitat==='whale'&&weather.waves<5&&clearWater(boat.x,boat.y,240)){
    const side=random()<.5?-1:1,heading=boat.heading+side*(.35+random()*.65);
    const x=boat.x-Math.sin(boat.heading)*side*31-Math.cos(heading)*12;
    const y=boat.y+Math.cos(boat.heading)*side*31-Math.sin(heading)*12;
    const waterRoute=[-6,0,11,22,33,44,55].every(d=>{
     const px=x+Math.cos(heading)*d,py=y+Math.sin(heading)*d;
     return inWorld(px,py)&&clearWater(px,py,12);
    });
    if(waterRoute)active={x,y,heading,kind:'whale',at:time,until:time+15};
   }
  }
  if(!active)return null;
  const age=time-active.at;
  if(active.kind==='otter'){
   const spread=smooth(age/2)*(1-smooth((age-21)/3));
   return {kind:'otter',animals:[0,1,2].map(i=>{
    const a=i*2.1+age*.13,r=1.8+i*.8;
    return {x:active.x+Math.cos(a)*r,y:active.y+Math.sin(a)*r,heading:a+.6,
     rise:-.31+.32*spread,pitch:.075*Math.sin(age*1.8+i),roll:.16*Math.sin(age*1.4+i)};
   })};
  }
  return {kind:'whale',x:active.x+Math.cos(active.heading)*age*3.1,y:active.y+Math.sin(active.heading)*age*3.1,
   heading:active.heading,age,...whalePose(age)};
 };
}
