import {CRAB_SPECIES,crabSpeciesName} from './crab-species.mjs?v=0.18.132';
import {QUAY,serviceApproach} from './harbor.mjs?v=0.18.132';
import {isHarborhand} from './harborhand.mjs?v=0.18.132';
import {boatById} from './catalog.mjs?v=0.18.132';
import {clearWater,geoToWorld,inWorld} from './world.mjs?v=0.18.132';

const own=(o,k)=>Object.hasOwn(o,k);
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const point=p=>typeof p?.x==='number'&&typeof p?.y==='number'&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&inWorld(p.x,p.y);
const copy=p=>({x:p.x,y:p.y});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const at=(p,theta,r)=>({x:p.x+Math.cos(theta)*r,y:p.y+Math.sin(theta)*r});
const waypoint=(p,label,labelSv)=>({...copy(p),label,labelSv});
const action=(id,label,labelSv)=>({id,label,labelSv});
const ready=s=>!s.paused&&!s.deckJob&&!s.tow&&!s.overboard&&!s.moored&&!s.incident&&Number.isFinite(s.speed)&&Math.abs(s.speed)<=1;
const dutch=()=>waypoint(serviceApproach(QUAY),'Dutch Harbor','Dutch Harbor');
const briefing=(m,objective,objectiveSv,target=null,actions=[])=>Object.assign(m,{objective,objectiveSv,target,actions});
const tagSpecies=s=>typeof s==='string'&&own(CRAB_SPECIES,s);
function rngFor(salt,seed){
 let seed32=(Number(seed)>>>0)^salt;
 return ()=>{seed32=(Math.imul(seed32,1664525)+1013904223)|0;return (seed32>>>0)/4294967296;};
}
function liveClock(raw,key){
 return typeof raw[key]==='number'&&Number.isFinite(raw[key])&&raw[key]>=raw.acceptedAt&&raw[key]<=raw.deadline;
}
const fishable=s=>!isHarborhand(boatById(s.career?.boat));
const anchors=[[-166.44,54.15],[-166.62,54.23],[-166.84,54.21],[-166.31,54.3],[-166.5,54.14]].map(([x,y])=>geoToWorld(x,y));
function memoSites(build){
 const cache=new Map();
 return seed=>{
  const id=Number(seed)>>>0;
  let found=cache.get(id);
  if(!found){if(cache.size>=64)cache.delete(cache.keys().next().value);found=build(id);cache.set(id,found);}
  return found;
 };
}
const chooseSite=(rng,base,lo,hi,buffer=170)=>{
 for(let i=0;i<32;i++){
  const p=at(base,rng()*Math.PI*2,lo+rng()*(hi-lo));
  if(point(p)&&clearWater(p.x,p.y,buffer))return p;
 }
 return copy(base);
};

