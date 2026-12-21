import {DOCUMENTARY_MISSIONS,documentaryPotSet,documentaryPotHaul} from './harbor-documentary-mission.mjs?v=0.18.137';
import {HANDOFF_MISSIONS} from './harbor-handoff-mission.mjs?v=0.18.137';
import {OFFSHORE_MISSIONS,auctionSite,offshoreLocksHelm} from './harbor-offshore-missions.mjs?v=0.18.135';
import {EXTRA_MISSIONS,extraPotHaul} from './harbor-extra-missions.mjs?v=0.18.135';
import {SUPPORT_MISSIONS,supportVoyageBlocksSkip} from './harbor-support-missions.mjs?v=0.18.137';
import {FIELD_MISSIONS} from './harbor-field-missions.mjs?v=0.18.137';
import {PASSENGER_MISSIONS,passengerPotSet,rollPassengerRisk,diveLocksHelm} from './harbor-passenger-missions.mjs?v=0.18.137';

const kinds=['influencer','auction','dive','radio','post','ghost','tag','lift','sound','last-voyage','quiet-tow','cold-cargo','black-box','handoff','documentary'];
export const VOYAGE_TYPES=Object.freeze({...PASSENGER_MISSIONS,...FIELD_MISSIONS,...EXTRA_MISSIONS,...SUPPORT_MISSIONS,...OFFSHORE_MISSIONS,...HANDOFF_MISSIONS,...DOCUMENTARY_MISSIONS});
const idPattern=/^voyage-(?:0|[1-9][0-9]{0,7})$/;
const MAX_LOCAL_HOURS=30000;
const terminal=m=>m?.result==='complete'||m?.result==='failed';
const seen=(s,id)=>s.harborVoyagesSeen?.includes(id)===true;
const note=(s,en,sv)=>{const str=s.language==='sv'&&sv?sv:en;if(!str)return;s.message=str;(s.log??=[]).unshift({hour:s.hour,text:str});s.log=s.log.slice(0,8);};
const validClock=n=>Number.isFinite(n)&&n>=0&&n<=1e9;
export function voyageOfferAt(hour){
 if(!validClock(hour))return null;
 const cycle=Math.floor(hour/96),phase=hour-cycle*96;
 if(cycle%3===1||phase<18||phase>=78)return null;
 return {id:'voyage-'+cycle,kind:kinds[(Math.floor(cycle/3)*2+(cycle%3===2?1:0))%kinds.length],cycle,closesAt:cycle*96+78};
}
export function normalizeVoyageHistory(raw){
 return Array.isArray(raw)?[...new Set(raw.filter(x=>typeof x==='string'&&idPattern.test(x)))].slice(-30):[];
}
const personalEligible=s=>!s.worldId||s.worldId===s.ownWorldId;
const inOwnedWorld=(s,m)=>!m.shared||!m.worldId||!s.worldId||m.worldId===s.worldId;
export {auctionSite};
export const activeVoyage=s=>s.harborVoyage&&!terminal(s.harborVoyage)&&inOwnedWorld(s,s.harborVoyage)?s.harborVoyage:null;
const missionFor=m=>m&&Object.hasOwn(VOYAGE_TYPES,m.kind)?VOYAGE_TYPES[m.kind]:null;
export function voyageListed(s,multiplayer){
 if(s.harborVoyage&&!terminal(s.harborVoyage))return null;
 const online=multiplayer?.status==='online';
 const offer=online?multiplayer.voyageBoard?.offer:personalEligible(s)?voyageOfferAt(s.hour):null;
 if(!missionFor(offer)||offer.claimed||seen(s,offer.id))return null;
 const clock=multiplayer?.voyageBoard?.hour;
 const localClosesAt=online&&Number.isFinite(clock)&&Number.isFinite(offer.closesAt)?s.hour+Math.max(0,offer.closesAt-clock):offer.closesAt;
 return {...offer,localClosesAt,shared:online};
}
export function eligibleVoyage(s,offer){const def=missionFor(offer);return !!def&&(!def.eligible||def.eligible(s,{...offer,closesAt:offer.localClosesAt??offer.closesAt}))&&(!def.available||def.available(s))&&!def.block?.(s,offer);}
function endVoyage(s,m,result,extra=0,message='',fixed=null){
 if(m!==s.harborVoyage||terminal(m))return false;
 m.result=result;m.doneAt=s.hour;m.actions=[];m.target=null;
 if(result==='complete'){
  const baseline=missionFor(m).reward;
  const reward=Number.isFinite(fixed)?Math.max(0,Math.min(baseline,Math.round(fixed))):baseline+Math.max(0,Math.min(10_000_000,Number(extra)||0));
  s.money+=reward;m.paid=reward;
  note(s,`Harbor voyage complete: ${missionFor(m).name}. Reward ${reward} kr.`,`Specialkontrakt klart: ${missionFor(m).nameSv}. Belöning ${reward} kr.`);
 }else note(s,message||'Harbor voyage failed.');
 s.harborVoyagesSeen=normalizeVoyageHistory([...(s.harborVoyagesSeen||[]),m.id]);
 return true;
}
export function readVoyageRelics(raw){
 return {abyssalSextant:Number.isSafeInteger(raw?.abyssalSextant)?Math.max(0,Math.min(999,raw.abyssalSextant)):0};
}
function context(s,m,extra={}){return {random:Math.random,notify:(en,sv)=>note(s,en,sv),
 complete:amount=>endVoyage(s,m,'complete',amount),
 completeAt:amount=>endVoyage(s,m,'complete',0,'',amount),
 fail:(en,sv)=>endVoyage(s,m,'failed',0,s.language==='sv'&&sv?sv:en),
 awardRelic:id=>{
  if(id!=='abyssal-sextant'||m.kind!=='dive'||m.relicAwarded||terminal(m))return false;
  m.relicAwarded=true;s.voyageRelics=readVoyageRelics(s.voyageRelics);
  s.voyageRelics.abyssalSextant=Math.min(999,s.voyageRelics.abyssalSextant+1);
  note(s,'The divers brought up an Abyssal Brass Sextant. Added to your collection.','Dykarna hittade en djuphavssextant i mässing. Den finns nu i din samling.');
  return true;
 },...extra};}
