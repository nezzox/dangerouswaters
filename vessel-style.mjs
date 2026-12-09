import {craneControlLocal,cranePivotLocal,hasRotaryCrane,hasTwoHaulerSides,isDeepwell} from './crane-style.mjs?v=0.18.128';
import {crewStations} from './crew-stations.mjs?v=0.18.128';
import {hullWidthAt} from './fenders.mjs?v=0.18.128';
import {deckSign,workX,fishingHullProfile,offshoreFittings,waterOpening,isSkybridge,isLongwake,LONGWAKE_GEAR,SKYBRIDGE_TOWERS,SKYBRIDGE_FEED,SKYBRIDGE_BAY,isNightglass,NIGHTGLASS_CRANE,NIGHTGLASS_HATCH,NIGHTGLASS_LIFT,isSplitBow,SPLIT_BOW} from './vessel-profile.mjs?v=0.18.128';
export function vesselStyle(design={}){const family=Number(/^boat-(\d+)-/.exec(design.id||'')?.[1]||0),profile=fishingHullProfile(design);return {family:family||(profile?14:0),netLane:!!design.salmon,gantry:[2,3,4,6,9,10].includes(family),exhausts:[2,7,9,10].includes(family)?2:1,upperBridge:[6,9,10].includes(family),bowShield:family===7,radarArch:[1,3,5,8].includes(family)};}
export function potRackPosition(i,design={}){return design.salmon?{x:-10+Math.floor(i/4)*2,z:1.7,y:2.4+(i%4)*1.25}:{x:-10+Math.floor(i/6)*2,z:-2.05+(i%2)*2.05,y:2.4+Math.floor((i%6)/2)*1.25};}

