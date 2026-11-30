export const CAPTAIN_FEE=25000;
const neutral={label:'Steady',detail:'A dependable skipper with a balanced approach.',range:1,reserve:1,ground:'rotate',skills:{}};
const styles={
 cautious:{label:'Cautious',detail:'Sticks close to port and keeps a larger fuel reserve.',range:.72,reserve:1.28,ground:'near',skills:{hull:2,risk:1}},
 explorer:{label:'Explorer',detail:'Searches farther from port for promising grounds.',range:1.6,reserve:1.04,ground:'far',skills:{crab:2,steer:1}},
 bold:{label:'Bold',detail:'Uses more of the usable fuel reserve and fishes farther out.',range:1.4,reserve:.91,ground:'far',skills:{deploy:2,hull:1}},
 methodical:{label:'Methodical',detail:'Prefers proven nearby grounds and is efficient at sorting the catch.',range:.85,reserve:1.14,ground:'near',skills:{sort:2,bait:1}},
 thrifty:{label:'Thrifty',detail:'Favors a short trip and saves on running costs.',range:.83,reserve:1.12,ground:'near',skills:{fuel:2,service:1}},
 opportunist:{label:'Opportunist',detail:'Rotates through a wider set of grounds and negotiates a better landing price.',range:1.25,reserve:1,ground:'rotate',skills:{price:2,unload:1}},
 deckhand:{label:'Practical',detail:'Keeps a modest reserve and runs a quick working deck.',range:.95,reserve:1.08,ground:'rotate',skills:{haul:2,work:1}},
 seiner:{label:'Salmon specialist',detail:'Searches farther out and does best aboard a salmon-capable vessel.',range:1.25,reserve:1.04,ground:'rotate',skills:{salmon:2,net:1}},
};
const given=['Astrid','Casey','Ellen','Erik','Hannah','Ida','Jesse','Kara','Lee','Mara','Mika','Noah','Owen','Ruth','Soren','Tess'];
const family=['Berg','Cole','Dalton','Fraser','Hale','Ingram','Kane','Larson','Madsen','Morrow','Reed','Shaw','West','Young'];
const mix=n=>{n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return (n^(n>>>16))>>>0;};
const dayOf=s=>Number.isFinite(s.hour)?Math.min(1e9,Math.max(0,Math.floor(s.hour/24))):0;
export const captainStyle=b=>Object.hasOwn(styles,b.captain?.personality)?styles[b.captain.personality]:neutral;
export function restoreCaptainMarket(c){
 c.captainMarketSeed=(c.captainMarketSeed>>>0)||(c.seed>>>0)||7319281;
 const m=c.captainMarket;
 if(!Number.isSafeInteger(m?.day)||m.day<0||!Number.isSafeInteger(m.serial)||m.serial<1||m.serial>1e6)c.captainMarket=null;
 else c.captainMarket={day:m.day,serial:m.serial};
}
export function legacyCaptain(id){
 let h=0;for(const letter of id)h=Math.imul(h,31)+letter.charCodeAt(0)|0;
 const name= mix(h);
 return {id:'legacy-'+id,name:given[name%given.length]+' '+family[(name>>>9)%family.length],personality:'steady'};
}
export function normalizeCaptain(raw,id){
 if(raw===null)return null;
 if(!raw||typeof raw.id!=='string'||!/^[-a-z0-9]{1,90}$/.test(raw.id)||typeof raw.name!=='string'||!raw.name.trim()||raw.name.length>42)return legacyCaptain(id);
 return {id:raw.id,name:raw.name.trim(),personality:Object.hasOwn(styles,raw.personality)?raw.personality:'steady'};
}
export function captainCandidates(s){
 const day=dayOf(s),market=s.career?.captainMarket,serial=market?.day===day?market.serial:0;
 const seed=mix((s.career?.captainMarketSeed||7319281)^mix(day)^mix(serial+1));
 return Object.keys(styles).map((personality,i)=>{
  const n=mix(seed^mix(i+1));
  return {id:`captain-${day}-${serial}-${personality}`,personality,name:given[n%given.length]+' '+family[(n>>>9)%family.length],skills:{...styles[personality].skills},order:n};
 }).sort((a,b)=>a.order-b.order).slice(0,5).map(({order,...candidate})=>candidate);
}
export function finishCaptainHire(s,candidate){
 if(!candidate)return;
 const day=dayOf(s),market=s.career.captainMarket;
 s.career.captainMarket={day,serial:market?.day===day?market.serial+1:1};
}
export const captainOffer=(s,id)=>captainCandidates(s).find(candidate=>candidate.id===id);
export function useCaptain(vessel,candidate){
 if(!candidate){vessel.captain=null;vessel.skills={};return;}
 const {skills,...captain}=candidate;
 vessel.captain=captain;vessel.skills={...skills};
}
