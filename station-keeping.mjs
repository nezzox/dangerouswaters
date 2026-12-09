import {engineLimit} from './storm-systems.mjs?v=0.18.128';

export const STATION_KEEPING_WAVE_LIMIT=5.5;
export const supportsStationKeeping=stats=>stats.hullStyle==='stillwater'||/^boat-22-\d+$/.test(stats.id);
const active=new WeakMap();

// A live helm control, never restored from a save or transferred to another vessel.
export const stationKeepingActive=(state,stats)=>active.get(state)===stats.id;
export function stationKeepingBlock(state,stats,weather,sheltered){
 if(!supportsStationKeeping(stats))return 'Station keeping is only fitted on Stillwater.';
 if(state.moored||sheltered||state.tow||state.overboard||state.deckJob&&!['deploy','haul'].includes(state.deckJob.kind))return 'Station keeping is available offshore during pot work.';
 if(!Number.isFinite(weather.waves)||weather.waves>=STATION_KEEPING_WAVE_LIMIT)return 'Station keeping unavailable in seas of 5.5 m or higher.';
 if(state.fuel<=0||state.hull<=0||state.incident?.system==='engine'||!engineLimit(state))return 'Station keeping needs working propulsion and fuel.';
 if(state.autopilot||state.skipperMission||Math.abs(state.desiredKnots||0)>.01||Math.abs(state.rudder||0)>.01||Math.abs(state.speed||0)>.35)return 'Stop the vessel and center the rudder to hold position.';
 return '';
}
export function stopStationKeeping(state){return active.delete(state);}
export function tickStationKeeping(state,stats,weather,sheltered){
 if(!active.has(state))return false;
 if(!stationKeepingActive(state,stats)||stationKeepingBlock(state,stats,weather,sheltered)){stopStationKeeping(state);return false;}
 return true;
}
export function toggleStationKeeping(state,stats,weather,sheltered){
 if(stationKeepingActive(state,stats)){stopStationKeeping(state);return 'Station keeping disengaged.';}
 const reason=stationKeepingBlock(state,stats,weather,sheltered);
 if(reason)return reason;
 active.set(state,stats.id);return 'Station keeping engaged. The thrusters use extra diesel.';
}
export function stationKeepingLoad(weather){
 // Equivalent propulsion load of the thrusters; holding heading does not command ahead speed.
 return Math.min(.60,.17+.050*weather.waves+.004*Math.max(0,Number(weather.wind)||0));
}