export const boxesOverlap=(a,b)=>a.min.every((v,i)=>v<b.max[i]&&a.max[i]>b.min[i]);
export const rackScale=design=>!design?.id||design.id==='nordvind'?[1,1,1]:[24/design.length,1/(1+(design.length-24)*.012),7.6/design.beam];
export const potBounds=p=>{const [x,y,z]=p.scale||[1,1,1];return {min:[p.x-.89*x,p.y-.62*y,p.z-.87*z],max:[p.x+.89*x,p.y+.62*y,p.z+.87*z]};};
export function gantryPlacement(design={}){
 const style=vesselStyle(design);
 if(!style.gantry)return null;
 const x=style.family===2?-7:-9.8,sign=deckSign(design);
 const z=Math.min(3.25,hullWidthAt(x*sign,design)-.22,hullWidthAt((x+1.4)*sign,design)-.22);
 return {x,z,height:design.salmon?7.6:6.8};
}
const hardwareCache=new Map();
const layoutKey=d=>(d.id||'starter')+'/'+(d.hauler||'starboard')+'/'+!!d.salmon+'/'+(d.length||24)+'/'+(d.beam||7.6)+'/'+deckSign(d)+'/'+(d.hullStyle||'');
export function deckHardware(design={}){const key=layoutKey(design);if(!hardwareCache.has(key))hardwareCache.set(key,buildDeckHardware(design));return hardwareCache.get(key);}
function buildDeckHardware(design={}){const style=vesselStyle(design),solid=[],work=[];if(!style.family)return {solid,work};
 if(isSplitBow(design)){
  for(const [x,y,z,r] of [[...SPLIT_BOW.pivot,.28],[...SPLIT_BOW.control,.23],[...SPLIT_BOW.winch,.34]])
   solid.push({min:[x-r,1.7,z-r],max:[x+r,y+.12,z+r]});
  const {hatch:{x,z},opening:[a,b,h]}=SPLIT_BOW;
  solid.push({min:[x-.95,1.6,z-.95],max:[x+.95,3.1,z+.95]},{min:[a,1.6,-h],max:[b,18,h]});
  work.push({min:[3.60,1.7,-3.3],max:[12.2,7,3.3]});
  const c=fishingHullProfile(design).cabin;
  solid.push({min:[c.aft,1.7,c.z-c.halfWidth],max:[c.bow,c.roof,c.z+c.halfWidth]});
  return {solid,work};
 }
 if(isNightglass(design)){
  const footprint=(x,z,hx,hz)=>({min:[x-hx,1.6,z-hz],max:[x+hx,3.4,z+hz]});
  for(const [x,,z] of [NIGHTGLASS_CRANE.pivot,NIGHTGLASS_CRANE.control,NIGHTGLASS_CRANE.winch])solid.push(footprint(x,z,.24,.25));
  solid.push(footprint(NIGHTGLASS_LIFT.x,NIGHTGLASS_LIFT.z,NIGHTGLASS_LIFT.halfX,NIGHTGLASS_LIFT.halfZ),
    footprint(NIGHTGLASS_HATCH.x,NIGHTGLASS_HATCH.z,.9,.9));
  return {solid,work};
 }
 const rotary=hasRotaryCrane(design),sides=hasTwoHaulerSides(design)?[-1,1]:[design.hauler==='port'?-1:1];for(const side of sides){if(isLongwake(design))continue;if(design.hauler==='stern'){solid.push({min:[-8.32,1.7,1.38],max:[-7.88,5.35,1.82]},{min:[-10.5,1.6,-.5],max:[-9.5,3.2,.5]});work.push({min:[-8.7,1.7,1.05],max:[-7.35,5.7,2.35]});}else{if(!rotary&&!isDeepwell(design))solid.push({min:[-1.73,1.7,side*2.1-.23],max:[-1.27,5.35,side*2.1+.23]});solid.push({min:[-3.45,1.6,side*3.04-.45],max:[-2.55,3.15,side*3.04+.45]});work.push({min:[-4.25,1.7,side>0?1.65:-3.3],max:[-2.35,5.7,side>0?3.3:-1.65]});}}
 if(isLongwake(design)){
  for(const [x,y,z,r] of [[...LONGWAKE_GEAR.pivot,.28],[...LONGWAKE_GEAR.control,.23],[-10.65,3,1.77,.38]])
   solid.push({min:[x-r,1.7,z-r],max:[x+r,y+.12,z+r]});
  work.push({min:[-12,1.7,-1.22],max:[-8.54,7,1.22]});
 }
 if(isDeepwell(design)){
  for(const [x,y,z,r] of [[...cranePivotLocal(design,1),.35],[...craneControlLocal(design,1),.24]])
   solid.push({min:[x-r,1.7,z-r],max:[x+r,y+.12,z+r]});
 }
 if(rotary){
  solid.push({min:[-.78,1.7,-.78],max:[.78,5.1,.78]},{min:[.64,1.7,1.19],max:[1.06,3.05,1.65]});
  work.push({min:[-4.25,1.7,-1.05],max:[2.05,99,1.1]});
 }
 if(fishingHullProfile(design)){
  solid.push({min:[-2.95,1.6,-1.56],max:[-.85,4,.65]});
 }
 for(const {x,z,l,w,h} of offshoreFittings(design))solid.push({min:[x-l/2,1.7,z-w/2],max:[x+l/2,1.7+h,z+w/2]});
 if(isSkybridge(design)){
  const {aft,fore,z,halfWidth}=SKYBRIDGE_TOWERS;
  for(const side of [-1,1])solid.push({min:[aft,1.7,side*z-halfWidth],max:[fore,5.54,side*z+halfWidth]});
  const track=SKYBRIDGE_FEED,{doorX,doorBottom,doorHeight,doorTravel,halfWidth:bayHalf}=SKYBRIDGE_BAY;
  const back=track.aft-.58,top=doorBottom+doorHeight+doorTravel+.08;
  for(const wall of [track.z-bayHalf-.074,track.z+bayHalf])
   solid.push({min:[back,1.74,wall],max:[doorX+.085,top,wall+.074]});
  solid.push({min:[back-.04,1.74,track.z-bayHalf],max:[back+.04,top,track.z+bayHalf]});
 }
 const opening=waterOpening(design);
 if(opening){const [lo,hi,z]=opening;solid.push({min:[lo,1.6,-z],max:[hi,18,z]});}
 if(design.hullStyle==='ironline'){
  for(const z of [-3.23,3.23])solid.push({min:[-6.14,1.72,z-.21],max:[-5.06,6.42,z+.21]});
  solid.push({min:[-5.71,4.95,-3.45],max:[-4.99,6.43,3.45]});
 }
 if(design.salmon)solid.push({min:[-8.95,1.7,-2.05],max:[-6.5,3.65,.18]});
 if(style.gantry){const {x,z,height:h}=gantryPlacement(design);for(const side of [-1,1])solid.push({min:[x-.2,1.7,side*z-.2],max:[x+1.6,h+.2,side*z+.2]});solid.push({min:[x-.24,h-.24,-z-.2],max:[x+.24,h+.24,z+.2]},{min:[x-.4,h-.35,-.6],max:[x+.4,h+.35,.6]});}
 if(design.forwardWork)for(const bounds of [...solid,...work]){
  const start=bounds.min[0];
  bounds.min[0]=workX(design,bounds.max[0]);
  bounds.max[0]=workX(design,start);
 }
 return {solid,work};}
