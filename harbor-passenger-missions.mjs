import {vesselStats} from './career.mjs?v=0.18.132';
import {crabGroundAt} from './fishing-grounds.mjs?v=0.18.132';
import {BERTH} from './harbor.mjs?v=0.18.132';
import {overboardRisk} from './man-overboard.mjs?v=0.18.135';
import {seaLane} from './navigation.mjs?v=0.18.132';
import {clearWater,inWorld} from './world.mjs?v=0.18.132';

// Fictional mission timings in game units. This module is not a diving guide.
export const DIVE_TRAINING_HOURS=36,DIVE_DEPLOY_SECONDS=8,DIVE_RECOVERY_SECONDS=11;
const DIVE_SITE_RANGE=145,DEPTH_FLOOR=95,DIVE_LOCKS=new Set(['divers-entering','divers-down','divers-recovering']);
const first=['Mina','Sasha','Quinn','Talia','Alex','Juno','Noa','Sol','Mika','Casey','Rowan','Ari','Rory','Sam','Dani','Nico'];
const last=['Park','Vale','Moss','Aalto','Chen','Nordin','Reed','Bell','Rossi','Okafor','Patel','Winter'];
const stories=[
 ['A weather presenter filming what never makes it onto the studio map.','En väderpresentatör som filmar det som aldrig syns på studions väderkartor.'],
 ['A seafood reviewer following the catch all the way from pot to plate.','En matrecensent som följer fångsten hela vägen från tina till tallrik.'],
 ['A city photographer swapping neon lights for a night on the Bering Sea.','En stadsfotograf som byter neonskyltarna mot en natt på Berings hav.'],
 ['A travel vlogger following a grandparent’s old harbor diary.','En resevloggare som följer sin mor- eller farförälders gamla hamndagbok.'],
 ['A radio host collecting the sounds of a working deck.','En radioprofil som samlar ljuden från ett arbetande fartygsdäck.'],
 ['A former skate-video editor filming a piece about people who work through storms.','En tidigare skatefilmare som gör ett reportage om människor som jobbar i stormar.'],
 ['A food creator promised a real fishing trip instead of another studio shoot.','En matprofil som har lovats en riktig fisketur i stället för ännu en studioinspelning.'],
 ['An amateur mapmaker recording unglamorous harbor jobs before dawn.','En amatörkartograf som dokumenterar hamnjobb före gryningen.'],
 ['An outdoor streamer making an episode about why pulling pots takes patience.','En friluftsstreamer som gör ett avsnitt om tålamodet som krävs för att hala tinor.'],
 ['A documentary host working on a series about families who fish the Aleutians.','En dokumentärprofil som gör en serie om familjer som fiskar kring Aleuterna.'],
];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=(v,f=0)=>Number.isFinite(v)?v:f;
const berth=()=>({x:BERTH.x,y:BERTH.y,label:'Dutch Harbor',labelSv:'Dutch Harbor'});
const divePoint=(x,y,depth)=>({x,y,depth,label:'Deep Dive Training site',labelSv:'Övningsplats för djupdykning'});
const pick=(length,random)=>clamp(Math.floor(finite(random(),.5)*length),0,length-1);
const hasIndex=(i,array)=>Number.isInteger(i)&&i>=0&&i<array.length;
const point=raw=>raw&&Number.isFinite(raw.x)&&Number.isFinite(raw.y)&&inWorld(raw.x,raw.y)?{x:raw.x,y:raw.y}:null;
function objective(m,en,sv){m.objective=en;m.objectiveSv=sv;}
function readPassenger(raw){
 if(!hasIndex(raw?.given,first)||!hasIndex(raw.family,last)||!hasIndex(raw.story,stories))return null;
 const {given,family,story}=raw,[backstory,backstorySv]=stories[story];
 return {given,family,story,name:first[given]+' '+last[family],backstory,backstorySv};
}
function loadRatio(s){
 const capacity=vesselStats(s).capacity;
 return capacity>0?(Math.max(0,finite(s.cargo))+Math.max(0,finite(s.salmon)))/capacity:0;
}
function influencerObjective(s,m){
 const ratio=loadRatio(s),percentage=Math.floor(clamp(ratio,0,1)*100);
 objective(m,`Bring ${m.passenger.name} safely back to Dutch Harbor with more than 90% of the hold filled (${percentage}%).`,
  `Ta ${m.passenger.name} tryggt tillbaka till Dutch Harbor med ett lastrum som är fyllt till mer än 90 % (${percentage} %).`);
 m.target=ratio>.9?berth():null;
 m.actions=[];
}
export function rollPassengerRisk(s,m,random=Math.random,weather){
 if(m?.kind!=='influencer'||m.phase!=='passenger-aboard'||s.overboard||random()>=overboardRisk(weather))return false;
 m.phase='passenger-lost';m.target=null;m.actions=[];
 objective(m,'The passenger was lost overboard.','Passageraren föll överbord och omkom.');
 return true;
}
function passengerFailure(m,ctx){
 if(m.phase!=='passenger-lost')return;
 m.phase='passenger-failed';
 ctx.fail?.(`${m.passenger.name} was lost overboard. The charter will not pay out.`,
  `${m.passenger.name} omkom efter att ha fallit överbord. Uppdraget ger ingen ersättning.`);
}
const influencer={
 name:'Influencer Passenger',nameSv:'Influencer ombord',reward:1_000_000,duration:240,
 description:'Bring a visiting creator safely back to Dutch Harbor with more than 90% of the hold filled.',
 descriptionSv:'Ta med en gäst och återvänd säkert till Dutch Harbor med mer än 90 % av lastrummet fyllt.',
 start(s,m,ctx={}){
  const random=ctx.random||Math.random;
  m.passenger=readPassenger({given:pick(first.length,random),family:pick(last.length,random),story:pick(stories.length,random)});
  m.phase='passenger-aboard';influencerObjective(s,m);
 },
 tick(s,m,dt,ctx={}){
  if(m.phase==='passenger-aboard')influencerObjective(s,m);
  else passengerFailure(m,ctx);
 },
 dock(s,m,port,ctx={}){
  if(port!=='dutch')return false;
  if(m.phase==='passenger-lost'){passengerFailure(m,ctx);return false;}
  if(m.phase!=='passenger-aboard')return false;
  if(loadRatio(s)<=.9){
   ctx.notify?.('The hold must be more than 90% full on arrival. The passenger can stay aboard for another trip.',
    'Lastrummet måste vara fyllt till mer än 90 % vid ankomst. Passageraren kan följa med på nästa tur.');
   return false;
  }
  m.phase='passenger-returned';m.target=null;m.actions=[];
  ctx.complete?.();return true;
 },
 read(raw){
  const passenger=readPassenger(raw.passenger),phase=raw.phase;
  if(!passenger||!['passenger-aboard','passenger-lost','passenger-failed','passenger-returned'].includes(phase))return null;
  return {passenger,phase,target:null,actions:[]};
 },
};

