import {geoToWorld,pointInRing} from './world.mjs?v=0.18.132';
import {SERVICE_HARBOR_DEPTHS} from './service-harbor-depth-data.mjs';
function bounds([w,s,e,n]){const a=geoToWorld(w,n),b=geoToWorld(e,s);return [a.x,a.y,b.x,b.y];}
const ring=points=>points.map(p=>geoToWorld(...p));
const zones=SERVICE_HARBOR_DEPTHS.map(z=>({
 extent:bounds(z.bounds),
 areas:z.areas.map(([metres,outer,holes])=>({metres,outer:ring(outer),holes:holes.map(ring)}))
}));
export function serviceHarborDepth(x,y){
 for(const {extent:[left,top,right,bottom],areas} of zones){
  if(x<left||x>right||y<top||y>bottom)continue;
  const found=areas.find(a=>pointInRing(x,y,a.outer)&&!a.holes.some(h=>pointInRing(x,y,h)));
  if(found)return found.metres;
 }
 return null;
}
