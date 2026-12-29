import {hullWaterGLSL} from './deck-water.mjs?v=0.18.132';
import {seaHeightGLSL} from './sea-spectrum.mjs?v=0.18.132';
import {DUTCH_QUAY} from './world.mjs?v=0.18.132';
// Shared atmosphere and ocean functions keep lighting and reflections consistent.
export const common=`
precision highp float;precision highp int;
uniform vec4 uRemoteLights[8];
uniform vec4 uQuayLights[6];uniform float uSeaFog;uniform vec2 uContact;
uniform float uDeckSign;uniform vec4 uLocalLights[10];uniform float uWorkRoll;uniform vec3 uCraneColor;
uniform float uReflectionPass;uniform float uGraphicQuality;uniform float uPlanarHeight;uniform vec4 uReflectionPlane;uniform float uKind;uniform float uDaylight;uniform float uLights;uniform vec4 uLampUpgrade;uniform vec3 uRelativeEye;uniform mat4 uMVP;uniform mat4 uShadowMVP;uniform float uHullY;uniform vec4 uWake[48];uniform vec4 uWakeInfo[48];uniform int uWakeCount;uniform float uWakeTime;
uniform vec4 uAtmosphere;
uniform float uBowWash;uniform float uDetailTime;uniform vec4 uSea;uniform float uTime;uniform vec4 uWeather;uniform vec4 uBoat;uniform vec3 uEye;uniform mat4 uVP;uniform mat4 uLightVP;
float hash(vec2 p){uvec2 i=uvec2(ivec2(p));uint h=i.x*1597334677u^i.y*3812015801u;h=(h^(h>>16))*2246822519u;return float(h^(h>>13))/4294967295.;}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float f=0.,a=.5;for(int i=0;i<4;i++){f+=a*noise(p);p=mat2(.8,-.6,.6,.8)*p*2.03+17.3;a*=.5;}return f;}

vec4 wakeAt(vec2 p){vec4 result=vec4(0.);for(int i=0;i<48;i++){if(i>=uWakeCount)break;float age=uWakeTime-uWakeInfo[i].w;if(age<0.||age>35.)continue;vec2 d=p-uWake[i].xy,f=uWakeInfo[i].xy,r=vec2(-f.y,f.x);float along=dot(d,f),side=dot(d,r),energy=uWakeInfo[i].z;if(abs(along)>20.+age||abs(side)>5.+age*energy*.4)continue;float q=abs(side)-(2.+age*energy*.34),fade=exp(-age*.10)*energy/7.;float ring=exp(-q*q/(.2+age*.035))*exp(-along*along/pow(6.+age*.3,2.));float churn=exp(-dot(d,d)/(8.+age*1.5));result.x=max(result.x,(ring*.32+churn*.18)*fade);float phase=q*2.1-age*1.4;result.yz+=r*sign(side)*(-sin(phase))*ring*fade*.07;result.w+=cos(phase)*ring*fade*.028;}result.x*=smoothstep(.25,.7,fbm(p*1.7+vec2(uDetailTime*.08,0.)));result.w=clamp(result.w,-.07,.07);return result;}
${hullWaterGLSL}
vec3 boatAxes(vec3 v){vec3 a=mat3(uHullInverse)*v;a.x*=uDeckSign;return a;}
vec3 shipLocal(vec3 p){return boatAxes(p-uHullOrigin);}
vec3 lamps(vec3 p,vec3 n,vec3 view,bool volume,bool water){
 if(uLights<.5||dot(p,p)>19600.*uLampUpgrade.z*uLampUpgrade.z)return vec3(0.);
 vec3 sum=vec3(0.);
 for(int i=0;i<5;i++){
  vec4 light=uLocalLights[i*2],aim=uLocalLights[i*2+1];if(light.w<=0.)break;
  // Bloom, water and solid lighting all use the same mounted lens and axis.
  vec3 delta=p-light.xyz;float dist=length(delta);vec3 toPoint=delta/max(.01,dist);
  float cone=aim.w-uLampUpgrade.w,beam=smoothstep(cone,min(.999,cone+.10),dot(toPoint,aim.xyz));
  if(beam<.001)continue;
  float range=volume?mix(1.,uLampUpgrade.z,.38):uLampUpgrade.z;
  float power=light.w*(volume?sqrt(uLampUpgrade.y):uLampUpgrade.y);
  float energy=power*beam/(1.+dist*dist*.055/(range*range));
  vec3 warm=vec3(1.,.67,.36);
  if(volume)sum+=warm*energy;
  else{
   float diffuse=max(0.,dot(n,-toPoint)),spec=pow(max(0.,dot(n,normalize(view-toPoint))),water?72.:24.);
   sum+=warm*energy*(water?spec*.43+diffuse*.006:diffuse*.48+spec*.20);
  }
 }
 return sum;
}
vec3 directLamps(vec3 p,vec3 n,vec3 view,float wetPavement){
 vec3 lighting=lamps(shipLocal(p),normalize(boatAxes(n)),normalize(boatAxes(view)),false,false)*(1.-uDaylight*.93);
 float night=1.-smoothstep(.08,.72,uDaylight);
 if(uQuayLights[0].z>0.&&night>.001)for(int i=0;i<6;i++){
  vec4 lamp=uQuayLights[i];if(lamp.z==0.)break;
  vec3 d=vec3(lamp.x,lamp.z,lamp.y)-p;float d2=dot(d,d);
  if(d2>3600.||d.y<-.3)continue;
  vec3 l=d*inversesqrt(max(d2,.01));
  vec2 sea=vec2(cos(lamp.w),sin(lamp.w));
  float aim=smoothstep(.22,.85,l.y+dot(-l.xz,sea)*.47);
  float energy=aim/(1.+d2*.029)*night;
  float spec=pow(max(0.,dot(n,normalize(view+l))),30.);
  lighting+=vec3(1.,.63,.32)*energy*(5.8*max(0.,dot(n,l))+8.5*spec);
  if(wetPavement>.001){
   // The reflected direction draws a broken, stretched highlight instead of painting a glow on the ground.
   float mirror=max(0.,dot(reflect(-l,n),view));
   lighting+=vec3(1.,.63,.32)*energy*wetPavement*(15.*pow(mirror,35.)+4.*pow(mirror,11.));
  }
 }
 return lighting;
}
vec3 directLamps(vec3 p,vec3 n,vec3 view){return directLamps(p,n,view,0.);}
vec3 waterLamps(vec3 p,vec3 n,vec3 view){return lamps(shipLocal(p),normalize(boatAxes(n)),normalize(boatAxes(view)),false,true)*(1.-uDaylight*.995);}
vec3 remoteBeams(vec3 p){
 float night=max(1.-smoothstep(.08,.65,uDaylight),uSeaFog*.35);
 if(night<=0.)return vec3(0.);
 vec3 viewRay=p-uEye;
 float energy=0.;
 for(int i=0;i<4;i++){
  vec4 lamp=uRemoteLights[i*2];if(lamp.w==0.)continue;
  vec4 beam=uRemoteLights[i*2+1];
  vec3 axis=normalize(beam.xyz),offset=uEye-lamp.xyz;
  // Closest approach of the visible camera ray to the finite beam axis.
  vec3 across=viewRay-axis*dot(viewRay,axis);
  vec3 originAcross=offset-axis*dot(offset,axis);
  float t=clamp(-dot(originAcross,across)/max(.001,dot(across,across)),0.,1.);
  vec3 samplePoint=offset+viewRay*t;
  float along=dot(samplePoint,axis);
  float radius=.28+max(0.,along)*(.20+.096*(beam.w-1.));
  float profile=1.-smoothstep(0.,radius,length(samplePoint-axis*along));
  float fade=smoothstep(0.,1.8,along)*(1.-smoothstep(15.*beam.w,46.*beam.w,along));
  energy+=profile*fade*lamp.w;
 }
 return vec3(1.,.85,.65)*energy*night*(.009+uWeather.y*.055+uWeather.z*.012);
}
vec3 quayLighting(vec3 p){
 float night=1.-smoothstep(.12,.72,uDaylight);
 if(uQuayLights[0].z==0.||night<=.001)return vec3(0.);
 vec3 ray=p-uEye;
 float rayLength=max(1.,length(ray)),amount=0.;
 vec3 viewRay=ray/rayLength;
 for(int i=0;i<6;i++){
  vec4 lamp=uQuayLights[i];if(lamp.z==0.)break;
  vec3 delta=vec3(lamp.x,lamp.z,lamp.y)-uEye;
  float at=dot(delta,viewRay);
  if(at<0.||at>rayLength+1.)continue;
  float nearest=length(delta-viewRay*at);
  float haze=.06+.25*uWeather.y+.11*uWeather.z;
  amount+=exp(-nearest/(.9+at*.016))*exp(-at*.0024)*haze;
 }
 return vec3(1.,.57,.29)*amount*night;
}
vec3 beamFog(vec3 world){if(uLights<.5||uDaylight>.7)return vec3(0.);vec3 sum=vec3(0.),a=shipLocal(uEye),b=shipLocal(world);if(min(length(a.xz),length(b.xz))>100.)return sum;for(int i=0;i<8;i++){float t=(float(i)+.5)/8.;vec3 p=mix(a,b,t);sum+=lamps(p,vec3(0,1,0),vec3(0,1,0),true,false);}return sum*.38*smoothstep(0.,13.,length(world-uEye))*(.0016+uWeather.y*.012+uWeather.z*.006)*(1.-smoothstep(.07,.6,uDaylight));}

vec3 sunDir(){return normalize(vec3(uAtmosphere.x,max(.12,uAtmosphere.y),uAtmosphere.z));}
const vec3 moonDir=vec3(-.400,.375,-.836);
float cloudCover(){return clamp(uWeather.w*.76+uWeather.z*.36+uWeather.y*.20,0.,1.);}
float moonlight(){return (1.-smoothstep(.055,.20,uDaylight))*(1.-uAtmosphere.w)*pow(1.-cloudCover(),2.);}
vec3 daylightTint(){return mix(vec3(2.9,2.65,2.25),vec3(3.55,1.98,1.10),uAtmosphere.w*(1.-cloudCover()*.7));}
vec3 sky(vec3 ray){
 float cover=cloudCover(),elev=clamp(ray.y,0.,1.);
 float daylight=smoothstep(.04,.40,uDaylight),twilight=uAtmosphere.w*(1.-cover*.82);
 float towardSun=max(0.,dot(ray,uAtmosphere.xyz)),towardMoon=max(0.,dot(ray,moonDir));
 vec3 horizon=mix(vec3(.021,.042,.081),mix(vec3(.62,.69,.69),vec3(.31,.39,.43),cover),daylight);
 vec3 zenith=mix(vec3(.004,.012,.030),mix(vec3(.23,.36,.47),vec3(.12,.20,.27),cover),daylight);
 vec3 color=mix(horizon,zenith,pow(elev,.52));
 float clouds=fbm(ray.xz/(max(.18,ray.y)+.25)*1.8+vec2(uDetailTime*.008,0.));
 vec3 cloudColor=mix(vec3(.014,.023,.039),mix(vec3(.76,.76,.69),vec3(.37,.43,.46),cover),daylight);
 color=mix(color,cloudColor,smoothstep(.38-cover*.15,.70-cover*.17,clouds)*(.35+cover*.35));
 color+=vec3(.49,.17,.061)*twilight*pow(.24+.76*towardSun,3.)*exp(-elev*9.);
 color+=vec3(1.,.71,.41)*pow(towardSun,350.)*1.65*pow(1.-cover,3.)*smoothstep(-.075,.045,uAtmosphere.y);
 color+=vec3(.055,.093,.19)*pow(towardMoon,15.)*moonlight();
 return color;
}
${seaHeightGLSL}
float shadowAt(vec4 lightPos,sampler2D shadowMap){vec3 p=lightPos.xyz/lightPos.w*.5+.5;if(any(lessThan(p,vec3(0.)))||any(greaterThan(p,vec3(1.))))return 1.;float s=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){float depth=texture(shadowMap,p.xy+vec2(float(x),float(y))/2048.).r;s+=p.z-.0007<=depth?1.:.24;}return s/9.;}
vec3 finishColor(vec3 c,vec3 world){if(uReflectionPass>.5)return c/(1.+c);float seaLayer=1.-smoothstep(8.,135.,world.y);
// Heavy sea fog reveals contacts by their distance from the vessel, not
// the overhead camera's height. Close fittings stay legible when zoomed out.
float fogDistance=mix(length(world-uEye),length(world.xz-uBoat.xy),.86*uSeaFog);
if(uContact.y>=0.)fogDistance*=1.-.39*uSeaFog; // Keep the black contact readable before the lamps emerge.
float mist=1.-exp(-fogDistance*(.00035+uWeather.y*.0028+uSeaFog*(.0011+.0035*seaLayer)));
// Integrate a low, drifting haze volume only along the visible ray. Contact
// reveal stays independent of the graphic quality and gameplay fog.
if(uGraphicQuality>1.5&&uContact.y<0.&&uWeather.y+uWeather.z>.12){
 float lengthRay=min(length(world-uEye),350.),density=0.;
 for(int i=0;i<4;i++){float k=(float(i)+.5)/4.;
  vec3 p=mix(uEye,world,k);float layer=exp(-max(0.,p.y-2.)*.065);
  float drift=noise(p.xz*.031+vec2(uDetailTime*.021,-uDetailTime*.009));
  density+=layer*mix(.44,1.20,drift);
 }
 float lowMist=1.-exp(-lengthRay*density*.25*(.0018*uWeather.z+.0041*uWeather.y));
 mist=1.-(1.-mist)*(1.-lowMist);
}
c=mix(c,mix(vec3(.019,.032,.05),vec3(.4,.47,.5),uDaylight),mist);c+=(beamFog(world)+remoteBeams(world)+quayLighting(world))*(uGraphicQuality>1.5?1.32:1.);c*=1.18;c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);return pow(max(c,vec3(0.)),vec3(.4545));}
`;
// Draw only at clear depth, behind geometry; both camera views use the same sky.
export const skyVertex=`#version 300 es
precision highp float;out vec2 vScreen;
void main(){
 vScreen=gl_VertexID==0?vec2(-1,-1):gl_VertexID==1?vec2(3,-1):vec2(-1,3);
 gl_Position=vec4(vScreen,1.,1.);
}`;
export const skyFragment=`#version 300 es
${common}
in vec2 vScreen;uniform vec3 uSkyForward;uniform vec3 uSkyRight;uniform vec3 uSkyUp;out vec4 outColor;
void main(){
 vec3 ray=normalize(uSkyForward+uSkyRight*vScreen.x+uSkyUp*vScreen.y);
 vec3 c=sky(ray);
 float moon=dot(ray,moonDir);
 c+=vec3(.39,.55,.72)*smoothstep(.99991,.99997,moon)*moonlight();
 float fogBand=exp(-abs(ray.y)*11.)*mix(uWeather.y*.63,.985,uSeaFog);
 c=mix(c,mix(vec3(.019,.032,.05),vec3(.40,.47,.50),uDaylight),fogBand);
 c*=1.18;
 c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
 outColor=vec4(pow(c,vec3(.4545)),1.);
}`;
export const oceanVertex=`#version 300 es
${common}
layout(location=0) in vec3 aPosition;uniform vec2 uCenter;uniform vec3 uHullOffset;out vec3 vWorld;out vec4 vShadow;out vec2 vWaterLocal;
void main(){vWaterLocal=aPosition.xz;vec3 p=aPosition;p.xz+=uCenter;p.y=oceanHeight(vWaterLocal)+wakeAt(p.xz).w;p.y=containOceanCrest(vec3(vWaterLocal.x,p.y,vWaterLocal.y)-uHullOffset)+uHullOffset.y;vWorld=p;vec4 local=vec4(vWaterLocal.x,p.y,vWaterLocal.y,1.);vShadow=uLightVP*local;gl_Position=uVP*local;}`;
export const oceanFragment=`#version 300 es
${common}
in vec3 vWorld;in vec4 vShadow;in vec2 vWaterLocal;uniform vec3 uHullOffset;uniform vec4 uDieselSlick;uniform vec2 uCenter;uniform sampler2D uShadow;uniform sampler2D uReflection;uniform mat4 uReflectionVP;out vec4 outColor;
// Only soften the optical normals in the lee of the working waterfront.
float harborShelter(vec2 p){
 vec2 drift=p-vec2(${DUTCH_QUAY.x},${DUTCH_QUAY.y});
 vec2 along=vec2(${DUTCH_QUAY.tx},${DUTCH_QUAY.ty});
 float cross=dot(drift,vec2(along.y,-along.x));
 return (1.-smoothstep(27.,155.,max(0.,cross)))*smoothstep(-22.,0.,cross)
   *(1.-smoothstep(200.,420.,abs(dot(drift,along))));
}
vec3 reflectedPortLights(vec3 p,vec3 n,vec3 view,float shelter,float pattern){
 float dusk=1.-smoothstep(.23,.72,uDaylight);
 if(dusk<.01||shelter<.01||uQuayLights[0].z<=0.)return vec3(0.);
 float outputLight=0.;
 for(int i=0;i<6;i++){
  vec4 lamp=uQuayLights[i];if(lamp.z==0.)break;
  vec3 delta=vec3(lamp.x,lamp.z,lamp.y)-p;
  float range2=dot(delta,delta);
  if(range2>4900.||delta.y<0.)continue;
  vec3 ray=delta*inversesqrt(max(.01,range2));
  float facing=max(0.,dot(n,normalize(ray+view)));
  float band=pow(facing,62.)*.85+pow(facing,21.)*.12;
  outputLight+=band/(1.+range2*.08);
 }
 return vec3(1.,.53,.21)*outputLight*dusk*shelter*pattern*.65;
}
void main(){if(insideHullLocal(hullLocalPoint(vec3(vWaterLocal.x,vWorld.y,vWaterLocal.y)-uHullOffset)))discard;vec2 p=vWorld.xz;vec4 field=seaField(vWaterLocal),wake=wakeAt(p);float h=field.x;vec2 baseSlope=field.yz+wake.yz,slope=baseSlope;vec2 detail=vWaterLocal+mod(uCenter,25600.);
{vec2 k=vec2(1.9727300,1.1825128);float rippleFilter=1.-smoothstep(.55,2.5,length(fwidth(vWaterLocal))*2.3);slope+=normalize(k)*cos(dot(vWaterLocal,k)+mod(dot(mod(uCenter,25600.),k),6.2831853)-uDetailTime*4.7500526+0.000+2.3*noise(detail*.67+vec2(0.000,uDetailTime*.03)))*0.0350000*rippleFilter*(.35+uWeather.x*.14)*(.35+.9*noise(detail*.19+k*7.));}
{vec2 k=vec2(3.0404593,2.4424593);float rippleFilter=1.-smoothstep(.55,2.5,length(fwidth(vWaterLocal))*3.9);slope+=normalize(k)*cos(dot(vWaterLocal,k)+mod(dot(mod(uCenter,25600.),k),6.2831853)-uDetailTime*6.1853860+2.170+2.3*noise(detail*.67+vec2(2.170,uDetailTime*.03)))*0.0250000*rippleFilter*(.35+uWeather.x*.14)*(.35+.9*noise(detail*.19+k*7.));}
{vec2 k=vec2(6.4150080,1.9333061);float rippleFilter=1.-smoothstep(.55,2.5,length(fwidth(vWaterLocal))*6.7);slope+=normalize(k)*cos(dot(vWaterLocal,k)+mod(dot(mod(uCenter,25600.),k),6.2831853)-uDetailTime*8.1072190+4.340+2.3*noise(detail*.67+vec2(4.340,uDetailTime*.03)))*0.0194444*rippleFilter*(.35+uWeather.x*.14)*(.35+.9*noise(detail*.19+k*7.));}
{vec2 k=vec2(7.1248581,8.1164276);float rippleFilter=1.-smoothstep(.55,2.5,length(fwidth(vWaterLocal))*10.8);slope+=normalize(k)*cos(dot(vWaterLocal,k)+mod(dot(mod(uCenter,25600.),k),6.2831853)-uDetailTime*10.2931045+6.510+2.3*noise(detail*.67+vec2(6.510,uDetailTime*.03)))*0.0159091*rippleFilter*(.35+uWeather.x*.14)*(.35+.9*noise(detail*.19+k*7.));}
{vec2 k=vec2(16.8596806,3.8782949);float rippleFilter=1.-smoothstep(.55,2.5,length(fwidth(vWaterLocal))*17.3);slope+=normalize(k)*cos(dot(vWaterLocal,k)+mod(dot(mod(uCenter,25600.),k),6.2831853)-uDetailTime*13.0273942+8.680+2.3*noise(detail*.67+vec2(8.680,uDetailTime*.03)))*0.0134615*rippleFilter*(.35+uWeather.x*.14)*(.35+.9*noise(detail*.19+k*7.));}
{vec2 k=vec2(18.9348971,19.3876164);float rippleFilter=1.-smoothstep(.55,2.5,length(fwidth(vWaterLocal))*27.1);slope+=normalize(k)*cos(dot(vWaterLocal,k)+mod(dot(mod(uCenter,25600.),k),6.2831853)-uDetailTime*16.3049379+10.850+2.3*noise(detail*.67+vec2(10.850,uDetailTime*.03)))*0.0116667*rippleFilter*(.35+uWeather.x*.14)*(.35+.9*noise(detail*.19+k*7.));}

 vec2 warp=vec2(noise(detail*.17+vec2(uDetailTime*.025,0.)),noise(detail*.17+vec2(37.,uDetailTime*.02)));vec2 microPoint=mat2(.83,-.56,.56,.83)*detail*1.3+warp*2.;float microBase=fbm(microPoint);vec2 grainSlope=vec2(fbm(microPoint+vec2(.12,0.))-microBase,fbm(microPoint+vec2(0.,.12))-microBase)/.12;float grainFilter=1.-smoothstep(.3,1.4,length(fwidth(vWaterLocal*1.3)));float agitation=smoothstep(.14,.72,field.w+length(field.yz)*.75);
 slope+=grainSlope*(.10+uWeather.x*.026+agitation*.14)*grainFilter;
 // Local rain impacts distort the water normal, without changing buoyancy.
 float dropFilter=1.-smoothstep(.045,.18,length(fwidth(vWaterLocal)));
 if(uWeather.z>.06&&dropFilter>.001){
  vec2 grid=detail*4.,cell=floor(grid),xy=fract(grid);
  float seed=hash(cell),age=fract(uDetailTime*(2.8+seed*2.)+seed*27.);
  vec2 r=xy-(.31+.38*vec2(hash(cell+vec2(19.,0.)),hash(cell+vec2(0.,21.))));
  float d=length(r),radius=.035+age*.255;
  float rings=sin((d-radius)*59.)*exp(-pow((d-radius)*19.,2.));
  slope+=r/max(.04,d)*rings*dropFilter*uWeather.z*max(0.,1.-age)*.24;
 }

 slope=mix(slope,baseSlope,uSea.w*.66);
 float shelter=harborShelter(p);
 vec2 opticalSlope=mix(slope,field.yz*.48+wake.yz+(slope-baseSlope)*.69,shelter*.76);
 vec3 n=normalize(vec3(-opticalSlope.x,1.,-opticalSlope.y)),v=normalize(uEye-vWorld),l=sunDir(),halfway=normalize(v+l);float nv=max(.001,dot(n,v)),nl=max(0.,dot(n,l)),fresnel=.0204+.9796*pow(1.-nv,5.);
 vec3 reflected=sky(reflect(-v,n));vec4 clip=uReflectionVP*vec4(vWaterLocal.x,0.,vWaterLocal.y,1.);
 vec2 uv=clip.xy/clip.w*.5+.5+opticalSlope*mix(vec2(.006,.009),vec2(.004,.008),shelter);
 float reflectionRoughness=mix(.72+uWeather.x*.21,.48+uWeather.x*.17,shelter)+min(.65,length(fwidth(opticalSlope))*.72);
 vec4 objects=textureLod(uReflection,clamp(uv,vec2(.002),vec2(.998)),reflectionRoughness);
 float edge=smoothstep(0.,.04,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
 vec3 reflectedObjects=objects.rgb/max(vec3(.06),1.-objects.rgb);
 reflected=mix(reflected,reflectedObjects,objects.a*edge*mix(.86,.95,shelter));
 float trough=smoothstep(-1.15-uSea.w*uWeather.x*.20,.65+uSea.w*uWeather.x*.23,h);
 vec3 deep=mix(vec3(.002,.008,.013),vec3(.006,.022,.031),trough);
 vec3 scatter=vec3(.021,.061,.067)*max(0.,h)*(.04+.13*pow(max(0.,dot(v,-l)),3.));vec3 water=deep*(.5+nl*.5)*(.12+.88*uDaylight)+scatter*uDaylight;
 float rough=mix(.13,.067,agitation)+uWeather.x*.004+uSea.w*.045,a=rough*rough,nh=max(0.,dot(n,halfway)),den=nh*nh*(a*a-1.)+1.,ggx=a*a/(3.14159*den*den+.00001),spec=ggx*.022*mix(.32,1.,pow(1.-uWeather.w,2.));
 vec3 color=mix(water,reflected,clamp(fresnel+.055*shelter,.0204,.95))+daylightTint()*.34*spec*nl*uDaylight;
 color+=reflectedPortLights(vWorld,n,v,shelter,mix(.45,1.12,microBase));
 float moonStrength=moonlight();
 if(moonStrength>.001){
  float moonPath=pow(max(0.,dot(n,normalize(v+moonDir))),mix(95.,24.,agitation));
  color+=vec3(.053,.081,.138)*moonPath*moonStrength*max(0.,dot(n,moonDir));
 }
 vec2 forward=vec2(cos(uBoat.z),sin(uBoat.z)),delta=p-uBoat.xy;float along=dot(delta,forward),side=abs(dot(delta,vec2(-forward.y,forward.x))),speed=abs(uBoat.w);float bubbles=fbm(detail*1.8-vec2(uDetailTime*.12,0.));float bow=exp(-pow((along-10.8)/2.,2.))*exp(-pow((side-2.)/.9,2.))*clamp(speed/5.,0.,1.);float froth=clamp(wake.x+bow*.3,0.,.6)*smoothstep(.3,.7,bubbles);
 float whitecaps=smoothstep(.64+uSea.w*uWeather.x*.16,1.07+uSea.w*uWeather.x*.27,h)*smoothstep(.12,.32,field.w)*smoothstep(.46,.7,bubbles)*smoothstep(1.25,4.3,uWeather.x)*.32;
 color=mix(color,vec3(.64,.71,.70)*(.1+.9*uDaylight),max(froth,whitecaps));color*=mix(.72,1.,shadowAt(vShadow,uShadow));color+=waterLamps(vWorld,n,v)+directLamps(vWorld,n,v)*froth*.08;
 if(uDieselSlick.z>0.){vec2 spill=p-uDieselSlick.xy;float radius=12.+(180.-uDieselSlick.z)*.09,edge=length(spill*vec2(.75,1.2))/radius+noise(spill*.14)*.26;float oil=(1.-smoothstep(.67,1.,edge))*smoothstep(0.,60.,uDieselSlick.z);color=mix(color,vec3(.004,.005,.006),oil*.9);}
 outColor=vec4(finishColor(color,vWorld),1.);}`;
