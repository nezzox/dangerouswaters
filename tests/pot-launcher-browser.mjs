import {readFile} from 'node:fs/promises';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
import assert from 'node:assert/strict';
import {createGame} from '../simulation.mjs';
import {BOATS} from '../catalog.mjs';
import {BERTH} from '../harbor.mjs';
const DW_TEST_URL=process.env.DW_TEST_URL||'http://127.0.0.1:8782/';
const {version}=JSON.parse(await readFile(new URL('../package.json',import.meta.url)));
const app=await chromium.launch({headless:true,args:['--disable-renderer-backgrounding','--disable-webgl']});
const errors=[];
try {
 for(const [boat,can,dual=false] of [['nordvind',true],['boat-26-1',false],['boat-23-1',true],['boat-3-1',true],['boat-3-1',false,true]]){
  const ctx=await app.newContext({viewport:{width:1480,height:940}});
  const s=createGame(),design=BOATS.find(b=>b.id===boat);
  Object.assign(s,BERTH,{money:200000000,playerName:'Launcher QA',moored:{...BERTH},fuel:500,hour:3,deck:design?.pots||8,capacity:design?.capacity||900});
  s.career.boat=boat;s.dualDeckCrane=dual;
  await ctx.addInitScript(({s,version})=>{
   if(!localStorage.getItem('dw-test-seeded')){
    localStorage.setItem('dw-test-seeded','true');
    localStorage.setItem('dangerous-waters-v1',JSON.stringify(s));localStorage.setItem('dangerous-waters-last-seen-release',version);
   }
  },{s,version});
  await ctx.route('**/*',route=>route.request().url().startsWith(DW_TEST_URL)?route.continue():route.abort());
  const page=await ctx.newPage();page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(String(e)));
  const click=q=>page.locator(q).evaluate(x=>x.click());
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('dangerous-waters-v1')));
  await page.goto(DW_TEST_URL,{waitUntil:'domcontentloaded'});
  await click('#start');await click('#shop-toggle');await click('[data-shop-tab="equipment"]');
  const card=page.locator('[data-equipment-id="pot-launcher"]'),button=card.locator('button');
  assert.match(await card.textContent(),can?/5,000,000/:dual?/Dual Deck Crane occupies/i:/will not fit/i);
  assert.equal(await button.isDisabled(),!can);
  if(can){
   await button.evaluate(x=>x.click());
   let state=await saved();
   assert(state.potLauncher.mounted);assert.equal(state.potLauncher.stored,3);assert.equal(state.deck,s.deck-3);assert.equal(state.money,150000000);
   assert.match(await card.textContent(),/3 POT SLOTS RESERVED/);
   await button.evaluate(x=>x.click());
   state=await saved();assert.equal(state.potLauncher.mounted,false);assert.equal(state.deck,s.deck);assert.equal(state.money,150000000);
   await button.evaluate(x=>x.click());
   state=await saved();assert(state.potLauncher.mounted);assert.equal(state.money,150000000);
   if(boat==='boat-3-1'){
    const other=page.locator('[data-equipment-id="dual-deck-crane"]');
    assert.match(await other.textContent(),/Remove the Pot Launcher/i);
    assert(await other.getByRole('button').isDisabled());
   }
  }
  await ctx.close();
 }
 assert.deepEqual(errors,[]);
 console.log('Pot Launcher: actual shop buy/remove/free refit, paid stock, Longwake gate, and mutual exclusion in both directions.');
}finally{await app.close();}
