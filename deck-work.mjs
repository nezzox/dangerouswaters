import {cargoHatchTravel} from './cargo-hatch.mjs?v=0.18.118';
import {rackPositions} from './vessel-style.mjs?v=0.18.118';
import {potDropLocal,workingCraneSide} from './crane-style.mjs?v=0.18.118';
import {crewStations} from './crew-stations.mjs?v=0.18.118';
import {deckSign,workX} from './vessel-profile.mjs?v=0.18.118';
import {boatById} from './catalog.mjs?v=0.18.118';
const lerp=(a,b,t)=>t<=0?a:t>=1?b:a+(b-a)*t;
const between=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
export function deckWorkPose(job,boat=null,deckDesign=null){if(!job||!['deploy','haul'].includes(job.kind))return null;const p=Math.max(0,Math.min(1,job.elapsed/job.duration)),side=workingCraneSide(job.layout,job.side),design=deckDesign||boatById(boat?.career?.boat),layout={...design,hauler:job.layout},edge=y=>potDropLocal(layout,side,y),station=crewStations(layout,{...job,kind:'haul',side})[1].target,hand=[station[0],3.1,station[1]];const stored=boat?rackPositions(Math.min(200,(boat.deck||0)+1),design):null,last=stored?.at(-1),slot=last?[last.x,last.y,last.z]:[-4,2.5,0],travelHeight=Math.max(4.7,(stored?.top||0)+1.8,slot[0]>0&&!design.forwardWork?(design.id==='nordvind'?7.5:design.powertrain==='electric'?10.9:14):0),lift=[slot[0],travelHeight,slot[2]];let position,tip=0;const grapple=job.kind==='haul'&&job.grapple,q=grapple?Math.max(0,(p-.3)/.7):p;let hook=null,dragBuoy=null;
 if(grapple&&p<.3){const d=boat?{x:job.x-boat.x,y:job.y-boat.y}:null,b=design,buoy=d?[(d.x*Math.cos(boat.heading)+d.y*Math.sin(boat.heading))*deckSign(b)/(b.length/24),.35,(-d.x*Math.sin(boat.heading)+d.y*Math.cos(boat.heading))/(b.beam/7.6)]:[8,.35,18];if(p<.12){hook=between(hand,buoy,p/.12);hook[1]+=Math.sin(p/.12*Math.PI)*3.;}else{hook=between(buoy,edge(.35),(p-.12)/.18);dragBuoy=[...hook];}return {progress:p,sequence:q,position:[hook[0],-3.2,hook[2]],tip:0,visible:false,craneActive:false,hand,hook,dragBuoy,hatch:0,crabs:false,stage:p<.12?'Throwing hook toward buoy':'Retrieving buoy to hauler'};}
 if(job.kind==='deploy'){position=p<.2?between(slot,lift,p/.2):p<.45?between(lift,edge(travelHeight),(p-.2)/.25):between(edge(travelHeight),edge(-3.2),(p-.45)/.5);}
 else{
  // Use only pots near the working aisle to size the local lift. A forward stow slot
  // needs extra bridge clearance later, not a fully extended crane during the whole haul.
  const holdX=workX(design,-1.9),edgeX=edge(0)[0],lowX=Math.min(edgeX,holdX)-.90,highX=Math.max(edgeX,holdX)+.90;
  const workingHeight=(stored||[]).reduce((height,pot)=>{
   const inAisle=pot.x>=lowX&&pot.x<=highX&&(side>0?pot.z>=-1.45:pot.z<=.55);
   return inAisle?Math.max(height,pot.y+1.72):height;
  },4.95);
  const hold=[holdX,3.9,-.45],highHold=[holdX,workingHeight,-.45],stowHold=[holdX,travelHeight,-.45];
  position=q<.25?between(edge(-3.2),edge(workingHeight),q/.25):
   q<.35?between(edge(workingHeight),highHold,(q-.25)/.1):
   q<.45?between(highHold,hold,(q-.35)/.1):
   q<.8?hold:q<.88?between(hold,stowHold,(q-.8)/.08):
   q<.95?between(stowHold,lift,(q-.88)/.07):between(lift,slot,(q-.95)/.05);
  tip=q>.45&&q<.8?Math.sin((q-.45)/.35*Math.PI)*1.35:0;
 }
 return {progress:p,sequence:q,position,tip,hook,dragBuoy,craneActive:true,visible:job.kind==='haul'||p<.94,hatch:job.kind==='haul'?cargoHatchTravel(q,.35,.47,.82,.96):0,crabs:job.kind==='haul'&&q>.48&&q<.82,stage:job.kind==='deploy'?(p<.2?'Rigging pot':p<.45?'Swinging crane outboard':'Lowering pot'):(q<.25?'Hoisting pot':q<.45?'Swinging over the deck':q<.8?'Emptying into the hold':'Stowing pot')};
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
