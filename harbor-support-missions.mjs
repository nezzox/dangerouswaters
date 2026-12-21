import {vesselStats} from './career.mjs?v=0.18.136';
import {groundsAt} from './fishing-grounds.mjs?v=0.18.132';
import {BERTH,restoreBerth,serviceApproach,serviceOnlyQuayAt} from './harbor.mjs?v=0.18.132';
import {seaLane} from './navigation.mjs?v=0.18.132';
import {clearWater,inWorld,ST_PAUL_QUAY,OLD_HARBOR_QUAY} from './world.mjs?v=0.18.132';

// Gameplay abstractions for fictional charters, not operating instructions.
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const finite=(n,other=0)=>Number.isFinite(n)?n:other;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const pos=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&inWorld(p.x,p.y)?{x:p.x,y:p.y}:null;
const mark=(p,label,labelSv)=>({...p,label,labelSv});
const home=()=>mark({x:BERTH.x,y:BERTH.y},'Dutch Harbor','Dutch Harbor');
const button=(id,label,labelSv)=>({id,label,labelSv});
const available=(s,limit)=>!s.paused&&!s.moored&&!s.deckJob&&!s.incident&&!s.overboard&&!s.tow&&Math.abs(finite(s.speed))<limit;
const objective=(m,en,sv,actions=[])=>Object.assign(m,{objective:en,objectiveSv:sv,actions});
const radio=(ctx,en,sv)=>(ctx.radio||ctx.notify)?.(en,sv);
const weather=(s,ctx)=>typeof ctx.weather==='function'?(ctx.weather(s)||{}):(ctx.weather||s.realWeather?.value||{});
const stats=(s,ctx)=>typeof ctx.stats==='function'?ctx.stats(s):ctx.stats||vesselStats(s);
const int=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi;

