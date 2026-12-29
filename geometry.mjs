import {buildDeckCrewModels} from './deck-crew-models.mjs';
import {fleetDetails} from './fleet-detail-data.mjs?v=0.18.140';
import {detailFamily,panelMounts,placePanel} from './fleet-detail-placement.mjs?v=0.18.140';
import {positions as servicePositions,skin as serviceSkin} from './vessel-service-data.mjs';
import {positions as sideplatePositions,skin as sideplateSkin} from './vessel-sideplate-data.mjs';
import {positions as searchlightPositions,skin as searchlightSkin} from './vessel-searchlight-data.mjs';
import {positions as worklightPositions,skin as worklightSkin} from './vessel-worklight-data.mjs';
import {positions as iceboundPositions,skin as iceboundSkin} from './icebound-blender-data.mjs';
import {positions as nordvindPositions,skin as nordvindSkin} from './nordvind-blender-data.mjs?v=0.18.140';
import {cargoHatchAperture,cargoHatchLocal,HATCH_HALF,HATCH_DECK_Y,HATCH_LEAF_SIZE,HATCH_TRAVEL} from './cargo-hatch.mjs?v=0.18.132';
import {deckSign,hullPaint,vesselExterior,workX,HIGHWATER_SEARCHLIGHT,fishingHullProfile,CATAMARAN_HULL_STATIONS,offshoreFittings,waterOpening,FULL_CIRCLE_CABIN_OUTLINE,isNightglass,NIGHTGLASS_LIFT,NIGHTGLASS_WORK,isSkybridge,isLongwake,LONGWAKE_GEAR,SKYBRIDGE_TOWERS,SKYBRIDGE_FEED,SKYBRIDGE_BAY,LANDING_RAMP_HALF_WIDTH,LANDING_RAMP_HINGE,isSplitBow,SPLIT_BOW} from './vessel-profile.mjs?v=0.18.132';
import {bridgeHeights,exhaustOutlets,workLights} from './deck-effects.mjs?v=0.18.132';
import {craneColor,craneControlLocal,cranePivotLocal,isDeepwell} from './crane-style.mjs?v=0.18.138';
import {crewStations} from './crew-stations.mjs?v=0.18.138';
import {canStand} from './deck-layout.mjs?v=0.18.138';
import {lineHaulerMounts} from './line-hauler.mjs?v=0.18.138';
import {vesselStyle,rackPositions,rackFrames,gantryPlacement} from './vessel-style.mjs?v=0.18.138';
import {HULL_STATIONS,hullWidthAt,splineStation} from './fenders.mjs?v=0.18.132';
import {appendKingCrab} from './crab-render-mesh.mjs';
import {appendPotSupportRack} from './pot-support-rack.mjs';
const steel=[.19,.24,.25],paint=[.68,.7,.64],dark=[.045,.08,.1],glass=[.055,.13,.17],brass=[.43,.31,.13],orange=[.72,.29,.065];
export function geometry(){const data=[];
 function tri(a,b,c,color,rough=.6,emit=0){const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],len=Math.hypot(...n);if(len<1e-8)return;for(const p of [a,b,c])data.push(...p,...n.map(x=>x/len),...color,rough,emit);}
 function quad(a,b,c,d,color,rough=.6,emit=0){tri(a,b,c,color,rough,emit);tri(a,c,d,color,rough,emit);}
 function box(x,y,z,w,h,d,col=paint,r=.6,emit=0){const a=x-w/2,b=x+w/2,c=y-h/2,e=y+h/2,f=z-d/2,g=z+d/2;quad([a,c,f],[a,e,f],[b,e,f],[b,c,f],col,r,emit);quad([b,c,g],[b,e,g],[a,e,g],[a,c,g],col,r,emit);quad([a,e,f],[a,e,g],[b,e,g],[b,e,f],col,r,emit);quad([a,c,g],[a,c,f],[b,c,f],[b,c,g],col,r,emit);quad([a,c,g],[a,e,g],[a,e,f],[a,c,f],col,r,emit);quad([b,c,f],[b,e,f],[b,e,g],[b,c,g],col,r,emit);}
 function tube(a,b,r,col=steel,segments=12,rough=.45,emit=0){const axis=b.map((x,i)=>x-a[i]),l=Math.hypot(...axis);if(l<.0001)return;const n=axis.map(v=>v/l),ref=Math.abs(n[1])>.9?[1,0,0]:[0,1,0],u=[n[1]*ref[2]-n[2]*ref[1],n[2]*ref[0]-n[0]*ref[2],n[0]*ref[1]-n[1]*ref[0]],ul=Math.hypot(...u);for(let i=0;i<3;i++)u[i]/=ul;const v=[n[1]*u[2]-n[2]*u[1],n[2]*u[0]-n[0]*u[2],n[0]*u[1]-n[1]*u[0]],p=(o,t)=>o.map((x,i)=>x+r*(u[i]*Math.cos(t)+v[i]*Math.sin(t)));for(let i=0;i<segments;i++){const t=i*Math.PI*2/segments,k=(i+1)*Math.PI*2/segments;const start=data.length;quad(p(a,k),p(b,k),p(b,t),p(a,t),col,rough,emit);for(let j=start;j<data.length;j+=11){const d=[data[j]-a[0],data[j+1]-a[1],data[j+2]-a[2]],along=d.reduce((v,c,k)=>v+c*n[k],0),radial=d.map((v,k)=>v-along*n[k]),rl=Math.hypot(...radial);for(let k=0;k<3;k++)data[j+3+k]=radial[k]/rl;}tri(a,p(a,k),p(a,t),col,rough,emit);tri(b,p(b,t),p(b,k),col,rough,emit);}}
 // Rounded box with analytic edge normals: curved steelwork catches broad highlights.
 function roundedBox(x,y,z,w,h,d,r,col=paint,rough=.5){r=Math.min(r,w/2,h/2,d/2);const half=[w/2,h/2,d/2],center=[x,y,z],inner=half.map(v=>v-r),steps=k=>[-half[k],-inner[k]-r*.7,-inner[k]-r*.3,-inner[k],inner[k],inner[k]+r*.3,inner[k]+r*.7,half[k]];for(let axis=0;axis<3;axis++)for(const side of [-1,1]){const u=(axis+1)%3,v=(axis+2)%3,us=steps(u),vs=steps(v),point=(a,b)=>{const p=[0,0,0];p[axis]=side*half[axis];p[u]=a;p[v]=b;const q=p.map((c,k)=>Math.max(-inner[k],Math.min(inner[k],c))),n=p.map((c,k)=>c-q[k]),l=Math.hypot(...n);return {p:q.map((c,k)=>center[k]+c+r*n[k]/l),n:n.map(c=>c/l)};};for(let i=0;i<us.length-1;i++)for(let j=0;j<vs.length-1;j++){const a=point(us[i],vs[j]),b=point(us[i+1],vs[j]),c=point(us[i+1],vs[j+1]),d=point(us[i],vs[j+1]);for(const t of side>0?[[a,b,c],[a,c,d]]:[[a,c,b],[a,d,c]])for(const vertex of t)data.push(...vertex.p,...vertex.n,...col,rough,0);}}}
 function ellipsoid(x,y,z,rx,ry,rz,col=paint,rough=.6){const start=data.length,point=(a,b)=>[x+rx*Math.sin(a)*Math.cos(b),y+ry*Math.cos(a),z+rz*Math.sin(a)*Math.sin(b)];for(let i=0;i<10;i++)for(let j=0;j<16;j++){const a=i*Math.PI/10,b=j*Math.PI/8,c=(i+1)*Math.PI/10,d=(j+1)*Math.PI/8;if(i>0)tri(point(a,b),point(a,d),point(c,b),col,rough);if(i<9)tri(point(a,d),point(c,d),point(c,b),col,rough);}for(let k=start;k<data.length;k+=11){const n=[(data[k]-x)/(rx*rx),(data[k+1]-y)/(ry*ry),(data[k+2]-z)/(rz*rz)],l=Math.hypot(...n);for(let q=0;q<3;q++)data[k+3+q]=n[q]/l;}}
 return {data,tri,quad,box,tube,ellipsoid,roundedBox,array:()=>new Float32Array(data)};
}
function addMarineSearchlight(g,center,side=0,forward=1,authored=false){
 if(authored){
  const axis=side?[0,0,side]:[forward,0,0],right=[-axis[2],0,axis[0]];
  return addBlenderBoat(g,searchlightPositions,searchlightSkin,
   ([a,b,c])=>[center[0]+a*axis[0]+c*right[0],center[1]+b,center[2]+a*axis[2]+c*right[2]]);
 }
 const {box,tube}=g,body=[.46,.48,.45],rim=[.22,.25,.25],lens=[.57,.45,.26];
 const point=(a,b,c)=>side?[center[0]+c,center[1]+b,center[2]+side*a]:[center[0]+a*forward,center[1]+b,center[2]+c];
 tube(point(-.42,0,0),point(-.09,0,0),.30,body,16,.56);
 tube(point(-.105,0,0),point(.005,0,0),.328,rim,20,.48);
 tube(point(.004,0,0),point(.019,0,0),.276,dark,20,.18);
 tube(point(.020,0,0),point(.026,0,0),.185,lens,20,.23,1.7);
 for(const direction of [-1,1]){
  tube(point(-.21,-.43,0),point(-.23,-.22,direction*.34),.044,body,8);
  tube(point(-.23,-.22,direction*.34),point(-.23,.015,direction*.34),.044,body,8);
  tube(point(-.23,.015,direction*.28),point(-.23,.015,direction*.38),.082,rim,10);
 }
 const pedestal=point(-.21,-.44,0);
 box(...pedestal,.37,.12,.36,body,.65);
 for(const z of [-.17,0,.17]){
  tube(point(-.38,.25,z),point(-.16,.25,z),.027,rim,6);
 }
}
function addDeckFlood(g,lamp,authored=false){
 const {center,origin,direction,attachment}=lamp,{box,tube,quad}=g;
 const axis=direction,sideLen=Math.hypot(axis[2],axis[0]),right=[-axis[2]/sideLen,0,axis[0]/sideLen],up=[right[1]*axis[2]-right[2]*axis[1],right[2]*axis[0]-right[0]*axis[2],right[0]*axis[1]-right[1]*axis[0]];
 const corner=(a,b,c)=>center.map((v,k)=>v+axis[k]*a+up[k]*b+right[k]*c);
 const face=(depth,h,w)=>[corner(depth,-h,-w),corner(depth,-h,w),corner(depth,h,w),corner(depth,h,-w)];
 const shell=[.22,.25,.24],rim=[.09,.12,.12],lens=[.91,.54,.245],back=face(-.14,.18,.27),front=face(.107,.20,.30);
 box(...attachment,.23,.43,.48,steel,.62);
 for(const offset of [-.21,.21])tube([attachment[0],attachment[1]-.12,attachment[2]+offset],corner(-.12,-.22,offset),.065,steel,9);
 if(authored)return addBlenderBoat(g,worklightPositions,worklightSkin,([a,b,c])=>corner(a,b,c));
 for(let i=0;i<4;i++){const j=(i+1)%4;quad(back[i],back[j],front[j],front[i],shell,.57);tube(front[i],front[j],.029,rim,7);}
 quad(...back,shell,.63);quad(...front,rim,.4);
 const glass=face(.116,.155,.252);for(let i=0;i<4;i++)g.tri(origin,glass[(i+1)%4],glass[i],lens,.22,1.67);
 for(const offset of [-.17,0,.17])tube(corner(.147,-.157,offset),corner(.147,.157,offset),.013,steel,6);
}
function buildOffshoreBridge(g,profile,paint,authoredCabin=false,previewVisuals=false,design={}){
 const {box,tube,quad,ellipsoid}=g;
 const {family,electric,trim}=profile;
 const carrier=family===12;
 const {stepped,compact,sill,top}=bridgeHeights(profile);
 // Lower cabin, sill, glazing header and visor have distinct footprints.
 const ring=(aft,bow,width,corner,y)=>[
  [aft,y,-width+corner],[aft+corner,y,-width],[bow-corner,y,-width],[bow,y,-width+corner],
  [bow,y,width-corner],[bow-corner,y,width],[aft+corner,y,width],[aft,y,width-corner]
 ];
 const skirt=ring(.23,electric?7.18:compact?5.95:6.65,2.62,electric?.95:.43,1.78);
 const base=ring(.23,compact?5.85:6.49,2.62,electric?.94:.43,3.65);
 const lower=ring(stepped?.78:electric?.7:compact?.55:.38,electric?6.45:compact?5.65:6.47,
  carrier?3.02:electric?2.88:stepped?2.77:compact?2.30:2.62,carrier?1.35:electric?1.18:compact?.8:.46,sill);
 const upper=ring(stepped?.65:compact?1.22:.64,(electric?6.03:compact?4.72:6.28)-.5*(profile.rake-.7),
  carrier?3.18:electric?3.02:stepped?2.91:compact?2.17:2.68,carrier?1.30:electric?1.16:compact?.83:.55,top);
 const roof=ring(upper[0][0]-.23,upper[3][0]+.30,Math.abs(upper[1][2])+.23,electric?1.23:.64,top+.23);
 // The working deck door sits in the aft bulkhead of every bridge.
 for(const row of [skirt,base,lower]){
  row[0][2]=-2.31;
  row[7][2]=2.31;
 }
 if(!authoredCabin){
 const aftPoint=(row,z)=>[row[0][0],row[0][1],z];
 for(const [a,b,color] of [[skirt,base,paint],[base,lower,paint],[lower,upper,paint],[upper,roof,trim]]){
  for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length;
   if(family===13||i!==7||(a!==skirt&&a!==base)){
    quad(a[i],b[i],b[j],a[j],color,.49);
    continue;
   }
   for(const [right,left] of [[2.31,2.19],[1.11,-2.31]]){
    quad(aftPoint(a,right),aftPoint(b,right),aftPoint(b,left),aftPoint(a,left),color,.49);
   }
   if(b[0][1]>3.9){
    const fraction=(3.9-a[0][1])/(b[0][1]-a[0][1]);
    const header=[a[0][0]+(b[0][0]-a[0][0])*fraction,3.9];
    quad([...header,2.19],aftPoint(b,2.19),aftPoint(b,1.11),[...header,1.11],color,.49);
   }
  }
 }
 for(let i=1;i<7;i++)g.tri(roof[0],roof[i+1],roof[i],trim,.45);
 if(previewVisuals&&!authoredCabin){
  // Scaled modules sit behind the windscreen, outside of the radar stay,
  // exhaust and solar panel footprints. Compact and Arctic hulls keep their
  // original silhouette rather than sharing a new generic wheelhouse.
  const sided=[roof[1],roof[2]],middle=(sided[0][0]+sided[1][0])*.5;
  const z=Math.abs(sided[0][2])-(electric?.34:.53);
  addServiceModule(g,[middle+(stepped?.16:.37),top+.23,-z],electric?[.82,.48,.78]:[compact?.72:1,.80,.85],trim);
  if(!electric&&!compact)addServiceModule(g,[middle+.48,top+.23,z],[.65,.58,.67],trim);
 }
 const at=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
 for(let i=0;i<8;i++){
  const j=(i+1)%8,a=lower[i],b=lower[j],c=upper[i],d=upper[j];
  const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz);
  const panes=i===3?(electric?5:stepped?6:compact?3:5):i===1||i===5?(stepped?4:3):i===7?0:1;
  const point=(u,v)=>{const p=at(at(a,b,u),at(c,d,u),v);return [p[0]+dz/len*.028,p[1],p[2]-dx/len*.028];};
  for(let k=0;k<panes;k++){
   const start=(k+.09)/panes,end=(k+.91)/panes;
   const vertices=[point(start,.13),point(start,.89),point(end,.89),point(end,.13)];
   quad(...vertices,glass,.10);
   for(let n=0;n<4;n++)tube(vertices[n],vertices[(n+1)%4],.021,dark,6);
  }
 }
 }
 if(previewVisuals){
  // The lower wheelhouse is vertical and planar. Mount kits only where
  // both lower and upper rings share the exact same support face.
  for(const [side,i] of [1,5].entries()){
   const z=base[i][2],left=Math.max(Math.min(skirt[i][0],skirt[i+1][0]),Math.min(base[i][0],base[i+1][0])),
    right=Math.min(Math.max(skirt[i][0],skirt[i+1][0]),Math.max(base[i][0],base[i+1][0]));
   // Icebound's authored inspection plates flank the middle bay; avoid
   // covering those, the registration lettering or the grounding cable.
   const lo=authoredCabin?2.54:left,hi=authoredCabin?4.25:right;
   const a=z<0?[lo,z]:[hi,z],b=z<0?[hi,z]:[lo,z];
   addFleetPanels(g,{family,powertrain:design.powertrain,a,b,bottom:authoredCabin?2.18:1.78,top:authoredCabin?3.17:3.65,side,icebound:authoredCabin,single:authoredCabin},trim);
  }
 }
 if(stepped){
  for(const side of [-1,1]){
   box(3.4,sill-.43,side*2.79,5.42,.20,.45,trim,.54);
   tube([.81,sill+.28,side*3.02],[6.04,sill+.28,side*3.02],.039,paint,8);
   for(const x of [1,2.7,4.4,6])tube([x,sill-.36,side*3.02],[x,sill+.28,side*3.02],.025,paint,6);
   for(const x of [1.7,3.4,5.1])box(x,4.15,side*2.66,.74,.40,.05,glass,.15);
  }
 }
 if(electric){
  for(const x of [1.48,2.52,3.56,4.60])for(const z of [-1.18,1.18]){
   box(x,top+.25,z,.94,.035,2.05,[.035,.07,.085],.18);
   for(let i=0;i<5;i++)box(x,top+.274,z-.8+i*.4,.89,.008,.012,[.25,.31,.32],.5);
  }
  // Tapered radar tower with two working platforms above the wheelhouse.
  const foot=ring(2.16,3.96,.77,.22,top+.23);
  const crown=ring(2.65,3.55,.39,.12,7.65);
  for(let i=0;i<8;i++){
   const j=(i+1)%8;
   quad(foot[i],crown[i],crown[j],foot[j],paint,.57);
  }
  for(const y of [7.08,7.69]){
   box(3.11,y,0,1.36,.12,1.68,trim);
   for(const side of [-1,1]){
    tube([2.45,y+.31,side*.79],[3.77,y+.31,side*.79],.028,steel,8);
    for(const x of [2.49,3.71])tube([x,y,side*.79],[x,y+.31,side*.79],.025,steel,6);
   }
  }
  const mast=[3.1,7.69,0];
  tube(mast,[3.1,8.12,0],.11,steel,8);
  box(3.1,7.78,0,.38,.14,1.92,trim);
  ellipsoid(3.1,8.43,0,.30,.37,.30,paint,.42);
 }else{
  const h=compact?8.35:10.4+profile.bow,mx=compact?2.35:2.8,span=compact?1.16:2.10;
  tube([mx,top+.22,0],[mx,h,0],compact?.08:.15,paint,10);
  tube([mx,h-.60,-span],[mx,h-.60,span],.08,trim,8);
  for(const z of [-span,span])tube([mx,h-.62,z],[mx,top+.23,z*.64],.052,steel,8);
  if(family===11){
   for(const [y,half] of [[h-.18,1.23],[h-.94,.84],[h-1.68,.58]]){
    tube([mx,y,-half],[mx,y,half],.042,steel,8);
    tube([mx,y,half],[mx,y+.58,half],.024,steel,6);
   }
  }
  box(mx,h-1.25,0,.35,.18,compact?1.12:2.16,paint);
  for(const z of (compact?[-1.35]:[-1.45,1.45])){
   tube([1.25,top+.20,z],[1.25,top+1.43,z],.20,steel,10);
   tube([1.25,top+1.43,z],[.98,top+1.61,z],.20,dark,10);
  }
  for(const [x,z] of [[4.1,-1.65],[4.45,1.58]])tube([x,top+.23,z],[x,top+2.18,z],.023,steel,6);
 }
 if(family===13)return;
 // Carry the lamp bases on steel brackets bolted into the deckhouse.
 const frontBase=[7.03,4.86,0];
 const mountHeight=4.20;
 const [lowerWall,upperWall]=mountHeight<sill?[base[3],lower[3]]:[lower[3],upper[3]];
 const wallSlope=(mountHeight-lowerWall[1])/(upperWall[1]-lowerWall[1]);
 const wallX=lowerWall[0]+(upperWall[0]-lowerWall[0])*wallSlope;
 const frontWall=[wallX-.05,mountHeight,0];
 box(...frontWall,.27,.39,.66,steel,.65);
 for(const z of [-.21,.21]){
  tube([frontWall[0],frontWall[1],z],[frontBase[0],frontBase[1],z],.094,steel,8);
 }
 box(...frontBase,.49,.14,.64,steel,.6);
 for(const side of [-1,1]){
  const sideBase=[0,4.96,side*2.61];
  const wall=[.65,Math.min(sill-.08,4.64),side*2.12];
  box(...wall,.32,.38,.48,steel,.65);
  tube(wall,sideBase,.103,steel,8);
  box(...sideBase,.57,.14,.55,steel,.6);
 }
}
function deckApertures(design){
 const openings=[cargoHatchAperture(design)];
 if(isNightglass(design)){
  const {x,z,halfX,halfZ,top:deckY}=NIGHTGLASS_LIFT;
  openings.push({minX:x-halfX,maxX:x+halfX,minZ:z-halfZ,maxZ:z+halfZ,deckY});
 }
 return openings;
}
function fittedHullStations(design){
 const control=fishingHullProfile(design).stations;
 const samples=control.flatMap(([x],i)=>i===control.length-1?[x]:
  Array.from({length:6},(_,j)=>x+(control[i+1][0]-x)*j/6));
 const ends=deckApertures(design).flatMap(({minX,maxX})=>[minX,maxX]);
 return [...new Set([...samples,...ends,8.35,11.72,...(waterOpening(design)||[]).slice(0,2)])].sort((a,b)=>a-b).map(x=>[x,hullWidthAt(x,design)]);
}
function buildFishingHull(g,design,profile,previewVisuals=false){
 const {box,quad,tube}=g,{hull,trim,deck,bottom,house,hullStyle}=profile,
  opening=waterOpening(design),twin=hullStyle==='catamaran',landing=hullStyle==='landing',island=hullStyle==='island',stations=fittedHullStations(design),slots=deckApertures(design);
 const face=(a,b,c,d,side,col,rough=.63)=>side>0?quad(a,b,c,d,col,rough):quad(d,c,b,a,col,rough);
 const demi=(x,y)=>[splineStation(CATAMARAN_HULL_STATIONS,x,1),splineStation(CATAMARAN_HULL_STATIONS,x,2)*(.62+.38*Math.max(0,Math.min(1,(y+1.3)/1.65)))];
 if(previewVisuals)addHullPlates(g,stations,design,(w,y)=>twin?w-.11+.11*(y-1.17)/.53:w*(.99+.01*(y-.55)/1.15),1.43,hull,trim);
 for(let i=1;i<stations.length;i++){
  const [x,a]=stations[i-1],[xx,b]=stations[i],cut=opening&&x>=opening[0]&&xx<=opening[1],slot=slots.find(q=>x>=q.minX&&xx<=q.maxX),panel=i%4===0?hull.map(n=>n*.95):hull;
  for(const s of [-1,1]){
   const sideFace=(ya,yb,wa,wb,ua,ub,color)=>face([x,ya,s*wa],[xx,ya,s*wb],[xx,yb,s*ub],[x,yb,s*ua],s,color);
   if(twin){
    for(const edge of [1,-1]){
     const rail=(x,y)=>{const [center,r]=demi(x,y);return s*(center+edge*r);};
     for(const [lo,hi,paint] of [[-1.3,.35,bottom],[.35,.61,trim],[.61,1.22,panel]]){
      face([x,lo,rail(x,lo)],[xx,lo,rail(xx,lo)],[xx,hi,rail(xx,hi)],[x,hi,rail(x,hi)],s*edge,paint);
     }
    }
    const [ac,ar]=demi(x,-1.3),[bc,br]=demi(xx,-1.3);
    face([x,-1.3,s*(ac+ar)],[x,-1.3,s*(ac-ar)],[xx,-1.3,s*(bc-br)],[xx,-1.3,s*(bc+br)],s,bottom);
    sideFace(1.17,1.7,a-.11,b-.11,a,b,panel);
   }else{
    const keel=hullStyle==='barge'?.9:.78;
    sideFace(-1.3,.35,a*keel,b*keel,a*.98,b*.98,bottom);
    sideFace(.35,.55,a*.98,b*.98,a*.99,b*.99,trim);
    sideFace(.55,1.7,a*.99,b*.99,a,b,panel);
   if(s===1&&!cut)quad([x,-1.3,a*keel],[x,-1.3,-a*keel],[xx,-1.3,-b*keel],[xx,-1.3,b*keel],bottom,.81);
    if(cut){
     const z=s*opening[2];
     face([x,-1.3,z],[xx,-1.3,z],[xx,1.7,z],[x,1.7,z],-s,steel);
     if(s>0)for(const side of [-1,1])face([x,-1.3,side*a*keel],[xx,-1.3,side*b*keel],[xx,-1.3,side*opening[2]],[x,-1.3,side*opening[2]],side,bottom);
     tube([x,1.82,z],[xx,1.82,z],.05,trim,8);
    }
   }
   const endCheek=landing&&x>=8.35,top=endCheek?2.9:2.16;
   sideFace(1.7,top,a,b,a,b,hull);
   tube([x,top,a*s],[xx,top,b*s],.061,trim,8);
   if(!endCheek){
    tube([x,2.77,a*s],[xx,2.77,b*s],.032,house,7);
    if(i%3===0)tube([x,2.12,a*s],[x,2.77,a*s],.028,house,6);
   }
   if((i%3===1&&x>-11.5&&xx<9.3)||endCheek){
    const y=endCheek?2.63:1.55;
    tube([x,y,s*a*.99],[xx,y,s*b*.99],.025,steel,6);
   }
  }
  if(cut){
   const z=opening[2];
   quad([x,1.7,-a],[x,1.7,-z],[xx,1.7,-z],[xx,1.7,-b],deck,.85);
   quad([x,1.7,z],[x,1.7,a],[xx,1.7,b],[xx,1.7,z],deck,.85);
  }else if(slot){
   quad([x,HATCH_DECK_Y,-a],[x,HATCH_DECK_Y,slot.minZ],[xx,HATCH_DECK_Y,slot.minZ],[xx,HATCH_DECK_Y,-b],deck,.85);
   quad([x,HATCH_DECK_Y,slot.maxZ],[x,HATCH_DECK_Y,a],[xx,HATCH_DECK_Y,b],[xx,HATCH_DECK_Y,slot.maxZ],deck,.85);
  }else quad([x,1.7,-a],[x,1.7,a],[xx,1.7,b],[xx,1.7,-b],deck,.85);
 }
 if(opening)for(const x of opening.slice(0,2).filter(x=>x>-12&&x<12.2)){
  const z=opening[2],corners=[[x,-1.3,-z],[x,-1.3,z],[x,1.7,z],[x,1.7,-z]];
  if(x===opening[1])corners.reverse();
  quad(...corners,steel,.8);tube([x,1.83,-z],[x,1.83,z],.052,trim,8);
 }
 for(const [x,w] of [stations[0],stations.at(-1)]){
  const front=x>0;
  const panel=(lowZ,highZ,yLo,yHi,bottomZ=lowZ,bottomHigh=highZ,col=hull)=>{
   const p=[[x,yLo,bottomZ],[x,yHi,lowZ],[x,yHi,highZ],[x,yLo,bottomHigh]];
   if(!front)p.reverse();quad(...p,col,.62);
  };
  if(twin){
   panel(-w,w,1.18,2.16,-w+.12,w-.12);
   for(const side of [-1,1]){
    const [c,r]=demi(x,1.2),[bc,br]=demi(x,-1.3);
    panel(side*c-r,side*c+r,-1.3,1.22,side*bc-br,side*bc+br);
   }
  }else if(landing&&front){
   panel(-w,w,-1.3,1.69,-w*.78,w*.78);
   const gate=LANDING_RAMP_HALF_WIDTH;
   panel(-w,-gate,1.7,2.9);
   panel(gate,w,1.7,2.9);
   const lip=LANDING_RAMP_HINGE[0];
   box(lip-.049,2.23,0,.135,1.09,gate*2,trim,.7);
   box(lip+.023,2.24,0,.057,1.01,gate*2-.14,[.36,.41,.35],.76);
   tube([lip+.083,1.74,-gate],[lip+.083,1.74,gate],.11,steel,12);
   for(const z of [-1.76,-.88,0,.88,1.76]){
    box(lip+.065,2.24,z,.095,.99,.062,steel,.70);
    tube([lip+.12,1.79,z-.13],[lip+.12,1.79,z+.13],.083,steel,9);
   }
   for(const side of [-1,1]){
    tube([11.5,1.84,side*2.35],[lip-.18,2.64,side*2.24],.10,steel,12);
    tube([lip-.23,2.57,side*2.24],[lip-.01,2.77,side*2.24],.060,trim,10);
   }
  }else if(!front&&hullStyle==='stillwater'||front&&isSplitBow(design)){
   const z=opening[2];panel(-w,-z,-1.3,2.16,-w*.78,-z);panel(z,w,-1.3,2.16,z,w*.78);
   for(const side of [-1,1])for(const y of [2.16,2.77])tube([x,y,side*z],[x,y,side*w],.06,trim,8);
  }else if(!front&&hullStyle==='longwake'){
   const gate=1.12;
   panel(-w,w,-1.3,1.68,-w*.8,w*.8);
   panel(-w,-gate,1.7,2.16);panel(gate,w,1.7,2.16);
   for(const side of [-1,1])for(const y of [2.16,2.77])tube([x,y,side*gate],[x,y,side*w],.06,trim,8);
  }else panel(-w,w,-1.3,2.16,-w*.8,w*.8);
  if(!(front&&(landing||isSplitBow(design)))&&!(!front&&['stillwater','longwake'].includes(hullStyle))){
   tube([x,2.16,-w],[x,2.16,w],.066,trim,8);
   tube([x,2.77,-w],[x,2.77,w],.036,house,8);
   for(let z=-w+.2;z<w;z+=.82)tube([x,2.15,z],[x,2.77,z],.032,house,6);
  }
 }
 if(hullStyle==='stormbreaker'){
  // Reverse-raked, tall forecastle: its deck and rails grow from the same spine.
  const bow=stations.filter(([x])=>x>=6.8),height=x=>1.7+3.1*((x-bow[0][0])/(12.2-bow[0][0]))**.83;
  for(let i=1;i<bow.length;i++){
   const [x,a]=bow[i-1],[xx,b]=bow[i],y=height(x),yy=height(xx);
   const shift=h=>Math.max(0,(h-1.7)*.30);
   for(const side of [-1,1]){
    face([x,1.69,side*a],[xx,1.69,side*b],[xx-shift(yy),yy,side*b],[x-shift(y),y,side*a],side,hull);
    tube([x-shift(y),y+.06,side*a],[xx-shift(yy),yy+.06,side*b],.052,trim,8);
   }
   quad([x-shift(y),y,-a],[x-shift(y),y,a],[xx-shift(yy),yy,b],[xx-shift(yy),yy,-b],deck,.77);
  }
  const [x,w]=bow.at(-1),y=height(x);
  quad([x,1.69,-w],[x,y<2?y:1.69,w],[x-(y-1.7)*.30,y,w],[x-(y-1.7)*.30,y,-w],hull,.62);
 }
 if(twin){
  // Wet deck structure stops above the demi-hull waterline; the open water tunnel remains visible.
  for(let i=1;i<stations.length;i++){
   const [x,a]=stations[i-1],[xx,b]=stations[i];
   quad([x,1.17,a-.11],[x,1.17,-a+.11],[xx,1.17,-b+.11],[xx,1.17,b-.11],steel,.83);
  }
  for(const x of [-10.2,-6.8,-2.7,2.4,6.6,10.25])box(x,1.27,0,.36,.19,hullWidthAt(x,design)*1.84,steel,.7);
  for(const s of [-1,1]){
   const z=s*2.21;
   tube([-10.72,-.99,z],[-12.56,-.99,z],.15,steel,10);
   tube([-12.29,-1.15,z],[-12.29,-.74,z],.30,brass,12);
  }
 }else if(island){
  // A wide, continuous fishing deck; only the outer edge carries the wheelhouse.
  for(const x of [-4.5,-2.5,0,2.5,4.5,6.5,8.8]){
   box(x,1.715,-2.87,.78,.024,.062,trim,.86);
   box(x+.81,1.715,-2.87,.49,.024,.062,trim,.86);
  }
  for(const x of [1.32,3.98])box(x,2.04,-3.39,.78,.45,.26,dark,.72);
 }else if(landing){
  for(const z of [-1.88,1.88])box(8.82,1.719,z,6.12,.025,.065,trim,.87);
  for(const x of [9.42,10.08,10.74,11.4])box(x,1.72,0,.12,.021,3.48,steel,.82);
 }else{
  for(let i=1;i<stations.length;i++){
   const [x,a]=stations[i-1],[xx,b]=stations[i];
   if(x< -10.7||xx>10.7)continue;
   for(const y of [.82,1.29])for(const s of [-1,1])tube([x,y,s*a*.996],[xx,y,s*b*.996],.048,steel,8);
  }
 }
}
function buildFishingCabin(g,design,profile,previewVisuals=false){
 const {box,tube,quad,tri,ellipsoid}=g,{hullStyle,house,trim}=profile,{aft,bow,z,halfWidth,sill,roof,doorZ}=profile.cabin;
 const floor=profile.cabin.floor,lift=floor-1.7,lo=z-halfWidth,hi=z+halfWidth,rail=[.31,.37,.36],top=roof-.17,bevel=.23;
 const doorL=doorZ-.52,doorR=doorZ+.52;
 // Leave the doorway physically open in the aft face. The animated door leaf
 // shares this coordinate with the crew's approach and retreat paths.
 for(const [a,b] of [[lo,doorL],[doorR,hi]])box(aft+.08,2.83+lift,(a+b)/2,.16,2.26,b-a,house,.53);

 box(aft+.70,2.83+lift,doorZ,.09,2.10,1.03,dark,.88);
 for(const side of [-1,1])box(aft-.065,2.83+lift,doorZ+side*.56,.13,2.22,.075,trim,.55);
 box(aft-.065,3.97+lift,doorZ,.13,.105,1.19,trim,.6);
 box(aft-.075,1.745+lift,doorZ,.56,.09,1.14,steel,.77);
 const fullBow=hullStyle==='fullcircle',lower=fullBow?FULL_CIRCLE_CABIN_OUTLINE:[ [aft,lo],[bow-bevel,lo],[bow,lo+bevel],[bow,hi-bevel],[bow-bevel,hi],[aft,hi] ];
 const upper=lower.map(([x,zz])=>[x===aft?aft+.14:x-.30,z+(zz-z)*.93]);
 const point=([x,z],y)=>[x,y,z];
 for(let i=0;i<lower.length;i++){
  const j=(i+1)%lower.length,a=lower[i],b=lower[j],c=upper[j],d=upper[i];
  const rear=i===lower.length-1,bottom=rear?Math.max(sill,4.07+lift):sill;
  if(!rear)quad(point(a,floor),point(a,sill),point(b,sill),point(b,floor),house,.55);
  if(previewVisuals&&!rear){
   const dx=b[0]-a[0],dz=b[1]-a[1];
   // Use actual side wall edges rather than a guessed wheelhouse box.
   // Split and narrow cabins retain their original door and deck clearance.
   if(Math.abs(dx)>=Math.abs(dz)*.90&&Math.hypot(dx,dz)>1.38){
    addFleetPanels(g,{family:detailFamily(design),powertrain:design.powertrain,a,b,bottom:floor,top:sill,side:dx>0?0:1,single:fullBow||halfWidth<1.4||isSkybridge(design)||isNightglass(design)},trim);
   }
  }
  else if(bottom>3.96+lift)box(aft+.08,(bottom+3.96+lift)/2,z,.16,bottom-3.96-lift,halfWidth*2,house,.55);
  quad(point(a,bottom),point(d,top),point(c,top),point(b,bottom),house,.51);
  const panels=fullBow?(rear?5:[0,1,7,8].includes(i)?2:1):i===0||i===4?4:i===2?hullStyle==='island'?3:5:rear?3:1;
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  const interp=(v,w,t)=>v+(w-v)*t;
  const pane=(u,v)=>[interp(interp(a[0],b[0],u),interp(d[0],c[0],u),v)+.026*dz/length,interp(bottom,top,v),interp(interp(a[1],b[1],u),interp(d[1],c[1],u),v)-.026*dx/length];
  for(let k=0;k<panels;k++){
   const l=(k+.096)/panels,r=(k+.902)/panels,p=[pane(l,.14),pane(l,.91),pane(r,.91),pane(r,.14)];
   quad(...p,glass,.12);
   for(let e=0;e<4;e++)tube(p[e],p[(e+1)%4],.019,rail,6);
   if(i===2)tube(pane((l+r)*.5,.18),pane(r-.025,.58),.014,dark,5);
  }
 }
 const rim=upper.map(([x,zz])=>[x+(x<(aft+bow)/2?-.20:.20),z+(zz-z)*(fullBow?1.035:1.11)]);
 for(let i=0;i<rim.length;i++){
  const j=(i+1)%rim.length;
  quad(point(rim[i],top),point(rim[i],roof),point(rim[j],roof),point(rim[j],top),trim,.51);
 }
 for(let i=1;i<rim.length-1;i++)tri(point(rim[0],roof),point(rim[i+1],roof),point(rim[i],roof),trim,.6);
 if(previewVisuals){
  const narrow=halfWidth<1.35;
  const height=isSkybridge(design)?.62:narrow?.68:isNightglass(design)?.52:1;
  addServiceModule(g,[aft+(bow-aft)*(fullBow?.24:.42),roof,z-halfWidth*.65],[narrow?.72:1,height,narrow?.59:.88],trim);
  if(!narrow&&halfWidth>=1.8&&!isSkybridge(design)){
   addServiceModule(g,[aft+(bow-aft)*(fullBow?.23:.49),roof,z+halfWidth*.68],[.74,height*.72,.69],trim);
  }
 }
 const mastX=aft+(bow-aft)*.56,h=roof+profile.mast;
 box(mastX,roof+.07,z,hullStyle==='island'?.39:.54,.16,.68,rail,.54);
 tube([mastX,roof+.08,z],[mastX,h,z],.092,house,10);
 for(const side of [-1,1])tube([mastX,roof+.05,z+side*.75],[mastX,h-.51,z],.034,steel,7);
 box(mastX,h-.53,z,.28,.16,hullStyle==='island'?1.93:1.6,house,.56);
 ellipsoid(mastX,h,z,.19,.144,.19,house,.49);
 tube([mastX+.55,roof,z-.46],[mastX+.55,h+.53,z-.49],.018,steel,6);
 for(const [x,y,lateral] of exhaustOutlets(design)){
  const r=isNightglass(design)?.39:hullStyle==='island'?.225:.182;
  tube([x+.11,isSkybridge(design)?floor-.14:roof-.045,lateral],[x+.11,y-.20,lateral],r,rail,12);
  tube([x+.11,y-.20,lateral],[x,y-(isNightglass(design)?.025:0),lateral],r,dark,isNightglass(design)?16:12);
  if(isNightglass(design)){
   // Rolled rim with a dark opening rather than a solid flat cap.
   for(let j=0;j<20;j++){
    const a=j*Math.PI/10,b=(j+1)*Math.PI/10;
    const ring=(t,radius,height=y)=>[x+Math.cos(t)*radius,height,lateral+Math.sin(t)*radius];
    quad(ring(a,r*.69),ring(b,r*.69),ring(b,r),ring(a,r),[.21,.25,.26],.43);
    quad(ring(a,r*.69,y-.22),ring(b,r*.69,y-.22),ring(b,r*.69),ring(a,r*.69),dark,.85);
   }
   tube([x+.09,y-.29,lateral],[x+.065,y-.21,lateral],r+.025,[.15,.33,.36],14,.37);
  }
 }
 if(design.powertrain==='electric')for(const x of [mastX-.69,mastX+.69])for(const side of [-1,1]){
  const panelZ=z+side*halfWidth*.50;
  box(x,roof+.064,panelZ,.88,.12,halfWidth*.76,[.039,.089,.111],.22);
  for(let j=-1;j<=1;j++)box(x+j*.22,roof+.128,panelZ,.013,.012,halfWidth*.71,steel,.5);
 }
 const searchlight=workLights(design)[0].center;
 box(searchlight[0]-.21,roof+.04,searchlight[2],.54,.12,.51,steel,.61);
 addMarineSearchlight(g,searchlight,0,1,previewVisuals);
 if(hullStyle==='island'){
  // Keep the side deckhouse serviced by a narrow ladder, out of the fishing lanes.
  for(const zz of [lo-.25,lo+.08])tube([bow-.49,1.73,zz],[bow-.49,sill,zz],.025,steel,7);
  for(let y=1.93;y<sill;y+=.25)tube([bow-.49,y,lo-.25],[bow-.49,y,lo+.08],.023,steel,6);
 }
}
function meshCodes(bytes,signed){
 const b=atob(bytes),view=new DataView(Uint8Array.from(b,c=>c.charCodeAt(0)).buffer);
 return Array.from({length:view.byteLength/2},(_,i)=>signed?view.getInt16(i*2,true):view.getUint16(i*2,true));
}
const blenderBoats=new Map();
function addBlenderBoat(g,positions,skin,place,tint){
 if(!blenderBoats.has(positions)){
  const packed=meshCodes(positions,true);
  const vertices=Array.from({length:packed.length/3},(_,i)=>packed.slice(i*3,i*3+3).map(v=>v*.001));
  // The Blender export omits unused palette slots, so identify the
  // shared 'Dark warm bridge window' material by its exported values.
  const surfaces=skin.map(([color,rough,emit,packed])=>[color,rough,
   color[0]===.14&&color[1]===.22&&color[2]===.24&&rough===.12?-.12:emit,meshCodes(packed,false)]);
  blenderBoats.set(positions,{vertices,surfaces});
 }
 const {vertices,surfaces}=blenderBoats.get(positions);
 const points=place?vertices.map(place):vertices;
 for(const [color,rough,emit,indices] of surfaces){
  const material=tint?tint(color):color;
  for(let i=0;i<indices.length;i+=3)g.tri(points[indices[i]],points[indices[i+1]],points[indices[i+2]],material,rough,emit);
 }
}
export function buildOpgWatchkeeper(positions,skin){const g=geometry();addBlenderBoat(g,positions,skin);return g.array();}
export function buildBlenderSiteMesh(group,scale,eastStretch=1){
 const g=geometry(),m=scale*1000;
 addBlenderBoat(g,group.positions,group.skin,([x,y,z])=>[x*m*eastStretch,y*m,z*m]);
 return g.array();
}
function addFleetPanels(g,face,trim){
 for(const mount of panelMounts(face)){
  const data=fleetDetails[mount.kind];
  addBlenderBoat(g,data.positions,data.skin,p=>placePanel(mount,p),
   color=>color[0]===.43&&color[1]===.48?color.map((v,i)=>.70*v+.30*trim[i]):color);
 }
}
function addServiceModule(g,center,scale,trim){
 addBlenderBoat(g,servicePositions,serviceSkin,p=>p.map((axis,i)=>center[i]+axis*scale[i]),
  color=>color[0]>.24&&color[0]<.35?color.map((v,i)=>.54*v+.46*trim[i]):color);
}
// Fit details to the same piecewise station interpolation used by the skin;
// an attachment never spans a working opening, even on a split or twin hull.
function addHullPlates(g,stations,design,widthAtHeight,waterline,hull,trim){
 const profile=fishingHullProfile(design),family=vesselExterior(design)?.family||0;
 const xPositions=profile?.hullStyle==='landing'?[-8.08,-1.7,5.2]:
  profile?.hullStyle==='catamaran'?[-7.85,-1.1,4.4]:
  profile?.hullStyle==='splitbow'?[-6.9,.45,4.65]:
  profile?.hullStyle==='island'?[-7.8,-1.9,5.95]:
  profile?.hullStyle==='deepwell'?[-8.7,-1.5,4.25]:
  [-8.85+(family%3)*.42,-2.16+(family%4)*.31,5.6-(family%4)*.66];
 const widthAt=x=>{
  let i=1;while(i<stations.length-1&&stations[i][0]<x)i++;
  const [a,aw]=stations[i-1],[b,bw]=stations[i];
  return aw+(bw-aw)*Math.max(0,Math.min(1,(x-a)/(b-a)));
 };
 for(const side of [-1,1])for(const x of xPositions){
  const scale=profile?.hullStyle==='longwake'?.72:profile?.hullStyle==='catamaran'?.86:1;
  addBlenderBoat(g,sideplatePositions,sideplateSkin,([a,b,c])=>{
   const station=x+a*side*scale,y=waterline+b;
   return [station,y,side*(widthAtHeight(widthAt(station),y)+c+.009)];
  },color=>color[0]>.4?color.map((n,i)=>n*.58+trim[i]*.32+hull[i]*.10):color);
 }
}
export function buildVisualVessel(potCount=8,design={}){
 return buildVessel(potCount,design,!design.id||design.id==='nordvind',/^boat-7-/.test(design.id||''),true);
}
export function buildVessel(potCount=8,design={},blenderNordvind=false,blenderIcebound=false,previewVisuals=false){const orange=craneColor(design),paint=hullPaint(design),g=geometry(),{box,tube,quad,tri,roundedBox,ellipsoid}=g;
 const fitted=fishingHullProfile(design),exterior=vesselExterior(design),orientation=deckSign(design),slot=cargoHatchAperture(design);
 if(fitted)buildFishingHull(g,design,fitted,previewVisuals);
 let sections;
 if(!fitted){
 const control=design.rampBow?HULL_STATIONS.map(([x,w])=>[x,x>=8?2.7:w]):HULL_STATIONS;sections=[];for(let i=0;i<control.length-1;i++)for(let j=0;j<6;j++){const t=j/6,[x,a]=control[i],[xx,b]=control[i+1],before=control[Math.max(0,i-1)],after=control[Math.min(control.length-1,i+2)],m0=(b-before[1])/(xx-before[0]),m1=(after[1]-a)/(after[0]-x),w=(2*t**3-3*t*t+1)*a+(t**3-2*t*t+t)*(xx-x)*m0+(-2*t**3+3*t*t)*b+(t**3-t*t)*(xx-x)*m1;sections.push([x+(xx-x)*t,Math.max(.06,w)]);}sections.push(control.at(-1));
 const upperWidth=(x,width)=>{
  if(!exterior||design.rampBow)return width;
  const bow=Math.max(0,(x-7.1)/5.1);
  if(exterior.electric||exterior.family===12)return width+1.06*bow**1.3;
  return width*(1+(exterior.bow>.9 ? .38 : .08)*bow);
 };
 const sheer=x=>{
  if(!exterior)return 0;
  const highBow=exterior.electric||exterior.bow>.9;
  const shoulder=highBow?7.6:6.5;
  const bow=Math.max(0,(x-shoulder)/(12.2-shoulder));
  const stern=Math.max(0,(-x-8)/4);
  return exterior.bow*(highBow?1.32:1)*bow**(highBow?.65:1.4)+exterior.stern*stern**1.5;
 };
 if(previewVisuals&&!blenderNordvind){
  const anti=[.18,.075,.055];
  // Legacy monohulls had open keel/end seams beneath the waterline. Keep
  // closeout panels on the stock skin coordinates and below the working deck.
  for(let i=1;i<sections.length;i++){
   const [x,a]=sections[i-1],[xx,b]=sections[i];
   quad([x,-1.3,-a*.55],[xx,-1.3,-b*.55],[xx,-1.3,b*.55],[x,-1.3,a*.55],anti,.80);
  }
  for(const [x,w] of [sections[0],sections.at(-1)]){
   const cap=(lo,hi,base,top,color)=>{
    const corners=[[x,lo,-base],[x,lo,base],[x,hi,top],[x,hi,-top]];
    quad(...(x<0?corners:corners.reverse()),color,.78);
   };
   cap(-1.3,.35,w*.55,w,anti);
   if(x>0&&!design.rampBow){
    cap(.35,.56,w,w,exterior.trim);
    if(!(exterior.electric||exterior.family===12))cap(.56,1.75+sheer(x),w,upperWidth(x,w),exterior.hull);
   }
  }
  addHullPlates(g,sections,design,w=>w,1.47,exterior.hull,exterior.trim);
 }
 for(let i=0;i<sections.length-1;i++){const [x,a]=sections[i],[xx,b]=sections[i+1];for(const side of blenderNordvind?[]:[-1,1]){
  const face=(a,b,c,d,col,r)=>side>0?quad(a,b,c,d,col,r):quad(d,c,b,a,col,r);
  face([x,-1.3,a*.55*side],[xx,-1.3,b*.55*side],[xx,.35,b*side],[x,.35,a*side],[.18,.075,.055],.8);
  if(exterior){
   const forward=sheer(x),next=sheer(xx),wet=.21,stripe=.38,ua=upperWidth(x,a)*side,ub=upperWidth(xx,b)*side;
   face([x,.35,a*side],[xx,.35,b*side],[xx,.35+wet,b*side],[x,.35+wet,a*side],exterior.trim,.5);
   if(exterior.family===12){
    const stripeBottom=x=>Math.max(0,1-Math.abs(x-7.9)*1.65);
    const na=1.42+forward*stripeBottom(x),nb=1.42+next*stripeBottom(xx);
    const f=(x,y,base,top)=>base+(top-base)*(y-.56)/(1.75+sheer(x)-.56);
    const point=(x,y,base,top)=>[x,y,f(x,y,base,top)];
    const al=point(x,na-.12,a*side,ua),ar=point(xx,nb-.12,b*side,ub);
    const bl=point(x,na,a*side,ua),br=point(xx,nb,b*side,ub);
    face([x,.56,a*side],[xx,.56,b*side],ar,al,exterior.hull,.48);
    face(al,ar,br,bl,exterior.trim,.51);
    face(bl,br,[xx,1.75+next,ub],[x,1.75+forward,ua],exterior.hull,.48);
   }else{
    const weather=design.rival?(Math.sin(i*1.27)+1)*.012:0,plate=exterior.hull.map((n,k)=>n+weather*(k===0?2:1));
    face([x,.56,a*side],[xx,.56,b*side],[xx,1.75+next,ub],[x,1.75+forward,ua],plate,design.rival?.9:.48);
    if(design.rival&&i%7===1){
     const rust=[.15,.077,.048];
     const at=(u,h)=>[x+(xx-x)*u,h,side*((a+(b-a)*u)*(1-(h-.56)/1.2)+(Math.abs(ua)+(Math.abs(ub)-Math.abs(ua))*u)*(h-.56)/1.2+.034)];
     face(at(.16,1.65),at(.68,1.65),at(.42,.82),at(.28,1.02),rust,.96);
    }
   }
   if(design.forwardWork&&x>-8&&xx<6.7){
    tube([x,1.82,ua],[xx,1.82,ub],.065,exterior.trim,8);
    continue;
   }
   face([x,1.75+forward,ua],[xx,1.75+next,ub],[xx,2.15+next,ub],[x,2.15+forward,ua],exterior.trim,.62);
   tube([x,2.2+forward,ua],[xx,2.2+next,ub],.075,exterior.trim,8);
   tube([x,2.2+forward+stripe,ua],[xx,2.2+next+stripe,ub],.045,paint,8);
   tube([x,2.15+forward,ua],[x,2.2+forward+stripe,ua],.028,paint,6);
   continue;
  }
  face([x,.35,a*side],[xx,.35,b*side],[xx,1.75,b*side],[x,1.75,a*side],dark,.38);
  face([x,1.75,a*side],[xx,1.75,b*side],[xx,2.15,b*side],[x,2.15,a*side],paint,.55);
  tube([x,2.2,a*side],[xx,2.2,b*side],.075,paint);tube([x,3.,a*side],[xx,3.,b*side],.035,paint);
  tube([x,2.15,a*side],[x,3.,a*side],.035,paint);
 }
 const cuts=[x,...[slot.minX,slot.maxX].filter(v=>v>x&&v<xx),xx];
 for(let j=0;j<cuts.length-1;j++){
  const l=cuts[j],r=cuts[j+1],lw=a+(b-a)*(l-x)/(xx-x),rw=a+(b-a)*(r-x)/(xx-x),y=HATCH_DECK_Y,col=[.25,.29,.23];
  if(l>=slot.minX&&r<=slot.maxX){
   quad([l,y,-lw],[l,y,slot.minZ],[r,y,slot.minZ],[r,y,-rw],col,.82);
   quad([l,y,slot.maxZ],[l,y,lw],[r,y,rw],[r,y,slot.maxZ],col,.82);
  }else quad([l,y,-lw],[l,y,lw],[r,y,rw],[r,y,-rw],col,.82);
 }}

 if(exterior?.electric||exterior?.family===12){
  const x=12.2,width=upperWidth(x,sections.at(-1)[1]),top=2.15+sheer(x);
  quad([x,.56,-.06],[x,top,-width],[x,top,width],[x,.56,.06],exterior.hull,.47);
  tube([x,top,-width],[x,top,width],.075,paint,8);
  tube([x,top+.43,-width],[x,top+.43,width],.045,paint,8);
 }
 if(!blenderNordvind){
  box(-11.95,1.,0,.25,2.2,5.6,dark);
  tube([-12,2.2,-2.8],[-12,2.2,2.8],.08,paint);
  if(design.hullStyle==='fullcircle'&&design.launcherStern){
   // The fitted chute replaces just the center removable rail, not the transom.
   for(const side of [-1,1]){
    for(const y of [2.6,3])tube([-12,y,side*.95],[-12,y,side*2.8],.04,paint);
    for(const z of [.95,1.9,2.8])tube([-12,2.15,side*z],[-12,3,side*z],.045,paint);
   }
  }else{
   for(const y of [2.6,3.])tube([-12,y,-2.8],[-12,y,2.8],.04,paint);
   for(let z=-2.8;z<=2.81;z+=.8)tube([-12,2.15,z],[-12,3.,z],.045,paint);
  }
 }
 if(exterior?.electric){
  // Join the bridge to the bow with a continuous cambered weather deck.
  let previous;
  for(const [x,width] of sections.filter(([x])=>x>=6.2)){
   const t=Math.min(1,(x-6.2)/6),half=upperWidth(x,width);
   const edge=2.15+sheer(x),crest=edge+(2.05*(1-t)+.34*Math.sin(Math.PI*t));
   const next=Array.from({length:9},(_,i)=>{
    const across=(i-4)/4;
    return [x,edge+(crest-edge)*Math.cos(across*Math.PI/2),across*half];
   });
   if(previous)for(let i=0;i<8;i++)quad(previous[i],previous[i+1],next[i+1],next[i],paint,.51);
   previous=next;
  }
  for(let i=0;i<8;i++)tri(previous[i],[12.2,2.15+sheer(12.2),0],previous[i+1],paint,.53);
 }
 if(exterior&&!exterior.electric&&!design.rampBow&&exterior.bow>.9){
  let prev=null;
  for(const [x,width] of sections.filter(([x])=>x>=10.1)){
   const half=upperWidth(x,width)*.98,y=exterior.electric?1.95+sheer(x)*.93:2.1+sheer(x)*.63;
   const edge=[[x,y,-half],[x,y+.14,0],[x,y,half]];
   if(prev){
    quad(prev[0],prev[1],edge[1],edge[0],paint,.69);
    quad(prev[1],prev[2],edge[2],edge[1],paint,.69);
   }
   prev=edge;
  }
 }
 if(exterior){
  const h=sheer(-12);
  quad([-12.08,2.1,-2.8],[-12.08,2.1+h,-2.8],[-12.08,2.1+h,2.8],[-12.08,2.1,2.8],exterior.hull,.6);
  tube([-12.08,2.18+h,-2.8],[-12.08,2.18+h,2.8],.065,exterior.trim,8);
 }
 if(design.rampBow){const height=2.7+sheer(12.2);quad([12.2,.35,-2.7],[12.2,.35,2.7],[12.2,height,2.7],[12.2,height,-2.7],paint,.75);for(const z of [-2.4,-1.2,0,1.2,2.4])tube([12.24,.6,z],[12.24,2.45,z],.055,steel,8);}
 }
 const upperStart=g.data.length;
 for(let z=-3.;z<3.;z+=.28)if(z< -1.4||z>.4){
  const opening=waterOpening(design);
  if(opening&&Math.abs(z)<opening[2]+.03){
   const start=opening[1]+.05,end=-.38;
   if(start<end)box((start+end)/2,1.73,z,end-start,.025,.022,[.13,.17,.14],.9);
   continue;
  }
  if(orientation>0||fitted){
   if(fitted){
    const aft=-10.95;
    if(Math.abs(z)+.1>hullWidthAt(aft,design))continue;
    box((aft-.38)*.5,1.73,z,-.38-aft,.025,.022,[.13,.17,.14],.9);
   }else box(-5,1.73,z,12,.025,.022,[.13,.17,.14],.9);
   continue;
  }
  // Upper fittings are mirrored below. Trim each plank against the physical bow first.
  const fits=x=>{const physical=-x,i=Math.max(0,sections.findIndex((p,k)=>k<sections.length-1&&physical<=sections[k+1][0])),[a,w]=sections[i],[b,v]=sections[i+1],width=w+(v-w)*(physical-a)/(b-a);return Math.abs(z)+.011+.04<=width;};
  let start=-11;if(!fits(start)){let lo=start,hi=1;for(let i=0;i<24;i++){const mid=(lo+hi)/2;if(fits(mid))hi=mid;else lo=mid;}start=hi;}
  box((start+1)/2,1.73,z,1-start,.025,.022,[.13,.17,.14],.9);
 }
 if(fitted)buildFishingCabin(g,design,fitted,previewVisuals);
 else if(exterior){
  const bridgeStart=g.data.length;
  buildOffshoreBridge(g,exterior,paint,blenderIcebound,previewVisuals,design);
  if(design.forwardWork){
   for(let i=bridgeStart;i<g.data.length;i+=11){
    g.data[i]=10.9-g.data[i]*.79;
    g.data[i+3]/=-.79;
    const normal=Math.hypot(g.data[i+3],g.data[i+4],g.data[i+5]);
    for(let j=3;j<6;j++)g.data[i+j]/=normal;
   }
  }
 }
 else if(!blenderNordvind){
 // Sloping bridge glazing, rounded lower cabin and overhanging roof.
 roundedBox(3.4,2.8,0,6.3,2.1,5.25,design.powertrain==='electric'?.5:.22,paint,.48);
 const front=y=>6.55-(y-3.8)*.6/1.95,sideZ=y=>2.625-(y-3.8)*.305/1.95;
 quad([6.55,3.8,-2.625],[5.95,5.75,-2.32],[5.95,5.75,2.32],[6.55,3.8,2.625],paint,.48);
 quad([.25,3.8,2.625],[.45,5.75,2.32],[.45,5.75,-2.32],[.25,3.8,-2.625],paint,.48);
 for(const side of [-1,1]){const points=[[.25,3.8,side*2.625],[6.55,3.8,side*2.625],[5.95,5.75,side*2.32],[.45,5.75,side*2.32]];if(side<0)points.reverse();quad(...points,paint,.48);
  for(const x of [1.2,2.7,4.2]){const y0=4.02,y1=5.48,z0=side*(sideZ(y0)+.025),z1=side*(sideZ(y1)+.025),corners=[[x-.62,y0,z0],[x+.62,y0,z0],[x+.62,y1,z1],[x-.62,y1,z1]];if(side<0)corners.reverse();quad(...corners,glass,.08);for(let i=0;i<4;i++)tube(corners[i],corners[(i+1)%4],.031,dark,8);tube([x,y0+.08,z0+side*.025],[x+.24,4.95,side*(sideZ(4.95)+.05)],.018,dark,8);}
  tube([-.1,2.,side*3.2],[-.1,4.2,side*3.2],.055,paint);
 }
 for(const z of [-1.65,-.55,.55,1.65]){const y0=4.02,y1=5.48,corners=[[front(y0)+.025,y0,z-.48],[front(y1)+.025,y1,z-.48],[front(y1)+.025,y1,z+.48],[front(y0)+.025,y0,z+.48]];quad(...corners,glass,.08);for(let i=0;i<4;i++)tube(corners[i],corners[(i+1)%4],.03,dark,8);tube([front(y0)+.06,y0,z],[front(5.05)+.06,5.05,z+.18],.018,dark,8);}
 roundedBox(3.2,5.92,0,7.1,.3,5.85,.13,[.77,.77,.69],.35);
 box(3.4,6.15,0,1.9,.3,1.6,[.32,.37,.34]);box(3.4,6.34,0,1.6,.1,1.3,glass,.12);
 for(let x=.1;x<6.8;x+=1.1)box(x,6.085,0,.018,.012,5.5,[.45,.5,.45]);
 if(design.powertrain!=='electric'){
 // Mast, radar, aerials, stays and stack.
 tube([2.8,6.,0],[2.8,11.,0],.11,paint,10);tube([2.8,9.,-2.1],[2.8,9.,2.1],.07,paint);tube([-1,2.,-3],[2.8,10.,0],.018,steel,5);tube([-1,2.,3],[2.8,10.,0],.018,steel,5);
 box(2.8,9.25,0,.55,.3,3.4,paint);tube([4.6,6.,1],[4.6,8.6,1],.018,steel,5);tube([1.5,6.,-1],[1.5,8.9,-1],.018,steel,5);box(.3,5.9,-1.5,.6,2.5,.7,[.24,.25,.22]);box(.3,7.2,-1.5,.8,.18,.9,dark);
 }else{roundedBox(3.4,6.2,0,7.8,.45,6.3,.2,paint,.24);tube([3.2,6.5,0],[3.2,8.2,0],.07,steel,8);box(3.2,8.2,0,.45,.18,1.7,paint);for(let x=.4;x<6.4;x+=1.3)for(const z of [-1.5,1.5]){box(x,6.48,z,1.15,.04,2.55,[.035,.07,.085],.18);for(let i=0;i<5;i++)box(x,6.51,z-1+i*.5,1.08,.008,.012,[.25,.31,.32],.5);}}
 }
 // Hull-specific hauler mounts; animated booms are rendered separately.
 if(design.hauler==='rotary'){
  for(const [y,h,r] of [[1.82,.20,.78],[2.12,.42,.58],[2.61,.56,.47],[3.77,2.80,.38],[5.01,.22,.52]])
   tube([0,y-h/2,0],[0,y+h/2,0],r,orange,16);
  // The deck-height controller has a welded pedestal, not a floating console.
  box(.85,1.76,1.42,.34,.10,.38,steel,.8);
  box(.85,2.26,1.42,.20,1.00,.24,steel,.65);
 }
 const layouts=design.dualDeckCrane||design.hauler==='rotary'||design.hullStyle==='harborhand'?[]:design.hauler==='both'?['starboard','port']:[design.hauler||'starboard'];for(const layout of layouts){const side=layout==='port'?-1:1,[x,y,z]=cranePivotLocal(design,side);tube([x,1.8,z],[x,y,z],isDeepwell(design)?.24:.18,orange,10);}
 for(const [x,y,z] of (design.hullStyle==='harborhand'?[]:lineHaulerMounts(design))){
 const rubber=[.035,.045,.042];for(const side of [-1,1]){for(let i=0;i<32;i++){const a=i*Math.PI/16,b=(i+1)*Math.PI/16,point=(t,r,d)=>[x+Math.cos(t)*r,y+Math.sin(t)*r,z+d];quad(point(a,.42,side*.16),point(b,.42,side*.16),point(b,.24,side*.025),point(a,.24,side*.025),rubber,.88);quad(point(a,.42,side*.16),point(a,.36,side*.21),point(b,.36,side*.21),point(b,.42,side*.16),rubber,.88);}tube([x,y,z+side*.2],[x,y,z+side*.23],.12,steel,16);}
 for(const dx of [-.3,.3])tube([x+dx,1.85,z-.27],[x+dx,y+.05,z-.27],.045,paint,8);tube([x-.34,y+.05,z-.27],[x+.34,y+.05,z-.27],.045,paint,8);tube([x,y,z-.4],[x,y,z-.23],.15,orange,12);tube([x+.33,y-.22,z-.12],[x+.33,y-.22,z+.12],.12,rubber,16);tube([x+.33,y-.22,z-.23],[x+.33,y-.22,z-.13],.045,steel,8);
 }
 if(design.salmon){for(const x of [-8.8,-6.7]){tube([x,1.8,-1.8],[x,3,-1.8],.09,steel);tube([x,1.8,0],[x,3,0],.09,steel);}tube([-7.75,2.8,-1.9],[-7.75,2.8,.1],.7,[.15,.28,.25],16);for(let z=-1.8;z<.1;z+=.12)tube([-7.75,2.8,z],[-7.75,2.8,z+.035],.76,[.3,.39,.31],16);}
 // Raised transport racks provide real headroom below the central row.
 for(const p of rackFrames(design)){if(blenderNordvind){appendPotSupportRack(g,p);continue;}const [sx,sy,sz]=p.scale,top=p.y-.64*sy;for(const x of [-.82,.82])for(const z of [-.8,.8])tube([p.x+x*sx,1.74,p.z+z*sz],[p.x+x*sx,top,p.z+z*sz],.045,steel,8);for(const z of [-.8,.8])tube([p.x-.86*sx,top,p.z+z*sz],[p.x+.86*sx,top,p.z+z*sz],.055,steel,8);for(const x of [-.82,.82])tube([p.x+x*sx,top,p.z-.86*sz],[p.x+x*sx,top,p.z+.86*sz],.055,steel,8);}
 if(exterior){
  // Paint the passages that remain clear even with the transport racks fully loaded.
  const fittedPots=(design.pots||0)+32;
  for(let x=-10.4;x<-.45;x+=.52)for(const z of [-1.2,0,1.2,2.5]){
   if(canStand(x,z,fittedPots,false,design)&&canStand(x+.18,z,fittedPots,false,design)){
    box(x,1.745,z,.22,.008,.061,[.56,.47,.29],.86);
   }
  }
  for(const {target:[x,z]} of crewStations(design)){
   box(x,1.748,z-.27,.32,.008,.038,[.59,.47,.23],.82);
   box(x,1.748,z+.27,.32,.008,.038,[.59,.47,.23],.82);
  }
 }
 // Wire cages remain open so the deck and cage shadows can be seen through them.
 for(const [i,{x,z,y,scale}] of (isNightglass(design)?[]:rackPositions(potCount,design)).entries())(previewVisuals?addVisualPot:addRackPot)(g,x,y,z,i,scale);
 if(fitted){ /* Searchlight and bracket are part of the profiled wheelhouse. */ }
 else if(design.forwardWork){
  tube([6.56,6.85,0],[6.56,6.99,0],.17,steel,10);
  addMarineSearchlight(g,HIGHWATER_SEARCHLIGHT,0,-1,previewVisuals);
 }else{
  if(!exterior){
   tube([6.26,4.9,0],[7.03,4.86,0],.096,steel,8);
   box(7.03,4.86,0,.45,.14,.42,steel);
   for(const side of [-1,1]){
    tube([.48,4.75,side*2.35],[0,4.96,side*2.61],.095,steel,8);
    box(0,4.96,side*2.61,.51,.14,.5,steel);
   }
  }
  const authored=previewVisuals;
  addMarineSearchlight(g,[7.24,5.3,0],0,1,authored);
  for(const side of [-1,1])addMarineSearchlight(g,[0,5.4,side*2.82],side,1,authored);
 }
 for(const lamp of workLights(design))if(lamp.deck)addDeckFlood(g,lamp,previewVisuals);
 if(!exterior&&exhaustOutlets(design).length){const [x,y,z]=exhaustOutlets(design)[0];tube([x,y-.17,z],[x,y,z],.22,dark,12);}
 // Rubber fenders, window seals and wipers, mooring cleats, hoses and fittings.
 for(const side of [-1,1]){
  for(const x of [-10.7,8.5]){const z=orientation>0&&!fitted?2.45:Math.min(2.45,hullWidthAt(orientation*x,design)-.35);tube([x,1.85,side*z],[x,2.1,side*z],.09,steel,12);tube([x-.32,2.1,side*z],[x+.32,2.1,side*z],.07,steel,12);}
  for(let x=-10.8;x<8;x+=1.8)box(x,1.94,side*(orientation>0&&!fitted?(x<4?3.5:2.8):(Math.min(hullWidthAt(orientation*(x-.2),design),hullWidthAt(orientation*(x+.2),design))-.045)),.4,.13,.04,dark,.85);
 }
 for(let i=0;i<44;i++){const a=i*Math.PI/11,b=(i+1)*Math.PI/11,r=.48+Math.floor(i/22)*.12;tube([-5.7+Math.cos(a)*r,1.83+i*.001,2.25+Math.sin(a)*r],[-5.7+Math.cos(b)*r,1.83+(i+1)*.001,2.25+Math.sin(b)*r],.04,[.36,.31,.2],8);}
 if(!exterior){
 if(!blenderNordvind){roundedBox(-.45,6.8,-1.5,.9,1.7,1.1,.14,steel,.5);for(let y=6.2;y<7.4;y+=.15)box(-.91,y,-1.5,.025,.055,.8,dark,.8);}
 for(const z of [-1.4,1.4]){tube([4.9,6.1,z],[4.9,6.4,z],.08,steel,12);tube([4.9,6.4,z],[5.2,6.4,z],.14,paint,16);}
 for(let y=2.3;y<5.7;y+=.3){tube([.05,y,-2.86],[.05,y, -3.18],.025,steel,8);}tube([.05,2,-2.86],[.05,5.9,-2.86],.035,steel,10);tube([.05,2,-3.18],[.05,5.9,-3.18],.035,steel,10);
 }
 // Aft cabin doorway: black recess, raised frame and a separately animated door leaf.
 if(fitted){ /* Fitted wheelhouses already contain their own doorway. */ }
 else if(design.forwardWork){
  // After bulkhead of the enclosed forecastle, with a clear door recess.
  for(const [z,width] of [[-.715,3.63],[2.37,.32]]){
   box(-8.15,2.90,z,.30,2.35,width,paint);
  }
  box(-8.07,4.03,0,.19,.26,5.06,exterior.trim);
  box(-9.67,2.84,1.65,.14,2.04,1.04,dark,.84);
  box(-8.03,3.97,1.65,.14,.15,1.29,paint);
  for(const z of [1.07,2.23])box(-8.03,2.83,z,.13,2.20,.09,paint);
  box(-7.97,1.79,1.65,.53,.12,1.24,steel);
  const roof=(x,w,y)=>[[x,y,-w],[x,y,w]];
  const rear=roof(-8,2.53,4.16),front=roof(-10.48,1.19,3.74);
  quad(rear[0],rear[1],front[1],front[0],exterior.trim,.55);
  for(const side of [0,1]){
   const a=rear[side],b=front[side];
   quad(a,b,[b[0],2.18,b[2]*.87],[a[0],1.77,a[2]*.97],paint,.58);
  }
 }else{
  if(exterior){
   box(.43,2.85,1.05,.74,2.16,.14,paint);
   box(.43,2.85,2.25,.74,2.16,.14,paint);
   box(.43,3.97,1.65,.74,.13,1.31,paint);
   box(.82,2.85,1.65,.08,2.05,1.05,[.008,.014,.015],.9);
  }else box(.15,2.85,1.65,.08,2.05,1.05,[.008,.014,.015],.9);
  for(const z of [1.07,2.23])box(.06,2.85,z,.12,2.2,.08,paint);box(.06,3.97,1.65,.12,.12,1.25,paint);box(-.05,1.79,1.65,.6,.12,1.25,steel);
 }
 // Raised metal lettering and deck hardware are actual geometry, so they catch light.
 const glyphs={N:[[0,0,0,1],[0,1,.6,0],[.6,0,.6,1]],O:[[0,0,0,1],[0,1,.6,1],[.6,1,.6,0],[.6,0,0,0]],R:[[0,0,0,1],[0,1,.6,1],[.6,1,.6,.5],[.6,.5,0,.5],[0,.5,.6,0]],D:[[0,0,0,1],[0,1,.5,.85],[.5,.85,.5,.15],[.5,.15,0,0]],V:[[0,1,.3,0],[.3,0,.6,1]],I:[[.3,0,.3,1]]};
 Object.assign(glyphs,{A:[[0,0,.3,1],[.3,1,.6,0],[.15,.45,.45,.45]],B:[[0,0,0,1],[0,1,.6,.8],[.6,.8,0,.5],[0,.5,.6,.25],[.6,.25,0,0]],C:[[.6,1,0,1],[0,1,0,0],[0,0,.6,0]],E:[[0,0,0,1],[0,1,.6,1],[0,.5,.5,.5],[0,0,.6,0]],F:[[0,0,0,1],[0,1,.6,1],[0,.5,.5,.5]],G:[[.6,1,0,1],[0,1,0,0],[0,0,.6,0],[.6,0,.6,.5],[.6,.5,.3,.5]],H:[[0,0,0,1],[.6,0,.6,1],[0,.5,.6,.5]],J:[[.6,1,.6,0],[.6,0,0,0],[0,0,0,.3]],K:[[0,0,0,1],[0,.5,.6,1],[0,.5,.6,0]],L:[[0,1,0,0],[0,0,.6,0]],M:[[0,0,0,1],[0,1,.3,.5],[.3,.5,.6,1],[.6,1,.6,0]],P:[[0,0,0,1],[0,1,.6,1],[.6,1,.6,.5],[.6,.5,0,.5]],Q:[[0,0,0,1],[0,1,.6,1],[.6,1,.6,0],[.6,0,0,0],[.3,.3,.7,-.1]],S:[[.6,1,0,1],[0,1,0,.5],[0,.5,.6,.5],[.6,.5,.6,0],[.6,0,0,0]],T:[[0,1,.6,1],[.3,1,.3,0]],U:[[0,1,0,0],[0,0,.6,0],[.6,0,.6,1]],W:[[0,1,.15,0],[.15,0,.3,.5],[.3,.5,.45,0],[.45,0,.6,1]],X:[[0,0,.6,1],[0,1,.6,0]],Y:[[0,1,.3,.5],[.6,1,.3,.5],[.3,.5,.3,0]],Z:[[0,1,.6,1],[.6,1,0,0],[0,0,.6,0]]});
 const segments=[[0,1,.6,1],[.6,1,.6,.5],[.6,.5,.6,0],[0,0,.6,0],[0,.5,0,0],[0,1,0,.5],[0,.5,.6,.5]];for(const [i,mask] of ['1111110','0110000','1101101','1111001','0110011','1011011','1011111','1110000','1111111','1111011'].entries())glyphs[i]=segments.filter((_,k)=>mask[k]==='1');
 const letteringStart=g.data.length;
 if(!fitted&&!blenderNordvind&&!blenderIcebound)for(const side of [-1,1])for(const [i,char] of [...(design.name?.toUpperCase()||'NORDVIND')].entries())for(const [a,b,c,d] of glyphs[char]||[])tube([(side>0?(orientation>0?1:5.25)+orientation*(i*(4.25/Math.max(8,design.name?.length||8))+a*.45):(orientation>0?5.25:1)-orientation*(i*(design.id&&design.id!=='nordvind'?4.25/Math.max(8,design.name?.length||8):.56)+a*.55)),3.15+b*.5,side*2.686],[(side>0?(orientation>0?1:5.25)+orientation*(i*(4.25/Math.max(8,design.name?.length||8))+c*.45):(orientation>0?5.25:1)-orientation*(i*(design.id&&design.id!=='nordvind'?4.25/Math.max(8,design.name?.length||8):.56)+c*.55)),3.15+d*.5,side*2.686],.022,design.powertrain==='electric'?[.65,.76,.72]:dark,4,.45,design.powertrain==='electric'?1.4:0);
 if(design.forwardWork)for(let i=letteringStart;i<g.data.length;i+=11)g.data[i]+=5.25;
 if(fitted){
  const {aft,bow,z,halfWidth,sill}=fitted.cabin,name=[...(design.name||'').toUpperCase()];
  const fullCircle=fitted.hullStyle==='fullcircle';
  const [[ax,az],[bx,bz]]=FULL_CIRCLE_CABIN_OUTLINE.slice(-2).reverse();
  const length=Math.hypot(bx-ax,bz-az),tx=(bx-ax)/length,tz=(bz-az)/length;
  const stride=Math.min(.40,(fullCircle?length-.42:bow-aft-1)/Math.max(1,name.length));
  const width=name.length*stride+.21,middle=(aft+bow)*.5,y=sill-.49;
  for(const side of [-1,1]){
   const sideZ=z+side*(halfWidth+.044);
   // Mount directly to the matching tapered side panel, not the cabin's widest Z.
   const point=fullCircle?(u,h,d)=>[(ax+bx)/2+side*u*tx-d*tz,h,side*((az+bz)/2+side*u*tz+d*tx)]:
    (u,h,d)=>[middle+side*u,h,sideZ+side*d];
   if(fullCircle){
    const l=-width/2,r=width/2;
    quad(point(l,y-.04,.022),point(r,y-.04,.022),point(r,y+.34,.022),point(l,y+.34,.022),dark,.63);
   }else box(middle,y+.15,sideZ-.02*side,width,.38,.07,dark,.63);
   const start=-stride*(name.length-1+.64)*.5,depth=fullCircle?.031:.021;
   for(const [i,letter] of name.entries())for(const [a,b,c,d] of glyphs[letter]||[]){
    tube(point(start+(i+a)*stride,y+b*.31,depth),point(start+(i+c)*stride,y+d*.31,depth),fullCircle?.010:.012,paint,5);
   }
  }
 }
 // The chute ends below the running gear; the positive-Z end slips into an under-deck pocket.
 const {x:hatchX,z:hatchZ}=cargoHatchLocal(design),chuteBottom=fitted?.hullStyle==='catamaran'?1.22:.55,chuteLip=1.547;
 box(hatchX,chuteBottom,hatchZ,1.8,.08,1.8,[.008,.014,.014],1);
 for(const side of [-1,1]){
  const x=hatchX+side*(HATCH_HALF+.046),z=hatchZ+side*(HATCH_HALF+.046),wallHeight=chuteLip-chuteBottom;
  box(x,(chuteBottom+chuteLip)/2,hatchZ,.105,wallHeight,1.98,steel);
  box(hatchX,(chuteBottom+chuteLip)/2,z,1.8,wallHeight,.105,steel);
  box(x,1.573,hatchZ+HATCH_TRAVEL*.5,.07,.036,1.86+HATCH_TRAVEL,[.37,.39,.33],.60);
  box(x,1.712,hatchZ,.073,.028,1.96,[.43,.45,.37]);
  box(hatchX,1.712,z,1.8,.028,.073,[.43,.45,.37]);
 }
 if(!exterior?.electric&&!isSplitBow(design)){
  const winchZ=fitted?.hullStyle==='landing'?2.63:0;
  box(10,2.1,winchZ,.9,.5,1.1,steel);
  tube([9.4,2.3,winchZ-.5],[11.7,fitted?1.8:1.3,winchZ-.5],.05,steel);
 }
 const compactCoil=!!design.id&&design.id!=='nordvind',coilX=isSplitBow(design)?-10.14:isNightglass(design)?10.49:compactCoil?8.5:8.25,coilZ=isSplitBow(design)?-.12:isNightglass(design)?1.05:fitted?.hullStyle==='landing'?-2.58:compactCoil?0:1.1,coilRadius=compactCoil?.25:.5;for(let i=0;i<24;i++){const a=i*Math.PI/12,b=(i+1)*Math.PI/12;tube([coilX+Math.cos(a)*coilRadius,1.84,coilZ+Math.sin(a)*coilRadius],[coilX+Math.cos(b)*coilRadius,1.84,coilZ+Math.sin(b)*coilRadius],.07,[.48,.45,.29],5);}
 if(design.offshore)buildOffshoreDeck(g,design,orange);
 const style=vesselStyle(design);if(style.family){
 if(style.gantry){const {x,z,height:h}=gantryPlacement(design);for(const side of [-1,1]){tube([x,1.85,side*z],[x,h,side*z],.16,paint,10);tube([x+1.4,1.85,side*z],[x,h,side*z],.09,steel,8);}tube([x,h,-z],[x,h,z],.2,paint,10);box(x,h,0,.7,.6,1.1,orange);}
 }
 if(orientation<0){for(let i=upperStart;i<g.data.length;i+=11){g.data[i]*=-1;g.data[i+3]*=-1;}}

 if(blenderNordvind)addBlenderBoat(g,nordvindPositions,nordvindSkin);
 if(blenderIcebound)addBlenderBoat(g,iceboundPositions,iceboundSkin);
 return g.array();}
