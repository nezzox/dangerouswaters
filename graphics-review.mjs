import {createScene} from './scene.mjs?v=0.18.129';
import {createGame} from './simulation.mjs?v=0.18.129';
import {QUAY,quayPoint} from './harbor.mjs?v=0.18.129';
import {createWake,stepWake} from './wake.mjs?v=0.18.129';
import {drawPrecipitation} from './precipitation.mjs?v=0.18.129';

const presets={
 harbor:{along:5,inland:-34,hour:16.5,weather:{wind:9,waves:.53,fog:.16,rain:0,snow:0,front:.62,temperature:5},ice:0},
 quay:{along:89,inland:-30,hour:15.5,weather:{wind:9,waves:.44,fog:.10,rain:0,snow:0,front:.48,temperature:5},ice:0},
 crew:{along:12,inland:-32,hour:13,weather:{wind:7,waves:.35,fog:.08,rain:0,snow:0,front:.36,temperature:5},ice:0},
 winter:{along:12,inland:-34,hour:11.2,weather:{wind:21,waves:1.04,fog:.29,rain:0,snow:.85,front:.74,temperature:-7},ice:.68},
 storm:{along:-68,inland:-100,hour:12.4,weather:{wind:44,waves:4.7,fog:.22,rain:.91,snow:0,front:.88,temperature:4},ice:0},
};
const canvas=document.querySelector('#scene'),precip=document.querySelector('#precip');
const ctx=precip.getContext('2d'),status=document.querySelector('#status');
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
 Object.assign(state,p,{heading,speed:3.3,lights:true,paused:false,hour:preset.hour,lightHour:preset.hour,ice:preset.ice,deck:preset===presets.crew?0:8});
 for(let i=37;i>=0;i--){
  const distance=i*1.65;
  stepWake(wake,{x:p.x-Math.cos(heading)*distance,y:p.y-Math.sin(heading)*distance,heading,speed:3.3},.5);
 }
 current={state,wake,preset};
 for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.view===(presets[name]?name:'harbor')));
 document.body.dataset.view=presets[name]?name:'harbor';
}
function camera(state){
 const s=Math.sin(state.heading),c=Math.cos(state.heading);
 const wide=(innerWidth<700?1.36:1)*(selected.get('boat')==='icebound'?1.23:1);
 if(current.preset===presets.quay)return {
  eye:[state.x+(-c*23+s*20)*wide,12,state.y+(-s*23-c*20)*wide],
  target:[state.x+c*18-s*24,4.7,state.y+s*18+c*24],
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
   elapsed+=last?Math.min(.1,(now-last)/1000):0;last=now;
   scene.draw(current.state,current.preset.weather,elapsed,width,height,Math.min(devicePixelRatio,1.25),current.wake);
   if(precip.width!==width||precip.height!==height){precip.width=width;precip.height=height;}
   ctx.clearRect(0,0,width,height);
   drawPrecipitation(ctx,current.preset.weather,elapsed,width,height);
   document.body.dataset.webgl=scene.label;
   document.body.dataset.terrain=String(scene.revision);
   requestAnimationFrame(frame);
  }catch(error){status.textContent=error.message;document.body.dataset.error=error.message;throw error;}
 }
 requestAnimationFrame(frame);
}catch(error){status.textContent=error.message;document.body.dataset.error=error.message;throw error;}