export const meshVertex=`#version 300 es
${common}
layout(location=0) in vec3 aPosition;layout(location=1) in vec3 aNormal;layout(location=2) in vec3 aColor;layout(location=3) in vec2 aSurface;
layout(location=4) in vec3 aInstance;uniform float uInstanced;uniform vec3 uRackScale;uniform mat4 uModel;out vec3 vWorld;out vec3 vNormal;out vec3 vColor;out vec2 vSurface;out vec3 vLocal;out vec3 vRelative;out vec4 vShadow;
void main(){vec4 local=vec4(aPosition*mix(vec3(1.),uRackScale,uInstanced)+aInstance*uInstanced,1.);vec4 p=uModel*local;vWorld=p.xyz;vNormal=transpose(inverse(mat3(uModel)))*(aNormal/mix(vec3(1.),uRackScale,uInstanced));vColor=aColor;vSurface=aSurface;vLocal=aPosition;vRelative=mat3(uModel)*local.xyz;vShadow=uShadowMVP*local;gl_Position=uMVP*local;}`;
export const meshFragment=`#version 300 es
${common}
in vec3 vWorld;in vec3 vNormal;in vec3 vColor;in vec2 vSurface;in vec3 vLocal;in vec3 vRelative;in vec4 vShadow;uniform sampler2D uShadow;uniform sampler2D uMarineAlbedo;uniform sampler2D uMarineORM;uniform sampler2D uQuayReflection;uniform mat4 uQuayReflectionVP;uniform float uQuayReflectionReady;uniform sampler2D uDeckReflection;uniform mat4 uDeckReflectionVP;uniform float uDeckReflectionReady;uniform float uVesselIce;uniform float uHullCasualty;uniform vec2 uSurfaceWinter;out vec4 outColor;
const float PI=3.14159265;
vec3 brdf(vec3 base,vec3 f0,float rough,vec3 n,vec3 v,vec3 l){vec3 h=normalize(l+v);float nv=max(.02,dot(n,v)),nl=max(0.,dot(n,l)),nh=max(0.,dot(n,h)),vh=max(0.,dot(v,h)),a=rough*rough,a2=a*a,d=a2/(PI*pow(nh*nh*(a2-1.)+1.,2.)+.00001),k=pow(rough+1.,2.)/8.,g=nv/(nv*(1.-k)+k)*nl/(nl*(1.-k)+k);vec3 F=f0+(1.-f0)*pow(1.-vh,5.);return ((1.-F)*base/PI+F*d*g/max(.08,4.*nv*nl))*nl;}
float filteredGrain(vec2 p){float footprint=max(length(dFdx(p)),length(dFdy(p)));return mix(noise(p),.5,smoothstep(.35,1.2,footprint));}
void main(){if(uReflectionPass>.5&&dot(uReflectionPlane.xyz,vWorld)+uReflectionPlane.w<.04)discard;
 vec3 n=normalize(vNormal),v=normalize(uRelativeEye-vRelative),localN=abs(normalize(cross(dFdx(vLocal),dFdy(vLocal))));
 vec2 uv=localN.y>.65?vLocal.xz:localN.x>.65?vLocal.zy:vLocal.xy;
 float grain=filteredGrain(uv*48.),macro=fbm(uv*.7),vertical=1.-abs(n.y),painted=step(.34,vColor.r),glass=1.-step(.145,vSurface.x),detail=step(.5,uKind)*(1.-glass);
 float rust=0.,seam=0.,height=0.;vec3 base=pow(vColor,vec3(2.2));float rough=clamp(vSurface.x,.08,.98);float lowerHull=(uKind>.5&&uKind<1.5&&vLocal.y<1.65)?1.:0.;if(lowerHull>.5)rough=max(rough,.84);if(uKind>4.5&&distance(vColor,vec3(.72,.29,.065))<.03)base=pow(uCraneColor,vec3(2.2));
 if(vSurface.y< -2.5){
  float damp=(1.-smoothstep(.3,2.8,vWorld.y))*vertical;
  base*=.90+.19*macro+.07*grain-.14*damp;
  rough=.97;height=(grain-.5)*.001;
 }else if(vSurface.y< -2.25){
  // Wetness stays low on the breakwater; salt and mineral streaks continue across faces.
  vec2 stone=vec2(dot(vWorld.xz,vec2(.82,.57)),vWorld.y);
  float large=fbm(stone*1.6),pores=filteredGrain(uv*16.);
  float strata=abs(sin(stone.y*14.+stone.x*2.7+large*5.));
  float vein=(1.-smoothstep(.06,.24+length(fwidth(stone))*.3,strata))*smoothstep(.39,.66,large);
  float tide=1.-smoothstep(.15,2.4,vWorld.y+(large-.45)*.7);
  float salt=smoothstep(.22,.62,tide)*smoothstep(.52,.67,large)*.16;
  base*=.69+.56*large+.18*pores-.22*tide;
  base+=vec3(.11,.095,.064)*vein*.22+vec3(.047,.056,.031)*salt;
  rough=mix(.93,.52,tide);height=(pores-.5)*.009+large*.014+vein*.004;
 }else if(uKind>8.5&&uKind<9.5){
  vec2 p=vLocal.xz;
  float drift=fbm(p*.37),crust=filteredGrain(p*9.);
  float trace=abs(fract(p.x*.31+p.y*.19+2.6*fbm(p*.34)+.5*fbm(p*1.6))-.5);
  float fracture=(1.-smoothstep(.012,.012+max(.018,fwidth(trace)),trace))*smoothstep(.42,.69,drift);
  float snow=smoothstep(.35,.68,fbm(p*.55+vec2(4.,15.)));
  float bands=noise(vec2(uv.x*2.7,uv.y*23.+noise(uv*1.7)*3.));
  vec3 snowIce=mix(vec3(.71,.86,.92),vec3(.99,1.,1.),snow);
  base*=mix(vec3(.66,.84,.91)*(.77+bands*.29),snowIce*(.77+.22*drift+.11*crust),localN.y);
  base=mix(base,base*vec3(.52,.76,.83),fracture*localN.y*.76);
  rough=mix(.70,.97,localN.y*snow);
 }else if(vSurface.y< -1.5){base=pow(vColor,vec3(2.2))*(.82+.28*noise(vWorld.xz*8.));rough=.98;height=(grain-.5)*.001;
 }else if(uKind>.5&&uKind<1.5){
  float drip=noise(vec2(uv.x*5.8,uv.y*.42))*noise(vec2(uv.x*18.,uv.y*.15)),salt=smoothstep(.53,.8,fbm(uv*vec2(1.8,5.)));
  float plating=fbm(uv*vec2(.73,1.3)),bareMetal=(1.-glass)*vertical;
  float bootBand=exp(-pow((vLocal.y-.44)/.28,2.))*vertical;
  float marineOxide=smoothstep(.45,.72,plating*.72+drip*.44+grain*.16);
  float lowerStain=marineOxide*(.08+bootBand*.20);
  float paintedRun=smoothstep(.44,.67,drip+macro*.25)*painted*vertical*.52;
  rust=(paintedRun*(.68+plating*.40)+lowerStain*bareMetal*step(vLocal.y,2.1))*(1.-glass);
  float panelX=abs(fract(vLocal.x/1.9+.2)-.5),panelY=abs(fract(vLocal.y/.85)-.5);
  seam=(1.-smoothstep(.003,.003+max(fwidth(panelX),.002),panelX))*vertical*step(vLocal.y,2.12)*.48;
  seam=max(seam,(1.-smoothstep(.003,.003+max(fwidth(panelY),.002),panelY))*.34*vertical*step(vLocal.y,2.1));
  float chipped=filteredGrain(uv*vec2(43.,23.))*plating*.12;
  base*=.88+plating*.18-chipped*bareMetal-salt*.10-vertical*noise(uv*vec2(16.,.35))*.075;
  base=mix(base,base*vec3(.69,.78,.70),bootBand*marineOxide*.43);
  if(localN.y>.8&&vLocal.y>1.65&&vLocal.y<1.8){float tread=abs(sin((uv.x+uv.y)*35.)*sin((uv.x-uv.y)*35.));seam=max(seam,tread*.12*(1.-smoothstep(.35,1.2,length(fwidth(uv*35.)))));base*=.78+macro*.27;}
  if(localN.y>.72&&vLocal.y>5.7&&vLocal.y<6.12)base*=.74+smoothstep(.27,.71,plating)*.26;
  height=(grain-.5)*.003+rust*.005-seam*.004+chipped*.014;
  if(abs(uHullCasualty)>.01){
   // Scored paint, dirty torn enamel, exposed metal and a broken crease in
   // the outer plating. Local coordinates keep damage attached to the hull.
   float side=sign(uHullCasualty),severity=abs(uHullCasualty);
   float outer=smoothstep(.35,.8,localN.z)*smoothstep(.85,1.9,abs(vLocal.z));
   vec2 local=vec2(vLocal.x+(side*1.35),vLocal.y);
   float pattern=fbm(local*vec2(2.2,5.1)),width=length(fwidth(local));
   float raking=local.y-1.61+(local.x-2.)*.034+(pattern-.5)*.21;
   float scrape=(1.-smoothstep(.12,.38+width*.15,abs(raking)))*
      (1.-smoothstep(3.1,7.5,abs(local.x-2.)))*smoothstep(.23,.59,pattern);
   float spall=(1.-smoothstep(.04,.19,abs(raking-.31)))*(1.-smoothstep(1.7,4.9,abs(local.x+3.1)))*pattern;
   float lowSide=.34+.66*step(0.,vLocal.z*side);
   float bite=outer*(1.-glass)*(1.-smoothstep(1.76,1.96,vLocal.y))*lowSide*severity;
   float crease=(1.-smoothstep(.014,.067+width*.08,abs(raking+.079)))*smoothstep(.31,.52,pattern)*scrape;
   base=mix(base,mix(vec3(.24,.135,.075),vec3(.423,.456,.415),smoothstep(.45,.75,pattern))*(.63+pattern*.55),bite*min(1.,scrape*1.12+spall*.76));
   base=mix(base,vec3(.020,.022,.021),bite*crease*.92);
   base+=vec3(.30,.29,.26)*bite*scrape*smoothstep(.64,.83,pattern)*.6;
   height+=bite*(scrape*.019-crease*.066);
   rough=mix(rough,.94,bite*scrape);
  }

 }else if(uKind>1.5&&uKind<2.5){
  float plank=hash(floor(uv*vec2(.45,3.)));base*=.7+macro*.3+grain*.12;
  if(n.y>.8&&vLocal.x> -220.&&vLocal.y<2.5){base*=.8+plank*.28;float fibers=noise(uv*vec2(3.,75.));base*=.86+fibers*.18;height=fibers*.008;}
  else{float corrugation=sin(uv.x*9.);height=corrugation*.008+grain*.004;base*=.88+.12*corrugation;}
  rust=smoothstep(.65,.84,macro)*vertical*.23;
 }else if(uKind>3.5&&vSurface.y<-.5){
  // Broad wet tundra, broken rock and shallow grit live on the original DEM.
  // Stable world-space patches do not slide as the terrain worker regenerates tiles.
  vec2 ground=vWorld.xz;
  float north=1.-smoothstep(-735000.,-145000.,ground.y);
  float exposedHeight=smoothstep(170.,465.,vWorld.y);
  float slope=1.-max(0.,n.y);
  // Regional flat data has a constant 6 m height even inland: wet the
  // exposed shore face, not the whole island plateau.
  float terrainWaterline=(1.-smoothstep(4.,15.,vWorld.y))*max(smoothstep(.04,.31,slope),(1.-smoothstep(.06,.27,north))*.40);
  vec2 valleyFrame=mat2(.92,.39,-.39,.92)*ground;
  float groundShape=fbm(valleyFrame*vec2(.020,.010));
  float seepage=fbm(valleyFrame*vec2(.046,.021)+vec2(groundShape*2.7,0.));
  float regionalLichen=smoothstep(.31,.67,groundShape+seepage*.26);
  float gullies=smoothstep(.52,.75,seepage+.20*groundShape+exposedHeight*.04);
  float terrainRockBeds=smoothstep(.13,.41,slope+exposedHeight*.14+gullies*.29+(seepage-.46)*.38);
  float sparseRock=smoothstep(.55,.79,groundShape+seepage*.16)*( .26+north*.24);
  float exposedRock=max(terrainRockBeds,max(sparseRock,terrainWaterline*.95));
  float veryNear=1.-smoothstep(85.,580.,length(uEye-vWorld));
  vec2 geology=vec2(dot(ground,vec2(.65,.76)),vWorld.y+dot(ground,vec2(.08,-.09)));
  float bands=noise(geology*vec2(.017,.105));
  float joint=noise(geology*vec2(.08,.063)+vec2(4.,12.));
  float fracture=abs(sin(geology.y*.34+bands*7.2+joint*4.6));
  float detailRock=filteredGrain(uv*1.7);
  float ledge=(1.-smoothstep(.055,.30+length(fwidth(geology))*.027,fracture))*terrainRockBeds*smoothstep(.35,.68,joint);
  vec3 moss=mix(vec3(.090,.127,.039),vec3(.132,.126,.055),north);
  vec3 grass=mix(vec3(.046,.070,.022),moss,regionalLichen);
  grass=mix(grass,vec3(.155,.124,.063),smoothstep(.45,.68,seepage)*(.56+north*.39));
  grass*=.67+.55*seepage+(.20*detailRock)*veryNear;
  vec3 stone=mix(vec3(.043,.047,.050),vec3(.173,.179,.168),bands);
  stone=mix(stone,vec3(.105,.092,.063),north*.30*regionalLichen);
  stone*=.70+.29*groundShape+.18*joint+detailRock*.16-ledge*.22;
  stone*=1.-terrainWaterline*.44*(.73+.27*uWeather.z);
  base=mix(grass,stone,clamp(exposedRock,0.,1.));
  height=(detailRock-.5)*.045*veryNear+seepage*.72+bands*.15-ledge*.046;
  rough=mix(.96,.80,terrainWaterline*.58); }else if(uKind>3.1){height=grain*.001;rough=max(.58,rough);base*=.91+grain*.1;}
 bool crewMaterial=uKind>2.95&&uKind<3.05;
 bool crewCloth=crewMaterial&&vSurface.y<-.15&&vSurface.y>-.36;
 bool crewSkin=crewMaterial&&vSurface.y<-.36&&vSurface.y>-.62;
 if(crewCloth){
  vec2 threads=uv*vec2(220.,270.);
  float resolved=1.-smoothstep(.20,.75,length(fwidth(threads)));
  float weave=sin(threads.x)*sin(threads.y)*resolved;
  float wear=fbm(uv*vec2(22.,44.));
  float salt=filteredGrain(uv*vec2(87.,110.));
  base*=.78+.38*wear+.055*weave+.10*salt;
  height=(wear-.5)*.0007+weave*.00016;
  rough=max(.91,rough);
 }else if(crewSkin){
  float pores=filteredGrain(uv*142.);
  base*=.91+pores*.13;
  height=(pores-.5)*.00022;
 }
 base=mix(base,vec3(.23,.085,.032),rust);base*=1.-seam*.22;
 bool ship=uKind>.5&&uKind<1.5;
 bool deckPlate=ship&&localN.y>.72&&n.y>.25&&vLocal.y>=1.64&&vLocal.y<2.10;
 bool steelHardware=(ship&&lowerHull<.5||uKind>4.5&&uKind<5.5)&&rough<.75&&glass<.5&&max(max(vColor.r,vColor.g),vColor.b)>.16;

 float metalMap=0.,materialAO=1.;
 if(uGraphicQuality>.5&&ship&&glass<.5&&vSurface.y>=0.&&vSurface.y<.1&&lowerHull<.5){
  vec2 materialUV=uv*.63;vec3 tint=texture(uMarineAlbedo,materialUV).rgb;
  vec4 orm=texture(uMarineORM,materialUV);
  base*=mix(vec3(1.),tint,deckPlate?.31:.30);
  rough=mix(rough,orm.g,.42);materialAO=mix(.72,1.,orm.r);
  height+=(orm.a-.5)*.045;
  metalMap=steelHardware?orm.b*.46*(1.-rust):0.;
 }
float deckWet=deckPlate?min(.76,max(uDeckWater.x,uDeckWater.y)*7.):0.;
 float rainWet=clamp(uWeather.z,0.,1.);
 float wet=clamp(max(deckWet,rainWet*.68)+(.48-macro)*.26,0.,.9)*detail;
 float sheenPatch=smoothstep(.30,.72,macro*.78+grain*.22);
 if(deckPlate){
  // Non-skid texture stays visible, but wet areas pick up a softer reflection of the sky.
  wet=max(wet,.15+sheenPatch*.12+deckWet*.34);
  rough=min(rough,mix(.58,.42,sheenPatch));
  height*=mix(.85,.30,wet);
 }else if(steelHardware){
  rough=min(rough,mix(.51,.34,sheenPatch)*(1.+rust*.38));
 }
 float wetPavement=0.;
 if((uKind>1.5&&uKind<2.5||uKind>5.5)&&vSurface.y< -1.5&&n.y>.82){
  float pooling=smoothstep(.43,.69,fbm(vWorld.xz*vec2(.26,.17)));
  wetPavement=pooling*(.25+.75*rainWet);
  wet=max(wet,wetPavement*.92);
  rough=mix(rough,.24,wetPavement*.88);
 }
 if(crewMaterial)wet*=crewCloth?.10:.20;
 rough=max(.13,rough*(1.-wet*.59));base*=1.-wet*.21;
 // Windward spray freezes into patchy blue glaze; granular rime holds on upward surfaces.
 float glaze=0.;
 if(uVesselIce>.001&&glass<.5&&lowerHull<.5){
  float top=max(0.,n.y),crust=fbm(uv*vec2(1.6,2.4));
  float streaks=noise(uv*vec2(9.,.9)),splash=smoothstep(1.55,2.7,vLocal.y);
  // Spray is patchy on vertical paint and the working deck; piles and
  // caprail ice are separate geometry, not a ship-wide coat of white.
  float exposed=deckPlate?.31:mix(.43,.64,top)*mix(.87,1.,splash);
  glaze=smoothstep(.59,.83,crust*.71+streaks*.17+uVesselIce*exposed*.73);
  float rime=glaze*smoothstep(.43,.75,crust+top*.26+grain*.14);
  base=mix(base,vec3(.31,.44,.55),glaze*.80);
  base=mix(base,vec3(.69,.78,.85)*(.86+.14*grain),rime*.96);
  rough=mix(rough,.20,glaze*.84);
  rough=mix(rough,.78,rime);
  height+=glaze*(grain-.5)*.004+rime*(crust-.5)*.012;
 }
 // Only current snowfall drives this visual dusting; no new accumulation or physics state.
 bool terrain=uKind>3.5&&uKind<4.5;
 bool shore=uKind>1.5&&uKind<2.5;
 if(uSurfaceWinter.x>.015&&(terrain||shore)&&n.y>.30&&vWorld.y>.42&&glass<.5){
  vec2 ground=vWorld.xz;
  float cold=1.-smoothstep(-2.,2.,uSurfaceWinter.y-max(0.,vWorld.y)*.005);
  float drift=terrain?fbm(ground*.052):fbm(ground*vec2(.17,.33));
  float rocks=terrain?noise(ground*.41):grain;
  float settle=smoothstep(.38,.75,n.y)*smoothstep(.42,1.9,vWorld.y);
  float snow=cold*settle*smoothstep(.48,.75,drift*.68+rocks*.18+uSurfaceWinter.x*.47);
  snow*=terrain?.97:(vSurface.y< -1.5?.66:.83);
  base=mix(base,vec3(.71,.79,.84)*(.82+.18*rocks),snow);
  rough=mix(rough,.92,snow);
  wetPavement*=1.-snow;
  wet*=1.-snow;
  height+=snow*(rocks-.5)*.005;
 }
 if(detail>.5&&(uKind<3.5||(uKind>3.5&&uKind<4.5&&vSurface.y<-.5)||(vSurface.y< -2.25&&vSurface.y> -2.5))){vec3 dx=dFdx(vRelative),dy=dFdy(vRelative),r1=cross(dy,n),r2=cross(n,dx);float det=dot(dx,r1);n=normalize(n-sign(det)*(dFdx(height)*r1+dFdy(height)*r2)/max(abs(det),.0001));}
 vec3 l=sunDir(),f0=mix(vec3(.045),base*.5,(1.-painted)*.3);
 if(crewMaterial)f0=vec3(crewCloth?.022:crewSkin?.032:.041);
 if(deckPlate||steelHardware)f0=mix(f0,vec3(.069,.076,.086),.53*(1.-rust));
 f0=mix(f0,base,metalMap);base*=1.-metalMap*.55;
 f0=mix(f0,vec3(.024,.031,.041),glaze*.65);
 if(wetPavement>.001)f0=mix(f0,vec3(.056),wetPavement*.8);float shade=shadowAt(vShadow,uShadow),skyVisibility=.75+.25*n.y,contact=1.;
 if(uKind>.5&&uKind<1.5&&n.y>.5&&vLocal.y<2.){float cabin=length(max(abs(vLocal.xz-vec2(3.4,0.))-vec2(3.3,2.65),0.));contact=.5+.5*smoothstep(0.,1.6,cabin);}
 vec3 coolFill=mix(vec3(.009,.015,.028),vec3(.036,.054,.084),clamp(n.y*.5+.5,0.,1.));
 vec3 ambient=mix(coolFill,mix(vec3(.14,.21,.27),vec3(.43,.49,.5),n.y*.5+.5),uDaylight);
 ambient+=vec3(.023,.037,.061)*moonlight()*max(0.,dot(n,moonDir));
 if(uGraphicQuality>.5)ambient+=vec3(.043,.057,.073)*(1.-uDaylight)*(.55+.45*skyVisibility);
 vec3 c=base*ambient*contact*skyVisibility*materialAO+brdf(base,f0,rough,n,v,l)*daylightTint()*shade*(1.-uWeather.w*.65)*uDaylight;
 vec3 reflected=sky(reflect(-v,n));vec3 F=f0+(1.-f0)*pow(1.-max(.01,dot(n,v)),5.);float surfaceSheen=1.+(deckPlate?.28+wet*.38:steelHardware?.22:0.)+wetPavement*.85;
 // Generic hillside structures should stay matte against the terrain rather than reflect as bright slabs.
 float cityFacade=step(3.5,uKind)*step(uKind,4.5)*(1.-step(.03,abs(vSurface.y+.25)));
 c+=reflected*F*(1.-rough*.65)*contact*mix(1.,.08,lowerHull)*surfaceSheen*mix(1.,.20,cityFacade)*(crewMaterial?(crewCloth?.10:crewSkin?.19:.25):1.);
 // Reflect real harbor geometry only on the physical service apron, not
 // vertical walls, raised props, sloping shore or the independent deck camera.
 if(uQuayReflectionReady>.5&&uReflectionPass<.5&&wetPavement>.15&&abs(vWorld.y-uPlanarHeight)<.14&&n.y>.86){
  vec4 projected=uQuayReflectionVP*vec4(vWorld.x,uPlanarHeight,vWorld.z,1.);
  vec2 st=projected.xy/max(.001,projected.w)*.5+.5;
  float edge=smoothstep(0.,.05,min(min(st.x,st.y),min(1.-st.x,1.-st.y)));
  vec2 perturb=vec2(noise(vWorld.xz*1.6)-.5,noise(vWorld.zx*1.9)-.5)*.013*(.6+uWeather.z);
  vec2 coords=clamp(st+perturb,vec2(.002),vec2(.998));
  vec4 reflectedObject=(texture(uQuayReflection,coords)*.50+texture(uQuayReflection,coords+vec2(.0025,0.))*.125+texture(uQuayReflection,coords-vec2(.0025,0.))*.125+texture(uQuayReflection,coords+vec2(0.,.0025))*.125+texture(uQuayReflection,coords-vec2(0.,.0025))*.125);
  vec3 linearObject=reflectedObject.rgb/max(vec3(.10),1.-reflectedObject.rgb);
  float puddle=smoothstep(.22,.74,wetPavement)*edge*reflectedObject.a;
  float fres=pow(1.-max(.05,dot(n,v)),3.);
  c=mix(c,linearObject,puddle*(.22+.35*fres));
 }
 // A wet horizontal working deck reflects actual onboard fittings, using
 // a camera mirrored in the moving vessel plane. No reflection on vertical hull.
 if(uDeckReflectionReady>.5&&uReflectionPass<.5&&deckPlate&&wet>.25){
  vec4 projected=uDeckReflectionVP*vec4(vWorld,1.);
  vec2 st=projected.xy/max(.001,projected.w)*.5+.5;
  float edge=smoothstep(0.,.04,min(min(st.x,st.y),min(1.-st.x,1.-st.y)));
  vec2 perturb=vec2(noise(vLocal.xz*4.6)-.5,noise(vLocal.zx*5.7)-.5)*.021;
  vec2 coords=clamp(st+perturb,vec2(.004),vec2(.996));
  vec4 o=texture(uDeckReflection,coords)*.50+texture(uDeckReflection,coords+vec2(.003,0.))*.25+texture(uDeckReflection,coords-vec2(.003,0.))*.25;
  vec3 reflectedObject=o.rgb/max(vec3(.12),1.-o.rgb);
  float mask=smoothstep(.25,.68,wet)*(.18+.40*pow(1.-clamp(dot(n,v),0.,1.),2.));
  c=mix(c,reflectedObject,mask*o.a*edge);
 }
 // Patchy clear coat: keep the paint and non-skid underneath, reflect light on top.
 float film=smoothstep(.18,.76,wet)*mix(.44,1.,sheenPatch);
 float coat=deckPlate?film:steelHardware?(.10+film*.56)*(1.-rust)*(1.-smoothstep(.38,.75,vSurface.x)):0.;
 if(coat>.005){
  float grazing=pow(1.-clamp(dot(n,v),0.,1.),3.8);
  c+=reflected*coat*(.16+.86*grazing)*mix(.42,1.,contact);
  float direct=max(0.,dot(n,l))*shade*uDaylight*(1.-cloudCover()*.84);
  float sunGlint=pow(max(0.,dot(n,normalize(l+v))),mix(18.,52.,sheenPatch));
  c+=daylightTint()*coat*sunGlint*direct*.66;
  float moonGlint=pow(max(0.,dot(n,normalize(moonDir+v))),36.);
  c+=vec3(.11,.18,.28)*coat*moonGlint*moonlight()*max(0.,dot(n,moonDir));
  // The actual work-light cone crosses reflective puddles as the viewing angle changes.
  if(uDaylight<.72)c+=waterLamps(vWorld,n,v)*coat*2.7;
 }
 if(glass>.5){float interior=.25+.25*noise(vLocal.xz*5.);c=base*ambient*interior*.2+reflected*(.07+.72*pow(1.-max(0.,dot(n,v)),4.));}
 // Smooth marine glazing reflects the existing environment with a distinct
 // sky/sea boundary. Only tagged bridge panes use this, not seals or light lenses.
 if(ship&&abs(vSurface.y+.12)<.002){
  vec3 ray=reflect(-v,n);
  float nearHorizon=1.-smoothstep(.0,.48,abs(ray.y));
  float skyMix=smoothstep(-.105,.075,ray.y);
  float lightLevel=smoothstep(.04,.44,uDaylight);
  float distanceToSea=min(44.,vWorld.y/max(.10,-ray.y));
  vec2 seaUV=(vRelative.xz+ray.xz*distanceToSea)*vec2(.45,1.3);
  float ripples=fbm(seaUV+vec2(.012,-.018)*uDetailTime);
  vec3 seaColor=mix(vec3(.016,.029,.039),vec3(.11,.18,.22),lightLevel);
  seaColor=mix(seaColor,reflected*(.36+.32*nearHorizon),(.27+.5*nearHorizon)*(.76+.28*ripples));
  // Thin, soft reflection of the bright layer of sky just above the horizon.
  // Because it follows the ray, the band stays coherent across separate panes.
  float skyRibbon=exp(-pow((ray.y-.105)/.105,2.))*(.36+.64*fbm(ray.xz*4.4));
  vec3 environment=mix(seaColor,reflected,skyMix)+vec3(.20,.24,.25)*skyRibbon*lightLevel;
  float facing=max(0.,dot(n,v)),fresnel=.18+.72*pow(1.-facing,2.30);
  vec3 tint=vec3(.83,.94,1.);
  c=base*(ambient*.45+.035)+environment*tint*fresnel;
  // Subdued instrument illumination, not floodlit outward-facing windows.
  if(uGraphicQuality>.5&&uLights>.5){
   float panel=smoothstep(.22,.70,noise(vLocal.xz*.78+vec2(4.,1.)));
   float cabin=(1.-smoothstep(.10,.60,uDaylight))*panel;
   float instrument=exp(-pow((vLocal.y-4.28)/.36,2.));
   float paneReflection=smoothstep(.15,.80,abs(ray.y));
   c+=vec3(.035,.045,.038)*cabin*instrument*(1.-fresnel)*(.3+.7*paneReflection);
  }
  c+=vec3(.31,.38,.42)*pow(max(0.,dot(ray,uAtmosphere.xyz)),180.)*(1.-cloudCover())*.54*lightLevel;
 }

 // Negative surface emission marks matte earth/shore banks; buildings keep their own materials.
 if(vSurface.y< -1.5)c*=mix(.48,1.,smoothstep(.0,2.3,vWorld.y));
 else if(uKind>3.5&&vSurface.y<-.5)c=base*(ambient+vec3(1.1)*max(0.,dot(n,l))*uDaylight*(1.-uWeather.w*.65));
 vec3 lamp=directLamps(vWorld,n,v,wetPavement);
 // A small wet-surface highlight, not a flat orange wash.
 c+=lamp*(base+wet*F*(1.-rough)*(.94+(deckPlate?.42:0.)+wetPavement*.35));
 if(uDaylight<.57&&uLights>.5&&((uKind>.5&&uKind<1.5)||(uKind>2.9&&uKind<3.1)||uKind>4.5)){
  vec3 bounce=lamps(shipLocal(vWorld),vec3(0,1,0),vec3(0,1,0),true,false);
  c+=bounce*(base*.072+wet*.025)*clamp(.65-localN.y*.43,0.,1.)*(1.-smoothstep(.08,.57,uDaylight));
 }
 float fixture=(uKind>1.5&&uKind<2.5||uKind>5.5)?max(.12,1.-uDaylight):uLights;
 if(uContact.y>=0.){
  c=mix(c*.21,c,clamp(uContact.y+(1.-uSeaFog),0.,1.));
  fixture=uContact.y*max(.20+.64*uSeaFog,1.-uDaylight);
 }
 c+=vColor*max(0.,vSurface.y)*2.*((vSurface.y>1.1&&uKind<1.5)?uLampUpgrade.y:1.)*fixture;
 outColor=vec4(finishColor(c,vWorld),uContact.x);}`;
