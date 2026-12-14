import {QUAY,quayPoint,berthsAt,canonicalBerth} from './harbor.mjs?v=0.18.129';
import {geometry} from './geometry.mjs?v=0.18.129';
import {WORLD_LAND,isLand,SERVICE_APRON} from './world.mjs?v=0.18.129';
import {buildDutchYard,buildDutchYardProp} from './dutch-yard-visual.mjs';
import {groundHeight} from './geography-mesh.mjs?v=0.18.129';
const asphalt=[.16,.18,.18],concrete=[.36,.37,.34],steel=[.29,.33,.33],dark=[.07,.09,.085];
export const MATTHEW_FLOODLIGHTS=[-215,-122,-37,61];
const alongQuay=({x,y})=>(x-QUAY.x)*QUAY.tx+(y-QUAY.y)*QUAY.ty;
const dutchLampPosts=[-286,-223,-156,-89,-22,50];
export const dutchApronLamps=()=>dutchLampPosts.map(u=>{
 const p=quayPoint(u,4.35);
 return [p.x,p.y,QUAY.deck+8.8,QUAY.heading-Math.PI/2];
});
export function dutchDockhandPose(s){
 const j=s.deckJob;
 const target=s.moored||(j?.kind==='unload'&&!j.reservationPending&&j.elapsed>=j.approach-4?j.berth:null);
 if(!target||Math.hypot(s.x-target.x,s.y-target.y)>22)return null;
 const slot=canonicalBerth(target,s.career?.boat);
 if(!berthsAt(QUAY).some(b=>Math.hypot(b.x-slot.x,b.y-slot.y)<1))return null;
 const bollard0=SERVICE_APRON.start+5,offset=alongQuay(slot);
 const bollardAlong=bollard0+9*Math.round((offset+(Math.abs(Math.sin(target.heading-QUAY.heading))>.65?0:8)-bollard0)/9);
 const tension=s.moored?1:Math.max(0,Math.min(1,(j.elapsed-j.approach+4)/4));
 return {bollardAlong,bollardAcross:1.05,along:bollardAlong+(1-tension)*2.5,across:2.05+(1-tension)*2.4,tension};
}
function buildDutchApronLights(g){
 const lamps=dutchApronLamps();
 for(let i=0;i<dutchLampPosts.length;i++){
  const [x,z,height]=lamps[i],p=quayPoint(dutchLampPosts[i],5.65);
  g.tube([p.x,QUAY.deck,p.y],[p.x,QUAY.deck+.31,p.y],.33,steel,8);
  g.tube([p.x,QUAY.deck+.31,p.y],[p.x,height+.29,p.y],.117,steel,8);
  g.tube([p.x,height+.29,p.y],[x,height+.20,z],.081,steel,8);
  g.roundedBox(x,height+.11,z,.66,.30,.68,.069,dark,.72);
  g.box(x,height-.009,z,.54,.07,.53,[1,.76,.41],.34,1.65);
 }
}
function buildMatthewDetails(g,quay){
 const base=quay.deck;
 const at=(u,v,h=0)=>{const p=quayPoint(u,v,quay);return [p.x,base+h,p.y];};
 function block(u,v,width,depth,bottom,top,color,emit=0){
  const corners=[[-1,-1],[-1,1],[1,1],[1,-1]];
  const points=h=>corners.map(([x,y])=>at(u+x*width/2,v+y*depth/2,h));
  const low=points(bottom),high=points(top);
  g.quad(...high,color,.78,emit);
  for(let i=0;i<4;i++){const j=(i+1)%4;g.quad(low[i],low[j],high[j],high[i],color,.78,emit);}
 }
 for(const [u,w,h,color] of [[-183,38,9,[.34,.43,.44]],[-89,42,11,[.47,.38,.29]],[28,27,7,[.52,.52,.44]]]){
  block(u,30,w,18,0,h,color);
  block(u,30,w+1,19,h,h+.45,steel);
  for(let x=u-w/2+6;x<u+w/2-3;x+=10){
   block(x,20.94,5,.12,.2,5,[.19,.23,.25]);
   block(x,20.8,1.4,.18,5.5,6,[.85,.64,.37],.55);
  }
 }
 for(const [u,v] of [[-217,26],[-210,32],[-137,31],[-48,30],[-39,32],[66,31]]){
  block(u,v,5,10,0,2.6,[.31,.20,.15]);
  block(u,v,5.2,10.2,2.6,2.8,steel);
 }
 for(let u=-222;u<75;u+=8){
  block(u,2,3,.19,.012,.032,[.63,.49,.22]);
  if(u%16===2){g.tube(at(u,1.5),at(u,1.5,.8),.19,steel,8);}
 }
 for(const u of MATTHEW_FLOODLIGHTS){
  g.tube(at(u,5),at(u,5,10),.18,steel,8);
  block(u,4.8,1.7,.85,9.6,10.4,dark);
  block(u,4.32,1.5,.14,9.7,10.3,[1.,.73,.25],.55);
 }
}
const craneSteel=[.26,.30,.29],craneHousing=[.54,.41,.26],craneYellow=[.76,.49,.20],
 craneWalk=[.19,.23,.22],craneTrim=[.47,.45,.37],craneGlass=[.22,.31,.33],craneLamp=[1.,.72,.38];
