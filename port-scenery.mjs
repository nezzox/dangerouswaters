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
function buildPortalCrane(g,at,base){
 // Local square pyramid tapers to the unchanged slew ring below the pivot at 24 m.
 const towerBottom=base+.51,towerTop=22.05,rise=towerTop-towerBottom;
 const footing=(h,u,v)=>at(u,v,h);
 function block(u,v,h,w,d,thickness,color,rough=.7,emit=0){
  const ring=y=>[at(u-w/2,v-d/2,y),at(u-w/2,v+d/2,y),at(u+w/2,v+d/2,y),at(u+w/2,v-d/2,y)];
  const low=ring(h),high=ring(h+thickness);
  g.quad(...high,color,rough,emit);g.quad(low[3],low[2],low[1],low[0],color,rough,emit);
  for(let i=0;i<4;i++){const j=(i+1)%4;g.quad(low[i],low[j],high[j],high[i],color,rough,emit);}
 }
 block(0,0,base,6.18,6.18,.54,concrete,.95);
 block(0,0,base+.5,5.6,5.6,.17,craneTrim);
 const width=h=>2.58-1.11*(h-towerBottom)/rise,taper=h=>width(h);
 const leg=(x,z,h)=>footing(h,x*taper(h),z*taper(h));
 for(const side of [-1,1])for(const end of [-1,1]){
  g.tube(leg(side,end,towerBottom),leg(side,end,towerTop),.212,craneSteel,4);
  block(side*2.52,end*2.52,towerBottom,.76,.76,.27,craneHousing);
  for(const off of [-.24,.24])g.tube(at(side*2.52+off,end*2.52,towerBottom+.25),at(side*2.52+off,end*2.52,towerBottom+.39),.057,steel,6);
 }
 for(let h=towerBottom+.28;h<towerTop;h+=3.72){
  const hi=Math.min(towerTop,h+3.72),z=width(h);
  for(const side of [-1,1]){
   g.tube(leg(side,-1,h),leg(side,1,h),.109,craneSteel,5);
   g.tube(leg(-1,side,h),leg(1,side,h),.109,craneSteel,5);
   g.tube(leg(side,-1,h),leg(side,1,hi),.087,craneSteel,5);
   g.tube(leg(-1,side,hi),leg(1,side,h),.087,craneSteel,5);
   g.tube(leg(side,1,h),leg(side,-1,hi),.066,craneTrim,4);
   g.tube(leg(-1,side,h),leg(1,side,hi),.066,craneTrim,4);
   block(side*z,side*z,h,.33,.31,.27,craneTrim);
  }
 }
 // Maintenance stairs, platforms, safety rails, gearbox and lamps are physically attached.
 for(const h of [base+5.25,base+10.67,21.76]){
  const w=Math.min(2.44,width(h)+.46);
  block(0,0,h,w*2,w*2,.18,craneWalk);
  for(const side of [-1,1]){
   g.tube(at(-w,h===21.76?side*(w+.07):side*w,h+.95),at(w,side*w,h+.95),.047,craneYellow,6);
   for(const u of [-w,0,w])g.tube(at(u,side*w,h+.12),at(u,side*w,h+.95),.048,craneSteel,6);
  }
 }
 for(const u of [-.48,.48])g.tube(at(u,2.38,towerBottom),at(u,1.98,21.95),.043,craneTrim,6);
 for(let h=towerBottom+.13;h<21.95;h+=.40){
  const v=2.38-.40*(h-towerBottom)/(21.95-towerBottom);
  g.tube(at(-.48,v,h),at(.48,v,h),.048,craneTrim,6);
 }
 block(0,0,22.03,5.20,4.7,.35,craneWalk);
 block(0,0,22.40,3.8,3.17,1.24,craneHousing);
 block(0,0,23.59,2.82,2.82,.38,craneSteel);
 const center=at(0,0,23.62);g.tube(center,at(0,0,24),1.19,craneTrim,16);
 for(const side of [-1,1]){
  block(side*2.20,-2.16,22.02,.58,.35,.27,craneWalk);
  block(side*2.20,-2.35,22.06,.49,.046,.16,craneLamp,.42,1.03);
  for(let u=-1.35;u<1.38;u+=.25)block(u,-1.62,22.68,.089,.056,.61,craneWalk);
 }
}
export function buildPortBoom(){
 const g=geometry();
 // Existing transformed +X boom axis ends at (3,1.10,0). Keep the hoist
 // target and animated rope geometry unchanged as the crane slews.
 const chords=x=>{const t=x/3;return {height:1.04+t*.06,half:1.17*(1-t)+.115,z:.69*(1-t)+.19};};
 const p=(x,top,side)=>{const a=chords(x);return [x,a.height+top*a.half,side*a.z];};
 for(const direction of [-1,1])for(const side of [-1,1])
  g.tube(p(-.05,direction,side),p(3,direction,side),.093,craneYellow,6);
 for(let i=0;i<10;i++){
  const a=i*.30,b=a+.30;
  for(const side of [-1,1]){
   g.tube(p(a,-1,side),p(a,1,side),.055,craneSteel,4);
   g.tube(p(a,i%2?1:-1,side),p(b,i%2?-1:1,side),.059,craneYellow,5);
   for(const up of [-1,1]){
    g.tube(p(a,up,-1),p(a,up,1),.053,craneSteel,5);
    if(i%2===0)g.tube(p(a,up,side),p(b,up,-side),.037,craneYellow,5);
   }
  }
 }
 // Base casemate, counterweight, oily drums, glazed operator cab and boom light.
 g.box(-.154,.27,0,.30,.79,1.60,craneHousing,.68);
 g.box(-.27,.20,0,.18,.84,1.81,craneSteel,.61);
 g.box(-.45,.32,0,.18,.72,1.12,craneHousing,.66);
 g.tube([.19,.95,-.75],[.19,.95,.75],.32,craneSteel,14);
 for(const side of [-1,1]){
  g.tube([.19,.95,side*.56],[.19,.95,side*.65],.368,craneTrim,16);
  g.tube([.19,.95,side*.62],[.19,.95,side*.69],.248,craneHousing,14);
 }
 g.box(.15,-.065,.89,.34,.15,1.06,craneWalk,.75);
 g.box(.11,.44,.94,.29,.89,.87,craneHousing,.62);
 g.box(.243,.59,.94,.044,.46,.74,craneGlass,.13);
 g.box(.12,.59,1.379,.24,.46,.039,craneGlass,.13);
 g.box(.13,.945,.94,.36,.15,.97,craneYellow,.61);
 g.box(.28,.92,.59,.07,.17,.24,craneWalk,.65);
 g.box(.321,.91,.59,.029,.10,.17,craneLamp,.44,1.09);
 for(const x of [.01,.11,.21]){
  g.tube([x,.11,1.39],[x,.60,1.39],.035,craneSteel,6);
 }
 g.tube([.004,.26,1.41],[.26,.26,1.41],.035,craneYellow,6);
 g.tube([.004,.59,1.41],[.26,.59,1.41],.035,craneYellow,6);
 // A dimensioned sheave straddles the original tip line.
 g.tube([3,1.1,-.28],[3,1.1,.28],.177,craneSteel,14);
 g.tube([3,1.1,-.205],[3,1.1,.205],.117,craneTrim,14);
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