export const rackCount=count=>Math.max(0,Math.min(200,Math.floor(Number.isFinite(count)?count:0)));
const rackCache=new Map(),columnCache=new Map();
function rackColumns(design){const key=layoutKey(design);if(columnCache.has(key))return columnCache.get(key);const scale=rackScale(design),[sx,sy]=scale,profile=fishingHullProfile(design),hardware=deckHardware(design),obstacles=[...hardware.solid,...hardware.work,{min:[-3,1.6,-1.6],max:[-.8,99,.6]},{min:[9.3,1.6,-.9],max:[11.8,3,.9]}],columns=[],stations=crewStations(design).slice(0,design.offshore?3:2);
 if(hasTwoHaulerSides(design))stations.push(...crewStations(design,{kind:"haul",side:-1}).slice(0,2));
 const fits=p=>{const box=potBounds(p);
 // Ironline's loading crane lifts vertically before crossing the portal; keep a clear transfer strip.
 if(design.hullStyle==='ironline'&&box.max[0]>-5.71&&box.min[0]<-4.99)return false;
 if(isSkybridge(design)){
  const {aft,fore,z}=SKYBRIDGE_FEED;
  if(box.max[0]>aft-.44&&box.min[0]<fore+.44&&box.max[2]>z-.47&&box.min[2]<z+.47)return false;
  if(box.max[0]>SKYBRIDGE_TOWERS.fore-.12&&box.min[0]<-5.57&&box.max[2]>1.92&&box.min[2]<3.18)return false;
 }
 if(design.offshore&&profile&&box.max[1]>profile.cabin.floor-.17&&box.max[0]>profile.cabin.aft-.06&&box.min[0]<profile.cabin.bow+.12&&box.min[2]<profile.cabin.z+profile.cabin.halfWidth+.12&&box.max[2]>profile.cabin.z-profile.cabin.halfWidth-.12)return false;
 const width=Math.min(hullWidthAt(box.min[0]*deckSign(design),design),hullWidthAt(box.max[0]*deckSign(design),design));return !stations.some(({target:[x,z]})=>x>box.min[0]-.32&&x<box.max[0]+.32&&z>box.min[2]-.32&&z<box.max[2]+.32)&&Math.max(Math.abs(box.min[2]),Math.abs(box.max[2]))<width-.12&&!obstacles.some(b=>boxesOverlap(box,b));};
 const add=(x,z,raised=false)=>{const p={x,z,y:1.78+(.62+(raised?2.15:0))*sy,scale,raised};const footprint={...p,y:1.78+.62*sy};if(!fits(p)||!fits(footprint)||columns.some(c=>boxesOverlap(potBounds(c),potBounds(p))))return;columns.push(p);};
 // Close-spaced rows leave shoulder-width lanes; the central row uses supported walk-under racks.
 if(isSplitBow(design)){
  for(let x=-9.92;x<=-1.6;x+=1.9*sx)for(const z of [-2.57,-1.72,1.64,2.47])add(x,z);
  for(let x=-1.24;x<=2.9;x+=1.9*sx)for(const z of [-2.58,-1.83])add(x,z);
 } else if(isNightglass(design)){
  // All normal stock is stowed under the roof, with no pot towers on the exposed bow.
  for(let x=-7.65;x<4.2;x+=1.9*sx)for(const z of [-2.32,-1.19,.47,1.69,2.60])add(x,z);
 } else if(isLongwake(design)){
  // Two long parallel rack banks, with a clear walk and roller approach down the spine.
  for(let x=-8.0;x<=-3.8;x+=1.9*sx)for(const z of [-2.26,2.30,-1.22,1.22])add(x,z);
  for(let x=-3.31;x<=-.18;x+=1.9*sx)for(const z of [-2.20,2.20])add(x,z);
  for(let x=7.1;x<=8.25;x+=1.9*sx)for(const z of [-1.12,1.12])add(x,z);
 } else if(isSkybridge(design)){
  // Sheltered stacks on both sides of the feeder, with an open route to the tower door.
  for(let x=-10.89;x<=-7.06;x+=1.9*sx)for(const z of [-1.42,1.42])add(x,z);
  for(let x=-6.93;x<=-4.48;x+=1.9*sx)for(const z of [-2.7,-1.57,.79,2.69])add(x,z);
  for(let x=.25;x<=7.62;x+=1.9*sx)for(const z of [-2.35,-1.15,1.17,2.38])add(x,z);
 } else if(profile?.hullStyle==='fullcircle'){
  for(let x=-10.64;x<-4.45;x+=1.90*sx)for(const z of [-2.7,-.55,.55,2.7])add(x,z);
  for(let x=3.45;x<=5.31;x+=1.90*sx)for(const z of [-2.70,-.47,.47,2.70])add(x,z);
 } else if(profile){
  // Wide work decks carry low racks next to, never across, the two access lanes.
  // Reserve the entire working/door approach aft of the cabin for the deckhands.
  for(let x=-10.84;x<=-4.45;x+=1.85*sx)for(const z of [-2.79,-.67,.67,2.79])add(x,z);
  if(design.hullStyle==='deepwell')for(let x=-8.64;x<=-4.96;x+=1.85*sx)for(const z of [-2.34,2.34])add(x,z);
  if(profile.hullStyle==='landing'){
   // Forward edge racks stay clear of both the ramp itself and its central approach.
   for(let x=5.28;x<=7.74;x+=1.93*sx)for(const z of [-2.38,2.38])add(x,z);
  }else{
   // Use deck beside the wheelhouse on the island, and forecastle on the other two.
   if(profile.hullStyle==='island')for(let x=.94;x<=5.4;x+=1.93*sx)add(x,-2.16);
   for(let x=6.32;x<=8.86;x+=1.93*sx)for(const z of [-1.34,1.34])add(x,z);
  }
 }else if(design.forwardWork){
  for(let x=.5;x<=4.65;x+=2.1*sx)for(const z of [-2.42,-.1,2.57]){
   if(x<1.8&&z>0)continue;
   add(x,z);
  }
 }else{
  for(let x=-10;x<=-.8;x+=2.4*sx)for(const z of [-2.4,0,2.4])add(x,z,Math.abs(z)<.5);
 }
 // Short forecastle racks leave the windlass and central mooring passage unobstructed.
 if(!profile&&design.powertrain!=='electric'&&!design.forwardWork){
  for(let x=6.9+.89*sx;x<=9.1;x+=1.9*sx)for(const z of [-1.25,1.25])if((design.id&&design.id!=='nordvind')||z<0)add(x,z);
 }
 const data={columns,scale,fits};columnCache.set(key,data);return data;}
