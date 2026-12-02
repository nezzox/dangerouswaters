// Local presentation only. Visibility never changes spawning, charting, loot,
// navigation or the rival position shared between multiplayer clients.
const smooth=(a,b,x)=>{
 const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
 return t*t*(3-2*t);
};
export const seaFogStrength=w=>smooth(.46,.86,w?.fog||0);
const fade=(distance,near,far,fog)=>1-fog*smooth(near,far,distance);
export function rivalReveal(distance,w){
 const fog=seaFogStrength(w);
 return {hull:fade(distance,140,330,fog),lamps:fade(distance,70,185,fog),label:fade(distance,58,125,fog)};
}
export function buoyReveal(distance,w){
 const fog=seaFogStrength(w);
 return {hull:fade(distance,72,172,fog),flash:fade(distance,135,360,fog),label:fade(distance,55,115,fog)};
}
