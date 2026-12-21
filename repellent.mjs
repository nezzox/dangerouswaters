// Fishing-game equipment. Hours on a player's pot use that player's soak clock;
// Volkov's scripted pots use the shared market clock instead.
import {unlocatedPot} from './storm-buoys.mjs?v=0.18.132';

export const REPELLENT_RANGE=160;
export const REPELLENT_HOURS=8;
export const REPELLENT_RADIUS=120;
const SOAK_LIMIT=36, MAX_HOUR=1e8;
const finitePoint=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y)&&Math.abs(p.x)<4e6&&Math.abs(p.y)<4e6;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const potNumber=id=>Number.isInteger(id)&&id>0&&id<=1e6;
const hour=h=>Number.isFinite(h)&&h>=0&&h<=MAX_HOUR;
const active=(intervals,h)=>intervals.some(([start,end])=>h>=start&&h<end);

export function readRepellentIntervals(raw,setAt,soak=SOAK_LIMIT){
 if(!Array.isArray(raw))return [];
 const limit=Number.isFinite(soak)?Math.max(1,Math.min(70,soak)):SOAK_LIMIT,maxWindows=Math.ceil(limit/REPELLENT_HOURS);
 const spans=[];
 for(const a of raw.slice(0,12)){
  if(!Array.isArray(a)||a.length!==2||!hour(a[0])||!hour(a[1])||a[1]<=a[0]||a[1]-a[0]>REPELLENT_HOURS+1e-8)continue;
  const start=hour(setAt)?Math.max(setAt,a[0]):a[0],end=hour(setAt)?Math.min(setAt+limit,a[1]):a[1];
  if(end>start)spans.push([start,end]);
 }
 spans.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const result=[];
 for(const [a,b] of spans){
  const start=Math.max(a,result.at(-1)?.[1]??a);
  if(b>start)result.push([start,b]);
  if(result.length>=maxWindows)break;
 }
 return result;
}
function treatPot(p,now){
 const soak=p.potModel==='deepbasket'?70:SOAK_LIMIT;
 if(!hour(now)||!hour(p.setAt)||now<p.setAt||now>=p.setAt+soak||p.secretCrab==='spent')return false;
 const windows=readRepellentIntervals(p.repellent,p.setAt,soak);
 if(active(windows,now)||windows.length>=Math.ceil(soak/REPELLENT_HOURS))return false;
 p.repellent=[...windows,[now,Math.min(p.setAt+soak,now+REPELLENT_HOURS,MAX_HOUR)]];
 return true;
}
export function readRepellentTarget(raw){
 if(!raw||!potNumber(raw.id)||!finitePoint(raw)||typeof raw.boat!=='string'||!/^(?:fleet-[0-9]{1,6})?$/.test(raw.boat))return null;
 return {id:raw.id,x:raw.x,y:raw.y,boat:raw.boat};
}
export function acceptRemoteRepellent(s,raw,sender){
 const target=readRepellentTarget(raw);
 if(!target||!finitePoint(sender)||distance(target,sender)>REPELLENT_RANGE+5)return false;
 const boat=target.boat?(s.career?.fleet??[]).find(b=>b.id===target.boat):s;
 const p=boat?.pots?.find(p=>p.id===target.id);
 const eligible=p=>p&&finitePoint(p)&&!unlocatedPot(p)&&!p.crawler&&!p.longwake&&!(p.haul>0)&&
  ![boat.deckJob,boat.suspendedDeckWork].some(j=>j?.kind==='haul'&&j.potId===p.id);
 if(!eligible(p)||distance(target,p)>.85||!treatPot(p,s.hour))return false;
 for(const other of boat.pots)if(other!==p&&eligible(other)&&distance(p,other)<=REPELLENT_RADIUS)treatPot(other,s.hour);
 const text=`Crab repellent detected near pot #${p.id}. Nearby affected pots fill at half speed for up to 8 hours.`;
 s.message=text;
 (s.log??=[]).unshift({hour:s.hour,text});s.log=s.log.slice(0,8);
 (s.popupEvents??=[]).push({text,hour:s.hour,kind:'fishing'});
 return true;
}

const rivalRecord=p=>p&&Number.isSafeInteger(p.trip)&&p.trip>=0&&p.trip<=1e7&&potNumber(p.id)&&p.id<=100&&
 [p.setAt,p.haulAt,p.start,p.end].every(hour)&&p.setAt<=p.start&&p.start<p.haulAt&&p.start<p.end&&
 p.end<=p.haulAt&&p.end-p.start<=REPELLENT_HOURS+1e-8&&Number.isFinite(p.kg)&&p.kg>=0&&p.kg<=200&&
 Number.isFinite(p.rate)&&p.rate>=0&&p.rate<=1e6;
