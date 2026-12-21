import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EXTRA_MISSIONS,extraPotHaul} from '../harbor-extra-missions.mjs';
import {clearWater,geoToWorld} from '../world.mjs';
import {seaLane} from '../navigation.mjs';

const proof=()=>{const events=[];return {events,notify:(en,sv)=>events.push({en,sv}),
 complete:(extra=0)=>events.push({paid:'full',extra}),completeAt:paid=>events.push({paid}),fail:reason=>events.push({reason})};};
const boat=(p={})=>({...geoToWorld(-166.44,54.15),speed:0,hour:50,cargo:90,crabValue:8250,
 crabSpeciesCargo:{red:{kg:90,value:8250}},crabAges:[{kg:90,hour:49,tank:0}],career:{fishing:'crab'},...p});
const mission=(kind,seed=8)=>({kind,id:'voyage-8',seed,acceptedAt:50,deadline:600});
const hydrate=(def,m)=>({...m,...def.read(JSON.parse(JSON.stringify(m)))});

test('three distinct landed research samples are reserved before reaching stock, then must be released at the site',()=>{
 const def=EXTRA_MISSIONS.tag,ctx=proof(),s=boat(),m=mission('tag'),pot={x:s.x,y:s.y};
 const baseline={cargo:s.cargo,crabValue:s.crabValue,lots:JSON.stringify(s.crabSpeciesCargo),ages:JSON.stringify(s.crabAges)};
 assert(def.start(s,m,ctx));
 assert.equal(def.reward,600000);
 const sample=(species,kg=16)=>extraPotHaul(s,m,{species,kg,pot},ctx);
 assert.equal(sample('red'),1);
 assert.equal(sample('snow'),0,'one pending specimen at a time');
 assert.equal(sample('unknown'),0);
 assert.equal(def.act({...s,x:s.x+520},m,ctx,'release'),false);
 assert.equal(def.act({...s,speed:2},m,ctx,'release'),false);
 assert.equal(hydrate(def,m).pending.species,'red');
 assert(def.act(s,m,ctx,'release'));
 assert.equal(sample('red'),0,'repeating species cannot add a sample');
 assert.equal(sample('snow',.5),.5);
 assert(def.act(s,m,ctx,'release'));
 assert.equal(sample('tanner'),1);
 assert(def.act(s,m,ctx,'release'));
 assert.deepEqual(m.tagged,['red','snow','tanner']);
 assert.equal(def.dock(s,m,'st-paul',ctx),false);
 assert(!ctx.events.some(e=>e.paid));
 assert(def.dock(s,m,'dutch',ctx));
 assert.deepEqual(ctx.events.at(-1),{paid:'full',extra:0});
 assert.deepEqual({cargo:s.cargo,crabValue:s.crabValue,lots:JSON.stringify(s.crabSpeciesCargo),ages:JSON.stringify(s.crabAges)},baseline);
});

test('expired or fabricated samples cannot be released',()=>{
 const def=EXTRA_MISSIONS.tag,ctx=proof(),s=boat(),m=mission('tag');
 def.start(s,m,ctx);
 extraPotHaul(s,m,{species:'blue',kg:1,pot:s},ctx);
 s.hour+=6;
 assert.equal(def.act(s,m,ctx,'release'),false);
 def.tick(s,m,.5,ctx);assert.equal(m.pending,null);assert.equal(m.tagged.length,0);
 assert.equal(extraPotHaul(s,m,{species:'blue',kg:1,pot:s},ctx),1);
 assert.equal(def.read({...m,pending:{...m.pending,x:1e9}}).pending,null);
 assert.equal(def.read({...m,tagged:['blue','blue']}),null);
});

