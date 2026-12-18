import {OLD_HARBOR_COAST_MERGED} from './old-harbor-coast-merged.mjs';
import {ST_PAUL_TERRAIN} from './st-paul-terrain-data.mjs';
import {CRAB_GROUND_DATA} from './crab-ground-data.mjs?v=0.18.132';
import {PORT_PIERS} from './port-data.mjs?v=0.18.132';
import {COAST_DATA} from './coast-data.mjs?v=0.18.132';
import {GULF_COAST_DATA} from './gulf-coast-data.mjs?v=0.18.132';
export const WORLD_VERSION=2;
export const GEO_ORIGIN={lon:-166.524,lat:53.9034};
const meters=111319.490793,cos=Math.cos(GEO_ORIGIN.lat*Math.PI/180);
export function geoToWorld(lon,lat){const delta=((lon-GEO_ORIGIN.lon+540)%360)-180;return {x:delta*meters*cos,y:(GEO_ORIGIN.lat-lat)*meters};}
export function worldToGeo(x,y){return {lon:((GEO_ORIGIN.lon+x/(meters*cos)+540)%360)-180,lat:GEO_ORIGIN.lat-y/meters};}
const nw=geoToWorld(155,66),se=geoToWorld(-135,50);
const gulfJoinX=geoToWorld(-155,0).x;
export const isCoastEdge=(a,b)=>Math.abs(a.x-gulfJoinX)>.01||Math.abs(b.x-gulfJoinX)>.01;
export const WORLD_BOUNDS={left:nw.x,right:se.x,top:nw.y,bottom:se.y};
export const WORLD_CENTER={x:(nw.x+se.x)/2,y:(nw.y+se.y)/2};
const replacedCoast=new Set(ST_PAUL_TERRAIN.coastReplaceIndices);
const replacedGulfCoast=new Set(OLD_HARBOR_COAST_MERGED.coastReplaceIndices);
const coast=[
 ...COAST_DATA.filter((_,i)=>!replacedCoast.has(i)),
 ...GULF_COAST_DATA.filter((_,i)=>!replacedGulfCoast.has(i)),
 ...OLD_HARBOR_COAST_MERGED.replacementLand,
 ...ST_PAUL_TERRAIN.mergedLand,
 ...ST_PAUL_TERRAIN.detached.flatMap(b=>b.areas),
];
export const WORLD_LAND=coast.map(p=>{const outer=p.outer.map(([a,b])=>geoToWorld(a,b)),holes=p.holes.map(r=>r.map(([a,b])=>geoToWorld(a,b)));return {outer,holes,left:Math.min(...outer.map(p=>p.x)),right:Math.max(...outer.map(p=>p.x)),top:Math.min(...outer.map(p=>p.y)),bottom:Math.max(...outer.map(p=>p.y))};});
export function pointInRing(x,y,ring){let inside=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)inside=!inside;}return inside;}
// A point-in-polygon ray can cross only edges that span its latitude.
const coastBands=new WeakMap(),coastBandSize=4096;
function coastRingContains(x,y,ring){
 if(ring.length<64)return pointInRing(x,y,ring);
 let bands=coastBands.get(ring);
 if(!bands){
  bands=new Map();
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
   const a=ring[i],b=ring[j];
   if(a.y===b.y)continue;
   const low=Math.floor(Math.min(a.y,b.y)/coastBandSize),high=Math.floor(Math.max(a.y,b.y)/coastBandSize);
   for(let row=low;row<=high;row++){
    if(!bands.has(row))bands.set(row,[]);
    bands.get(row).push(a,b);
   }
  }
  coastBands.set(ring,bands);
 }
 const edges=bands.get(Math.floor(y/coastBandSize));
 let inside=false;
 if(edges)for(let i=0;i<edges.length;i+=2){
  const a=edges[i],b=edges[i+1];
  if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)inside=!inside;
 }
 return inside;
}
function coastalLand(x,y){for(const p of WORLD_LAND){if(x<p.left||x>p.right||y<p.top||y>p.bottom)continue;if(coastRingContains(x,y,p.outer)&&!p.holes.some(r=>coastRingContains(x,y,r)))return true;}return false;}
const pierShapes=PORT_PIERS.map(r=>{const points=r.map(([a,b])=>geoToWorld(a,b));return {points,left:Math.min(...points.map(p=>p.x))-4,right:Math.max(...points.map(p=>p.x))+4,top:Math.min(...points.map(p=>p.y))-4,bottom:Math.max(...points.map(p=>p.y))+4};});
// Legacy chart/terrain control point for the retired approximate diesel marker.
// Real player service uses the surveyed City South Dock in the town's harbor.
export const ST_PAUL_DIESEL={...geoToWorld(-170.319895,57.1534),range:220};
function serviceQuay(start,end,{deck,depth,range=220,maxLength,...labels}){
 const a=geoToWorld(...start),b=geoToWorld(...end),length=Math.hypot(b.x-a.x,b.y-a.y);
 const tx=(b.x-a.x)/length,ty=(b.y-a.y)/length;
 return {...labels,x:(a.x+b.x)/2,y:(a.y+b.y)/2,tx,ty,heading:Math.atan2(ty,tx),deck,range,
  serviceOnly:true,berthOffsets:[0],inset:12,maxLength,
  apron:{start:-length/2,end:length/2,depth}};
}
// City of Saint Paul existing site plan p.94; positive-v normal inland (SW).
export const ST_PAUL_QUAY=serviceQuay([-170.28549681,57.12581380],[-170.28513685,57.12531760],{
 id:'st-paul',name:'St. Paul Harbor',chartName:'ST. PAUL',deck:4.2,depth:12,maxLength:61,
});
// 2012 City Dock, chart US5AK6HS (SLCONS 25) and AK DOT&PF 2022 facilities survey.
// NE to SW along the concrete face, with the approach trestle and town shore to the NW.
// The catwalk-connected mooring dolphins support the ~90m Tustumena, not just the 31m deck.
export const OLD_HARBOR_QUAY=serviceQuay([-153.3066250,57.1998075],[-153.3070000,57.1996275],{
 id:'old-harbor',name:'Old Harbor Ferry Dock',chartName:'OLD HARBOR',deck:4.3,depth:16.76,maxLength:90,
});
const ferryDolphins=[[-153.3073675,57.1994475],[-153.30625,57.1999875],[-153.30589,57.2001675]]
 .map(p=>geoToWorld(...p));
