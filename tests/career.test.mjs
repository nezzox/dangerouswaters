import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SKILLS,PARTS,BOATS,SHOP_BOATS,boatById} from '../catalog.mjs';
import {ensureCareer,buyItem,vesselStats,takeLoan,settleLanding,buyBoat,tradeValue,commissionFleetVessel} from '../career.mjs';
import {createGame} from '../simulation.mjs';
test('catalogs contain 104 skills including intelligent automation and full retrieval, 105 parts and 234 boats',()=>{for(const items of [SKILLS,PARTS,BOATS]){const count=items===SKILLS?104:items===BOATS?234:105;assert.equal(items.length,count);assert.equal(new Set(items.map(x=>x.id)).size,count);assert(items.every(x=>x.price>0&&x.description));}assert(BOATS.some(x=>x.salmon&&x.hauler==='both'));assert(BOATS.some(x=>x.deckSign===-1&&x.hauler==='starboard'));assert.deepEqual(BOATS.filter(x=>x.hauler==='stern').map(x=>x.hullStyle),['longwake']);});
test('purchases require harbor, funds and prior rank; upgrades affect stats',()=>{const s=createGame();ensureCareer(s);s.money=1e7;const item=SKILLS.find(x=>x.key==='work'&&x.rank===1),next=SKILLS.find(x=>x.key==='work'&&x.rank===2);assert(!buyItem(s,'skills',next.id).ok);const before=vesselStats(s);assert(buyItem(s,'skills',item.id).ok);assert(vesselStats(s).work>before.work);assert(!buyItem(s,'skills',item.id).ok);s.x=1000;assert(!buyItem(s,'parts',PARTS[0].id).ok);});
test('loans preserve accounting and automatically repay only from receipts',()=>{const s=createGame();ensureCareer(s);s.money=-500;assert(takeLoan(s,10000).ok);assert.equal(s.money,9500);assert.equal(s.career.debt,11000);const receipt=settleLanding(s,10000);assert.equal(receipt.repaid,1500);assert.equal(s.career.debt,9500);assert.equal(s.money,18000);assert(!takeLoan(s,Infinity).ok);});
test('boat purchase requires explicit disposal and transfers old hull equipment to hired captain',()=>{const s=createGame();ensureCareer(s);s.money=1e8;buyItem(s,'parts',PARTS[0].id);const parts={...s.career.parts};assert(!buyBoat(s,BOATS[0].id,'invalid').ok);assert(buyBoat(s,BOATS.find(b=>b.salmon).id,'captain').ok);assert.equal(s.career.fleet.length,1);assert.deepEqual(s.career.fleet[0].parts,parts);assert.deepEqual(s.career.parts,{});assert(vesselStats(s).salmon);});
test('additive migration survives JSON roundtrip and sanitizes invalid career values',()=>{const s=createGame();s.career={debt:NaN,skills:{work:999,unknown:20},parts:{},fleet:[]};ensureCareer(s);assert.equal(s.career.debt,0);assert.equal(s.career.skills.work,5);assert(!('unknown' in s.career.skills));assert.deepEqual(ensureCareer(JSON.parse(JSON.stringify(s))).career,s.career);});
test('all skills and parts can be bought in sequence and every upgrade changes a gameplay capability',()=>{for(const [category,items] of [['skills',SKILLS],['parts',PARTS]]){const s=createGame();s.money=1e10;buyBoat(s,BOATS.find(b=>b.salmon).id,'sell');s.moored={x:s.x,y:s.y,heading:s.heading};if(category==='skills')assert(buyItem(s,'parts','part-sonar-1').ok);for(const item of items){const before=vesselStats(s),balance=s.money;assert(buyItem(s,category,item.id).ok,item.id);assert.equal(balance-s.money,item.price);if(!['autoDeploy','autoHaul'].includes(item.key))assert.notDeepEqual(vesselStats(s),before,item.id);}}});
test('high speed pot skill unlocks the seven knot limit',async()=>{const {potSpeedLimit}=await import('../simulation.mjs');const s=createGame();assert.equal(potSpeedLimit(s),5);s.money=20000;assert(buyItem(s,'skills','skill-highSpeedHaul-1').ok);assert.equal(s.money,0);assert.equal(potSpeedLimit(s),7);});

