const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createGame} from '../simulation.mjs';
import {vesselStats} from '../career.mjs';
import {BERTH} from '../harbor.mjs';
const DW_TEST_URL=process.env.DW_TEST_URL||'http://127.0.0.1:8957/';
const {version}=JSON.parse(await readFile(new URL('../package.json',import.meta.url)));
const small=process.env.DW_TEST_MOBILE==='1';
const app=await chromium.launch({headless:true,args:['--disable-renderer-backgrounding','--disable-webgl']});
const errors=[];
function fixture(boat){
 const s=createGame();s.career.boat=boat;
 const b=vesselStats(s);
 Object.assign(s,{playerName:'Dual Crane QA',money:200000000,hour:15,
  fuel:b.tank,deck:b.potCapacity,capacity:b.capacity});
 s.career.nextIncident=1e9;
 return s;
}
async function open(s){
 const ctx=await app.newContext({viewport:small?{width:393,height:852}:{width:1480,height:940}});
 await ctx.addInitScript(({saved,version})=>{
  if(localStorage.getItem('dw-test-seeded'))return;
  localStorage.setItem('dw-test-seeded','true');
  localStorage.setItem('dangerous-waters-v1',JSON.stringify(saved));
  localStorage.setItem('dangerous-waters-last-seen-release',version);
 },{saved:s,version});
 await ctx.route('**/*',route=>route.request().url().startsWith(DW_TEST_URL)?route.continue():route.abort());
 const page=await ctx.newPage();page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(String(e)));
 await page.goto(DW_TEST_URL,{waitUntil:'domcontentloaded'});
 await page.locator('#start').click();
 return {ctx,page};
}
const saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('dangerous-waters-v1')));
try{
 for(const [boat,can] of [['boat-3-1',true],['boat-26-1',false]]){
  const s=Object.assign(fixture(boat),BERTH,{moored:{...BERTH}});
  const {ctx,page}=await open(s);
  await page.locator('#shop-toggle').evaluate(el=>el.click());
  await page.locator('[data-shop-tab="equipment"]').click();
  const card=page.locator('[data-equipment-id="dual-deck-crane"]'),b=card.locator('button');
  assert.match(await card.textContent(),can?/15,000,000/:/conventional twin-hauler/i);
  assert.equal(await b.isDisabled(),!can);
  if(can){
   await b.click();
   assert.match(await card.textContent(),/INSTALLED/i);
   assert.equal((await saved(page)).money,50000000);
   assert.equal((await saved(page)).dualDeckCrane,true);
  }
  await ctx.close();
 }
 const s=Object.assign(fixture('boat-3-1'),{x:-32000,y:-44000,heading:0,dualDeckCrane:true,
  pots:[{id:1,x:-32000,y:-43968,setAt:7}]});
 s.deck--;
 const {ctx,page}=await open(s);
 await page.keyboard.press('Space');
 const second=page.locator('#dual-crane-set');
 await second.waitFor({state:'visible'});
 assert.match(await second.textContent(),/SET WITH SECOND CRANE/i);
 assert(!await second.isDisabled());
 await second.click();
 await page.waitForFunction(()=>document.querySelector('#dual-crane-set')?.textContent.includes('SETTING'));
 let active=await saved(page);
 assert.equal(active.deckJob.kind,'haul');assert.equal(active.secondaryDeckJob.kind,'deploy');
 assert.equal(active.deckJob.side,-active.secondaryDeckJob.side);assert.equal(active.deck,s.deck-1);
 await page.waitForFunction(()=>document.querySelector('#pots')?.textContent.trim()==='2');
 assert.match(await page.locator('#pot-action').textContent(),/HAULING/);
 await page.waitForFunction(()=>document.querySelector('#pots')?.textContent.trim()==='1'&&!document.querySelector('#pot-action')?.textContent.includes('HAULING'));
 assert.match(await page.locator('#deck').textContent(),new RegExp('^'+s.deck+' /'));
 await ctx.close();
 assert.deepEqual(errors,[]);
 console.log('Dual crane real entry point: shop fit and restricted hull, HUD button, parallel pot accounting, no JS errors.');
}finally{await app.close();}
