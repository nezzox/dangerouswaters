import {boatById} from './catalog.mjs?v=0.18.132';
import {QUAY,restoreBerth,serviceOnlyQuayAt} from './harbor.mjs?v=0.18.132';

export const DUAL_CRANE_PRICE=150000000;
export const DUAL_CRANE_WAVE_LIMIT=4.8;

// Only factory twin-hauler hulls with two existing deck lanes are safe
// retrofit candidates. Specialized deck gear keeps its native geometry.
export function dualCraneCompatible(hull){
 return hull?.hauler==='both'&&!hull.hullStyle&&!hull.rampBow&&
  hull.length>=32&&hull.beam>=9&&hull.crew>=4;
}
export function dualCraneInstalled(holder,hull=boatById(holder?.career?.boat??holder?.boat)){
 return holder?.dualDeckCrane===true&&holder.potLauncher?.mounted!==true&&dualCraneCompatible(hull);
}
export function dualCranePurchaseBlock(s){
 if(!dualCraneCompatible(boatById(s.career?.boat)))return 'Dual crane requires a conventional twin-hauler vessel.';
 if(s.potLauncher?.mounted===true)return 'Remove the Pot Launcher before fitting the dual crane.';
 if(!s.moored||serviceOnlyQuayAt(s)||Math.hypot(s.x-QUAY.x,s.y-QUAY.y)>350||
  Math.hypot(s.x-s.moored.x,s.y-s.moored.y)>1||!restoreBerth(s.moored,s.career?.boat))
  return 'Moor at Dutch Harbor to fit the dual crane.';
 if(s.pots?.length||s.nets?.length)return 'Recover all fishing gear before fitting the dual crane.';
 return '';
}
