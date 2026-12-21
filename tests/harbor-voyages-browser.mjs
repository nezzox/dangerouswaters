import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createGame} from '../simulation.mjs';
import {seasonJSON} from '../saves.mjs';
import {acceptVoyage,voyageListed,voyagePotSet} from '../harbor-voyages.mjs';
import {BERTH} from '../harbor.mjs';
import {auctionSite} from '../harbor-offshore-missions.mjs';
import {crabHotspot,groundsAt} from '../fishing-grounds.mjs';
import {depthAt} from '../simulation.mjs';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=new URL(process.env.DW_TEST_URL||'http://127.0.0.1:8782/');
const {version}=JSON.parse(await readFile(new URL('../package.json',import.meta.url)));
const browser=await chromium.launch({args:['--enable-gpu','--use-gl=angle','--use-angle=gl','--ozone-platform=headless']});
try {
 const errors=[];
 async function pageFor(s){
  const page=await browser.newPage({viewport:{width:1540,height:940}});
  page.setDefaultTimeout(16000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',e=>{if(e.type()==='error'&&/WebGL|Uncaught/.test(e.text()))errors.push(e.text());});
  await page.route(/https?:.*/,r=>new URL(r.request().url()).origin===root.origin?r.continue():
   r.fulfill({status:200,body:'{}',headers:{'Content-Type':'application/json','Access-Control-Allow-Origin':'*'}}));
  await page.routeWebSocket('**/*',ws=>ws.close());
  s.playerName='Voyage QA';s.career.nextIncident=1e9;s.career.firstBoatReward='claimed';
  await page.addInitScript(({saved,version})=>{
   localStorage.setItem('dangerous-waters-v1',saved);
   localStorage.setItem('dangerous-waters-last-seen-release',version);
   localStorage.setItem('dangerous-waters-deck-camera','closed');
  },{saved:seasonJSON(s),version});
  await page.goto(root.href);await page.locator('#start').click();
  await page.waitForFunction(()=>document.querySelector('#renderer').textContent.includes('WEBGL2'));
  return page;
 }
 const harbor=await pageFor(Object.assign(createGame(),BERTH,{moored:{...BERTH},hour:20}));
 await harbor.locator('#harbor-toggle').click();
 const board=harbor.locator('#rare-voyage-board');
 await board.getByText('Rare harbor voyage · Influencer Passenger').waitFor();
 await board.getByRole('button',{name:'Accept contract'}).click();
 const harborPanel=harbor.locator('#rare-voyage-panel');
 await harborPanel.getByRole('heading',{name:'Influencer Passenger'}).waitFor();
 await harbor.close();

 const dive=Object.assign(createGame(),{hour:307});
 assert((await acceptVoyage(dive,voyageListed(dive))).ok);
 const p=crabHotspot(groundsAt(dive.hour)[0],5,dive.hour);
 voyagePotSet(dive,{id:1,...p,setAt:dive.hour},{depthAt});
 assert(dive.harborVoyage.target);
 Object.assign(dive,dive.harborVoyage.target,{heading:0,desiredKnots:0});
 const dp=await pageFor(dive);
 await dp.locator('[data-voyage-action="anchor"]').click();
 await dp.waitForFunction(()=>document.querySelector('#speed-target').disabled);
 const canvas=await dp.locator('#scene').boundingBox();assert(canvas?.width>100);
 await dp.waitForTimeout(1200);
 if(process.env.DW_DIVE_SCREENSHOT)await dp.screenshot({path:process.env.DW_DIVE_SCREENSHOT});
 await dp.locator('[data-voyage-action="abort-dive"]').click();
 await dp.waitForFunction(()=>!document.querySelector('#speed-target').disabled);
 await dp.close();

 const site=auctionSite({cycle:2});
 const auction=Object.assign(createGame(),site.approach,{hour:process.env.DW_AUCTION_NIGHT ? 239 : 229,cargo:350,salmon:25,paused:false});
 assert((await acceptVoyage(auction,voyageListed(auction))).ok);
 Object.assign(auction,auction.harborVoyage.target,{heading:site.heading});
 const ap=await pageFor(auction);
 await ap.locator('[data-voyage-action="auction-moor"]').click();
 await ap.locator('[data-voyage-action="express"]').waitFor({timeout:42000});
 if(process.env.DW_AUCTION_SCREENSHOT)await ap.screenshot({path:process.env.DW_AUCTION_SCREENSHOT});
 await ap.locator('[data-voyage-action="express"]').click();
 const save=await ap.evaluate(()=>JSON.parse(localStorage.getItem('dangerous-waters-v1')));
 assert.equal(save.cargo+save.salmon,0);assert(save.harborVoyage.sale.net>0);
 assert.deepEqual(errors,[]);
 console.log('Live-entry Chromium: Dutch rare board claim, rendered dive jump/helm/recovery controls, and offshore auction moor and actual sale.');
}finally{await browser.close();}
