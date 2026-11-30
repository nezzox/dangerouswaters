import {crabAbundance} from './fishing-grounds.mjs?v=0.18.100';
import {inHarbor} from './career.mjs?v=0.18.100';
import {clearWater,inWorld} from './world.mjs?v=0.18.100';

export const DRONE_RADIUS=Math.round(10000/(2*Math.PI)),DRONE_DURATION=10;
const GRID=100,MIN_SPACING=80,MIN_SIGNAL=.16;
const GRID_STEPS=Math.floor(DRONE_RADIUS/GRID),MAX_SAMPLES=(2*GRID_STEPS+1)**2;
const valid=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y)&&inWorld(p.x,p.y);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const safe=p=>valid(p)&&clearWater(p.x,p.y,45);

// Rank samples of the same migrating abundance field that feeds the pot yield.
// A signal is a relative habitat estimate, not a guaranteed catch percentage.
export function scanSounderTargets(origin,hour,pots,allow=()=>true,spacing=MIN_SPACING){
 if(!valid(origin)||!Number.isFinite(hour)||!Number.isInteger(pots)||pots<1)return [];
 const samples=[];
 const extent=GRID_STEPS*GRID;
 for(let x=-extent;x<=extent;x+=GRID)for(let y=-extent;y<=extent;y+=GRID){
  const p={x:origin.x+x,y:origin.y+y};
  if(Math.hypot(x,y)>DRONE_RADIUS||!allow(p))continue;
  const score=crabAbundance(p.x,p.y,hour);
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
  if(safe(p)&&distance(raw.origin,p)<=DRONE_RADIUS&&Number.isFinite(p.score)&&p.score>=MIN_SIGNAL&&p.score<=1&&points.every(q=>distance(p,q)>=MIN_SPACING))points.push({x:p.x,y:p.y,score:p.score});
 }
 return {origin:{x,y},hour:raw.hour,points};
}

// Flood the strongest connected patch, not every local peak in the flight radius.
export const SURVEY_CELL=64;
const neighbors=[[1,0],[-1,0],[0,1],[0,-1]];
export function scanCrabArea(origin,hour,allow=()=>true){
 if(!valid(origin)||!Number.isFinite(hour)||hour<0)return null;
 const cells=[],scores=new Map(),steps=Math.floor(DRONE_RADIUS/SURVEY_CELL);
 let best=null,peak=null,max=.20;
 for(let iy=-steps;iy<=steps;iy++)for(let ix=-steps;ix<=steps;ix++){
  if(Math.hypot(ix,iy)*SURVEY_CELL>DRONE_RADIUS)continue;
  const p={x:origin.x+ix*SURVEY_CELL,y:origin.y+iy*SURVEY_CELL};
  const score=crabAbundance(p.x,p.y,hour);
  if(score<.20||!safe(p)||!allow(p))continue;
  scores.set([ix,iy].join(),score);
  if(!best||score>max){best=[ix,iy];peak=p;max=score;}
 }
 if(best){
  cells.push(best);scores.delete(best.join());
  for(let i=0;i<cells.length;i++)for(const [dx,dy] of neighbors){
   const next=[cells[i][0]+dx,cells[i][1]+dy],key=next.join();
   if((scores.get(key)||0)<Math.max(.20,max*.86))continue;
   scores.delete(key);cells.push(next);
  }
 }
 return {origin:{x:origin.x,y:origin.y},hour,cells,peak};
}
export const completeDroneSurvey=(state,origin,hour)=>state.droneSurvey=scanCrabArea(origin,hour,p=>!inHarbor(p));
export const readSurveyArea=raw=>scanCrabArea(raw?.origin,raw?.hour,p=>!inHarbor(p));

const LIFT=1.25,SCAN_START=2.4,SCAN_END=7.6,DESCEND=8.75,HEIGHT=29;
const smooth=t=>t*t*(3-2*t);
// Follow the drone once it leaves the immediate deck area, so HUD panels don't cover it.
export function droneCameraFollow(span){return smooth(Math.max(0,Math.min(1,(span-8)/88)));}
const between=(a,b,t)=>a+(b-a)*t;
export function dronePose({origin,heading,elapsed:t},dock){
 const angle=heading+Math.PI/5+Math.PI*2*Math.max(0,Math.min(1,(t-SCAN_START)/(SCAN_END-SCAN_START)));
 const edge={x:origin.x+DRONE_RADIUS*Math.cos(angle),y:origin.y+DRONE_RADIUS*Math.sin(angle)};
 if(t<LIFT)return {...dock,height:between(dock.height,HEIGHT,smooth(t/LIFT)),heading,phase:'launch'};
 if(t<SCAN_START){const u=smooth((t-LIFT)/(SCAN_START-LIFT));return {x:between(dock.x,edge.x,u),y:between(dock.y,edge.y,u),height:HEIGHT,heading:angle,phase:'launch'};}
 if(t<SCAN_END)return {...edge,height:HEIGHT,heading:angle+Math.PI/2,phase:'scan'};
 if(t<DESCEND){const u=smooth((t-SCAN_END)/(DESCEND-SCAN_END));return {x:between(edge.x,dock.x,u),y:between(edge.y,dock.y,u),height:HEIGHT,heading:angle+Math.PI,phase:'return'};}
 const u=smooth(Math.min(1,(t-DESCEND)/(DRONE_DURATION-DESCEND)));
 return {...dock,height:between(HEIGHT,dock.height,u),heading,phase:'return'};
}