function buildOffshoreDeck(g,design,accent){
 const {box,tube}=g,{hullStyle}=design,{house,trim}=fishingHullProfile(design);
 for(const {x,z,l,w,h} of offshoreFittings(design)){
  box(x,1.7+h/2,z,l,h,w,house,.67);
  box(x,1.74+h,z,l+.14,.12,w+.13,trim,.55);
  const doorZ=z+w/2+.03;
  box(x,2.69,doorZ,l*.72,1.85,.06,dark,.78);
  for(let j=0;j<7;j++)box(x,2+j*.24,doorZ+.039,l*.68,.066,.025,steel,.72);
  for(const off of [-l*.36,l*.36])box(x+off,3.8,doorZ+.04,.27,.15,.13,trim,.45,1.5);
 }
 if(isSplitBow(design)){
  // Recessed engine grilles and a segmented stern bumper make the broad aft arc readable.
  for(const side of [-1,1]){
   const nodes=[-11.94,-11.57,-11.12,-10.65,-10.14,-9.61,-9.15];
   for(let i=1;i<nodes.length;i++){
    const a=nodes[i-1],b=nodes[i],za=side*(hullWidthAt(a,design)-.17),zb=side*(hullWidthAt(b,design)-.17);
    tube([a,2.11,za],[b,2.11,zb],.091,[.14,.20,.24],8,.40);
   }
   for(let i=0;i<7;i++)box(-10.63+i*.23,1.82,side*.93,.122,.15,.83,steel,.6);
   // Inset rail and cheek livery frame the live opening without crossing it.
   for(const x of [7.89,8.48,9.12,9.76,10.45,11.06,11.73]){
    tube([x,1.7,side*1.25],[x,2.15,side*1.25],.044,steel,8);
    box(x,1.735,side*1.45,.29,.03,.095,trim,.84);
   }
   tube([7.72,2.15,side*1.25],[12.16,2.15,side*1.25],.052,steel,8);
   for(const x of [8.52,9.75,10.97]){
    const z=side*(hullWidthAt(x,design)-.25);
    box(x,1.83,z,.66,.23,.23,trim,.67);
   }
  }
  for(const z of [-.79,.79]){
   tube([7.52,1.77,z],[7.52,2.72,z],.081,steel,10);
   box(7.43,2.72,z,.27,.15,.25,trim,.54);
  }
  tube([7.52,2.67,-.79],[7.52,2.67,.79],.105,steel,12);
 }
 if(isNightglass(design)){
  const edge=NIGHTGLASS_WORK.start,doorZ=NIGHTGLASS_WORK.doorZ;
  const ribs=[[-11.91,2.50,3.55],[-11.35,2.83,3.80],[-10.5,3.06,4.12],[-8.26,3.35,4.32],
   [-5.64,3.48,4.41],[-2.90,3.49,4.43],[-.16,3.50,4.41],[2.53,3.48,4.32],[4.63,3.38,4.08],[edge,3.20,3.76]];
  const shell=[.08,.12,.17],panels=[.066,.099,.149],blue=[.13,.53,.61],glaze=[.035,.10,.135];
  // The final rib sample can land one floating-point step past pi/2.
  // Keep the camber seated at deck level instead of dropping a NaN triangle.
  const section=([x,w,h],t)=>[x,2.16+(h-2.16)*Math.max(0,Math.cos(t))**.65,w*Math.sin(t)];
  for(let i=1;i<ribs.length;i++){
   const a=ribs[i-1],b=ribs[i],col=i%2?shell:panels;
   for(let j=0;j<14;j++){
    const t=-Math.PI*.5+j*Math.PI/14,u=t+Math.PI/14;
    g.quad(section(a,t),section(a,u),section(b,u),section(b,t),col,.29);
    if(i>2&&i<9&&j%3===0&&j>1&&j<12){
     const x1=[a[0]+.13,a[1]+(b[1]-a[1])*.05,a[2]+(b[2]-a[2])*.05+.029],
      x2=[b[0]-.13,b[1]-(b[1]-a[1])*.05,b[2]-(b[2]-a[2])*.05+.029];
     g.quad(section(x1,t+.027),section(x1,u-.021),section(x2,u-.021),section(x2,t+.027),glaze,.23);
    }
   }
   for(const side of [-1,1]){
    tube(section(a,side*1.135),section(b,side*1.135),.043,[.28,.34,.36],8,.40);
    tube([a[0],2.42,side*a[1]*.997],[b[0],2.42,side*b[1]*.997],.028,blue,8,.35);
   }
   if(i<ribs.length-1)for(let j=0;j<12;j++){
    const t=-1.52+j*3.04/12,u=t+3.04/12;
    tube(section(b,t),section(b,u),.025,[.18,.23,.26],6,.39);
   }
  }
  for(const [x,w,h,opening] of [[...ribs[0],false],[...ribs.at(-1),true]]){
   for(let j=0;j<14;j++){
    const t=-Math.PI*.5+j*Math.PI/14,u=t+Math.PI/14;
    const a=section([x,w,h],t),b=section([x,w,h],u);
    g.tri([x,3.77,0],a,b,shell,.42);
   }
   for(const [lo,hi] of opening?[[-w,doorZ-.52],[doorZ+.52,w]]:[[-w,w]])
    box(x,2.47,(lo+hi)/2,.12,1.56,hi-lo,shell,.46);
   if(opening){
    box(x,3.64,doorZ,.16,.28,1.08,shell,.53);
    for(const z of [doorZ-.54,doorZ+.54])box(x+.028,2.68,z,.16,1.90,.095,[.32,.42,.45],.47);
    box(x-.49,2.62,doorZ,.07,1.85,1.05,dark,.72);
    for(const z of [-1.93,1.93])box(x-.10,3.35,z,.29,.26,.40,steel,.6);
   }
  }
  // Slim cyan lines follow the actual gunwale, including the wraparound bow.
  for(const side of [-1,1]){
   const nodes=[5.33,6.40,7.50,8.57,9.43,10.32,11.02,11.63,12.12];
   for(let i=1;i<nodes.length;i++){
    const a=nodes[i-1],b=nodes[i];
    tube([a,2.105,side*(hullWidthAt(a,design)+.022)],[b,2.105,side*(hullWidthAt(b,design)+.022)],.030,blue,8,.23,.35);
   }
  }
  const {x,z,halfX,halfZ}=NIGHTGLASS_LIFT;
  for(const side of [-1,1]){
   box(x,.83,z+side*(halfZ+.022),2*halfX+.06,1.71,.075,[.13,.19,.22],.64);
   box(x+side*(halfX+.022),.83,z,.075,1.71,2*halfZ,[.13,.19,.22],.64);
   box(x,1.716,z+side*(halfZ+.042),2*halfX+.15,.032,.091,[.52,.38,.16],.59);
   box(x+side*(halfX+.042),1.716,z,.091,.032,2*halfZ,[.52,.38,.16],.59);
  }
  box(x,-.13,z,2*halfX+.06,.13,2*halfZ+.06,[.069,.08,.095],.76);
  const [px,,pz]=cranePivotLocal(design,1),[cx,,cz]=craneControlLocal(design,1);
  box(px,1.81,pz,.53,.18,.51,steel,.65);
  box(cx,2.26,cz,.18,.96,.20,steel,.65);
 }
 if(isSkybridge(design)){
  const {aft,fore,z,halfWidth}=SKYBRIDGE_TOWERS,floor=fishingHullProfile(design).cabin.floor;
  box((aft+fore)/2,floor-.13,0,fore-aft+.59,.28,6.12,steel,.6);
  for(const side of [-1,1]){
   const zz=side*z,h=floor-1.72,l=fore-aft;
   if(side<0)box((aft+fore)/2,1.72+h/2,zz,l,h,halfWidth*2,house,.57);
   else{
    // Framed opening and recessed landing in the starboard stair tower.
    box((aft+fore)/2,1.72+h/2,zz+halfWidth-.075,l,h,.15,house,.58);
    box((aft+fore)/2,1.72+h/2,zz-halfWidth+.075,l,h,.15,house,.58);
    box(aft+.09,1.72+h/2,zz,.18,h,halfWidth*2,house,.58);
    box(fore-.1,(floor+3.98)/2,zz,.20,floor-3.98,halfWidth*2,house,.58);
    box(fore-.72,2.84,zz,.10,2.22,halfWidth*1.65,dark,.72);
    for(const zEdge of [zz-.52,zz+.52])box(fore+.003,2.85,zEdge,.19,2.22,.075,trim,.65);
    box(fore+.003,3.99,zz,.19,.09,1.11,trim,.62);
    box(fore+.18,1.76,zz,.48,.12,1.1,steel,.72);
   }
   for(const at of [aft+.14,fore-.14])box(at,1.84,zz,.27,.25,halfWidth*2+.17,steel,.73);
   for(const y of [2.4,3.05,3.7,4.35,5])box((aft+fore)/2,y,zz+side*(halfWidth+.025),.72,.05,.055,steel,.71);
   tube([aft+.59,3.63,zz+side*.47],[aft+.59,floor-.1,zz+side*.47],.09,dark,8);
  }
  const track=SKYBRIDGE_FEED;
  for(const z of [track.z-.31,track.z+.31])box((track.aft+track.fore)/2,1.738,z,track.fore-track.aft+1.0,.075,.075,trim,.53);
  for(const x of [track.aft-.51,track.fore+.51])box(x,1.81,track.z,.10,.19,.77,steel,.63);
  for(let x=track.aft+.22;x<track.fore+.30;x+=.43)box(x,1.734,track.z,.055,.065,.72,steel,.63);
  // A shuttered transfer pocket beneath the wheelhouse hides the pot while it is racked.
  const {doorX,doorBottom,doorHeight,doorTravel,halfWidth:bayHalf}=SKYBRIDGE_BAY;
  const back=track.aft-.58,top=doorBottom+doorHeight+doorTravel+.08,h=top-1.74;
  for(const side of [-1,1]){
   box((back+doorX)/2,1.74+h/2,track.z+side*(bayHalf+.037),(doorX-back),h,.074,steel,.39);
   box(doorX+.025,1.74+h/2,track.z+side*(bayHalf+.040),.12,h,.08,trim,.53);
  }
  box(back,1.74+h/2,track.z,.08,h,bayHalf*2,steel,.42);
  box((back+doorX)/2,top,track.z,doorX-back+.20,.10,(bayHalf+.08)*2,steel,.46);
  box(doorX+.077,top-.26,track.z,.065,.54,(bayHalf+.07)*2,steel,.53);
  box(doorX+.114,top-.43,track.z,.025,.08,(bayHalf+.07)*2,trim,.58);
 }
 if(isLongwake(design)){
  const [x,y,z]=LONGWAKE_GEAR.roller,[cx,,cz]=LONGWAKE_GEAR.control;
  for(const side of [-1,1]){
   box(x,1.86,side*1.12,.84,.30,.34,steel,.74);
   tube([x+.12,1.76,side*1.12],[x+.12,2.50,side*1.12],.11,trim,8);
   box(-7.20,1.79,side*.54,8.35,.17,.12,trim,.54);
   for(let q=-11.2;q<-3.30;q+=.63)box(q,1.795,side*.41,.24,.15,.19,steel,.6);
  }
  tube([x,y,z-.99],[x,y,z+.99],.236,steel,20,.43);
  for(const side of [-1,1])tube([x,y,side*.92],[x,y,side*1.14],.10,dark,12);
  box(cx,1.79,cz,.35,.17,.34,steel,.75);
  box(cx,2.28,cz,.19,.99,.22,steel,.65);
 }
 if(hullStyle==='ironline'){
  const y=6.2;
  for(const side of [-1,1]){
   const z=side*3.23;
   tube([-9.7,1.81,z],[-4.3,1.81,z],.07,steel,8);
   tube([-5.34,1.82,z],[-5.34,y,z],.19,accent,10);
   tube([-6.08,1.85,z],[-5.34,y-.72,z],.12,steel,8);
   box(-5.65,1.94,z,.94,.41,.38,accent);
  }
  box(-5.34,y,0,.49,.43,6.83,accent);
 }
 if(isDeepwell(design)){
  const [x,y,z]=cranePivotLocal(design,1),[cx,,cz]=craneControlLocal(design,1);
  box(x,1.79,z,.68,.18,.59,steel,.74);
  tube([x,y-.30,z],[x,y-.03,z],.33,accent,14);
  box(cx,1.79,cz,.35,.17,.34,steel,.75);
  box(cx,2.26,cz,.18,.96,.20,steel,.65);
 }
 if(hullStyle==='harborhand'){
  for(const x of [-10.2,-8.5,-6.8,-5.1,-3.4]){
   const z=hullWidthAt(x,design)-.045;
   box(x,1.74,z-.34,1.63,.105,.62,steel);
   tube([x,1.62,z+.10],[x,2.18,z+.10],.20,dark,12);
   box(x,1.809,z-.16,1.23,.02,.055,trim);
  }
  tube([-2.28,1.71,-2.16],[-2.28,4.76,-2.16],.21,accent,12);
  tube([-2.28,4.76,-2.16],[-4.64,5.44,-1.23],.16,accent,12);
  tube([-4.64,5.44,-1.23],[-4.64,4.31,-1.23],.025,steel,8);
 }
}
function addRackPot(g,x,y,z,i,scale=[1,1,1]){const start=g.data.length,{tube}=g;const c=[.39+(i%3)*.025,.31,.16];
  const xx=[x-.85,x+.85],yy=[y-.58,y+.58],zz=[z-.83,z+.83];for(const a of xx)for(const b of yy)tube([a,b,zz[0]],[a,b,zz[1]],.035,c,5);for(const a of xx)for(const b of zz)tube([a,yy[0],b],[a,yy[1],b],.035,c,5);for(const a of yy)for(const b of zz)tube([xx[0],a,b],[xx[1],a,b],.035,c,5);
  for(let j=-.6;j<.8;j+=.32){for(const side of [-1,1]){tube([x+j,yy[0],z+side*.83],[x+j,yy[1],z+side*.83],.012,c,4);tube([x-.85,yy[1],z+j],[x+.85,yy[1],z+j],.012,c,4);}}
 if(scale.some(v=>v!==1))for(let i=start;i<g.data.length;i+=11){for(let k=0;k<3;k++){const offset=[x,y,z][k];g.data[i+k]=offset+(g.data[i+k]-offset)*scale[k];g.data[i+3+k]/=scale[k];}const length=Math.hypot(...g.data.slice(i+3,i+6));for(let k=0;k<3;k++)g.data[i+3+k]/=length;}
}
// Two triangles per strand segment, not a tube at every knot. A welded frame
// retains its original collision envelope; the taper and sag are visual only.
function potNets(g,surface,steps,baseColor,gauge=.014,bowed=false){
 for(const diagonal of [-1,1])for(let n=1;n<steps*2;n++){
  const c=n/steps,lo=Math.max(0,c-1),hi=Math.min(1,c);
  if(hi-lo<.08)continue;
  const point=(t,off)=>surface(t,Math.min(1,Math.max(0,(diagonal===1?t+1-c:c-t)+off)));
  const base=(n%3===0?baseColor.map(x=>x*1.14):baseColor);
  const mid=(lo+hi)*.5;
  for(const [a,b] of bowed?[[lo,mid],[mid,hi]]:[[lo,hi]]){
   g.quad(point(a,-gauge/2),point(b,-gauge/2),point(b,gauge/2),point(a,gauge/2),base,.93);
  }
 }
}
function addVisualPot(g,x,y,z,variant,scale=[1,1,1],lifted=false){
 const start=g.data.length,frame=[[.26,.209,.166],[.34,.235,.174],[.198,.209,.202]][variant%3];
 const flake=[[.47,.302,.211],[.52,.331,.220],[.365,.29,.221]][variant%3];
 const net=[[.385,.37,.325],[.335,.342,.305],[.36,.375,.34]][variant%3];
 const p=(a,b,c)=>[x+a,y+b,z+c],mid=(a,b,t)=>a+(b-a)*t;
 const feet=[[-.841,-.58,-.823],[.841,-.58,-.823],[.841,-.58,.823],[-.841,-.58,.823]];
 const crown=[[-.78,.575,-.757],[.78,.575,-.757],[.78,.575,.757],[-.78,.575,.757]];
 const blend=(a,b,t)=>a.map((v,k)=>mid(v,b[k],t));
 for(let edge=0;edge<4;edge++){
  const k=(edge+1)%4,[a,b,c,d]=[feet[edge],feet[k],crown[k],crown[edge]];
  g.tube(p(...a),p(...b),.039,frame,5,.79);
  g.tube(p(...c),p(...d),.036,frame,5,.76);
  g.tube(p(...a),p(...d),.036,frame,5,.78);
  const at=(u,v)=>blend(blend(a,b,u),blend(d,c,u),v);
  const outward=[Math.sign(a[0]+b[0]),0,Math.sign(a[2]+b[2])];
  // Small patches along the length of the frame add the rusted welded joins
  // without painting every side as a uniformly orange box.
  for(const [u,v] of [[.13,.014],[.84,.981]]){
   const stitch=at(u,v); g.box(...p(...stitch),.075,.046,.069,flake,.92);
  }
  g.tube(p(...at(.5,0)),p(...at(.5,1)),.021,frame,5,.75);
  const smallEnd=edge%2===1;
  if(smallEnd){
   // Two opposed entry funnels are pulled inward from the rectangular mouth.
   const mouth=[[.22,.13],[.78,.13],[.78,.68],[.22,.68]].map(([u,v])=>at(u,v));
   const inner=[[.40,.22],[.60,.22],[.60,.44],[.40,.44]]
    .map(([u,v])=>at(u,v).map((w,j)=>w-outward[j]*.35));
   for(let i=0;i<4;i++){
    const j=(i+1)%4, throat=(u,v)=>p(...blend(blend(mouth[i],mouth[j],u),blend(inner[i],inner[j],u),v));
    g.quad(throat(0,0),throat(1,0),throat(1,.064),throat(0,.064),frame,.79);
    g.quad(throat(0,.925),throat(1,.925),throat(1,1),throat(0,1),net,.86);
    potNets(g,throat,3,net,.025);
   }
   for(const [u0,u1,v0,v1] of [[0,.22,0,1],[.78,1,0,1],[.22,.78,0,.13],[.22,.78,.68,1]]){
    potNets(g,(u,v)=>p(...at(mid(u0,u1,u),mid(v0,v1,v))),4,net,.022);
   }
  }else{
   potNets(g,(u,v)=>{
    const point=at(u,v),pull=.057*Math.sin(Math.PI*u)*Math.sin(Math.PI*v);
    return p(...point.map((q,j)=>q-outward[j]*pull));
   },7,net,.016,true);
  }
 }
 for(const [level,w,d,steps] of [[-.574,.831,.815,4],[.573,.772,.749,7]]){
  potNets(g,(u,v)=>p(mid(-w,w,u),level-.038*Math.sin(u*Math.PI)*Math.sin(v*Math.PI),mid(-d,d,v)),steps,net,.017);
 }
 // Movable trap stays open around the bait basket and the separate vivid pot
 // markers. The pin and eye are fitted to the live crane's [0,1.1,0] eye.
 const marker=variant===1?[.82,.31,.141]:[.91,.37,.117];
 g.tube(p(.29,-.40,-.18),p(.29,-.18,-.18),.103,[.32,.19,.12],7,.92);
 g.tube(p(.29,-.22,-.18),p(.29,-.18,-.18),.111,net,7,.90);
 for(const [a,b,c] of [[-.42,-.33,.23],[.48,-.39,.45]]){
  g.tube(p(a-.095,b,c),p(a+.095,b,c),.075,marker,8,.50);
  g.tube(p(a-.019,b,c),p(a+.019,b,c),.078,frame,8,.83);
  g.tube(p(a,b,c),p(a+.20,-.525,c+.13),.011,net,5,.92);
 }
 const hatch=[[-.34,.569,-.25],[.38,.569,-.25],[.38,.569,.33],[-.34,.569,.33]];
 for(let i=0;i<4;i++)g.tube(p(...hatch[i]),p(...hatch[(i+1)%4]),.024,frame,5,.79);
 for(const a of [-.22,.25])g.tube(p(a,.57,-.28),p(a+.072,.57,-.28),.035,flake,6,.83);
 g.box(...p(.04,.588,.33),.16,.037,.13,[.64,.52,.33],.79);
 if(lifted){
  g.tube(p(0,1.02,-.058),p(0,1.1,-.058),.018,frame,7,.79);
  g.tube(p(0,1.02,.058),p(0,1.1,.058),.018,frame,7,.79);
  g.tube(p(0,1.10,-.058),p(0,1.10,.058),.018,frame,7,.76);
 }
 if(scale.some(v=>v!==1))for(let i=start;i<g.data.length;i+=11){
  for(const [k,origin] of [[0,x],[1,y],[2,z]]){
   g.data[i+k]=origin+(g.data[i+k]-origin)*scale[k];g.data[i+3+k]/=scale[k];
  }
  const length=Math.hypot(...g.data.slice(i+3,i+6));
  for(let k=0;k<3;k++)g.data[i+3+k]/=length;
 }
}
export function buildRackPot(variant=0){const g=geometry();addVisualPot(g,0,0,0,variant);return g.array();}
export function buildLiftedPot(){const g=geometry();addVisualPot(g,0,0,0,0,[1,1,1],true);return g.array();}
export function buildBuoy(color=orange){const g=geometry();g.tube([0,-.4,0],[0,.9,0],.48,color,12);g.tube([0,.35,0],[0,.6,0],.5,paint,12);g.tube([0,.9,0],[0,2.1,0],.035,steel);g.box(.35,1.9,0,.7,.35,.025,color);g.tube([0,2.1,0],[0,2.24,0],.076,dark,8);return g.array();}
export function buildOceanGrid(size=4000,segments=220){const data=new Float32Array(segments*segments*18),half=size/2;let k=0;for(let z=0;z<segments;z++)for(let x=0;x<segments;x++){const coord=v=>Math.sinh((v/segments*2-1)*5.5)/Math.sinh(5.5)*half,a=coord(x),b=coord(z),c=coord(x+1),d=coord(z+1);for(const p of [[a,0,b],[a,0,d],[c,0,b],[c,0,b],[a,0,d],[c,0,d]])for(const v of p)data[k++]=v;}return data;}

