const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
import assert from 'node:assert/strict';
import {createGame} from '../simulation.mjs';
import {geoToWorld} from '../world.mjs';
import {seaIceNear} from '../sea-ice.mjs';
const root=new URL(process.env.DW_TEST_URL||'http://127.0.0.1:18837/'),baseline=seaIceNear({...geoToWorld(-174,59.4),hour:612,radius:420})[0];
const opts={viewport:{width:1480,height:940}};
const {version}=JSON.parse(await (await import('node:fs/promises')).readFile(new URL('../package.json',import.meta.url)));
const browser=await chromium.launch({args:['--enable-gpu','--use-gl=angle','--use-angle=gl','--ozone-platform=headless']});
const errors=[];
try {
 for(const [season,hour,go] of [['winter',612,true],['summer',12+24*180,false]]){
  const c=await browser.newContext(opts),p=await c.newPage();
  p.on('pageerror',e=>errors.push(String(e)));
  await p.route(/https?:.*/,r=>new URL(r.request().url()).origin===root.origin?
   (r.request().url().includes('version.json')?r.fulfill({json:{version}}):r.continue()):r.fulfill({status:200,body:'{}',headers:{'Content-Type':'application/json','Access-Control-Allow-Origin':'*'}}));
  await p.routeWebSocket('**/*',ws=>ws.close());
  const s=Object.assign(createGame(),{x:baseline.x-36,y:baseline.y,heading:0,playerName:'Ice Preview',hour,money:1e6});
  s.career.nextIncident=1e9;
  await p.addInitScript(({s,version})=>{
   localStorage.setItem('dangerous-waters-v1',JSON.stringify(s));
   localStorage.setItem('dangerous-waters-last-seen-release',version);
   localStorage.setItem('dangerous-waters-deck-camera','closed');
   const now=Math.floor(Date.now()/1000);
   localStorage.setItem('dangerous-waters-weather',JSON.stringify({x:s.x,y:s.y,data:{fetchedAt:Date.now(),geo:{lat:59.4,lon:-174},
    weather:[now-3600,now+21600].map(time=>({time,wind:12,windDirection:150,temperature:-6,precipitation:0,snowfall:0,cloud:35,visibility:35000})),
    marine:[now-3600,now,now+3600].map(time=>({time,waves:1.2,waveDirection:150,wavePeriod:7}))}}));
  },{s,version});
  await p.goto(root.href);
  await p.locator('#start').click();
  await p.waitForFunction(()=>document.querySelector('#renderer').title.includes('FPS'));
  assert.equal(await p.locator('#drift-ice').isVisible(),go,season);
  assert.match(await p.locator('#renderer').textContent(),/WEBGL/i);
  await p.waitForTimeout(1400);
  if(process.env.DW_SCREENSHOT_DIR)await p.locator('#scene').screenshot({path:process.env.DW_SCREENSHOT_DIR+'/DW137-'+season+'-ice.png',timeout:15000});
  if(go){
   await p.locator('#speed-target').fill('13');
   await p.waitForFunction(()=>document.querySelector('#toast').textContent.includes('Drift ice struck'),null,{timeout:35000});
   assert.match(await p.locator('#throttle').textContent(),/^0\.0/);
   console.log('Winter: reached from helm, visible warning, impact stopped the boat.');
   await p.setViewportSize({width:1024,height:740});
   assert.equal(await p.locator('#drift-ice').isVisible(),true);
  }
  console.log(season,(await p.locator('#renderer').textContent()).trim(),(await p.locator('#drift-ice').isVisible())?'warning visible':'no warning');
  await c.close();
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
