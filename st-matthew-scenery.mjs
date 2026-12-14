import {geometry} from './geometry.mjs?v=0.18.130';
import {quayPoint} from './harbor.mjs?v=0.18.130';
import {SERVICE_APRON} from './world.mjs?v=0.18.130';
import {buildDutchYardProp} from './dutch-yard-visual.mjs';

export const MATTHEW_FLOODLIGHTS=[-215,-122,-37,61];
export const matthewApronLamps=quay=>MATTHEW_FLOODLIGHTS.map(u=>{
 const p=quayPoint(u,4.30,quay);
 return [p.x,p.y,quay.deck+10,quay.heading-Math.PI/2];
});
const galv=[.349,.388,.369],paint=[.535,.444,.256],paintDark=[.372,.31,.207],iron=[.210,.246,.235],
 gray=[.398,.394,.337],matte=[.126,.165,.161],teal=[.24,.33,.32],glass=[.196,.29,.302],
 lamp=[1,.72,.28],asphalt=[.197,.205,.194],gravel=[.339,.342,.308],stripes=[.59,.48,.29],steelLocal=[.453,.454,.403];

// A game outstation, not a reconstruction of a real settlement: fewer
// buildings, a single service road, and small fuel, gear and landing yards.
export const MATTHEW_YARD_LAYOUT=[
 ['shed',-202,31,.02,1.04,.89],
 ['repairShop',-92,31,-.015,1.04,.94],
 ['shed',26,31,.03,.74,.83],
 ['tank',-153,31,0,1.0,1.0],
 ['tank',-147.7,31,0,1.0,.92],
 ['pickup',18.5,23,1.55,1,.93],
 ['boxTruck',-103,24,1.5,1,.95],
 ['forklift',-83.5,18,.64,1,.97],
 ['pallet',-118,25,-.14,1,.92],
 ['pallet',-95,24,.08,1,.91],
 ['pallet',-85,24,.08,1,.91],
 ['pallet',29.5,19,.19,1,.87],
 ['pallet',36,22,.20,1,1.03],
 ['pallet',-196,24,0,1,1.01],
];
for(const [u,v] of [[-252,18],[-199,14],[-151,19],[-57,14],[-35,24],[25,15],[47,20]]){
 for(let i=0;i<3;i++){
  const x=u+i*2.35,a=(i-1)*.07;
  MATTHEW_YARD_LAYOUT.push(['crabPot',x,v,a,1,.89+.07*i]);
  if(i===1)MATTHEW_YARD_LAYOUT.push(['crabPot',x+.028,v+.04,a-.06,1,.96,1.12]);
 }
}
for(let u=SERVICE_APRON.start+5;u<SERVICE_APRON.end;u+=9){
 MATTHEW_YARD_LAYOUT.push(['bollard',u,1.05,0,1,.72+.18*Math.cos(u)]);
 if(u>SERVICE_APRON.start+10)MATTHEW_YARD_LAYOUT.push(['tire',u,-.14,0,.94,.95]);
}

