import {WORLD_LAND,isCoastEdge} from './world.mjs?v=0.18.132';
// A water-only canvas clip: outer viewport minus land, retaining geographic holes.
// The caller owns save/restore so symbols can be drawn normally after habitat shading.
export function clipChartWater(context,point,width,height){context.beginPath();context.rect(0,0,width,height);for(const land of WORLD_LAND)for(const ring of [land.outer,...land.holes]){for(let i=0;i<ring.length;i++){const p=point(ring[i].x,ring[i].y);if(i)context.lineTo(p.x,p.y);else context.moveTo(p.x,p.y);}context.closePath();}context.clip('evenodd');}

// Land rings close for filling, but the join between regional datasets is not
// a coastline. Stroke only actual shore segments on charts and the 2D view.
export function drawCoastLand(context,point,visible=()=>true){
 for(const land of WORLD_LAND){
  if(!visible(land))continue;
  const rings=[land.outer,...land.holes].map(ring=>ring.map(p=>point(p.x,p.y)));
  context.beginPath();
  for(const ring of rings){
   ring.forEach((p,i)=>i?context.lineTo(p.x,p.y):context.moveTo(p.x,p.y));
   context.closePath();
  }
  context.fill('evenodd');
  context.beginPath();
  [land.outer,...land.holes].forEach((ring,r)=>{
   const points=rings[r];
   context.moveTo(points[0].x,points[0].y);
   for(let i=1;i<points.length;i++){
    const p=points[i];
    if(isCoastEdge(ring[i-1],ring[i]))context.lineTo(p.x,p.y);
    else context.moveTo(p.x,p.y);
   }
  });
  context.stroke();
 }
}
