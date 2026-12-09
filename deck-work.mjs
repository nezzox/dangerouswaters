import {longwakeGroups} from './longwake.mjs?v=0.18.128';
import {cargoHatchTravel,cargoHatchLocal} from './cargo-hatch.mjs?v=0.18.128';
import {rackPositions} from './vessel-style.mjs?v=0.18.128';
import {hasDualCranes,hasRotaryCrane,isDeepwell,potDropLocal,workingCraneSide} from './crane-style.mjs?v=0.18.128';
import {crewStations} from './crew-stations.mjs?v=0.18.128';
import {deckSign,isLongwake,isSkybridge,isNightglass,NIGHTGLASS_LIFT,SKYBRIDGE_FEED,workX,isSplitBow} from './vessel-profile.mjs?v=0.18.128';
import {boatById} from './catalog.mjs?v=0.18.128';
const lerp=(a,b,t)=>t<=0?a:t>=1?b:a+(b-a)*t;
const between=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
// A straight line from the forward racks to the hauler would sweep the
// suspended load through the central pedestal. Swing around it instead.
export function rotarySwing(a,b,t){
 if(t<=0)return [...a];if(t>=1)return [...b];
 const ease=p=>{const u=Math.max(0,Math.min(1,p));return u*u*(3-2*u);};
 const aa=Math.atan2(a[2],a[0]),ba=Math.atan2(b[2],b[0]),delta=Math.atan2(Math.sin(ba-aa),Math.cos(ba-aa));
 const ar=Math.hypot(a[0],a[2]),br=Math.hypot(b[0],b[2]),mid=Math.min(ar,br,4.6);
 // Retract on the same heading before slewing. This keeps the load a safe
 // distance aft of the wheelhouse even when moving out of a loaded fore rack.
 const angle=aa+delta*ease((t-.18)/.64),radius=t<.18?lerp(ar,mid,ease(t/.18)):lerp(mid,br,ease((t-.82)/.18));
 return [Math.cos(angle)*radius,lerp(a[1],b[1],ease(t)),Math.sin(angle)*radius];
}
export const CRANE_RETURN_SECONDS=1.35;
const returns=new WeakMap();
const smooth=p=>{const t=Math.max(0,Math.min(1,p));return t*t*(3-2*t);};
const SCALE_HEIGHT=design=>1+(design.length-24)*.012;
const LONGWAKE_ROLL_Y=2.61;
const releaseHeight=travel=>lerp(travel,-3.2,(.9-.45)/.5);
const track=SKYBRIDGE_FEED,feedAt=x=>[x,track.y,track.z];
const skyTravel=stored=>Math.max(4.7,(stored?.top||0)+1.8);
const bowLift=NIGHTGLASS_LIFT,bowTravel=4.36,bowLiftY=(job,p,q)=>{
 if(job.kind==='deploy')return lerp(bowLift.bottom,bowLift.top,smooth(p/.215));
 if(q<.91)return bowLift.top;
 if(q<.977)return lerp(bowLift.top,bowLift.bottom,smooth((q-.91)/.067));
 return lerp(bowLift.bottom,bowLift.top,smooth((q-.977)/.023));
};
export function nightglassLiftY(job){
 if(!job||!['deploy','haul'].includes(job.kind)||!(job.duration>0))return bowLift.top;
 const p=Math.max(0,Math.min(1,job.elapsed/job.duration)),q=job.kind==='haul'&&job.grapple?Math.max(0,(p-.3)/.7):p;
 return bowLiftY(job,p,q);
}
const SKY_SET_HANDOFF=.29,SKY_HAUL_POUR=.66,SKY_HAUL_HANDOFF=.81,SKY_HAUL_RETRACT=.84;
const skybridgeStores=job=>!job.seaFind&&!job.lineLost;
export function skybridgeTransfer(job){
 if(!job||!(job.duration>0))return {x:track.aft,door:0};
 const p=Math.max(0,Math.min(1,job.elapsed/job.duration)),q=job.grapple?Math.max(0,(p-.3)/.7):p;
 if(job.kind==='deploy')return {
  x:p<SKY_SET_HANDOFF?lerp(track.aft,track.fore,smooth((p-.055)/.205)):lerp(track.fore,track.aft,smooth((p-.39)/.22)),
  door:smooth(p/.07)*(1-smooth((p-.61)/.10))
 };
 if(job.kind==='haul'&&skybridgeStores(job))return {
  x:q<SKY_HAUL_RETRACT?lerp(track.aft,track.fore,smooth((q-.715)/.085)):lerp(track.fore,track.aft,smooth((q-SKY_HAUL_RETRACT)/.12)),
  door:smooth((q-.685)/.048)*(1-smooth((q-.96)/.04))
 };
 return {x:track.aft,door:0};
}
const skyCraneTip=([x,y,z])=>[x,Math.max(6.2,y+1.05),z];
function skybridgeHandoff(job,design,side,p,q,progress,departing){
 const {x}=skybridgeTransfer(job),pickup=feedAt(track.fore),park=craneParkPose(design,side);
 const receiving=skyCraneTip(pickup),joint=[pickup[0],pickup[1]+1.10/SCALE_HEIGHT(design),pickup[2]];
 const craneTip=between(park.craneTip,receiving,progress);
 const lowered=departing?1-smooth((q-SKY_HAUL_HANDOFF)/.028):smooth((p-.245)/(SKY_SET_HANDOFF-.245));
 const tucked=between(park.position,[receiving[0],receiving[1]-.65,receiving[2]],progress);
 const emptyHook=between(tucked,joint,lowered);
 return {progress:p,sequence:q,position:feedAt(x),tip:0,visible:true,craneActive:true,craneTip,emptyHook,
  feeder:true,suppressSway:true,hatch:0,crabs:false,
  stage:departing?'Stowing pot beneath the bridge':'Feeding next pot from under the bridge'};
}
export function craneParkPose(design,side){
 if(isSplitBow(design))return {position:[7.18,3.65,1.0],craneTip:[7.18,4.52,1.0]};
 if(isNightglass(design))return {position:[7.12,3.55,1.08],craneTip:[7.12,4.35,1.08]};
 if(isDeepwell(design))return {position:potDropLocal(design,side,3.78),craneTip:potDropLocal(design,side,4.55)};
 const dual=hasDualCranes(design),position=hasRotaryCrane(design)?[-3.15,4.35,0]:
  dual?[workX(design,-2.35),3.95,side*2.95]:
  design.hauler==='stern'?[-10.2,4.35,0]:[workX(design,-3.45),4.25,side*2.45];
 return {position,craneTip:[position[0],dual?5.65:design.hullStyle==='ironline'?6.78:6.2,position[2]]};
}
export function beginCraneReturn(vessel,design,side,hour,deck=vessel.deck||0){
 const positions=returns.get(vessel)||{};
 positions[side]={id:design.id,hour,deck};returns.set(vessel,positions);
}
export function returningCranePose(vessel,design,side,hour){
 if(!vessel||!Number.isFinite(hour))return null;
 const event=returns.get(vessel)?.[side];
 const job=vessel.deckJob;
 const resumed=job?.kind==='deploy'&&!job.longwakeFeed&&job.released&&workingCraneSide(design.hauler,job.side)===side;
 const seconds=event&&event.id===design.id?(hour-event.hour)*45:resumed?Math.max(0,job.elapsed-job.duration*.9):Infinity;
 if(seconds<0||seconds>CRANE_RETURN_SECONDS)return null;
 const p=seconds/CRANE_RETURN_SECONDS,rest=craneParkPose(design,side),swing=hasRotaryCrane(design)?rotarySwing:between;
 // Empty hook rises clear of the rail and the stacks, then the boom folds home.
 const count=Math.max(0,event?.deck??vessel.deck??0),stored=rackPositions(Math.min(200,count+1),design),slot=stored.at(-1);
 const travel=isLongwake(design)?LONGWAKE_ROLL_Y:isNightglass(design)?bowTravel:isSkybridge(design)?skyTravel(stored):Math.max(design.hullStyle==='ironline'?7.35:4.7,stored.top+1.8,slot?.x>0&&!design.forwardWork&&!hasRotaryCrane(design)?(design.id==='nordvind'?7.5:design.powertrain==='electric'?10.9:14):0);
 const hook=potDropLocal(design,side,releaseHeight(travel)+1.10/SCALE_HEIGHT(design));
 const safe=[hook[0],Math.max(4.75,rest.position[1],stored.top+.40),hook[2]];
 const raised=[rest.position[0],safe[1],rest.position[2]];
 const position=p<.42?between(hook,safe,smooth(p/.42)):
  p<.79?swing(safe,raised,smooth((p-.42)/.37)):between(raised,rest.position,smooth((p-.79)/.21));
 const workingTip=isSplitBow(design)?4.94:isNightglass(design)?4.56:isDeepwell(design)?4.2:design.hullStyle==='ironline'?6.78:6.2;
 const tipY=Math.max(lerp(workingTip,rest.craneTip[1],smooth((p-.50)/.50)),position[1]+.55);
 return {position,craneTip:[position[0],tipY,position[2]],craneActive:true,visible:false,side};
}
const stringHead=-10.48,stringSpacing=.63,stringY=2.19;
export function longwakeFeedPose(boat,design){
 const work=boat?.longwakeWork,job=boat?.deckJob,active=job?.kind==='deploy'&&job.longwakeFeed;
 if(!isLongwake(design)||work?.mode!=='set'&&!active||!work?.staged&&!active)return null;
 const row=work&&longwakeGroups(boat.pots).find(g=>g[0].longwake.id===work.id),done=(row?.at(-1)?.longwake.order??-1)+1;
 const inventory=boat.deck+(active?1:0),count=Math.min(inventory,work?Math.max(0,work.count-done):1),deck=inventory-count;
 if(!count)return null;
 const p=active?Math.min(1,job.elapsed/job.duration):0,loading=job?.longwakeFeed==='load',rack=loading?rackPositions(inventory,design):null;
 const posed=loading&&p<.42,handoff=loading?.62:0,q=active?smooth((p-handoff)/(.84-handoff)):0;
 const tail=[];const queue=i=>[stringHead+i*stringSpacing,stringY,0];
 let crane=null;
 if(posed){
  const starting=rack.slice(deck).sort((a,b)=>a.x-b.x||a.z-b.z),height=Math.max(4.8,rack.top+1.5);
  for(const [i,r] of starting.entries()){
   const from=[r.x,r.y,r.z],to=queue(i),lift=[r.x,height,r.z],over=[to[0],height,0];
   tail.push({position:p<.15?between(from,lift,smooth(p/.15)):p<.30?between(lift,over,smooth((p-.15)/.15)):between(over,to,smooth((p-.30)/.12)),tip:0});
  }
  const center=tail.reduce((sum,c)=>sum.map((x,k)=>x+c.position[k]/count),[0,0,0]);
  const position=[center[0],center[1]+1.07,center[2]];
  crane={position,craneTip:[position[0],Math.max(6.2,position[1]+.65),position[2]]};
 }else{
  for(let i=0;i<count;i++){
   if(i===0&&active){
    if(job.released)continue;
    const roll=potDropLocal(design,1,LONGWAKE_ROLL_Y),r=smooth((p-handoff)/(.79-handoff)),fall=smooth((p-.79)/.11),
     at=between(queue(0),roll,r);
    at[1]-=fall*4.65;
    tail.push({position:at,tip:r*.42+fall*.85});
   }else tail.push({position:queue(Math.max(0,i-q)),tip:0});
  }
  if(loading&&p<.62){
   const rest=craneParkPose(design,1),from=[queue((count-1)*.5)[0],stringY+1.07,0],u=smooth((p-.42)/.20);
   crane={position:between(from,rest.position,u),craneTip:between([from[0],6.2,0],rest.craneTip,u)};
  }
 }
 return {deck,pots:tail,crane};
}
export function deckWorkPose(job,boat=null,deckDesign=null){if(!job||!['deploy','haul'].includes(job.kind))return null;const p=Math.max(0,Math.min(1,job.elapsed/job.duration)),side=workingCraneSide(job.layout,job.side),design=deckDesign||boatById(boat?.career?.boat),layout={...design,hauler:job.layout},rotary=hasRotaryCrane(layout),swing=rotary?rotarySwing:between,edge=y=>potDropLocal(layout,side,y),station=crewStations(layout,{...job,kind:'haul',side})[1].target,hand=[station[0],3.1,station[1]];const stored=boat?rackPositions(Math.min(200,(boat.deck||0)+1),design):null,last=stored?.at(-1),slot=last?[last.x,last.y,last.z]:[-4,2.5,0],travelHeight=Math.max(design.hullStyle==='ironline'?7.35:4.7,(stored?.top||0)+1.8,slot[0]>0&&!design.forwardWork&&!rotary?(design.id==='nordvind'?7.5:design.powertrain==='electric'?10.9:14):0),lift=[slot[0],travelHeight,slot[2]];let position,tip=0;const grapple=job.kind==='haul'&&job.grapple,q=grapple?Math.max(0,(p-.3)/.7):p;let hook=null,dragBuoy=null;
 if(grapple&&p<.3){const d=boat?{x:job.x-boat.x,y:job.y-boat.y}:null,b=design,buoy=d?[(d.x*Math.cos(boat.heading)+d.y*Math.sin(boat.heading))*deckSign(b)/(b.length/24),.35,(-d.x*Math.sin(boat.heading)+d.y*Math.cos(boat.heading))/(b.beam/7.6)]:[8,.35,18];if(p<.12){hook=between(hand,buoy,p/.12);hook[1]+=Math.sin(p/.12*Math.PI)*3.;}else{hook=between(buoy,isDeepwell(design)?[workX(design,-3.1),.35,side*5.6]:edge(.35),(p-.12)/.18);dragBuoy=[...hook];}return {progress:p,sequence:q,position:[hook[0],-3.2,hook[2]],tip:0,visible:false,craneActive:false,hand,hook,dragBuoy,hatch:0,crabs:false,stage:p<.12?'Throwing hook toward buoy':'Retrieving buoy to hauler'};}
 if(job.kind==='deploy'&&isLongwake(design)&&job.longwakeFeed){
  const loading=job.longwakeFeed==='load'&&p<.42;
  return {progress:p,sequence:q,position:edge(LONGWAKE_ROLL_Y),tip:0,visible:false,craneActive:false,hatch:0,crabs:false,
   stage:loading?'Loading the complete pot line':'Feeding pots over the stern roller'};
 }
 const long=isLongwake(design),sky=isSkybridge(design),night=isNightglass(design),well=isDeepwell(design),throughWell=job.kind==='haul'&&well;
 const skyPotHaul=sky&&job.kind==='haul'&&skybridgeStores(job),pourEnd=night?.72:skyPotHaul?SKY_HAUL_POUR:.8;
 const haulHatch=()=>night?cargoHatchTravel(q,.35,.47,.72,.82):
  skyPotHaul?cargoHatchTravel(q,.35,.47,SKY_HAUL_POUR,SKY_HAUL_HANDOFF):cargoHatchTravel(q,.35,.47,.82,.96);
 if(job.kind==='deploy'&&job.released)return {progress:p,sequence:q,position:edge(releaseHeight(long?LONGWAKE_ROLL_Y:night?bowTravel:sky?skyTravel(stored):travelHeight)),tip:0,visible:false,craneActive:false,hatch:0,crabs:false,stage:'Returning crane'};
 const liftAt=y=>[bowLift.x,y+.62/SCALE_HEIGHT(design),bowLift.z];
 const onLift=(y,stage,hatch=0,visible=true)=>({progress:p,sequence:q,position:liftAt(y),tip:0,visible,craneActive:false,
  feeder:visible,suppressSway:true,hatch,crabs:false,stage});
 if(job.kind==='deploy'){
  if(long){
   const deckRoll=[-10.45,LONGWAKE_ROLL_Y,0],above=[deckRoll[0],travelHeight,0];
   position=p<.18?between(slot,lift,smooth(p/.18)):p<.30?between(lift,above,smooth((p-.18)/.12)):
    p<.38?between(above,deckRoll,smooth((p-.30)/.08)):p<.45?between(deckRoll,edge(LONGWAKE_ROLL_Y),smooth((p-.38)/.07)):between(edge(LONGWAKE_ROLL_Y),edge(-3.2),(p-.45)/.5);
  }else if(night){
   const pickup=liftAt(bowLift.top),raised=[pickup[0],bowTravel,pickup[2]];
   if(p<.215)return onLift(bowLiftY(job,p,q),'Raising pot on the bow lift');
   position=p<.305?between(pickup,raised,smooth((p-.215)/.09)):
    p<.45?between(raised,edge(bowTravel),smooth((p-.305)/.145)):between(edge(bowTravel),edge(-3.2),(p-.45)/.5);
  }else if(sky){
   const height=skyTravel(stored),pickup=feedAt(track.fore),raised=[pickup[0],height,pickup[2]];
   if(p<SKY_SET_HANDOFF)return skybridgeHandoff(job,layout,side,p,q,smooth(p/.235),false);
   position=p<.355?between(pickup,raised,smooth((p-SKY_SET_HANDOFF)/(.355-SKY_SET_HANDOFF))):
    p<.45?between(raised,edge(height),smooth((p-.355)/.095)):between(edge(height),edge(-3.2),(p-.45)/.5);
  }else position=p<.2?between(slot,lift,p/.2):p<.45?swing(lift,edge(travelHeight),(p-.2)/.25):between(edge(travelHeight),edge(-3.2),(p-.45)/.5);
 }
 else{
  // Use only pots near the working aisle to size the local lift. A forward stow slot
  // needs extra bridge clearance later, not a fully extended crane during the whole haul.
  const {x:holdX,z:holdZ}=cargoHatchLocal(design),edgeX=edge(0)[0],lowX=Math.min(edgeX,holdX)-.90,highX=Math.max(edgeX,holdX)+.90;
  const workingHeight=(stored||[]).reduce((height,pot)=>{
   const inAisle=pot.x>=lowX&&pot.x<=highX&&(side>0?pot.z>=-1.45:pot.z<=.55);
   return inAisle?Math.max(height,pot.y+1.72):height;
  },rotary?Math.max(4.95,(stored?.top||0)+1.55):4.95);
  const hold=[holdX,night?3.46:3.9,night||isSplitBow(design)?holdZ:-.45],highHold=[holdX,night?bowTravel:workingHeight,hold[2]],stowHold=[holdX,travelHeight,hold[2]];
  const hoistHeight=night?bowTravel:workingHeight;
  const reeling=long&&job.longwakeHaul&&!grapple;
  if(reeling&&q<.14)return {progress:p,sequence:q,position:between([-20.75,-1.7,0],edge(-1.3),smooth(q/.14)),
   tip:0,visible:true,craneActive:false,feeder:true,suppressSway:true,hatch:0,crabs:false,stage:'Reeling in the connected line'};
  position=q<.25?between(edge(reeling?-1.3:-3.2),edge(hoistHeight),reeling?(q-.14)/.11:q/.25):
   q<.35?swing(edge(hoistHeight),highHold,(q-.25)/.1):
   q<.45?between(highHold,hold,(q-.35)/.1):
   q<.8?hold:q<.88?between(hold,stowHold,(q-.8)/.08):
   q<.95?swing(stowHold,lift,(q-.88)/.07):between(lift,slot,(q-.95)/.05);
  if(night&&q>=.72){
   const pickup=liftAt(bowLift.top),raised=[pickup[0],bowTravel,pickup[2]],hatch=cargoHatchTravel(q,.35,.47,.72,.82);
   if(q>=.91)return onLift(bowLiftY(job,p,q),'Lowering pot into covered storage',hatch,q<.977);
   position=q<.77?between(hold,highHold,smooth((q-.72)/.05)):
    q<.85?between(highHold,raised,smooth((q-.77)/.08)):between(raised,pickup,smooth((q-.85)/.06));
  }
  if(skyPotHaul&&q>=SKY_HAUL_POUR){
   const height=skyTravel(stored),pickup=feedAt(track.fore),raised=[pickup[0],height,pickup[2]],aboveHold=[holdX,height,-.45];
   if(q>=SKY_HAUL_HANDOFF)return skybridgeHandoff(job,layout,side,p,q,1-smooth((q-SKY_HAUL_RETRACT)/.13),true);
   position=q<.702?between(hold,aboveHold,smooth((q-SKY_HAUL_POUR)/(.702-SKY_HAUL_POUR))):
    q<.763?between(aboveHold,raised,smooth((q-.702)/.061)):between(raised,pickup,smooth((q-.763)/.047));
  }
  tip=q>.45&&q<pourEnd?Math.sin((q-.45)/(pourEnd-.45)*Math.PI)*1.35:0;
  // Salvage goes below deck whole, rather than emptying and stowing an owned pot.
  if((throughWell||sky||isSplitBow(design))&&job.seaFind&&q>=.45){
   const below=[holdX,-1.2,hold[2]];
   const position=q<.8?between(hold,below,(q-.45)/.35):between(below,edge(1.4),(q-.8)/.2);
   return {progress:p,sequence:q,position,tip:0,hook,dragBuoy,craneActive:true,visible:q<.8,suppressSway:true,
    hatch:cargoHatchTravel(q,.35,.47,.82,.96),crabs:false,stage:q<.8?'Lowering salvage into the hold':'Salvage secured'};
  }
 }
 return {progress:p,sequence:q,position,tip,hook,dragBuoy,craneActive:true,...(sky?{craneTip:skyCraneTip(position)}:{}),...(sky||night||long||isSplitBow(design)?{suppressSway:true}:{}),...(well?{inWorkingWell:throughWell?q<.25:p>=.45,suppressSway:true}:{}),visible:job.kind==='haul'||p<.94,hatch:job.kind==='haul'?haulHatch():0,crabs:job.kind==='haul'&&!((throughWell||sky||isSplitBow(design))&&job.seaFind)&&q>.48&&q<(night||skyPotHaul?pourEnd:.82),stage:job.kind==='deploy'?(p<.2?'Rigging pot':p<.45?(well?'Swinging over the working well':long?'Feeding pot over the stern roller':'Swinging crane outboard'):(well?'Lowering through the working well':'Lowering pot')):(q<.25?(throughWell?'Hoisting through the working well':'Hoisting pot'):q<.45?'Swinging over the deck':q<pourEnd?'Emptying into the hold':'Stowing pot')};
}

