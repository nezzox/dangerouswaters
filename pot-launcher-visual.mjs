import {potDropLocal,launcherAft} from './crane-style.mjs?v=0.18.138';
import {crewStations} from './crew-stations.mjs?v=0.18.138';
import {hullWidthAt} from './fenders.mjs?v=0.18.132';
import {rackPositions,rackScale,deckHardware,boxesOverlap,potBounds} from './vessel-style.mjs?v=0.18.138';
import {deckSign,workX,fishingHullProfile,isSkybridge,SKYBRIDGE_FEED} from './vessel-profile.mjs?v=0.18.132';

const clamp=(n,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n));
const smooth=n=>{const t=clamp(n);return t*t*(3-2*t);};
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const frameCache=new Map();
const pivot=[0,1.184,.33]; // Authoring point in the Blender cradle, local launch direction +Z.
const loadPoint=[0,.47,-.15];
const exitPoint=[0,.17,.89];
const sternMount=design=>design.hauler==='stern'||launcherAft(design);
const headFor=(design,mount)=>sternMount(design)?Math.PI/2:mount.side<0?Math.PI:0;
const identityY=1.78;
const mountDimensions=design=>rackScale(design).map((s,i)=>s*Math.min(1.30,1+Math.max(0,(design.beam||7.6)-7.6)*[.016,.031,.023][i]));
function anchorBasis(anchor,side,stern,scale){
 const heading=stern?Math.PI/2:side<0?Math.PI:0;
 const c=Math.round(Math.cos(heading)),k=Math.round(Math.sin(heading)),[sx,sy,sz]=scale;
 return new Float64Array([c*sx,0,k*sx,0,0,sy,0,0,-k*sz,0,c*sz,0,...anchor,1]);
}
const localPoint=(m,[x,y,z])=>[m[0]*x+m[8]*z+m[12],m[5]*y+m[13],m[2]*x+m[10]*z+m[14]];
const bbox=points=>({min:[0,1,2].map(i=>Math.min(...points.map(p=>p[i]))),max:[0,1,2].map(i=>Math.max(...points.map(p=>p[i])))});
const envelope=(m,x=.87,z=.57,h=1.32)=>bbox([[-x,0,-z],[-x,h,z],[x,h,-z],[x,0,z]].map(p=>localPoint(m,p)));
const edgeWidth=(d,x)=>hullWidthAt(x*deckSign(d),d);

export function potLauncherMount(design,side=1){
 const s=side<0?-1:1,stern=sternMount(design),key=[design.id,design.hullStyle,design.length,design.beam,design.pots,s,stern].join('/');
 if(frameCache.has(key))return frameCache.get(key);
 const drop=potDropLocal(design,s,0,true),scale=mountDimensions(design),profile=fishingHullProfile(design),solid=deckHardware(design).solid;
 const crew=[...crewStations(design),...crewStations(design,{kind:'haul',side:s})].map(st=>st.target);
 const reserve=rackPositions(Math.max(0,Math.min(200,(design.pots??8)+29)),design).filter(p=>p.y<identityY+scale[1]*1.7);
 const footHeight=identityY+(stern?-.025:0);
 let winner=null;
 // Place feet inboard and ask the existing hull, fixed gear and low rack geometry for a free berth.
 const aft=design.forwardWork?1:-1;
 const candidates=stern?(launcherAft(design)?[-11.54,-11.62,-11.33]:[-11.10,-11.33,-10.97]).flatMap(x=>[0,.62,-.62,1.05,-1.05].map(z=>[x,footHeight,z])):
  [1.32,-1.32,1.50,-1.50,1.80,-1.80,2.12,-2.12,2.38,-2.38,2.63,-2.63,2.92,-2.92,.88,-.88,3.22,-3.22,3.55,-3.55].flatMap(dx=>{
   const x=drop[0]+dx*aft;
   const width=Math.min(edgeWidth(design,x-.87*scale[0]),edgeWidth(design,x+.87*scale[0]));
   return [0,.16,.28].map(railInset=>[x,footHeight,s*(width-.64*scale[2]-.10-railInset)]);
  });
 for(const [i,anchor] of candidates.entries()){
  const m=anchorBasis(anchor,s,stern,scale),box=envelope(m);
  if(box.min[0]<-11.98||box.max[0]>11.96)continue;
  const width=Math.min(edgeWidth(design,box.min[0]),edgeWidth(design,box.max[0]));
  if(Math.max(Math.abs(box.min[2]),Math.abs(box.max[2]))>=width-.035)continue;
  if(profile&&!isSkybridge(design)&&box.min[0]<profile.cabin.bow&&box.max[0]>profile.cabin.aft&&
     box.max[2]>profile.cabin.z-profile.cabin.halfWidth&&box.min[2]<profile.cabin.z+profile.cabin.halfWidth)continue;
  if(isSkybridge(design)&&box.min[0]<SKYBRIDGE_FEED.fore+.17&&box.max[0]>SKYBRIDGE_FEED.aft-.17&&
     box.min[2]<SKYBRIDGE_FEED.z+.57&&box.max[2]>SKYBRIDGE_FEED.z-.57)continue;
  const fixed=solid.filter(o=>boxesOverlap(o,box)).length;
  const rack=reserve.filter(p=>boxesOverlap(potBounds(p),box)).length;
  const crowd=crew.filter(([x,z])=>Math.hypot(Math.max(box.min[0]-x,0,x-box.max[0]),Math.max(box.min[2]-z,0,z-box.max[2]))<.27).length;
  const score=fixed*10000+rack*100+crowd*1000+i;
  if(!winner||score<winner.score)winner={matrix:m,anchor,scale,side:s,bounds:box,score,contacts:{fixed,rack,crowd}};
  if(!fixed&&!rack&&!crowd)break;
 }
 // Fallback sits just inside the working edge, independent of decorative rails.
 if(!winner){
  const x=stern?-11.05:workX(design,-4.55),width=edgeWidth(design,x);
  const anchor=[x,footHeight,stern?0:s*(width-.90)],matrix=anchorBasis(anchor,s,stern,scale);
  winner={matrix,anchor,scale,side:s,bounds:envelope(matrix),score:1e6,contacts:{fixed:0,rack:0,crowd:0}};
 }
 const {matrix}=winner;
 const result={...winner,drop,hinge:localPoint(matrix,pivot),heading:headFor(design,winner),load:localPoint(matrix,pivot.map((v,i)=>v+loadPoint[i]))};
 frameCache.set(key,result);
 return result;
}

