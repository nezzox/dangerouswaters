export function createBuoyancy(height=0,pitch=0,roll=0){return {height,pitch,roll,vy:0,vp:0,vr:0};}
const AXES=[['height','vy',12,5,Infinity],['pitch','vp',9,4,.4],['roll','vr',7,3.4,.5]];
export function hullWaveTarget({x,y,heading},design,sample){
 const f=Math.cos(heading),r=Math.sin(heading),span=design.length*.375,halfBeam=design.beam*.395;
 const center=sample(x,y),bow=sample(x+f*span,y+r*span),stern=sample(x-f*span,y-r*span);
 const starboard=sample(x-r*halfBeam,y+f*halfBeam),port=sample(x+r*halfBeam,y-f*halfBeam);
 const averaging=Math.min(.52,Math.max(0,(design.length-24)/72));
 return {height:center+( .5*(bow+stern)-center)*averaging,pitch:Math.atan2(bow-stern,2*span),
  roll:-Math.atan2(starboard-port,2*halfBeam)*.65*(design.roll??1)};
}
// Approximate larger hulls with a slower spring and damped response, not literal mass simulation.
export function stepBuoyancy(body,target,dt,design){
 dt=Math.max(0,Math.min(dt,1.5));const count=Math.ceil(dt/.025);
 const response=1/Math.sqrt(Math.min(2.4,Math.max(.82,(design?.length||24)/24)));
 for(let i=0;i<count;i++){
  const h=dt/count;
  for(const [key,velocity,k,damping,limit] of AXES){
   body[velocity]+=((target[key]-body[key])*k*response*response-body[velocity]*damping*response)*h;
   body[key]+=body[velocity]*h;
   if(Math.abs(body[key])>limit){body[key]=Math.sign(body[key])*limit;body[velocity]=0;}
  }
 }
 return body;
}
