import {crabAbundance,crabGroundAt,crabHotspots,groundsAt} from './fishing-grounds.mjs?v=0.18.132';
import {clearWater,inWorld,WORLD_LAND} from './world.mjs?v=0.18.132';

export const CRAWLER_RANGE=1200;
export const CRAWLER_SPEED=4;
const GRID=120, FINE=30, NEAR_PEAK=.02, MIN_GAIN=.015;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const validPoint=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y)&&inWorld(p.x,p.y);
const validHour=n=>Number.isFinite(n)&&n>=0&&n<=1e8;
const ordinary=p=>!p.volkov&&!p.longwake&&!p.secretCrab&&!p.drift;
const coordinates=p=>({x:p.x,y:p.y});
const along=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});

// Use the game's overlap rule (nearest normalized ellipse), not just an
// enclosing ellipse: a crawler cannot move through another ground's slice.
function groundLookup(hour){
 const grounds=groundsAt(hour).map(g=>({g,c:Math.cos(g.angle),s:Math.sin(g.angle)}));
 return point=>{
  let zone=null,nearest=Infinity;
  for(const {g,c,s} of grounds){
   const dx=point.x-g.x,dy=point.y-g.y;
   if(Math.abs(dx)>g.rx+g.ry||Math.abs(dy)>g.rx+g.ry)continue;
   const q=((c*dx+s*dy)/g.rx)**2+((-s*dx+c*dy)/g.ry)**2;
   if(q<=1&&q<nearest){zone=g.id;nearest=q;}
  }
  return zone;
 };
}

const turn=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
function crossesShore(a,b){
 const left=Math.min(a.x,b.x),right=Math.max(a.x,b.x),top=Math.min(a.y,b.y),bottom=Math.max(a.y,b.y);
 for(const land of WORLD_LAND){
  if(left>land.right||right<land.left||top>land.bottom||bottom<land.top)continue;
  for(const ring of [land.outer,...land.holes])for(let i=0,j=ring.length-1;i<ring.length;j=i++){
   const p=ring[j],q=ring[i];
   if(left>Math.max(p.x,q.x)||right<Math.min(p.x,q.x)||top>Math.max(p.y,q.y)||bottom<Math.min(p.y,q.y))continue;
   if(turn(a,b,p)*turn(a,b,q)<=0&&turn(p,q,a)*turn(p,q,b)<=0)return true;
  }
 }
 return false;
}
function routeIsSafe(a,b,zone,at){
 const n=Math.max(1,Math.ceil(distance(a,b)/12));
 if(crossesShore(a,b))return false;
 for(let i=0;i<=n;i++){
  const p=along(a,b,i/n);
  if(!validPoint(p)||at(p)!==zone||!clearWater(p.x,p.y,14))return false;
 }
 return true;
}

export function startCrawler(pot,groundHour,cycle){
 if(!validPoint(pot)||!validHour(groundHour)||!ordinary(pot)||pot.crawler)return false;
 const ground=crabGroundAt(pot,groundHour);
 if(!ground||!clearWater(pot.x,pot.y,14))return false;
 const from=coordinates(pot),zone=ground.id,at=groundLookup(groundHour);
 const scoreAt=p=>crabAbundance(p.x,p.y,groundHour,cycle);
 const baseline=scoreAt(from),candidates=[],seen=new Set();
 const consider=(x,y)=>{
  const p={x,y},meters=distance(from,p);
  if(meters<FINE/2||meters>CRAWLER_RANGE||!validPoint(p)||at(p)!==zone)return;
  const key=x.toFixed(2)+':'+y.toFixed(2);
  if(seen.has(key))return;
  seen.add(key);
  const score=scoreAt(p);
  if(score>=baseline+MIN_GAIN)candidates.push({x,y,meters,score});
 };
 for(let x=-CRAWLER_RANGE;x<=CRAWLER_RANGE;x+=GRID){
  for(let y=-CRAWLER_RANGE;y<=CRAWLER_RANGE;y+=GRID)consider(from.x+x,from.y+y);
 }
 // Includes the exact generated hotspots when in range; then refine the
 // strongest sampled neighborhoods instead of requiring a perfect grid hit.
 for(const p of crabHotspots(ground,groundHour,cycle))consider(p.x,p.y);
 const byStrength=(a,b)=>b.score-a.score||a.meters-b.meters;
 const centers=[];
 for(const point of [...candidates].sort(byStrength)){
  if(centers.some(c=>distance(c,point)<GRID*1.25))continue;
  centers.push(point);if(centers.length===8)break;
 }
 for(const center of centers)for(let x=-GRID;x<=GRID;x+=FINE){
  for(let y=-GRID;y<=GRID;y+=FINE)consider(center.x+x,center.y+y);
 }
 candidates.sort(byStrength);
 let best=null,peak=0;
 for(const p of candidates){
  if(best&&p.score<peak-NEAR_PEAK)break;
  if(best&&p.meters>=best.meters)continue;
  if(!routeIsSafe(from,p,zone,at))continue;
  if(!best)peak=p.score;
  best=p;
 }
 if(!best)return false;
 pot.crawler={from,target:coordinates(best),hour:groundHour,zone};
 return true;
}

export function tickCrawler(pot,dt){
 const active=pot?.crawler;
 if(!active||!Number.isFinite(dt)||dt<=0)return false;
 const left=distance(pot,active.target),travel=CRAWLER_SPEED*dt;
 if(left<=travel){
  Object.assign(pot,active.target);
  delete pot.crawler;
  return true;
 }
 Object.assign(pot,along(pot,active.target,travel/left));
 return false;
}

export function readCrawler(raw,pot){
 if(!ordinary(pot??{})||!validPoint(pot)||!validPoint(raw?.from)||!validPoint(raw?.target)
  ||!validHour(raw.hour)||!Number.isSafeInteger(raw.zone)||raw.zone<0)return null;
 const from=coordinates(raw.from),target=coordinates(raw.target),length=distance(from,target);
 if(length<FINE/2||length>CRAWLER_RANGE)return null;
 const alongMeters=((pot.x-from.x)*(target.x-from.x)+(pot.y-from.y)*(target.y-from.y))/length;
 if(alongMeters<-.001||alongMeters>=length||distance(pot,along(from,target,alongMeters/length))>.01)return null;
 if(!routeIsSafe(from,target,raw.zone,groundLookup(raw.hour)))return null;
 return {from,target,hour:raw.hour,zone:raw.zone};
}
