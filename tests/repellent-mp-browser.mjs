import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({headless:true,args:['--disable-renderer-backgrounding']});
const errors=[];
try{
 const [a,b]=await Promise.all([browser.newPage(),browser.newPage()]);
 for(const p of [a,b]){
  p.on('pageerror',e=>errors.push(String(e)));
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
  await p.goto(new URL('/tests/rarecloud-webrtc.html',process.env.DW_TEST_URL).href);
 }
 const room=await a.evaluate(()=>crypto.randomUUID().slice(0,6).toUpperCase());
 const setup=(p,host)=>p.evaluate(async({host,room,relay,key})=>{
  const [{createRareCloudMultiplayer},{deployRepellent},rival]=await Promise.all([import('/multiplayer-rarecloud.mjs'),import('/repellent.mjs'),import('/rival.mjs')]);
  const s={name:host?'Repellent sender':'Repellent receiver',worldId:room,playerToken:crypto.randomUUID().replaceAll('-',''),x:host?35:63,y:30,hour:21,heading:1,equipment:{repellent:1},
   pots:host?[]:[{id:1,x:50,y:20,setAt:3},{id:2,x:71,y:8,setAt:4,potModel:'deepbasket'},{id:3,x:290,y:8,setAt:4}],career:{fleet:[]}};
  const presence=s=>({...s,boat:'nordvind',lights:true,landed:0,earned:0,fleet:[],pots:s.pots});
  const m=createRareCloudMultiplayer(presence,{url:relay,key});
  const joined=await m.sync(s,host);
  const loop=setInterval(()=>m.tick(s,performance.now()),110);
  window.fixture={s,m,deployRepellent,rival,close(){clearInterval(loop);m.reset();}};
  return joined;
 },{host,room,relay:process.env.DW_TEST_RELAY,key:process.env.DW_RARECLOUD_STAGE_KEY});
 assert.equal(await setup(a,true),true);assert.equal(await setup(b,false),true);
 await Promise.all([a,b].map(p=>p.waitForFunction(()=>window.fixture.m.peers.some(q=>q.transport==='p2p'&&window.fixture.m.canRepel(q.id)),{},{timeout:13000})));
 const hit=await a.evaluate(()=>window.fixture.deployRepellent(window.fixture.s,{multiplayer:window.fixture.m}));
 assert.equal(hit.ok,true);assert.equal(hit.target.id,1);
 assert.equal(await a.evaluate(()=>window.fixture.s.equipment.repellent),0);
 assert.deepEqual(await b.evaluate(()=>window.fixture.s.pots.map(p=>p.repellent||null)),[[[21,29]],[[21,29]],null]);
 const refused=await a.evaluate(async()=>{window.fixture.s.equipment.repellent=1;return window.fixture.deployRepellent(window.fixture.s,{multiplayer:window.fixture.m});});
 assert.equal(refused.ok,false);assert.equal(await a.evaluate(()=>window.fixture.s.equipment.repellent),1);
 for(const p of [a,b])await p.evaluate(()=>{
  const {s,rival}=window.fixture,{trip}=rival.rivalTrip(0),time=trip.pots[40][0]+5;puzzle();
  function puzzle(){s.rivalVessel=rival.rivalPose(time);const pot=s.rivalVessel.pots.find(x=>x.id===41);s.x=pot.x;s.y=pot.y;}
 });
 await b.waitForFunction(()=>Math.abs(window.fixture.m.peers[0].x-window.fixture.s.x)<20,{},{timeout:10000});
 const rival=await a.evaluate(()=>window.fixture.deployRepellent(window.fixture.s,{multiplayer:window.fixture.m}));
 assert.equal(rival.ok,true);assert.equal(rival.target.kind,'rival');
 await b.waitForFunction(()=>window.fixture.s.repellentRival?.length>=1,{},{timeout:3500});
 assert.equal(await b.evaluate(()=>window.fixture.s.repellentRival[0].id),rival.target.id);
 await Promise.all([a,b].map(p=>p.evaluate(()=>window.fixture.close())));
 assert.deepEqual(errors,[]);
 console.log('RareCloud/WebRTC: compatible captains exchange opt-in equipment capability, nearest live pot and in-radius gear receive one window each, unsuccessful duplicate keeps item, and shared Volkov attack reaches both. No JS errors.');
}finally{await browser.close();}
