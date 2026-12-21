import test from 'node:test';
import assert from 'node:assert/strict';
import {DOCUMENTARY_MISSIONS,documentaryPotSet,documentaryPotHaul} from '../harbor-documentary-mission.mjs';
import {QUAY} from '../harbor.mjs';
import {geoToWorld} from '../world.mjs';

const doc=DOCUMENTARY_MISSIONS.documentary;
const grounds=geoToWorld(-166.62,54.205);
function setup(capacity=900,seed=12){
 const m={kind:'documentary',id:'voyage-12',seed,acceptedAt:6,deadline:6+doc.duration};
 const s={...QUAY,hour:6,capacity,cargo:0,salmon:0,career:{boat:'nordvind',fishing:'crab'}};
 const ctx={stats:{capacity},paid:0,notices:[],complete(){this.paid++;},
  notify(en,sv){this.notices.push([en,sv]);}};
 assert.equal(doc.start(s,m),true);return {s,m,ctx};
}
function set({s,m,ctx},i){
 const p={...grounds,id:i,setAt:++s.hour};
 assert.equal(documentaryPotSet(s,m,p,ctx),true);
 assert.equal(documentaryPotSet(s,m,p,ctx),false);
 return p;
}
function haul({s,m,ctx},p,kg){
 s.hour++;
 const r=documentaryPotHaul(s,m,{species:'opilio',kg,pot:p},ctx);
 s.cargo+=kg;return r;
}
function trip(w,total=900){
 const n=Math.ceil(total/90);
 const pots=Array.from({length:n},(_,i)=>set(w,i+1));
 w.s.hour+=25;
 for(const p of pots){
  const n=Math.min(90,total);
  assert.equal(haul(w,p,n),true);
  total-=n;
 }
 return pots;
}
function dock({s,m,ctx},port='dutch',cargo=s.cargo){
 s.deckJob={kind:'unload',cargoKg:cargo};
 const admitted=doc.dock(s,m,port,ctx);
 if(port==='dutch')s.cargo-=cargo; // the regular simulation clears landings after the hook.
 s.deckJob=null;
 return admitted;
}

test('documentary earns one full fee after three independent complete landings',()=>{
 const w=setup(),{s,m,ctx}=w;
 assert.equal(doc.reward,10000000);assert.equal(m.filmCrew.length,3);
 assert.equal(m.passenger.name,m.filmCrew[0].name);
 assert.notDeepEqual(setup(900,13).m.filmCrew,m.filmCrew);
 for(let i=0;i<3;i++){
  const p=trip(w);
  assert.equal(m.phase,'documentary-return');
  assert.equal(dock(w,'st-paul'),false);
  assert.equal(m.rounds,i);
  assert.equal(dock(w),true);
  assert.equal(ctx.paid,i===2?1:0);
  assert.equal(m.rounds,i+1);
  assert.equal(s.cargo,0);
  assert.equal(dock(w),false);
  assert.equal(documentaryPotHaul(s,m,{species:'opilio',kg:90,pot:p[0]},ctx),false);
 }
 assert.equal(m.phase,'documentary-done');
 assert.equal(ctx.paid,1);
 for(const role of m.filmCrew)assert.ok(ctx.notices.some(([en])=>en.startsWith(role.name+':')));
});

test('hold tolerance is small, stale and salmon catch cannot fill documentary quota',()=>{
 const stale=setup();stale.s.cargo=900;
 assert.equal(dock(stale),false);
 const mixed=setup();mixed.s.cargo=270;
 trip(mixed,630);assert.equal(mixed.s.cargo,900);
 assert.equal(dock(mixed),false);
 const fish=setup();fish.s.salmon=900;
 assert.equal(dock(fish),false);
 const short=setup();trip(short,870);assert.equal(dock(short),false);
 const near=setup();trip(near,873);assert.equal(dock(near),true);
 const large=setup(7500),largeNear=setup(7500);
 trip(large,7409);trip(largeNear,7410); // at most the last pot's 90 kg allowance.
 assert.equal(dock(large),false);assert.equal(dock(largeNear),true);
});

test('tiny haul, repeat calls, and incomplete trips do not leak progress across landings',()=>{
 const q=setup(),{s,m,ctx}=q;
 const old=set(q,1),tiny=set(q,2);
 assert.equal(haul(q,tiny,1),true);
 assert.equal(m.trip.hauls,0);
 assert.equal(documentaryPotHaul(s,m,{species:'opilio',kg:90,pot:tiny},ctx),false);
 assert.equal(dock(q),false);
 const after=set(q,1);
 assert.notEqual(after.documentaryPot,old.documentaryPot);
 assert.equal(documentaryPotHaul(s,m,{species:'opilio',kg:90,pot:old},ctx),false);
 assert.equal(documentaryPotHaul(s,m,{species:'salmon',kg:90,pot:after},ctx),false);
 assert.equal(documentaryPotHaul(s,m,{species:null,kg:90,pot:after},ctx),true);
 s.cargo+=90;
 assert.equal(dock(q),false);
 assert.equal(m.rounds,0);
});

test('mid-round copies retain persistent pot tokens and reject malformed history',()=>{
 const w=setup(),p=set(w,1),p2=set(w,2);
 assert.equal(haul(w,p,55),true);
 const raw=JSON.parse(JSON.stringify(w.m));
 raw.passenger={name:'Forged'};
 const restored=doc.read(raw);
 assert.equal(restored.filmCrew[0].name,w.m.filmCrew[0].name);
 assert.notEqual(restored.passenger.name,raw.passenger.name);
 const resumed={...w,m:{...raw,...restored}};
 assert.equal(documentaryPotHaul(w.s,resumed.m,{species:'opilio',kg:75,pot:p},w.ctx),false);
 assert.equal(haul(resumed,JSON.parse(JSON.stringify(p2)),75),true);
 assert.equal(resumed.m.trip.kg,130);
 assert.equal(resumed.m.trip.hauls,2);
 assert.equal(doc.read({...raw,rounds:3}),null);
 assert.equal(doc.read({...raw,trip:{...raw.trip,open:[2,2]}}),null);
 assert.equal(doc.read({...raw,trip:{...raw.trip,hauls:2}}),null);
 assert.equal(doc.read({...raw,trip:{...raw.trip,startsAt:0}}),null);
});

test('expiry and malformed or nonlocal deployment do not move the contract forward',()=>{
 const {s,m,ctx}=setup();
 assert.equal(documentaryPotSet(s,m,{...QUAY,setAt:s.hour,id:1},ctx),false);
 assert.equal(documentaryPotSet(s,m,{...grounds,setAt:0,id:1},ctx),false);
 s.hour=m.deadline;
 assert.equal(documentaryPotSet(s,m,{...grounds,setAt:s.hour,id:1},ctx),false);
 assert.equal(doc.dock({...s,cargo:900,deckJob:{kind:'unload',cargoKg:900}},m,'dutch',ctx),false);
});