const TAG_HOURS=6;
const TAG_RADIUS=500;
function tagPrompt(s,m){
 const {pending,tagged}=m;
 if(tagged.length===3){
  m.phase='return';
  return briefing(m,'Three species tagged and released. Return to Dutch Harbor with the research log.',
   'Tre arter märkta och återutsatta. Återvänd till Dutch Harbor med forskningsloggen.',dutch());
 }
 if(pending){
  m.phase='release';
  const en=crabSpeciesName(pending.species),sv=crabSpeciesName(pending.species,'sv');
  return briefing(m,`Sample ${tagged.length+1}/3: tag and release the ${en} at its fishing site.`,
   `Prov ${tagged.length+1}/3: märk och släpp tillbaka ${sv} där den fångades.`,
   waypoint(pending,'Release site','Plats för återutsättning'),
   ready(s)&&distance(s,pending)<=TAG_RADIUS?[action('release','Tag & release specimen','Märk och återutsätt krabban')]:[]);
 }
 m.phase='fish';
 const en=tagged.map(id=>crabSpeciesName(id)).join(', '),sv=tagged.map(id=>crabSpeciesName(id,'sv')).join(', ');
 return briefing(m,`Catch a different crab species. Tagged ${tagged.length}/3${en?' · '+en:''}.`,
  `Fånga en annan krabbart. Märkta ${tagged.length}/3${sv?' · '+sv:''}.`);
}
const tag={
 name:'Tag & Release',nameSv:'Märk och återutsätt',reward:600000,duration:320,
 eligible:fishable,
 start(s,m){m.tagged=[];m.pending=null;tagPrompt(s,m);return true;},
 tick(s,m,dt,ctx){
  if(m.pending&&s.hour>=m.pending.expiresAt){
   m.pending=null;
   ctx.notify('The research sample missed its release window. Catch another specimen.','Provet hann inte återutsättas i tid. Fånga ett nytt exemplar.');
  }
  tagPrompt(s,m);
 },
 act(s,m,ctx,id){
  const sample=m.pending;
  if(id!=='release'||!sample||m.tagged.includes(sample.species)||!ready(s)||distance(s,sample)>TAG_RADIUS||s.hour>=sample.expiresAt)return false;
  m.tagged.push(sample.species);m.pending=null;tagPrompt(s,m);
  ctx.notify(`Tagged and released: ${crabSpeciesName(sample.species)}.`,`Märkt och återutsatt: ${crabSpeciesName(sample.species,'sv')}.`);
  return true;
 },
 dock(s,m,port,ctx){if(port!=='dutch'||m.phase!=='return'||m.tagged.length!==3)return false;ctx.complete();return true;},
 read(raw){
  if(!Array.isArray(raw.tagged)||raw.tagged.length>3)return null;
  const tagged=[...new Set(raw.tagged.filter(tagSpecies))];
  if(tagged.length!==raw.tagged.length)return null;
  const p=raw.pending;
  const pending=p&&tagged.length<3&&tagSpecies(p.species)&&!tagged.includes(p.species)&&point(p)&&clearWater(p.x,p.y,10)&&
   liveClock({...raw,caughtAt:p.caughtAt},'caughtAt')&&typeof p.expiresAt==='number'&&Number.isFinite(p.expiresAt)&&p.expiresAt===p.caughtAt+TAG_HOURS&&
   typeof p.kg==='number'&&p.kg>0&&p.kg<=1?{...copy(p),species:p.species,kg:p.kg,caughtAt:p.caughtAt,expiresAt:p.expiresAt}:null;
  return tagPrompt({paused:true},{tagged,pending});
 }
};

/** Called before saleable catch enters the hold. Return the non-saleable specimen weight. */
export function extraPotHaul(s,m,{species,kg,pot}={},ctx){
 if(m?.kind!=='tag'||m.phase!=='fish'||m.pending||!tagSpecies(species)||
    m.tagged.includes(species)||m.tagged.length>=3||!Number.isFinite(kg)||kg<=0||
    !point(pot)||!clearWater(pot.x,pot.y,10)||!liveClock({...m,now:s.hour},'now'))return 0;
 const sample=Math.min(1,kg);
 m.pending={...copy(pot),species,kg:sample,caughtAt:s.hour,expiresAt:s.hour+TAG_HOURS};
 tagPrompt(s,m);
 ctx.notify(`A ${crabSpeciesName(species)} is in the separate research tank. Release it here within six game hours.`,
  `En ${crabSpeciesName(species,'sv')} ligger i den separata forskningsbehållaren. Återutsätt den här inom sex speltimmar.`);
 return sample;
}