const portalPaint=[.65,.27,.15],portalMid=[.53,.22,.13],portalShade=[.40,.19,.139];
function buildPortalCrane(g,at,base){
 // Rail-mounted portal with two bifurcated steel trunks, a tubular slewing
 // column and a rotating upperworks. Mooring and unloading still use the
 // same mast position; this entirely replaces the earlier scaffold tower.
 function block(u,v,h,w,d,thickness,color,rough=.7,emit=0){
  const ring=y=>[at(u-w/2,v-d/2,y),at(u-w/2,v+d/2,y),at(u+w/2,v+d/2,y),at(u+w/2,v-d/2,y)];
  const low=ring(h),high=ring(h+thickness);
  g.quad(...high,color,rough,emit);g.quad(low[3],low[2],low[1],low[0],color,rough,emit);
  for(let i=0;i<4;i++){const j=(i+1)%4;g.quad(low[i],low[j],high[j],high[i],color,rough,emit);}
 }
 function shell(h0,h1,r0,r1,steelwork){
  const n=20;
  const point=(i,r,z)=>{const a=i*Math.PI*2/n;return at(Math.cos(a)*r,Math.sin(a)*r,z);};
  for(let i=0;i<n;i++){
   const k=i+1,c=steelwork[i%steelwork.length];
   g.quad(point(i,r0,h0),point(i,r1,h1),point(k,r1,h1),point(k,r0,h0),c,.81);
  }
 }
 for(const v of [-2.42,2.42]){
  block(0,v,base,7.89,1.08,.14,concrete,.95);
  for(const z of [-.40,.40])block(0,v+z,base+.14,7.9,.096,.06,craneTrim,.77);
  for(const u of [-2.64,2.64]){
   block(u,v,base+.28,2.04,1.18,.66,portalShade);
   for(const du of [-.68,.67])for(const side of [-1,1]){
    g.tube(at(u+du,v+side*.37,base+.43),at(u+du,v+side*.63,base+.43),.263,craneWalk,10);
    g.tube(at(u+du,v+side*.59,base+.43),at(u+du,v+side*.69,base+.43),.127,craneTrim,10);
   }
   // Fabricated tapered box arms. Four fork feet support one cylindrical column.
   const wide=[[u-.60,v-.46],[u-.60,v+.46],[u+.60,v+.46],[u+.60,v-.46]];
   const top=[[u*.23-.47,v*.29-.40],[u*.23-.47,v*.29+.40],[u*.23+.47,v*.29+.40],[u*.23+.47,v*.29-.40]];
   for(let i=0;i<4;i++){
    const j=(i+1)%4,left=wide[i],right=wide[j],l=top[i],r=top[j];
    g.quad(at(...left,base+.82),at(...right,base+.82),at(...r,base+5.88),at(...l,base+5.88),i%2?portalPaint:portalMid,.78);
    g.tube(at(...right,base+.87),at(...r,base+5.82),.064,portalShade,6);
   }
   block(u,v-.62,base+.76,.67,.34,.33,craneWalk);
   for(let i=0;i<4;i++)block(u-.267+i*.164,v-.802,base+.808,.083,.026,.188,i%2?craneWalk:craneYellow);
  }
  block(0,v*.59,base+2.55,4.4,.51,.51,portalMid);
 }
 shell(base+4.93,base+6.20,1.84,1.88,[portalPaint,portalPaint,portalMid,portalPaint]);
 shell(base+6.18,base+11.57,1.88,1.24,[portalPaint,portalMid,portalPaint,portalPaint]);
 shell(base+11.57,22.58,1.24,1.27,[portalPaint,portalPaint,portalMid,portalPaint,portalMid]);
 for(const [h,r] of [[base+5.41,1.92],[base+6.18,1.93],[base+9.28,1.53],[base+11.55,1.32],[21.60,1.31]]){
  shell(h,h+.083,r,r,[portalShade]);
 }
 // External access ladder, safety cage, maintenance platform and bolted slew ring.
 for(const u of [-.35,.35])g.tube(at(u,1.85,base+5.25),at(u,1.81,22.41),.055,craneSteel,6);
 for(let h=base+5.35;h<22.25;h+=.40)g.tube(at(-.35,1.92,h),at(.35,1.92,h),.043,craneTrim,6);
 const cagePt=(i,h)=>{const a=i*Math.PI/6;return at(Math.cos(a)*.487,1.9+Math.sin(a)*.42,h);};
 for(let h=base+7.13;h<22.01;h+=2.06)for(let i=0;i<6;i++)g.tube(cagePt(i,h),cagePt(i+1,h),.030,craneTrim,5);
 for(const i of [1,3,5])g.tube(cagePt(i,base+7.13),cagePt(i,22.51),.031,craneSteel,5);
 block(0,0,22.28,3.98,3.70,.22,craneWalk);
 for(const side of [-1,1]){
  g.tube(at(-1.92,side*1.79,23.43),at(1.92,side*1.79,23.43),.049,craneYellow,7);
  for(const u of [-1.89,-.62,.62,1.89])g.tube(at(u,side*1.79,22.5),at(u,side*1.79,23.43),.041,craneSteel,6);
  block(side*1.51,-1.62,22.27,.53,.31,.31,craneWalk);
  block(side*1.51,-1.80,22.31,.45,.048,.17,craneLamp,.42,.76);
 }
 g.tube(at(0,0,22.51),at(0,0,23.31),1.43,portalPaint,24);
 g.tube(at(0,0,23.30),at(0,0,23.99),1.55,craneSteel,24);
 for(let i=0;i<18;i++){
  const a=i*Math.PI/9,u=Math.cos(a)*1.47,v=Math.sin(a)*1.47;
  g.tube(at(u,v,23.94),at(u,v,24.045),.065,craneTrim,6);
 }
}
const hoistWire=[.115,.124,.108],oxide=[.43,.22,.14],fadedOrange=[.73,.29,.16],
 headDark=[.23,.29,.28],galvanized=[.50,.50,.44],safetyYellow=[.76,.59,.22];
