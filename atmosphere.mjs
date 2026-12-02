// Art-directed northern light, using the same clock in local play and multiplayer.
// This is a lighting palette, not a calendar/latitude-dependent sun simulation.
export function atmosphereAt(hour){
 const cycle=((Number.isFinite(hour)?hour:12)-6)%24;
 const angle=((cycle+24)%24)*Math.PI/12;
 const altitude=Math.sin(angle),east=Math.cos(angle);
 const length=Math.hypot(east,altitude*.84,-.36);
 const phase=Math.min(1,Math.abs(altitude)/.42);
 return [east/length,altitude*.84/length,-.36/length,1-phase*phase*(3-2*phase)];
}

// Traverse the shortest solar arc at a bounded speed on a host handoff or a
// time skip. The actual season/market counters are not touched.
export function createLightClock(){
 const arc=(a,b)=>((a-b+12)%24+24)%24-12;
 let shown,last,previous,steadyAt=-Infinity;
 return (hour,now)=>{
  if(!Number.isFinite(hour))return shown??12;
  if(shown===undefined){shown=previous=hour;last=now;return shown;}
  const elapsed=Math.max(0,Math.min(.1,(now-last)/1000));
  last=now;
  // A transient leadership change can alternate two valid but distant skies.
  if(Math.abs(arc(hour,previous))>1.5)steadyAt=now+1200;
  previous=hour;
  if(now<steadyAt)return shown;
  const delta=arc(hour,shown),limit=elapsed*.65;
  shown+=Math.max(-limit,Math.min(limit,delta));
  return shown;
 };
}