function rotateWithCradle([x,y,z],r){
 const c=Math.cos(r),s=Math.sin(r);
 return [x+pivot[0],y*c-z*s+pivot[1],y*s+z*c+pivot[2]];
}
const durationProgress=job=>Number.isFinite(job?.elapsed)&&job.duration>0?clamp(job.elapsed/job.duration):0;
export function potLauncherVisualPose(job,vessel,design,side=1){
 const mount=potLauncherMount(design,side);
 if(!job?.launcher||job.kind!=='deploy')return {mount,tip:0,indicator:0,pot:null};
 const p=durationProgress(job);
 const tip=1.42*(smooth((p-.56)/.20)-smooth((p-.88)/.12));
 const indicator=p<.48?1:p<.9?2:1;
 if(job.released||p>=.90)return {mount,tip,indicator,pot:null,progress:p};
 const phase=p<.50?'load':p<.72?'tilt':'release';
 const load=mount.load,loadedSlot=rackPositions(Math.min(200,(vessel?.deck||0)+1),design);
 const last=loadedSlot.at(-1),start=last?[last.x,last.y,last.z]:[mount.anchor[0]-1.9,2.55,mount.anchor[2]*.36];
 let position,roll=0;
 if(phase==='load'){
  const high=Math.max(load[1]+1.65,start[1]+.5,4.35),above=[load[0],high,load[2]];
  position=p<.11?lerp(start,[start[0],high,start[2]],smooth(p/.11)):
   p<.31?lerp([start[0],high,start[2]],above,smooth((p-.11)/.20)):
   lerp(above,load,smooth((p-.31)/.19));
 }else if(phase==='tilt'){
  const u=smooth((p-.50)/.22);
  position=localPoint(mount.matrix,rotateWithCradle(lerp(loadPoint,exitPoint,u),tip));
  position[1]+=.30*u*u;
  roll=tip;
 }else{
  const takeOff=1.42*smooth((.72-.56)/.20),forward=smooth((p-.72)/.095),fall=smooth((p-.79)/.11),
   start=localPoint(mount.matrix,rotateWithCradle(exitPoint,takeOff));
  start[1]+=.30;
  position=lerp(start,mount.drop,forward);
  // A real gameplay drop happens at .90; the animated pot first clears the visible rail.
  position[1]=start[1]*(1-fall)+Math.sin(forward*Math.PI)*.56;
  roll=tip+forward*.51;

 }
 // Check a conservative swept cage box while it straddles the visible guard rail.
 const [,sy,sz]=rackScale(design),stern=sternMount(design),sine=Math.abs(Math.sin(roll)),cosine=Math.abs(Math.cos(roll));
 const halfHeight=(.64*cosine+.89*sine)*sy;
 const halfSide=(.89*cosine+.64*sine)*(stern?rackScale(design)[0]:sz);
 const outside=stern?-position[0]-11.98:Math.abs(position[2])-edgeWidth(design,position[0]);
 const clearance=smooth((outside+halfSide+.25)/.25)*(1-smooth((outside-halfSide-.025)/.23));
 position[1]+=(Math.max(position[1],2.96+halfHeight)-position[1])*clearance;
 const status=phase==='load'?'Loading the launcher':phase==='tilt'?'Tipping the launcher':'Setting the pot';
 return {mount,tip,indicator,progress:p,pot:{position,launcher:true,roll,heading:mount.heading,craneActive:phase==='load',visible:true,job,sequence:p,suppressSway:true,
  craneTip:phase==='load'?[position[0],Math.max(position[1]+1.10,4.85),position[2]]:null,tip:roll,hatch:0,crabs:false,stage:status}};
}
export const potLauncherHingeLocal=()=>[...pivot];
