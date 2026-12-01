import {crabSounderBand,SONAR_BAND_COLORS} from './sonar-bands.mjs?v=0.18.112';
import {inWorld,isLand} from './world.mjs?v=0.18.112';

export const SOUNDER_CELL=32,SOUNDER_REFRESH_HOURS=.15;
export const FISHING_PRESSURE_RECOVERY_HOURS=6*24;
const PRESSURE_CELL=480,PRESSURE_MAX=1500,MAX_PRESSURE=1800,MAX_READINGS=3500,MAX_STRINGS=30,MAX_POINTS=100;
const clean=(n,max)=>Math.round(Math.max(0,Math.min(max,n)));
const valid=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y)&&inWorld(p.x,p.y);
const finiteTime=n=>Number.isFinite(n)&&n>=0;
const pointOf=p=>({x:p.drift?.originX??p.x,y:p.drift?.originY??p.y});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const limit=(dict,max)=>{
 const keys=Object.keys(dict);
 if(keys.length>max)for(const k of keys.sort((a,b)=>dict[a].hour-dict[b].hour).slice(0,keys.length-max))delete dict[k];
};
function indices(p,cell){return [Math.floor(p.x/cell),Math.floor(p.y/cell)];}
export const sounderCellKey=p=>indices(p,SOUNDER_CELL).join(',');
export function sounderCellCenter(key){const [x,y]=key.split(',').map(Number);return {x:(x+.5)*SOUNDER_CELL,y:(y+.5)*SOUNDER_CELL};}
function clearCellKey(key,cell){
 if(!/^-?\d{1,8},-?\d{1,8}$/.test(key))return false;
 const [x,y]=key.split(',').map(Number);
 return inWorld((x+.5)*cell,(y+.5)*cell);
}
const remaining=(p,hour)=>p?p.kg*Math.max(0,1-Math.max(0,hour-p.hour)/FISHING_PRESSURE_RECOVERY_HOURS):0;

// Stock pressure belongs to the season, including its owned AI boats. Multiplayer's
// live overlapping-pot competition is separate from this persistent local ledger.
export function fishingPressureMultiplier(s,p){
 if(!s.fishingPressure)return 1;
 const {x,y}=pointOf(p),[ix,iy]=indices({x,y},PRESSURE_CELL);
 let pressure=0;
 for(let a=ix-1;a<=ix+1;a++)for(let b=iy-1;b<=iy+1;b++){
  const weight=Math.max(0,1-Math.hypot(x-(a+.5)*PRESSURE_CELL,y-(b+.5)*PRESSURE_CELL)/(PRESSURE_CELL*1.35));
  if(weight)pressure+=remaining(s.fishingPressure[[a,b].join(',')],s.hour)*weight;
 }
 return Math.max(.18,1-pressure/1250);
}
export function recordFishingPressure(s,p,kg){
 if(!Number.isFinite(kg)||kg<=0||!finiteTime(s.hour))return;
 const point=pointOf(p);if(!valid(point))return;
 const key=indices(point,PRESSURE_CELL).join(','),cells=s.fishingPressure??={};
 cells[key]={kg:Math.min(PRESSURE_MAX,remaining(cells[key],s.hour)+kg),hour:s.hour};
 if(Object.keys(cells).length>MAX_PRESSURE)limit(cells,MAX_PRESSURE);
}

export function recordSounderTransit(s,from,measure,radius=0){
 if(!s.sonarAutolog||!s.career?.parts?.sonar||s.paused||s.moored||s.tow||s.deckJob?.kind==='undock'||s.deckJob?.kind==='unload'||!valid(s)||isLand(s.x,s.y))return;
 const meters=distance(from,s);
 if(meters<.02||meters>80||!Number.isFinite(meters))return; // ignore jumps and stationary returns
 const cells=s.sounderLog??={};let added=false;
 const log=p=>{
  const key=sounderCellKey(p),prior=cells[key];
  // Repeat passes may refresh an ageing record; don't resample every animation frame.
  if((prior&&s.hour-prior.hour<SOUNDER_REFRESH_HOURS)||!valid(p)||isLand(p.x,p.y))return;
  const reading=measure(s,p);
  if(Number.isFinite(reading?.strength)){
   added||=!prior;
   const band=Number.isInteger(reading.band)&&reading.band>=0&&reading.band<SONAR_BAND_COLORS.length?reading.band:crabSounderBand(reading.strength,p,s.worldHour??s.hour);
   cells[key]={strength:clean(reading.strength,100),hour:s.hour,band};
  }
 };
 log({x:s.x,y:s.y});
 const steps=Math.ceil(radius/SOUNDER_CELL),dx=(from.y-s.y)/meters,dy=(s.x-from.x)/meters;
 for(let i=1;i<=steps;i++){
  const offset=i*radius/steps;
  log({x:s.x+dx*offset,y:s.y+dy*offset});
  log({x:s.x-dx*offset,y:s.y-dy*offset});
 }
 if(added)limit(cells,MAX_READINGS);
}

