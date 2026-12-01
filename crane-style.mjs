import {deckSign,workX} from './vessel-profile.mjs?v=0.18.115';
const colors=[[.72,.29,.065],[.74,.57,.18],[.26,.31,.29],[.48,.19,.14],[.32,.38,.41],[.64,.65,.57]];
export const craneColor=design=>colors[design?.id==='nordvind'||!design?.id?0:(Number(/^boat-(\d+)/.exec(design.id)?.[1]||1)%colors.length)];
export const hasDualCranes=design=>design?.hauler==='both';
export const workingCraneSide=(layout,side)=>layout==='port'||layout==='both'&&side===-1?-1:1;
export const nextDeployCrane=(vessel,design)=>workingCraneSide(design.hauler,vessel.nextDeploySide);
export function recordDeployCrane(vessel,design,side){if(hasDualCranes(design))vessel.nextDeploySide=-workingCraneSide(design.hauler,side);}
export const deployDuration=(stats,automatic)=>14/(stats.work*stats.deploy*(automatic?stats.autoSetRate:1)*(hasDualCranes(stats)?2:1));
// Deck-local positions are shared by the animation and world-space release.
export const potDropLocal=(design,side,y=0)=>design.hauler==='stern'?[-13.5,y,0]:[workX(design,-3.1),y,workingCraneSide(design.hauler,side)*5.6];
export function potReleasePoint(vessel,design,side){
 const [x,,z]=potDropLocal(design,side),along=x*deckSign(design)*design.length/24,across=z*design.beam/7.6,c=Math.cos(vessel.heading),s=Math.sin(vessel.heading);
 return {x:vessel.x+along*c-across*s,y:vessel.y+along*s+across*c};
}
