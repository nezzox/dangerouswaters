import {geometry} from './geometry.mjs?v=0.18.132';

const ship=[.16,.22,.27],steel=[.38,.43,.44],dark=[.088,.13,.16],waterline=[.45,.14,.10],ivory=[.68,.69,.66],crane=[.85,.57,.17],yellow=[.88,.70,.34],glass=[.085,.25,.32];
const normalizedSide=n=>n<0?-1:1;
export function auctionHull(length=158,beam=29,openSide=1){
 const g=geometry(),side=normalizedSide(openSide);
 const middle=beam*.5,deck=6,base=-2.2;
 const stations=[[-.50,.79],[-.47,.94],[-.36,1],[-.26,1],[.22,1],[.33,.95],[.42,.65],[.49,.18],[.50,.055]];
 for(let i=1;i<stations.length;i++){
  const [aa,az]=stations[i-1],[bb,bz]=stations[i],a=aa*length,b=bb*length,c=az*middle,d=bz*middle;
  for(const s of [-1,1]){
   const quad=(p,q,r,t,col)=>s===1?g.quad(p,q,r,t,col):g.quad(t,r,q,p,col);
   quad([a,base,s*c*.8],[b,base,s*d*.8],[b,.8,s*d],[a,.8,s*c],waterline);
   quad([a,.8,s*c],[b,.8,s*d],[b,deck,s*d],[a,deck,s*c],ship);
  }
  g.quad([a,deck,c],[b,deck,d],[b,deck,-d],[a,deck,-c],steel);
 }
 for(const [x,w] of [stations[0],stations.at(-1)])g.box(x*length,1.9,0,.25,8.2,beam*w,ship);
 // An unbroken working deck on the approach side. Fender stacks stop at deck
 // edge and no protruding arm crosses the player's approach lane.
 for(let i=-5;i<=5;i++){
  const x=i*length*.045;
  g.box(x,3.98,side*(middle-.05),2.6,.38,.38,yellow);
  g.roundedBox(x,2.2,side*(middle-.02),2.2,3.8,.47,.12,dark);
  g.box(x,deck+.11,side*(middle-1.42),.30,.26,.45,steel);
 }
 for(const z of [-side*middle,side*middle]){
  for(let i=0;i<18;i++){
   const x=(i/17-.5)*length*.84;
   if(z*side>0&&Math.abs(x)<length*.32)continue;
   g.tube([x,deck,z*.97],[x,deck+1.25,z*.97],.065,ivory,8);
  }
  for(const h of [.49,1.15])if(z*side<0)g.tube([-length*.42,deck+h,z*.96],[length*.40,deck+h,z*.96],.052,steel,8);
 }
 const bay=[-length*.21,length*.21];
 for(const x of bay){
  for(const s of [-1,1])g.box(x,deck+5,s*(middle-3),1.25,10,1.25,crane);
  g.box(x,deck+10.2,0,1.45,1.02,beam-4,crane);
  g.box(x,deck+10.12,side*(middle-3.1),1.6,.72,2.0,dark);
  g.tube([x,deck+9.65,side*(middle-3.1)],[x,deck+6.6,side*(middle-3.1)],.057,steel,8);
  g.box(x,deck+6.62,side*(middle-3.1),.29,.35,.27,crane);
 }
 g.box(0,deck+2.55,-side*(middle-5),length*.58,5.1,9.3,ivory);
 g.box(0,deck+4.3,-side*(middle-1.23),length*.49,.88,1.02,glass);
 for(const x of [-.22,-.13,-.04,.05,.14,.23].map(n=>n*length)){
  g.box(x,deck+2.65,-side*(middle-9.78),6.1,4.0,.38,ship);
  g.box(x,deck+.24,-side*(middle-9.43),6.6,.48,.75,yellow);
  g.box(x,deck+5.25,-side*(middle-8.6),2.1,.38,1.3,steel);
  g.box(x,deck+5.47,-side*(middle-8.6),.42,.16,.28,[.97,.85,.58],.25,1.8);
 }
 // Elevated wheelhouse, windows, exhaust, radomes and deck stores.
 const bridge=-length*.355;
 for(let tier=0;tier<3;tier++){
  const y=deck+2.1+tier*3.82,width=beam*(.78-tier*.13),depth=length*(.19-tier*.029);
  g.box(bridge-1.4*tier,y,0,depth,3.8,width,ivory);
  for(const z of [-width*.505,width*.505])g.box(bridge-1.4*tier,y+.67,z,depth*.75,.67,.085,glass);
  g.box(bridge-1.4*tier+depth*.503,y+.65,0,.087,.76,width*.87,glass);
 }
 for(const z of [-beam*.21,beam*.21]){
  g.box(bridge-6,deck+13,z,3.35,6.3,2.81,ship);
  g.box(bridge-6,deck+16.04,z,3.5,.4,2.98,waterline);
  g.ellipsoid(bridge+.5,deck+12.6,z,.91,.60,.91,ivory);
 }
 g.tube([bridge,deck+11.7,0],[bridge,deck+22,0],.22,steel,12);
 g.tube([bridge,deck+20,-3],[bridge,deck+20,3],.105,steel,10);
 for(const z of [-2.7,2.7])g.box(bridge,deck+20.1,z,.39,.39,.33,[.92,.74,.36],.30,1.6);
 for(let i=0;i<16;i++){
  const x=length*.30+i%4*2.7,z=(i/4|0)*2.1-middle*.60;
  g.box(x,deck+.56,z,2.35,1.12,1.73,i%3===0?yellow:dark);
  g.box(x,deck+1.16,z,2.24,.15,1.65,steel);
 }
 g.box(length*.34,deck+2.16,-side*middle*.50,11.8,4.32,5.9,ivory);
 g.box(length*.34,deck+4.35,-side*middle*.50,12.2,.43,6.1,waterline);
 return g.array();
}
