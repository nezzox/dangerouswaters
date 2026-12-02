import {marketCycle} from './crab-market-clock.mjs?v=0.18.120';
import {FISHING_GROUNDS,clearWater,isLand,inWorld,nearestWater} from './world.mjs?v=0.18.120';
// Gameplay approximation: deterministic slow migration, at most 37.5 m/game hour.
// Tracks reverse along proven water-only segments instead of jumping across islands.
const HOURS=36,STEP=900;
function waterSegment(a,b){const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/150));for(let i=0;i<=n;i++){const x=a.x+(b.x-a.x)*i/n,y=a.y+(b.y-a.y)*i/n;if(!inWorld(x,y)||!clearWater(x,y,150))return false;}return true;}
const tracks=FISHING_GROUNDS.map((base,index)=>{const start=nearestWater(base.x,base.y),points=[start];for(let j=0;j<5;j++){const a=points.at(-1);let next=a;for(let attempt=0;attempt<16;attempt++){const angle=index*1.7+j*.31+attempt*Math.PI/8,candidate={x:a.x+Math.cos(angle)*STEP,y:a.y+Math.sin(angle)*STEP};if(waterSegment(a,candidate)){next=candidate;break;}}points.push(next);}return{...base,id:index,points:[...points,...points.slice(1,-1).reverse(),start]};});
// Pick a different offset for each ground once, validating the whole migration loop.
// This avoids coast snapping and keeps searches/catches deterministic across reloads.
const coreOffsets=tracks.map(track=>{
 for(let attempt=0;attempt<128;attempt++){
  const angle=(track.id+1)*2.399963229728653+attempt*2.399963229728653;
  const radius=.18+.34*(((Math.sin((track.id+1)*12.9898+attempt*7.233)*43758.5453)%1+1)%1);
  const u=Math.cos(angle)*4000*(track.size||1)*radius,v=Math.sin(angle)*2600*(track.size||1)*radius,c=Math.cos(-.4),s=Math.sin(-.4),offset={x:u*c-v*s,y:u*s+v*c};
  if(track.points.slice(1).every((p,i)=>waterSegment({x:track.points[i].x+offset.x,y:track.points[i].y+offset.y},{x:p.x+offset.x,y:p.y+offset.y})))return offset;
 }
 throw Error('No water-only crab core offset for '+track.name);
});
const angle=-.4,coastCos=Math.cos(angle),coastSin=Math.sin(angle);
// Pre-validate additional offsets over the whole migration path. Each market
// period draws a stable 1–3 spots per ground, with no land snaps during play.
const satelliteOffsets=tracks.map((track,index)=>{
 const rx=4000*(track.size||1),ry=2600*(track.size||1),primary=coreOffsets[index],offsets=[];
 const far=(a,b)=>Math.hypot((a.x-b.x)/rx,(a.y-b.y)/ry)>.22;
 for(let i=0;i<180&&offsets.length<8;i++){
  const theta=(index+1+i)*2.3999632297,r=.39+.23*((i*17+index*11)%23)/22;
  const u=Math.cos(theta)*rx*r,v=Math.sin(theta)*ry*r;
  const next={x:u*coastCos-v*coastSin,y:u*coastSin+v*coastCos,phase:theta};
  if(far(next,primary)&&offsets.every(offset=>far(next,offset))&&track.points.slice(1).every((p,j)=>{
   const a=track.points[j];return waterSegment({x:a.x+next.x,y:a.y+next.y},{x:p.x+next.x,y:p.y+next.y});
  }))offsets.push(next);
 }
 return offsets;
});
const roll=(id,cycle)=>{
 let n=Math.imul(id+1,0x45d9f3b)^Math.imul(cycle+27,0xd3a2646c);n=Math.imul(n^(n>>>16),0x45d9f3b);
 return (n^(n>>>16))>>>0;
};
function crabCores(g,hour,cycle){
 const first=coreOffsets[g.id]||coreOffsets[0],others=satelliteOffsets[g.id]||[],hash=roll(g.id,cycle);
 const count=Math.min(hash%3,others.length),start=(hash>>>8)%Math.max(1,others.length);
 const offsets=[first,...Array.from({length:count},(_,i)=>others[(start+i)%others.length])];
 const peak=groundPotential(g,'crab',hour);
 return offsets.map((o,i)=>{
  const phase=o.phase??g.id*1.7,t=(hour/175)+phase;
  return {x:g.x+o.x+42*Math.sin(t),y:g.y+o.y+42*Math.cos(t),rx:g.rx*(i?.19:.3),ry:g.ry*(i?.19:.3),angle:g.angle,potential:peak*(i?.9:1)};
 });
}
export function crabHotspots(g,hour=0,cycle=marketCycle(hour)){return crabCores(g,hour,cycle);}
export function groundsAt(hour=0){return tracks.map(track=>{const time=Math.max(0,Number.isFinite(hour)?hour:0)/HOURS,index=Math.floor(time)%(track.points.length-1),t=time-Math.floor(time),u=t*t*(3-2*t),a=track.points[index],b=track.points[index+1];return{id:track.id,name:track.name,region:track.region,species:track.species,size:track.size,x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,rx:4000*(track.size||1),ry:2600*(track.size||1),angle:-.4};});}
export function crabAbundance(x,y,hour=0,cycle=marketCycle(hour)){
 if(!inWorld(x,y)||isLand(x,y))return 0;
 let richest=.12;
 for(const g of groundsAt(hour)){
  if(Math.abs(x-g.x)>g.rx*1.3||Math.abs(y-g.y)>g.rx*1.3)continue;
  const c=Math.cos(g.angle),s=Math.sin(g.angle);
  for(const [i,p] of crabCores(g,hour,cycle).entries()){
   const dx=x-p.x,dy=y-p.y,w=i?.43:.55,u=(c*dx+s*dy)/(g.rx*w),v=(-s*dx+c*dy)/(g.ry*w);
   richest=Math.max(richest,p.potential*Math.exp(-2*(u*u+v*v)));
  }
 }
 return richest;
}
export function soakedAbundance(p,hour){if(p.legacyAbundance!==undefined)return p.legacyAbundance;const elapsed=Math.max(0,hour-p.setAt);return [1/6,.5,5/6].reduce((sum,t)=>sum+crabAbundance(p.x,p.y,p.setAt+elapsed*t),0)/3;}

