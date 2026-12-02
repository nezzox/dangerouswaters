import {recordSounderTransit} from './fishing-log.mjs?v=0.18.120';
import {autologCrabContact,sonarRadius} from './sonar-signal.mjs?v=0.18.120';
import {step} from './simulation.mjs?v=0.18.120';
import {replacementSpeed} from './man-overboard.mjs?v=0.18.120';
import {stepWake} from './wake.mjs?v=0.18.120';
// One scaled clock for movement, fishing, weather, wake and visual animation.
export function advanceVoyage(state,wake,realDt,multiplier=1){if(state.paused)return 0;const elapsed=Math.max(0,Math.min(realDt,.1))*Math.max(1,Math.min(replacementSpeed(state.overboard,multiplier),15)),count=Math.ceil(elapsed/.05-1e-9);let advanced=0;for(let i=0;i<count;i++){if(state.paused)break;const from=state.sonarAutolog?{x:state.x,y:state.y}:null;step(state,elapsed/count);if(from)recordSounderTransit(state,from,autologCrabContact,sonarRadius(state));stepWake(wake,state,elapsed/count);advanced++;}return count?elapsed*advanced/count:0;}
