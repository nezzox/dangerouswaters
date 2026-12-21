import {DUAL_CRANE_DECK_Y,DUAL_CRANE_TIER_GAP} from './dual-deck-crane-art.mjs?v=0.18.136';
import {cranePivotLocal,workingCraneSide} from './crane-style.mjs?v=0.18.132';
import {craneParkPose,deckWorkPose,returningCranePose} from './deck-work.mjs?v=0.18.132';
import {deckCraneRig} from './deck-crane-rig.mjs?v=0.18.136';
import {rackScale} from './vessel-style.mjs?v=0.18.132';

const clamp=v=>Math.max(0,Math.min(1,v));
const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
const diff=(a,b)=>a.map((v,i)=>v-b[i]);
// Closest point of two bounded 3D segments, including fully retracted sleeves.
function segmentDistanceSquared(a,b,c,d){
 const u=diff(b,a),v=diff(d,c),w=diff(a,c);
 const aa=dot(u,u),bb=dot(u,v),cc=dot(v,v),dd=dot(u,w),ee=dot(v,w),k=aa*cc-bb*bb;
 if(aa<1e-8||cc<1e-8){
  const s=aa<1e-8?0:clamp(-dd/aa),t=cc<1e-8?0:clamp(ee/cc);
  const offset=w.map((n,i)=>n+s*u[i]-t*v[i]);
  return dot(offset,offset);
 }
 let s=k>1e-8?clamp((bb*ee-cc*dd)/k):0;
 let t=(bb*s+ee)/cc;
 if(t<0){t=0;s=clamp(-dd/aa);}
 if(t>1){t=1;s=clamp((bb-dd)/aa);}
 const offset=w.map((n,i)=>n+s*u[i]-t*v[i]);
 return dot(offset,offset);
}
export function armClearanceSquared(a,b){
 const as=[[a.base,a.elbow],[a.elbow,a.tip]],bs=[[b.base,b.elbow],[b.elbow,b.tip]];
 let min=Infinity;
 for(const x of as)for(const y of bs)min=Math.min(min,segmentDistanceSquared(...x,...y));
 return min;
}
function upperSwing(lower,base,wanted,preferredOffset){
 const clearance=.69**2;
 const pose=(offset=0,lift=0)=>{
  const tip=[wanted[0],wanted[1]+lift,wanted[2]];
  const rig=deckCraneRig(base,tip,false,false,{minPitch:1.04,maxPitch:1.47,yawOffset:offset});
  return {tip,rig,space:armClearanceSquared(lower,{base,elbow:rig.elbow,tip})};
 };
 const direct=pose();
 if(direct.space>=clearance)return direct;
 // Bias the upper carrier toward its own side only when the two reach
 // lines would touch. The sheave still stays directly above its own pot.
 let best=direct;
 for(const lift of [0,.45,1.05]){
  for(const angle of [1.18*preferredOffset,-1.18*preferredOffset,1.58*preferredOffset,-1.58*preferredOffset]){
   const trial=pose(angle,lift);
   if(trial.space>best.space)best=trial;
   if(trial.space<clearance)continue;
   let low=0,high=1;
   let resolved=trial;
   for(let i=0;i<8;i++){
    const scale=(low+high)*.5,p=pose(angle*scale,lift*scale);
    if(p.space>=clearance){high=scale;resolved=p;}else low=scale;
   }
   return resolved;
  }
 }
 return best;
}
// One fixed mast replaces both stock posts. Keeping the stock starboard landing
// footprint avoids narrowing the sorting-hatch aisle on the compatible hulls.
export function dualCranePose(s,design,mainPose,lastSetSide=1){
 if(!design?.dualDeckCrane)return null;
 const main=s.deckJob,second=s.secondaryDeckJob;
 const parallel=main?.kind==='haul'&&second?.kind==='deploy'&&second.side===-workingCraneSide(design.hauler,main.side)?second:null;
 const setJob=parallel??(main?.kind==='deploy'?main:null);
 const setSide=setJob?workingCraneSide(design.hauler,setJob.side):lastSetSide;
 const pull=cranePivotLocal(design,1),set=[pull[0],pull[1]+DUAL_CRANE_TIER_GAP,pull[2]];
 const takeMain=!!mainPose&&mainPose.craneActive!==false;
 const lowerPose=(takeMain&&main?.kind!=='deploy')?mainPose:null;
 const heightScale=rackScale(design)[1];
 const secondary=parallel&&!parallel.released?deckWorkPose(parallel,s,design):null;
 if(secondary)secondary.job=parallel;
 const upperPose=parallel?secondary:(takeMain&&main?.kind==='deploy'?mainPose:null);
 const requestedUpperReturn=(!upperPose&&returningCranePose(s,design,setSide,s.hour))||
  (!upperPose&&setJob?.released&&returningCranePose({deck:s.deck,deckJob:setJob},design,setSide,s.hour))||null;
 const lowerRest=craneParkPose(design,1),upperRest=craneParkPose(design,-1);
 const tipFor=(pose,rest,upper)=>{
  if(!pose){const [x,y,z]=rest.craneTip;return [x,y+(upper?DUAL_CRANE_TIER_GAP:0),z];}
  const [x,y,z]=pose.position,basic=pose.craneTip??[x,Math.max(6.2,y+1.7*heightScale),z];
  return [basic[0],basic[1]+(upper?DUAL_CRANE_TIER_GAP:0),basic[2]];
 };
 const lowerTip=tipFor(lowerPose,lowerRest,false);
 const lowerRig=deckCraneRig(pull,lowerTip,false,false,{maxPitch:.75});
 const upperTip=tipFor(upperPose??requestedUpperReturn,upperRest,true);
 // The whole upper reach can pass above the lower elbow while still paying
 // out cable to its own independently simulated pot, even when both slews cross.
 if(lowerPose||upperPose||requestedUpperReturn)upperTip[1]=Math.max(upperTip[1],lowerRig.elbow[1]+.84,lowerTip[1]+.84);
 const upperSafe=upperSwing({base:pull,elbow:lowerRig.elbow,tip:lowerTip},set,upperTip,setSide);
 return {lower:{base:pull,tip:lowerTip,rig:lowerRig,pose:lowerPose,rest:lowerRest,main:!!lowerPose},
  upper:{base:set,tip:upperSafe.tip,rig:upperSafe.rig,pose:upperPose??requestedUpperReturn,rest:upperRest,main:!!upperPose&&!parallel,secondary:!!secondary,returning:!!requestedUpperReturn},
  parallel:!!parallel,setSide,clearanceSquared:upperSafe.space,floor:DUAL_CRANE_DECK_Y};
}
