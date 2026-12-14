import {createScene} from './scene.mjs?v=0.18.129';
import {createGame} from './simulation.mjs?v=0.18.129';
import {QUAY,quayPoint} from './harbor.mjs?v=0.18.129';
import {createWake,stepWake} from './wake.mjs?v=0.18.129';
import {drawPrecipitation} from './precipitation.mjs?v=0.18.129';

const presets={
 harbor:{along:5,inland:-34,hour:16.5,weather:{wind:9,waves:.53,fog:.16,rain:0,snow:0,front:.62,temperature:5},ice:0},
 winter:{along:12,inland:-34,hour:11.2,weather:{wind:21,waves:1.04,fog:.29,rain:0,snow:.85,front:.74,temperature:-7},ice:.68},
 storm:{along:-68,inland:-100,hour:12.4,weather:{wind:44,waves:4.7,fog:.22,rain:.91,snow:0,front:.88,temperature:4},ice:0},
};
const canvas=document.querySelector('#scene'),precip=document.querySelector('#precip');
const ctx=precip.getContext('2d'),status=document.querySelector('#status');
const buttons=[...document.querySelectorAll('button[data-view]')];
const selected=new URL(location.href).searchParams;
let scene,current,elapsed=0,last=0;
function switchView(name){
 const preset=presets[name]??presets.harbor;
 const state=createGame(),wake=createWake(),p=quayPoint(preset.along,preset.inland);
 const heading=QUAY.heading+.045;
 Object.assign(state,p,{heading,speed:3.3,lights:true,paused:false,hour:preset.hour,lightHour:preset.hour,ice:preset.ice,deck:8});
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
 const wide=innerWidth<700?1.36:1;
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
