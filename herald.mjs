import {SECRET_RATE} from './sea-finds.mjs?v=0.18.138';
import {BOATS,STARTER} from './catalog.mjs?v=0.18.132';
import {formatMoney} from './i18n.mjs?v=0.18.137';

const boats=new Map([STARTER,...BOATS].map(b=>[b.id,b]));
export const HERALD_PORTS={dutch:'Dutch Harbor',matthew:'St Matthew Harbor'};
const ageLimit=180_000;
const idPattern=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
export function readHerald(raw,now=Date.now()){
 if(!idPattern.test(raw?.id||'')||typeof raw.name!=='string'||!raw.name.trim()||raw.name.length>24||
    /[\x00-\x1f\x7f]/.test(raw.name)||!boats.has(raw.boat)||!Object.hasOwn(HERALD_PORTS,raw.port))return null;
 const {id,name,boat,port,crab,salmon,crabRate,gross,net,bonus,sentAt,capacity,fleet,crew,contractBonus=0}=raw;
 if(![crab,salmon,crabRate,gross,net,bonus,contractBonus].every(n=>Number.isFinite(n)&&n>=0&&n<=1e10)||
    crab+salmon>2e6||(!crab&&!salmon&&!bonus)||crabRate>SECRET_RATE||net>gross||bonus+contractBonus>gross+1e-6||(contractBonus>0&&!crab)||
    (Object.hasOwn(raw,'capacity')&&(!Number.isFinite(capacity)||capacity<900||capacity>1e6||crab+salmon>capacity))||
    (Object.hasOwn(raw,'fleet')&&fleet!==true)||(Object.hasOwn(raw,'crew')&&(!fleet||!Number.isFinite(crew)||crew<0||crew>gross-net+1e-6))||
    !Number.isFinite(sentAt)||sentAt<now-ageLimit||sentAt>now+30_000)return null;
 return {id,name,boat,port,crab,salmon,crabRate,gross,net,bonus,sentAt,...(contractBonus?{contractBonus}:{}),...(capacity===undefined?{}:{capacity}),...(fleet?{fleet,...(crew===undefined?{}:{crew})}:{})};
}
export function createHeraldInbox(){
 let baseline=false,latest=new Map();
 const pending=new Map(),recent=new Map();
 function offer(raw,now=Date.now()){
  const issue=readHerald(raw,now);
  if(!issue||recent.has(issue.id))return;
  recent.set(issue.id,issue.sentAt);
  pending.set(issue.id,issue);
  if(pending.size>16)pending.delete(pending.keys().next().value);
  if(recent.size>128)recent.delete(recent.keys().next().value);
 }
 return {offer,
  sync(members,now=Date.now(),self){
   const next=new Map();
   for(const [uid,member] of Object.entries(members)){
    const issue=readHerald(member?.herald,now);
    if(uid===self||!issue)continue;
    next.set(uid,issue.id);
    if(baseline&&issue.id!==latest.get(uid))offer(issue,now);
   }
   latest=next;baseline=true;
  },
  take(now=Date.now(),keepLocalContracts=false){
   for(const [id,issue] of pending){pending.delete(id);if((keepLocalContracts&&issue.contractBonus)||readHerald(issue,now))return issue;}
   return null;
  },
 };
}

// A connected room without peers is solo. Show contract receipts locally without waiting for the relay.
export function recordHeraldLanding(state,facts){
 if(!facts.crab&&!facts.salmon&&!facts.bonus)return;
 const issue={...facts,name:state.playerName||'Skipper'};
 if(facts.contractBonus)issue.id=crypto.randomUUID();
 const local=()=>{
  (state.soloLandings??=[]).push({...issue,sentAt:Date.now()});
  if(state.soloLandings.length>16)state.soloLandings.shift();
 };
 if(state.multiplayerOnline&&state.worldId&&state.multiplayerHasPeers!==false){
  if(facts.contractBonus)local();
  issue.worldId=state.worldId;
  if(!issue.fleet){state.lastLanding=issue;return;}
  (state.fleetLandings??=[]).push(issue);
  if(state.fleetLandings.length>16)state.fleetLandings.shift();
 }else local();
}
export function createSoloHerald(){
 let previous,inbox=createHeraldInbox();
 return {
  sync(state){
   if(previous!==state){previous=state;inbox=createHeraldInbox();}
   for(const issue of state.soloLandings?.splice(0)||[])inbox.offer({...issue,id:issue.id??crypto.randomUUID()});
  },
  take(){return inbox.take(Date.now(),true);},
 };
}

