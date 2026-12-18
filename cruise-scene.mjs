import {nearbyCruiseTraffic} from './cruise-traffic.mjs?v=0.18.132';
import {seaFogStrength} from './maritime-fog.mjs?v=0.18.132';
import {createBuoyancy,hullWaveTarget,stepBuoyancy} from './buoyancy.mjs?v=0.18.132';

// Lazy GPU upload only when seen. Cruises are scenic; they never join the
// player/OPG collision fleet, block a route or occupy a service berth.
export function createCruiseScene({mesh,decode,transform,surfaceHeight,contactMaterial,drawMesh,running}){
 const models=new Map(),bodies=new Map();
 let passes=[];
 const load=kind=>kind==='liner'?import('./cruise-gulf-meridian-data.mjs?v=0.18.132'):import('./cruise-expedition-data.mjs?v=0.18.132');
 function ensureModel(kind){
  let entry=models.get(kind);
  if(!entry){
   entry={mesh:null};
   models.set(kind,entry);
   load(kind).then(({positions,skin})=>{if(running())entry.mesh=mesh(decode(positions,skin));})
    .catch(error=>console.error('Offshore cruise model unavailable',error));
  }
  return entry.mesh;
 }
 return {
  prepare(s,w,t,dt){
   const active=new Set(),fog=seaFogStrength(w);
   passes=[];
   if(!s||!Number.isFinite(s.x)||!Number.isFinite(s.y))return;
   for(const ship of nearbyCruiseTraffic(s)){
    active.add(ship.id);
    // Large, elevated silhouettes carry farther than fishing boats. Fog is
    // presentation only and does not change the active route or shared clock.
    const fade=Math.max(0,Math.min(1,(ship.distance-280)/730));
    const opacity=ship.opacity*(1-fog*fade*fade*(3-2*fade));
    if(opacity<.005)continue;
    const boat=ensureModel(ship.model);
    let entry=bodies.get(ship.id);
    if(!entry){
     entry=createBuoyancy(surfaceHeight(ship.x,ship.y,t,w.waves));
     bodies.set(ship.id,entry);
    }
    const dimensions={length:ship.length,beam:ship.beam};
    stepBuoyancy(entry,hullWaveTarget(ship,dimensions,(x,z)=>surfaceHeight(x,z,t,w.waves)),s.paused?0:dt,dimensions);
    if(!boat)continue;
    // The int16 mesh pool stores a 1:10 version of the Blender model.
    const matrix=transform(ship.x,entry.height,ship.y,ship.heading,entry.pitch*.45,entry.roll*.45);
    for(const i of [0,1,2,4,5,6,8,9,10])matrix[i]*=10;
    passes.push({boat,matrix,opacity});
   }
   for(const id of bodies.keys())if(!active.has(id))bodies.delete(id);
  },
  draw(p){
   for(const {boat,matrix,opacity} of passes){
    if(opacity<.24&&p.u?.uContact==null)continue;
    contactMaterial(p,opacity);
    drawMesh(p,boat,matrix);
    contactMaterial(p,1);
   }
  }
 };
}
