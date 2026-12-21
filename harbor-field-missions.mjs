import {ST_PAUL_QUAY,OLD_HARBOR_QUAY,clearWater,geoToWorld,inWorld} from './world.mjs?v=0.18.132';
import {QUAY,restoreBerth,serviceApproach} from './harbor.mjs?v=0.18.132';
import {vesselStats} from './career.mjs?v=0.18.138';
import {SONAR_GRADES} from './sonar-bands.mjs?v=0.18.132';
import {travelBoost} from './speed-curve.mjs?v=0.18.132';
import {fuelBurnRate} from './fuel-economy.mjs?v=0.18.132';
import {electricBurn} from './energy.mjs?v=0.18.132';
import {grantVolkovPot} from './volkov-pots.mjs?v=0.18.138';

const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const finite=n=>Number.isFinite(n)&&n>=0&&n<=1e8;
const within=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
const point=({x,y},label,labelSv,other={})=>({x,y,label,labelSv,...other});
const action=(id,label,labelSv)=>({id,label,labelSv});
const DUTCH=point(serviceApproach(QUAY),'Dutch Harbor','Dutch Harbor');
const ports={
 'dutch':QUAY,
 'st-paul':ST_PAUL_QUAY,
 'old-harbor':OLD_HARBOR_QUAY
};
function hashId(id){
 let h=0x811c9dc5;
 for(const c of String(id??'').slice(0,128))h=Math.imul(h^c.charCodeAt(0),0x01000193);
 return h>>>0;
}
const canWork=s=>!s.paused&&!s.deckJob&&!s.tow&&!s.overboard&&!s.moored&&Math.abs(s.speed??Infinity)<=2.1;
function isDocked(s,port){
 const q=ports[port],m=s.moored;
 return !!q&&!!m&&!s.deckJob&&dist(s,m)<1&&dist(m,q)<350&&!!restoreBerth(m,s.career?.boat);
}
const expired=(s,m)=>!finite(s.hour)||s.hour>=m.deadline;
const terminal=m=>m.phase==='complete'||m.phase==='failed';
const clearActions=m=>{m.actions=[];};
function done(m,ctx,bonus=0){
 if(terminal(m))return false;
 m.phase='complete';m.target=null;m.via=[];clearActions(m);
 ctx.complete(bonus);return true;
}
function failed(m,ctx,en,sv){
 if(terminal(m))return false;
 m.phase='failed';m.target=null;m.via=[];clearActions(m);
 ctx.fail(en,sv);return true;
}
function beforeAction(s,m,ctx,label,labelSv){
 if(terminal(m))return false;
 if(expired(s,m)){failed(m,ctx,label,labelSv);return false;}
 return true;
}
function readBase(m){
 if(!m||!finite(m.acceptedAt)||!finite(m.deadline)||m.deadline<=m.acceptedAt)return null;
 const {target,via,actions,objective,objectiveSv,...base}=m;
 return {...base,actions:[]};
}

