import {BOATS} from '../catalog.mjs';
import {test} from 'node:test';import assert from 'node:assert/strict';import {createCrew,commandCrew,stepCrew,crewPose} from '../crew.mjs';import {canStand,CREW_SPACING} from '../deck-layout.mjs';import {createGame,handlePot,dock,service,upgrade,step} from '../simulation.mjs';
test('crew reaches hauling station through the aisle, works, then returns home without leaving deck',()=>{const c=createCrew();commandCrew(c,'haul');let walked=false,worked=false;for(let i=0;i<1800;i++){stepCrew(c,.05,4);for(const m of c.members){walked ||=m.moving;worked ||=m.working;assert(m.x>=-11&&m.x<0&&Math.abs(m.z)<=3);assert(canStand(m.x,m.z,c.pots));for(const other of c.members)if(other!==m&&!other.hidden)assert(Math.hypot(other.x-m.x,other.z-m.z)>=CREW_SPACING-1e-6);}}assert(walked&&worked);assert.equal(c.job,null);assert(c.members.some(m=>m.patrol>0));});
test('crew animation freezes with zero delta and rough seas slow traversal',()=>{const a=createCrew(),b=createCrew();commandCrew(a,'deploy');commandCrew(b,'deploy');stepCrew(a,.1,0);stepCrew(b,.1,5);assert(a.members[0].phase>b.members[0].phase);const before=JSON.stringify(a);stepCrew(a,0,0);assert.equal(JSON.stringify(a),before);assert.notEqual(crewPose(a.members[0],1,0).leg,0);});
test('only successful fishing and service actions trigger crew work',()=>{const s=createGame();handlePot(s);assert(!s.activity);s.x=850;s.y=-650;handlePot(s);assert.equal(s.activity.kind,'deploy');const id=s.activity.id;s.speed=4;handlePot(s);assert.equal(s.activity.id,id);s.speed=0;s.paused=false;for(let i=0;i<14;i++)step(s,1,()=>1);s.hour+=3;handlePot(s);assert.equal(s.activity.kind,'haul');for(let i=0;i<32;i++)step(s,1,()=>1);s.x=160;s.y=80;dock(s);assert.equal(s.activity.kind,'unload');for(let i=0;i<400;i++)step(s,1);s.fuel=450;service(s,'fuel');assert.equal(s.activity.kind,'fuel');upgrade(s,'hold');assert.equal(s.activity.kind,'upgrade');});

test('long transits rotate cabin breaks while retaining a deck watch and work recalls resting crew',()=>{const c=createCrew();let rested=false,opened=false;for(let i=0;i<2600;i++){stepCrew(c,.05,.6,{speed:4,deck:8});rested ||=c.members.some(m=>m.hidden);opened ||=c.door>.4;assert(c.members.filter(m=>m.hidden).length<=2);for(const m of c.members)if(!m.hidden)for(const other of c.members)if(m!==other&&!other.hidden)assert(Math.hypot(m.x-other.x,m.z-other.z)>=CREW_SPACING-1e-6);}assert(rested&&opened);commandCrew(c,'haul');for(let i=0;i<600;i++)stepCrew(c,.05,1,{speed:0,deck:8});assert(c.members.every(m=>!m.hidden&&!m.resting));assert(c.members.every(m=>m.x<-.3));assert(c.members.some(m=>m.working));});
test('seasickness requires sustained rough water and has a long cooldown',()=>{const c=createCrew();for(let i=0;i<1400;i++)stepCrew(c,.1,5.5,{speed:1.9,deck:8});assert.equal(c.sickCount,0);let retched=false;for(let i=0;i<800;i++){stepCrew(c,.1,5.5,{speed:1.9,deck:8});retched ||=c.members.some(m=>m.sick==='retching');}assert(retched);assert.equal(c.sickCount,1);assert(c.nextSick>=390);const calm=createCrew();for(let i=0;i<2200;i++)stepCrew(calm,.1,2,{speed:1.9});assert.equal(calm.sickCount,0);});
test('deck work routes remain outside equipment and separated with a full pot stack',()=>{const c=createCrew();commandCrew(c,'repair');for(let i=0;i<800;i++){stepCrew(c,.05,2,{deck:20});for(const m of c.members){assert(canStand(m.x,m.z,20));for(const p of c.members)if(p!==m)assert(Math.hypot(p.x-m.x,p.z-m.z)>=CREW_SPACING-1e-6);}}assert.equal(c.job,null);});

test('door opens reliably with varying frame lengths at accelerated time',()=>{const c=createCrew();let rested=false;for(let i=0;i<650;i++){stepCrew(c,[.24,.495,.105,.36][i%4],.5,{speed:3.08,deck:8});rested ||=c.members.some(m=>m.hidden);}assert(rested);});

test('a cabin break lasts at least forty simulation seconds instead of immediately recalling an entering deckhand',()=>{const c=createCrew();let entered=null,left=null;for(let i=0;i<3000;i++){stepCrew(c,.05,.5,{speed:3,deck:8});const m=c.members[0];if(m.hidden&&entered===null)entered=c.elapsed;if(entered!==null&&!m.hidden){left=c.elapsed;break;}}assert(entered!==null&&left!==null);assert(left-entered>=40);});

