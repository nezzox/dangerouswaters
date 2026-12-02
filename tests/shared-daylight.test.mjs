import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createWorldClock} from '../multiplayer.mjs';
import {firebaseHostClock} from '../multiplayer-firebase.mjs';
import {daylightAt} from '../world.mjs';
import {createLightClock,atmosphereAt} from '../atmosphere.mjs';

test('the room owner, not the save world code or a peer claim, supplies the clock',()=>{
 const room={hostId:'owner',sdk:{uid:'visitor'},members:{owner:{hour:12},other:{hour:1,isHost:true}},links:new Map()};
 assert.deepEqual(firebaseHostClock(room,true),{id:'owner',hour:12});
 assert.deepEqual(firebaseHostClock(room,false),{id:'owner',hour:undefined});
 assert.equal(firebaseHostClock({...room,sdk:{uid:'owner'}},true),null);
 assert.deepEqual(firebaseHostClock({...room,members:{}},true),{id:'owner',hour:undefined});
});
test('a returning guest holds the last host time rather than jumping to local darkness',()=>{
 const clock=createWorldClock(),host={id:'owner',hour:12};
 const day=clock.update('WORLD1',host,1000);
 assert.equal(daylightAt(day),1);
 assert.equal(daylightAt(2),.035);
 assert.equal(clock.update('WORLD1',{id:'owner'},2000),day);
 assert.equal(clock.update('WORLD1',{id:'owner',hour:13},2500),13);
 assert.equal(clock.update('WORLD2',{id:'owner'},2600),undefined);
 assert.equal(clock.update('WORLD2',null,2700),undefined);
});

test('an existing world with its owner absent elects the same active clock for all guests',()=>{
 const first={hour:7},second={hour:14};
 const a={hostId:'owner',sdk:{uid:'alpha'},members:{zulu:second,alpha:first}};
 const b={hostId:'owner',sdk:{uid:'zulu'},members:{alpha:first,zulu:second}};
 assert.equal(firebaseHostClock(a,true),null);
 assert.deepEqual(firebaseHostClock(b,true),{id:'alpha',hour:7});
 assert.deepEqual(firebaseHostClock(b,false),{id:'alpha',hour:undefined});
 b.members.owner={hour:18};
 assert.deepEqual(firebaseHostClock(b,true),{id:'owner',hour:18});
 delete b.members.owner;
 delete b.members.alpha;
 assert.equal(firebaseHostClock(b,true),null);
});

test('a same-room relay outage preserves host daylight and a pause does not rewind prediction',()=>{
 const clock=createWorldClock(),owner=hour=>({id:'owner',hour});
 clock.update('WORLD1',owner(6),0);
 clock.update('WORLD1',owner(6.14),1000);
 const last=clock.update('WORLD1',owner(6.14),1600);
 assert(last>6.14);
 assert.equal(clock.update('WORLD1',owner(6.14),4500),last);
 assert.equal(clock.update('WORLD1',null,5000),last);
 assert.equal(clock.update('WORLD1',null,6000,true),undefined);
 assert.equal(clock.update('WORLD2',null,6500),undefined);
});

test('daylight is gradual on host/time jumps and remains smooth across midnight',()=>{
 const light=createLightClock();
 assert.equal(light(12,0),12);
 let before=12;
 for(let i=1;i<=200;i++){
  const hour=light(18,i*100);
  assert(hour>=before&&hour-before<.066);
  assert(Math.abs(daylightAt(hour)-daylightAt(before))<.018);
  before=hour;
 }
 assert(Math.abs(before-18)<1e-10);
 const midnight=createLightClock();
 const start=midnight(23.99,0),after=midnight(24.03,100);
 assert(after>start&&after-start<.066);
 assert(atmosphereAt(after).every(Number.isFinite));
 assert(Math.abs(midnight(12,20000)-after)<.066);
});

test('a guest does not flash between night and day while two clocks briefly alternate',()=>{
 const light=createLightClock();assert.equal(light(12,0),12);
 for(let i=1;i<=12;i++)assert.equal(light(i%2?0:12,i*250),12);
 const first=light(0,3200);
 assert.equal(first,12);
 const later=light(0,4500);
 assert(later<12&&later>11.9);
});