export const PORT_CRANE_STAY={height:10.28,halfWidth:.68};
export const PORT_CRANE_SHEAVE_HEIGHT=12.30;
export const PORT_CRANE_AUX_SHEAVE=[2.19,9.43,-.60];
export function buildPortCraneHead(){
 const g=geometry(),{height,halfWidth}=PORT_CRANE_STAY;
 // The pivoting deck, cab, winch and counterweight are built at real metre scale.
 g.box(-.61,.14,0,4.52,.40,3.8,headDark,.75);
 g.box(-2.87,.81,0,.81,.97,2.24,oxide,.79);
 g.box(-3.43,.88,0,.27,1.10,2.43,fadedOrange,.82);
 g.box(-3.63,.93,0,.21,1.19,2.54,craneHousing,.88);
 for(const side of [-1,1]){
  g.box(-2.27,1.17,side*.79,1.90,1.65,1.16,fadedOrange,.78);
  for(let i=0;i<8;i++)g.box(-2.89+i*.20,1.47,side*1.384,.084,.53,.064,oxide,.77);
  g.tube([-2.36,.34,side*1.71],[.96,.34,side*1.71],.056,craneTrim,6);
  g.tube([-2.34,1.29,side*1.84],[1.44,1.29,side*1.84],.048,safetyYellow,6);
  g.tube([-2.34,.83,side*1.84],[1.44,.83,side*1.84],.038,craneTrim,6);
  for(const x of [-2.32,-1.47,-.5,.51,1.45]){
   g.tube([x,.32,side*1.84],[x,1.29,side*1.84],.046,headDark,6);
  }
  g.tube([-1.96,.47,side*1.31],[0,height,side*halfWidth],.173,fadedOrange,6);
  g.tube([.49,.62,side*.71],[0,height,side*halfWidth],.138,craneSteel,6);
  g.tube([-1.07,5.92,side*.98],[.19,5.92,side*.70],.111,galvanized,6);
  g.tube([-1.45,3.41,side*1.10],[.28,3.41,side*.71],.108,fadedOrange,6);
  g.tube([.12,.52,side*.97],[.12,.52,side*.45],.160,galvanized,10);
  g.tube([.12,1.18,side*.98],[.12,1.18,side*.45],.122,oxide,8);
  g.tube([0,height,side*(halfWidth-.05)],[0,height,side*(halfWidth+.05)],.127,galvanized,8);
  for(const z of [.53,.85])g.tube([-.57,.40,side*z],[-.57,.50,side*z],.077,galvanized,7);
 }
 g.tube([0,height,-.76],[0,height,.76],.136,headDark,10);
 g.tube([-.6,2.29,-1.08],[-.6,2.29,1.08],.105,craneSteel,8);
 g.tube([-.79,6.36,-.87],[-.79,6.36,.87],.104,craneSteel,6);
 g.tube([-.41,8.52,-.72],[-.41,8.52,.72],.104,craneSteel,6);
 g.tube([-.80,1.12,-.78],[-.80,1.12,.78],.429,headDark,16);
 for(const side of [-1,1]){
  g.tube([-.80,1.12,side*.68],[-.80,1.12,side*.78],.49,oxide,16);
  g.tube([-.80,1.12,side*.13],[-.80,1.12,side*.68],.405,hoistWire,16);
  for(let i=0;i<6;i++)g.tube([-.8,1.12,side*(.21+.068*i)],[-.8,1.12,side*(.235+.068*i)],.412,galvanized,14);
 }
 // Offset glazed cab, housings below dark watertight reveal, roof lamp and sill.
 g.box(.46,.79,1.179,1.49,.91,1.18,fadedOrange,.74);
 g.box(.47,1.56,1.18,1.48,.67,1.15,headDark,.62);
 g.box(1.217,1.55,1.18,.034,.60,1.05,craneGlass,.117);
 g.box(.46,1.54,1.774,1.39,.60,.033,craneGlass,.117);
 g.box(-.278,1.53,1.18,.033,.58,1.03,craneGlass,.125);
 for(const z of [.681,1.18,1.674])g.box(1.245,1.55,z,.039,.65,.044,craneTrim,.69);
 for(const x of [-.21,.34,.92,1.18])g.box(x,1.55,1.799,.041,.65,.052,craneTrim,.69);
 g.box(.465,1.943,1.179,1.71,.19,1.39,fadedOrange,.69);
 g.box(.48,1.159,1.17,1.54,.085,1.20,craneTrim,.72);
 g.box(1.29,1.999,1.50,.21,.20,.35,headDark,.64);
 g.box(1.402,1.999,1.50,.022,.13,.28,craneLamp,.4,1.1);
 g.box(.55,.35,-1.37,.63,.24,.68,craneHousing,.72);
 g.box(.55,.44,-1.67,.29,.23,.23,craneLamp,.48,.72);
 // Wear strips at lower ledges and an alternating caution strip under the side service cover.
 for(let i=0;i<10;i++){
  const x=-2.77+i*.18;
  g.box(x,.45,1.334,.087,.078,.025,i%2?safetyYellow:hoistWire,.82);
 }
 return g.array();
}
export function buildPortBoom(){
 const g=geometry();
 // The new open lattice rises to a higher visual sheave. The hook remains
 // at exactly the old X/Z and follows the old hoist motion below it.
 const chords=x=>{const t=x/3;return {height:.37+t*(PORT_CRANE_SHEAVE_HEIGHT-.37),half:(1-t)**.68*1.10+.12,z:.64*(1-t)+.21};};
 const p=(x,top,side)=>{const a=chords(x);return [x,a.height+top*a.half,side*a.z];};
 for(const direction of [-1,1])for(const side of [-1,1]){
  g.tube(p(0,direction,side),p(3,direction,side),.116,fadedOrange,6);
  g.tube(p(1.79,direction,side),p(2.07,direction,side),.121,oxide,6);
  g.tube(p(2.66,direction,side),p(2.88,direction,side),.123,safetyYellow,6);
 }
 for(let i=0;i<9;i++){
  const a=i/3,b=(i+1)/3;
  for(const side of [-1,1]){
   g.tube(p(a,-1,side),p(a,1,side),.047,craneSteel,5);
   g.tube(p(a,i%2?1:-1,side),p(b,i%2?-1:1,side),.073,craneHousing,6);
   // Lantern-like connector plates at the actual ends of the compression crossmembers.
   const [x,y,z]=p(a,i%2?1:-1,side);
   g.box(x,y,z,.041,.15,.12,oxide,.85);
   if(i%2===0)g.tube(p(a,1,side),p(b,1,-side),.035,craneSteel,5);
  }
  for(const up of [-1,1])g.tube(p(a,up,-1),p(a,up,1),.072,fadedOrange,6);
 }
 const {height,halfWidth}=PORT_CRANE_STAY;
 for(const side of [-1,1]){
  const anchor=[0,height,side*halfWidth],bind=p(2.80,1,side);
  g.tube(anchor,bind,.048,hoistWire,6);
  g.tube(anchor,p(2.43,1,side),.027,hoistWire,5);
  g.tube(bind,[bind[0]+.03,bind[1]-.14,bind[2]],.090,oxide,7);
  g.tube([.015,1.80,side*.30],[2.958,PORT_CRANE_SHEAVE_HEIGHT+.246,side*.10],.024,hoistWire,5);
 }
 g.tube([3,PORT_CRANE_SHEAVE_HEIGHT,-.28],[3,PORT_CRANE_SHEAVE_HEIGHT,.28],.182,headDark,16);
 g.tube([3,PORT_CRANE_SHEAVE_HEIGHT,-.205],[3,PORT_CRANE_SHEAVE_HEIGHT,.205],.112,galvanized,14);
 g.box(2.902,PORT_CRANE_SHEAVE_HEIGHT+.188,0,.13,.095,.46,oxide,.73);
 // Small parking hook on its own outboard pulley. Decorative only.
 const [x,y,z]=PORT_CRANE_AUX_SHEAVE;
 g.tube([x,y,.04],[x,y,z],.085,craneSteel,7);
 g.tube([x,y,z+.065],[x,y,z-.07],.133,oxide,12);
 g.tube([x-.05,y-.14,z+.08],[x,y,z-.05],.039,craneSteel,6);
 return g.array();
}
export function buildPortCraneHook(){
 const g=geometry();
 // Headache block is fitted below the existing tip cable and above the load.
 const joint=[0,1.10,0];
 g.tube([0,.98,0],joint,.057,galvanized,10);
 for(const x of [-.109,.109])g.box(x,.85,0,.087,.27,.25,fadedOrange,.78);
 g.tube([-.144,.84,0],[.144,.84,0],.112,hoistWire,12);
 g.tube([0,.72,0],[0,.58,0],.048,galvanized,10);
 const hook=[[0,.60,0],[0,.48,0],[.05,.403,0],[.152,.376,0],[.233,.431,0],[.251,.507,0]];
 for(let i=1;i<hook.length;i++)g.tube(hook[i-1],hook[i],.040,oxide,9);
 g.tube([.016,.53,0],[.220,.485,0],.021,galvanized,8);
 return g.array();
}
// A small break spot and a striped windsock give the Dutch Harbor waterfront some character.
function buildDutchBreakSpot(g){
 const coffee=quayPoint(-75,19),deck=QUAY.deck;
 g.box(coffee.x,deck+1.3,coffee.y,4,2.6,3,[.30,.43,.42]);
 g.box(coffee.x,deck+2.72,coffee.y,4.5,.24,3.6,[.57,.30,.18]);
 g.box(coffee.x,deck+1.72,coffee.y-1.52,2.7,.77,.07,[.83,.64,.35],.35,.32);
 g.box(coffee.x,deck+1.22,coffee.y-1.77,3,.13,.55,steel);
 for(const offset of [-5,5]){
  const bench=quayPoint(-75+offset,17);
  g.box(bench.x,deck+.55,bench.y,3,.13,.65,[.51,.34,.19]);
  for(const side of [-1,1])g.box(bench.x+side,deck+.26,bench.y,.16,.52,.5,steel);
 }
 const mast=quayPoint(41,12),top=deck+8;
 g.tube([mast.x,deck,mast.y],[mast.x,top,mast.y],.10,steel,8);
 for(let i=0;i<5;i++)g.tube([mast.x+i*.49,top-i*.10,mast.y],[mast.x+(i+1)*.49,top-(i+1)*.10,mast.y],.27-i*.030,i%2?[.72,.72,.65]:[.73,.26,.10],8);
}
// Interpreted Ballyhoo Road industrial frontage, fitted to the geographic shoreline.
// No satellite imagery is shipped; the source coastline remains authoritative.
export function buildPortScenery(selected=QUAY,local=false){const g=geometry();let index=0;
 if(selected===QUAY)for(const land of WORLD_LAND){if(land.right< -1300||land.left>1100||land.bottom< -1500||land.top>650)continue;
 for(let i=1;i<land.outer.length;i++){const a=land.outer[i-1],b=land.outer[i],dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);if(length<8)continue;
 const tx=dx/length,ty=dy/length,mx=(a.x+b.x)/2,my=(a.y+b.y)/2;let nx=-ty,ny=tx;
 if(!isLand(mx+nx*8,my+ny*8)){nx=-nx;ny=-ny;}if(!isLand(mx+nx*15,my+ny*15))continue;
 const count=Math.ceil(length/65);for(let j=0;j<count;j++){const t=(j+.5)/count,x=a.x+dx*t,y=a.y+dy*t;if(x< -1150||x>900||y< -1350||y>500||nx>-.08||ny>.65)continue;
 const span=Math.min(65,length/count),base=Math.min(11,Math.max(6.25,groundHeight(x+nx*12,y+ny*12)+.18)),seed=++index;
 const p=(u,v,h=base)=>[x+tx*u+nx*v,h,y+ty*u+ny*v];
 const slab=(u,v,w,d,h,col,rough=.85)=>{const q=[p(u-w/2,v-d/2),p(u+w/2,v-d/2),p(u+w/2,v+d/2),p(u-w/2,v+d/2)];g.quad(q[0],q[3],q[2],q[1],col,rough,h<.2?-2:0);if(h)for(let k=0;k<4;k++){const a=q[k],b=q[(k+1)%4];g.quad(a,b,[b[0],b[1]+h,b[2]],[a[0],a[1]+h,a[2]],col,rough);}if(h)g.quad(...[q[0],q[3],q[2],q[1]].map(a=>[a[0],a[1]+h,a[2]]),col,rough,h<.2?-2:0);};
 // The continuous service quay owns this waterfront. Suppress older slabs
 // and fenders on the same frontage to avoid overlapping depth surfaces.
 const u=(x-QUAY.x)*QUAY.tx+(y-QUAY.y)*QUAY.ty;
 const v=-(x-QUAY.x)*QUAY.ty+(y-QUAY.y)*QUAY.tx;
 if(u>=SERVICE_APRON.start-span/2&&u<=SERVICE_APRON.end+span/2&&Math.abs(v)<SERVICE_APRON.depth)continue;
 // Reclaimed apron, quayside edge, and the road along the foot of the hill.
 slab(0,19,span+.4,37,0,asphalt);slab(0,1,span,.9,.35,concrete);slab(0,43,span+1,7.5,.08,[.12,.14,.14]);
 for(let u=-span/2+4;u<span/2;u+=28){slab(u,43,3,.16,.09,[.66,.64,.49]);const pole=p(u,32);g.tube(p(u,32),p(u,32,base+9),.11,steel,6);g.box(pole[0],base+9,pole[2],.8,.25,.65,[.77,.70,.46],.6,.5);}
 // Heavy mooring bollards and dark tire fenders break up the sheer shoreline.
 for(let u=-span/2+3;u<span/2;u+=9){g.tube(p(u,2,base+.35),p(u,2,base+1),.23,dark,6);g.tube(p(u-.5,2,base+.9),p(u+.5,2,base+.9),.16,dark,6);g.tube(p(u,-.5,base-2),p(u,-.5,base-.6),.6,dark,8);}
 if(Math.hypot(x-QUAY.x,y-QUAY.y)<72)continue;
 if(seed%3===0){for(let k=0;k<3;k++){const q=p(k*6-6,20);g.tube([q[0],base,q[2]],[q[0],base+7+(k%2),q[2]],2.5,[.57,.60,.56],16);g.tube([q[0],base+7.2+(k%2),q[2]],[q[0],base+7.4+(k%2),q[2]],2.55,steel,16);}}
 else if(seed%3===1&&span>=23&&Math.hypot(x-QUAY.x,y-QUAY.y)<310){
  const handedness=Math.sign(tx*ny-ty*nx);
  buildDutchYardProp(g,(u,v,h)=>p(u*handedness,v,h),base,['shed',0,23,0,Math.min(1.34,(span-5)/28),.92]);
 }
 else if(seed%3===1){const w=Math.min(38,span-5),d=16,h=9;slab(0,23,w,d,h,[.47,.49,.44]);const a=p(-w/2,23-d/2,base+h),b=p(w/2,23-d/2,base+h),c=p(w/2,23,base+h+3),d1=p(-w/2,23,base+h+3),e=p(-w/2,23+8,base+h),f=p(w/2,23+8,base+h);g.quad(a,b,c,d1,[.36,.40,.39]);g.quad(d1,c,f,e,[.29,.33,.33]);for(let u=-w/2+3;u<w/2-2;u+=7){const aa=p(u-2,14.95,base+.2),bb=p(u+2,14.95,base+.2);g.quad(aa,bb,[bb[0],base+5,bb[2]],[aa[0],base+5,aa[2]],[.20,.25,.26]);}}
 else {for(let k=0;k<5;k++){const q=p((k-2)*5,20+(k%2)*7);for(let level=0;level<1+(k%3===0);level++){g.box(q[0],base+1.35+level*2.7,q[2],4,2.6,6,k%2?[.35,.17,.10]:[.13,.25,.27]);for(let z=-2.8;z<3;z+=.6)g.box(q[0]+2.02,base+1.35+level*2.7,q[2]+z,.06,2.4,.06,steel);}}}
 // Forklift and loading yard markings add a readable working scale.
 if(seed%4===0){const q=p(8,9);g.box(q[0],base+.9,q[2],1.6,1.1,2.5,[.65,.43,.11]);g.box(q[0],base+2.2,q[2]-.4,1.7,.14,1.5,steel);for(const side of [-1,1]){g.tube([q[0]+side*.8,base+.5,q[2]-.8],[q[0]+side*1.02,base+.5,q[2]-.8],.38,dark,8);g.tube([q[0]+side*.8,base+.5,q[2]+.8],[q[0]+side*1.02,base+.5,q[2]+.8],.38,dark,8);g.box(q[0]+side*.55,base+1.7,q[2]+1.25,.13,3,.13,steel);g.box(q[0]+side*.45,base+.4,q[2]+1.9,.18,.12,1.7,steel);}}
 // Pallets and loading yard markings.
 for(let k=0;k<4;k++){const q=p(k*3-5,7);g.box(q[0],base+.45,q[2],2,.8,1.5,[.43,.35,.22]);}
 }} }
 // The service crane is part of this quay, with its foundation on the apron.
 for(const quay of [selected]){
 const point=(u,v)=>quayPoint(u,v,quay);
 if(quay!==QUAY)buildMatthewDetails(g,quay);
 {
  const {start,end,depth}=SERVICE_APRON,top=quay.deck;
  // Follow the real shore at the north tip, without bending the other berths.
  // The local shoreline at u=96 is v=-4.173 m, with a 6 m bank top.
  const bend=u=>quay===QUAY?Math.max(0,(u-57.8)/(end-57.8)):0;
  const at=(u,v,h)=>{
   const q=bend(u),p=point(u,v-4.1734*q*Math.max(0,1-v/depth));
   return [p.x,h-Math.max(0,(q-.7)/.3)*(top-6)*Math.max(0,(h+2)/(top+2)),p.y];
  };
  const deck=(u0,u1,v0,v1,h,color)=>g.quad(at(u0,v0,h),at(u0,v1,h),at(u1,v1,h),at(u1,v0,h),color,.94,-3);
  const wall=(u0,u1,low,high,color)=>g.quad(at(u1,0,low),at(u0,0,low),at(u0,0,high),at(u1,0,high),color,.95,-3);
  for(let u=start;u<end;){
   const next=Math.min(end,u+8,quay===QUAY&&u<57.8?57.8:end),tone=(Math.floor((u-start)/8)%3)*.014;
   deck(u,next,0,3,top,[.43,.43,.39]);
   deck(u,next,3,depth,top,[.29,.31,.30]);
   wall(u,next,-2,2.05,[.17+tone,.20+tone,.17+tone]);
   wall(u,next,2.05,top-.48,[.30+tone,.31+tone,.28+tone]);
   wall(u,next,top-.48,top,[.41,.41,.36]);
   g.tube(at(u,-.01,.55),at(u,-.01,top-.48),.036,[.19,.20,.18],5,.95,-3);
   deck(u+.04,Math.min(u+2.4,next),3.75,3.89,top+.018,[.60,.48,.22]);
   u=next;
  }
  if(quay===QUAY)buildDutchYard(g,at,top);
  else for(let u=start+5;u<end;u+=9){
   g.tube(at(u,-.32,top-2.1),at(u,-.32,top-.65),.46,dark,8);
   g.tube(at(u,1.05,top),at(u,1.05,top+.47),.22,steel,8);
   g.tube(at(u-.31,1.05,top+.43),at(u+.31,1.05,top+.43),.13,steel,8);
  }
  for(const u of [start,end])g.quad(at(u,0,-2),at(u,depth,-2),at(u,depth,top),at(u,0,top),concrete,.95,-3);
  g.quad(at(start,depth,-2),at(end,depth,-2),at(end,depth,top),at(start,depth,top),concrete,.95,-3);
 }
 for(const berth of berthsAt(quay)){const along=(berth.x-quay.x)*quay.tx+(berth.y-quay.y)*quay.ty,mast=point(along,8),bin=point(along-14,21),base=quay.deck;
 if(quay===QUAY){
  buildPortalCrane(g,(u,v,h)=>{const p=point(along+u,8+v);return [p.x,h,p.y];},base);
 }else{
 g.box(mast.x,base+.3,mast.y,5,.6,5,concrete,.95);
 for(const u of [-1.7,1.7])for(const v of [-1.7,1.7]){const a=point(along+u,8+v),b=point(along+u*.4,8+v*.4);g.tube([a.x,base+.6,a.y],[b.x,23,b.y],.18,[.64,.28,.10],8);}
 for(let h=base+1;h<22;h+=2){const a=point(along-1,7),b=point(along+1,9);g.tube([a.x,h,a.y],[b.x,h+2,b.y],.08,steel,6);}
 g.box(mast.x,22,mast.y,3,3,3,[.64,.28,.10]);g.box(mast.x,23.7,mast.y,3.5,.3,3.5,steel);
 }
 g.box(bin.x,base+1,bin.y,5,2,4,steel);g.box(bin.x,base+2.05,bin.y,4.5,.15,3.5,dark);}
 }
 if(selected===QUAY){buildDutchBreakSpot(g);buildDutchApronLights(g);}
 if(local)for(let i=0;i<g.data.length;i+=11){g.data[i]-=selected.x;g.data[i+2]-=selected.y;}
 return g.array();}
