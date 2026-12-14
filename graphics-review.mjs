import {createScene} from './scene.mjs?v=0.18.129';
import {createGame} from './simulation.mjs?v=0.18.129';
import {QUAY,quayPoint} from './harbor.mjs?v=0.18.129';
import {createWake,stepWake} from './wake.mjs?v=0.18.129';
import {boatById} from './catalog.mjs?v=0.18.129';
import {deckWorkPose} from './deck-work.mjs?v=0.18.129';
import {workingCraneSide} from './crane-style.mjs?v=0.18.129';
import {drawPrecipitation} from './precipitation.mjs?v=0.18.129';

const presets={
 harbor:{along:5,inland:-34,hour:16.5,weather:{wind:9,waves:.53,fog:.16,rain:0,snow:0,front:.62,temperature:5},ice:0},
 dockcrane:{along:-19,inland:-38,hour:15.5,weather:{wind:7,waves:.42,fog:.07,rain:0,snow:0,front:.19,temperature:5},ice:0},
 quay:{along:89,inland:-30,hour:15.5,weather:{wind:9,waves:.44,fog:.10,rain:0,snow:0,front:.48,temperature:5},ice:0},
 crew:{along:12,inland:-32,hour:13,weather:{wind:7,waves:.35,fog:.08,rain:0,snow:0,front:.36,temperature:5},ice:0},
 crane:{along:15,inland:-39,hour:15,weather:{wind:5,waves:.24,fog:.06,rain:0,snow:0,front:.19,temperature:5},ice:0},
 haul:{along:27,inland:-57,hour:15,weather:{wind:10,waves:.42,fog:.07,rain:0,snow:0,front:.19,temperature:5},ice:0},
 winter:{along:12,inland:-34,hour:11.2,weather:{wind:21,waves:1.04,fog:.29,rain:0,snow:.85,front:.74,temperature:-7},ice:.68},
 iceclose:{along:16,inland:-39,hour:14,weather:{wind:16,waves:.55,fog:.10,rain:0,snow:.85,front:.43,temperature:-7},ice:.80},
 storm:{along:-68,inland:-100,hour:12.4,weather:{wind:44,waves:4.7,fog:.22,rain:.91,snow:0,front:.88,temperature:4},ice:0},
};
const canvas=document.querySelector('#scene'),precip=document.querySelector('#precip');
const ctx=precip.getContext('2d'),status=document.querySelector('#status');
const phase=document.querySelector('#crane-phase'),play=document.querySelector('#crane-play'),controls=document.querySelector('#crane-control');
let craneTime=0,playing=true;
phase.oninput=()=>{playing=false;craneTime=Number(phase.value)/100*12;play.textContent='Spela';};
play.onclick=()=>{playing=!playing;play.textContent=playing?'Pausa':'Spela';};
const buttons=[...document.querySelectorAll('button[data-view]')];
const selected=new URL(location.href).searchParams;
if(selected.get('boat')==='icebound'){
 const swap=document.querySelector('#switch-boat');
 swap.href='?boat=nordvind';swap.textContent='Visa Nordvind';
}
let scene,current,elapsed=0,last=0;
function switchView(name){
 const preset=presets[name]??presets.harbor;
 const state=createGame(),wake=createWake(),p=quayPoint(preset.along,preset.inland);
 if(selected.get('boat')==='icebound')state.career.boat='boat-7-1';
 const heading=QUAY.heading+.045;
 Object.assign(state,p,{heading,speed:3.3,lights:true,paused:false,hour:preset.hour,lightHour:preset.hour,ice:selected.has('clear')?0:preset.ice,deck:preset===presets.crew?0:preset===presets.crane?3:preset===presets.haul?5:8});
 for(let i=37;i>=0;i--){
  const distance=i*1.65;
  stepWake(wake,{x:p.x-Math.cos(heading)*distance,y:p.y-Math.sin(heading)*distance,heading,speed:3.3},.5);
 }
 if(preset===presets.crane||preset===presets.haul){
  const design=boatById(state.career.boat),layout=design.hauler,side=workingCraneSide(layout);
  const haul=preset===presets.haul;
  state.deckJob={kind:haul?'haul':'deploy',layout,side,duration:12,elapsed:0,catchKg:180};
  craneTime=haul?3.2:0;phase.value=String(craneTime/12*100);playing=!haul;play.textContent=playing?'Pausa':'Spela';
 }
 controls.hidden=preset!==presets.crane&&preset!==presets.haul;
 current={state,wake,preset,weather:selected.has('clear')?{...preset.weather,snow:0}:preset.weather};
 for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.view===(presets[name]?name:'harbor')));
 document.body.dataset.view=presets[name]?name:'harbor';
}
function camera(state){
 const s=Math.sin(state.heading),c=Math.cos(state.heading);
 const wide=(innerWidth<700?1.36:1)*(selected.get('boat')==='icebound'?1.23:1);
 if(current.preset===presets.dockcrane){
  const a=quayPoint(-46,-55*wide),b=quayPoint(0,0);
  return {eye:[a.x,14,a.y],target:[b.x,19,b.y]};
 }
 if(current.preset===presets.quay)return {
  eye:[state.x+(-c*23+s*20)*wide,12,state.y+(-s*23-c*20)*wide],
  target:[state.x+c*18-s*24,4.7,state.y+s*18+c*24],
 };
 if(current.preset===presets.haul){
  const design=boatById(state.career.boat),side=state.deckJob.side;
  const [x,y,z]=deckWorkPose(state.deckJob,state,design).position;
  const height=Math.max(2.35,y+.45),px=state.x+c*x*design.length/24-s*z*design.beam/7.6,pz=state.y+s*x*design.length/24+c*z*design.beam/7.6;
  return {eye:[px+(-c*5.6-s*side*6.2)*wide,height+2.6,pz+(-s*5.6+c*side*6.2)*wide],target:[px,height,pz]};
 }
 if(current.preset===presets.crane){
  const side=current.state.deckJob.side;
  return {eye:[state.x+(-c*11-s*side*15)*wide,8.75,state.y+(-s*11+c*side*15)*wide],target:[state.x-c*2+s*side,4.7,state.y-s*2-c*side]};
 }
 if(current.preset===presets.iceclose)return {
  eye:[state.x+(-c*10+s*12)*wide,10.6,state.y+(-s*10-c*12)*wide],
  target:[state.x+c*.8,4.35,state.y+s*.8],
 };
 if(current.preset===presets.crew)return {
  eye:[state.x+(-c*3+s*6.2)*wide,4.35,state.y+(-s*3-c*6.2)*wide],
  target:[state.x-c*3.1-s*1.2,2.65,state.y-s*3.1+c*1.2],
 };
 return {
  eye:[state.x+(-c*27+s*21)*wide,current.preset===presets.storm?12:16,state.y+(-s*27-c*21)*wide],
  target:[state.x+c*8-s*17,4.6,state.y+s*8+c*17],
 };
}
try{
 switchView(selected.get('view'));
 scene=createScene(canvas,{reviewCamera:camera});
 if(!scene)throw new Error('WebGL 2 behövs för förhandsvisningen.');
 for(const button of buttons)button.onclick=()=>switchView(button.dataset.view);
 status.textContent='Spelmotorn · förinställda väderprov, inga sparfiler';
 function frame(now){
  try{
   const width=innerWidth,height=innerHeight;
   const dt=last?Math.min(.1,(now-last)/1000):0;
   elapsed+=dt;last=now;
   if(current.preset===presets.crane||current.preset===presets.haul){
    if(playing){craneTime=(craneTime+dt)%10.32;phase.value=String(craneTime/12*100);}
    current.state.deckJob.elapsed=craneTime;
   }
   scene.draw(current.state,current.weather,elapsed,width,height,Math.min(devicePixelRatio,1.25),current.wake);
   if(precip.width!==width||precip.height!==height){precip.width=width;precip.height=height;}
   ctx.clearRect(0,0,width,height);
   drawPrecipitation(ctx,current.weather,elapsed,width,height);
   document.body.dataset.webgl=scene.label;
   document.body.dataset.terrain=String(scene.revision);
   requestAnimationFrame(frame);
  }catch(error){status.textContent=error.message;document.body.dataset.error=error.message;throw error;}
 }
 requestAnimationFrame(frame);
}catch(error){status.textContent=error.message;document.body.dataset.error=error.message;throw error;}
