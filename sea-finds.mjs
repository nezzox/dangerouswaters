import {sounderCellCenter,forgetSounderCell} from './fishing-log.mjs?v=0.18.126';
import {clearWater,inWorld,WORLD_BOUNDS} from './world.mjs?v=0.18.126';
import {groundsAt} from './fishing-grounds.mjs?v=0.18.126';
import {RARE_CATCHES,awardRareCatch} from './rare-catch.mjs?v=0.18.126';
import {buoyFindAt,buoyFindById} from './buoy-loot.mjs?v=0.18.126';
import {grantVolkovPot} from './volkov-pots.mjs?v=0.18.126';

export const SECRET_RADIUS=1250,SECRET_RATE=2000,SEA_FIND_RANGE=80;
const sight=950,plate={id:'nameplate',value:6500,name:{en:'Brass nameplate',sv:'Namnskylt i mässing'},description:{en:'Dutch Harbor can trace the old vessel and pays for its return.',sv:'Dutch Harbor kan spåra den gamla båten och betalar för att få tillbaka skylten.'}};
const specials=RARE_CATCHES.filter(r=>r.species==='crab'&&r.tier==='Rare');
const kinds=['marked','logbook','volkov'];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const validPoint=p=>p&&inWorld(p.x,p.y)&&clearWater(p.x,p.y,25);
const cleanRoll=n=>Number.isFinite(n)?Math.min(.999999999,Math.max(0,n)):0;
export const seaFindItem=id=>id===plate.id?plate:buoyFindById(id);
export const seaFindCatchRate=point=>point.secretCrab==='rich'?SECRET_RATE:null;
export const spottedSeaBuoy=s=>s.seaFinds?.buoy?.spotted?s.seaFinds.buoy:null;
export function seaFindDisplay(s){
 const buoy=spottedSeaBuoy(s),find=s.seaFinds;
 return {buoy,last:buoy?null:find?.last,ground:find?.ground};
}
export const seaFindFlashes=time=>time%2.6<.24||time%2.6>.43&&time%2.6<.58;
// Recovery mass is independent of auction value and the weighted loot odds.
const heavyLoot=new Set(['blue-enamel-whaling-company-sign','crated-marine-master-clock','pair-of-lighthouse-objective-lenses','maritime-auction-sample-trunk','solid-silver-ships-service','gold-trade-bars-in-a-lead-lined-box','gold-payroll-chest']);
export function heavySeaFind(buoy){
 if(buoy?.kind==='volkov')return true;
 if(buoy?.kind!=='marked'||buoy.roll<.28)return false;
 return heavyLoot.has(buoyFindAt((buoy.roll-.28)/.72)?.id);
}
export function seaFindWaveLimit(buoy,design){
 return !heavySeaFind(buoy)?Infinity:design?.hullStyle==='deepwell'?8:4.5;
}
const insideGround=(p,g)=>dist(p,g)<=SECRET_RADIUS;
export function seaFindGroundAt(s,p){
 const finds=s.seaFinds;
 if(finds?.ground&&insideGround(p,finds.ground))return 'rich';
 if(finds?.spent?.some(g=>insideGround(p,g)))return 'spent';
 return null;
}
export function markSeaFindPot(s,p){
 const mark=seaFindGroundAt(s,p);
 if(mark){p.secretCrab=mark;if(mark==='rich')p.stockAtSet=1;}
 return p;
}
export function trackSeaFindGround(s){
 const f=s.seaFinds,g=f?.ground;if(!g)return false;
 if(insideGround(s,g)){g.visited=true;return false;}
 if(!g.visited)return false;
 f.ground=null;(f.spent??=[]).push({x:g.x,y:g.y});if(f.spent.length>256)f.spent.shift();
 for(const key of Object.keys(s.sounderLog||{}))if(insideGround(sounderCellCenter(key),g))forgetSounderCell(s,key);
 for(const vessel of [s,...(s.career?.fleet||[]),...(s.career?.storedBoats||[])]){
  for(const p of vessel.pots||[]){
   const origin=p.drift?{x:p.drift.originX,y:p.drift.originY}:p;
   if(insideGround(origin,g))p.secretCrab='spent';
  }
 }
 return true;
}
function chooseGround(s,roll){
 const r=cleanRoll(roll),base=groundsAt(s.worldHour??s.hour);
 for(let i=0;i<80;i++){
  const angle=r*Math.PI*2+i*2.39996323,d=6000+33000*((r+i*.61803398875)%1);
  const x=s.x+Math.cos(angle)*d,y=s.y+Math.sin(angle)*d;
  if(x<WORLD_BOUNDS.left+SECRET_RADIUS||x>WORLD_BOUNDS.right-SECRET_RADIUS||y<WORLD_BOUNDS.top+SECRET_RADIUS||y>WORLD_BOUNDS.bottom-SECRET_RADIUS)continue;
  if(!clearWater(x,y,SECRET_RADIUS+100)||!clearWater(x,y,SECRET_RADIUS*.5))continue;
  const p={x,y};
  if(base.some(g=>dist(g,p)<Math.max(g.rx,g.ry)+SECRET_RADIUS+4500)||s.seaFinds.spent?.some(g=>dist(g,p)<2*SECRET_RADIUS))continue;
  return {...p,visited:false};
 }
 return null;
}
export function tickSeaFinds(s,random=Math.random,{sheltered=false}={}){
 const retired=trackSeaFindGround(s);
 // Insulated from the catch/incident PRNG; no weather activity while moored.
 if(sheltered||s.moored||s.overboard||s.tow)return retired?'retired':null;
 const roll=()=>cleanRoll(random());
 const f=s.seaFinds??={nextAt:s.hour+30+24*roll(),buoy:null,ground:null,spent:[],sold:{},last:null};
 let b=f.buoy;
 if(b&&s.hour>=b.until&&s.deckJob?.seaFind!==true&&s.suspendedDeckWork?.seaFind!==true){b=f.buoy=null;f.nextAt=s.hour+12;}
 if(!b&&s.hour>=f.nextAt&&Math.abs(s.speed)>.35){
  for(let i=0;i<12;i++){
   const a=s.heading+(roll()-.5)*Math.PI*.78+i*2.39996323,d=470+670*roll();
   const x=s.x+Math.cos(a)*d,y=s.y+Math.sin(a)*d;
   if(!validPoint({x,y})||!clearWater((x+s.x)/2,(y+s.y)/2,30))continue;
   const type=roll();
   b=f.buoy={x,y,kind:type<.03&&!f.ground?'logbook':type>=.89?'volkov':'marked',roll:roll(),until:s.hour+30,spotted:false};
   f.nextAt=s.hour+28+48*roll();break;
  }
  if(!b)f.nextAt=s.hour+2;
 }
 if(b&&!b.spotted&&dist(s,b)<=sight){b.spotted=true;return 'spotted';}
 return retired?'retired':null;
}
export function resolveSeaFind(s,grant=grantVolkovPot){
 const f=s.seaFinds,b=f?.buoy;if(!b?.spotted||s.deckJob?.seaFind!==true)return null;
 f.buoy=null;
 let result;
 if(b.kind==='logbook'&&!f.ground){
  const found=chooseGround(s,b.roll);
  if(found){f.ground=found;result={kind:'logbook'};}
 }
 if(!result&&b.kind==='volkov'&&s.deck+(s.pots?.length||0)<200&&grant(s))result={kind:'volkov'};
 if(!result){
  const r=b.kind==='marked'?b.roll:0;
  if(r>=.2&&r<.28){
   const special=specials[Math.floor((r-.2)/.08*specials.length)];
   if(special&&awardRareCatch(s,s,special.id))result={kind:'rare',id:special.id};
  }
  if(!result){
   const item=r<.2?plate:buoyFindAt((r-.28)/.72);
   if(!item)return null;
   if(item.value){f.sold??={};f.sold[item.id]=Math.min(999,(f.sold[item.id]||0)+1);}
   result={kind:item===plate?'plate':'item',id:item.id};
  }
 }
 return f.last=result;
}
export function seaFindValue(s){return Object.entries(s.seaFinds?.sold||{}).reduce((total,[id,n])=>total+(seaFindItem(id)?.value||0)*n,0);}
function clearPaidFind(f){
 const last=f.last;
 if((last?.kind==='plate'||last?.kind==='item')&&seaFindItem(last.id)?.value>0&&!f.sold[last.id])f.last=null;
}
export function takeSeaFindPayments(s){
 const amount=seaFindValue(s),f=s.seaFinds;
 if(f){f.sold={};clearPaidFind(f);}
 return amount;
}
export function readSeaFinds(s,raw){
 if(!raw){delete s.seaFinds;if(s.deckJob?.seaFind)s.deckJob=null;if(s.suspendedDeckWork?.seaFind)delete s.suspendedDeckWork;return;}
 const {buoy,ground,last}=raw;
 const validBuoy=validPoint(buoy)&&kinds.includes(buoy.kind)&&Number.isFinite(buoy.until);
 const f=s.seaFinds={
  nextAt:Number.isFinite(raw.nextAt)?Math.max(s.hour,Math.min(s.hour+100,raw.nextAt)):s.hour+30,
  buoy:validBuoy?{x:buoy.x,y:buoy.y,kind:buoy.kind,roll:cleanRoll(buoy.roll),until:Math.min(buoy.until,s.hour+30),spotted:buoy.spotted===true}:null,
  ground:validPoint(ground)?{x:ground.x,y:ground.y,visited:ground.visited===true}:null,
  spent:Array.isArray(raw.spent)?raw.spent.slice(-256).filter(validPoint).map(({x,y})=>({x,y})):[],
  sold:Object.fromEntries(Object.entries(raw.sold||{}).filter(([id,n])=>seaFindItem(id)?.value>0&&Number.isSafeInteger(n)&&n>0).map(([id,n])=>[id,Math.min(n,999)])),
  last:last&&(last.kind==='logbook'||last.kind==='volkov'||((last.kind==='plate'||last.kind==='item')&&seaFindItem(last.id))||(last.kind==='rare'&&specials.some(r=>r.id===last.id)))?{kind:last.kind,id:last.id}:null,
 };
 clearPaidFind(f);
 for(const vessel of [s,...(s.career?.fleet||[]),...(s.career?.storedBoats||[])]){
  for(const p of vessel.pots||[]){
   if(!p.secretCrab)continue;
   const origin=p.drift?{x:p.drift.originX,y:p.drift.originY}:p;
   const mark=seaFindGroundAt(s,origin);
   if(mark)p.secretCrab=mark;
   else if(p.secretCrab!=='spent')delete p.secretCrab;
  }
 }
 if(s.deckJob?.seaFind&&(!f.buoy?.spotted||dist(s.deckJob,f.buoy)>.01))s.deckJob=null;
 if(s.suspendedDeckWork?.seaFind&&(!f.buoy?.spotted||dist(s.suspendedDeckWork,f.buoy)>.01))delete s.suspendedDeckWork;
}
