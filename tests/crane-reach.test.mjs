import{test}from 'node:test';import assert from 'node:assert/strict';import{BOATS,STARTER}from '../catalog.mjs';import{deckWorkPose}from '../deck-work.mjs';import{releasePoint,createGame}from '../simulation.mjs';import{deckSign,hullPaint,isSplitBow,waterOpening}from '../vessel-profile.mjs';import{craneColor,isDeepwell}from '../crane-style.mjs';
test('all crane lowering paths clear the hull including half the pot width',()=>{
 for(const b of [STARTER,...BOATS])for(const p of [.5,.7,.9]){
  const pose=deckWorkPose({kind:'deploy',layout:b.hauler,elapsed:p*14,duration:14},null,b),s=createGame();
  s.career.boat=b.id;s.heading=0;const point=releasePoint(s);
  if(isSplitBow(b)||isDeepwell(b)){
   const [aft,fore,half]=waterOpening(b),[x,,z]=pose.position;
   const potX=.9*24/b.length,potZ=.9*7.6/b.beam;
   assert(x-potX>aft&&x+potX<fore&&Math.abs(z)+potZ<half,b.name);
   assert.equal(point.x,s.x+x*b.length/24);assert.equal(point.y,s.y);
  }else if(b.hauler==='stern'){
   assert(pose.position[0]+.9< -12,b.name);
   assert((point.x-s.x)*deckSign(b)< -b.length*.5);
  }else{
   assert(Math.abs(pose.position[2])-.9>3.7,b.name);
   assert(Math.abs(point.y-s.y)>b.beam*.5,b.name);
  }
 }
});
test('starter crane retains its original orange and hull colors remain muted',()=>{assert.deepEqual(craneColor(STARTER),[.72,.29,.065]);for(const b of BOATS){assert(hullPaint(b).every(c=>c>=.1&&c<=.8));assert(craneColor(b).every(c=>c>=.05&&c<=.8));}assert(BOATS.some(b=>b.deckSign===-1&&b.rampBow));assert(BOATS.some(b=>b.beam>10.8&&b.length<30));});
test('a loaded crane clears the taller bridge when moving a pot out of the forecastle rack',async()=>{
 const {rackPositions}=await import('../vessel-style.mjs');
 const b=BOATS.find(b=>b.name==='Icebound 05'),deck=rackPositions(120,b).findIndex(p=>p.x>0);
 assert(deck>=0);
 const s=createGame();s.deck=deck;s.career.boat=b.id;
 const pose=deckWorkPose({kind:'deploy',layout:b.hauler,elapsed:3,duration:10},s);
 assert(pose.position[1]>=14);
});
test('hauling stays at working height until it needs to cross the bridge to stow',async()=>{
 const {rackPositions}=await import('../vessel-style.mjs'),idList=['boat-2-4','boat-2-5','boat-2-6','boat-4-2'];
 for(const id of idList){
  const b=BOATS.find(b=>b.id===id),s=createGame();s.career.boat=id;s.deck=18;
  const slot=rackPositions(19,b).at(-1);assert(slot.x>0,b.name);
  const position=(progress)=>deckWorkPose({kind:'haul',layout:b.hauler,elapsed:progress*40,duration:40},s).position;
  for(const p of [.15,.25,.28,.35,.4])assert(position(p)[1]<8,b.name+' reaches over the bridge before stowing');
  assert(position(.93)[1]>=14,b.name+' failed to clear the bridge when crossing it');
  assert.deepEqual(position(1),[slot.x,slot.y,slot.z],b.name);
 }
});
