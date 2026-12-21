import test from 'node:test';
import assert from 'node:assert/strict';
import {OFFSHORE_MISSIONS,auctionSite,auctionBids,offshoreLocksHelm} from '../harbor-offshore-missions.mjs';
import {clearWater} from '../world.mjs';
import {QUAY} from '../harbor.mjs';

const {auction,'black-box':recorder}=OFFSHORE_MISSIONS;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const mock=()=>({notices:[],sales:[],completed:0,failed:0,
 notify(en,sv){this.notices.push([en,sv]);},
 complete(){this.completed++;},fail(){this.failed++;},
 sellAuction(multiplier){this.sales.push(multiplier);return {kg:100,net:95000};}
});
function marine(s,heading){
 return {...s,heading,speed:0,cargo:100,salmon:0,hour:15,career:{}};
}
function active(def,kind,seed=12){
 return {id:'voyage-12',kind,seed,acceptedAt:15,deadline:15+def.duration};
}
function tic(s,m,ctx,def,n){
 for(let i=0;i<n&&!ctx.failed&&!ctx.completed;i++){s.hour+=1/45;def.tick(s,m,1,ctx);}
}

test('Floating Auction site, true live bid premiums, and offshore claim are deterministic',()=>{
 for(let cycle=0;cycle<60;cycle++){
  const offer={cycle,closesAt:68},site=auctionSite(offer),at=marine(site.approach,site.heading);
  assert.deepEqual(site,auctionSite({seed:cycle}));
  assert.ok(clearWater(site.x,site.y,250));
  assert.ok(clearWater(site.approach.x,site.approach.y,120));
  assert.ok(auction.eligible(at,offer));
  assert.equal(auction.eligible({...at,cargo:0},offer),false);
  assert.equal(auction.eligible({...at,cargo:0,salmon:17},offer),true);
  assert.equal(auction.eligible({...at,...QUAY},offer),false);
  assert.equal(auction.eligible({...at,hour:68},offer),false);
  assert.equal(auction.eligible({...at,tow:{}},offer),false);
 }
 const bids=auctionBids({closesAt:68});
 assert.deepEqual(bids.map(b=>b.multiplier),[1.15,1.30,1.50]);
 assert.deepEqual(bids.map(b=>b.closesAt),[68,62,56]);
});
test('auction needs a slow aligned arrival and eases alongside before one sale',()=>{
 const m={...active(auction,'auction'),closesAt:60};
 const site=auctionSite(m),s=marine(site.approach,site.heading),ctx=mock();
 assert.equal(auction.start(s,m),true);assert.equal(m.deadline,60);
 assert.deepEqual(m.bids,auctionBids({closesAt:60}));
 Object.assign(s,m.target,{heading:site.heading+Math.PI});
 assert.equal(auction.act(s,m,ctx,'auction-moor'),false);
 s.heading=site.heading;s.speed=1;
 assert.equal(auction.act(s,m,ctx,'auction-moor'),false);
 s.speed=0;
 const start={x:s.x,y:s.y};
 assert.equal(auction.act(s,m,ctx,'auction-moor'),true);
 assert.equal(offshoreLocksHelm(m),true);
 assert.deepEqual({x:s.x,y:s.y},start);
 assert.equal(auction.act(s,m,ctx,'express'),false);
 tic(s,m,ctx,auction,1);
 assert.ok(distance(s,start)>.01&&distance(s,start)<1);
 assert.equal(auction.read(m).phase,'auction-mooring');
 tic(s,m,ctx,auction,30);
 assert.equal(m.phase,'auction-ready');
 assert.ok(distance(s,site)>site.beam/2);
 assert.equal(auction.act(s,m,ctx,'express'),true);
 assert.equal(auction.act(s,m,ctx,'express'),false);
 assert.deepEqual(auction.read(m).sale,{kg:100,net:95000});
 assert.deepEqual(ctx.sales,[1.50]);
 tic(s,m,ctx,auction,30);
 assert.equal(ctx.completed,1);
 assert.equal(ctx.failed,0);
});
test('auction expires preferred bids and casts off without silently removing catch',()=>{
 const m={...active(auction,'auction'),closesAt:38};
 const site=auctionSite(m),s=marine(site.approach,site.heading),ctx=mock();
 auction.start(s,m);Object.assign(s,m.target,{hour:27});
 auction.act(s,m,ctx,'auction-moor');tic(s,m,ctx,auction,20);
 assert.ok(m.actions.every(a=>a.id!=='express'));
 assert.equal(auction.act(s,m,ctx,'express'),false);
 assert.equal(auction.act(s,m,ctx,'leave-auction'),true);
 tic(s,m,ctx,auction,30);
 assert.deepEqual(ctx.sales,[]);
 assert.equal(ctx.failed,1);
 assert.equal(s.cargo,100);
});
function search(seed=12){
 const m=active(recorder,'black-box',seed),s=marine({x:0,y:0},0),ctx=mock();
 recorder.start(s,m);
 assert.equal(m.target.approximate,true);
 assert.deepEqual(m.markers,[]);
 Object.assign(s,m.target);tic(s,m,ctx,recorder,1);
 assert.equal(m.markers.length,4);
 assert.ok(m.markers.every(p=>clearWater(p.x,p.y,95)&&!p.report));
 return {m,s,ctx};
}
function scanAll({m,s,ctx}){
 m.markers.slice().forEach(p=>{
  Object.assign(s,p);
  assert.equal(recorder.act(s,m,ctx,`scan-${p.id}`),true);
  assert.equal(recorder.act(s,m,ctx,`scan-${p.id}`),false);
 });
 assert.equal(m.markers.filter(p=>p.report.includes('paired pulse')).length,1);
 return m.markers.find(p=>p.report.includes('paired pulse'));
}
test('Black Box Run presents clues but withholds exact answer until investigated',()=>{
 for(let seed=0;seed<30;seed++){
  const w=search(seed),{m}=w;
  const correct=scanAll(w);
  assert.ok(correct.scanned);
  assert.deepEqual(recorder.read(m).scans,[0,1,2,3]);
  assert.ok(!Object.hasOwn(m,'right'));
 }
});
test('only one real timed lift; correct recorder must be delivered at Dutch Harbor',()=>{
 const w=search(),{s,m,ctx}=w;
 const correct=scanAll(w);
 Object.assign(s,correct);
 assert.equal(recorder.act(s,m,ctx,`recover-${correct.id}`),true);
 assert.equal(recorder.act(s,m,ctx,`recover-${correct.id}`),false);
 tic(s,m,ctx,recorder,10);
 assert.equal(m.phase,'recorder-lift');assert.equal(recorder.read(m).work,10);
 assert.equal(recorder.dock(s,m,'dutch',ctx),false);
 tic(s,m,ctx,recorder,18);
 assert.equal(m.phase,'recorder-return');
 assert.equal(recorder.dock(s,m,'oldharbor',ctx),false);
 assert.equal(recorder.dock(s,m,'dutch',ctx),true);
 assert.equal(ctx.completed,1);
});
test('wrong echo or moving away after commitment forfeits the cage',()=>{
 const w=search(),{m,s,ctx}=w;
 const correct=scanAll(w),wrong=m.markers.find(p=>p.id!==correct.id);
 Object.assign(s,wrong);
 assert.equal(recorder.act(s,m,ctx,`recover-${wrong.id}`),true);
 tic(s,m,ctx,recorder,28);
 assert.equal(ctx.failed,1);
 assert.equal(recorder.act(s,m,ctx,`recover-${correct.id}`),false);
 assert.equal(recorder.read({...m,phase:'recorder-return'}),null);
 const q=search(8),target=scanAll(q);
 Object.assign(q.s,target);
 recorder.act(q.s,q.m,q.ctx,`recover-${target.id}`);
 q.s.speed=2;
 tic(q.s,q.m,q.ctx,recorder,1);
 assert.equal(q.ctx.failed,1);
});
