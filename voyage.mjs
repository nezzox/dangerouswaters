import {voyageAnimationSpeed} from './harbor-voyages.mjs?v=0.18.137';
import {tickOpg,opgNeedsStep} from './opg-encounter.mjs?v=0.18.132';
import {vesselStats} from './career.mjs?v=0.18.137';
import {recordSounderTransit} from './fishing-log.mjs?v=0.18.132';
import {autologCrabContact,sonarRadius} from './sonar-signal.mjs?v=0.18.137';
import {nearPort,step} from './simulation.mjs?v=0.18.137';
import {replacementSpeed} from './man-overboard.mjs?v=0.18.135';
import {stepWake} from './wake.mjs?v=0.18.132';
// One scaled clock for movement, fishing, weather, wake and visual animation.
export function advanceVoyage(state,wake,realDt,multiplier=1,opgDt=realDt){if(state.paused)return 0;const dt=Math.max(0,Math.min(realDt,.1));if(state.deckJob?.kind==='haul'&&!state.opgTrip)state.opgBoatLength=vesselStats(state).length;if(state.deckJob?.kind==='haul'||opgNeedsStep(state)||state.opgTrip&&state.moored)tickOpg(state,Math.max(0,Math.min(opgDt,1)),{port:nearPort(state)});const elapsed=Math.max(0,Math.min(realDt,.1))*Math.max(1,Math.min(voyageAnimationSpeed(state,replacementSpeed(state.overboard,multiplier)),15)),count=Math.ceil(elapsed/.05-1e-9);let advanced=0;for(let i=0;i<count;i++){if(state.paused)break;const from=state.sonarAutolog?{x:state.x,y:state.y}:null;step(state,elapsed/count);if(from)recordSounderTransit(state,from,autologCrabContact,sonarRadius(state));stepWake(wake,state,elapsed/count);advanced++;}return count?elapsed*advanced/count:0;}
