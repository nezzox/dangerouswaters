const clamp=n=>Math.max(0,Math.min(1,n));
const smooth=n=>{const t=clamp(n);return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
export function diverStaging(pose,side=1,workX=-4){
 if(!pose||!Number.isFinite(pose.progress))return null;
 const direction=side<0?-1:1,progress=clamp(pose.progress),people=[];
 const z=direction*5.45,deck=1.77;
 if(pose.phase==='divers-entering'){
  for(let i=0;i<3;i++){
   const part=clamp((progress-i*.17)/.54),x=workX+(i-1)*.92;
   if(part>=.95)continue;
   const walk=smooth(part/.42),jump=clamp((part-.42)/.51);
   people.push({x,y:deck+Math.sin(jump*Math.PI)*.65-jump*3.1,z:direction*(1.60+walk*1.57+jump*2.35),
    angle:direction*Math.PI/2,lean:jump*.8,step:Math.sin(walk*21)*.40*(1-jump),recovery:false});
  }
  return {people,splash:Math.max(0,Math.sin(progress*3*Math.PI))**2};
 }
 if(pose.phase==='divers-down')return {people,splash:.22+.12*Math.sin(progress*230)};
 if(pose.phase==='divers-recovering'){
  const swingOut=smooth(progress/.16),lift=smooth((progress-.18)/.59),swingIn=smooth((progress-.78)/.22);
  const x=workX+.13,sideTravel=mix(direction*2.1,z,swingOut)*(1-swingIn)+direction*2.22*swingIn;
  const y=mix(-.83,deck+.48,lift)-.48*swingIn;
  for(let i=0;i<3;i++)people.push({x:x+(i-1)*.46,y:y-i*.14,z:sideTravel+(i-1)*.12,angle:direction*Math.PI/2,lean:-.27,step:0,recovery:true});
  return {people,crane:{position:[x,y+1.00,sideTravel],craneTip:[x,5.75,sideTravel],hatch:0,craneActive:true},splash:1-smooth(progress/.43)};
 }
 return null;
}