test('all four new families have ten distinct sizes and survive purchase and save',async()=>{
 const {restoreSeason,seasonJSON}=await import('../saves.mjs');
 for(const [index,style] of ['catamaran','barge','island','landing'].entries()){
  const family=BOATS.filter(b=>b.hullStyle===style);assert.equal(family.length,10,style);
  for(const [i,b] of family.entries()){
   assert.equal(b.id,`boat-${14+index}-${i+1}`);
   assert.equal(b.bowDock,style==='landing');
   assert(b.beam>11&&b.length>b.beam*2);
   if(i)assert(b.length>family[i-1].length&&b.price>family[i-1].price);
   const s=createGame();s.money=1e9;
   assert(buyBoat(s,b.id,'dispatch').ok);
   assert.equal(restoreSeason(JSON.parse(seasonJSON(s))).career.fleet.at(-1)?.boat,b.id);
  }
 }
});
test('a trade-in pays the surplus, confirms it in the receipt and saves the credited balance',async()=>{
 const {restoreSeason,seasonJSON}=await import('../saves.mjs');
 const s=createGame(),old=BOATS.find(b=>b.id==='boat-3-5'),next=BOATS[0],part=PARTS.find(p=>p.id==='part-sonar-1');
 s.career.boat=old.id;s.career.parts.sonar=1;s.money=1234;
 const refund=Math.round((old.price+part.price)*.65)-next.price;
 assert(refund>0);assert.equal(tradeValue(s)-next.price,refund);
 const r=buyBoat(s,next.id,'sell');
 assert(r.ok);assert.equal(s.money,1234+refund);assert.equal(restoreSeason(JSON.parse(seasonJSON(s))).money,s.money);
 assert(r.message.includes('Trade-in credit added: '+refund.toLocaleString('en-US')+' kr.'));
});
test('a cheaper hull can still cost money if its price is above the 65% trade-in allowance',()=>{
 const s=createGame(),next=BOATS[0],old=BOATS.find(b=>b.price>next.price&&b.price*.65<next.price);
 s.career.boat=old.id;
 const due=next.price-Math.round(boatById(old.id).price*.65);
 s.money=due-1;assert(!buyBoat(s,next.id,'sell').ok);assert.equal(s.money,due-1);
 s.money=due;const r=buyBoat(s,next.id,'sell');assert(r.ok);assert.equal(s.money,0);assert(!r.message.includes('Trade-in credit'));
});

test('retired offshore models cannot be purchased but remain in existing saves',async()=>{
 const {restoreSeason,seasonJSON}=await import('../saves.mjs');
 const retired=BOATS.filter(b=>['stormbreaker','harborhand'].includes(b.hullStyle));
 assert.equal(retired.length,20);
 assert.equal(SHOP_BOATS.length,BOATS.length-retired.length);
 for(const boat of retired){
  assert(!SHOP_BOATS.includes(boat));
  assert.equal(boatById(boat.id),boat);
  const s=createGame();s.money=1e9;
  for(const mode of ['sell','keep','captain','dispatch']){
   const balance=s.money;
   assert(!buyBoat(s,boat.id,mode).ok);
   assert.equal(s.money,balance);
   assert.equal(s.career.fleet.length,0);
   assert.equal(s.career.storedBoats.length,0);
   assert.equal(s.career.boat,'nordvind');
  }
  const vessel={boat:boat.id,deck:boat.pots,capacity:boat.capacity,fuel:boat.tank,hull:100,parts:{lights:1}};
  s.career.boat=boat.id;Object.assign(s,{capacity:boat.capacity,deck:boat.pots,fuel:boat.tank});
  commissionFleetVessel(s,vessel);
  s.career.storedBoats.push({...vessel,id:'stored-qa'});
  const loaded=restoreSeason(JSON.parse(seasonJSON(s)));
  assert(loaded,boat.name+' save must load');
  assert.equal(vesselStats(loaded).id,boat.id);
  for(const item of [loaded.career.fleet[0],loaded.career.storedBoats[0]]){
   assert.equal(item.boat,boat.id);
   assert.equal(item.parts.lights,1);
  }
 }
 const invalid=createGame();invalid.capacity=0;
 assert.equal(restoreSeason(JSON.parse(seasonJSON(invalid))),null);
 const available=createGame();available.money=1e9;
 assert(buyBoat(available,SHOP_BOATS[0].id,'dispatch').ok);
});
test('Nightglass displays and charges its new 14.85 million dollar list price',async()=>{
 const {formatMoney}=await import('../i18n.mjs');
 const nightglass=boatById('boat-25-1'),s=createGame();
 assert.equal(formatMoney(nightglass.price,'en'),'$14,850,000');
 s.money=148499999;
 assert(!buyBoat(s,nightglass.id,'keep').ok);
 assert.equal(s.money,148499999);
 s.money=148500000;
 assert(buyBoat(s,nightglass.id,'keep').ok);
 assert.equal(s.money,0);
 assert.equal(s.career.boat,nightglass.id);
});
