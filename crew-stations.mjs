import {craneControlLocal,hasDualCranes,hasRotaryCrane,isDeepwell,workingCraneSide} from './crane-style.mjs?v=0.18.126';
import {isNightglass,isLongwake,LONGWAKE_GEAR,workX,isSplitBow,SPLIT_BOW} from './vessel-profile.mjs?v=0.18.126';
export function crewStations(design={},job={}){const stern=design.hauler==='stern',side=workingCraneSide(design.hauler,job.side);
 const stations=[{task:'crane',target:stern?[-7.15,2.55]:[-2.3,side*2.1],face:stern?[-8.1,1.6]:[-1.7,side*2.1]}, {task:job.kind?.startsWith('net')?'net':'winch',target:job.kind?.startsWith('net')?[-7.75,.85]:stern?[-10,1.15]:[-3.8,side*2.65],face:job.kind?.startsWith('net')?[-7.75,-1]:stern?[-10,0]:[-3,side*2.7]}, {task:'lash',target:[-4,1.25],face:[-4,0]}];
 if(hasRotaryCrane(design)){
  stations[0]={task:'crane',target:[1.38,1.42],face:[.85,1.42]};
  stations[2]={task:'lash',target:[-3.78,-.05],face:[-3.5,-.05]};
 }
 if(isSplitBow(design)){
  const [x,,z]=SPLIT_BOW.control;
  stations[0]={task:'crane',target:[x-.63,z+.03],face:[x,z]};
  stations[1]={task:'winch',target:[6.94,-2.14],face:[7.11,-1.47]};
  stations[2]={task:'lash',target:[4.14,-.94],face:[5.74,-.63]};
 }
 if(isNightglass(design)){
  stations[0]={task:'crane',target:[6.14,1.88],face:[6.72,1.80]};
  stations[1]={task:'winch',target:[8.19,1.62],face:[8.38,2.76]};
  stations[2]={task:'lash',target:[9.79,.58],face:[8.61,-.88]};
 }
 if(isDeepwell(design)){
  const [x,,z]=craneControlLocal(design,side);
  stations[0]={task:'crane',target:[x+.53,z-.33],face:[x,z]};
  stations[1]={task:'winch',target:[-3.23,2.3],face:[-3,3.04]};
  stations[2]={task:'lash',target:[-4.1,-1.45],face:[-5.0,-.8]};
 }
 if(isLongwake(design)){
  const [x,,z]=LONGWAKE_GEAR.control;
  stations[0]={task:'crane',target:[x+.53,z-.02],face:[x,z]};
  stations[1]={task:'winch',target:[-10.54,1.06],face:[-10.68,1.77]};
  stations[2]={task:'lash',target:[-6.64,-.42],face:[-7.5,-1.7]};
 }
 if(hasDualCranes(design)&&job.kind==='deploy'){
  for(const [i,operator] of [1,-1].entries())stations[i]={task:operator===side?'crane':'watch',target:[-2.3,operator*2.1],face:[-1.7,operator*2.1]};
 }
 if(design.forwardWork){
  for(const station of stations){
   station.target[0]=workX(design,station.target[0]);
   station.face[0]=workX(design,station.face[0]);
  }
  stations[2].target=[-3.2,1.25];
 }
 return stations;}
export function crewAction(task,job){if(!job||task==='watch')return 'watch';const p=job.elapsed/job.duration,q=job.grapple?Math.max(0,(p-.3)/.7):p;if(task==='crane')return 'controls';if(task==='winch')return job.kind==='haul'?(job.grapple&&p<.12?'throw':q<.4?'pull':'watch'):job.kind==='deploy'&&p<.35?'rig':'watch';if(task==='net')return 'pull';return task==='lash'&&(job.kind==='secure'||job.kind==='deploy'&&p<.2||job.kind==='haul'&&q>.8||job.kind==='netHaul'&&p>.7)?'lash':'watch';}
