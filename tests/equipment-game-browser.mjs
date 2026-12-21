import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createGame} from '../simulation.mjs';
import {seasonJSON} from '../saves.mjs';
import {rivalPose} from '../rival.mjs';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=new URL(process.env.DW_TEST_URL||'http://127.0.0.1:8782/');
const {version}=JSON.parse(await readFile(new URL('../package.json',import.meta.url)));
const browser=await chromium.launch({args:['--enable-gpu','--use-gl=angle','--use-angle=gl','--ozone-platform=headless']});
try {
 const errors=[];
 async function pageFor(s){
  const page=await browser.newPage({viewport:{width:1366,height:840}});
  page.setDefaultTimeout(14000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/https?:.*/,r=>new URL(r.request().url()).origin===root.origin?r.continue():
   r.fulfill({status:200,body:'{}',headers:{'Content-Type':'application/json','Access-Control-Allow-Origin':'*'}}));
  await page.routeWebSocket('**/*',ws=>ws.close());
  s.career.nextIncident=1e9;s.career.firstBoatReward='claimed';
  await page.addInitScript(({saved,version})=>{
   localStorage.setItem('dangerous-waters-v1',saved);
   localStorage.setItem('dangerous-waters-last-seen-release',version);
   window.dwSensorReadings=[];
   const fill=CanvasRenderingContext2D.prototype.fillText;
   CanvasRenderingContext2D.prototype.fillText=function(text,...args){
    if(this.canvas.id==='world'&&/^\d+ \/ \d+ KG · \d+%$/.test(String(text))){
     window.dwSensorReadings.push(text);
     if(window.dwSensorReadings.length>20)window.dwSensorReadings.shift();
    }
    return fill.call(this,text,...args);
   };
  },{saved:seasonJSON(s),version});
  await page.goto(root.href);await page.locator('#start').click();
  return page;
 }
 const sonarState=Object.assign(createGame(),{x:-32000,y:-44000,heading:0,playerName:'Equipment Sea Check',hour:22,deck:6,
  pots:[{id:1,x:-31972,y:-44000,setAt:14,legacyAbundance:1,potModel:'quickfill',fillSensor:true,buoyStyle:'buoy-09'},
   {id:2,x:-32018,y:-43970,setAt:14,legacyAbundance:1,buoyStyle:'buoy-20'}]});
 const sonar=await pageFor(sonarState);
 await sonar.waitForFunction(()=>window.dwSensorReadings.some(s=>s.includes('/ 75 KG')));
 assert(!await sonar.evaluate(()=>window.dwSensorReadings.some(s=>s.includes('/ 90 KG'))));
 await sonar.waitForFunction(()=>document.querySelector('#renderer').textContent.includes('WEBGL2'));
 if(process.env.DW_EQUIPMENT_SCREENSHOT)await sonar.screenshot({path:process.env.DW_EQUIPMENT_SCREENSHOT});
 await sonar.close();

 let pot,h;
 for(h=5;h<200;h+=.5){
  const p=rivalPose(h).pots.find(p=>p.haulAt-h>2&&p.setAt<h-1);
  if(p){pot=p;break;}
 }
 assert(pot,'expected discoverable Volkov gear');
 const attack=await pageFor(Object.assign(createGame(),{x:pot.x,y:pot.y,heading:0,playerName:'Repellent Check',hour:h,equipment:{repellent:1}}));
 const deploy=attack.getByRole('button',{name:/DEPLOY REPELLENT/});await deploy.click();
 await attack.waitForFunction(()=>document.querySelector('#deploy-repellent').hidden);
 const save=await attack.evaluate(()=>JSON.parse(localStorage.getItem('dangerous-waters-v1')));
 assert.equal(save.equipment.repellent,0);
 assert(save.repellentRival.length>=1);
 assert(save.repellentRival[0].end-save.repellentRival[0].start<=8.00001);
 assert.deepEqual(errors,[]);
 console.log('WebGL 2: cosmetic buoys rendered and only equipped sensor displayed catch; actual Volkov pot action consumed one canister.');
}finally{await browser.close();}
