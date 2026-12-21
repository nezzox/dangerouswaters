import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,handlePot,step,sellAuctionCatch} from '../simulation.mjs';
import {restoreSeason,seasonJSON} from '../saves.mjs';
import {auctionSite,acceptVoyage,activeVoyage,cancelVoyage,reconcileVoyage,readVoyage,VOYAGE_TYPES,voyageAction,voyageDock,voyageOfferAt,voyageListed,voyageTick} from '../harbor-voyages.mjs';
import {diverStaging} from '../harbor-voyage-visuals.mjs';
import {auctionHull} from '../floating-auction-art.mjs';
import {crabHotspot,groundsAt} from '../fishing-grounds.mjs';

test('rotates through fifteen rare offers, and the offshore auction is the second listing',()=>{
 const seen=[];
 for(let cycle=0;cycle<33;cycle++){
  assert.equal(voyageOfferAt(cycle*96+17.9),null);
  assert.equal(voyageOfferAt(cycle*96+78),null);
  const a=voyageOfferAt(cycle*96+18);
  if(cycle%3===1)assert.equal(a,null);
  else {assert(a);assert(VOYAGE_TYPES[a.kind]);seen.push(a.kind);}
 }
 assert.equal(seen[0],'influencer');assert.equal(seen[1],'auction');
 assert.equal(new Set(seen.slice(0,15)).size,15);assert.deepEqual(seen.slice(0,7),seen.slice(15,22));
});
test('every rotating contract can start, reload and cancel without leaking ownership',async()=>{
 const covered=new Set();
 for(let cycle=0;cycle<30;cycle++){
  const hour=cycle*96+20,offer=voyageOfferAt(hour);
  if(!offer||covered.has(offer.kind))continue;
  const s=Object.assign(createGame(),{hour,cargo:350,paused:false});
  if(offer.kind==='post')s.career.boat='boat-1-8';
  if(offer.kind==='auction')Object.assign(s,auctionSite(offer).approach);
  assert.equal((await acceptVoyage(s,voyageListed(s))).ok,true,offer.kind);
  const started=activeVoyage(s);
  assert(started.deadline>hour,offer.kind);
  const restored=restoreSeason(JSON.parse(seasonJSON(s)));
  const resumed=activeVoyage(restored);
  assert.equal(resumed?.id,offer.id,offer.kind);
  assert.equal(resumed?.phase,started.phase,offer.kind);
  assert.equal(cancelVoyage(restored),true,offer.kind);
  assert.equal(voyageListed(restored),null,offer.kind);
  assert.equal((await acceptVoyage(restored,offer)).ok,false,offer.kind);
  covered.add(offer.kind);
 }
 assert.deepEqual([...covered].sort(),Object.keys(VOYAGE_TYPES).sort());
});
test('influencer charter survives a save, needs strictly more than 90%, and pays once',async()=>{
 const s=Object.assign(createGame(),{hour:20,paused:false,cargo:810});
 assert((await acceptVoyage(s,voyageListed(s))).ok);
 assert(activeVoyage(s)?.passenger?.name);
 const save=restoreSeason(JSON.parse(seasonJSON(s))),before=save.money;
 voyageDock(save,'dutch');assert.equal(save.money,before);
 save.cargo=811;voyageDock(save,'dutch');
 assert.equal(save.money,before+1000000);
 assert.equal(save.harborVoyage.result,'complete');
 voyageDock(save,'dutch');assert.equal(save.money,before+1000000);
 assert.equal(voyageListed(save),null);
});
test('a guest only receives server offers and can recover a previously approved receipt',async()=>{
 const s=Object.assign(createGame(),{hour:21,worldId:'ABCDEF',ownWorldId:'ABCXYZ'});
 assert.equal(voyageListed(s),null);
 const offer=voyageOfferAt(21);
 const peer={status:'online',voyageBoard:{hour:21,offer},claimVoyageContract:async()=>({ok:false,reason:'taken'})};
 assert.deepEqual(await acceptVoyage(s,offer,peer),{ok:false,reason:'taken'});assert.equal(activeVoyage(s),null);
 peer.voyageBoard.active=offer;assert(reconcileVoyage(s,peer));assert(activeVoyage(s).shared);
 assert(cancelVoyage(s));
 assert.equal(reconcileVoyage(s,peer),false);
});
test('dive starts after an actual deployed pot, and anchors at the marked site',async()=>{
 const hour=307,s=Object.assign(createGame(),{hour,paused:false,weatherOverride:'calm'});
 s.career.nextIncident=1e9;
 const offer=voyageListed(s);assert.equal(offer.kind,'dive');
 assert((await acceptVoyage(s,offer)).ok);
 const site=crabHotspot(groundsAt(hour)[0],5,hour);
 Object.assign(s,{x:site.x,y:site.y,heading:0,desiredKnots:4,speed:4/1.94384});
 handlePot(s);
 for(let i=0;i<500&&s.deckJob;i++)step(s,.1,()=>1);
 const m=activeVoyage(s);
 assert.equal(m.phase,'sail-to-site');
 Object.assign(s,{x:m.target.x,y:m.target.y,speed:0,desiredKnots:0});
 voyageTick(s,.1,{weather:{waves:.5}});
 assert(voyageAction(s,'anchor',{weather:{waves:.5}}));
 for(let i=0;i<20;i++)step(s,.5,()=>1);
 assert.equal(m.phase,'divers-down');
 assert.equal(s.speed,0);
 const save=restoreSeason(JSON.parse(seasonJSON(s)));
 assert.equal(save.harborVoyage.phase,'divers-down');
});
test('large post deadlines can be restored without allowing unbounded dates',()=>{
 const post={id:'voyage-6',kind:'post',acceptedAt:600,deadline:6200,phase:'deliver',leg:0};
 assert(readVoyage(post));assert.equal(readVoyage({...post,deadline:90001}),null);
});
test('diver entries and crane recovery have different staged 3D poses; auction hull has an open working side',()=>{
 const enter=diverStaging({phase:'divers-entering',progress:.55}),under=diverStaging({phase:'divers-down',progress:.5});
 const recovering=diverStaging({phase:'divers-recovering',progress:.5});
 assert(enter.people.length>0&&enter.people.some(p=>p.z>2.8));
 assert.equal(under.people.length,0);
 assert.equal(recovering.people.length,3);assert(recovering.crane.craneTip[1]>recovering.crane.position[1]);
 const a=auctionHull(160,28,1),b=auctionHull(160,28,-1);
 assert(a.length>20000&&a.every(Number.isFinite));assert.notDeepEqual(a,b);
});
test('offshore auction charges no catch twice, and ordinary ineligible sales do not alter catch',()=>{
 const s=Object.assign(createGame(),{x:-32000,y:-44000,hour:31,cargo:850,salmon:25});
 const m=s.harborVoyage={id:'voyage-2',kind:'auction',deadline:240};
 assert.equal(sellAuctionCatch(s,m,1),null);assert.equal(s.cargo,850);
 const value=sellAuctionCatch(s,m,1.3);
 assert(value.net>0&&value.kg===875);
 assert.equal(s.cargo+s.salmon,0);assert.equal(sellAuctionCatch(s,m,1.3),null);
});

test('the documentary camera operator moves safely between distinct filming positions',async()=>{
 const {cameraOperatorPose}=await import('../documentary-camera.mjs');
 const {STARTER}=await import('../catalog.mjs');
 const {canStand}=await import('../deck-layout.mjs');
 const motion={};let count=0,x0,z0,last,range=0;
 for(let i=0;i<650;i++){
  const p=cameraOperatorPose(motion,i*.05,.05,STARTER,8,[],{kind:i>250?'haul':'deploy'});
  assert(p&&canStand(p.x,p.z,8,false,STARTER));
  if(!i){x0=p.x;z0=p.z;}
  if(last)assert(Math.hypot(last.x-p.x,last.z-p.z)<.2);
  last=p;count+=p.running?1:0;range=Math.max(range,Math.hypot(x0-p.x,z0-p.z));
 }
 assert(count>40&&range>2.5);
});