test('Swift crew occupies distinct crane, winch and lashing stations during the actual haul',()=>{const b=BOATS.find(b=>b.name==='Swift 01'),c=createCrew(),operation={kind:'haul',layout:b.hauler,grapple:true,elapsed:0,duration:90};commandCrew(c,'haul',{design:b,deck:26,operation});for(let i=0;i<700;i++){operation.elapsed=i*.05;stepCrew(c,.05,1,{design:b,deck:26,operation});}assert.deepEqual(c.members.map(m=>m.task),['crane','winch','lash']);for(const m of c.members){assert(m.working,m.task+' did not reach station');assert(Math.hypot(m.x-m.target[0],m.z-m.target[1])<.25);assert(canStand(m.x,m.z,26,false,b));}const [crane,winch,sort]=c.members;assert(Math.abs(crane.x+2.3)<.25);assert(Math.abs(winch.x+3.8)<.25);assert.equal(sort.task,'lash');assert(sort.face);stepCrew(c,.05,1,{design:b,deck:26,operation:null});assert.equal(c.job.kind,'secure');assert(c.members.every(m=>!m.working));});

test('all purchased hulls reach three work stations even with maximum rack upgrades',()=>{for(const design of BOATS){const crew=createCrew(),operation={kind:'haul',layout:design.hauler,grapple:true,elapsed:0,duration:90},options={design,deck:design.pots+32,operation};commandCrew(crew,'haul',options);for(let i=0;i<700;i++)stepCrew(crew,.05,1,options);assert(crew.members.every(m=>m.working),design.name+' crew did not reach stations');}});

test('island wheelhouse crew uses the island door, not a fictional centerline entrance',()=>{
 const design=BOATS.find(b=>b.hullStyle==='island');
 const c=createCrew(),options={design,speed:5,deck:8};let rested=false;
 for(let i=0;i<2700;i++){
  stepCrew(c,.05,.6,options);
  for(const m of c.members)if(m.hidden){
   rested=true;
   assert(Math.abs(m.z-2.28)<.4);
  }
 }
 assert(rested);
});

test('both working sides remain walkable on the four new families even with full racks',()=>{
 for(const hullStyle of ['catamaran','barge','island','landing']){
  const family=BOATS.filter(b=>b.hullStyle===hullStyle);
  assert(family.length>0,hullStyle);
  for(const design of [family[0],family.at(-1)])for(const side of design.hauler==='both'?[-1,1]:[1]){
   const c=createCrew(),operation={kind:'haul',side,layout:design.hauler,grapple:true,elapsed:0,duration:90};
   const options={design,deck:design.pots+32,operation};
   commandCrew(c,'haul',options);
   for(let i=0;i<700;i++){
    operation.elapsed=i*.05;
    stepCrew(c,.05,1,options);
    for(const m of c.members){
     assert(canStand(m.x,m.z,c.pots,false,design),design.name+' left the working deck');
     if(hullStyle==='landing')assert(m.x<11.5,design.name+' entered the bow-ramp zone');
    }
   }
   for(const m of c.members)assert(m.working,design.name+' '+side+' '+m.task+' did not reach its station');
  }
 }
});

test('working crews return through each new family cabin door when a pot operation starts',()=>{
 for(const hullStyle of ['catamaran','barge','island','landing']){
  const design=BOATS.filter(b=>b.hullStyle===hullStyle).at(-1),c=createCrew();
  const options={design,speed:5,deck:design.pots+32};
  for(let i=0;i<2500&&!c.members.some(m=>m.hidden);i++)stepCrew(c,.05,.6,options);
  assert(c.members.some(m=>m.hidden),design.name+' could not reach cabin');
  const operation={kind:'deploy',side:design.hauler==='both'?-1:1,elapsed:0,duration:90};
  options.operation=operation;
  commandCrew(c,'deploy',options);
  for(let i=0;i<700;i++){
   operation.elapsed=i*.05;
   stepCrew(c,.05,.6,options);
  }
  assert(c.members.every(m=>!m.hidden&&m.working),design.name+' crew could not return to work');
 }
});

test('only a winch operator facing a faulty loaded line steps back, stays clear and returns to work',()=>{
 const operation={kind:'haul',elapsed:0,duration:32},c=createCrew(),options={deck:8,operation,winchStage:'patched'};
 commandCrew(c,'haul',options);
 const operator=c.members[1];
 let cleared=false;
 for(let i=0;i<580;i++){
  operation.elapsed=i*.05;
  stepCrew(c,.05,.6,options);
  cleared||=!!operator.winchClearance&&operator.z<2.1&&!operator.working;
  for(const m of c.members){
   if(m!==operator)assert(!m.winchClearance,'crew outside the affected station moved out of task');
   assert(canStand(m.x,m.z,c.pots));
   for(const mate of c.members)if(m!==mate)assert(Math.hypot(m.x-mate.x,m.z-mate.z)>=CREW_SPACING-1e-6);
  }
  if(operation.elapsed<=3)assert(!operator.winchClearance);
 }
 assert(cleared,'operator did not step inboard');
 assert(operator.working&&!operator.winchClearance,'operator did not return');
});