export function netWorkPose(job){if(!job||!['netSet','netHaul'].includes(job.kind))return null;const p=Math.max(0,Math.min(1,job.elapsed/job.duration)),hauling=job.kind==='netHaul';return {progress:p,deployed:hauling?1-p:p,lift:hauling?Math.sin(p*Math.PI)*2.8:.3,drumAngle:(hauling?-1:1)*p*Math.PI*16,stage:hauling?'Hauling net through power block':'Paying out salmon net'};}

export function towedNetPose(s,design=boatById(s?.career?.boat)){
 const job=s?.deckJob,net=s?.nets?.[0],hauling=job?.kind==='netHaul'&&job.towed,setting=job?.kind==='netSet'&&job.towed;
 if(!Number.isFinite(net?.towKg)&&!setting&&!hauling)return null;
 const p=hauling||setting?Math.max(0,Math.min(1,job.elapsed/job.duration)):1;
 const edge=[workX(design,-3.1),3.45,5.7],hold=[workX(design,-1.9),4.35,-.45],raised=[edge[0],5.75,edge[2]];
 const position=!hauling?edge:p<.28?edge:p<.49?between(edge,raised,(p-.28)/.21):p<.62?between(raised,hold,(p-.49)/.13):p<.89?hold:between(hold,edge,(p-.89)/.11);
 return {p,position,craneActive:true,visible:false,spread:setting?p:hauling?Math.max(0,1-p/.36):1,
  bag:hauling&&p>=.28&&p<.9,spill:hauling?Math.max(0,Math.min(1,(p-.62)/.24)):0,
  hatch:hauling?cargoHatchTravel(p,.49,.61,.89,1):0,
  fishKg:hauling?job.catchKg:Math.floor(net?.towKg||0)};
}