export const depthVertex=`#version 300 es
precision highp float;layout(location=0) in vec3 aPosition;layout(location=4) in vec3 aInstance;uniform float uInstanced;uniform vec3 uRackScale;uniform mat4 uModel;uniform mat4 uLightVP;uniform mat4 uMVP;void main(){gl_Position=uMVP*vec4(aPosition*mix(vec3(1.),uRackScale,uInstanced)+aInstance*uInstanced,1.);}`;
export const depthFragment=`#version 300 es
precision highp float;void main(){}`;
export const sprayVertex=`#version 300 es
precision highp float;layout(location=0) in vec3 aPosition;layout(location=1) in vec3 aParticle;uniform mat4 uVP;uniform float uPixelRatio;
out float vAlpha;out vec3 vWorld;flat out int vEffect;
void main(){
 vec4 p=uVP*vec4(aPosition,1.);gl_Position=p;vWorld=aPosition;vAlpha=aParticle.x;vEffect=int(aParticle.z+.5);
 bool smoke=vEffect==2||vEffect==3||vEffect==5;float scale=vEffect==5?735.:smoke?440.:vEffect==1?230.:150.;
 gl_PointSize=vEffect==6?clamp((8.+4400./max(100.,p.w))*uPixelRatio,8.,54.):
  clamp(aParticle.y*scale/max(1.,p.w)*uPixelRatio,1.,vEffect==5?96.:smoke?33.:12.);
}`;
export const sprayFragment=`#version 300 es
${common}
in float vAlpha;in vec3 vWorld;flat in int vEffect;out vec4 outColor;
void main(){
 vec2 p=gl_PointCoord*2.-1.;p.x*=vEffect==1?1.95:1.04;float r=dot(p,p);if(r>1.)discard;
 float mist=exp(-r*(vEffect==4?2.:3.2))*(1.-smoothstep(.59,1.,r));vec3 color;
 if(vEffect==6){
  // The lens is a physical, depth-tested source, not a HUD dot through waves.
  float halo=exp(-r*4.8)*(1.-smoothstep(.22,1.,r));
  float core=exp(-r*33.);
  outColor=vec4(mix(vec3(.24,.79,.85),vec3(.86,1.,1.),core),vAlpha*clamp(halo*.20+core*.96,0.,1.));
  return;
 }else if(vEffect==4){
  color=mix(vec3(1.,.26,.025),vec3(1.,.85,.29),1.-r);
 }else if(vEffect==5){
  float cloud=fbm(p*2.7+vWorld.xz*.08);
  color=mix(vec3(.021,.022,.024),vec3(.11,.107,.099),cloud)*(.65+.35*uDaylight);
  mist=(1.-smoothstep(.15,.80,r+(cloud-.5)*.24))*(.54+.46*cloud)*(1.-uSeaFog*smoothstep(140.,330.,length(vWorld.xz-uBoat.xy)));
 }else if(vEffect==2||vEffect==3){
  color=(vEffect==2?vec3(.35,.38,.37):vec3(.044,.045,.045))*(.5+.5*uDaylight);
  float breakup=noise(p*2.7+vWorld.xz*.19);
  mist*=.64+.36*breakup;
 }else{
  vec3 light=lamps(shipLocal(vWorld),vec3(0,1,0),vec3(0,1,0),true,false)*(1.-uDaylight);
  color=vec3(.64,.73,.75)*(.20+.80*uDaylight)+light*(vEffect==1?.46:.28);
 }
 outColor=vec4(clamp(color,0.,1.),mist*vAlpha);
}`;