export function buildCrewParts(role=0){return buildDeckCrewModels(role);}

export function buildArticulatedCrane(){
 const primary=geometry(),sleeve=geometry(),hinge=geometry(),sheave=geometry(),swivel=geometry(),barrel=geometry(),rod=geometry();
 const coated=[.72,.29,.065],iron=[.16,.19,.19],chrome=[.59,.66,.68],grease=[.075,.09,.087];
 primary.roundedBox(.49,0,0,.98,.46,.39,.054,coated,.62);
 primary.box(.46,-.19,0,.76,.105,.30,iron,.72);
 for(const side of [-1,1]){
  const z=side*.205;
  primary.roundedBox(.31,.02,z,.32,.23,.033,.014,coated,.56);
  primary.box(.69,.065,z,.13,.076,.018,[.78,.78,.70],.7);
  for(let i=0;i<4;i++)primary.box(.747+i*.021,-.085,z,.012,.09,.022,i%2?iron:[.78,.64,.20],.74);
  primary.tube([.1,.195,z],[.85,.195,z],.024,grease,8,.75);
  for(const x of [.20,.45,.72])primary.box(x,.192,z,.055,.073,.060,iron,.61);
 }
 sleeve.roundedBox(.495,0,0,.99,.33,.32,.035,coated,.62);
 sleeve.roundedBox(.927,0,0,.12,.366,.35,.028,iron,.63);
 sleeve.box(.42,.154,0,.82,.018,.156,grease,.66);
 sleeve.box(.45,-.08,.165,.29,.024,.016,[.53,.39,.16],.65);
 for(const z of [-1,1]){
  hinge.tube([0,0,z*.23],[0,0,z*.225+z*.035],.172,coated,12,.64);
  hinge.tube([0,0,z*.24],[0,0,z*.28],.085,chrome,10,.4);
  hinge.tube([0,0,z*.281],[0,0,z*.295],.040,iron,6,.45);
  sheave.roundedBox(-.043,.005,z*.093,.29,.26,.061,.027,coated,.58);
 }
 hinge.tube([0,0,-.235],[0,0,.235],.136,iron,10,.6);
 sheave.tube([0,0,-.079],[0,0,.079],.106,grease,14,.62);
 sheave.tube([0,0,-.13],[0,0,.13],.038,chrome,10,.42);
 swivel.tube([0,-.32,0],[0,-.27,0],.28,iron,14,.66);
 swivel.tube([0,-.27,0],[0,-.105,0],.225,coated,14,.64);
 swivel.tube([0,-.116,0],[0,-.082,0],.244,iron,14,.62);
 swivel.roundedBox(0,-.065,0,.41,.26,.44,.038,coated,.59);
 for(let i=0;i<6;i++){const a=i*Math.PI/3;swivel.tube([Math.cos(a)*.24,-.27,Math.sin(a)*.24],[Math.cos(a)*.24,-.235,Math.sin(a)*.24],.035,chrome,6,.51);}
 barrel.tube([0,0,0],[.94,0,0],.086,iron,10,.51);
 barrel.tube([.02,0,0],[.085,0,0],.104,coated,10,.6);
 barrel.tube([.88,0,0],[1,0,0],.097,coated,10,.62);
 rod.tube([0,0,0],[1,0,0],.052,chrome,10,.32);
 return Object.fromEntries(Object.entries({primary,sleeve,hinge,sheave,swivel,barrel,rod}).map(([name,part])=>[name,part.array()]));
}
export function buildDeckEquipment(){const boom=geometry(),rope=geometry(),lid=geometry(),crab=geometry(),hook=geometry(),throwLine=geometry(),potStrop=geometry(),door=geometry(),fender=geometry(),retch=geometry(),softRope=geometry(),tote=geometry(),trolley=geometry(),haulerRotor=geometry(),craneControls=geometry(),controlLever=geometry(),skyFeeder=geometry(),skyShutter=geometry(),bowLift=geometry(),fish=geometry(),netLine=geometry();
 for(const side of [-1,1]){boom.tube([0,0,side*.12],[1.85,.68,side*.12],.11,orange,10);boom.tube([1.65,.61,side*.1],[3,1.1,side*.1],.075,orange,10);boom.tube([0,-.38,side*.16],[1.4,.18,side*.16],.09,steel,10);boom.tube([1.05,.04,side*.16],[2.35,.81,side*.16],.043,[.62,.65,.65],10);for(const at of [[0,0],[1.75,.65],[2.95,1.08]])boom.ellipsoid(at[0],at[1],side*.19,.1,.1,.04,steel,.3);}boom.tube([2.85,1.05,-.17],[2.85,1.05,.17],.16,dark,12);boom.tube([.2,.25,-.22],[1.5,.75,-.22],.022,dark,6);rope.tube([0,0,0],[0,1,0],.022,steel,6);
 lid.box(0,0,0,HATCH_LEAF_SIZE,.085,HATCH_LEAF_SIZE,[.35,.405,.365],.56);
 // Low-profile guides and a recessed pull; nothing protrudes above deck.
 for(const x of [-.78,.78])lid.box(x,.044,0,.045,.009,1.64,[.46,.48,.41],.62);
 for(const z of [-.58,.58])lid.box(0,.045,z,.28,.009,.12,dark,.72);
 appendKingCrab(crab);hook.tube([0,.35,0],[0,0,0],.035,steel,7);for(let i=0;i<3;i++){const a=i*Math.PI*2/3,x=Math.cos(a),z=Math.sin(a);hook.tube([0,0,0],[x*.28,-.18,z*.28],.025,steel,6);hook.tube([x*.28,-.18,z*.28],[x*.35,.08,z*.35],.025,steel,6);}
 throwLine.tube([0,0,0],[0,1,0],.055,[.74,.57,.28],6,.8);
 // The crab pot hangs from narrow flat webbing, not the thick throw line.
 potStrop.box(0,.5,0,.063,1,.022,[.30,.31,.22],.91);
 for(const side of [-1,1])potStrop.box(side*.025,.5,.012,.007,1,.003,[.42,.39,.255],.94);

 door.roundedBox(0,1.04,.53,.085,2.,1.02,.035,[.39,.47,.44],.5);door.box(-.05,1.48,.53,.025,.5,.58,glass,.1);for(const z of [.04,1.03])door.tube([-.05,.12,z],[-.05,1.98,z],.022,steel);door.tube([-.1,.86,.9],[-.1,1.06,.9],.027,steel,10);
 fender.ellipsoid(0,-.57,0,.25,.57,.25,[.022,.028,.025],.92);for(const y of [-.17,-.95]){fender.tube([0,y-.04,0],[0,y+.04,0],.24,[.04,.045,.04],16,.85);}fender.tube([0,0,0],[0,.12,0],.07,[.09,.12,.1],12);
 retch.ellipsoid(0,0,0,.027,.055,.025,[.28,.3,.11],.9);
 softRope.tube([0,0,0],[0,1,0],.007,[.29,.26,.19],6,.98);
 tote.roundedBox(0,0,0,.64,.42,.48,.045,[.15,.28,.27],.85);for(const z of [-.25,.25]){tote.tube([-.26,.23,z],[.26,.23,z],.025,[.3,.42,.37],8);tote.box(0,.08,z,.2,.055,.02,[.025,.04,.035],.9);}
 trolley.box(0,.24,0,1.4,.12,.85,steel,.7);for(const x of [-.5,.5])for(const z of [-.4,.4])trolley.tube([x,.14,z-.05],[x,.14,z+.05],.14,dark,12);for(const z of [-.35,.35]){trolley.tube([-.65,.3,z],[-.65,1.05,z],.035,steel);trolley.tube([-.65,1.05,z],[0,1.05,z],.035,steel);}
 for(const z of [-.215,.215]){for(let i=0;i<4;i++){const a=i*Math.PI/2;haulerRotor.tube([Math.cos(a)*.13,Math.sin(a)*.13,z],[Math.cos(a)*.35,Math.sin(a)*.35,z],.018,[.46,.49,.45],6);}haulerRotor.tube([.34,0,z],[.4,0,z],.028,[.9,.68,.2],6);}
 craneControls.roundedBox(0,0,0,.42,.22,.48,.035,[.16,.2,.19],.65);for(const z of [-.13,.13])craneControls.tube([0,.115,z],[0,.13,z],.065,steel,8);craneControls.ellipsoid(-.14,.14,0,.045,.03,.045,[.45,.12,.08],.65);controlLever.tube([0,0,0],[0,.2,0],.018,steel,8);controlLever.ellipsoid(0,.22,0,.04,.035,.04,dark,.8);
 const silver=[.62,.73,.76],blue=[.27,.45,.48];
 fish.ellipsoid(0,0,0,.32,.075,.11,silver,.27);
 fish.tri([-.23,0,0],[-.44,.13,0],[-.44,-.13,0],blue,.38);
 fish.tri([.1,.06,0],[-.05,.15,0],[-.11,.06,0],blue,.38);
 netLine.tube([0,0,0],[0,1,0],.037,[.69,.61,.39],6,.85);
 skyFeeder.box(0,.15,0,.91,.16,.74,[.45,.32,.13],.59);
 for(const x of [-.38,.38])skyFeeder.tube([x,.11,-.39],[x,.11,.39],.08,steel,8);
 const {doorHeight,halfWidth}=SKYBRIDGE_BAY;
 skyShutter.box(0,doorHeight/2,0,.084,doorHeight,halfWidth*2-.025,[.36,.41,.39],.47);
 for(let y=.135;y<doorHeight;y+=.14)skyShutter.box(.045,y,0,.015,.018,halfWidth*2-.048,dark,.61);
 skyShutter.box(.051,.09,0,.020,.07,halfWidth*2-.048,[.72,.45,.12],.43);
 const {halfX,halfZ}=NIGHTGLASS_LIFT;
 bowLift.box(0,-.071,0,2*halfX-.08,.142,2*halfZ-.08,[.21,.32,.35],.62);
 for(let x=-halfX+.18;x<halfX-.09;x+=.19)bowLift.box(x,.005,0,.056,.024,2*halfZ-.15,[.39,.45,.43],.64);
 return {bowLift:bowLift.array(),skyFeeder:skyFeeder.array(),skyShutter:skyShutter.array(),fish:fish.array(),netLine:netLine.array(),craneControls:craneControls.array(),controlLever:controlLever.array(),haulerRotor:haulerRotor.array(),tote:tote.array(),trolley:trolley.array(),softRope:softRope.array(),door:door.array(),fender:fender.array(),retch:retch.array(),throwLine:throwLine.array(),potStrop:potStrop.array(),hook:hook.array(),pot:buildLiftedPot(),boom:boom.array(),rope:rope.array(),lid:lid.array(),crab:crab.array()};
}

