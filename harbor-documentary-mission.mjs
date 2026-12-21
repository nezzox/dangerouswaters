import {boatById} from './catalog.mjs?v=0.18.132';
import {QUAY,serviceApproach} from './harbor.mjs?v=0.18.132';
import {potCapacity} from './pot-soak.mjs?v=0.18.137';
import {inWorld} from './world.mjs?v=0.18.132';

const ROUNDS=3;
const MAX_SERIAL=20000;
const MAX_OPEN=200;
const crews=[
 ['Mara Voss','Eli Rourke','Tamsin Hale'],
 ['Nora Calder','Rafi Stone','June Mercer'],
 ['Lena Hart','Owen Vale','Imani Reed'],
 ['Mika Shore','Ada Knox','Sam Bell']
];
const arcs=[
 ['Outward Tide','Utgående tidvatten','Let’s get the first string on film. Keep working as normal.','Vi filmar den första raden med tinor. Jobba på som vanligt.'],
 ['The Long Watch','Den långa vakten','This time we want the quiet between the drops and the hauling.','Den här gången vill vi fånga lugnet mellan sättning och upptagning.'],
 ['Home With the Catch','Hem med fångsten','One more full hold. Save us a good shot of the boat coming home.','Ett fullt lastrum kvar. Vi vill ha en bra bild när båten kommer hem.']
];

const bounded=(n,lo,hi)=>Number.isFinite(n)&&n>=lo&&n<=hi;
const whole=(n,lo,hi)=>Number.isSafeInteger(n)&&bounded(n,lo,hi);
const safeLoad=n=>Number.isFinite(n)?Math.max(0,n):0;
const clock=(s,m)=>bounded(s?.hour,m.acceptedAt,m.deadline)&&s.hour<m.deadline;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const token=(m,serial)=>`${m.id}/${serial}`;
const capAt=(s,ctx)=>safeLoad(ctx?.stats?.capacity??s?.capacity??boatById(s?.career?.boat).capacity);
const minimumHauls=cap=>Math.max(3,Math.min(8,2+Math.ceil(cap/2000)));
const tolerance=(cap,lastPot)=>Math.min(Math.floor(cap*.03),lastPot||0);
const dutch=()=>({...serviceApproach(QUAY),label:'Dutch Harbor',labelSv:'Dutch Harbor'});
const shipType=s=>boatById(s.career?.boat);
const mLive=(s,m)=>m?.kind==='documentary'&&!m.result&&m.rounds<ROUNDS&&clock(s,m);
const crewIndex=seed=>((Math.imul(Number(seed)>>>0,2654435761)>>>0)%crews.length);
const fishable=s=>shipType(s).hullStyle!=='harborhand'&&s.career?.fishing!=='salmon'&&capAt(s)>0;

function describe(m){
 const row=crews[crewIndex(m.seed)],roles=['Director','Camera','Sound'],rolesSv=['Regi','Foto','Ljud'];
 m.filmCrew=row.map((name,i)=>({name,role:roles[i],roleSv:rolesSv[i]}));
 m.passenger=m.filmCrew[0];
 return m;
}

function progress(s,m,ctx){
 const arc=arcs[Math.min(m.rounds,ROUNDS-1)],phase=m.trip?'documentary-fishing':'documentary-next';
 m.actions=[];
 if(m.rounds===ROUNDS){
  return Object.assign(m,{phase:'documentary-done',target:null,objective:'All three rounds filmed.',objectiveSv:'Alla tre turer är filmade.'});
 }
 const cap=capAt(s,ctx),trip=m.trip;
 const newCrab=Math.floor(Math.min(s?safeLoad(s.cargo):trip?.kg??0,trip?.kg??0));
 const fillBy=cap-tolerance(cap,trip?.lastPotCapacity);
 const haulGoal=minimumHauls(cap),hauls=trip?.hauls??0,ready=cap>0&&newCrab>=fillBy&&hauls>=haulGoal;
 const tail=ready?'Land this catch at Dutch Harbor.':'Set and haul new pots; bring back a full hold of crab.';
 const tailSv=ready?'Lossa fångsten i Dutch Harbor.':'Sätt ut och vittja nya tinor. Återvänd med ett fullt lastrum krabba.';
 return Object.assign(m,{phase:ready?'documentary-return':phase,target:ready?dutch():null,
  objective:`${m.rounds}/3 rounds · ${arc[0]} · New crab ${newCrab}/${cap} kg · ${hauls}/${haulGoal} hauls. ${tail}`,
  objectiveSv:`${m.rounds}/3 turer · ${arc[1]} · Ny fångst ${newCrab}/${cap} kg · ${hauls}/${haulGoal} upptagningar. ${tailSv}`});
}
function callout(m,ctx){
 const arc=arcs[m.rounds],name=m.filmCrew[m.rounds].name;
 ctx?.notify?.(`${name}: ${arc[2]}`,`${name}: ${arc[3]}`);
}

