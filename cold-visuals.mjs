const bounded=(value,lo,hi,fallback)=>Number.isFinite(value)?Math.min(hi,Math.max(lo,value)):fallback;

// Rendering inputs only: the sea and vessel use the original weather and ice state.
export function surfaceWinter(weather){
 return [bounded(weather.snow,0,1,0),bounded(weather.temperature,-45,35,6)];
}