export const voyageHelmLocked=s=>diveLocksHelm(activeVoyage(s))||offshoreLocksHelm(activeVoyage(s));
export function voyageTraffic(s){
 const m=activeVoyage(s),auction=m?.kind==='auction'?m.market:s.auctionSight;
 const at=(id,name,point,length,beam)=>point&&[point.x,point.y,point.heading].every(Number.isFinite)?
  {id,name,x:point.x,y:point.y,heading:point.heading,charterHull:{length,beam,protection:1,bowDock:id==='auction-buyer'}}:null;
 return [
  at('auction-buyer','M/V Highwater Exchange',auction,auction?.length||190,auction?.beam||32),
  at('charter-research','Research vessel',m?.kind==='quiet-tow'?m.towBoat:null,29,8.5),
  at('charter-handoff','Handoff vessel',m?.kind==='handoff'?m.handoffBoat:null,m?.handoffBoat?.length||28,m?.handoffBoat?.beam||8.5)
 ].filter(Boolean);
}
export const voyageTravelBlocked=s=>voyageHelmLocked(s)||supportVoyageBlocksSkip(activeVoyage(s));
export const voyageAnimationSpeed=(s,multiplier)=>['divers-entering','divers-recovering','auction-mooring','auction-castoff'].includes(activeVoyage(s)?.phase)?Math.min(1,multiplier):multiplier;
function begin(s,offer,shared,clock){
 const def=missionFor(offer);
 if(!def||seen(s,offer.id)||!eligibleVoyage(s,offer)||s.harborVoyage&&!terminal(s.harborVoyage))return false;
 const m={id:offer.id,kind:offer.kind,acceptedAt:s.hour,deadline:s.hour+def.duration,shared,worldId:shared?s.worldId:null,seed:Number.isSafeInteger(clock)?clock:offer.cycle??0,phase:'departure',actions:[]};
 s.harborVoyage=m;
 m.closesAt=offer.localClosesAt??offer.closesAt??(Number(offer.cycle)||0)*96+78;
 if(def.start?.(s,m,context(s,m))===false){s.harborVoyage=null;return false;}
 note(s,`Harbor voyage accepted: ${def.name}.`,`Specialkontrakt accepterat: ${def.nameSv}.`);
 return true;
}
export async function acceptVoyage(s,offer,multiplayer){
 const listed=voyageListed(s,multiplayer);
 if(!listed||offer?.id!==listed.id||!eligibleVoyage(s,listed))return {ok:false,reason:'unavailable'};
 if(listed.shared){
  const r=await multiplayer.claimVoyageContract?.(offer.id);
  if(!r?.ok)return r||{ok:false,reason:'unsupported'};
  if(!begin(s,{...r.active,localClosesAt:listed.localClosesAt},true,r.active.cycle)){
   multiplayer.completeVoyageContract?.(offer.id);
   return {ok:false,reason:'unavailable'};
  }
  return {ok:true};
 }
 return begin(s,listed,false,listed.cycle)?{ok:true}:{ok:false,reason:'unavailable'};
}
export function reconcileVoyage(s,multiplayer){
 if(multiplayer?.status!=='online')return false;
 const claimed=multiplayer.voyageBoard?.active;
 if(!claimed||activeVoyage(s)||seen(s,claimed.id))return false;
 const clock=multiplayer.voyageBoard.hour;
 const localClosesAt=claimed.kind==='auction'&&Number.isFinite(clock)?s.hour+Math.max(0,claimed.cycle*96+78-clock):undefined;
 return begin(s,{...claimed,localClosesAt},true,claimed.cycle);
}
export function voyageTick(s,dt,extra){
 const m=activeVoyage(s);
 if(!m)return;
 if(s.hour>=m.deadline&&!(m.kind==='auction'&&m.phase==='auction-castoff')){endVoyage(s,m,'failed',0,'Harbor voyage expired.');return;}
 missionFor(m)?.tick?.(s,m,dt,context(s,m,extra));
}
export function voyageAction(s,id,extra){
 const m=activeVoyage(s);
 if(!m||m.deadline<=s.hour||!m.actions?.some(a=>a.id===id))return false;
 return missionFor(m)?.act?.(s,m,context(s,m,extra),id)===true;
}
export function voyageDock(s,port,extra){
 const m=activeVoyage(s);
 if(m&&m.deadline>s.hour)missionFor(m)?.dock?.(s,m,port,context(s,m,extra));
}
export function voyagePotSet(s,pot,extra){
 const m=activeVoyage(s);
 if(m?.kind==='dive')passengerPotSet(s,m,pot,context(s,m,extra));
 if(m?.kind==='documentary')documentaryPotSet(s,m,pot,context(s,m,extra));
}
export function voyagePotHaul(s,catchLog,extra){
 const m=activeVoyage(s);
 if(m?.kind!=='tag')return 0;
 const sampled=extraPotHaul(s,m,catchLog,context(s,m,extra));
 return Number.isFinite(sampled)?Math.max(0,Math.min(1,catchLog.kg,sampled)):0;
}
export function voyageFilmHaul(s,catchLog,extra){
 const m=activeVoyage(s);
 if(m?.kind==='documentary')documentaryPotHaul(s,m,catchLog,context(s,m,extra));
}
export function voyagePassengerRisk(s,random,weather){
 const m=activeVoyage(s);
 if(m?.kind==='influencer'&&rollPassengerRisk(s,m,random,weather,context(s,m))&&!terminal(m))
  context(s,m).fail('The guest was lost at sea. Influencer contract failed.','Gästen föll överbord. Influenceruppdraget misslyckades.');
}
export const cancelVoyage=s=>{const m=activeVoyage(s);return !!m&&!offshoreLocksHelm(m)&&endVoyage(s,m,'failed',0,'Harbor voyage cancelled.');};
export function readVoyage(raw){
 const def=missionFor(raw);
 if(!def||typeof raw.id!=='string'||!idPattern.test(raw.id)||!validClock(raw.acceptedAt)||!validClock(raw.deadline)||
    raw.deadline<=raw.acceptedAt||raw.deadline-raw.acceptedAt>MAX_LOCAL_HOURS)return null;
 if(terminal(raw))return {id:raw.id,kind:raw.kind,acceptedAt:raw.acceptedAt,deadline:raw.deadline,shared:raw.shared===true,
  worldId:typeof raw.worldId==='string'?raw.worldId:null,result:raw.result,doneAt:validClock(raw.doneAt)?raw.doneAt:raw.acceptedAt,paid:Math.max(0,Math.min(def.reward+10_000_000,Number(raw.paid)||0)),actions:[]};
 const m=def.read?.(raw);
 if(!m)return null;
 return {...m,id:raw.id,kind:raw.kind,acceptedAt:raw.acceptedAt,deadline:raw.deadline,shared:raw.shared===true,
  worldId:typeof raw.worldId==='string'&&/^[A-Z0-9]{6}$/.test(raw.worldId)?raw.worldId:null,seed:Number.isSafeInteger(raw.seed)?raw.seed:0,relicAwarded:raw.relicAwarded===true};
}