export function documentaryPotSet(s,m,pot,ctx={}){
 if(!mLive(s,m)||s.moored||!fishable(s)||!pot||!whole(pot.id,1,1000)||!inWorld(pot.x,pot.y)||
    distance(pot,QUAY)<250||!bounded(pot.setAt,m.acceptedAt,s.hour)||m.serial>=MAX_SERIAL)return false;
 if(typeof pot.documentaryPot==='string'&&pot.documentaryPot.startsWith(m.id+'/'))return false;
 if(!m.trip)m.trip={startsAt:s.hour,firstSerial:m.serial+1,open:[],kg:0,hauls:0,lastPotCapacity:0};
 if(m.trip.open.length>=MAX_OPEN){
  // Lost pots can leave stale tokens. Drop the oldest possible token rather than blocking a long charter.
  m.trip.open.shift();
 }
 const serial=++m.serial;
 pot.documentaryPot=token(m,serial);m.trip.open.push(serial);
 if(m.trip.open.length===1&&m.trip.hauls===0&&serial===m.trip.firstSerial)callout(m,ctx);
 progress(s,m,ctx);
 return true;
}

export function documentaryPotHaul(s,m,{species,kg,pot}={},ctx={}){
 const trip=m?.trip;
 if(!mLive(s,m)||!trip||species==='salmon'||!pot||typeof pot.documentaryPot!=='string')return false;
 const prefix=m.id+'/';
 if(!pot.documentaryPot.startsWith(prefix))return false;
 const serial=Number(pot.documentaryPot.slice(prefix.length));
 if(!whole(serial,trip.firstSerial,m.serial)||pot.documentaryPot!==token(m,serial))return false;
 const at=trip.open.indexOf(serial);
 if(at<0)return false;
 trip.open.splice(at,1);
 const maxKg=potCapacity(pot);
 const amount=Math.max(0,Math.min(maxKg,safeLoad(kg)));
 if(amount<=0)return false;
 trip.kg+=amount;trip.lastPotCapacity=maxKg;
 if(amount>=Math.max(1,Math.ceil(maxKg*.08)))trip.hauls++;
 // Hooks run before the actual catch is added to the hold.
 progress({...s,cargo:safeLoad(s.cargo)+amount},m,ctx);
 return true;
}

const documentary={
 name:'Documentary Crew',nameSv:'Dokumentärteam',reward:10000000,duration:720,
 description:'Take a film crew on three complete crab fishing trips. Set and haul new pots each trip, and land a full hold at Dutch Harbor. One fee after the third trip.',
 descriptionSv:'Ta med ett filmteam på tre hela krabbfisketurer. Sätt ut och vittja nya tinor varje tur och lossa ett fullt lastrum i Dutch Harbor. Betalt efter tredje turen.',
 eligible:fishable,
 start(s,m){Object.assign(m,{rounds:0,serial:0,trip:null});describe(m);progress(s,m);return true;},
 tick(s,m,dt,ctx){progress(s,m,ctx);},
 dock(s,m,port,ctx){
  if(port!=='dutch'||!mLive(s,m)||s.deckJob?.kind!=='unload'||!m.trip)return false;
  const cargo=Math.min(safeLoad(s.cargo),safeLoad(s.deckJob.cargoKg));
  if(cargo<=0)return false; // An empty refuel stop is not a fishing round.
  const trip=m.trip,cap=capAt(s,ctx),newCrab=Math.min(cargo,trip.kg);
  m.trip=null; // Normal unloading follows immediately. Nothing from this trip rolls over.
  if(!(cap>0&&newCrab>=cap-tolerance(cap,trip.lastPotCapacity)&&trip.hauls>=minimumHauls(cap))){
   progress(s,m,ctx);
   ctx.notify('The crew recorded this landing, but it does not count: bring back a full hold of newly caught crab.',
    'Teamet filmade lossningen, men turen räknas inte. Återvänd med ett fullt lastrum av nyfångad krabba.');
   return false;
  }
  m.rounds++;
  progress(s,m,ctx);
  if(m.rounds===ROUNDS)ctx.complete();
  else ctx.notify(`Documentary filmed round ${m.rounds}/3. Start the next trip with a fresh string of pots.`,
   `Dokumentärteamet filmade tur ${m.rounds}/3. Börja nästa tur med nyutsatta tinor.`);
  return true;
 },
 read(raw){
  if(!whole(raw.rounds,0,ROUNDS-1)||!whole(raw.serial,0,MAX_SERIAL))return null;
  let trip=null;
  if(raw.trip!==null){
   const t=raw.trip;
   if(!t||!bounded(t.startsAt,raw.acceptedAt,raw.deadline)||!whole(t.firstSerial,1,raw.serial)||
    !Array.isArray(t.open)||t.open.length>MAX_OPEN||t.open.some(n=>!whole(n,t.firstSerial,raw.serial))||
    new Set(t.open).size!==t.open.length||!bounded(t.kg,0,4000000)||!whole(t.hauls,0,raw.serial-t.firstSerial+1-t.open.length)||
    !whole(t.lastPotCapacity,0,1000)||(t.kg>0)!==(t.lastPotCapacity>0)||t.hauls>0&&!t.kg)return null;
   trip={startsAt:t.startsAt,firstSerial:t.firstSerial,open:[...t.open],kg:t.kg,hauls:t.hauls,lastPotCapacity:t.lastPotCapacity};
  }
  const m=describe({rounds:raw.rounds,serial:raw.serial,trip,seed:raw.seed});
  return progress(null,m);
 }
};

export const DOCUMENTARY_MISSIONS=Object.freeze({documentary});
