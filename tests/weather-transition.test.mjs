import {test} from 'node:test';import assert from 'node:assert/strict';import {transitionWeather} from '../weather-transition.mjs';import {directionalSpectrum} from '../sea-spectrum.mjs';
const phase=(s,x,z,t)=>x*s.kx+z*s.kz-t*s.omega+s.phase;
test('changing live direction and period preserves local wave phase even after long play',()=>{const prior={wind:10,waves:2,rain:0,fog:0,front:0,windDirection:359,waveDirection:120,wavePeriod:6},target={...prior,wind:40,waves:6,rain:1,windDirection:1,waveDirection:200,wavePeriod:12};let previous=prior;const x=32000,z=-20000;for(let i=0;i<100;i++){const t=100000+i/60,next=transitionWeather(previous,target,1/60,t,x,z),old=directionalSpectrum(previous),changed=directionalSpectrum(next);for(let j=0;j<8;j++)assert(Math.abs(Math.sin(phase(old[j],x,z,t))-Math.sin(phase(changed[j],x,z,t)))<1e-9);assert(next.rain>=previous.rain&&next.rain<1);previous=next;}});
test('missing weather properties and fallback transitions never snap or introduce invalid values',()=>{const prior={wind:40,waves:6,rain:1,snow:1,front:1,fog:.7,windDirection:20,waveDirection:70,wavePeriod:12};const next=transitionWeather(prior,{wind:5,waves:1,rain:0,fog:0,front:0},.016,90000,8000,4000);assert(next.snow>.99);assert(next.wavePeriod>11.9);assert(next.wavePhases.every(Number.isFinite));assert(next.wind>39);});

test('visible swell is 25 percent higher without changing the reported weather or wave timing',async()=>{
 const {renderSeaWeather}=await import('../weather-transition.mjs');
 const {seaAmplitude}=await import('../sea-spectrum.mjs');
 for(const waves of [0,.5,4,10,20]){
  const reported={waves,wind:20,waveDirection:120,wavePeriod:9,wavePhases:[.1,.2,.3]};
  const visible=renderSeaWeather(reported);
  assert.equal(visible.waves,waves*1.25);
  assert.equal(reported.waves,waves);
  assert.deepEqual(directionalSpectrum(visible),directionalSpectrum(reported));
  assert(Math.abs(seaAmplitude(visible.waves)-1.25*seaAmplitude(waves))<1e-12);
 }
});