const RADIO_CONTACTS=[
 ['Weak distress signal','Svag nödsignal','Floating debris','Flytande vrakdelar'],
 ['Emergency beacon heard','Nödsändare hörs','Damaged emergency beacon','Skadad nödsändare'],
 ['Last reported flare','Senast sedd nödraket','Life raft','Livflotte']
];
const samples=(rows)=>rows.map(row=>row.map(([lon,lat])=>geoToWorld(lon,lat)));
const RADIO_AREAS=samples([
 [[-166.44,53.991],[-166.40,54.015],[-166.34,54.043]],
 [[-166.43,54.035],[-166.39,54.051],[-166.35,54.062]]
]);
const GHOST_AREAS=samples([
 [[-166.41,54.009],[-166.399,54.016],[-166.383,54.021]],
 [[-166.36,54.023],[-166.347,54.032],[-166.335,54.038]]
]);
const searchSpotCache=new WeakMap();
function searchSpots(m,mode){
 const cached=searchSpotCache.get(m);
 if(cached?.mode===mode&&cached.id===m.id)return cached.spots;
 const h=hashId(m.id),areas=mode==='radio'?RADIO_AREAS:GHOST_AREAS;
 const spots=areas[h%areas.length].map((center,i)=>{
  const angle=((h>>>7)+i*97)%360*Math.PI/180,r=(mode==='radio'?240:125)+((h>>>16)+i*47)%120;
  const offset={x:center.x+Math.cos(angle)*r,y:center.y+Math.sin(angle)*r};
  // Every authored search circle is offshore; keep a safe fallback for map updates.
  return {center,contact:inWorld(offset.x,offset.y)&&clearWater(offset.x,offset.y,28)?offset:center};
 });
 searchSpotCache.set(m,{mode,id:m.id,spots});return spots;
}
const RADIO_EXPIRED=['The search window closed before the crew reached safety.','Tiden tog slut innan besättningen kom i säkerhet.'];
function radioView(m){
 m.via=[];clearActions(m);
 if(m.phase==='return'){
  m.target=DUTCH;m.objective='Survivor on board. Moor at sheltered Dutch Harbor for the hand-off.';
  m.objectiveSv='Överlevande ombord. Lägg till i skyddade Dutch Harbor för överlämning.';
  return;
 }
 if(m.phase!=='search'){m.target=null;return;}
 const {center,contact}=searchSpots(m,'radio')[m.leg],s=RADIO_CONTACTS[m.leg];
 m.target=m.found?point(contact,s[2],s[3]):point(center,s[0],s[1],{radius:480,approximate:true});
 m.objective=m.found?'Slow down alongside the sighting and investigate.':`VHF clue ${m.leg+1}/3: search the marked area for a sighting.`;
 m.objectiveSv=m.found?'Sakta in vid fyndet och undersök.':`VHF-ledtråd ${m.leg+1}/3: sök efter ett fynd i det markerade området.`;
}
function radioStart(s,m){
 Object.assign(m,{phase:'search',leg:0,found:false,storm:0,lastStormHour:s.hour});
 radioView(m);return true;
}
function radioTick(s,m,dt,ctx){
 if(!beforeAction(s,m,ctx,...RADIO_EXPIRED))return false;
 if(m.phase!=='search'||s.paused)return false;
 const hourStep=Math.max(0,s.hour-(m.lastStormHour??s.hour));m.lastStormHour=s.hour;
 const wave=ctx.weather?.waves??s.realWeather?.value?.waves??(s.weatherOverride==='rough'?5.5:0);
 if(!s.moored&&dist(s,searchSpots(m,'radio')[m.leg].center)<3500){
  if(wave>=6.5)m.storm=Math.min(8,m.storm+hourStep);
  else m.storm=Math.max(0,m.storm-hourStep/2);
 }
 if(m.storm>=8)return failed(m,ctx,'Storm seas ended the search before the raft could be reached.','Stormsjön avbröt söket innan du nådde livflotten.');
 const {contact}=searchSpots(m,'radio')[m.leg];
 if(!m.found&&dist(s,contact)<=185){
  m.found=true;radioView(m);
  ctx.notify(m.leg===2?'Life raft spotted. Slow down to bring the survivor aboard.':'Contact spotted. Slow down to investigate.',
   m.leg===2?'Livflotta i sikte. Sakta in för att ta ombord den överlevande.':'Fynd i sikte. Sakta in och undersök.');
 }
 m.actions=m.found&&dist(s,contact)<=92&&canWork(s)?[
  m.leg===2?action('rescue','Bring survivor aboard','Ta ombord den överlevande'):action('investigate','Investigate sighting','Undersök fyndet')]:[];
 return true;
}
function radioAct(s,m,ctx,choice){
 if(!beforeAction(s,m,ctx,...RADIO_EXPIRED)||m.phase!=='search'||!m.found||!canWork(s)||dist(s,searchSpots(m,'radio')[m.leg].contact)>92)return false;
 if(m.leg===2){
  if(choice!=='rescue')return false;
  m.phase='return';radioView(m);
  ctx.notify('Survivor recovered. Head for Dutch Harbor.','Överlevande bärgad. Sätt kurs mot Dutch Harbor.');
 }else{
  if(choice!=='investigate')return false;
  ctx.notify(m.leg===0?'The debris carries a call sign. A second VHF bearing is marked.':'The beacon log gives the last flare bearing. A third VHF clue is marked.',
   m.leg===0?'Vrakdelarna bär en anropssignal. Nästa VHF-bäring visas på sjökortet.':'Nödsändarens logg visar sista nödraketens bäring. En tredje VHF-ledtråd visas.');
  m.leg++;m.found=false;radioView(m);
 }
 return true;
}
function radioDock(s,m,port,ctx){
 return beforeAction(s,m,ctx,...RADIO_EXPIRED)&&m.phase==='return'&&port==='dutch'&&isDocked(s,port)&&done(m,ctx);
}
function radioRead(raw){
 const m=readBase(raw);
 if(!m||!['search','return'].includes(m.phase)||!within(m.leg,2)||m.phase==='return'&&m.leg!==2)return null;
 m.found=m.found===true;
 m.storm=Number.isFinite(m.storm)?Math.max(0,Math.min(8,m.storm)):0;
 m.lastStormHour=finite(m.lastStormHour)?Math.max(m.acceptedAt,Math.min(m.deadline,m.lastStormHour)):m.acceptedAt;
 radioView(m);return m;
}

