import {SONAR_GRADES} from './sonar-bands.mjs?v=0.18.121';
import {crabAbundance} from './fishing-grounds.mjs?v=0.18.121';
import {clearWater,inWorld} from './world.mjs?v=0.18.121';

export const FLEET_SOUNDER_RADIUS=1592;
const GRID=100,MIN_SPACING=80,MIN_SIGNAL=.16;
const GRID_STEPS=Math.floor(FLEET_SOUNDER_RADIUS/GRID),MAX_SAMPLES=(2*GRID_STEPS+1)**2;
const valid=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y)&&inWorld(p.x,p.y);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const safe=p=>valid(p)&&clearWater(p.x,p.y,45);

// Rank samples of the same migrating abundance field that feeds the pot yield.
// A signal is a relative habitat estimate, not a guaranteed catch percentage.
export function scanSounderTargets(origin,hour,pots,allow=()=>true,spacing=MIN_SPACING,grade=5,cycle){
 if(!valid(origin)||!Number.isFinite(hour)||!Number.isInteger(pots)||pots<1)return [];
 const samples=[];
 // A captain surveys a local circuit; wider installed sonar extends coverage beyond that circuit.
 const radius=FLEET_SOUNDER_RADIUS-SONAR_GRADES.at(-1).radius+(SONAR_GRADES[grade-1]?.radius||0);
 const extent=Math.floor(radius/GRID)*GRID;
 for(let x=-extent;x<=extent;x+=GRID)for(let y=-extent;y<=extent;y+=GRID){
  const p={x:origin.x+x,y:origin.y+y};
  if(Math.hypot(x,y)>radius||!allow(p))continue;
  const score=crabAbundance(p.x,p.y,hour,cycle);
  if(score>=MIN_SIGNAL&&safe(p))samples.push({...p,score});
 }
 samples.sort((a,b)=>b.score-a.score||distance(a,origin)-distance(b,origin));
 const points=[];
 for(const p of samples){
  if(p.score<samples[0].score*.72)break;
  if(points.every(other=>distance(p,other)>=spacing))points.push(p);
  if(points.length===pots)break;
 }
 return points;
}
export function readSounderPlan(raw){
 if(!valid(raw?.origin)||!Number.isFinite(raw.hour)||raw.hour<0||!Array.isArray(raw.points))return null;
 const {x,y}=raw.origin,points=[];
 for(const p of raw.points.slice(0,MAX_SAMPLES)){
  if(safe(p)&&distance(raw.origin,p)<=FLEET_SOUNDER_RADIUS&&Number.isFinite(p.score)&&p.score>=MIN_SIGNAL&&p.score<=1&&points.every(q=>distance(p,q)>=MIN_SPACING))points.push({x:p.x,y:p.y,score:p.score});
 }
 return {origin:{x,y},hour:raw.hour,points};
}
