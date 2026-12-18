// Generate the game and relay schedule: node scripts/build-rival-routes.mjs > rival-route.json
import {planSeaRoute,seaLane} from '../navigation.mjs';
import {clearWater,inWorld} from '../world.mjs';
import {crabAbundance,crabHotspots,groundsAt} from '../fishing-grounds.mjs';
import {crabGroundQuote,crabMarketRate,crabGroundPriceFactor} from '../catch-value.mjs';
import {QUAY,quayPoint} from '../harbor.mjs';
import {LEGACY_GROUND_COUNT} from '../crab-ground-data.mjs';
const port=[[300,80],[150,170],[210,430],[330,670],[530,850],[780,750],[1000,350],[1600,-1050],[2250,-3500]],gate=port.at(-1);
const point=offset=>Object.values(quayPoint(180,offset)).map(v=>Math.round(v*100)/100);
const start=point(-23),off=point(-92),slotHours=120;
// Price rotation repeats every 505 market periods. Ground coordinates
// repeat every 360 hours (10 migration legs), so store the combined repeat.
const groundPeriod=360;
// Volkov’s authored Bering Sea schedule is shared with the relay; do not
// silently replan it when a new player fishing region opens.
const phases=Array.from({length:30},(_,i)=>groundsAt(i*12).slice(0,LEGACY_GROUND_COUNT).map(g=>({...g,factor:crabGroundQuote({hour:0},g)/crabMarketRate(g.species,0)})));
const slots=Array.from({length:3032},(_,i)=>{
 const hour=i*slotHours,rank=3+i%2;
 const {id,rate}=phases[(hour%groundPeriod)/12].map(g=>({
  id:g.id,rate:crabMarketRate(g.species,hour)*crabGroundPriceFactor(g.id,hour)*g.factor
 })).sort((a,b)=>b.rate-a.rate||a.id-b.id)[rank-1];
 return [id,Math.round(rate)];
});
const coords=([x,y])=>({x,y}),distance=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const safe=(a,b,r)=>inWorld(...a)&&inWorld(...b)&&clearWater(...a,r)&&seaLane(coords(a),coords(b),r);
function laneAt([x,y],a){
 const f=[Math.cos(a),Math.sin(a)],r=[-f[1],f[0]],p=(u,v)=>[Math.round(x+u*f[0]+v*r[0]),Math.round(y+u*f[1]+v*r[1])];
 const steps=[[p(-590,-382.5),'entry']];
 for(let row=0;row<10;row++){
  const sign=row%2?-1:1,side=(row-4.5)*85;
  if(row){const x=-sign*485;steps.push([p(x,side-85),'turn'],[p(x,side),'turn']);}
  for(let n=0;n<10;n++){const q=p(sign*(n-4.5)*65,side);steps.push([q,'set']);}
 }
 steps.push([p(-520,382.5),'turn'],[p(-620,630),'turn'],[p(-720,630),'soak',12],[p(-720,-620),'turn'],
  [p(-590,-620),'turn'],[p(-590,-382.5),'turn']);
 // Repeat exactly the same order so each pot gets the same soak time.
 for(const [q,mode] of steps.slice(1,119))steps.push([q,mode==='set'?'haul':mode]);
 steps.push([p(-590,382.5),'exit']);
 return {steps,entry:p(-960,-382.5),exit:p(-960,382.5)};
}
function build(id){
 const phase=id*1.7;
 const cores=Array.from({length:10},(_,i)=>{
  const hour=i*36,{x,y}=crabHotspots(groundsAt(hour)[id],hour)[0];
  return [x-42*Math.sin(hour/175+phase),y-42*Math.cos(hour/175+phase)].map(n=>Math.round(n*100)/100);
 });
 const origin=cores[0];
 const lanes=[0,.62,1.24,1.86,2.48,3.10].map(a=>laneAt(origin,a));
 let lane,paths;
 for(const options of lanes){
  // Whole hull must fit while fishing, including moving hotspot and bounded
  // parallel lines. Check the center of every segment at each drift anchor.
  const clearDrift=cores.every(c=>{
   const shift=([x,y])=>[x+c[0]-origin[0],y+c[1]-origin[1]];
   return safe(options.entry,shift(options.steps[0][0]),450)
    &&safe(shift(options.steps.at(-1)[0]),options.exit,450)
    &&options.steps.slice(1).every(([q],i)=>safe(shift(options.steps[i][0]),shift(q),450));
  });
  if(!clearDrift)continue;
  const path=(a,b,portOut)=>{
   const target=portOut?b:a;
   const check=route=>route.every((p,i)=>safe(i?route[i-1]:a,p,62));
   // Offshore guides avoid running grid search across an entire ocean on routes
   // crossing the Aleutian island chain. Verify every segment before using it.
   const north=[8000,-37000],south=[52000,210000];
   const offshore=[
    [],[north],[north,[target[0],-65000]],
    [north,[target[0]+30000,-90000],[target[0]+30000,target[1]]],
    [north,[target[0]-30000,-90000],[target[0]-30000,target[1]]],
    [[38000,-35000],[63000,10000],south,[target[0],275000]],
    [[38000,-35000],[63000,10000],south,[target[0]-45000,275000]]
   ];
   for(const guide of offshore){
    const route=[...(portOut?guide:[...guide].reverse()),b];
    if(check(route))return route;
   }
   const q=planSeaRoute(coords(a),coords(b),true,{remaining:150000},{resolution:115,maxNodes:2400});
   const route=q?.map(({x,y})=>[Math.round(x),Math.round(y)]);
   return route&&check(route)?route:null;
  };
  const out=path(gate,options.entry,true),back=out&&path(options.exit,gate,false);
  if(out&&back){lane=options;paths=[out,back];break;}
 }
 if(!lane)throw Error('No safe voyage to ground '+id);
 const steps=[[off,'castoff',.35],...port.map(p=>[p,'harbor']),...paths[0].map(p=>[p,'travel']),...lane.steps,[lane.exit,'harbor',.48],
  ...paths[1].map(p=>[p,'travel']),...[...port].reverse().slice(1).map(p=>[p,'harbor']),[off,'harbor'],[off,'turn-in',.20],[start,'docking',.38]];
 let travel=0,work=0,from=start;
 const durations=steps.map(([p,mode,time])=>{
  const d=distance(from,p);from=p;
  if(mode==='travel'){travel+=d;return d;}
  const t=time??(mode==='set'||mode==='haul'?.125:mode==='turn'?Math.max(.075,d/3300):mode==='harbor'?d/(8*1852):d/2100);
  work+=t;return t;
 });
 const speed=30*1852;
 if(work+travel/speed>=slotHours)throw Error('Voyage exceeds its window '+id);
 let time=0;const legs=[],pots=[];
 for(const [i,[p,mode]] of steps.entries()){
  time+=durations[i]/(mode==='travel'?speed:1);
  legs.push([Math.round(time*1e5)/1e5,...p,mode]);
  if(mode==='set')pots.push([legs.at(-1)[0],...p,0]);
  if(mode==='haul')pots.find(row=>row[1]===p[0]&&row[2]===p[1])[3]=legs.at(-1)[0];
 }
 legs.push([slotHours,...start,'landing']);
 if(legs.some((l,i)=>i&&l[0]<=legs[i-1][0]))throw Error('Overlapping voyage legs '+id);
 const potKg=pots.map(([,x,y])=>Math.min(200,Math.round(151+47*crabAbundance(x+42*Math.sin(phase),y+42*Math.cos(phase),0))));
 return {id,cores,legs,pots,potKg,kg:potKg.reduce((a,b)=>a+b,0)};
}
const trips=[...new Set(slots.map(row=>row[0]))].sort((a,b)=>a-b).map(id=>{const trip=build(id);if(process.env.DW_ROUTE_PROGRESS)console.error('Ground',id);return trip;});
console.log(JSON.stringify({start,berthHeading:QUAY.heading,slotHours,slots,trips}));
