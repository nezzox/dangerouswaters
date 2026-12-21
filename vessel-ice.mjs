// Gameplay approximation of spray icing, not a vessel-stability model.
export const ICE_STOP = .72;
export const DEICE_SECONDS = 24;
export const iceLevel = n => Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0;
export function iceRate(w, speed = 0, sheltered = false) {
 if (!Number.isFinite(w.temperature)) return 0;
 if (w.temperature >= 0) return -(w.temperature + .5) / 380;
 if (sheltered) return 0;
 const cold = Math.min(1, -w.temperature / 6);
 const spray = Math.min(1, Math.max(0, (w.waves - .6) / 5) * .55 + Math.max(0, (w.wind - 8) / 42) * .32 + Math.abs(speed) * .025);
 return cold * (.001 + spray * .012 + (w.snow || 0) * .003 + (w.rain || 0) * .002);
}

// A voyage hour is 45 simulation seconds. Diesel loads are shown per voyage hour;
// electric heater load is kW and consumes kWh on the existing battery timebase.
const DIESEL_SECONDS_PER_GAME_HOUR=45;
const activeMeltPerSecond=.012;
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
export function heatedDeckStatus(s,stats,w){
 if(s.equipment?.heatedDeck!==true)return {mode:'absent'};
 if(!Number.isFinite(w.temperature)||w.temperature>=0)return {mode:'standby'};
 if(s.paused||s.tow||s.overboard||s.deckJob?.kind==='deice'||s.deckJob?.kind==='damageRepair')return {mode:'suspended'};
 if(!(s.fuel>0)||!(s.hull>0)||['engine','electric'].includes(s.incident?.system)||s.systemDamage?.engine?.stage==='failed')
  return {mode:'unpowered'};
 const cold=clamp(-w.temperature/9,0,1);
 const areaScale=clamp(Math.sqrt(((stats.length||24)*(stats.beam||7))/168),.75,1.65);
 const electric=stats.powertrain==='electric';
 const load=(electric?11+21*cold:.18+.30*cold)*areaScale;
 return {mode:'heating',load,unit:electric?'kW':'L/game h',burnPerSecond:load/(electric?3600:DIESEL_SECONDS_PER_GAME_HOUR)};
}
export function stepDeckIce(s,stats,w,dt,sheltered){
 const heater=heatedDeckStatus(s,stats,w);
 const needed=heater.mode==='heating'?heater.burnPerSecond*dt:0;
 const used=needed>0?Math.min(s.fuel,needed):0,heated=needed>0?used/needed:0;
 if(used>0)s.fuel-=used;
 s.ice=iceLevel(iceLevel(s.ice)+(iceRate(w,s.speed,sheltered)*(1-heated)-activeMeltPerSecond*heated)*dt);
 return heater.mode==='heating'&&(needed===0||heated===1);
}