export function readRivalRepellent(raw){
 if(!Array.isArray(raw))return [];
 return raw.slice(-100).filter(rivalRecord).map(({trip,id,setAt,haulAt,start,end,kg,rate})=>({trip,id,setAt,haulAt,start,end,kg,rate}));
}
function rivalTarget(s,p,now){
 return potNumber(p?.id)&&finitePoint(p)&&hour(p.setAt)&&hour(p.haulAt)&&hour(now)&&p.setAt<=now&&now<p.haulAt&&
  !(Array.isArray(s.repellentRival)&&s.repellentRival.some(e=>e?.trip===p.trip&&e.id===p.id&&e.start<=now&&now<e.end));
}
function rivalNow(s){return s.rivalVessel?.at??s.crabMarketHour??s.worldHour??s.hour;}
function recordRival(s,target,now){
 const p=s.rivalVessel?.pots?.find(p=>p.id===target.id&&p.trip===target.trip&&distance(p,target)<=1.5);
 if(!rivalTarget(s,p,now))return false;
 const row=q=>({trip:q.trip,id:q.id,setAt:q.setAt,haulAt:q.haulAt,start:now,end:Math.min(q.haulAt,now+REPELLENT_HOURS),kg:q.kg,rate:q.rate});
 const first=row(p);if(!rivalRecord(first))return false;
 const nearby=s.rivalVessel.pots.filter(q=>q!==p&&q.trip===p.trip&&rivalTarget(s,q,now)&&distance(p,q)<=REPELLENT_RADIUS).map(row).filter(rivalRecord);
 s.repellentRival=[...readRivalRepellent(s.repellentRival),first,...nearby].slice(-100);
 return true;
}
export function acceptSharedRivalRepellent(s,raw,sender){
 if(!raw||!finitePoint(raw)||!finitePoint(sender)||distance(raw,sender)>REPELLENT_RANGE+5||
  !Number.isSafeInteger(raw.trip)||!potNumber(raw.id)||!hour(raw.start))return false;
 const now=rivalNow(s);
 if(!hour(now)||Math.abs(now-raw.start)>.2)return false;
 return recordRival(s,raw,raw.start);
}
// Rival voyages have known baseline per-pot catches. Only the affected part
// of their soak is lost, never the portion caught before deployment.
function rivalLoss(rows,at){
 let kg=0,money=0;
 const groups=new Map();
 for(const r of rows){
  const key=r.trip+':'+r.id,a=groups.get(key)??[];a.push(r);groups.set(key,a);
 }
 for(const values of groups.values()){
  const p=values[0],normal=p.haulAt-p.setAt;
  let impaired=0,previousEnd=p.setAt;
  for(const a of values.sort((a,b)=>a.start-b.start)){
   const end=Math.min(at,a.end);
   impaired+=Math.max(0,end-Math.max(a.start,previousEnd));
   previousEnd=Math.max(previousEnd,end);
  }
  const lost=normal>0?p.kg*.5*Math.min(1,impaired/normal):0;
  kg+=lost;money+=lost*p.rate;
 }
 return {kg,money};
}
export function applyRivalRepellentStanding(s,pose,at=pose?.at){
 if(!pose||!hour(at)||!s.repellentRival?.length)return pose;
 const rows=readRivalRepellent(s.repellentRival);
 const sold=rows.filter(p=>p.trip<pose.index||p.trip===pose.index&&pose.mode==='landing'&&p.haulAt<=at);
 const lost=rivalLoss(sold,at);
 if(Number.isFinite(pose.landed))pose.landed=Math.max(0,pose.landed-lost.kg);
 if(Number.isFinite(pose.earned))pose.earned=Math.max(0,pose.earned-lost.money);
 if(pose.deckJob?.kind==='haul'){
  const affected=rows.filter(p=>p.trip===pose.index&&p.id===pose.deckJob.potId);
  pose.deckJob.catchKg=Math.max(0,pose.deckJob.catchKg-rivalLoss(affected,at).kg);
 }
 return pose;
}
export function repellentTarget(s,{multiplayer}={}){
 if(!finitePoint(s))return null;
 const candidates=[];
 for(const p of s.rivalVessel?.pots??[])if(rivalTarget(s,p,rivalNow(s))){
  candidates.push({kind:'rival',id:p.id,trip:p.trip,x:p.x,y:p.y,name:s.rivalVessel.name});
 }
 for(const peer of multiplayer?.peers??[])if(multiplayer.canRepel?.(peer.id)){
  for(const boat of [peer,...(peer.fleet??[])]){
   for(const p of boat.pots??[]){
    const data=readRepellentTarget({...p,boat:boat===peer?'':boat.id});
    if(data)candidates.push({...data,kind:'peer',peer:peer.id,name:boat.name??peer.name});
   }
  }
 }
 return candidates.map(p=>({...p,meters:distance(p,s)})).filter(p=>p.meters<=REPELLENT_RANGE).sort((a,b)=>a.meters-b.meters||a.id-b.id)[0]??null;
}
const pending=new WeakSet();
export async function deployRepellent(s,{multiplayer}={}){
 if(!Number.isSafeInteger(s.equipment?.repellent)||s.equipment.repellent<1)return {ok:false,reason:'no-charge'};
 if(pending.has(s))return {ok:false,reason:'busy'};
 const target=repellentTarget(s,{multiplayer});
 if(!target)return {ok:false,reason:'no-competitor'};
 pending.add(s);
 try{
  if(target.kind==='rival'){
   if(!recordRival(s,target,rivalNow(s)))return {ok:false,reason:'target-changed'};
   // Sharing is optional; the local rival was already affected.
   try{multiplayer?.shareRivalRepellent?.({...target,start:rivalNow(s)});}catch{}
  }else if(!await multiplayer.sendRepellent(target.peer,target))return {ok:false,reason:'target-changed'};
  s.equipment.repellent=Math.max(0,s.equipment.repellent-1);
  return {ok:true,target};
 }catch{return {ok:false,reason:'unreachable'};}
 finally{pending.delete(s);}
}