const LIFT_FEE=400000;
const LIFT_RANGE=95;
const LIFT_SECONDS=16;
const liftSites=memoSites(seed=>{
 const rng=rngFor(0x1af175,seed),base=anchors[Math.floor(rng()*anchors.length)];
 const center=chooseSite(rng,base,0,850),heading=rng()*Math.PI*2;
 // Keep the entire string away from a shoal rather than placing its individual pots blindly.
 const points=[-470,0,470].map(d=>at(center,heading,d));
 if(points.every(p=>clearWater(p.x,p.y,140)))return points;
 return [-470,0,470].map(d=>at(base,0,d));
});
function liftPrompt(s,m){
 const total=m.recovered,partial=total>0&&total<3;
 if(total===3||m.phase==='return')
  return briefing(m,`Return to Dutch Harbor with ${total}/3 of the competitor’s pots. Their catch is not yours to sell.`,
    `Återvänd till Dutch Harbor med ${total}/3 av konkurrentens tinor. Fångsten ska inte säljas.`,dutch());
 const pot=liftSites(m.seed)[total],target=waypoint(pot,`Disabled vessel’s pot ${total+1}`,`Haveristens tina ${total+1}`);
 const actions=partial?[action('return-partial','Return for partial pay','Återvänd för delbetalning')]:[];
 if(m.phase==='lifting'){
  const pct=Math.floor((m.work??0)/LIFT_SECONDS*100);
  return briefing(m,`Recovering pot ${total+1}/3 · ${pct}% · Hold position.`,
   `Bärgar tina ${total+1}/3 · ${pct} % · Håll positionen.`,target);
 }
 if(ready(s)&&distance(s,pot)<=LIFT_RANGE)actions.unshift(action('recover','Recover competitor’s pot','Bärga konkurrentens tina'));
 return briefing(m,`Recover pot ${total+1}/3 for the captain with the broken crane. Slow down alongside.`,
  `Bärga tina ${total+1}/3 åt kaptenen med den trasiga kranen. Sakta ned vid bojen.`,target,actions);
}
const lift={
 name:'The Last Lift',nameSv:'Det sista lyftet',reward:3*LIFT_FEE,duration:144,
 start(s,m){m.recovered=0;m.work=0;m.phase='seek';liftPrompt(s,m);return true;},
 tick(s,m,dt,ctx){
  if(m.phase==='lifting'){
   const pot=liftSites(m.seed)[m.recovered];
   if(!ready(s)||distance(s,pot)>LIFT_RANGE+20){
    m.phase='seek';m.work=0;
    ctx.notify('Lift interrupted. Slow down next to the pot and start the lift again.','Bärgningen avbröts. Sakta ned bredvid bojen och försök igen.');
   }else{
    m.work=Math.min(LIFT_SECONDS,m.work+clamp(Number(dt)||0,0,1.5));
    if(m.work>=LIFT_SECONDS){
     m.recovered++;m.phase=m.recovered===3?'return':'seek';m.work=0;
     ctx.notify(`Competitor’s pot recovered · ${m.recovered}/3. It remains separate from your own gear and catch.`,
      `Konkurrentens tina bärgad · ${m.recovered}/3. Den hålls åtskild från dina egna redskap och fångst.`);
    }
   }
  }
  liftPrompt(s,m);
 },
 act(s,m,ctx,id){
  if(id==='return-partial'&&m.phase==='seek'&&m.recovered>0&&m.recovered<3){m.phase='return';liftPrompt(s,m);return true;}
  if(id!=='recover'||m.phase!=='seek'||!ready(s)||distance(s,liftSites(m.seed)[m.recovered])>LIFT_RANGE)return false;
  m.phase='lifting';m.work=0;liftPrompt(s,m);return true;
 },
 dock(s,m,port,ctx){
  if(port!=='dutch'||m.recovered<1||m.phase==='lifting')return false;
  if(m.recovered===3){ctx.complete();return true;}
  // Actual paid amount must be assigned by common charter code, never by changing player money here.
  if(typeof ctx.completeAt!=='function')return false;
  ctx.completeAt(LIFT_FEE*m.recovered);
  return true;
 },
 read(raw){
  const {seed,recovered,phase,work}=raw;
  if(!Number.isSafeInteger(seed)||!Number.isInteger(recovered)||recovered<0||recovered>3||
   !['seek','lifting','return'].includes(phase)||recovered===3&&phase!=='return'||phase==='return'&&recovered<1)return null;
  if(phase==='lifting'&&(!Number.isFinite(work)||work<0||work>=LIFT_SECONDS))return null;
  return liftPrompt({paused:true},{seed,recovered,phase,work:phase==='lifting'?work:0});
 }
};