function rackTemplate(data){if(data.template)return data.template;const {columns,scale,fits}=data,levels=columns.map(()=>0),blocked=new Set(),result=[];while(result.length<200){let chosen=-1,pick=null;for(let i=0;i<columns.length;i++){if(blocked.has(i))continue;const c=columns[i],p={...c,y:c.y+levels[i]*1.25*scale[1]};if(!fits(p)){blocked.add(i);continue;}if(!pick||p.y<pick.y-.001){chosen=i;pick=p;}}if(!pick)throw Error('Insufficient pot rack space');result.push(pick);levels[chosen]++;}data.template=result;return result;}
export function rackPositions(count,design={}){count=rackCount(count);const key=layoutKey(design)+'/'+count;if(rackCache.has(key))return rackCache.get(key);const result=rackTemplate(rackColumns(design)).slice(0,count);
 result.top=result.reduce((top,p)=>Math.max(top,p.y),0);result.footprints=result.filter((p,i)=>result.findIndex(q=>Math.abs(q.x-p.x)<.01&&Math.abs(q.z-p.z)<.01)===i);result.footprintKey=result.footprints.map(p=>[p.x,p.z,...(p.scale||[1,1,1])].join(',')).join(';');
 if(rackCache.size>=256)rackCache.delete(rackCache.keys().next().value);rackCache.set(key,result);return result;}

export const rackFootprints=(count,design={})=>rackPositions(count,design).footprints;
export const rackFootprintKey=(count,design={})=>rackPositions(count,design).footprintKey;

export const rackFrames=design=>rackColumns(design).columns.filter(p=>p.raised);
