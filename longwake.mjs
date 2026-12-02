// Pots stay independent for inventory and catch accounting. The tag is the common groundline.
export const LONGWAKE_MAX=12,LONGWAKE_SPACING=45,LONGWAKE_ROLL_SECONDS=1.65;
const count=n=>Number.isSafeInteger(n)&&n>=0&&n<LONGWAKE_MAX;
const id=n=>Number.isSafeInteger(n)&&n>0;
export const clampLongwakeCount=n=>Number.isInteger(n)&&n>=2&&n<=LONGWAKE_MAX?n:LONGWAKE_MAX;
export function readLongwakePot(tag){
 return id(tag?.id)&&count(tag.order)?{id:tag.id,order:tag.order}:null;
}
export function readLongwakeWork(work){
 if(!id(work?.id)||!Number.isFinite(work.heading))return null;
 const heading=Math.atan2(Math.sin(work.heading),Math.cos(work.heading));
 if(work.mode==='set'&&Number.isInteger(work.count)&&work.count>=2&&work.count<=LONGWAKE_MAX)
  return {mode:'set',id:work.id,count:work.count,heading,...(work.intelligent===true?{intelligent:true}:{}),...(work.staged===true?{staged:true}:{}),...(work.automatic===true?{automatic:true}:{})};
 if(work.mode==='haul'&&(work.direction===-1||work.direction===1))
  return {mode:'haul',id:work.id,direction:work.direction,heading,hooked:work.hooked===true};
 return null;
}
export function longwakeGroups(pots){
 const lines=new Map();
 for(const p of pots){
  if(!p.longwake)continue;
  const line=lines.get(p.longwake.id)||[];
  line.push(p);lines.set(p.longwake.id,line);
 }
 return [...lines.values()].map(row=>row.sort((a,b)=>a.longwake.order-b.longwake.order||a.id-b.id));
}
export function longwakeEndpointIds(pots){
 return new Set(longwakeGroups(pots).flatMap(row=>[row[0].id,row.at(-1).id]));
}
export function longwakeEndCourses(pots){
 return longwakeGroups(pots).flatMap(row=>{
  const first=row[0],last=row.at(-1);
  if(first===last)return [{pot:first,heading:null,direction:1}];
  const heading=Math.atan2(last.y-first.y,last.x-first.x);
  return [{pot:first,heading,direction:1},{pot:last,heading:Math.atan2(-Math.sin(heading),-Math.cos(heading)),direction:-1}];
 });
}
export const alongLine=(from,to,heading)=>(to.x-from.x)*Math.cos(heading)+(to.y-from.y)*Math.sin(heading);
export const onLineCourse=(heading,target)=>Math.cos(heading-target)>=Math.cos(Math.PI/8);
export function longwakeBuoys(pots){
 if(!pots.some(p=>p.longwake))return pots;
 const ends=longwakeEndpointIds(pots);
 return pots.filter(p=>!p.longwake||ends.has(p.id));
}
