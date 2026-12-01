// Generate the game and relay route: node scripts/build-rival-routes.mjs > rival-route.json
import {seaLane} from '../navigation.mjs';
import {clearWater} from '../world.mjs';
import {crabAbundance} from '../fishing-grounds.mjs';
const port=[[300,80],[150,170],[210,430],[330,670],[530,850],[780,750],[1000,350],[1600,-1050],[2250,-3500]];
const ground=[[-500,-7900,.18],[47500,-66800,-.56],[1100,-9650,.9]];
import {QUAY,quayPoint} from '../harbor.mjs';
const point=offset=>Object.values(quayPoint(180,offset)).map(v=>Math.round(v*100)/100);
const start=point(-23),off=point(-92);
function trip([x,y,a],i){
 const f=[Math.cos(a),Math.sin(a)],r=[-f[1],f[0]],p=(u,v)=>[Math.round(x+u*f[0]+v*r[0]),Math.round(y+u*f[1]+v*r[1])];
 let time=0,last=start;const legs=[],pots=[];
 const add=(target,mode='travel',duration)=>{const d=Math.hypot(target[0]-last[0],target[1]-last[1]);time=Math.round((time+(duration??d/(mode==='travel'?1900:270)))*1e5)/1e5;
  if(time<=(legs.at(-1)?.[0]??0))throw Error('nonpositive leg');
  const radius=['set','haul','turn','entry','exit'].includes(mode)?420:62;
  if(!['docking','landing','castoff','turn-in'].includes(mode)&&(!clearWater(...last,radius)||!seaLane({x:last[0],y:last[1]},{x:target[0],y:target[1]},radius)))throw Error(JSON.stringify({i,last,target,mode,radius}));
  legs.push([time,...target,mode]);last=target;
 };
 add(off,'castoff',.35);port.forEach(q=>add(q));add(p(-1650,0));add(p(-1050,0),'entry');
 for(let n=0;n<10;n++){const q=p(-900+n*200,0);add(q,'set');pots.push([time,...q,0]);}
 add(p(1100,0),'turn');add(p(1350,250),'turn');add(p(1100,500),'turn');add(p(-1120,500),'turn',2.4);add(p(-1400,270),'turn');add(p(-1050,0),'turn');
 for(let n=0;n<10;n++){add(p(-900+n*200,0),'haul');pots[n][3]=time;}
 add(p(1600,0),'exit');[...port].reverse().forEach(q=>add(q));
 add(off);add(off,'turn-in',.20);add(start,'docking',.38);add(start,'landing',.7);
 const abundance=pots.reduce((sum,[,x,y])=>sum+crabAbundance(x,y,15),0)/pots.length;
 const kg=Math.round(870+abundance*1140-i*38);
 return {legs,pots,kg,rate:68+i*4};
}
console.log(JSON.stringify({start,berthHeading:QUAY.heading,trips:ground.map(trip)}));
