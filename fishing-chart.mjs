import {crabSounderBand,SONAR_BAND_COLORS} from './sonar-bands.mjs?v=0.18.123';
import {clipChartWater} from './chart-water.mjs?v=0.18.123';
import {SOUNDER_CELL,sounderCellCenter,saveRecentString,sounderMemoryCapacity,sounderMemoryUsed} from './fishing-log.mjs?v=0.18.123';
import {getLanguage,translateText} from './i18n.mjs?v=0.18.123';

export function initFishingChart({state,save,focus,redraw,fit}){
 const toggle=document.getElementById('sonar-autolog'),form=document.getElementById('pot-string-form'),
       name=document.getElementById('pot-string-name'),submit=document.getElementById('pot-string-save'),
       list=document.getElementById('pot-string-list'),status=document.getElementById('pot-string-status'),memory=document.getElementById('sonar-memory');
 let lastState=null,signature='',selected=null;
 toggle.onclick=()=>{
  const s=state();if(!s.career.parts.sonar)return;
  s.sonarAutolog=!s.sonarAutolog;save();redraw();focus();
 };
 form.onsubmit=event=>{
  event.preventDefault();
  const s=state(),row=saveRecentString(s,name.value);
  if(!row)return;
  name.value='';selected=row.name;status.textContent=translateText('Pot string saved.');
  fit(row.points);save();redraw();
 };
 return {
  update(){
   const s=state(),sv=getLanguage()==='sv',on=s.sonarAutolog===true;
   if(lastState!==s){lastState=s;signature='';selected=null;status.textContent='';}
   toggle.disabled=!s.career.parts.sonar;
   toggle.setAttribute('aria-pressed',String(on));
   toggle.textContent=translateText(on?'AUTOLOG · ON':'AUTOLOG · OFF');
   if(memory&&!toggle.disabled){
    const locale=sv?'sv-SE':'en-US',used=sounderMemoryUsed(s).toLocaleString(locale),capacity=sounderMemoryCapacity(s).toLocaleString(locale);
    const text=sv?`Autolog-minne: ${used} / ${capacity} kartrutor`:`Autolog memory: ${used} / ${capacity} chart cells`;
    if(memory.textContent!==text)memory.textContent=text;
   }
   if(!form.closest('details').open)return;
   submit.disabled=!s.recentPotString?.length;
   const rows=s.potStrings||[],next=JSON.stringify([sv,selected,rows.map(row=>{
    const counted=row.points.filter(p=>Number.isFinite(p.kg));
    return [row.name,row.points.length,counted.length,counted.reduce((n,p)=>n+p.kg,0)];
   })]);
   if(next===signature)return;signature=next;
   if(!rows.length){list.textContent=translateText('No saved pot strings.');return;}
   const prior=document.activeElement,buttons=new Map(Array.from(list.querySelectorAll('button'),b=>[b.dataset.stringName,b]));
   for(const row of rows){
    let b=buttons.get(row.name);
    if(!b){b=document.createElement('button');b.type='button';b.dataset.stringName=row.name;
     b.onclick=()=>{const r=(state().potStrings||[]).find(x=>x.name===b.dataset.stringName);if(!r)return;selected=r.name;fit(r.points);redraw();};}
    buttons.delete(row.name);
    const count=row.points.filter(p=>Number.isFinite(p.kg)),kg=count.reduce((total,p)=>total+p.kg,0);
    b.textContent=sv?`${row.name} · ${kg} kg från ${count.length}/${row.points.length} tinor`:`${row.name} · ${kg} kg from ${count.length}/${row.points.length} pots`;
    b.setAttribute('aria-pressed',String(selected===row.name));
    list.append(b);
   }
   for(const b of buttons.values())b.remove();
   for(const child of [...list.childNodes])if(child.nodeType===3)child.remove();
   if(list.contains(prior)&&prior!==document.activeElement)prior.focus({preventScroll:true});
  },
  draw(ctx,point,scale,width,height,dpr,chartFont){
   const s=state();
   if(scale>=.018&&sounderMemoryUsed(s)){
    const size=SOUNDER_CELL*scale,half=size*.5;
    ctx.save();clipChartWater(ctx,point,width,height);
    // Warm sea-green for weak returns; richest measured passes are dark emerald.
    const shades=SONAR_BAND_COLORS;
    const paths=shades.map(()=>new Path2D());
    for(const [key,r] of Object.entries(s.sounderLog)){
     const center=sounderCellCenter(key),p=point(center.x,center.y);
     if(p.x< -half||p.y< -half||p.x>width+half||p.y>height+half)continue;
     paths[r.band??crabSounderBand(r.strength,center,r.hour)].rect(p.x-half,p.y-half,size+.25,size+.25);
    }
    paths.forEach((path,i)=>{ctx.fillStyle=shades[i];ctx.fill(path);});ctx.restore();
   }
   if(scale<.012)return;
   for(const row of s.potStrings||[]){
    const match=row.name===selected,pts=row.points.map(p=>({...point(p.x,p.y),kg:p.kg}));
    if(!pts.some(p=>p.x>=0&&p.x<=width&&p.y>=0&&p.y<=height))continue;
    ctx.save();ctx.strokeStyle=match?'#dfd5a5':'#d0d5aa86';ctx.fillStyle=match?'#dfd5a5':'#c3d2bc';
    ctx.lineWidth=(match?1.35:1)*dpr;ctx.setLineDash([3*dpr,4*dpr]);ctx.beginPath();
    pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();ctx.setLineDash([]);
    for(const p of pts){ctx.strokeRect(p.x-2*dpr,p.y-2*dpr,4*dpr,4*dpr);if(match&&scale>.12&&Number.isFinite(p.kg)){chartFont(10,8);ctx.fillText(`${p.kg} kg`,p.x+5*dpr,p.y-9*dpr);}}
    const p=pts[0];chartFont(11,8);ctx.fillText(row.name,p.x+4*dpr,p.y-15*dpr);ctx.restore();
   }
  }
 };
}
