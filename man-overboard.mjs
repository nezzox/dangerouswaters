export const OVERBOARD_NOTICE="The Dangerous Waters has claimed one of your crew. You're obligated to pay for the funeral and a severance to his family.";
const funeralShare=.10;

export function rollOverboard(state,side,random=Math.random,{wind=0,waves=0}={}){
 // Game balance: keep the calm baseline and cap each weather contribution.
 const exposure=(value,calm,rough)=>Math.max(0,Math.min(1,(value-calm)/(rough-calm)));
 const risk=(1+2*exposure(wind,10,42)+2*exposure(waves,.5,5.5))/2500;
 if(state.overboard||random()>=risk)return false;
 state.crewLosses=(state.crewLosses||0)+1;
 state.overboard={phase:'fall',elapsed:0,side:side<0?-1:1};
 state.speed=state.throttle=state.desiredKnots=state.rudder=0;
 state.autopilot=state.skipperMission=null;
 return true;
}

export function settleOverboard(state){
 if(state.overboard?.phase!=='film')return;
 const cost=Math.max(0,state.money)*funeralShare;
 state.money-=cost;
 Object.assign(state.overboard,{phase:'notice',cost});
}

export function dispatchReplacement(state,port){
 if(state.overboard?.phase!=='notice')return;
 const distance=Math.hypot(port.x-state.x,port.y-state.y);
 Object.assign(state.overboard,{phase:'flight',elapsed:0,flightSeconds:Math.max(24,Math.min(90,distance/3500)),x:port.x,y:port.y});
}

export function stepOverboard(state,dt){
 const event=state.overboard;
 if(!event)return false;
 state.speed=state.throttle=state.desiredKnots=state.rudder=0;
 if(event.phase==='fall'||event.phase==='flight')event.elapsed+=dt;
 if(event.phase==='fall'&&event.elapsed>=5)event.phase='film';
 if(event.phase==='flight'&&event.elapsed>=event.flightSeconds+12)state.overboard=null;
 return true;
}


// Compress the open-sea leg while leaving time for a readable approach on camera.
export function replacementProgress(event,target){
 const distance=Math.hypot(target.x-event.x,target.y-event.y);
 const close=Math.min(1,150/Math.max(1,distance));
 const approachStart=Math.max(1,event.flightSeconds-9);
 if(event.elapsed<approachStart)return (1-close)*event.elapsed/approachStart;
 const approach=Math.min(1,(event.elapsed-approachStart)/(event.flightSeconds-approachStart));
 return 1-close*(1-approach)**2;
}


// Keep the visible approach and the crew winch readable even at high game speed.
export const replacementSpeed=(event,multiplier)=>event?.phase==='flight'&&event.elapsed>=event.flightSeconds-9?Math.min(multiplier,2):multiplier;

export function replacementPose(event,boat,deck){
 if(event?.phase!=='flight')return null;
 const u=replacementProgress(event,boat),lowering=Math.max(0,event.elapsed-event.flightSeconds);
 const x=event.x+(deck.x-event.x)*u,y=event.y+(deck.y-event.y)*u;
 const height=deck.height+19+Math.min(25,(1-u)*140);
 return {x,y,height,heading:Math.atan2(boat.y-event.y,boat.x-event.x),
  crewHeight:u<1?null:height-1.5+(deck.height-height+1.5)*Math.min(1,lowering/10)};
}

export function replacementCamera(boat,pose,zoom,aspect){
 const span=Math.hypot(pose.x-boat.x,pose.y-boat.y);
 const u=Math.max(0,Math.min(1,(132-span)/55)),weight=u*u*(3-2*u);
 if(!weight)return null;
 const frame=.95+(span+16)/(78*Math.min(1,Math.max(.3,aspect)));
 return {target:[boat.x+(pose.x-boat.x)*.48*weight,1.8+(pose.height*.43-1.8)*weight,boat.y+(pose.y-boat.y)*.48*weight],
  fit:zoom+Math.max(0,frame-zoom)*weight};
}
