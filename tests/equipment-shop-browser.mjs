import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {BERTH} from '../harbor.mjs';
import {createGame} from '../simulation.mjs';
import {seasonJSON} from '../saves.mjs';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=new URL(process.env.DW_TEST_URL||'http://127.0.0.1:8782/');
const {version}=JSON.parse(await readFile(new URL('../package.json',import.meta.url)));
const browser=await chromium.launch({args:['--enable-gpu','--use-gl=angle','--use-angle=gl','--ozone-platform=headless']});
try {
 const errors=[];
 async function pageFor({atSea=false,money=200_000_000,moored=true}={}){
  const page=await browser.newPage({viewport:{width:1366,height:840}});
  page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/https?:.*/,r=>new URL(r.request().url()).origin===root.origin?r.continue():
   r.fulfill({status:200,body:'{}',headers:{'Content-Type':'application/json','Access-Control-Allow-Origin':'*'}}));
  await page.routeWebSocket('**/*',ws=>ws.close());
  const state=createGame(),position=atSea?{x:-32000,y:-44000,heading:0}:moored?BERTH:{x:180,y:100,heading:0};
  Object.assign(state,position,{money,playerName:'Equipment Check',moored:atSea||!moored?null:{...BERTH}});
  state.career.nextIncident=1e9;state.career.firstBoatReward='claimed';
  await page.addInitScript(({saved,version})=>{
   if(localStorage.getItem('dw-equipment-test-init'))return;
   localStorage.setItem('dw-equipment-test-init','1');
   localStorage.setItem('dangerous-waters-v1',saved);
   localStorage.setItem('dangerous-waters-last-seen-release',version);
  },{saved:seasonJSON(state),version});
  await page.goto(root.href);await page.locator('#start').click();
  return page;
 }
 async function equipment(page){
  await page.locator('#shop-toggle').click();
  await page.getByRole('tab',{name:/^equipment$/i}).click();
 }
 const page=await pageFor();await equipment(page);
 const card=id=>page.locator(`[data-equipment-id="${id}"]`);
 const action=id=>card(id).getByRole('button');
 for(const id of ['standard','quickfill','deepbasket','fill-sensor','repellent'])await card(id).waitFor();
 if(await card('crawler').count()){
  assert.equal(await action('crawler').textContent(),'BUY & EQUIP · $100,000,000');
  assert(await action('crawler').isDisabled(),'crawler is listed but unavailable at the test balance');
 }
 assert.equal(await action('standard').textContent(),'EQUIPPED');
 assert(await action('standard').isDisabled());
 assert.match(await action('quickfill').textContent(),/^BUY & EQUIP · \$/);
 await action('quickfill').click();
 assert.equal(await action('quickfill').textContent(),'EQUIPPED');
 assert.equal(await action('standard').textContent(),'EQUIP');
 const paid=await page.locator('#career-balance').textContent();
 await action('standard').click();
 assert.equal(await action('standard').textContent(),'EQUIPPED');
 assert.equal(await page.locator('#career-balance').textContent(),paid,'owned pots equip for free');
 assert.match(await card('repellent').textContent(),/Canisters aboard: 0/);
 await action('repellent').click();await action('repellent').click();
 assert.match(await card('repellent').textContent(),/Canisters aboard: 2/);
 assert(await action('repellent').isEnabled());
 await action('fill-sensor').click();assert.equal(await action('fill-sensor').textContent(),'INSTALLED');
 assert(await action('fill-sensor').isDisabled());
 await page.locator('#shop-group').selectOption('Buoy Styles');
 const buoyCards=page.locator('[data-equipment-kind="buoy"]');
 assert.equal(await buoyCards.count(),21);
 assert.equal(await action('standard-buoy').textContent(),'EQUIPPED');
 assert(await action('standard-buoy').isDisabled());
 const paidBuoys=buoyCards.getByRole('button',{name:'BUY & EQUIP · $500,000',exact:true});
 assert.equal(await paidBuoys.count(),20);
 const firstBuoy=await buoyCards.filter({has:page.getByRole('button',{name:'BUY & EQUIP · $500,000',exact:true})}).first().getAttribute('data-equipment-id');
 await action(firstBuoy).click();assert.equal(await action(firstBuoy).textContent(),'EQUIPPED');
 assert.equal(await action('standard-buoy').textContent(),'EQUIP');
 assert.equal(await card(firstBuoy).getByRole('img',{name:'Buoy paint and lamp colors'}).locator('span').count(),2);
 const secondBuoy=await buoyCards.filter({has:page.getByRole('button',{name:'BUY & EQUIP · $500,000',exact:true})}).first().getAttribute('data-equipment-id');
 await action(secondBuoy).click();assert.equal(await action(secondBuoy).textContent(),'EQUIPPED');
 const buoyBalance=await page.locator('#career-balance').textContent();
 await action(firstBuoy).click();assert.equal(await action(firstBuoy).textContent(),'EQUIPPED');
 assert.equal(await page.locator('#career-balance').textContent(),buoyBalance,'owned buoy styles equip for free');
 await action('standard-buoy').click();assert.equal(await action('standard-buoy').textContent(),'EQUIPPED');
 assert.equal(await page.locator('#career-balance').textContent(),buoyBalance,'included buoy can be selected again at no cost');
 await page.locator('#shop-group').selectOption('');
 assert.equal(await action('standard').textContent(),'EQUIPPED','buoy style does not select a different pot');
 await page.locator('#shop-group').selectOption('Add-ons');
 for(const id of ['fill-sensor','heated-deck'])await card(id).waitFor();
 assert(await card('repellent').isHidden());
 assert(await card('deepbasket').isHidden());
 assert(await card('standard-buoy').isHidden());
 await page.locator('#shop-group').selectOption('');
 await page.locator('#shop-search').fill('deep basket');
 assert.equal(await page.locator('[data-equipment-id]').count(),1);
 await card('deepbasket').waitFor();await page.locator('#shop-search').fill('');
 await page.locator('#shop-language').selectOption('sv');
 await page.getByRole('tab',{name:/^utrustning$/i}).waitFor();
 assert.match(await card('repellent').textContent(),/Behållare ombord: 2/);
 assert.match(await card('fill-sensor').textContent(),/INSTALLERAD/);
 if(process.env.DW_SCREENSHOT)await page.locator('#career').screenshot({path:process.env.DW_SCREENSHOT});
 const low=await pageFor({money:1});await equipment(low);
 assert(await low.locator('[data-equipment-id="quickfill"] button').isDisabled());
 assert(await low.locator('[data-equipment-id="repellent"] button').isDisabled());
 const sea=await pageFor({atSea:true});await sea.locator('#fleet-toggle').click();
 assert(await sea.locator('[data-shop-tab="equipment"]').isHidden());
 assert.deepEqual(errors,[]);
 console.log('Equipment shop Chromium: core equipment cards, buy/equip and free reselection, one-time sensor, restockable canisters, 20 paid cosmetic buoys, filters, EN/SV, affordability, harbor visibility.');
}finally{await browser.close();}
