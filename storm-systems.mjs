// Game balance, not a physical fatigue or repair model.
export const STORM_SYSTEMS=Object.freeze({
 engine:{name:'Propulsion',repair:55,price:42000,wearSeconds:1040},
 crane:{name:'Deck crane',repair:44,price:30000,wearSeconds:195},
 winch:{name:'Pot winch',repair:33,price:22000,wearSeconds:170},
 tank:{name:'Tank circulation',repair:38,price:26000,wearSeconds:325},
});
export const systemStage=(holder,key)=>holder.systemDamage?.[key]?.stage;
export const engineLimit=holder=>systemStage(holder,'engine')==='failed'?0:systemStage(holder,'engine')==='patched'?(holder.systemDamage.engine.assisted?8:5)/1.94384:Infinity;
export function deckWorkRate(holder,kind){
 const crane=systemStage(holder,'crane'),winch=systemStage(holder,'winch');
 if(!['deploy','haul','netSet','netHaul'].includes(kind))return 1;
 return Math.min(crane==='failed'?0:crane==='patched'?(holder.systemDamage.crane.assisted?.8:.55):1,kind!=='haul'?1:winch==='failed'?0:winch==='patched'?(holder.systemDamage.winch.assisted?.65:.2):1);
}
export function normalizeSystemDamage(raw){
 const damage={};
 for(const key of Object.keys(STORM_SYSTEMS)){
  const value=raw?.[key];if(!Number.isFinite(value?.wear)||value.wear<=0)continue;
  const wear=Math.min(1,value.wear),stage=['failed','patched'].includes(value.stage)?value.stage:wear>=1?'failed':wear>=.65?'warning':undefined;
  damage[key]={wear,...(stage?{stage}:{}),...(stage==='patched'&&key!=='tank'&&value.assisted===true?{assisted:true}:{})};
 }
 return damage;
}
export function tickStormSystems(holder,dt,weather,stats,sheltered,loads,onStage=()=>{}){
 if(sheltered||weather.waves<=5.5||dt<=0)return;
 const sea=Math.min(3,(weather.waves-5.5)/2);
 for(const [key,def] of Object.entries(STORM_SYSTEMS)){
  const load=loads[key]||0;if(load<=0)continue;
  const damage=(holder.systemDamage??={});
  const old=damage[key],previous=old?.stage;
  if(previous==='failed'||previous==='patched')continue;
  const shield=stats.hullStyle==='stormbreaker'&&['crane','winch'].includes(key)?Math.max(0,Math.min(3,(weather.waves-7.5)/2)):sea;
  if(!shield)continue;
  const wear=Math.min(1,(old?.wear||0)+dt*shield*load/(def.wearSeconds*Math.max(1,stats.protection||1)));
  const stage=wear>=1?'failed':wear>=.65?'warning':undefined;
  if(old){old.wear=wear;if(stage)old.stage=stage;}
  else damage[key]={wear,...(stage?{stage}:{})};
  if(stage&&stage!==previous)onStage(key,stage);
 }
}
export function systemServiceCost(holder,key,serviceCost=1){
 const wear=holder.systemDamage?.[key]?.wear||0;
 return STORM_SYSTEMS[key]&&wear>0?Math.ceil(STORM_SYSTEMS[key].price*(.25+.75*wear)*serviceCost):0;
}
export function patchSystem(holder,key){
 if(!Object.hasOwn(STORM_SYSTEMS,key)||systemStage(holder,key)!=='failed')return false;
 holder.systemDamage[key].stage='patched';return true;
}
