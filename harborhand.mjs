import {STORM_SYSTEMS,patchSystem,systemStage} from './storm-systems.mjs?v=0.18.121';

export const isHarborhand=design=>design?.hullStyle==='harborhand'||/^21-\d+$/.test(design?.id||'');
export const HARBORHAND_REPAIR_RANGE=120;
const keys=['engine','crane','winch'];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

// Toolbox work reduces the field penalty, but unresolved wear and full port service remain.
export function harborhandQuote(support,target,weather,{supportSpeed=0,targetSpeed=0,unsafe=false}={}){
 const key=keys.find(k=>systemStage(target,k)==='failed')
  ||keys.find(k=>systemStage(target,k)==='patched'&&!target.systemDamage[k].assisted);
 const cost=key?Math.ceil(STORM_SYSTEMS[key].price*.15):0;
 const range=distance(support,target);
 const reason=!key?'No crane, winch or propulsion repair needed.'
  :unsafe?'Both vessels must be clear of harbor and other operations.'
  :!Number.isFinite(weather?.waves)||weather.waves>2?'Repair transfer requires seas of 2 m or less.'
  :!Number.isFinite(range)||range>HARBORHAND_REPAIR_RANGE?'Approach within 120 m to assist.'
  :Math.abs(supportSpeed)>1||Math.abs(targetSpeed)>1?'Both vessels must slow below 2 knots.'
  :'';
 return {key,cost,range,reason};
}

export function applyHarborhandRepair(target,key){
 if(!keys.includes(key))return false;
 if(systemStage(target,key)==='failed')patchSystem(target,key);
 const damage=target.systemDamage?.[key];
 if(damage?.stage!=='patched'||damage.assisted)return false;
 damage.assisted=true;
 if(target.fieldRepair?.key===key)target.fieldRepair=null;
 return true;
}
