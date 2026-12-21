export const OVERBOARD_NOTICE="The Dangerous Waters has claimed one of your crew. You're obligated to pay for the funeral and a severance to his family.";
const funeralShare=.10;
const approachSeconds=12,run=2200;
export const REPLACEMENT_HOVER=12,REPLACEMENT_DEPARTURE=14;
const unit=n=>Math.max(0,Math.min(1,n));


export function overboardRisk({wind=0,waves=0}={}){
 // Game balance: keep the calm baseline and cap each weather contribution.
 const exposure=(value,calm,rough)=>Math.max(0,Math.min(1,(value-calm)/(rough-calm)));
 return (1+2*exposure(wind,10,42)+2*exposure(waves,.5,5.5))/2500;
}
export function rollOverboard(state,side,random=Math.random,weather){
 if(state.overboard||random()>=overboardRisk(weather))return false;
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
 if(event.phase==='flight'&&event.elapsed>=event.flightSeconds+REPLACEMENT_HOVER+REPLACEMENT_DEPARTURE)state.overboard=null;
 return true;
}


// Keep the near-vessel sequence readable even at high game speed.
export const replacementSpeed=(event,multiplier)=>event?.phase==='flight'&&event.elapsed>=event.flightSeconds-approachSeconds?Math.min(multiplier,2):multiplier;

export function replacementPose(event,boat,deck){
 if(event?.phase!=='flight')return null;
 const sinceArrival=event.elapsed-event.flightSeconds;
 const stage=sinceArrival<0?'approach':sinceArrival<REPLACEMENT_HOVER?'lower':'depart';
 const u=unit(1+sinceArrival/approachSeconds),out=unit((sinceArrival-REPLACEMENT_HOVER)/REPLACEMENT_DEPARTURE);
 // Cross the side of the view, not the horizon: both ends clear even the widest zoom.
 const length=Math.hypot(62,36),side=62*(event.x-boat.x)-36*(event.y-boat.y)<0?-1:1;
 const dx=62/length*side,dy=-36/length*side;
 const pastApproach=Math.max(0,-sinceArrival-approachSeconds)/Math.max(1,event.flightSeconds-approachSeconds);
 const distance=stage==='approach'?run*((1-u)**2+pastApproach):stage==='depart'?-run*out**2:0;
 const height=deck.height+19+Math.min(28,Math.abs(distance)*.12);
 const crewHeight=stage==='lower'?height-1.5+(deck.height-height+1.5)*unit(sinceArrival/10):null;
 return {x:deck.x+dx*distance,y:deck.y+dy*distance,height,heading:Math.atan2(-dy,-dx),crewHeight,stage};
}

export function replacementCamera(boat,pose,zoom,aspect){
 const span=Math.hypot(pose.x-boat.x,pose.y-boat.y);
 const u=Math.max(0,Math.min(1,(132-span)/55)),weight=u*u*(3-2*u);
 if(!weight)return null;
 const frame=.95+(span+16)/(78*Math.min(1,Math.max(.3,aspect)));
 return {target:[boat.x+(pose.x-boat.x)*.48*weight,1.8+(pose.height*.43-1.8)*weight,boat.y+(pose.y-boat.y)*.48*weight],
  fit:zoom+Math.max(0,frame-zoom)*weight};
}