function boxes(g,at){
 return (x,z,base,wide,depth,height,color,rough=.82,emit=0)=>{
  const ring=h=>[at(x-wide/2,z-depth/2,h),at(x-wide/2,z+depth/2,h),at(x+wide/2,z+depth/2,h),at(x+wide/2,z-depth/2,h)];
  const low=ring(base),high=ring(base+height);
  g.quad(...high,color,rough,emit);g.quad(low[3],low[2],low[1],low[0],color,rough,emit);
  for(let i=0;i<4;i++){const j=(i+1)%4;g.quad(low[i],low[j],high[j],high[i],color,rough,emit);}
 };
}
export function buildMatthewDetails(g,at,top){
 for(const prop of MATTHEW_YARD_LAYOUT)buildDutchYardProp(g,at,top,prop);
 const box=boxes(g,at);
 const slab=(u0,u1,v0,v1,y,color)=>g.quad(at(u0,v0,y),at(u0,v1,y),at(u1,v1,y),at(u1,v0,y),color,.96,-3);
 // One service lane joins the working yard. Everything stays on the modeled
 // apron; none extends into the shore or changes navigation/collision data.
 for(let u=-301;u<95;u+=12){
  const next=Math.min(95,u+12),shade=(Math.sin(u*.39)+1)*.012, road=asphalt.map(v=>v+shade);
  slab(u,next,34.2,38.85,top+.018,road);
  slab(u,next,38.86,39.82,top+.019,gravel);
  slab(u,Math.min(next,u+4),36.48,36.57,top+.026,stripes);
  if(u%3===0)slab(u+.2,Math.min(next,u+4.4),10.75,10.87,top+.021,stripes);
 }
 for(const center of [-204,-96,25]){
  slab(center-6,center+7,17,26,top+.024,asphalt);
  for(let i=-1;i<=1;i++)slab(center-6,center+6,25.9+i*.23,25.96+i*.23,top+.03,stripes);
 }
 for(let u=-301.2;u<95;u+=5.92){
  const next=Math.min(95.5,u+5.88),edge=-.12,k=top-.29,tone=Math.abs(Math.sin(u))*.049;
  const band=gray.map(v=>v-tone);
  g.quad(at(u,edge,k-.27),at(next,edge,k-.27),at(next,edge,k),at(u,edge,k),band,.95);
  box(u+.46,-.085,.45,.29,.16,top-1.11,galv,.94);
  for(const z of [1.71,top-.69])g.tube(at(u+.43,-.14,z),at(u+.43,-.21,z),.055,iron,5,.80);
 }
 // Maintained diesel cage: bibs, pipes, vents, wheel stops and perimeter mesh.
 for(const x of [-157.4,-142.7]){
  box(x,30.7,top,.26,6.80,.26,gray,.94);
  for(const z of [27.5,31,34.0]){
   g.tube(at(x,z,top),at(x,z,top+2.01),.059,galv,6,.83);
   box(x,z,top+1.93,.16,.16,.10,iron,.76);
  }
  for(const h of [.46,1.05,1.72])g.tube(at(x,27.5,top+h),at(x,34,top+h),.030,galv,6,.9);
  for(let z=27.55;z<33.7;z+=.44){
   g.tube(at(x,z,top+.32),at(x,z+.30,top+1.72),.012,galv,4,.9);
   g.tube(at(x,z+.30,top+.32),at(x,z,top+1.72),.012,galv,4,.9);
  }
 }
 for(const x of [-149,-153]){
  box(x,25.72,top,.84,.42,.23,gray,.88);
  box(x,25.72,top+.22,.50,.31,1.07,teal,.68);
  box(x,25.54,top+.84,.32,.052,.25,matte,.73);
  box(x,25.505,top+.9,.18,.019,.095,[.64,.58,.36],.69);
  g.tube(at(x+.23,25.83,top+.52),at(x+.37,26.36,top+1.53),.025,iron,7,.77);
 }
 // The exact four renderer light locations are kept; fixture boxes support
 // physical amber lenses, not unanchored orange points.
 for(const u of MATTHEW_FLOODLIGHTS){
  const y=top+10,pole=5.63;
  box(u,pole,top,.74,.72,.16,gray,.95);
  g.tube(at(u,pole,top+.13),at(u,pole,y+.24),.135,galv,8,.78);
  g.tube(at(u,pole,y+.22),at(u,4.30,y+.24),.064,galv,8,.76);
  box(u,4.3,y+.02,.78,.55,.31,iron,.74);
  box(u,4.3,y-.041,.57,.45,.062,lamp,.37,1.06);
 }
 for(const u of [-272,-163,-70,-12,56]){
  for(const v of [3.38,4.14]){
   box(u,v,top,.34,.3,.11,gray);
   g.tube(at(u,v,top+.075),at(u,v,top+.93),.076,paint,8,.78);
   g.tube(at(u,v,top+.91),at(u,v,top+.97),.077,iron,8,.69);
  }
  g.tube(at(u,3.38,top+.56),at(u,4.14,top+.56),.031,galv,7,.80);
 }
}
export function buildMatthewCraneBase(g,at,top){
 const box=boxes(g,at);
 box(0,0,top,4.7,4.85,.49,gray);
 box(0,0,top+.49,3.86,3.98,.25,iron);
 // Compact maintenance pedestal differs from the Dutch Harbor rail cranes.
 const y=top+.6;
 for(const x of [-1.4,1.4])for(const z of [-1.45,1.45]){
  box(x,z,y,.78,.78,.21,paintDark);
  g.tube(at(x,z,y+.17),at(x*.39,z*.39,21.82),.19,iron,6,.81);
  for(const ox of [-.26,.26])for(const oz of [-.26,.26])
   g.tube(at(x+ox,z+oz,y+.18),at(x+ox,z+oz,y+.28),.057,galv,7,.8);
 }
 for(let h=y+.27;h<20.6;h+=3.21){
  const n=1.42-.83*(h-y)/(21.82-y),n2=Math.max(.56,n-.18);
  for(const x of [-1,1]){
   g.tube(at(n*x,-n,h),at(n2*x,n2,h+3.16),.083,paintDark,5,.77);
   g.tube(at(-n,n*x,h),at(n2,n2*x,h+3.16),.080,paintDark,5,.77);
   g.tube(at(n*x,-n,h),at(n*x,n,h),.106,iron,6,.79);
   g.tube(at(-n,n*x,h),at(n,n*x,h),.105,iron,6,.79);
  }
 }
 for(const x of [-.3,.3])g.tube(at(x,1.49,y),at(x,.91,22.35),.034,galv,6,.78);
 for(let h=y+.22;h<22.35;h+=.37){
  const z=1.49-.55*(h-y)/(22.35-y);
  g.tube(at(-.30,z,h),at(.30,z,h),.032,steelLocal,6,.8);
 }
 box(0,0,21.86,3.28,3.1,.22,iron);
 box(0,0,22.06,2.4,2.26,1.2,teal,.76);
 g.tube(at(0,0,23.2),at(0,0,24),1.07,iron,14,.67);
 for(const side of [-1,1]){
  g.tube(at(-1.55,1.5*side,22.99),at(1.55,1.5*side,22.99),.042,paint,6,.78);
  for(const u of [-1.55,0,1.55])g.tube(at(u,1.5*side,22.06),at(u,1.5*side,22.99),.044,iron,6,.8);
  box(side*1.1,-1.56,21.88,.42,.22,.20,iron,.8);
  box(side*1.1,-1.675,21.92,.34,.032,.13,lamp,.38,.72);
 }
}
export function buildMatthewCraneHead(){
 const g=geometry(),b=g.box;
 b(-.53,.145,0,2.75,.34,2.47,iron,.77);
 b(-1.42,.73,-.28,1.03,.82,1.80,teal,.76);
 b(-1.96,.79,-.29,.35,.92,1.91,paintDark,.81);
 b(-1.34,.77,-1.21,.89,.53,.057,iron,.78);
 for(let i=0;i<6;i++)b(-1.72+i*.134,.77,-1.258,.037,.43,.031,galv,.79);
 g.tube([-.34,1.03,-.73],[-.34,1.03,.55],.261,iron,13,.75);
 for(const z of [-.47,.40])g.tube([-.34,1.03,z],[-.34,1.03,z+.077],.317,galv,13,.73);
 b(.18,.58,.87,1.01,.70,.79,teal,.70);
 b(.18,1.16,.87,.99,.47,.77,iron,.67);
 b(.684,1.16,.87,.021,.43,.69,glass,.137);
 b(.18,1.15,1.27,.91,.39,.036,glass,.137);
 for(const x of [-.27,.16,.64])b(x,1.15,1.297,.036,.43,.031,galv,.74);
 b(.19,1.46,.86,1.11,.16,.87,paintDark,.75);
 b(.75,1.49,1.11,.21,.17,.22,iron,.79);
 b(.861,1.494,1.11,.021,.11,.15,lamp,.49,.93);
 for(const z of [-1.19,1.19]){
  g.tube([-.96,.96,z],[.68,.96,z],.034,paint,6,.80);
  for(const x of [-.96,-.24,.68])g.tube([x,.32,z],[x,.96,z],.033,iron,6,.81);
 }
 return g.array();
}
export function buildMatthewBoom(){
 const g=geometry();
 // Existing 24 m pivot and 25.1 m sheave are retained; only the static
 // jib surface changes while the renderer swings it over the original load.
 const point=(x,top,side)=>{const a=x/3;return [x,.30+.8*a+top*(.61*(1-a)+.086),side*(.42*(1-a)+.159)];};
 for(const top of [-1,1])for(const side of [-1,1])
  g.tube(point(0,top,side),point(3,top,side),.085,paint,6,.77);
 for(let i=0;i<7;i++){
  const x=i*3/7,next=(i+1)*3/7;
  for(const side of [-1,1]){
   g.tube(point(x,i%2?1:-1,side),point(next,i%2?-1:1,side),.050,paintDark,6,.78);
   g.tube(point(x,-1,side),point(x,1,side),.045,iron,5,.76);
  }
  g.tube(point(x,1,-1),point(x,1,1),.044,galv,6,.77);
 }
 for(const z of [-.27,.27]){
  g.tube([.028,-.47,z],[1.10,.22,z],.103,iron,10,.77);
  g.tube([1.04,.19,z],[1.61,.45,z*.84],.046,galv,8,.76);
 }
 g.tube([.06,1.02,0],[2.98,1.23,0],.024,matte,6,.91);
 g.tube([3,1.1,-.221],[3,1.1,.221],.165,iron,12,.76);
 g.tube([3,1.1,-.243],[3,1.1,.243],.095,galv,12,.75);
 g.box(2.94,1.266,.0,.096,.091,.368,paint,.80);
 return g.array();
}