function normalizePoint(p){
 if(!valid(p)||!finiteTime(p.setAt))return null;
 const result={x:p.x,y:p.y,setAt:p.setAt};
 if(finiteTime(p.hour)&&Number.isFinite(p.kg)){result.kg=clean(p.kg,90);result.hour=p.hour;}
 return result;
}
const normalizePoints=raw=>Array.isArray(raw)?raw.slice(0,MAX_POINTS).map(normalizePoint).filter(Boolean):[];
const normalizeName=raw=>typeof raw==='string'?raw.trim().replace(/\s+/gu,' ').slice(0,40):'';

export function recordStringSet(s,pot){
 const p=normalizePoint({...pointOf(pot),setAt:pot.setAt});if(!p)return;
 const recent=s.recentPotString??=[],last=recent.at(-1);
 if(last&&(p.setAt-last.setAt>4||distance(p,last)>Math.max(500,(s.career.potSpacing||80)*2.5)||recent.length>=MAX_POINTS))recent.length=0;
 recent.push(p);
}
export function recordStringHaul(s,pot,kg){
 if(!Number.isFinite(kg)||kg<0)return;
 const loc=pointOf(pot),same=q=>distance(q,loc)<.01&&q.setAt===pot.setAt;
 const sample={kg:clean(kg,90),hour:s.hour};
 const recent=s.recentPotString?.find(same);
 if(recent)Object.assign(recent,sample);
 const match=(s.potStrings||[]).flatMap(r=>r.points).find(same);
 if(match){Object.assign(match,sample);return;}
 // Re-fished saved positions can drift a little from their original coordinates.
 let near=null,meters=55;
 for(const row of s.potStrings||[])for(const p of row.points){const d=distance(p,loc);if(d<meters){near=p;meters=d;}}
 if(near)Object.assign(near,sample);
}
export function saveRecentString(s,label){
 const name=normalizeName(label),points=normalizePoints(s.recentPotString);
 if(!name||!points.length)return null;
 const rows=s.potStrings??=[],already=rows.findIndex(r=>r.name.toLowerCase()===name.toLowerCase());
 const result={name,points};
 if(already!==-1)rows.splice(already,1);
 rows.unshift(result);
 if(rows.length>MAX_STRINGS)rows.pop();
 return result;
}
export function restoreFishingLog(s,raw){
 const dictionary=(source,cell,field,max,size)=>{
  const records={};
  if(source&&typeof source==='object'&&!Array.isArray(source))for(const [key,r] of Object.entries(source).slice(0,size)){
   if(clearCellKey(key,cell)&&finiteTime(r?.hour)&&Number.isFinite(r[field])&&r[field]>=0&&r[field]<=max)records[key]={[field]:r[field],hour:r.hour};
  }
  return records;
 };
 s.fishingPressure=dictionary(raw.fishingPressure,PRESSURE_CELL,'kg',PRESSURE_MAX,MAX_PRESSURE);
 s.sounderLog=dictionary(raw.sounderLog,SOUNDER_CELL,'strength',100,MAX_READINGS);
 for(const [key,record] of Object.entries(s.sounderLog)){
  const band=raw.sounderLog[key].band;
  if(Number.isInteger(band)&&band>=0&&band<SONAR_BAND_COLORS.length)record.band=band;
  // Old records know only the season hour; never recolor new records against today's ground.
  else record.band=crabSounderBand(record.strength,sounderCellCenter(key),record.hour);
 }
 s.sonarAutolog=raw.sonarAutolog===true;
 s.recentPotString=normalizePoints(raw.recentPotString);
 s.potStrings=(Array.isArray(raw.potStrings)?raw.potStrings:[]).slice(0,MAX_STRINGS)
  .map(row=>({name:normalizeName(row?.name),points:normalizePoints(row?.points)}))
  .filter(row=>row.name&&row.points.length);
}

const DRONE_PART='part-droneSurvey-1',RETIRED_DRONE_PRICE=5_000_000;
export function retiredDroneRefund(raw){
 const c=raw.career||{},safe=xs=>Array.isArray(xs)?xs.slice(0,100):[];
 const vessels=[c,...safe(c.fleet),...safe(c.storedBoats)];
 const installed=vessels.filter(v=>v?.parts?.droneSurvey===1).length;
 const prepaid=[raw.fleetCommand,...safe(c.fleet)].filter(v=>v?.upgradeRequest?.itemId===DRONE_PART&&v.upgradeRequest.status==='approved').length;
 return (installed+prepaid)*RETIRED_DRONE_PRICE;
}
export function clearRetiredDrone(s){
 delete s.droneSurvey;
 const all=[s.fleetCommand,...s.career.fleet,...s.career.storedBoats];
 for(const b of all)if(b){delete b.droneSurvey;delete b.fleetScan;if(b.upgradeRequest?.itemId===DRONE_PART)b.upgradeRequest=null;}
}
