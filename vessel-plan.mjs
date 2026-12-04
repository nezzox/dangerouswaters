import {hullWidthAt} from './fenders.mjs?v=0.18.127';
import {craneParkPose} from './deck-work.mjs?v=0.18.127';
import {cranePivotLocal,hasRotaryCrane,workingCraneSide} from './crane-style.mjs?v=0.18.127';
import {CATAMARAN_HULL_STATIONS,fishingHullProfile,isNightglass,NIGHTGLASS_LIFT,NIGHTGLASS_WORK,LANDING_RAMP_HALF_WIDTH,FULL_CIRCLE_CABIN_OUTLINE,waterOpening,offshoreFittings,isSplitBow} from './vessel-profile.mjs?v=0.18.127';
import {workLights} from './deck-effects.mjs?v=0.18.127';
import {rackPositions} from './vessel-style.mjs?v=0.18.127';

const color=rgb=>`rgb(${rgb.map(v=>Math.round(v*255)).join(',')})`;
function outline(ctx,stations,opening){
 ctx.beginPath();
 for(const [x,z] of stations)ctx.lineTo(x,z);
 if(opening){const [a,b,z]=opening;for(const [x,w] of [[b,z],[a,z],[a,-z],[b,-z]])ctx.lineTo(x,w);}
 for(let i=stations.length-1;i>=0;i--)ctx.lineTo(stations[i][0],-stations[i][1]);
 ctx.closePath();
}
export function drawFishingPlan(ctx,design,{deck=0,lights=false,rank=0,pose=null,feed=null,activeSide=1,returnPose=()=>null}={}){
 const profile=fishingHullProfile(design);if(!profile)return false;
 const {cabin,stations,hull,trim,house}=profile;
 ctx.save();ctx.lineJoin='round';ctx.lineWidth=.11;
 ctx.fillStyle=color(profile.deck);ctx.strokeStyle=color(trim);
 const opening=waterOpening(design);
 outline(ctx,stations,isSplitBow(design)?opening:null);ctx.fill();ctx.stroke();
 if(design.hullStyle==='catamaran'){
  for(const side of [-1,1]){
   ctx.beginPath();for(const [x,z,w] of CATAMARAN_HULL_STATIONS)ctx.lineTo(x,side*z+w*.8);
   for(const [x,z,w] of [...CATAMARAN_HULL_STATIONS].reverse())ctx.lineTo(x,side*z-w*.8);
   ctx.closePath();ctx.fillStyle=color(hull);ctx.fill();ctx.stroke();
  }
  ctx.fillStyle=color(profile.deck);ctx.fillRect(-10.2,-3.15,19.5,6.3);
 }else if(design.hullStyle==='landing'){
  ctx.fillStyle=color(hull);ctx.fillRect(10.65,-LANDING_RAMP_HALF_WIDTH,1.52,LANDING_RAMP_HALF_WIDTH*2);
  ctx.strokeStyle=color(trim);ctx.beginPath();ctx.moveTo(12.15,-LANDING_RAMP_HALF_WIDTH);ctx.lineTo(12.15,LANDING_RAMP_HALF_WIDTH);ctx.stroke();
 }
 if(opening&&!isSplitBow(design)){
  const [a,b,z]=opening;
  ctx.fillStyle='#233f4b';ctx.fillRect(a,-z,b-a,z*2);ctx.strokeStyle=color(trim);ctx.strokeRect(a,-z,b-a,z*2);
 }
 for(const {x,z,l,w} of offshoreFittings(design)){
  ctx.fillStyle=color(profile.house);ctx.fillRect(x-l/2,z-w/2,l,w);
 }
 if(isNightglass(design)){
  const end=NIGHTGLASS_WORK.start,ns=[...profile.stations.filter(([x])=>x<end),[end,hullWidthAt(end,design)]];
  ctx.fillStyle='#192b38';ctx.beginPath();
  for(const [x,w] of ns)ctx.lineTo(x,w-.2);
  for(const [x,w] of ns.reverse())ctx.lineTo(x,.2-w);
  ctx.closePath();ctx.fill();
  ctx.fillStyle='#40585c';const {x,z,halfX,halfZ}=NIGHTGLASS_LIFT;
  ctx.fillRect(x-halfX,z-halfZ,2*halfX,2*halfZ);
  ctx.strokeStyle='#99763e';ctx.strokeRect(x-halfX,z-halfZ,2*halfX,2*halfZ);
 }
 if(design.hullStyle==='ironline'){
  ctx.fillStyle='#b79843';
  for(const z of [-3.28,3.17])ctx.fillRect(-9.7,z,5.4,.11);
  ctx.fillRect(-5.59,-3.42,.5,6.84);
 }
 const {aft,bow,z,halfWidth}=cabin;
 ctx.fillStyle=color(house);
 if(design.hullStyle==='fullcircle'){
  ctx.beginPath();for(const [x,lateral] of FULL_CIRCLE_CABIN_OUTLINE)ctx.lineTo(x,lateral);
  ctx.closePath();ctx.fill();
  ctx.strokeStyle='#254454';ctx.lineWidth=.24;ctx.beginPath();
  for(const [x,lateral] of FULL_CIRCLE_CABIN_OUTLINE.slice(1,-1))ctx.lineTo(x-.16,lateral*.87);ctx.stroke();ctx.lineWidth=.11;
 }else{
  ctx.fillRect(aft,z-halfWidth,bow-aft,halfWidth*2);
  ctx.fillStyle='#254454';ctx.fillRect(bow-.48,z-halfWidth+.12,.37,halfWidth*2-.24);
 }
 for(const [x,,lateral] of profile.exhausts){ctx.fillStyle='#343332';ctx.fillRect(x-.17,lateral-.16,.34,.32);}
 ctx.fillStyle='#6d5e43';ctx.strokeStyle='#ac9564';
 for(const {x,y,z:lateral} of (isNightglass(design)?[]:rackPositions(feed?.deck??deck,design))){
  if(y>3.1)continue;
  ctx.fillRect(x-.46,lateral-.42,.92,.84);ctx.strokeRect(x-.46,lateral-.42,.92,.84);
 }
 ctx.strokeStyle='#cc9550';ctx.lineWidth=.16;
 for(const side of design.hullStyle==='harborhand'?[]:design.hauler==='both'?[-1,1]:[workingCraneSide(design.hauler,activeSide)]){
  const rotary=hasRotaryCrane(design),working=activeSide===side&&pose?.craneActive;
  const returning=!working&&(returnPose(side)||(rotary?returnPose(-side):null));
  const [x,,z]=working?pose.position:feed?.crane?.position??returning?.position??craneParkPose(design,side).position;
  const [pivotX,,pivotZ]=cranePivotLocal(design,side);
  if(rotary){ctx.beginPath();ctx.arc(pivotX,pivotZ,.55,0,Math.PI*2);ctx.stroke();}
  ctx.beginPath();ctx.moveTo(pivotX,pivotZ);ctx.lineTo(x,z);ctx.stroke();
  if((working||pose?.feeder)&&pose.visible){ctx.fillStyle='#72613d';ctx.fillRect(pose.position[0]-.4,pose.position[2]-.36,.8,.72);}
 }
 for(const {position:[x,,z]} of feed?.pots??[]){ctx.fillStyle='#72613d';ctx.fillRect(x-.26,z-.42,.52,.84);ctx.strokeRect(x-.26,z-.42,.52,.84);}
 const radius=1.6+.32*rank;
 for(const lamp of workLights(design)){
  const [x,,z]=lamp.origin;
  ctx.fillStyle=lights?'#f4d395':'#5f686a';ctx.fillRect(x-.10,z-.10,.20,.20);
  if(lights){
   const wash=ctx.createRadialGradient(x-.32,z,.05,x-.32,z,radius);
   wash.addColorStop(0,'rgba(250,193,111,.42)');wash.addColorStop(1,'rgba(250,193,111,0)');
   ctx.fillStyle=wash;ctx.fillRect(x-radius-.35,z-radius,radius*2,radius*2);
  }
 }
 ctx.restore();return true;
}
