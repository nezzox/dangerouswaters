const marketHours=10*24;
export function marketCycle(hour){return Math.max(0,Math.floor((Number.isFinite(hour)?hour:0)/marketHours));}
export function crabMarketHoursRemaining(hour){
 const now=Number.isFinite(hour)?Math.max(0,hour):0;
 return (marketCycle(now)+1)*marketHours-now;
}
export const crabMarketClockHour=s=>s.crabMarketHour??s.worldHour??s.hour;
