import test from 'node:test';
import assert from 'node:assert/strict';
import {BOATS,STARTER,boatById} from '../catalog.mjs';
import {createGame,handlePot,step} from '../simulation.mjs';
import {beginCraneReturn,craneParkPose,CRANE_RETURN_SECONDS,deckWorkPose,returningCranePose} from '../deck-work.mjs?v=0.18.129';
import {deckCraneRig} from '../deck-crane-rig.mjs';
import {createCrew,commandCrew,stepCrew,crewPose} from '../crew.mjs';
import {hasRotaryCrane,cranePivotLocal,isDeepwell,workingCraneSide} from '../crane-style.mjs';
import {deckSign,fishingHullProfile,FULL_CIRCLE_CABIN_OUTLINE,isNightglass,isSplitBow,waterOpening} from '../vessel-profile.mjs';
import {hullWidthAt} from '../fenders.mjs';
import {deckHardware,potBounds,rackPositions} from '../vessel-style.mjs';

const optionsFor=b=>['both','rotary'].includes(b.hauler)?[-1,1]:[workingCraneSide(b.hauler)];
const lengthBetween=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const within=(p,bounds)=>p[0]>=bounds.min[0]&&p[0]<=bounds.max[0]&&p[2]>=bounds.min[2]&&p[2]<=bounds.max[2];
const along=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const withinDeck=(b,x,z)=>x>-12&&x<12.2&&Math.abs(z)<hullWidthAt(x*deckSign(b),b)+.06;

