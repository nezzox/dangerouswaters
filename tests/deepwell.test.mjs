import test from 'node:test';
import assert from 'node:assert/strict';
import {BOATS,STARTER} from '../catalog.mjs?v=0.18.121';
import {beginSeaFindRecovery,createGame,handlePot,step} from '../simulation.mjs';
import {heavySeaFind,seaFindWaveLimit,resolveSeaFind} from '../sea-finds.mjs';
import {deckWorkPose} from '../deck-work.mjs';
import {restoreSeason,seasonJSON} from '../saves.mjs';

const fallback={...STARTER,id:'boat-20-10',name:'Deepwell 10',length:72,beam:14,hullStyle:'deepwell',pots:48};
const design=BOATS.find(b=>b.hullStyle==='deepwell')??fallback;
// Exercise the regular catalogue lookup even when the hull catalogue is developed in a different branch.
if(design===fallback)BOATS.push(fallback);
function boat(id=design.id,waves=5.5){
 const s=Object.assign(createGame(),{x:4300,y:-5500,heading:0,paused:false,hour:50,
  realWeather:{value:{waves,wind:12,rain:.2,fog:.1,front:.4,temperature:5}}});
 s.career.boat=id;s.career.nextIncident=1e5;return s;
}
function buoy(s,kind='volkov',roll=.99){
 s.seaFinds={nextAt:s.hour+30,buoy:{x:s.x,y:s.y+30,kind,roll,until:s.hour+24,spotted:true},sold:{},spent:[]};
 return s.seaFinds.buoy;
}
const finish=s=>{for(let i=0;s.deckJob&&i<120;i++)step(s,1,()=>1);assert.equal(s.deckJob,null);};

test('heavy lifts stay available in calmer seas to every vessel and Deepwell extends the limit',()=>{
 assert(heavySeaFind({kind:'volkov'}));
 assert(heavySeaFind({kind:'marked',roll:1}));
 assert(!heavySeaFind({kind:'marked',roll:.28}));
 assert(!heavySeaFind({kind:'logbook',roll:.99}));
 assert.equal(seaFindWaveLimit({kind:'volkov'},STARTER),4.5);
 assert.equal(seaFindWaveLimit({kind:'volkov'},design),8);
 assert.equal(seaFindWaveLimit({kind:'logbook'},STARTER),Infinity);
 const usual=boat(STARTER.id),special=boat(),rough=boat(design.id,8.1),calm=boat(STARTER.id,4.5),light=boat(STARTER.id,5.5);
 for(const s of [usual,special,rough,calm])buoy(s);
 buoy(light,'marked',0);
 assert.equal(beginSeaFindRecovery(usual),false);assert.match(usual.message,/calmer seas/);assert(usual.seaFinds.buoy);
 assert.equal(beginSeaFindRecovery(rough),false);assert.match(rough.message,/Too rough/);assert(rough.seaFinds.buoy);
 assert(beginSeaFindRecovery(calm));assert(beginSeaFindRecovery(light));
 assert(beginSeaFindRecovery(special));assert.match(special.message,/working well/);
 const restored=restoreSeason(JSON.parse(seasonJSON(special)));restored.weatherOverride='rough';restored.paused=false;
 finish(restored);assert.equal(restored.seaFinds.last.kind,'volkov');assert.equal(restored.volkovDeck,1);
 assert.equal(resolveSeaFind(restored),null);
});

test('Deepwell uses the real catch and pot inventory while hoisting vertically through its opening',()=>{
 const s=boat();s.pots=[{x:s.x+5,y:s.y+40,id:1,setAt:1}];
 handlePot(s,1,{lineRandom:()=>1});
 assert(s.deckJob?.grapple);
 const job={...s.deckJob};
 for(let i=0;i<24;i++){
  const q=i/100,p=.3+q*.7;
  const pose=deckWorkPose({...job,elapsed:job.duration*p},s,design);
  assert.equal(pose.inWorkingWell,true);
  assert.deepEqual([pose.position[0],pose.position[2]],[-6.1,0]);
  assert(Number.isFinite(pose.position[1]));
 }
 const transit=deckWorkPose({...job,elapsed:job.duration*.51},s,design);
 assert(!transit.inWorkingWell);assert(transit.position[1]>=4.7);
 const seek=q=>deckWorkPose({...job,elapsed:job.duration*(.3+q*.7)},s,design);
 assert.equal(seek(.1).wellHandoff,0);
 assert(seek(.24).wellHandoff>0);
 assert(seek(.249).position[1]<4.55); // Load stays below the fixed lifting block.
 assert(seek(.261).wellHandoff>.98);
 assert.equal(seek(.263).wellHandoff,undefined); // One stable transfer from the A-frame to the boom.
 const settle=deckWorkPose({...job,elapsed:job.duration*.70},s,design);
 assert.equal(settle.hatch,1);
 const salvage=deckWorkPose({...job,seaFind:true,elapsed:job.duration*.70},s,design);
 assert(salvage.visible);assert.equal(salvage.hatch,1);assert(!salvage.crabs);
 const secured=deckWorkPose({...job,seaFind:true,elapsed:job.duration*.91},s,design);
 assert(!secured.visible);assert(!secured.crabs);
 const pots=s.deck;finish(s);
 assert.equal(s.deck,pots+1);assert.equal(s.pots.length,0);
});
