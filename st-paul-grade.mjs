// Service dock reference is the center of the surveyed City South Dock face.
export const ST_PAUL_ORIGIN=Object.freeze({lon:-170.28531682963708,lat:57.12556570049353});
const RAD=Math.PI/180;
export const ST_PAUL_EAST_SCALE=Math.cos(53.9034*RAD)/Math.cos(ST_PAUL_ORIGIN.lat*RAD);
// Game-scale terrain, not a survey/elevation model. Dock, road and shed bases share it.
export function stPaulGrade(gameEast,gameSouth){
 const east=gameEast/ST_PAUL_EAST_SCALE;
 return Math.min(22,4.2+Math.max(0,gameSouth-120)*.012+Math.max(0,east-160)*.009);
}
// Points are [world east, height, world south]. Clip first to four disjoint
// exterior strips, keeping the interpolated coarse height along the seam.
export function outsideTerrainTile(vertices,tile){
 const {left,right,top,bottom}=tile;
 if(vertices.every(p=>p[0]<=left)||vertices.every(p=>p[0]>=right)||
  vertices.every(p=>p[2]<=top)||vertices.every(p=>p[2]>=bottom))return [vertices];
 const clip=(poly,i,b,d)=>{
  const out=[];
  for(let n=0;n<poly.length;n++){
   const a=poly[n],z=poly[(n+1)%poly.length];
   const p=(a[i]-b)*d,q=(z[i]-b)*d;
   if(p>=0)out.push(a);
   if(p*q<0){const t=p/(p-q);out.push(a.map((v,k)=>k===i?b:v+(z[k]-v)*t));}
  }
  return out;
 };
 const middle=clip(clip(vertices,0,left,1),0,right,-1);
 const chunks=[clip(vertices,0,left,-1),clip(vertices,0,right,1),clip(middle,2,top,-1),clip(middle,2,bottom,1)];
 return chunks.flatMap(poly=>poly.slice(2).map((_,i)=>[poly[0],poly[i+1],poly[i+2]]));
}