// Each pair gives the paper an editorial angle and the quay supervisor a dry reply.
const copy={
 contract:[
  ['Contract closed at the quay','Kontraktet i hamn','For once, the last crate arrived before the excuses.','För en gångs skull hann sista lådan före ursäkterna.'],
  ['The last crate seals it','Sista lådan avgjorde','I’ve signed it. You can stop counting crabs in your sleep.','Jag har skrivit på. Nu kan ni sluta räkna krabbor i sömnen.'],
  ['Order filled, bonus paid','Order fylld, bonus utbetald','They brought everything we asked for. I checked twice.','De kom med allt vi bad om. Jag kollade två gånger.']],
 light:[
  ['Mostly fresh air in the hold','Mest frisk luft i lastrummet','Did they go fishing or take the boat out for a walk?','Fiskade de, eller tog de bara ut båten på promenad?'],
  ['Scales enjoy a quiet shift','Vågen fick ett lugnt pass','By the time I’d found my gloves, we were done unloading.','När jag väl hittade handskarna hade de redan lossat klart.'],
  ['A fine boat trip, anyway','En fin båttur i alla fall','I didn’t have the heart to charge them for weighing the air.','Jag hade inte hjärta att ta betalt för att väga luften.']],
 short:[
  ['Room for another basket','Plats för en korg till','Next time, tell the skipper the big hatch opens all the way.','Säg till skepparen nästa gång att stora luckan går att öppna helt.'],
  ['Good catch, one set short','Fin fångst, en sättning för lite','There was room for more, unless they were saving it for the excuses.','Det fanns plats för mer, om den inte var reserverad för ursäkterna.'],
  ['The hold wanted more','Lastrummet ville ha mer','Not bad. Another set and I’d have put my coffee down.','Inte illa. En sättning till så hade jag ställt ifrån mig kaffet.']],
 rare:[
  ['An oddity at the scales','Ovanlig fångst på vågen','Whatever it was, I’m glad it didn’t ask for a berth.','Vad det än var är jag glad att det inte bad om en kajplats.'],
  ['A surprise in the tally','Överraskning i avräkningen','I had to add a column for “well, that’s new”.','Jag fick lägga till kolumnen ”jaha, det var nytt”.'],
  ['A bonus worth a second look','En bonus värd en extra titt','I still wouldn’t put “get lucky” in the business plan.','Jag skulle ändå inte skriva in ”ha tur” i affärsplanen.']],
 prime:[
  ['Premium price at the quay','Toppnotering vid kajen','At that price, I’d walk each crab to the scales myself.','Till det priset hade jag följt varje krabba till vågen själv.'],
  ['A serious payday','En rejäl utbetalning','The skipper asked for a second copy, presumably to frame.','Skepparen bad om en kopia till. Den ska väl ramas in.'],
  ['Crab brings top dollar','Krabban gav toppbetalt','That skipper can look pleased with themselves. Until tomorrow.','Skepparen får se nöjd ut. Fram till i morgon.']],
 cheap:[
  ['Hard work, soft price','Hårt jobb, klent betalt','They brought crab. The buyer brought pocket change.','De kom med krabba. Köparen kom med småpengar.'],
  ['The market has no mercy','Marknaden visar ingen nåd','The fuel bill didn’t get the memo about cheap crab.','Bränsleräkningen fick inget meddelande om att krabban var billig.'],
  ['Tough price at the scales','Mager kurs vid vågen','I’d read the price board before setting out next time.','Nästa gång hade jag läst pristavlan innan jag kastade loss.']],
 heavy:[
  ['The scales earn overtime','Vågen jobbar övertid','I sent for a second shift. And a second pot of coffee.','Jag kallade in ett extra skift. Och en kanna kaffe till.'],
  ['Big haul hits the wharf','Stor fångst når kajen','The scale’s fine. The dock crew will need a minute.','Vågen klarade sig. Kajlaget behöver en minut.'],
  ['A hold worth bragging about','Ett lastrum att skryta om','That’s what the big hatch is for. Somebody tell the others.','Det är det stora luckan är till för. Berätta det för de andra.']],
 salmon:[
  ['Salmon takes the front page','Laxen tar förstasidan','The crabs can write a letter to the editor.','Krabborna får skriva en insändare.'],
  ['The nets beat the pots','Näten slog tinorna','Turns out the quay can smell of something other than crab.','Det visar sig att kajen kan lukta annat än krabba.'],
  ['A good day to be a net','En bra dag för näten','If the skipper asks, yes, this absolutely counts as fishing.','Om skepparen undrar: ja, det här räknas absolut som fiske.']],
 routine:[
  ['Another catch on the books','Ännu en fångst i liggaren','Nothing broke and everything got weighed. I call that a good day.','Inget gick sönder och allt blev vägt. Jag kallar det en bra dag.'],
  ['A solid shift at the quay','Ett stabilt pass vid kajen','The crew can have my coffee. The skipper can have the bill.','Besättningen får mitt kaffe. Skepparen får räkningen.'],
  ['An honest day’s haul','En redig dagsfångst','No records broken. No new stories for the insurance office.','Inga rekord slagna. Inga nya historier åt försäkringsbolaget.']],
};
const kg=(n,language='en')=>new Intl.NumberFormat(language==='sv'?'sv-SE':'en-US',{maximumFractionDigits:1}).format(n);
export function buildHerald(issue,language='en'){
 const sv=language==='sv',fmt=n=>formatMoney(n,language);
 const design=boats.get(issue.boat),port=HERALD_PORTS[issue.port];
 const weight=issue.crab+issue.salmon,capacity=issue.capacity??design.capacity,load=weight/capacity;
 const loadPercent=Math.min(100,Math.floor(100*load+1e-9)),mostlyCrab=issue.crab>issue.salmon;
 const tone=issue.contractBonus>0?'contract':weight&&load<.5?'light':weight&&load<.8?'short':issue.bonus>0?'rare':
  mostlyCrab&&issue.crabRate>=160?'prime':mostlyCrab&&issue.crabRate<75?'cheap':
  issue.salmon>issue.crab?'salmon':load>=.9?'heavy':'routine';
 let seed=2166136261;
 for(const ch of issue.id)seed=Math.imul(seed^ch.charCodeAt(0),16777619)>>>0;
 const choices=copy[tone];
 const [headlineEn,headlineSv]=choices[seed%choices.length];
 const [,,quoteEn,quoteSv]=choices[Math.floor(seed/choices.length)%choices.length];
 const headline=sv?headlineSv:headlineEn,quote=sv?quoteSv:quoteEn;
 const weightLabel=sv?'Lossat':'Landed',amountLabel=sv?'Utbetalt':'Paid out';
 const weightText=kg(weight,language)+' kg',amountText=fmt(issue.net);
 const summary=weightText+' '+weightLabel.toLowerCase()+' · '+amountText+' '+amountLabel.toLowerCase();
 const byline=issue.fleet?(sv?`F/V ${design.name} · Flotta: ${issue.name}`:`F/V ${design.name} · ${issue.name}’s fleet`):`${issue.name} · F/V ${design.name}`;
 const catches=[issue.crab&&kg(issue.crab)+' kg crab',issue.salmon&&kg(issue.salmon)+' kg salmon'].filter(Boolean).join(' and ');
 const landed=catches?'landed '+catches+' at '+port:'brought a special catch to '+port;
 const fill=catches?' That’s '+loadPercent+'% of the '+(issue.capacity?'':'standard ')+kg(capacity)+' kg hold.':'';
 const owner=issue.name+(/[sS]$/.test(issue.name)?'’':'’s')+' fleet';
 const subject=issue.fleet?design.name+', part of '+owner+',':issue.name+', aboard '+design.name+',';
 const gross=fmt(issue.gross),net=fmt(issue.net),crew=issue.crew||0,loan=Math.max(0,issue.gross-issue.net-crew);
 const deductions=[crew>1e-6?fmt(crew)+' in crew share':'',loan>1e-6?'a '+fmt(loan)+' loan repayment':''].filter(Boolean);
 const sale=gross!==net&&deductions.length?'The sale came to '+gross+'; '+net+' was credited after '+deductions.join(' and ')+'.':'The sale brought in '+gross+'.';
 const price=issue.crab?' Crab averaged '+fmt(issue.crabRate)+' per kg before vessel bonuses.':'';
 const premium=issue.contractBonus?' The total includes a '+fmt(issue.contractBonus)+' harbor contract bonus.':'';
 const bonus=issue.bonus===issue.gross&&issue.bonus>0?' The entire payment was a special-catch bonus.':issue.bonus?' The total includes a '+fmt(issue.bonus)+' special-catch bonus.':'';
 return {tone,headline,quote,design,port,loadPercent,summary,byline,weightLabel,weightText,amountLabel,amountText,
  receipt:`${subject} ${landed}.${fill} ${sale}${price}${premium}${bonus}`};
}
