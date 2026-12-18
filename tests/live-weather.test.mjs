import {test} from 'node:test';import assert from 'node:assert/strict';
import {decodeWeather,weatherSample,createLiveWeather} from '../live-weather.mjs';import {createGame,conditions} from '../simulation.mjs';
const now=1795093200000,t=now/1000;
const air={hourly_units:{wind_speed_10m:'kn'},hourly:{time:[t,t+3600,t+7200,t+10800,t+14400,t+18000,t+21600],wind_speed_10m:[10,20,20,20,20,20,20],wind_direction_10m:[359,1,1,1,1,1,1],temperature_2m:[-2,-1,0,0,0,0,0],precipitation:[1,1,0,0,0,0,0],snowfall:[1,1,0,0,0,0,0],cloud_cover:[80,90,90,90,90,90,90],visibility:[3000,4000,5000,5000,5000,5000,5000]}},sea={hourly:{time:air.hourly.time,wave_height:[2,3,3,3,3,3,3],wave_direction:[90,100,100,100,100,100,100],wave_period:[8,9,9,9,9,9,9]}};
test('live weather interpolates real UTC hours, compass wrap, waves, snow and visibility',()=>{const d=decodeWeather(air,sea,{lat:54,lon:-166},now),w=weatherSample(d,now+1800000);assert.equal(w.wind,15);assert(w.windDirection<1||w.windDirection>359);assert.equal(w.waves,2.5);assert(w.snow>0);assert.equal(w.rain,0);assert.equal(w.temperature,-1.5);assert.equal(w.visibilityKm,3.5);assert.equal(w.waveDirection,95);assert.equal(w.wavePeriod,8.5);});
test('invalid data is rejected; missing marine data is explicitly estimated',()=>{assert.throws(()=>decodeWeather({},sea,{lat:54,lon:-166},now));const d=decodeWeather(air,{}, {lat:54,lon:-166},now);assert.equal(weatherSample(d,now).marineEstimated,true);assert.equal(weatherSample(d,now+9*3600000),null);});
test('fetching is throttled in real time and simulation acceleration cannot change weather',async()=>{let time=now,calls=0;const c=createLiveWeather({now:()=>time,fetchImpl:async u=>{calls++;return {ok:true,json:async()=>u.includes('marine-api')?sea:air};}}),s=createGame();await c.update(s);assert.equal(calls,2);const w=conditions(s);s.hour+=1000;await c.update(s);assert.equal(calls,2);assert.equal(conditions(s).wind,w.wind);time+=11*60000;await c.update(s);assert.equal(calls,4);});
test('network errors retain recent cache but old cache and distant locations fall back',async()=>{let time=now,fail=false;const c=createLiveWeather({now:()=>time,fetchImpl:async u=>{if(fail)throw Error('offline');return {ok:true,json:async()=>u.includes('marine-api')?sea:air};}}),s=createGame();await c.update(s);assert(s.realWeather);fail=true;time+=11*60000;await c.update(s);assert.equal(s.realWeather.status,'cached');time+=3*3600000;await c.update(s);assert.equal(s.realWeather,null);s.x+=200000;await c.update(s);assert.equal(s.realWeather,null);});

test('live weather is never trusted from a season save',async()=>{const {restoreSeason,seasonJSON}=await import('../saves.mjs');const s=createGame();s.realWeather={value:{wind:99,waves:10,rain:0,fog:0,front:1}};const raw=JSON.parse(seasonJSON(s));assert.equal(raw.realWeather,null);raw.realWeather=s.realWeather;assert.equal(restoreSeason(raw).realWeather,null);});
test('malformed browser cache cannot break the weather loop',async()=>{const s=createGame(),c=createLiveWeather({now:()=>now,storage:{getItem:()=>JSON.stringify({x:s.x,y:s.y,data:{fetchedAt:now,weather:[null,{time:t}],marine:[],geo:{lat:54,lon:-166}}})},fetchImpl:async()=>{throw Error('offline');}});await c.update(s);assert.equal(s.realWeather,null);});

test('live weather never changes the game clock or controls day and night',async()=>{const s=createGame();s.hour=16;const c=createLiveWeather({now:()=>now,fetchImpl:async u=>({ok:true,json:async()=>u.includes('marine-api')?sea:air})});await c.update(s);assert.equal(s.hour,16);assert(!Object.hasOwn(conditions(s),'daylight'));});

test('actual vessel coordinates across Gulf ports feed air and sea forecasts and sea data gaps stay estimates',async()=>{
 const {geoToWorld}=await import('../world.mjs?v=0.18.132');
 const locations=[[57.19972,-153.30681],[56.8,-151.4],[59.18,-149.43],[60,-147.75],[59,-143.6],[57.3,-137.5]];
 for(const [lat,lon] of locations){
  const wanted=[];
  const ctl=createLiveWeather({now:()=>now,fetchImpl:async url=>{
   const u=new URL(url);wanted.push(u);
   return {ok:true,json:async()=>u.hostname.startsWith('marine')?sea:air};
  }});
  const boat={...createGame(),...geoToWorld(lon,lat)};
  await ctl.update(boat);
  assert.equal(wanted.length,2);
  assert.ok(wanted.every(u=>Math.abs(Number(u.searchParams.get('latitude'))-lat)<.006&&Math.abs(Number(u.searchParams.get('longitude'))-lon)<.006));
  assert.equal(boat.weatherStatus,'live');
  assert.equal(wanted.find(u=>u.hostname.startsWith('marine')).searchParams.get('cell_selection'),'sea');
 }
 const {weatherSample}=await import('../live-weather.mjs?v=0.18.132');
 const d=decodeWeather(air,sea,{lat:59,lon:-143.6},now);
 const existing=d.marine[0];
 d.marine=[{...existing,time:now/1000-7200},{...existing,time:now/1000+7200}];
 assert.equal(weatherSample(d,now).marineEstimated,true);
 d.marine.splice(1,0,{...existing,time:now/1000});
 assert.equal(weatherSample(d,now).marineEstimated,false);
});
