import {crabGroundAt,salmonAbundance} from './fishing-grounds.mjs?v=0.18.106';

// In-game prices in SEK per kg, balanced around the previous 42 kr/kg base.
const species=[
 {en:'Sockeye',sv:'Rödlax',price:48},
 {en:'Pink salmon',sv:'Puckellax',price:24},
 {en:'Chum salmon',sv:'Hundlax',price:35},
 {en:'Coho',sv:'Silverlax',price:56},
 {en:'Chinook',sv:'Kungslax',price:74},
];
export function salmonMarket(ground){
 return species[Math.abs(ground?.id||0)%species.length];
}
export function salmonHoldRate(holder){
 return Number.isFinite(holder.salmonRate)?Math.max(24,Math.min(74,holder.salmonRate)):42;
}
export function addSalmonCatch(holder,kg,point,hour){
 const existing=holder.salmon||0,ground=crabGroundAt(point,point.setAt??hour);
 const price=ground?salmonMarket(ground).price:42;
 if(kg<=0)return;
 holder.salmonRate=(existing*salmonHoldRate(holder)+kg*price)/(existing+kg);
 holder.salmon=existing+kg;
}

export function salmonCatch(net,hour,stats){const soak=Math.max(0,hour-net.setAt),ground=net.legacyAbundance??salmonAbundance(net.x,net.y,hour);return Math.round((80+ground*190)*(1-Math.exp(-soak/1.2))*Math.exp(-Math.max(0,soak-5)*.15)*stats.salmonYield);}

export const isTowedNet=net=>Number.isFinite(net?.towKg);
export const towNetLimit=(holder,stats)=>Math.max(0,Math.min(500,Math.floor(stats.capacity-holder.cargo-(holder.salmon||0))));
export function salmonTowPoint(vessel,stats){
 const cable=stats.length*.5+25;
 return {x:vessel.x-Math.cos(vessel.heading)*cable,y:vessel.y-Math.sin(vessel.heading)*cable};
}
const towSamples=new WeakMap();
export function growSalmonTow(net,hour,seconds,speed,yieldFactor,limit){
 const tick=Math.floor(hour*45);
 let sample=towSamples.get(net);
 if(sample?.tick!==tick){sample={tick,abundance:salmonAbundance(net.x,net.y,hour)};towSamples.set(net,sample);}
 net.towKg=Math.min(limit,net.towKg+seconds*sample.abundance*6*Math.min(1.5,speed/2)*yieldFactor);
}
