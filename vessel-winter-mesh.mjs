import {geometry} from './geometry.mjs?v=0.18.130';
import {deckSign} from './vessel-profile.mjs?v=0.18.130';
import {hullWidthAt} from './fenders.mjs?v=0.18.130';

const clamp=(n,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n));
export function winterDepositLevels(weather,ice){
 const amount=clamp(Number.isFinite(ice)?ice:0),fall=clamp(Number.isFinite(weather.snow)?weather.snow:0);
 const freeze=clamp(-((Number.isFinite(weather.temperature)?weather.temperature:5)+.2)/3.8);
 const snow=Math.max(fall*.9,amount*.65)*freeze;
 return {snow:Number(snow>.09)+Number(snow>.32)+Number(snow>.58),ice:Number(amount>.10)+Number(amount>.32)+Number(amount>.57)};
}

// Index the actual visual mesh from above, not a fictional flat roof. Probe
// the footprint of each drift so it never floats over an edge or a window.
function surfaceSampler(data){
 const cells=new Map(),cell=(x,z)=>Math.floor(x)+','+Math.floor(z);
 for(let i=0;i<data.length;i+=33){
  const [x,y,z]=data.subarray(i,i+3),[a,b,c]=data.subarray(i+11,i+14),[j,k,l]=data.subarray(i+22,i+25);
  if(Math.max(y,b,k)<1.70||data[i+9]<.15)continue;
  const dx=a-x,dz=c-z,ex=j-x,ez=l-z,det=dx*ez-ex*dz;
  if(Math.abs(det)<.000003)continue;
  const t={x,y,z,dx,dz,ex,ez,dy:b-y,ey:k-y,inv:1/det};
  for(let ix=Math.floor(Math.min(x,a,j));ix<=Math.floor(Math.max(x,a,j));ix++)for(let iz=Math.floor(Math.min(z,c,l));iz<=Math.floor(Math.max(z,c,l));iz++){
   const key=cell(ix,iz),bucket=cells.get(key);
   if(bucket)bucket.push(t);else cells.set(key,[t]);
  }
 }
 return (x,z)=>{
  let top=-Infinity;
  for(const t of cells.get(cell(x,z))??[]){
   const px=x-t.x,pz=z-t.z,s=(px*t.ez-pz*t.ex)*t.inv,u=(t.dx*pz-t.dz*px)*t.inv;
   if(s>=-1e-5&&u>=-1e-5&&s+u<=1.00001)top=Math.max(top,t.y+t.dy*s+t.ey*u);
  }
  return top;
 };
}
function drift(g,x,y,z,rx,rz,rise,angle,rand,ice=false){
 const n=ice?10:14,c=Math.cos(angle),s=Math.sin(angle),start=g.data.length;
 const p0=rand()*6.28,p1=rand()*6.28;
 const shape=Array.from({length:n},(_,i)=>1+Math.sin(i/n*12.566+p0)*.16+Math.sin(i/n*18.85+p1)*.08+(rand()-.5)*.11);
 const point=(i,r,h)=>{const a=i/n*2*Math.PI,dx=Math.cos(a)*rx*r*shape[i%n],dz=Math.sin(a)*rz*r*shape[i%n];return [x+dx*c-dz*s,y+h,z+dx*s+dz*c];};
 const color=ice?[.65,.78,.85]:[.86,.89,.90],rough=ice?.34:.95;
 const shade=d=>color.map(v=>v*d);
 for(let i=0;i<n;i++){
  const a=point(i,1,-.027),b=point(i+1,1,-.027),c=point(i+1,.77,rise*.46),d=point(i,.77,rise*.46),e=point(i,.42,rise*.88),f=point(i+1,.42,rise*.88);
  g.quad(b,a,d,c,shade(.87+rand()*.035),rough);
  g.quad(c,d,e,f,shade(.93+rand()*.03),rough);
  g.tri(f,e,[x+rx*.065,y+rise,z-rz*.075],shade(.96+rand()*.025),rough);
 }
 // Continuous surface normals across the strips; curvature isn't a hard
 // step between polygon rings. The packed base darkens where it meets steel.
 for(let i=start;i<g.data.length;i+=11){
  const wx=g.data[i]-x,wz=g.data[i+2]-z,px=(wx*c+wz*s)/rx,pz=(-wx*s+wz*c)/rz;
  const dx=1.6*rise*px/rx,dz=1.6*rise*pz/rz,len=Math.hypot(dx,1,dz);
  g.data[i+3]=(dx*c-dz*s)/len;g.data[i+4]=1/len;g.data[i+5]=(dx*s+dz*c)/len;
 }
}
function icicle(g,x,y,z,side,reach,rad,rand){
 const color=[.62,.76,.83],tip=[x+(.5-rand())*.054,y-reach,z+side*.029];
 const ring=(i,r,h)=>[x+Math.cos(i*Math.PI/3)*r,y+h,z+Math.sin(i*Math.PI/3)*r];
 for(let i=0;i<6;i++){
  const a=ring(i,rad,.013),b=ring(i+1,rad,.013),c=ring(i+1,rad*.58,-reach*.39),d=ring(i,rad*.58,-reach*.39);
  const frost=.8+rand()*.18;
  g.quad(a,b,c,d,color.map(v=>v*frost),.3);
  g.tri(d,c,tip,color.map(v=>v*frost),.26);
 }
}
export function buildVesselWinterMesh(data,design){
 const at=surfaceSampler(data),snow=[geometry(),geometry(),geometry()],ice=[geometry(),geometry(),geometry()];
 let seed=396811;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let u=-11.7;u<11.8;u+=.69)for(let v=-3.52;v<3.6;v+=.56){
  const x=u+(rand()-.5)*.49,z=v+(rand()-.5)*.37,y=at(x,z),roof=y>3.52&&y<8.9,deck=y>1.67&&y<2.10;
  if(!roof&&!deck)continue;
  // Open working areas and hatch stay mostly clear. Let the wind bank it
  // on the cabin, at the stern and in the narrow margins along the rails.
  const edge=hullWidthAt(x*deckSign(design),design)-Math.abs(z);
  if(!roof&&(edge>.84&&x>-10.95||edge<.13||rand()<.49))continue;
  const rx=(roof?.44:.37)+rand()*.43,rz=(roof?.29:.18)+rand()*.30;
  if([[rx*.84,0],[-rx*.84,0],[0,rz*.84],[0,-rz*.84]].some(([dx,dz])=>Math.abs(at(x+dx,z+dz)-y)>.058))continue;
  const rank=roof?(rand()<.62?0:1):(rand()<.32?1:2);
  const rise=(roof?.055:.035)+Math.pow(rand(),1.35)*(roof?.22:.11);
  drift(snow[rank],x,y,z,rx,rz,rise,(rand()-.5)*.45,rand);
 }
 // Probe the caprail for each actual hull, including curved bow sections.
 // Consecutive uneven deposits around the steel read as frozen spray, not paint.
 for(const side of [-1,1])for(let u=-11.72;u<11.75;u+=.23+rand()*.22){
  const x=u+(rand()-.5)*.08,width=hullWidthAt(x*deckSign(design),design);
  let y=-Infinity,z=0;
  for(let inset=-.13;inset<.78;inset+=.038){
   const testZ=side*(width-inset);if(side*testZ<.30)continue;
   const h=at(x,testZ);
   if(h>y&&h>2.42&&h<3.68){z=testZ;y=h;}
  }
  if(!Number.isFinite(y))continue;
  const rank=Math.min(2,Math.floor(rand()*3)),rx=.12+rand()*.16,rz=.048+rand()*.047,rise=.043+rand()*.09;
  drift(ice[rank],x,y,z,rx,rz,rise,(rand()-.5)*.31,rand,true);
  if(rand()<.62)icicle(ice[rank],x,y-.025,z+side*.026,side,.10+Math.pow(rand(),1.7)*.30,.025+rand()*.030,rand);
  if(rank>0&&rand()<.29)icicle(ice[rank],x+.105,y-.022,z+side*.035,side,.075+rand()*.10,.027,rand);
 }
 return {snow:snow.map(g=>g.array()),ice:ice.map(g=>g.array())};
}
