import {geometry} from './geometry.mjs?v=0.18.108';

export function buildMarineLife(){
 const whale=geometry(),flukes=geometry(),otter=geometry();
 const slate=[.10,.13,.145],skin=[.08,.105,.12],edge=[.32,.34,.33];
 // Tapered humpback profile, measured in scene metres.
 const shape=[[-6.4,-.65,.07,.08],[-5.4,-.44,.34,.41],[-3.8,-.14,.68,.70],[-2.1,.12,.87,.96],
  [-.1,.23,1.13,1.21],[1.9,.04,1.18,1.31],[3.55,-.14,.99,1.20],[4.75,-.32,.61,.89],[5.7,-.38,.17,.25],[5.93,-.40,.02,.025]];
 const point=([x,h,r,w],a)=>[x,h+r*Math.cos(a),w*Math.sin(a)];
 for(let i=1;i<shape.length;i++)for(let j=0;j<24;j++){
  const a=j*Math.PI/12,b=(j+1)*Math.PI/12;
  whale.quad(point(shape[i],a),point(shape[i-1],a),point(shape[i-1],b),point(shape[i],b),slate,.31);
 }
 const fin=(g,points,color,depth,axis=1)=>{
  const mid=points[0].map((_,k)=>points.reduce((n,p)=>n+p[k],0)/points.length);
  for(let i=0;i<points.length;i++){
   const a=points[i],b=points[(i+1)%points.length];
   g.tri(a,b,mid.map((v,k)=>v+(k===axis?depth:0)),color,.36);
   g.tri(b,a,mid.map((v,k)=>v-(k===axis?depth:0)),color,.48);
  }
 };
 fin(whale,[[-3.66,.53,0],[-3.05,1.20,0],[-2.64,.83,0],[-1.9,.66,0]],skin,.10,2);
 for(const s of [-1,1]){
  fin(whale,[[2.2,-.38,.88*s],[1.45,-.69,1.26*s],[-.05,-.93,3.6*s],[-.76,-.97,3.95*s],[.02,-.83,2.34*s],[.95,-.51,.94*s]],edge,.09);
  fin(flukes,[[.44,0,0],[.12,0,1.25*s],[-.39,-.05,2.47*s],[-.99,-.10,2.74*s],[-1.18,-.06,1.52*s],[-.96,.02,.60*s],[-.67,.02,0]],skin,.16);
 }
 const fur=[.18,.105,.059],face=[.46,.34,.22],dark=[.055,.043,.032];
 otter.ellipsoid(-.10,-.03,0,.48,.17,.20,fur,.88);
 otter.ellipsoid(.28,.02,0,.23,.155,.155,fur,.85);
 otter.ellipsoid(.49,.097,0,.145,.115,.130,face,.88);
 otter.ellipsoid(.59,.123,0,.068,.062,.087,[.53,.41,.29],.93);
 otter.ellipsoid(.635,.151,0,.029,.024,.033,dark,.45);
 otter.ellipsoid(-.65,-.088,0,.30,.047,.065,fur,.82);
 for(const s of [-1,1]){
  otter.ellipsoid(.405,.15,.101*s,.043,.047,.034,fur,.9);
  otter.ellipsoid(.539,.182,.064*s,.019,.015,.019,dark,.33);
  otter.ellipsoid(.16,.124,.095*s,.078,.049,.053,dark,.82);
  otter.ellipsoid(-.48,.061,.137*s,.118,.052,.077,fur,.86);
 }
 return {whale:whale.array(),flukes:flukes.array(),otter:otter.array()};
}
