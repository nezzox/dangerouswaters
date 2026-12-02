// Directional Gerstner-style swell, evaluated as a height field by inverting horizontal displacement.
// CPU buoyancy and GPU water share the same coefficients and iteration count.
export const SWELL=[
 [.095,.061,.55,.2],[-.047,.11,.28,1.7],[.16,.09,.22,3.1],
 [.23,.14,.12,.8],[.31,.19,.08,2.5],[.39,.07,.045,4.2],
 [.49,.22,.03,5.6],[.61,.32,.02,1.3]
].map(([kx,kz,w,phase])=>({kx,kz,w,phase,k:Math.hypot(kx,kz),omega:Math.sqrt(9.81*Math.hypot(kx,kz))}));
// Significant wave height Hm0 = 4 * RMS surface elevation.
const ENERGY=SWELL.reduce((sum,s)=>sum+s.w*s.w,0);
const METERS_PER_WAVE_HEIGHT=1/(4*Math.sqrt(ENERGY/2));
export const seaAmplitude=waves=>Math.max(0,waves)*METERS_PER_WAVE_HEIGHT;
const STORM_PERIOD=11.8;
const STORM_SHORT_RATE=.28;
const BASE_DIRECTION=Math.atan2(SWELL[0].kz,SWELL[0].kx);
export function seaSettings(weather={}){
 const angle=d=>Number.isFinite(d)?d*Math.PI/180+Math.PI/2-BASE_DIRECTION:0;
 const wind=angle(weather.windDirection),swell=Number.isFinite(weather.waveDirection)?angle(weather.waveDirection):wind;
 const storm=weather.stormSwell||0,base=2*Math.PI/SWELL[0].omega,period=Number.isFinite(weather.wavePeriod)?weather.wavePeriod:base;
 const waves=period+(Math.max(STORM_PERIOD,period)-period)*storm;
 return [wind,swell,Math.max(.3,Math.min(2,base/waves)),storm];
}
const STORM_WEIGHTS=[.74,.23,.09,.055,.034,.020,.013,.007];
let spectrumKey='',spectrumCache=SWELL;
export function directionalSpectrum(weather={}){
 const [wind,swell,period,storm]=seaSettings(weather),key=[wind,swell,period,storm,...(weather.wavePhases||[])].join('/');
 if(key===spectrumKey)return spectrumCache;
 spectrumKey=key;
 const weights=SWELL.map((s,i)=>s.w+(STORM_WEIGHTS[i]-s.w)*storm);
 const gain=storm?Math.sqrt(ENERGY/weights.reduce((e,w)=>e+w*w,0)):1;
 return spectrumCache=SWELL.map((s,i)=>{
  const a=i<2?swell:wind,c=Math.cos(a),n=Math.sin(a),rate=i<2?period:1-STORM_SHORT_RATE*storm,scale=rate*rate;
  return {...s,w:weights[i]*gain,phase:s.phase+(weather.wavePhases?.[i]||0),kx:(s.kx*c-s.kz*n)*scale,kz:(s.kx*n+s.kz*c)*scale,k:s.k*scale,omega:s.omega*rate};
 });
}
function seaSample(x,z,time,waves,weather,gradient){
 const spectrum=directionalSpectrum(weather),chop=.55*waves/(waves+1.5),amplitude=seaAmplitude(waves);
 let u=x,v=z;
 for(let i=0;i<3;i++){
  let dx=0,dz=0;
  for(const s of spectrum){
   const c=Math.cos(u*s.kx+v*s.kz-time*s.omega+s.phase)*chop*s.w/s.k;
   dx+=s.kx/s.k*c;dz+=s.kz/s.k*c;
  }
  u=x-dx;v=z-dz;
 }
 let height=0,gx=0,gz=0,jx=1,jz=1,jxz=0;
 for(const s of spectrum){
  const phase=u*s.kx+v*s.kz-time*s.omega+s.phase,sn=Math.sin(phase),a=amplitude*s.w;
  height+=a*sn;
  if(gradient){
   const cs=Math.cos(phase),c=chop*s.w*sn,dx=s.kx/s.k,dz=s.kz/s.k;
   gx+=a*s.kx*cs;gz+=a*s.kz*cs;jx-=c*dx*dx;jz-=c*dz*dz;jxz-=c*dx*dz;
  }
 }
 if(!gradient)return height;
 const det=Math.max(.15,jx*jz-jxz*jxz);
 return {height,slopeX:(jz*gx-jxz*gz)/det,slopeZ:(jx*gz-jxz*gx)/det,compression:1-det};
}
export const seaField=(x,z,time,waves,weather)=>seaSample(x,z,time,waves,weather,true);
export const seaHeight=(x,z,time,waves,weather)=>seaSample(x,z,time,waves,weather,false);
const f=n=>Number(n).toFixed(9);
export const seaHeightGLSL=`uniform float uWavePhase[8];uniform float uSwellWeight[8];
const vec4 swell[8]=vec4[8](${SWELL.map(s=>`vec4(${f(s.kx)},${f(s.kz)},${f(s.w)},${f(s.phase)})`).join(',')});
vec2 waveVector(int i){float a=i<2?uSea.y:uSea.x;vec2 k=swell[i].xy;float rate=i<2?uSea.z:1.-${f(STORM_SHORT_RATE)}*uSea.w;return vec2(k.x*cos(a)-k.y*sin(a),k.x*sin(a)+k.y*cos(a))*rate*rate;}
float waveAmplitude(){return max(0.,uWeather.x)*${f(METERS_PER_WAVE_HEIGHT)};}
vec2 swellBase(vec2 p){vec2 u=p;float chop=.55*uWeather.x/(uWeather.x+1.5);for(int iteration=0;iteration<3;iteration++){vec2 offset=vec2(0.);for(int i=0;i<8;i++){vec4 s=swell[i];vec2 kv=waveVector(i);float k=length(kv),phase=dot(u,kv)-uTime*sqrt(9.81*k)+s.w+uWavePhase[i];offset+=kv/k*cos(phase)*chop*uSwellWeight[i]/k;}u=p-offset;}return u;}
vec4 seaField(vec2 p){vec2 u=swellBase(p),g=vec2(0.);vec3 j=vec3(1.,1.,0.);float h=0.,chop=.55*uWeather.x/(uWeather.x+1.5),amplitude=waveAmplitude();for(int i=0;i<8;i++){vec4 s=swell[i];vec2 kv=waveVector(i);float k=length(kv),phase=dot(u,kv)-uTime*sqrt(9.81*k)+s.w+uWavePhase[i],sn=sin(phase),cs=cos(phase);vec2 d=kv/k;float weight=uSwellWeight[i];h+=amplitude*weight*sn;g+=amplitude*weight*kv*cs;j-=chop*weight*sn*vec3(d.x*d.x,d.y*d.y,d.x*d.y);}float det=max(.15,j.x*j.y-j.z*j.z);return vec4(h,(j.y*g.x-j.z*g.y)/det,(j.x*g.y-j.z*g.x)/det,1.-det);}
float oceanHeight(vec2 p){vec2 u=swellBase(p);float h=0.;for(int i=0;i<8;i++){vec4 s=swell[i];h+=uSwellWeight[i]*sin(dot(u,waveVector(i))-uTime*sqrt(9.81*length(waveVector(i)))+s.w+uWavePhase[i]);}return waveAmplitude()*h;}`;