const skippers=['Eli Brandt','Astrid Reyes','Hank Nordin','Tessa Marlow','Silas Kenji','Nora Hale'];
const sideNames=['east','southeast','south','southwest','west','northwest','north','northeast'];
const swedishSides=['öster','sydost','söder','sydväst','väster','nordväst','norr','nordost'];
function chooseMemorial(s,seed){
 const grounds=groundsAt(s.hour).sort((a,b)=>dist(a,BERTH)-dist(b,BERTH)).slice(0,4);
 // The near coastal grounds make this a shorter, story-led voyage.
 for(const g of grounds){
  for(const r of [0,320,650]){
   for(let p=0;p<8;p++){
    const t=(p+seed%8)*Math.PI/4,x=Math.round(g.x+Math.cos(t)*r),y=Math.round(g.y+Math.sin(t)*r);
    if(!inWorld(x,y)||!clearWater(x,y,130))continue;
    for(let i=0;i<8;i++){
     const side=(i+p+seed%8)%8,a=side*Math.PI/4,sideX=Math.cos(a),sideY=Math.sin(a);
     const approach={x:x+115*sideX,y:y+115*sideY};
     if(inWorld(approach.x,approach.y)&&clearWater(approach.x,approach.y,95)&&seaLane(approach,{x,y},30))return {x,y,side,sideX,sideY,ground:g.name};
    }
   }
  }
 }
 return null;
}
const wreathPoint=m=>mark({x:m.memorial.x+115*m.memorial.sideX,y:m.memorial.y+115*m.memorial.sideY},'Memorial approach','Infart till minnesplatsen');
function canWreath(s,m){
 const d=dist(s,m.memorial);
 return available(s,1.05)&&d>=45&&d<=168&&
  ((s.x-m.memorial.x)*m.memorial.sideX+(s.y-m.memorial.y)*m.memorial.sideY)/d>=.60;
}
function lastObjective(s,m){
 if(m.phase==='sail-to-memorial'){
  objective(m,`Approach the old fishing ground from the ${sideNames[m.memorial.side]}. Stop on the marked side to lay the wreath.`,
   `Närma dig den gamla fiskeplatsen från ${swedishSides[m.memorial.side]}. Stanna på den markerade sidan för att lägga kransen.`,
   canWreath(s,m)?[button('lay-wreath','Lay remembrance wreath','Lägg minneskransen')]:[]);
 }else if(m.phase==='return-retired-captain'){
  objective(m,`Bring Captain ${m.passenger.name} safely back to Dutch Harbor.`,`Kör tillbaka kapten ${m.passenger.name} till Dutch Harbor.`);
 }
}
function retired(index){
 return {index,name:skippers[index],backstory:'A retired skipper revisiting an old crew’s fishing ground.',
  backstorySv:'En pensionerad skeppare som återvänder till sin gamla besättnings fiskeplats.'};
}
const lastVoyage={
 name:'One Last Voyage',nameSv:'En sista resa',reward:550_000,duration:190,
 description:'Take a retired captain to an old fishing ground, lay a wreath, then return to Dutch Harbor.',
 descriptionSv:'Kör en pensionerad kapten till ett gammalt fiskevatten, lägg en minneskrans och återvänd till Dutch Harbor.',
 start(s,m,ctx={}){
  const seed=Math.abs(Math.floor(finite(m.seed))),memorial=chooseMemorial(s,seed);
  if(!memorial){ctx.fail?.('No safe memorial approach was available.','Det gick inte att hitta en säker infart till minnesplatsen.');return false;}
  m.passenger=retired(seed%skippers.length);m.memorial=memorial;m.radioStage=0;
  m.phase='sail-to-memorial';m.target=wreathPoint(m);lastObjective(s,m);
  radio(ctx,`Captain ${m.passenger.name}: “We used to fish that ground together. I’d like to see it one last time.”`,
   `Kapten ${m.passenger.name}: ”Vi fiskade där tillsammans förr. Jag vill se platsen en sista gång.”`);return true;
 },
 tick(s,m,dt,ctx={}){
  if(m.phase==='sail-to-memorial'&&m.radioStage<1&&dist(s,m.memorial)<2200){
   m.radioStage=1;
   radio(ctx,'“One winter we lost sight of the harbor lights for three days. This was the first ground we fished afterward.”',
    '”En vinter såg vi inte hamnljusen på tre dagar. Det här var den första platsen vi fiskade på efteråt.”');
  }
  lastObjective(s,m);
 },
 act(s,m,ctx={},id){
  if(id!=='lay-wreath'||m.phase!=='sail-to-memorial'||!canWreath(s,m))return false;
  m.wreathPlaced={x:s.x,y:s.y,placedAt:s.hour};m.phase='return-retired-captain';m.target=home();m.radioStage=2;lastObjective(s,m);
  radio(ctx,'“There. The sea can have the flowers. We’ll keep the names.”', '”Så. Havet får blommorna. Vi behåller namnen.”');return true;
 },
 dock(s,m,port,ctx={}){
  if(port!=='dutch'||m.phase!=='return-retired-captain'||!m.wreathPlaced)return false;
  m.phase='memorial-returned';m.target=null;m.actions=[];ctx.complete?.();return true;
 },
 read(raw){
  const phase=raw.phase,site=pos(raw.memorial),side=raw.memorial?.side,index=raw.passenger?.index;
  if(!['sail-to-memorial','return-retired-captain','memorial-returned'].includes(phase)||!site||!int(side,0,7)||!int(index,0,skippers.length-1))return null;
  const a=side*Math.PI/4,memorial={...site,side,sideX:Math.cos(a),sideY:Math.sin(a),ground:'Unalaska Shelf'};
  if(!clearWater(site.x,site.y,130))return null;
  const wreath=pos(raw.wreathPlaced);
  if(phase!=='sail-to-memorial'&&!wreath)return null;
  return {phase,memorial,passenger:retired(index),target:phase==='sail-to-memorial'?wreathPoint({memorial}):phase==='return-retired-captain'?home():null,
   radioStage:clamp(finite(raw.radioStage),0,2),wreathPlaced:wreath?{...wreath,placedAt:finite(raw.wreathPlaced.placedAt)}:null,actions:[]};
 },
};