test('last lift at a safe offshore string is timed and interruption preserves both inventories',()=>{
 const def=EXTRA_MISSIONS.lift,ctx=proof(),s=boat({deck:12}),m=mission('lift');
 def.start(s,m,ctx);
 assert.equal(def.reward,1200000);
 assert.equal(def.dock(s,m,'dutch',ctx),false);
 const first=m.target,gate=geoToWorld(-166.49,53.935);
 assert(clearWater(first.x,first.y,100)&&seaLane(gate,first,30));
 assert.equal(def.act({...s,x:first.x+200,y:first.y},m,ctx,'recover'),false);
 Object.assign(s,first);
 assert(def.act(s,m,ctx,'recover'));
 for(let i=0;i<8;i++)def.tick(s,m,1,ctx);
 assert.equal(m.work,8);
 Object.assign(m,hydrate(def,m));assert.equal(m.phase,'lifting');
 def.tick({...s,speed:4},m,1,ctx);assert.equal(m.phase,'seek');assert.equal(m.recovered,0);
 for(let i=1;i<=3;i++){
  const p=m.target;assert(clearWater(p.x,p.y,100));Object.assign(s,p);
  assert(def.act(s,m,ctx,'recover'));
  for(let n=0;n<16;n++)def.tick(s,m,1,ctx);
  assert.equal(m.recovered,i);
 }
 assert.equal(m.phase,'return');
 assert.equal(def.dock(s,m,'old-harbor',ctx),false);
 assert(def.dock(s,m,'dutch',ctx));assert.deepEqual(ctx.events.at(-1),{paid:'full',extra:0});
 assert.equal(s.cargo,90);assert.equal(s.deck,12);
});

test('last lift validates partial settlement on return and rejects impossible saved stages',()=>{
 const def=EXTRA_MISSIONS.lift,ctx=proof(),s=boat(),m=mission('lift',90);
 def.start(s,m,ctx);Object.assign(s,m.target);
 assert(def.act(s,m,ctx,'recover'));
 for(let n=0;n<16;n++)def.tick(s,m,1,ctx);
 assert(def.act(s,m,ctx,'return-partial'));
 assert(def.dock(s,m,'dutch',ctx));assert.deepEqual(ctx.events.at(-1),{paid:400000});
 assert.equal(def.read({...m,recovered:0}),null);
 assert.equal(def.read({...m,phase:'lifting',work:50}),null);
});

test('sound mission starts with a broad mark, requires separated readings, then discloses the buoy only from nearby',()=>{
 const def=EXTRA_MISSIONS.sound,ctx=proof(),s=boat(),m=mission('sound',221);
 def.start(s,m,ctx);const center={...m.target};assert.equal(center.radius,1800);
 assert(clearWater(center.x,center.y,100));
 assert.equal(def.reward,750000);
 assert(!def.dock(s,m,'dutch',ctx));
 Object.assign(s,center);def.tick(s,m,1,ctx);
 assert(def.act(s,m,ctx,'listen'));
 assert.equal(def.act(s,m,ctx,'listen'),false);
 assert.equal(def.act(s,m,ctx,'recover'),false);
 Object.assign(s,{x:center.x+260,y:center.y});assert(def.act(s,m,ctx,'listen'));
 Object.assign(s,{x:center.x+520,y:center.y});assert(def.act(s,m,ctx,'listen'));
 const good=hydrate(def,m);assert.equal(good.fixes.length,3);assert.equal(good.target.radius,1800);
 assert.equal(def.read({...m,fixes:[center,center]}),null);
 // Use only simulated receiver strength to search, then the disclosed exact terminal marker.
 let best={strength:-1};
 for(let x=-1800;x<=1800;x+=110)for(let y=-1800;y<=1800;y+=110){
  Object.assign(s,{x:center.x+x,y:center.y+y});def.tick(s,m,1,ctx);
  if(!m.target.radius&&m.audio.strength>best.strength)best={strength:m.audio.strength,target:{...m.target}};
 }
 assert(best.target);
 Object.assign(s,best.target);def.tick(s,m,1,ctx);
 assert.equal(m.audio.strength,100);
 assert(m.audio.interval<500&&m.audio.volume>.8);
 assert(def.act(s,m,ctx,'recover'));assert.equal(m.audio,null);assert.equal(m.phase,'return');
 assert(!def.dock(s,m,'st-paul',ctx));
 assert(def.dock(s,m,'dutch',ctx));assert.deepEqual(ctx.events.at(-1),{paid:'full',extra:0});
});