// Sweep every hull, every available crane side and three rack tiers. Check
// the swept path of the whole vertical cable, not only its top or its hook.
test('all fishing hulls: release-to-park is continuous, unloaded and clear of rails, racks and fittings',()=>{
 const hulls=[STARTER,...BOATS.filter(b=>b.hullStyle!=='harborhand')];
 let trails=0;
 for(const b of hulls)for(const side of optionsFor(b))for(const deck of [0,b.pots-1,b.pots+36-1]){
  const vessel={deck},hour=112.35,info=`${b.name} / side ${side} / ${deck} pots`;
  const well=isDeepwell(b)||isSplitBow(b)?waterOpening(b):null;
  const inWell=(x,z)=>well&&x>well[0]&&x<well[1]&&Math.abs(z)<well[2];
  const fittings=[...rackPositions(deck,b).map(potBounds),...deckHardware(b).solid.filter(box=>!well||box.max[1]!==18)];
  // The actual well curb is a thin lip, not the tall no-walking prism.
  if(well){const [lo,hi,z]=well;
   for(const side of [-1,1])fittings.push({min:[lo,1.6,side*z-.08],max:[hi,2.28,side*z+.08]});
   for(const x of isSplitBow(b)?[lo]:[lo,hi])fittings.push({min:[x-.08,1.6,-z],max:[x+.08,2.28,z]});
  }
  const cabin=fishingHullProfile(b)?.cabin,park=craneParkPose(b,side),base=cranePivotLocal(b,side);
  const outsideMount=fittings.filter(box=>!within(base,box)||box.max[1]<base[1]-.1);
  assert(withinDeck(b,park.position[0],park.position[2]),info+' parks safely inboard');
  const release=deckWorkPose({kind:'deploy',layout:b.hauler,side,elapsed:9,duration:10},vessel,b);
  beginCraneReturn(vessel,b,side,hour);
  const get=p=>returningCranePose(vessel,b,side,hour+p*CRANE_RETURN_SECONDS/45);
  const first=get(0),last=get(1-1e-8),rise=get(.42);
  assert.deepEqual(first.position.map((v,i)=>i===1?0:v),release.position.map((v,i)=>i===1?0:v),info);
  const worldVerticalScale=1+(b.length-24)*.012;
  assert(Math.abs(first.position[1]-release.position[1]-1.10/worldVerticalScale)<1e-9,info+' cable attaches to the just-released pot');
  assert(rise.position[1]>first.position[1]+3,info+' lifts the empty hook');
  assert(lengthBetween(last.position,park.position)<1e-8,info+' parks exactly');
  assert(lengthBetween(last.craneTip,park.craneTip)<1e-8,info+' settles the jib');
  assert.equal(get(1.05),null,info+' stops returning');
  for(const p of [.42,.5,.79]){
   const before=get(p-1e-5),after=get(p+1e-5);
   assert(lengthBetween(before.position,after.position)<.006,info+' hook discontinuity at '+p);
   assert(lengthBetween(before.craneTip,after.craneTip)<.006,info+' boom discontinuity at '+p);
  }
  for(let n=0;n<121;n++){
   const p=n/121;
   const pose=get(p),[x,y,z]=pose.position;
   assert.equal(pose.visible,false,info+' returned hook must be unloaded');
   assert.equal(pose.side,side,info);
   assert([...pose.position,...pose.craneTip].every(Number.isFinite),info);
   assert(pose.craneTip[1]-y>=.55-1e-8,info+' cable remains under the boom');
   if(withinDeck(b,x,z)&&!inWell(x,z))assert(y>3.15,info+' cable crosses a rail too low');
   for(const box of fittings)if(within(pose.position,box))
    assert(y>box.max[1]+.06,info+' cable clips a fitting or stack at '+p+' '+JSON.stringify(box));
   if(cabin&&x>cabin.aft&&x<cabin.bow&&Math.abs(z-cabin.z)<cabin.halfWidth)
    assert(y>cabin.roof+.1,info+' hook enters the house');
   // The mounting joint may touch its own support. Otherwise sample the
   // same jib segments the renderer draws, including the space above racks.
   if(n%4===0){
    const joints=[base,deckCraneRig(base,pose.craneTip,hasRotaryCrane(b),isDeepwell(b)||isNightglass(b)||isSplitBow(b)).elbow,pose.craneTip];
    for(let i=1;i<joints.length;i++)for(let j=1;j<=6;j++){
     const point=along(joints[i-1],joints[i],j/6);
     for(const box of outsideMount)if(within(point,box))
      assert(point[1]>box.max[1]+.06,info+' jib clips a fitting or stack at '+p+' '+JSON.stringify(box));
    }
   }
  }
  trails++;
 }
 assert.equal(hulls.length,BOATS.length+1-BOATS.filter(b=>b.hullStyle==='harborhand').length);
 assert(trails>800,'coverage includes single-crane, dual-crane and rotary sides');
});
test('the simulation starts the shared render event at release and the crane keeps returning after the job ends',()=>{
 const examples=[['nordvind',1],['boat-13-10',1],['boat-3-10',1],['boat-3-10',-1],['boat-23-10',1]];
 for(const [id,side] of examples){
  const s=createGame();Object.assign(s,{paused:false,x:-32000,y:-44000,heading:0,weatherOverride:'calm',nextDeploySide:side});
  s.career.boat=id;s.career.nextIncident=1e9;s.deck=8;
  const design=boatById(id);
  assert(!returningCranePose(s,design,side,s.hour));
  handlePot(s);
  const job=s.deckJob;
  assert.equal(job.kind,'deploy');
  for(let i=0;i<1000&&s.deckJob&&!job.released;i++)step(s,.025,()=>1);
  assert(job.released,id);
  assert.equal(deckWorkPose(job,s).visible,false,id);
  const initialReturn=returningCranePose(s,design,side,s.hour);
  assert(initialReturn,id);
  if(design.hauler==='both')assert.equal(returningCranePose(s,design,-side,s.hour),null);
  for(let i=0;i<1000&&s.deckJob;i++)step(s,.025,()=>1);
  assert.equal(s.deckJob,null,id);
  assert.equal(s.pots.length,1,id);
  assert(job.elapsed>=job.duration&&job.elapsed<=job.duration+.051,id+' job timing unchanged');
  const returnAfterJob=returningCranePose(s,design,side,s.hour);
  const sinceRelease=(s.hour-job.released.at)*45;
  if(design.hauler==='both')assert(sinceRelease<CRANE_RETURN_SECONDS,id+' fast twin job ends while its hook is still returning');
  assert.equal(!!returnAfterJob,sinceRelease<=CRANE_RETURN_SECONDS,id+' visual time is independent of the job duration');
  if(returnAfterJob)assert(lengthBetween(initialReturn.position,returnAfterJob.position)>.3,id);
  assert.equal(returningCranePose(s,design,side,s.hour+.04),null,id);
 }
});
test('Full Circle crane operator is present from the start on both sides, even after a long watch',()=>{
 for(const id of ['boat-23-1','boat-23-10'])for(const side of [-1,1]){
  const b=boatById(id),crew=createCrew(),deck=b.pots+36;
  for(let i=0;i<110;i++)stepCrew(crew,1,1,{design:b,deck,speed:5});
  const operation={kind:'deploy',layout:'rotary',side,duration:2,elapsed:0};
  commandCrew(crew,'deploy',{design:b,deck,operation});
  stepCrew(crew,.1,1,{design:b,deck,operation});
  const operator=crew.members[0];
  assert.equal(operator.task,'crane');
  assert.equal(operator.hidden,false);
  assert(operator.working);
  assert.equal(crewPose(operator,1,1,operation).action,'controls');
  assert.deepEqual([operator.x,operator.z],[1.38,1.42]);
 }
});

test('Full Circle wheelhouse fills the foredeck but stays inside its hull outline',()=>{
 const b=boatById('boat-23-10'),profile=fishingHullProfile(b);
 assert(profile.cabin.halfWidth>3);
 assert(profile.cabin.bow>11.5);
 for(let i=0;i<FULL_CIRCLE_CABIN_OUTLINE.length;i++){
  const [x,z]=FULL_CIRCLE_CABIN_OUTLINE[i], [xx,zz]=FULL_CIRCLE_CABIN_OUTLINE[(i+1)%FULL_CIRCLE_CABIN_OUTLINE.length];
  for(let n=0;n<=20;n++){
   const p=n/20,ax=x+(xx-x)*p,az=z+(zz-z)*p;
   assert(Math.abs(az)<hullWidthAt(ax,b),ax+'/'+az);
  }
 }
 for(const pot of rackPositions(b.pots+36,b))assert(potBounds(pot).max[0]<profile.cabin.aft);
});