const shelter={x:2130,y:680};
const routes={
 offshore:[{x:2380,y:-6180},{x:3500,y:-3550},{x:3300,y:-410},shelter],
 channel:[{x:-2000,y:-2900},{x:1150,y:-2720},{x:1880,y:-2180},{x:1960,y:-145},shelter],
};
const routeKeys=['offshore','channel'];
const copyRoute=choice=>routes[choice].map(p=>({...p}));
function towTarget(m){
 const end=m.routeIndex===m.route.length-1;
 return mark(m.route[m.routeIndex],end?'Sheltered waters':m.routeChoice==='channel'?'Sheltered channel':'Open-water route',
  end?'Skyddat vatten':m.routeChoice==='channel'?'Skyddad farled':'Rutten över öppet vatten');
}
const lineLength=(s,ctx)=>clamp(finite(stats(s,ctx)?.length,30)*.62+34,49,94);
export const supportVoyageBlocksSkip=m=>m?.kind==='quiet-tow'&&m.towBoat?.attached===true&&(m.phase==='choose-tow-route'||m.phase==='tow-to-shelter');
function canAttach(s,m,ctx){return available(s,1.1)&&dist(s,m.towBoat)<=lineLength(s,ctx)+54;}
function canRelease(s,m){
 return available(s,.9)&&m.towBoat.attached&&m.routeIndex===m.route.length-1&&dist(s,shelter)<=175&&dist(m.towBoat,shelter)<=205;
}
function towObjective(s,m,ctx){
 if(m.phase==='find-research-boat'){
  m.target=mark({x:m.towBoat.x,y:m.towBoat.y},'Distressed research vessel','Nödställt forskningsfartyg');
  objective(m,m.routeChoice?'The towline slipped. Return to the research vessel and reconnect.':'Reach the distressed research vessel and secure the towline.',
   m.routeChoice?'Bogserlinan släppte. Återvänd och koppla forskningsfartyget igen.':'Kör till forskningsfartyget och koppla bogserlinan.',
   canAttach(s,m,ctx)?[button('attach-tow','Secure towline','Koppla bogserlinan')]:[]);
 }else if(m.phase==='choose-tow-route'){
  objective(m,'Choose the wider open-water route, or a shorter channel with tighter turns.','Välj den bredare rutten i öppet vatten eller den kortare farleden med snävare svängar.',[
   button('tow-offshore','Take the open-water route','Ta rutten över öppet vatten'),button('tow-channel','Take the sheltered channel','Ta den skyddade farleden')
  ]);
 }else if(m.phase==='tow-to-shelter'){
  m.target=towTarget(m);
  const percent=Math.round(clamp(m.towBoat.strain,0,1)*100);
  objective(m,`Follow the tow route into sheltered waters. Towline strain: ${percent}%.`,
   `Följ bogserrutten till skyddat vatten. Belastning på bogserlinan: ${percent} %.`,
   canRelease(s,m)?[button('release-tow','Release tow in sheltered water','Släpp bogseringen i skyddat vatten')]:[]);
 }
}
function followTow(s,m,dt,ctx){
 const b=m.towBoat,moon=weather(s,ctx),heading=finite(s.heading),length=lineLength(s,ctx);
 const behind={x:s.x-Math.cos(heading)*length,y:s.y-Math.sin(heading)*length};
 const separation=dist(s,b),gap=dist(b,behind),elapsed=clamp(finite(dt),0,2);
 const turn=Math.abs(Math.atan2(Math.sin(heading-m.previousHeading),Math.cos(heading-m.previousHeading)));
 const travel=Math.min(gap,elapsed*clamp(2+gap*.28,3,13));
 const next=gap>.01?{x:b.x+(behind.x-b.x)*travel/gap,y:b.y+(behind.y-b.y)*travel/gap}:b;
 const blocked=!inWorld(next.x,next.y)||!clearWater(next.x,next.y,16)||travel>25&&!seaLane(b,next,16);
 if(!blocked&&gap>.6){
  const bearing=Math.atan2(next.y-b.y,next.x-b.x),arc=Math.atan2(Math.sin(bearing-b.heading),Math.cos(bearing-b.heading));
  b.heading+=arc*clamp(elapsed*.88,0,1);b.x=next.x;b.y=next.y;
 }
 m.previousHeading=heading;
 const harsh=clamp((finite(moon.waves)-.6)/7,0,1);
 const speed=clamp(Math.abs(finite(s.speed))/(m.routeChoice==='channel'?5.0:7.7),0,1.35);
 const abrupt=clamp(turn/Math.max(.06,elapsed)/.85,0,1);
 const stretch=clamp((separation-length-15)/120,0,1.75);
 const load=Math.abs(finite(s.speed))<.25&&separation<=length+22?0:.12+speed*.45+harsh*(m.routeChoice==='channel'?.10:.27)+abrupt*.31+stretch*.56+(blocked?.19:0);
 b.strain=clamp(b.strain+(clamp(load,0,1.19)-b.strain)*clamp(elapsed/6,0,1),0,1.16);
 m.overstrain=b.strain>=.96?finite(m.overstrain)+elapsed:0;
 if(separation>480||m.overstrain>=8||s.tow||s.overboard){
  b.attached=false;b.strain=0;m.overstrain=0;m.phase='find-research-boat';
  ctx.notify?.('The research vessel is adrift again. You can turn back and reconnect the towline.',
   'Forskningsfartyget driver igen. Vänd tillbaka och koppla linan på nytt.');
 }
}
const quietTow={
 name:'The Quiet Tow',nameSv:'Den tysta bogseringen',reward:1_400_000,duration:140,
 description:'Tow a disabled research vessel into sheltered Dutch Harbor waters.',
 descriptionSv:'Bogsera ett stillaliggande forskningsfartyg till skyddat vatten vid Dutch Harbor.',
 start(s,m,ctx={}){
  const offset=(Math.abs(Math.floor(finite(m.seed)))%7-3)*64;
  let p={x:-2450+offset,y:-7900-offset};
  if(!clearWater(p.x,p.y,180)||!routeKeys.every(key=>seaLane(p,routes[key][0],28)))p={x:-2450,y:-7900};
  m.phase='find-research-boat';m.towBoat={...p,heading:.44,attached:false,strain:0};
  m.routeChoice=null;m.route=[];m.routeIndex=0;m.overstrain=0;m.previousHeading=finite(s.heading);towObjective(s,m,ctx);
 },
 tick(s,m,dt,ctx={}){
  if(supportVoyageBlocksSkip(m)&&!s.paused&&dt>0)followTow(s,m,dt,ctx);
  if(m.phase==='tow-to-shelter'&&m.routeIndex<m.route.length-1&&dist(s,m.route[m.routeIndex])<=195)m.routeIndex++;
  towObjective(s,m,ctx);
 },
 act(s,m,ctx={},id){
  if(id==='attach-tow'&&m.phase==='find-research-boat'&&canAttach(s,m,ctx)){
   m.towBoat.attached=true;m.towBoat.strain=0;m.previousHeading=finite(s.heading);
   m.phase=m.routeChoice?'tow-to-shelter':'choose-tow-route';towObjective(s,m,ctx);return true;
  }
  if(m.phase==='choose-tow-route'&&supportVoyageBlocksSkip(m)&&(id==='tow-offshore'||id==='tow-channel')){
   m.routeChoice=id==='tow-channel'?'channel':'offshore';m.route=copyRoute(m.routeChoice);
   m.routeIndex=0;m.phase='tow-to-shelter';towObjective(s,m,ctx);return true;
  }
  if(id==='release-tow'&&m.phase==='tow-to-shelter'&&canRelease(s,m)){
   m.phase='tow-released';m.towBoat.attached=false;m.target=null;m.actions=[];ctx.complete?.();return true;
  }
  return false;
 },
 read(raw){
  const phase=raw.phase,p=pos(raw.towBoat),routeChoice=routeKeys.includes(raw.routeChoice)?raw.routeChoice:null;
  if(!p||!clearWater(p.x,p.y,15)||!['find-research-boat','choose-tow-route','tow-to-shelter','tow-released'].includes(phase)||phase==='tow-to-shelter'&&!routeChoice)return null;
  const route=routeChoice?copyRoute(routeChoice):[],routeIndex=clamp(Math.floor(finite(raw.routeIndex)),0,Math.max(0,route.length-1));
  const towBoat={...p,heading:finite(raw.towBoat.heading),attached:phase==='tow-to-shelter'||phase==='choose-tow-route',
   strain:clamp(finite(raw.towBoat.strain),0,1.16)};
  const target=phase==='tow-to-shelter'?towTarget({route,routeChoice,routeIndex}):phase==='tow-released'?null:mark(p,'Distressed research vessel','Nödställt forskningsfartyg');
  return {phase,towBoat,routeChoice,route,routeIndex,target,previousHeading:finite(raw.previousHeading),overstrain:clamp(finite(raw.overstrain),0,8),actions:[]};
 },
};

