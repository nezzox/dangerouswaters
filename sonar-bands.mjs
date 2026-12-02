import {crabGroundAt,groundPotential} from './fishing-grounds.mjs?v=0.18.124';

// Gameplay interpretation of a sounder, not a physical model of species identification.
export const SONAR_GRADES=[
 {radius:90,samples:12,error:30,interval:2,name:'Basic'},
 {radius:150,samples:20,error:23,interval:1.6,name:'Improved'},
 {radius:240,samples:28,error:16,interval:1.2,name:'Advanced'},
 {radius:360,samples:36,error:10,interval:.8,name:'Survey'},
 {radius:540,samples:48,error:5,interval:.5,name:'Precision'}
];
// Six fixed shades, interpreted against the natural potential of the ground, not
// against the strongest *observed* cell. A fished-out or almost empty patch
// cannot become dark simply because it is the best of several weak readings.
export const SONAR_BAND_COLORS=Object.freeze(['#9fc9a4ac','#7eb88fac','#65a781ac','#499770ac','#2d845aac','#0a6843ac']);
export const AUTOMATION_MIN_BAND=SONAR_BAND_COLORS.length-2;
export function crabSounderBand(strength,point,hour,secret){
 if(secret==='spent')return 0;
 if(secret==='rich')return Math.min(SONAR_BAND_COLORS.length-1,Math.floor(Math.max(0,strength)/100*SONAR_BAND_COLORS.length));
 const ground=crabGroundAt(point,hour);
 const baseline=ground?Math.max(37.5,100*groundPotential(ground,'crab',hour)):100;
 const tier=Math.floor(Math.max(0,strength)/baseline*SONAR_BAND_COLORS.length);
 return Math.min(ground?SONAR_BAND_COLORS.length-1:AUTOMATION_MIN_BAND-1,tier);
}
