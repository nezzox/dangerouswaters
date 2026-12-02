import {test} from 'node:test';import assert from 'node:assert/strict';import {createGame,pickupAllPots,step} from '../simulation.mjs';import {BOATS,STARTER,boatById} from '../catalog.mjs';
const sea=design=>{const s=createGame();Object.assign(s,{x:1000,y:500,heading:0,paused:false,hour:12,weatherOverride:'calm',deck:6});s.career.boat=design.id;s.career.skills.pickupAll=1;s.career.skills.autoHaul=1;s.career.nextIncident=1e9;s.pots=[{id:1,x:1400,y:525,setAt:8},{id:2,x:1650,y:600,setAt:4}];return s;};
test('Pickup All Pots is locked without the purchased skill and can be cancelled',()=>{const s=sea(STARTER);s.career.skills.pickupAll=0;assert.equal(pickupAllPots(s),false);s.career.skills.pickupAll=1;s.career.skills.autoHaul=1;assert(pickupAllPots(s));assert.equal(s.skipperMission.potId,2);assert(pickupAllPots(s));assert.equal(s.skipperMission,null);assert.equal(s.desiredKnots,0);});
test('collection retrieves oldest first on side, dual and forward-working stern layouts while Auto Set deploys new pots independently',()=>{for(const b of [STARTER,BOATS.find(b=>b.hauler==='both'),BOATS.find(b=>b.deckSign===-1)]){const s=sea(b);s.career.autoDeploy=true;s.career.skills.autoDeploy=1;s.career.fleet=[];assert(pickupAllPots(s));const order=[];let last=null;for(let i=0;i<12000&&s.skipperMission;i++){step(s,.1,()=>1);if(s.deckJob?.kind==='haul'&&s.deckJob!==last){order.push(s.deckJob.potId);last=s.deckJob;}}assert.deepEqual(order,[2,1],b.name);assert(s.pots.length>0,b.name);assert.equal(s.deck+s.pots.length,8);assert(s.pots.every(p=>p.id!==1&&p.id!==2));assert.equal(s.desiredKnots,0);assert(!s.skipperMission);}});

test('collection leaves fleet pots alone and stops without losing gear when the hold is full',()=>{const s=sea(STARTER);s.career.fleet=[{id:'other',boat:'nordvind',parts:{},x:3000,y:500,heading:0,started:true,fuel:500,hull:100,pots:[{id:99,x:1100,y:500,setAt:-100}],cargo:0,salmon:0,phase:'service',request:{cost:1,fuel:0,repair:0,bait:1,status:'pending'}}];assert(pickupAllPots(s));assert.equal(s.skipperMission.potId,2);s.cargo=900;step(s,.1);assert.equal(s.skipperMission,null);assert.equal(s.pots.length,2);assert.equal(s.career.fleet[0].pots.length,1);assert.equal(s.desiredKnots,0);});

test('collection plots every own pot and keeps moving while the crew hauls',()=>{const s=sea(STARTER);assert(pickupAllPots(s));assert(s.career.autoHaul);assert.equal(s.autopilot.waypoints.length,s.pots.length);assert.equal(s.autopilot.route.length,s.pots.length);assert.deepEqual(s.autopilot.route.filter(p=>p.pickupId).map(p=>p.pickupId),[2,1]);let working=0;for(let i=0;i<12000&&s.skipperMission;i++){step(s,.1,()=>1);if(s.deckJob?.kind==='haul'){working++;assert(Math.abs(s.speed)*1.94384<5);assert(Math.abs(s.speed)>.15,'collection stopped at a pot');}}assert(working>100);assert.equal(s.pots.length,0);});

test('Longwake Pickup All picks the nearer end once per line, then collects loose pots separately',()=>{
 const s=sea(boatById('boat-26-1'));
 Object.assign(s,{x:4800,y:-5500,heading:Math.PI,hour:50,deck:18});
 s.pots=[
  ...Array.from({length:12},(_,i)=>({id:i+1,x:3800+i*45,y:-5500,setAt:2,legacyAbundance:1,longwake:{id:5,order:i}})),
  {id:13,x:3590,y:-5460,setAt:4,legacyAbundance:1}
 ];
 assert(pickupAllPots(s));
 assert.equal(s.autopilot.waypoints.length,2);
 assert.equal(s.skipperMission.legs[0].potId,12);
 const jobs=[];let last=null;
 for(let i=0;i<22000&&s.skipperMission;i++){
  step(s,.1,()=>1);const j=s.deckJob;
  if(j?.kind==='haul'&&j!==last){last=j;jobs.push([j.potId,j.grapple]);}
 }
 assert.deepEqual(jobs,[...Array.from({length:12},(_,i)=>[12-i,i===0]),[13,true]]);
 assert.equal(s.pots.length,0);assert.equal(s.deck,31);
 assert.equal(s.skipperMission,null);assert.equal(s.career.autoHaul,false);
});

test('cancelling an active Longwake pickup releases the helm without deleting the remaining line',()=>{
 const s=sea(boatById('boat-26-1'));
 Object.assign(s,{x:4800,y:-5500,heading:Math.PI,hour:50,deck:18});
 s.pots=Array.from({length:3},(_,i)=>({id:i+1,x:4350+i*45,y:-5500,setAt:2,legacyAbundance:1,longwake:{id:5,order:i}}));
 assert(pickupAllPots(s));
 for(let i=0;i<6000&&!s.longwakeWork?.pickup;i++)step(s,.1,()=>1);
 assert(s.longwakeWork?.pickup);
 assert(pickupAllPots(s));
 assert.equal(s.longwakeWork,undefined);assert.equal(s.skipperMission,null);
 assert.equal(s.pots.length,3);assert.equal(s.autopilot,null);
});