const trestleEnd=geoToWorld(-153.308035,57.2003475),trestleStart=geoToWorld(-153.307105,57.1998);
const trestleDX=trestleEnd.x-trestleStart.x,trestleDY=trestleEnd.y-trestleStart.y;
const trestleLength2=trestleDX**2+trestleDY**2;
function ferryStructures(x,y){
 if(Math.abs(x-OLD_HARBOR_QUAY.x)>170||Math.abs(y-OLD_HARBOR_QUAY.y)>170)return false;
 if(ferryDolphins.some(p=>(x-p.x)**2+(y-p.y)**2<4))return true;
 const dx=x-trestleStart.x,dy=y-trestleStart.y;
 const t=Math.max(-.03,Math.min(1,(dx*trestleDX+dy*trestleDY)/trestleLength2));
 return (dx-t*trestleDX)**2+(dy-t*trestleDY)**2<2.743**2;
}
export const SERVICE_ONLY_QUAYS=[ST_PAUL_QUAY,OLD_HARBOR_QUAY];
const matthewA=geoToWorld(-172.783315,60.41234),matthewB=geoToWorld(-173.004221,60.49018);
const matthewLength=Math.hypot(matthewB.x-matthewA.x,matthewB.y-matthewA.y);
const tx=(matthewB.x-matthewA.x)/matthewLength,ty=(matthewB.y-matthewA.y)/matthewLength;
// Retained coordinates identify historic saves and keep the island chart shortcut.
export const MATTHEW_QUAY={name:'St. Matthew Island',x:(matthewA.x+matthewB.x)/2+ty*32,y:(matthewA.y+matthewB.y)/2-tx*32,tx,ty,deck:6.8,heading:Math.atan2(ty,tx)};
export const DUTCH_QUAY={x:47.3186402115,y:-70.0756194544,tx:-.811539539913,ty:.584297505692,deck:6.8};
DUTCH_QUAY.heading=Math.atan2(DUTCH_QUAY.ty,DUTCH_QUAY.tx);
export const SERVICE_APRON={start:-303,end:96,depth:40};
function serviceApron(x,y,q){
 const dx=x-q.x,dy=y-q.y,u=dx*q.tx+dy*q.ty,v=-dx*q.ty+dy*q.tx;
 const a=q.apron||SERVICE_APRON;
 return u>=a.start&&u<=a.end&&v>=0&&v<=a.depth;
}
export function isLand(x,y){if(serviceApron(x,y,DUTCH_QUAY)||SERVICE_ONLY_QUAYS.some(q=>serviceApron(x,y,q))||ferryStructures(x,y)||coastalLand(x,y))return true;for(const pier of pierShapes){if(x<pier.left||x>pier.right||y<pier.top||y>pier.bottom)continue;const p=pier.points,closed=Math.hypot(p[0].x-p.at(-1).x,p[0].y-p.at(-1).y)<.1;if(closed&&pointInRing(x,y,p))return true;for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));if(Math.hypot(x-a.x-t*dx,y-a.y-t*dy)<3)return true;}}return false;}
export const inWorld=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&x>=nw.x&&x<=se.x&&y>=nw.y&&y<=se.y;
export function clearWater(x,y,radius=28){return !isLand(x,y)&&[0,1,2,3,4,5,6,7].every(i=>!isLand(x+Math.cos(i*Math.PI/4)*radius,y+Math.sin(i*Math.PI/4)*radius));}
export function nearestWater(x,y){if(clearWater(x,y))return {x,y};for(let r=35;r<=3500;r+=35)for(let i=0;i<24;i++){const a=i*Math.PI/12,nx=x+Math.cos(a)*r,ny=y+Math.sin(a)*r;if(clearWater(nx,ny))return {x:nx,y:ny};}return {x:180,y:100};}
export const PLACES=[['Dutch Harbor',-166.5215,53.9027],['Unalaska',-166.542,53.8736],['Amaknak Island',-166.551,53.919],['Unalaska Island',-166.9,53.7],['Akutan',-165.773,54.134],['Akutan Island',-165.91,54.12],['Unimak Island',-164.1,54.82],['St. Matthew Island',-172.85,60.46],['St. Paul',-170.28,57.125],['St. George',-169.55,56.60],['Bristol Bay',-162.6,58],['Bering Sea',-174,59],['Alaska',-161,62],['Chukotka',173,64],['Kamchatka',160.8,57.5],['Gulf of Alaska',-145,55.8],['Kodiak Island',-153.7,57.4],['Shelikof Strait',-154.65,58.12],['Cook Inlet',-152.63,59.42],['Kenai Peninsula',-150.1,60.08],['Prince William Sound',-147.85,60.52],['Cape Spencer',-136.65,58.2]].map(([name,lon,lat])=>({name,lon,lat,...geoToWorld(lon,lat)}));
export const GULF_CHART_CENTER=geoToWorld(-148,57);
export const FISHING_GROUNDS=CRAB_GROUND_DATA.map(({lon,lat,...ground})=>({...ground,...geoToWorld(lon,lat)}));
export function migrateWorld(s){if(s.worldVersion===WORLD_VERSION)return s;let moved=0;const relocate=p=>{if(isLand(p.x,p.y)){Object.assign(p,nearestWater(p.x,p.y));moved++;}};for(const p of s.pots)p.legacyAbundance??=Math.max(.12,...[[850,-650],[1450,580],[-650,-1100]].map(([x,y])=>Math.exp(-((p.x-x)**2+(p.y-y)**2)/550000)));for(const n of s.nets||[])n.legacyAbundance??=Math.max(.15,...[[850,-650],[1450,580],[-650,-1100]].map(([x,y])=>Math.exp(-((n.x-x)**2+(n.y-y)**2)/900000)));const invalidStart=isLand(s.x,s.y);relocate(s);if(invalidStart&&s.deckJob?.kind==='unload')s.deckJob=null;for(const p of [...s.pots,...(s.nets||[])])relocate(p);for(const b of s.career?.fleet||[]){relocate(b);for(const p of [...(b.pots||[]),...(b.nets||[])])relocate(p);b.navigation=null;}if(s.deckJob){const target=s.deckJob.kind==='haul'?s.pots.find(p=>p.id===s.deckJob.potId):s.deckJob.kind==='netHaul'?s.nets.find(p=>p.id===s.deckJob.netId):null;if(target){s.deckJob.x=target.x;s.deckJob.y=target.y;}if(s.deckJob.released)relocate(s.deckJob.released);}s.worldVersion=WORLD_VERSION;if(moved)s.message='Geographic chart updated. Fishing gear preserved; positions on land moved to nearby water.';return s;}

export const daylightAt=hour=>Math.max(.035,Math.sin(((hour%24)-6)/12*Math.PI));
