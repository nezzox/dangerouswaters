import {test} from 'node:test';import assert from 'node:assert/strict';import {transitionWeather,renderSeaWeather} from '../weather-transition.mjs';import {directionalSpectrum,SWELL} from '../sea-spectrum.mjs';
const phase=(s,x,z,t)=>x*s.kx+z*s.kz-t*s.omega+s.phase;
test('changing live direction and period preserves local wave phase even after long play',()=>{const prior={wind:10,waves:2,rain:0,fog:0,front:0,windDirection:359,waveDirection:120,wavePeriod:6},target={...prior,wind:40,waves:6,rain:1,windDirection:1,waveDirection:200,wavePeriod:12};let previous=prior;const x=32000,z=-20000;for(let i=0;i<100;i++){const t=100000+i/60,next=transitionWeather(previous,target,1/60,t,x,z),old=directionalSpectrum(previous),changed=directionalSpectrum(next);for(let j=0;j<8;j++)assert(Math.abs(Math.sin(phase(old[j],x,z,t))-Math.sin(phase(changed[j],x,z,t)))<1e-9);assert(next.rain>=previous.rain&&next.rain<1);previous=next;}});
test('missing weather properties and fallback transitions never snap or introduce invalid values',()=>{const prior={wind:40,waves:6,rain:1,snow:1,front:1,fog:.7,windDirection:20,waveDirection:70,wavePeriod:12};const next=transitionWeather(prior,{wind:5,waves:1,rain:0,fog:0,front:0},.016,90000,8000,4000);assert(next.snow>.99);assert(next.wavePeriod>11.9);assert(next.wavePhases.every(Number.isFinite));assert(next.wind>39);});

test('visible swell adds 25 percent below 3 m and 75 percent from 3 m without changing the reported weather',async()=>{
 const {seaAmplitude}=await import('../sea-spectrum.mjs');
 for(const waves of [0,.5,2.99,3,3.01,4,9,10,20]){
  const reported={waves,wind:20,waveDirection:120,wavePeriod:9,wavePhases:[.1,.2,.3]};
  const visible=renderSeaWeather(reported);
  const scale=waves<3?1.25:1.75;
  assert.equal(visible.waves,waves*scale);
  assert.equal(reported.waves,waves);
  if(waves<=4)assert.deepEqual(directionalSpectrum(visible),directionalSpectrum(reported));
  assert(Math.abs(seaAmplitude(visible.waves)-scale*seaAmplitude(waves))<1e-12);
 }
});

test('a 9 m storm puts most wave energy into long swells with the new visual height budget',()=>{
 const storm=renderSeaWeather({waves:9,wavePeriod:7,windDirection:90,waveDirection:95});
 const spectrum=directionalSpectrum(storm),energy=spectrum.reduce((sum,s)=>sum+s.w*s.w,0);
 assert.ok(spectrum[0].w**2/energy>.86);
 assert.ok(2*Math.PI/spectrum[0].k>170);
 assert.ok(spectrum[2].k<SWELL[2].k*.65);
 assert.ok(Math.abs(energy-SWELL.reduce((sum,s)=>sum+s.w*s.w,0))<1e-12);
 assert.equal(storm.waves,15.75);
});

test('morphing into long storm swells does not reset the visible waves around the boat',()=>{
 const previous={waves:7,wavePeriod:9,windDirection:32,waveDirection:292},t=9460,x=30000,z=-70000;
 const next=transitionWeather(previous,{...previous,waves:9,wavePeriod:11},.15,t,x,z);
 const a=directionalSpectrum(renderSeaWeather(previous)),b=directionalSpectrum(renderSeaWeather(next));
 for(let i=0;i<a.length;i++)assert.ok(Math.abs(Math.sin(phase(a[i],x,z,t))-Math.sin(phase(b[i],x,z,t)))<1e-9);
});

test('crossing 3 m eases the visual boost without a sudden jump in the sea surface',()=>{
 const mild={waves:2.99},strong={waves:3};
 for(const [start,end] of [[mild,strong],[strong,mild]]){
  let weather=transitionWeather(start,end,0,0,0,0);
  const old=renderSeaWeather(start).waves,newHeight=renderSeaWeather(end).waves;
  assert.equal(renderSeaWeather(weather).waves,old);
  weather=transitionWeather(weather,end,.016,.016,0,0);
  assert.ok(Math.abs(renderSeaWeather(weather).waves-old)<.01);
  assert.ok(Math.abs(renderSeaWeather(weather).waves-newHeight)<Math.abs(old-newHeight));
  weather=transitionWeather(weather,end,100,100,0,0);
  assert.ok(Math.abs(renderSeaWeather(weather).waves-newHeight)<.001);
 }
});