// Fictional seasonal productivity, shared by actual yield and uncertain player forecasts.
export function groundPotential(g,species,hour=0){if(g.name==='Reymonds spot'&&species==='crab')return .94+.04*Math.sin(hour/72+g.id);if(g.id===0&&species==='crab')return 1;return Math.max(.3,Math.min(1,.64+.22*Math.sin(g.id*2.17+(species==='salmon'?2.8:0))+.13*Math.sin(hour/72+g.id)));}
export function groundReport(g,species,rank,hour=0,pressure=1){if(!(rank>0))return null;rank=Math.min(5,Math.floor(rank));const value=groundPotential(g,species,hour)*100,margin=30-rank*5,error=Math.sin(g.id*3.4+hour/120+(species==='salmon'?1:0))*margin*.4,mid=Math.round((value+error)/5)*5;const factor=species==='crab'?pressure:1;return {low:Math.round(Math.max(0,mid-margin)*factor),high:Math.round(Math.min(100,mid+margin)*factor)};}
export function salmonAbundance(x,y,hour=0){if(!inWorld(x,y)||isLand(x,y))return 0;return Math.max(.15,...groundsAt(hour).map(g=>groundPotential(g,'salmon',hour)*Math.exp(-((x-g.x)**2+(y-g.y)**2)/(g.rx*g.ry*.3))));}

// Rank V reveals the dense core of the same abundance field used by pots and sonar.
export function crabHotspot(g,rank,hour=0){return rank>=5?crabHotspots(g,hour)[0]:null;}

// Direction along the current water-only segment, including its next leg at a turn.
export function groundMotion(g,rank,hour=0){if(!(rank>=4))return null;const track=tracks[g.id];if(!track)return null;const time=Math.max(0,Number.isFinite(hour)?hour:0)/HOURS,index=Math.floor(time)%(track.points.length-1),a=track.points[index],b=track.points[index+1],dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);return length>.001?{x:dx/length,y:dy/length}:null;}

export function crabGroundAt(point,hour=0){let best=null,score=Infinity;for(const g of groundsAt(hour)){const dx=point.x-g.x,dy=point.y-g.y,c=Math.cos(g.angle),s=Math.sin(g.angle),q=((c*dx+s*dy)/g.rx)**2+((-s*dx+c*dy)/g.ry)**2;if(q<=1&&q<score){best=g;score=q;}}return best;}

export function sortGroundReports(reports,mode){
 const [species,metric]=mode.split('-');
 if(species!=='crab'&&species!=='salmon')return reports;
 // The sum of the displayed bounds has the same order as their midpoint.
 const score=metric==='price'?r=>r[species+'Price']:r=>r[species].low+r[species].high;
 return [...reports].sort((a,b)=>score(b)-score(a));
}