export function buildDeckWash(design={},includeBow=false){
 const g=geometry(),sign=deckSign(design),exterior=vesselExterior(design),slots=deckApertures(design);
 // Flat foredecks can carry a separate sheet. Raised/cambered sections use spray.
 const bow=includeBow&&!exterior?.electric&&!(exterior?.bow>.9);
 for(let x=-11.8;x<11.8;x+=.3)for(let z=-3.4;z<3.4;z+=.3){
  const r=x+.3,b=z+.3;
  if(isNightglass(design)?x<NIGHTGLASS_WORK.start:x*sign>-.5&&!(bow&&x>=7.5&&r<=11.8))continue;
  if(Math.max(Math.abs(z),Math.abs(b))>Math.min(hullWidthAt(x,design),hullWidthAt(r,design))-.12)continue;
  const hole=waterOpening(design);
  if(hole&&x<hole[1]&&r>hole[0]&&z<hole[2]&&b>-hole[2])continue;
  if(design.hullStyle==='stormbreaker'&&x>=6.8)continue;
  if(slots.some(slot=>x<slot.maxX+.10&&r>slot.minX-.10&&z<slot.maxZ+.15&&b>slot.minZ-.15))continue;
  g.quad([x,1.795,z],[x,1.795,b],[r,1.795,b],[r,1.795,z],[.17,.26,.27],.12);
 }
 return g.array();
}
