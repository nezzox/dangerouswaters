import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=process.env.DW_TEST_URL,relay=process.env.DW_TEST_RELAY,key=process.env.DW_RARECLOUD_STAGE_KEY;
assert(root&&relay&&key,'Use the isolated staging relay and test key');
const app=await chromium.launch({headless:true,args:['--disable-renderer-backgrounding']});
try {
 const a=await app.newPage(), b=await app.newPage(),errors=[];
 for(const p of [a,b]){
  p.on('pageerror',e=>errors.push(String(e)));
  await p.goto(new URL('/tests/rarecloud-webrtc.html',root).href);
 }
 const room=await a.evaluate(()=>crypto.randomUUID().slice(0,6).toUpperCase());
 function setup(p,host,localHour){
  return p.evaluate(async ({room,host,localHour,relay,key})=>{
   const [{createRareCloudMultiplayer},{createIceClock},{seaIceNear},{geoToWorld}]=await Promise.all([
    import('/multiplayer-rarecloud.mjs'),import('/sea-ice-contact.mjs'),import('/sea-ice.mjs'),import('/world.mjs')
   ]);
   const position=geoToWorld(-174,59.4);
   const s={...position,name:host?'Winter host':'Summer guest',playerToken:crypto.randomUUID().replaceAll('-',''),worldId:room,heading:1,hour:localHour,career:{fleet:[]},pots:[]};
   const m=createRareCloudMultiplayer(s=>({...s,boat:'nordvind',lights:true,landed:0,earned:0,fleet:[]}),{url:relay,key}),clock=createIceClock();
   const joined=await m.sync(s,host);
   const loop=setInterval(()=>m.tick(s,performance.now()),110);
   window.iceFixture={s,m,snapshot(){
    const hour=clock(room,m.marketHour,!host);
    return {hour,floes:seaIceNear({...position,hour:hour===null?NaN:hour??s.hour,radius:420})};
   },stableLocal:()=>seaIceNear({...position,hour:s.hour,radius:420}),close(){clearInterval(loop);m.reset();}};
   return joined;
  },{room,host,localHour,relay,key});
 }
 const snapshot=p=>p.evaluate(()=>window.iceFixture.snapshot());
 assert.equal(await setup(a,true,600),true);
 assert.equal(await setup(b,false,4320),true);
 await Promise.all([a,b].map(p=>p.waitForFunction(()=>window.iceFixture.m.marketHour===600&&window.iceFixture.m.peers.some(q=>q.transport==='p2p'),{},{timeout:13000})));
 const winter=await snapshot(a);
 assert.ok(winter.floes.length);
 assert.deepEqual(await snapshot(b),winter);
 assert.equal(await b.evaluate(()=>window.iceFixture.stableLocal().length),0);
 await a.evaluate(()=>{window.iceFixture.s.hour+=2;});
 await Promise.all([a,b].map(p=>p.waitForFunction(()=>window.iceFixture.m.marketHour===602)));
 assert.deepEqual(await snapshot(a),await snapshot(b));
 assert.notDeepEqual((await snapshot(a)).floes,winter.floes);
 await b.evaluate(()=>window.iceFixture.close());
 assert.equal(await setup(b,false,4500),true);
 await b.waitForFunction(()=>window.iceFixture.m.marketHour===602);
 assert.deepEqual(await snapshot(a),await snapshot(b));
 assert.deepEqual(errors,[]);
 console.log('RareCloud + WebRTC: equal positions and drift despite independent seasons, and after rejoin.');
}finally{await app.close();}