const stations=[ST_PAUL_QUAY,OLD_HARBOR_QUAY],coldWeight=320,minimumCondition=45;
const stationFor=(s,ctx)=>stations.find(q=>stats(s,ctx)?.length<=q.maxLength);
const coldTarget=q=>mark(serviceApproach(q),q.name,q.name);
const decayTime=q=>q.id==='st-paul'?3500:7100;
function cargoObjective(m){
 const site=stations.find(q=>q.id===m.destination);
 objective(m,`Deliver the research tank to ${site.name} · ${m.coldCargo.kg} kg · ${Math.floor(m.coldCargo.condition)}% condition.`,
  `Leverera forskningstanken till ${site.name} · ${m.coldCargo.kg} kg · ${Math.floor(m.coldCargo.condition)} % kondition.`);
}
function ageCargo(s,m,ctx){
 if(m.phase!=='research-cargo-aboard')return;
 const q=stations.find(site=>site.id===m.destination),w=weather(s,ctx),cargo=m.coldCargo;
 const now=finite(s.hour,cargo.lastHour),elapsed=Math.max(0,now-cargo.lastHour);
 cargo.lastHour=Math.max(cargo.lastHour,now);
 // Agitation and warm weather stress the separate fictional live tank. Taking
 // the slightly longer sheltered leg may be worthwhile during a rough front.
 const waves=clamp((finite(w.waves)-.4)/6,0,1),wind=clamp((finite(w.wind)-8)/38,0,1),heat=clamp((finite(w.temperature)-3)/16,0,1);
 const shock=.64*waves+.31*wind+.22*heat;
 cargo.condition=Math.max(0,cargo.condition-100*elapsed/decayTime(q)*(1+shock));
 if(cargo.condition<minimumCondition){
  m.phase='research-cargo-lost';m.target=null;cargo.kg=0;m.actions=[];
  ctx.fail?.('The live research stock is no longer viable. It was never part of your sellable catch.',
   'Forskningslasten är inte längre livskraftig. Den ingick aldrig i din säljbara fångst.');
 }else cargoObjective(m);
}
const coldCargo={
 name:'Cold Cargo',nameSv:'Kall last',reward:850_000,duration:6100,
 description:'Deliver a separate tank of live research crab to a service station before its condition drops.',
 descriptionSv:'Leverera en separat tank levande forskningskrabba till en servicestation innan konditionen blir för låg.',
 available(s,ctx={}){return !!stationFor(s,ctx);},
 start(s,m,ctx={}){
  const q=stationFor(s,ctx);
  if(!q){ctx.fail?.('This hull is too long for either research handover quay.','Det här fartyget är för långt för båda forskningskajerna.');return false;}
  m.destination=q.id;m.phase='research-cargo-aboard';m.target=coldTarget(q);
  m.coldCargo={kg:coldWeight,condition:100,lastHour:s.hour};cargoObjective(m);return true;
 },
 tick(s,m,dt,ctx={}){ageCargo(s,m,ctx);},
 dock(s,m,port,ctx={}){
  if(m.phase!=='research-cargo-aboard'||port!==m.destination||serviceOnlyQuayAt(s)?.id!==port||!s.moored)return false;
  const mooring=restoreBerth(s.moored,vesselStats(s).id);
  if(!mooring||dist(s,mooring)>.5)return false;
  ageCargo(s,m,ctx);
  if(m.phase!=='research-cargo-aboard')return false;
  m.phase='research-cargo-delivered';m.coldCargo.kg=0;m.target=null;m.actions=[];ctx.complete?.();return true;
 },
 read(raw){
  const q=stations.find(site=>site.id===raw.destination),phase=raw.phase,cargo=raw.coldCargo;
  if(!q||!['research-cargo-aboard','research-cargo-delivered','research-cargo-lost'].includes(phase)||
   !Number.isFinite(cargo?.condition)||!Number.isFinite(cargo.lastHour))return null;
  const condition=clamp(cargo.condition,0,100),aboard=phase==='research-cargo-aboard';
  if(aboard&&condition<minimumCondition)return null;
  return {destination:q.id,phase,coldCargo:{kg:aboard?coldWeight:0,condition,lastHour:Math.max(finite(raw.acceptedAt),cargo.lastHour)},target:aboard?coldTarget(q):null,actions:[]};
 },
};

export const SUPPORT_MISSIONS=Object.freeze({
 'last-voyage':Object.freeze(lastVoyage),'quiet-tow':Object.freeze(quietTow),'cold-cargo':Object.freeze(coldCargo),
});
