import {clearWater,inWorld,isLand,geoToWorld} from './world.mjs?v=0.18.132';
export function seaLane(a,b,radius=28,budget){const distance=Math.hypot(b.x-a.x,b.y-a.y),n=Math.max(1,Math.ceil(distance/60));for(let i=1;i<=n;i++){if(budget){if(budget.remaining--<=0)return false;if(budget.deadline&&(i&127)===1&&performance.now()>budget.deadline){budget.remaining=0;return false;}}if(!clearWater(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n,radius))return false;}return true;}
// Game-chart corridor leaving Dutch Harbor for the new Gulf. Large A* cells
// cannot find the narrow Aleutian channel or Sitkalidak Strait from a million
// meters away, so only the few constrained crossings get intermediate points.
const gulfPoint=([lon,lat])=>geoToWorld(lon,lat);
const gulfCorridor=[[-166.49,53.935],[-166.37,54.015],[-166.10,53.995],[-164,53.7],[-155,55.4]].map(gulfPoint);
const kodiakApproach=[[-152.7,56.35],[-153.45,57.0]].map(gulfPoint);
const oldHarbor=gulfPoint([-153.3068125,57.1997175]);
const nearDutch=p=>Math.hypot(p.x-160,p.y-80)<4500;
export const usesGulfCorridor=(a,b)=>(nearDutch(a)&&b.x>=gulfCorridor.at(-1).x)||(nearDutch(b)&&a.x>=gulfCorridor.at(-1).x);
function gulfTransit(start,end,budget,grid){
 if(!usesGulfCorridor(start,end)||!inWorld(end.x,end.y)||!clearWater(end.x,end.y))return null;
 const toDutch=nearDutch(end),other=toDutch?start:end;
 const closeToOldHarbor=Math.hypot(other.x-oldHarbor.x,other.y-oldHarbor.y)<39000;
 const points=[...gulfCorridor,...(closeToOldHarbor?kodiakApproach:[])];
 if(toDutch)points.reverse();
 const route=[];
 let from=start;
 for(const goal of [...points,end]){
  const leg=planSeaRoute(from,goal,true,budget,grid);
  if(!leg)return null;
  route.push(...leg);from=goal;
 }
 return route;
}
// Bounded A* over a local adaptive sea grid. Used only when a straight sea lane is blocked.
export function planSeaRoute(start,end,internal=false,budget={remaining:Infinity},grid={}){if(!internal){const gulf=gulfTransit(start,end,budget,grid);if(gulf)return gulf;}const gate=geoToWorld(-166.49,53.935),distance=Math.hypot(end.x-start.x,end.y-start.y);if(!internal&&distance>12000&&Math.hypot(start.x-160,start.y-80)<4500){const a=planSeaRoute(start,gate,true,budget,grid),b=a&&planSeaRoute(gate,end,true,budget,grid);return b?[...a,...b]:null;}if(!internal&&distance>12000&&Math.hypot(end.x-160,end.y-80)<4500){const a=planSeaRoute(start,gate,true,budget,grid),b=a&&planSeaRoute(gate,end,true,budget,grid);return b?[...a,...b]:null;}if(!inWorld(end.x,end.y)||!clearWater(end.x,end.y))return null;if(seaLane(start,end,28,budget))return [end];const d=Math.hypot(end.x-start.x,end.y-start.y),cell=Math.max(65,d/(grid.resolution||70)),margin=Math.max(1500,d*(grid.margin||.35)),left=Math.min(start.x,end.x)-margin,top=Math.min(start.y,end.y)-margin,width=Math.ceil((Math.abs(end.x-start.x)+2*margin)/cell)+1,height=Math.ceil((Math.abs(end.y-start.y)+2*margin)/cell)+1,index=p=>[Math.round((p.x-left)/cell),Math.round((p.y-top)/cell)],point=(x,y)=>({x:left+x*cell,y:top+y*cell}),[sx,sy]=index(start),[ex,ey]=index(end),key=(x,y)=>y*width+x,goal=key(ex,ey),open=[{x:sx,y:sy,g:0,f:0}],best=new Map([[key(sx,sy),0]]),parent=new Map(),safe=new Map();let count=0;
 while(open.length&&budget.remaining>0&&count++<(grid.maxNodes||18000)){let at=0;for(let i=1;i<open.length;i++)if(open[i].f<open[at].f)at=i;const current=open.splice(at,1)[0],ck=key(current.x,current.y);if(current.g!==best.get(ck))continue;if(ck===goal){const result=[end];let k=parent.get(goal);if(k===undefined)return null;while(k!==key(sx,sy)){const x=k%width,y=Math.floor(k/width);result.push(point(x,y));k=parent.get(k);if(k===undefined)return null;}result.reverse();const clean=[];let a=start,i=0;while(i<result.length){let j=i;while(j+1<result.length&&seaLane(a,result[j+1],28,budget))j++;clean.push(result[j]);a=result[j];i=j+1;}return budget.remaining>0?clean:null;}
 for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const x=current.x+dx,y=current.y+dy,k=key(x,y);if(x<0||y<0||x>=width||y>=height)continue;let valid=safe.get(k);if(valid===undefined){const p=k===goal?end:point(x,y);valid=inWorld(p.x,p.y)&&clearWater(p.x,p.y,36);safe.set(k,valid);}if(!valid)continue;const g=current.g+Math.hypot(dx,dy);if(g>=(best.get(k)??Infinity))continue;const a=ck===key(sx,sy)?start:point(current.x,current.y),b=k===goal?end:point(x,y);if(!seaLane(a,b,30,budget))continue;best.set(k,g);parent.set(k,ck);open.push({x,y,g,f:g+Math.hypot(ex-x,ey-y)});}}
 return null;
}