const OFFSHORE=samples([[
 [-166.49,53.935],[-168,56.1],[-170.26,57.11],[-166.37,54.015],[-166.10,53.995],[-164,53.7],[-152.7,56.35],[-153.45,57.0]
]])[0];
const corridors={'dutch/st-paul':[0,1,2], 'st-paul/old-harbor':[2,5,6,7]};
const POST_STOPS=['st-paul','old-harbor'];
const transit=(from,to)=>corridors[from+'/'+to].map(i=>OFFSHORE[i]);
function postTrip(from,to){
 const via=transit(from,to),pts=[serviceApproach(ports[from]),...via,serviceApproach(ports[to])];
 return pts.slice(1).reduce((sum,p,i)=>sum+dist(p,pts[i]),0)*1.12;
}
function postPlan(s,first,second){
 const stats=vesselStats(s),wave=2.6,top=stats.top/(1+wave*.06),speed=top*.95,progress=speed*travelBoost(speed);
 const fromDutch=postTrip('dutch',first),fromFirst=postTrip(first,second);
 const fuelPerSecond=stats.powertrain==='electric'?electricBurn(.95,stats,1):fuelBurnRate(.95,stats.fuelUse);
 return {
  required:Math.max(fromDutch,fromFirst)*fuelPerSecond/progress*1.12,
  // Slow running, refueling and weather allowances; clock uses hours/45s.
  hours:Math.ceil(((fromDutch+fromFirst)/((top*.76)*travelBoost(top*.76))/45*1.55+144)/24)*24
 };
}
function postBlock(s){
 if(vesselStats(s).length>ST_PAUL_QUAY.maxLength)return 'St. Paul requires a vessel no longer than 61 m.';
 const tank=vesselStats(s).tank;
 if(tank<postPlan(s,...POST_STOPS).required)
  return 'This route needs a larger fuel or battery reserve.';
 return '';
}
const POST_EXPIRED=['The harbor mail missed the delivery deadline.','Hamnposten kom inte fram före tidsfristen.'];
function postView(m){
 if(m.phase!=='deliver'){m.target=null;m.via=[];clearActions(m);return;}
 const next=POST_STOPS[m.leg],from=m.leg?POST_STOPS[0]:'dutch',q=ports[next];
 m.target=point(serviceApproach(q),q.name,q.name);
 m.via=transit(from,next).map((p,i)=>point(p,`Offshore waypoint ${i+1}`,`Vägpunkt till havs ${i+1}`));
 m.objective=m.leg?`Final sealed bag: dock at ${q.name}.`:`Dock at ${q.name} with the first sealed bag. Refuel there before the next leg.`;
 m.objectiveSv=m.leg?`Sista förseglade postsäcken: lägg till vid ${q.name}.`:`Lägg till vid ${q.name} med första postsäcken. Tanka inför nästa etapp.`;
 clearActions(m);
}
function postStart(s,m,ctx){
 const calc=postPlan(s,...POST_STOPS),stats=vesselStats(s);
 const block=postBlock(s)||(stats.tank<calc.required?'This route needs a larger fuel or battery reserve.':'');
 if(block){
  ctx.notify(block,stats.length>61?'St. Paul tar båtar på högst 61 meter.':'Rutten kräver större bränsle- eller batterireserv.');
  return false;
 }
 Object.assign(m,{phase:'deliver',leg:0,deadline:Math.max(m.deadline,s.hour+calc.hours)});
 postView(m);return true;
}
function postDock(s,m,port,ctx){
 if(!beforeAction(s,m,ctx,...POST_EXPIRED)||m.phase!=='deliver'||port!==POST_STOPS[m.leg]||!isDocked(s,port))return false;
 if(m.leg===1)return done(m,ctx);
 m.leg=1;postView(m);
 ctx.notify('First mailbag delivered. The final destination is marked on the chart.','Första postsäcken levererad. Slutdestinationen visas nu på sjökortet.');
 return true;
}
function postRead(raw){
 const m=readBase(raw);
 if(!m||m.phase!=='deliver'||!within(m.leg,1)||m.deadline-m.acceptedAt>30000)return null;
 postView(m);return m;
}

