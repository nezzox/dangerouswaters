import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createGame,rescue} from '../simulation.mjs';
import {damageHull} from '../hull-casualty.mjs';
import {BERTH} from '../harbor.mjs';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=process.env.DW_TEST_URL||'http://127.0.0.1:18737/',output=process.env.DW_SCREENSHOTS;
const {version}=JSON.parse(await readFile(new URL('../package.json',import.meta.url)));
const app=await chromium.launch({headless:true,args:['--enable-gpu','--use-gl=angle','--use-angle=gl','--ozone-platform=headless']});
try {
 const context=await app.newContext({viewport:{width:1366,height:900}});
 const s=Object.assign(createGame(),{money:1000000,hour:14,playerName:'Dry Dock QA'});
 s.career.nextIncident=1e8;
 damageHull(s,100,-1);
 rescue(s);
 Object.assign(s,BERTH,{moored:{...BERTH},fuel:80});
 await context.addInitScript(({s,version})=>{
  if(sessionStorage.getItem('dw-test-seeded'))return;
  sessionStorage.setItem('dw-test-seeded','true');
  localStorage.setItem('dangerous-waters-v1',JSON.stringify(s));
  localStorage.setItem('dangerous-waters-last-seen-release',version);
 },{s,version});
 // Do not touch the production lobby or make any outside weather requests.
 await context.route('**/*',route=>route.request().url().startsWith(url)?route.continue():route.abort());
 await context.routeWebSocket('**/*',ws=>ws.close());
 const page=await context.newPage(),errors=[];
 page.on('pageerror',error=>{errors.push(String(error));console.error(error);});
 const click=q=>page.locator(q).evaluate(x=>x.click());
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('dangerous-waters-v1')));
 const start=async()=>{
  await page.waitForSelector('#welcome[open]');
  await click('#start');
  assert.match(await page.locator('#renderer').textContent(),/WEBGL/i);
 };
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await start();
 await click('#harbor-toggle');
 await click('[data-service=fuel]');
 await click('#harbor-close');
 let state=await saved();
 assert.equal(state.hull,35);assert.equal(state.hullCasualty,-1);assert(state.fuel>80);
 if(output){
  await mkdir(output,{recursive:true});
  await page.screenshot({path:output+'/towed.png'});
 }
 await page.reload({waitUntil:'domcontentloaded'});
 await start();
 await click('#harbor-toggle');
 await click('[data-service=hull]');
 await click('#harbor-close');
 state=await saved();
 assert.equal(state.hull,100);assert.equal(state.hullCasualty,undefined);
 if(output)await page.screenshot({path:output+'/repaired.png'});
 assert.deepEqual(errors,[]);
 console.log('Actual WebGL game: damaged after tow, refuel and reload; hull repair cleared the damage.');
}finally{await app.close();}
