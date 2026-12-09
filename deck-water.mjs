import {HULL_STATIONS,hullWidthAt,splineStation} from './fenders.mjs?v=0.18.129';
import {fishingHullProfile,FISHING_HULL_STYLES,OFFSHORE_HULL_STYLES,waterOpening,CATAMARAN_HULL_STATIONS} from './vessel-profile.mjs?v=0.18.129';

const hullStyles=[...FISHING_HULL_STYLES,...OFFSHORE_HULL_STYLES];
const submergedFraction=y=>Math.max(0,Math.min(1,(y+1.3)/1.65));
export const hullWaterKind=design=>{
 const index=hullStyles.indexOf(design?.hullStyle);
 return index<0?(design?.rampBow?1:0):index+2;
};
export function insideHullWater([x,y,z],design={}){
 const opening=waterOpening(design);
 if(opening&&x>=opening[0]&&x<=opening[1]&&Math.abs(z)<opening[2])return false;
 if(x < -12||x>12.2||y < -1.3)return false;
 const profile=fishingHullProfile(design),abs=Math.abs(z),width=hullWidthAt(x,design),t=submergedFraction(y);
 if(profile?.hullStyle==='catamaran'&&y<1.17){
  const center=splineStation(CATAMARAN_HULL_STATIONS,x,1),half=splineStation(CATAMARAN_HULL_STATIONS,x,2)*(.62+.38*t);
  return Math.abs(abs-center)<half-.035;
 }
 const keel=profile?.hullStyle==='barge'?.90:profile?.hullStyle==='catamaran'?1:profile?.stations?.length ? .78 : .55;
 const beam=profile&&profile.hullStyle!=='catamaran'?.98:1;
 return abs<width*(keel+(beam-keel)*t)-.035;
}
export const createDeckWater=()=>({port:0,starboard:0});
// A thin draining sheet is separate from the ocean; driven only by rail overtopping.
export function stepDeckWater(water,port,starboard,dt){dt=Math.max(0,Math.min(dt,1.5));for(const [key,excess] of [['port',port],['starboard',starboard]]){const target=Math.min(.09,Math.max(0,excess)*.055),rate=target>water[key]?4:.65;water[key]+=(target-water[key])*(1-Math.exp(-dt*rate));if(water[key]<.00001)water[key]=0;}return water;}

export const createBowImpact=()=>({immersion:null,armed:false,cooldown:0});
// Rising water crossing the bow shoulder triggers once until it clears the hull.
export function stepBowImpact(bow,immersion,dt,exposure,momentum){
 if(dt<=0)return 0;
 const prior=bow.immersion;
 bow.immersion=immersion;
 bow.cooldown=Math.max(0,bow.cooldown-dt);
 if(!exposure||prior===null){bow.armed=immersion<-.18;return 0;}
 if(immersion<-.18)bow.armed=true;
 if(!bow.armed||immersion<.12||bow.cooldown>0)return 0;
 bow.armed=false;
 const rise=(immersion-prior)/dt;
 if(rise<.65)return 0;
 bow.cooldown=2.3;
 return Math.min(1,Math.max(0,(rise-.65)*.20+immersion*.34)*exposure*(.84+.16*momentum));
}

const f=n=>Number(n).toFixed(7);
const spline=(name,stations,component=1,minWidth=.06)=>`
float ${name}(float x){${stations.slice(0,-1).map((row,i)=>{
 const x=row[0],w=row[component],b=stations[i+1][0],v=stations[i+1][component],
  before=stations[Math.max(0,i-1)],after=stations[Math.min(stations.length-1,i+2)],
  m0=(v-before[component])/(b-before[0]),m1=(after[component]-w)/(after[0]-x);
 return `if(x<=${f(b)}){float t=clamp((x-(${f(x)}))/${f(b-x)},0.,1.);return max(${f(minWidth)},(2.*t*t*t-3.*t*t+1.)*${f(w)}+(t*t*t-2.*t*t+t)*${f((b-x)*m0)}+(-2.*t*t*t+3.*t*t)*${f(v)}+(t*t*t-t*t)*${f((b-x)*m1)});}`;
}).join('')}return ${f(stations.at(-1)[component])};}`;
export const hullWaterGLSL=`uniform float uHullRamp;uniform mat4 uHullInverse;uniform vec3 uHullOrigin;uniform vec2 uDeckWater;
${spline('legacyHull',HULL_STATIONS)}
${hullStyles.map(hullStyle=>spline(hullStyle+'Hull',fishingHullProfile({hullStyle}).stations)).join('')}
${spline('demiCenter',CATAMARAN_HULL_STATIONS,1)}
${spline('demiRadius',CATAMARAN_HULL_STATIONS,2,.055)}
float hullHalfWidth(float x){
 ${hullStyles.map((hullStyle,i)=>`if(uHullRamp==${i+2}.) return ${hullStyle}Hull(x);`).join('')}
 if(uHullRamp==1.&&x>=8.)return 2.7;
 return legacyHull(x);
}
vec3 hullLocalPoint(vec3 relative){return (uHullInverse*vec4(relative,0.)).xyz;}
bool waterOpeningAt(vec3 p){
 return ${hullStyles.flatMap((hullStyle,i)=>{const a=waterOpening({hullStyle});return a?[`(uHullRamp==${i+2}.&&p.x>=${f(a[0])}&&p.x<=${f(a[1])}&&abs(p.z)<${f(a[2])})`]:[];}).join('||')};
}
bool insideHullLocal(vec3 p){
 if(waterOpeningAt(p))return false;
 float t=clamp((p.y+1.3)/1.65,0.,1.),lateral=abs(p.z);
 float keel=uHullRamp==3.?.9:uHullRamp==2.?1.:uHullRamp>=4.?.78:.55;
 float beam=uHullRamp>=3.?.98:1.;
 float width=hullHalfWidth(p.x)*mix(keel,beam,t);
 if(uHullRamp==2.&&p.y<1.17){
  lateral=abs(lateral-demiCenter(p.x));
  width=demiRadius(p.x)*mix(.62,1.,t);
 }
 return p.x>=-12.&&p.x<=12.2&&lateral<width-.035&&p.y>=-1.3;
}
bool insideHullWater(vec3 world){if(any(greaterThan(abs(world.xz-uHullOrigin.xz),vec2(47.))))return false;return insideHullLocal(hullLocalPoint(world-uHullOrigin));}
float containOceanCrest(vec3 relative){
 if(any(greaterThan(abs(relative.xz),vec2(47.))))return relative.y;
 vec3 p=hullLocalPoint(relative);
 float edge=max(max(-12.-p.x,p.x-12.2),abs(p.z)-hullHalfWidth(p.x));
 if(uHullRamp==${hullWaterKind({hullStyle:"splitbow"})}.&&waterOpeningAt(p))return relative.y;
 float blend=1.-smoothstep(.05,1.25,edge);
 // Deck wash is rendered separately. Keep the open-water mesh below the deck at its edge.
 return relative.y-max(0.,p.y-1.62)*blend/max(.25,uHullInverse[1][1]);
}`;