const GHOST_EXPIRED=['The ghost gear recovery window closed.','Tidsfristen för bärgning av spökredskap tog slut.'];
const VOLKOV_BONUS=100000;
const volkovLeg=m=>hashId(m.id)%3;
function ghostView(m){
 m.via=[];clearActions(m);
 if(m.phase==='return'){
  m.target=DUTCH;
  m.objective='Three pots recovered. Bring them to the receiving crew in Dutch Harbor.';
  m.objectiveSv='Tre tinor bärgade. Lämna dem till mottagningen i Dutch Harbor.';return;
 }
 if(!['search','tag'].includes(m.phase)){m.target=null;return;}
 const {center,contact}=searchSpots(m,'ghost')[m.leg];
 m.target=m.found?point(contact,'Ghost gear contact','Spökredskap lokaliserat'):point(center,'Abandoned fishing lane','Övergiven fiskelinje',{radius:360,approximate:true});
 m.objective=m.phase==='tag'?'A Volkov tag was found. Return the pot for a bonus, or keep it as equipment.':
  m.found?'Slow down at the marked pot to recover it.':`Search the old lane for abandoned pot ${m.leg+1}/3. Sonar extends the detection range.`;
 m.objectiveSv=m.phase==='tag'?'Tinan är Volkov-märkt. Lämna tillbaka den för bonus, eller behåll den som utrustning.':
  m.found?'Sakta in vid den markerade tinan för att bärga den.':`Sök längs den gamla linjen efter tina ${m.leg+1}/3. Ekolodet ger längre räckvidd.`;
}
function ghostStart(s,m){
 Object.assign(m,{phase:'search',leg:0,found:false,volkov:null});
 ghostView(m);return true;
}
function ghostTick(s,m,dt,ctx){
 if(!beforeAction(s,m,ctx,...GHOST_EXPIRED)||!['search','tag'].includes(m.phase)||s.paused)return false;
 const {contact}=searchSpots(m,'ghost')[m.leg],d=dist(s,contact);
 const sonar=SONAR_GRADES[Math.min(5,Math.floor(s.career?.parts?.sonar??0))-1];
 if(!m.found&&d<=Math.max(120,sonar?.radius??0)){
  m.found=true;ghostView(m);
  ctx.notify('Abandoned pot located. Its position is marked on the chart.','Övergiven tina hittad. Positionen visas på sjökortet.');
 }
 if(m.phase==='tag'){
  m.actions=[action('return-tag','Return Volkov pot','Lämna tillbaka Volkov-tinan'),action('keep-tag','Keep Volkov pot','Behåll Volkov-tinan')];
 }else m.actions=m.found&&d<=92&&canWork(s)?[action('recover','Recover ghost pot','Bärga spöktinan')]:[];
 return true;
}
function advanceGhost(m){
 m.leg++;m.found=false;m.phase=m.leg===3?'return':'search';
 ghostView(m);
}
function ghostAct(s,m,ctx,choice){
 if(!beforeAction(s,m,ctx,...GHOST_EXPIRED))return false;
 if(m.phase==='tag'){
  if(!['return-tag','keep-tag'].includes(choice))return false;
  m.volkov=choice==='keep-tag'?'kept':'returned';
  advanceGhost(m);return true;
 }
 if(m.phase!=='search'||choice!=='recover'||!m.found||!canWork(s)||dist(s,searchSpots(m,'ghost')[m.leg].contact)>92)return false;
 if(m.leg===volkovLeg(m)){
  m.phase='tag';ghostView(m);
  ctx.notify('Recovered pot carries a Volkov tag. Choose what to do with it.','Den bärgade tinan har en Volkov-bricka. Välj vad du vill göra med den.');
 }else advanceGhost(m);
 return true;
}
function ghostDock(s,m,port,ctx){
 if(!beforeAction(s,m,ctx,...GHOST_EXPIRED)||m.phase!=='return'||port!=='dutch'||!isDocked(s,port))return false;
 if(m.volkov==='kept'&&!grantVolkovPot(s)){
  ctx.notify('Deck inventory is full. Free a pot slot and dock again to claim the kept Volkov pot.',
   'Däcksinventariet är fullt. Frigör en tinplats och lägg till igen för att hämta Volkov-tinan.');
  return false;
 }
 return done(m,ctx,m.volkov==='returned'?VOLKOV_BONUS:0);
}
function ghostRead(raw){
 const m=readBase(raw);
 if(!m||!['search','tag','return'].includes(m.phase)||!within(m.leg,3)||
  (m.phase==='return')!==(m.leg===3)||m.phase==='tag'&&m.leg!==volkovLeg(m))return null;
 const prior=m.leg>volkovLeg(m),chosen=['kept','returned'].includes(m.volkov);
 if(prior!==chosen)return null;
 m.found=m.phase==='tag'||m.found===true;m.volkov=prior?m.volkov:null;
 ghostView(m);return m;
}

export const FIELD_MISSIONS=Object.freeze({
 radio:Object.freeze({name:'Last Radio Call',nameSv:'Sista radioanropet',reward:1500000,duration:220,
  start:radioStart,tick:radioTick,act:radioAct,dock:radioDock,read:radioRead}),
 post:Object.freeze({name:'The Bering Sea Post',nameSv:'Beringhavets post',reward:350000,duration:2400,
  eligible:s=>!postBlock(s),block:postBlock,start:postStart,
  tick:(s,m,dt,ctx)=>beforeAction(s,m,ctx,...POST_EXPIRED),dock:postDock,read:postRead}),
 ghost:Object.freeze({name:'Ghost Gear Bounty',nameSv:'Hittelön för spökredskap',reward:800000,duration:240,
  start:ghostStart,tick:ghostTick,act:ghostAct,dock:ghostDock,read:ghostRead})
});
