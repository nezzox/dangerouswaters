import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveIceContact, iceOnLeg, icePolygon, createIceClock} from '../sea-ice-contact.mjs';

const stats={length:20,beam:7,protection:1};
const floe={id:'ice-01',x:0,y:0,heading:Math.PI/4,radius:14,thickness:.8,shape:[{x:-7,y:-7},{x:7,y:-7},{x:7,y:7},{x:-7,y:7}],vx:0,vy:0};
const boat=(x,y)=>({x,y,heading:0,speed:9,desiredKnots:15,throttle:1,autopilot:{}});
test('ice uses the shaped footprint, not its bounding radius',()=>{
 const s=boat(-2,16);
 assert.equal(resolveIceContact(s,{...s,x:-23},stats,[floe],1),null);
 assert.ok(Math.abs(icePolygon(floe)[0].y+Math.sqrt(98))<1e-8);
});
test('a swept strike cannot cross a floe and fast impacts do more damage',()=>{
 const fast=boat(32,0);
 const hit=resolveIceContact(fast,boat(-24,0),stats,[floe],6);
 assert.ok(hit.damage>4);
 assert.ok(fast.x<-18);
 assert.equal(fast.speed,0);
 assert.equal(fast.autopilot,null);
 const slow=boat(-15,0),soft=resolveIceContact(slow,boat(-22,0),stats,[floe],10);
 assert.ok(soft.damage>0&&soft.damage<hit.damage);
});
test('a sustained contact does not repeatedly wear the hull and reverse escape works',()=>{
 const s=boat(-16,0),origin=boat(-24,0);
 assert.ok(resolveIceContact(s,origin,stats,[floe],1).damage>0);
 const resting={...s},next=Object.assign(s,{x:-16,speed:8});
 assert.equal(resolveIceContact(next,resting,stats,[floe],1).damage,0);
 const stuck=Object.assign(s,{x:-18});
 const before={...stuck};
 Object.assign(s,{x:-23,speed:-4});
 resolveIceContact(s,before,stats,[floe],1);
 assert.equal(s.x,-23);
 assert.equal(s.speed,-4);
 const left={...s};
 s.x=-38;
 resolveIceContact(s,left,stats,[floe],1);
 Object.assign(s,{x:-16,speed:8});
 assert.ok(resolveIceContact(s,boat(-23,0),stats,[floe],1).damage>0);
});
test('fast travel detects ice intersecting the swept hull, but not adjacent open water',()=>{
 assert.equal(iceOnLeg({x:-85,y:0},{x:50,y:0},stats,[floe]),true);
 assert.equal(iceOnLeg({x:-85,y:20},{x:50,y:20},stats,[floe]),false);
});
test('multiplayer ice uses only server snapshots and ignores local hour on rejoin',()=>{
 const host=createIceClock(),guest=createIceClock();
 assert.equal(host('ABC',115),115);
 assert.equal(guest('ABC',115),115);
 assert.equal(guest('ABC',undefined),115);
 assert.equal(guest('ABC',115.5),115.5);
 assert.equal(guest('DEF',undefined,true),null);
 assert.equal(guest('OWN',undefined),undefined);
});
