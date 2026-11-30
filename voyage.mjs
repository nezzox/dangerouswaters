import {step} from './simulation.mjs?v=0.18.100';
import {replacementSpeed} from './man-overboard.mjs?v=0.18.100';
import {stepWake} from './wake.mjs?v=0.18.100';
// One scaled clock for movement, fishing, weather, wake and visual animation.
export function advanceVoyage(state,wake,realDt,multiplier=1){if(state.paused)return 0;const elapsed=Math.max(0,Math.min(realDt,.1))*Math.max(1,Math.min(replacementSpeed(state.overboard,multiplier),15)),count=Math.ceil(elapsed/.05-1e-9);let advanced=0;for(let i=0;i<count;i++){if(state.paused)break;step(state,elapsed/count);stepWake(wake,state,elapsed/count);advanced++;}return count?elapsed*advanced/count:0;}