const FIXES=3,FIX_GAP=240,RECEIVER_RANGE=4200,RECOVER_RANGE=90;
const soundSites=memoSites(seed=>{
 const rng=rngFor(0x5080d,seed),base=anchors[Math.floor(rng()*anchors.length)];
 const buoy=chooseSite(rng,base,0,650);
 const center=chooseSite(rng,buoy,900,1650,180);
 return {buoy,center};
});
function canListen(s,m,buoy){
 return ready(s)&&m.fixes.length<FIXES&&distance(s,buoy)<=RECEIVER_RANGE&&m.fixes.every(p=>distance(s,p)>=FIX_GAP);
}
function soundPrompt(s,m){
 const {buoy,center}=soundSites(m.seed);
 if(m.phase==='return'){
  m.audio=null;
  return briefing(m,'Acoustic buoy aboard. Return it to the scientists at Dutch Harbor.',
    'Ljudbojen är ombord. Lämna den till forskarna i Dutch Harbor.',dutch());
 }
 const d=point(s)?distance(s,buoy):Infinity;
 const strength=Number.isFinite(d)?clamp(1-d/RECEIVER_RANGE,0,1):0;
 m.audio=point(s)&&!s.paused&&d<=RECEIVER_RANGE?{
  interval:Math.round(350+1650*(1-strength)),volume:Math.round((.12+.78*strength)*100)/100,
  strength:Math.floor(strength*10)*10
 }:null;
 const exact=m.fixes.length>=FIXES&&d<=330;
 const target=exact?waypoint(buoy,'Acoustic buoy','Ljudboj'):waypoint(center,'Approximate listening area','Ungefärligt sökområde');
 if(!exact)target.radius=1800;
 const actions=[];
 if(canListen(s,m,buoy))actions.push(action('listen','Take acoustic reading','Lyssna efter signalen'));
 if(m.fixes.length>=FIXES&&d<=RECOVER_RANGE&&ready(s))
  actions.push(action('recover','Recover acoustic buoy','Bärga ljudbojen'));
 const count=m.fixes.length,reading=point(s)&&d<=RECEIVER_RANGE?Math.floor(strength*10)*10:null;
 return briefing(m,
   exact?'The acoustic buoy is close. Slow down and recover it.':
   count>=FIXES?`Three readings logged. Follow the stronger beeps${reading!==null?' · '+reading+'% signal':''}.`:
   `Listen from different positions · ${count}/3 readings${reading!==null?' · '+reading+'% signal':''}.`,
   exact?'Ljudbojen är nära. Sakta ned och bärga den.':
   count>=FIXES?`Tre mätningar sparade. Följ de starkare pipen${reading!==null?' · '+reading+' % signal':''}.`:
   `Lyssna från olika håll · ${count}/3 mätningar${reading!==null?' · '+reading+' % signal':''}.`,target,actions);
}
const sound={
 name:'The Sound Beneath',nameSv:'Ljudet under ytan',reward:750000,duration:120,
 start(s,m){m.phase='search';m.fixes=[];soundPrompt(s,m);return true;},
 tick(s,m){soundPrompt(s,m);},
 act(s,m,ctx,id){
  if(m.phase!=='search')return false;
  const {buoy}=soundSites(m.seed);
  if(id==='listen'&&canListen(s,m,buoy)){
   m.fixes.push(copy(s));soundPrompt(s,m);
   ctx.notify(`Acoustic reading ${m.fixes.length}/3 logged.`,`Ljudmätning ${m.fixes.length}/3 sparad.`);
   return true;
  }
  if(id!=='recover'||m.fixes.length<FIXES||!ready(s)||distance(s,buoy)>RECOVER_RANGE)return false;
  m.phase='return';soundPrompt(s,m);
  ctx.notify('Acoustic buoy recovered. Take it back to Dutch Harbor.','Ljudbojen är bärgad. Ta den tillbaka till Dutch Harbor.');
  return true;
 },
 dock(s,m,port,ctx){if(port!=='dutch'||m.phase!=='return')return false;ctx.complete();return true;},
 read(raw){
  const {seed,phase}=raw;
  if(!Number.isSafeInteger(seed)||!['search','return'].includes(phase)||!Array.isArray(raw.fixes)||raw.fixes.length>FIXES||
   phase==='return'&&raw.fixes.length!==FIXES)return null;
  const {buoy}=soundSites(seed);
  if(raw.fixes.some((p,i)=>!point(p)||distance(p,buoy)>RECEIVER_RANGE||raw.fixes.slice(0,i).some(q=>distance(p,q)<FIX_GAP)))return null;
  return soundPrompt({paused:true},{seed,phase,fixes:raw.fixes.map(copy)});
 }
};
export const EXTRA_MISSIONS=Object.freeze({tag:Object.freeze(tag),lift:Object.freeze(lift),sound:Object.freeze(sound)});
