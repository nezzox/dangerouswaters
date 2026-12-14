// Display-only adjustment at the existing standing position; roles and
// operation phases still come from the original crew simulation.
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const rise=(x,a,b)=>{
 const t=clamp((x-a)/(b-a),0,1);
 return t*t*(3-2*t);
};
export function haulingStance(member,pose,workPose,hauling){
 const sequence=workPose?.sequence;
 if(!hauling||member.moving||member.sick||!workPose?.visible||!Number.isFinite(sequence))return null;
 const weight=rise(sequence,.40,.52)*(1-rise(sequence,.68,.82));
 if(weight<.001)return null;
 const controls=pose.action==='controls',side=member.role===1?-1:1;
 return {
  sink:weight*(controls?.025:.051),
  lean:weight*(controls?.065:.146),
  stance:weight*.036,
  lead:weight*(controls?.16:.26),
  knee:weight*(controls?.21:.35),
  arm:weight*(controls?.12:.29),
  headPitch:weight*(controls?-.084:-.16),
  side,
 };
}