function pickDiveSite(pot,depthAt){
 if(typeof depthAt!=='function')return null;
 const phase=(finite(pot.id)*.618033988749895)%1*Math.PI*2;
 for(const radius of [410,590,810,1080,1450,1900,2450,2850]){
  for(let i=0;i<16;i++){
   const angle=phase+i*Math.PI/8,x=Math.round(pot.x+Math.cos(angle)*radius),y=Math.round(pot.y+Math.sin(angle)*radius);
   if(!inWorld(x,y))continue;
   const depth=depthAt(x,y);
   if(!Number.isFinite(depth)||depth<DEPTH_FLOOR||!clearWater(x,y,230))continue;
   const target=divePoint(x,y,Math.round(depth));
   if(seaLane(pot,target,28))return target;
  }
 }
 return null;
}
export function passengerPotSet(s,m,pot,ctx={}){
 if(m?.kind!=='dive'||m.phase!=='find-ground'||!point(pot)||!crabGroundAt(pot,finite(pot.setAt,s.hour)))return false;
 const target=pickDiveSite(pot,ctx.depthAt);
 if(!target){
  ctx.notify?.('No open deep-water site near this pot. Try setting the next one elsewhere on a fishing ground.',
   'Hittade ingen öppen djupvattenplats nära tinan. Sätt nästa tina på en annan plats i fiskeområdet.');
  return false;
 }
 m.target=target;m.phase='sail-to-site';diveObjective(s,m);
 ctx.notify?.('A Deep Dive Training site is marked near your pot. Sail there and stop before anchoring.',
  'En övningsplats för djupdykning är markerad nära tinan. Kör dit och stanna innan du ankrar.');
 return true;
}
export const diveLocksHelm=m=>m?.kind==='dive'&&DIVE_LOCKS.has(m.phase);
function canAnchor(s,m){
 return !!m.target&&!s.paused&&!s.moored&&!s.deckJob&&!s.incident&&!s.tow&&!s.overboard&&Math.abs(finite(s.speed))<.65&&dist(s,m.target)<=DIVE_SITE_RANGE;
}
function hold(s){
 s.desiredKnots=s.throttle=s.speed=s.rudder=0;
 s.autopilot=s.skipperMission=null;
}
const anchorAction=()=>({id:'anchor',label:'Anchor for dive training',labelSv:'Ankra för dykövningen'});
const abortAction=()=>({id:'abort-dive',label:'Abort dive training',labelSv:'Avbryt dykövningen'});
function diveObjective(s,m){
 m.actions=[];
 if(m.phase==='find-ground'){
  objective(m,'Set a crab pot on a marked fishing ground to locate the training site.','Sätt en krabbtina i ett markerat fiskeområde för att hitta övningsplatsen.');
 }else if(m.phase==='sail-to-site'){
  if(canAnchor(s,m))m.actions=[anchorAction()];
  objective(m,'Sail to the marked deep-water site. Stop and anchor when you arrive.','Kör till den markerade djupvattenplatsen. Stanna och ankra när du är framme.');
 }else if(m.phase==='divers-entering'){
  m.actions=[abortAction()];objective(m,'Divers are going below. Stay anchored.','Dykarna går ner. Ligg kvar för ankar.');
 }else if(m.phase==='divers-down'){
  m.actions=[abortAction()];const hours=clamp(DIVE_TRAINING_HOURS-(s.hour-m.downAt),0,DIVE_TRAINING_HOURS),n=(Math.ceil(hours*10)/10).toFixed(1);
  objective(m,`Training underwater · ${n} game hours remaining.`,`Övning under vatten · ${n.replace('.',',')} speltimmar kvar.`);
 }else if(m.phase==='divers-recovering'){
  m.actions=[abortAction()];objective(m,'Divers are coming back aboard. Stay anchored.','Dykarna tas ombord igen. Ligg kvar för ankar.');
 }else if(m.phase==='return-to-dutch'){
  objective(m,'Training complete. Return the team to Dutch Harbor.','Övningen är klar. Kör tillbaka dykarna till Dutch Harbor.');
 }
}
function divePhase(m,phase,elapsed=0,progress=0){
 m.phase=phase;m.elapsed=elapsed;m.pose={phase,progress};
}
function stopDive(m,ctx){
 divePhase(m,'dive-interrupted');m.anchorAt=null;m.target=null;m.actions=[];m.pose=null;
 ctx.fail?.('Training was interrupted before the team could complete the exercise.','Dykövningen avbröts innan laget kunde slutföra den.');
}
const dive={
 name:'Deep Dive Training',nameSv:'Djupdykarövning',reward:500_000,duration:246,
 description:'After setting a crab pot, take a dive team to a nearby training site and stay anchored for 36 game hours.',
 descriptionSv:'Sätt en krabbtina, kör sedan dyklaget till en övningsplats i närheten och ligg för ankar i 36 speltimmar.',
 start(s,m){
  m.phase='find-ground';m.target=null;m.anchorAt=null;m.pose=null;m.special=false;m.elapsed=0;diveObjective(s,m);
 },
 act(s,m,ctx={},choice){
  if(choice==='abort-dive'&&diveLocksHelm(m)){stopDive(m,ctx);return true;}
  if(choice!=='anchor'||m.phase!=='sail-to-site'||!canAnchor(s,m)||!clearWater(s.x,s.y,45))return false;
  m.anchorAt={x:s.x,y:s.y};hold(s);divePhase(m,'divers-entering');diveObjective(s,m);return true;
 },
 tick(s,m,dt,ctx={}){
  if(diveLocksHelm(m)){
   if(s.tow||s.overboard||!m.anchorAt||dist(s,m.anchorAt)>DIVE_SITE_RANGE){stopDive(m,ctx);return;}
   hold(s);
   if(Number.isFinite(dt)&&dt>0&&!s.paused){
    if(m.phase==='divers-entering'){
     const elapsed=Math.min(DIVE_DEPLOY_SECONDS,m.elapsed+dt);
     if(elapsed>=DIVE_DEPLOY_SECONDS){m.downAt=s.hour;divePhase(m,'divers-down');}
     else divePhase(m,'divers-entering',elapsed,elapsed/DIVE_DEPLOY_SECONDS);
    }else if(m.phase==='divers-down'){
     const hours=clamp(s.hour-m.downAt,0,DIVE_TRAINING_HOURS);
     if(hours>=DIVE_TRAINING_HOURS)divePhase(m,'divers-recovering');
     else divePhase(m,'divers-down',hours,hours/DIVE_TRAINING_HOURS);
    }else{
     const elapsed=Math.min(DIVE_RECOVERY_SECONDS,m.elapsed+dt);
     if(elapsed<DIVE_RECOVERY_SECONDS)divePhase(m,'divers-recovering',elapsed,elapsed/DIVE_RECOVERY_SECONDS);
     else{
      divePhase(m,'return-to-dutch');m.target=berth();m.anchorAt=null;m.pose=null;
      m.special=(ctx.random||Math.random)()<.01;
      if(m.special){
       ctx.awardRelic?.('abyssal-sextant');
       ctx.notify?.('The divers recovered an Abyssal Brass Sextant. It has been added to your collection.',
        'Dykarna hittade en avgrundssextant i mässing. Den har lagts till i din samling.');
      }
     }
    }
   }
  }
  diveObjective(s,m);
 },
 dock(s,m,port,ctx={}){
  if(port!=='dutch'||m.phase!=='return-to-dutch')return false;
  m.phase='dive-returned';m.target=null;m.actions=[];ctx.complete?.();return true;
 },
 read(raw){
  const phase=raw.phase;
  if(!['find-ground','sail-to-site','divers-entering','divers-down','divers-recovering','return-to-dutch','dive-returned','dive-interrupted'].includes(phase))return null;
  const work=DIVE_LOCKS.has(phase),looking=phase==='sail-to-site'||work,returning=phase==='return-to-dutch';
  const site=looking&&point(raw.target),anchorAt=work?point(raw.anchorAt):null;
  if(looking&&(!site||!Number.isFinite(raw.target.depth)||raw.target.depth<DEPTH_FLOOR||!clearWater(site.x,site.y,220)))return null;
  if(work&&(!anchorAt||dist(site,anchorAt)>DIVE_SITE_RANGE))return null;
  if(['divers-down','divers-recovering'].includes(phase)&&!Number.isFinite(raw.downAt))return null;
  const limit=phase==='divers-entering'?DIVE_DEPLOY_SECONDS:phase==='divers-down'?DIVE_TRAINING_HOURS:phase==='divers-recovering'?DIVE_RECOVERY_SECONDS:0;
  const elapsed=clamp(finite(raw.elapsed),0,limit);
  return {phase,target:site?divePoint(site.x,site.y,raw.target.depth):returning?berth():null,anchorAt,elapsed,
   ...(Number.isFinite(raw.downAt)?{downAt:raw.downAt}:{}),
   pose:limit?{phase,progress:elapsed/limit}:null,special:(returning||phase==='dive-returned')&&raw.special===true,actions:[]};
 },
};
export const PASSENGER_MISSIONS=Object.freeze({influencer:Object.freeze(influencer),dive:Object.freeze(dive)});