export const foamFragment=`#version 300 es
${common}
in vec3 vWorld;in vec3 vNormal;in vec3 vColor;in vec2 vSurface;in vec3 vLocal;in vec4 vShadow;out vec4 outColor;
void main(){
 if(insideHullWater(vWorld))discard;
 vec2 p=vWorld.xz;
 float density=fbm(p*2.7+vec2(uTime*.04,0.)),edge=1.-smoothstep(.22,1.,abs(vSurface.x));
 vec2 cell=p*8.+vec2(uTime*.11,0.);
 float pores=noise(cell);
 float detail=1.-smoothstep(.31,1.35,length(fwidth(cell)));
 float laceCoverage=mix(.72,mix(.21,1.,smoothstep(.29,.64,pores+density*.12)),detail);
 float alpha=vSurface.y*edge*smoothstep(.19,.62,density)*laceCoverage;
 if(alpha<.015)discard;
 vec3 n=normalize(vNormal),v=normalize(uEye-vWorld);
 float light=.68+.32*max(0.,dot(n,sunDir()));
 vec3 color=vColor*light*(.13+.87*uDaylight)+directLamps(vWorld,n,v)*.1;
 outColor=vec4(finishColor(color,vWorld),alpha);
}`;

export const deckWashFragment=`#version 300 es
${common}
in vec3 vWorld;in vec3 vNormal;in vec3 vColor;in vec2 vSurface;in vec3 vLocal;in vec4 vShadow;out vec4 outColor;
void main(){
 float pooled=mix(uDeckWater.x,uDeckWater.y,smoothstep(-.3,.3,vLocal.z));
 float floorWet=smoothstep(.43,.64,noise(vLocal.xz*vec2(.55,2.6)))*uWeather.z*.019;
 float bow=uBowWash*smoothstep(7.5,10.6,vLocal.x);float amount=pooled+floorWet+bow;if(amount<.001)discard;
 float slope=clamp(uWorkRoll*6.,-.8,.8),flow=abs(slope);
 float front=sin(vLocal.x*.8+vLocal.z*6.-uTime*(slope*5.5));
 float rush=smoothstep(.15,.83,sin(vLocal.x*2.35+uTime*6.+noise(vLocal.xz*1.1)*2.));
 float stream=noise(vec2(vLocal.x*6.,vLocal.z*.75-uTime*slope));
 vec3 n=normalize(vNormal+vec3((stream-.5)*.045,0.,front*.035));
 vec3 view=normalize(uEye-vWorld);
 float sparkle=pow(max(0.,dot(n,normalize(view+sunDir()))),80.);
 vec3 c=vec3(.055,.095,.105)+vec3(.49,.53,.49)*smoothstep(.59,1.,front)*pooled*(1.+flow)*4.+sparkle*.18*uDaylight+bow*rush*vec3(.62,.67,.67)*4.;
 c+=waterLamps(vWorld,n,view)*1.8+directLamps(vWorld,n,view)*(.16+.27*stream);
 outColor=vec4(finishColor(c,vWorld),clamp(amount*6.+pooled*flow+bow*rush*2.,0.,.49));
}`;

export const deckWashVertex=meshVertex.replace('vec4 local=vec4(aPosition*mix(vec3(1.),uRackScale,uInstanced)+aInstance*uInstanced,1.);vec4 p=uModel*local;','vec3 position=aPosition;position.y=1.745+mix(uDeckWater.x,uDeckWater.y,smoothstep(-.3,.3,aPosition.z))*(.7+.3*sin(aPosition.x*3.+uTime*3.));vec4 local=vec4(position,1.);vec4 p=uModel*local;');
