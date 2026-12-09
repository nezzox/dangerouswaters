import {SECRET_RATE} from './sea-finds.mjs?v=0.18.129';
import {BOATS,STARTER} from './catalog.mjs?v=0.18.129';
import {formatMoney} from './i18n.mjs?v=0.18.129';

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

const copy={
 contract:[
  ['@ Delivers on a Harbor Contract','Harbor Contract Filled at the Wharf','The Last Load Seals the Contract for @'],
  ['The weigh station tallied the final kilos and signed off on the order.','The last of the promised crab reached the dock before the deadline.','The buyer marked the order complete and added the agreed premium.'],
  ['The skipper can cross that order off the chartroom wall.','Across the waterfront, a promise kept counts for something.','The crew earned a proper mention in the dock ledger.']],
 light:[
  ['A Lot of Empty Hold for @','The Dock Crew Barely Broke a Sweat','A Long Run for a Short Unload','@ Comes Home Well Short of a Load','The Scales Had a Quiet Morning','More Room Than Catch for @'],
  ['Not even half the hold made it across the scales.','There was more empty space than catch beneath the hatch.','The boat could have carried more than twice what it brought back.','The dock had the catch off almost as soon as it came alongside.','The wheelhouse will have a hard time making this look like a full day’s work.','This one left more room in the hold than it gave work to the dock.'],
  ['The skipper has some chart work to do before the next tide.','The next set needs a better patch of bottom.','The deck did its part. The wheelhouse needs to find the catch.','Nobody on the dock is asking for the captain’s coordinates.','The skipper might want to bring back a better story next time.','The crew would rather fill the hold than listen to another excuse.']],
 short:[
  ['@ Leaves Room in the Hold','Not Quite Enough for the Wharf','A Short Load Comes Ashore','The Hold Had Room for More','The Dock Expected More from @','A Thin Landing for @'],
  ['The catch was decent, but the boat left a noticeable share of its hold unused.','The dock had weight to tally, just not enough to call it a strong landing.','A short load leaves the skipper less room to brag.','The crew kept the dock busy, but the boat could have carried quite a bit more.','There was a respectable catch on the scales and too much room left under the hatch.','The boats that filled their holds won’t be looking over their shoulders.'],
  ['The wheelhouse might try one more set before pointing for home next time.','The skipper will want a better load on the next trip.','There’s a difference between getting home and making the most of the run.','With that much space to spare, the return will draw a few questions.','The dock’s verdict: a working catch, not a good use of the hold.','The skipper needs more than a tidy receipt to win this round.']],
 rare:[
  ['Rare Catch Makes the Front Page','A Bonus Worth Coming Home For','The Dock Gets a Collector’s Item','One Unusual Catch Lifts the Receipt','Something Special in the Hold','A Find the Wharf Won’t Forget'],
  ['The tally clerk had to make room for a separate bonus.','The usual weigh-in came with a collector’s surprise.','This landing had a line item nobody budgets for.','The bonus stood apart from the ordinary catch.','The cargo report offered a surprise before the final tally.','A special specimen changed the shape of the receipt.'],
  ['Don’t start forecasting these every trip.','That’s a find, not a business model.','The crew can tell that story all winter.','It pays to check what comes up in the gear.','Good luck leaves a very legible paper trail.','There are harder ways to make the front page.']],
 prime:[
  ['Top-Price Crab Hits the Dock','A Premium Landing for @','Choice Crab Brings In the Dollars','Buyers Pay Up for This Catch','@ Finds the High-Paying Grounds','A Strong Price at the Weigh-In'],
  ['The money per kilo did the heavy lifting.','The catch came in on the better side of the price sheet.','The hold wasn’t the only thing carrying weight: so was the rate.','This is the sort of unit price a skipper puts in the good column.','A strong crab quote made each basket count.','On this receipt, the rate was the part worth circling.'],
  ['The skipper gets to look smug for one tide.','That chart work earned its keep.','The crew can call it skill until somebody proves otherwise.','A good price makes the run back feel shorter.','The next trip has something to live up to.','The wheelhouse can pin this one up.']],
 cheap:[
  ['Lots of Work for Dockside Change','Cut-Rate Crab for @','A Thin Price on the Landing Sheet','The Crew Hauled; the Price Didn’t','@ Faces a Tough Crab Quote','Cheap Crab Makes for Long Faces'],
  ['The crab came ashore at a modest price per kilo.','The buyer’s rate left little to celebrate.','The price on the slip wasn’t doing the crew any favors.','Working the gear is one thing. Getting paid well for it is another.','Nothing about the work got cheaper just because the crab did.','The catch counted; the unit price made it a harder sell.'],
  ['Maybe let someone else pick the next grounds.','The skipper might want to read the price board before the chart.','That’s a lot of sea to cross for a number like that.','The wheelhouse owes the deck a better spot next time.','A new bearing might do more than another speech from the captain.','The crew would probably trade the skipper’s excuses for a better quote.']],
 heavy:[
  ['A Heavy Landing for @','A Busy Shift at the Scales','@ Keeps the Dock Crew Moving','Serious Weight Comes Ashore','The Hold Earns Its Keep','A Big Haul at the Wharf'],
  ['This run brought weight worth writing down.','The catch filled a substantial share of the boat’s hold.','The load, not a rare bonus, was the story here.','The wharf had plenty to work through on this unload.','A good portion of the hold made its way over the rail.','The boat answered the scales with a sizeable delivery.'],
  ['That’s honest tonnage, whatever the price board says.','The crew earned a seat before the next tide.','The captain can claim a little credit for keeping the gear working.','A full shift at sea made a busy one ashore.','Some days the best brag is a heavy basket.','The dock crew will remember the weight.']],
 salmon:[
  ['Salmon Comes Ashore for @','Net Catch on the Landing Sheet','@ Brings In the Salmon','A Salmon Run Reaches the Wharf','The Net Pays a Visit to the Scales','Salmon Takes the Lead at the Dock'],
  ['It was the fish, rather than the crab, that led this tally.','The landing showed what a working net can bring back.','Salmon took the larger share of the weight.','The slip had more fish on it than crab.','This receipt belongs to the salmon side of the season.','The net put its own stamp on the unload.'],
  ['The pot crews can have the next headline.','There’s more than one way to keep a dock busy.','Good work from the net crew.','A reminder that crab doesn’t own the entire waterfront.','The weigh station doesn’t mind a change of catch.','The crew can mark the run down in the net log.']],
 routine:[
  ['Back at the Wharf for @','Another Catch on the Books','The Harbor Tallies @’s Landing','A Landing to Keep the Season Moving','@ Adds to the Season’s Ledger','A Working Landing at the Docks'],
  ['A straightforward delivery went across the scales.','The latest trip added another receipt to the ledger.','The catch came in without an exceptional price or a bonus.','It was a working landing instead of a record claim.','The new tally gives the boat something to build on.','The hold was unloaded and the dock recorded the catch.'],
  ['A season is made out of days like this.','Not every trip needs a tall tale.','The crew can put this one on the books and get on with it.','A clean receipt is a decent way to finish a run.','The next good grounds are still out there.','A skipper can work with a result like that.']],
};
const footnotes=[
 'Today’s receipt stands on its own; the next trip starts with an empty hold.',
 'The figure on the slip is for this unload, not the season so far.',
 'This edition counts what crossed the scales, not what the skipper thought was in the pots.',
 'Read the payment as a landing, not a ledger of the whole voyage’s costs.',
 'Anyone comparing skippers should keep both the weight and the rate in view.',
 'It’s the settled payment that makes the column, not the quote on the chart.',
 'Whatever was promised at sea, the weigh station put the actual catch on the record.',
 'The wharf can tally the catch. Whether the next trip pays better is up to the wheelhouse.',
];
export const HERALD_VARIANTS=Object.values(copy).reduce((n,parts)=>n+parts.reduce((m,part)=>m*part.length,footnotes.length),0);
const fmt=n=>formatMoney(n,'en');
const kg=n=>new Intl.NumberFormat('en-US',{maximumFractionDigits:1}).format(n);
export function buildHerald(issue){
 const design=boats.get(issue.boat),port=HERALD_PORTS[issue.port];
 const weight=issue.crab+issue.salmon,capacity=issue.capacity??design.capacity,load=weight/capacity;
 const loadPercent=Math.min(100,Math.floor(100*load+1e-9));
 const mostlyCrab=issue.crab>issue.salmon;
 const tone=issue.contractBonus>0?'contract':weight&&load<.5?'light':weight&&load<.8?'short':issue.bonus>0?'rare':
  mostlyCrab&&issue.crabRate>=160?'prime':mostlyCrab&&issue.crabRate<75?'cheap':
  issue.salmon>issue.crab?'salmon':load>=.9?'heavy':'routine';
 let seed=2166136261;
 for(const ch of issue.id)seed=Math.imul(seed^ch.charCodeAt(0),16777619)>>>0;
 const pick=options=>{const value=options[seed%options.length];seed=Math.floor(seed/options.length);return value;};
 const [headline,lead,closer]=copy[tone].map(pick);
 const note=pick(footnotes);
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
 const angle=(tone==='light'||tone==='short')&&(issue.bonus||mostlyCrab&&issue.crabRate>=160)
  ?issue.bonus?'The bonus helped the receipt, but it did not fill the hold.':'The good price softened the result, but it did not make up for the unused space.':'';
 return {tone,headline:headline.replaceAll('@',()=>issue.fleet?owner:issue.name),lead,closer,note:angle||note,design,port,loadPercent,
  receipt:`${subject} ${landed}.${fill} ${sale}${price}${premium}${bonus}`};
}
