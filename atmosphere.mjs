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
