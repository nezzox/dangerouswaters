import {dutchYardAssets,dutchYardPalette} from './dutch-yard-assets.mjs';

// Dimensions and placements are in the original quay frame (along, inland).
// None participates in navigation—vessels still use the same service apron.
export const DUTCH_YARD_LAYOUT=[
 ['shed',-230,31,.08,.91,.94],
 ['shed',-170,31,-.025,1.49,1.10],
 ['repairShop',-100,30,-.025,1.08,1.05],
 ['shed',-24,31,.03,.79,.80],
 ['repairShop',31,30,.015,1.16,1.09],
 ['tank',-204,31,0,1,1.21], ['tank',-198.5,31,0,1.03,1.07],
 ['tank',-50,32,1.6,1.12,.92], ['tank',-55.4,32,1.34,.92,1.15],
 ['crane',-111,12,-.44,1.0,1.07], ['crane',15,22,.86,1.08,.87],
 ['forklift',-86,17,-.55,1,1.05], ['forklift',-167,20,1.20,1,.95], ['forklift',15,14,.62,1,1.27],
 ['boxTruck',-92,21,1.52,1,1.10], ['boxTruck',20,21,1.31,1,1.07],
 ['pickup',-120,22,1.45,1,.93], ['pickup',-69,27,1.58,1,1], ['pickup',41,16,-1.47,1,1.03],
 ['pallet',-118,14,-.11,1,1], ['pallet',-94,17,.18,1,.95], ['pallet',-176,19,.25,1,1.05],
 ['pallet',-80,25,-.28,1,1], ['pallet',-40,25,0,1,.89], ['pallet',41,24,.25,1,1.03],
 ['lamp',-123,21,0,1,1], ['lamp',-77,19,-.4,1,1], ['lamp',-32,21,-.3,1,1], ['lamp',17,12,0,1,1],
];
for(const [start,count,depth] of [[-247,5,16],[-189,4,22],[-124,5,17],[-73,3,14],[-43,3,19],[-6,4,12],[44,4,12]]){
 for(let i=0;i<count;i++){
  const u=start+i*2.35,v=depth+(i%2)*.28,a=(i%3-1)*.07;
  DUTCH_YARD_LAYOUT.push(['crabPot',u,v,a,1,.87+(i%3)*.10]);
  if(i%3!==0)DUTCH_YARD_LAYOUT.push(['crabPot',u+.05,v,a+.05,1,1.03,1.13]);
 }
}
for(let u=-298;u<91;u+=9){
 DUTCH_YARD_LAYOUT.push(['bollard',u,1.05,0,1,.85+.15*Math.sin(u)]);
 if(u<59||u%2===0)DUTCH_YARD_LAYOUT.push(['tire',u+.4,-.14,0,.93+.07*Math.sin(u),1]);
}

// Build transformed vertices once per placement; registry keys select material only.
const byName=new Map(dutchYardAssets.map(([id,p,f])=>[id,{p,f}]));
export function buildDutchYardProp(g,at,top,[id,u,v,rotation=0,scale=1,tint=1,h=0]){
 const {p,f}=byName.get(id),vertices=[],co=Math.cos(rotation),si=Math.sin(rotation);
 for(let i=0;i<p.length;i+=3){
  const x=p[i]*scale,z=p[i+2];
  vertices.push(at(u+co*x-si*z,v+si*x+co*z,top+p[i+1]+h));
 }
 const colors=dutchYardPalette.map(([r,g,b,rough,emit])=>[
  emit>0?[r,g,b]:[Math.min(1,r*tint),Math.min(1,g*tint),Math.min(1,b*tint)],rough,emit,
 ]);
 for(let i=0;i<f.length;i+=4){
  g.tri(vertices[f[i]],vertices[f[i+1]],vertices[f[i+2]],...colors[f[i+3]]);
 }
}
export function buildDutchYard(g,at,top,authoredYard=false){
 const oldLandside=new Set(['shed','repairShop','tank']);
 for(const prop of DUTCH_YARD_LAYOUT){
  if(authoredYard&&(oldLandside.has(prop[0])||prop[2]>=24&&['pallet','pickup'].includes(prop[0])))continue;
  buildDutchYardProp(g,at,top,prop);
 }
 // Structural timber caps and steel battered piles on the existing concrete
 // sea wall. The apron and the collision edge are not shifted out to match.
 const parapet=[.37,.35,.29],piled=[.21,.23,.195],bolts=[.40,.38,.30];
 for(let u=-302;u<95;u+=6.7){
  const next=Math.min(96,u+6.65),n=u+1.25,outer=-.13;
  g.quad(at(next,outer-.055,top-.46),at(u,outer-.055,top-.46),
   at(u,outer-.055,top-.15),at(next,outer-.055,top-.15),parapet,.9);
  g.quad(at(next,outer-.062,2.25),at(u,outer-.062,2.25),
   at(u,outer-.062,2.52),at(next,outer-.062,2.52),piled,.92);
  g.quad(at(n+.22,-.207,-.05),at(n-.22,-.207,-.05),at(n-.22,outer-.045,top-.55),at(n+.22,outer-.045,top-.55),piled,.92);
  for(const z of [2.41,top-.305])
   g.tube(at(n,outer,z),at(n,outer-.128,z),.061,bolts,5,.85);
 }
 const paint=[.58,.44,.20],shadow=[.206,.220,.211];
 const slab=(u0,u1,v0,v1,y,color)=>g.quad(at(u0,v0,y),at(u0,v1,y),at(u1,v1,y),at(u1,v0,y),color,.93,-3);
 for(let u=-292;u<79;u+=7){
  slab(u,u+3.1,10.45,10.53,top+.015,paint);
  slab(u,u+3.1,23.20,23.29,top+.016,paint);
  if(u%3===0)slab(u,u+.11,10.45,13.8,top+.014,paint);
 }
 // Broken puddles/tire marks in the asphalt rather than continuous dark stripes.
 for(let i=0;i<38;i++){
  const u=-294+i*9.67,v=5.1+Math.abs(Math.sin(i*12.77))*13,h=top+.021;
  const points=[at(u-1.6,v,h),at(u-.9,v+.22,h),at(u+.47,v+.36,h),at(u+1.12,v+.13,h),at(u+1.95,v-.26,h),at(u+.7,v-.32,h),at(u-.61,v-.1,h)];
  for(let j=1;j<points.length-1;j++)g.tri(points[0],points[j],points[j+1],shadow,.95,-3);
 }
}
