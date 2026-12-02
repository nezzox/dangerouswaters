import {test} from 'node:test';import assert from 'node:assert/strict';import {directionalSpectrum,seaField,seaHeight,seaSettings,seaHeightGLSL} from '../sea-spectrum.mjs';
test('meteorological wind from north drives wind waves south; swell may come from east',()=>{const a=directionalSpectrum({windDirection:0,waveDirection:90,wavePeriod:8});assert(Math.abs(a[0].kx/a[0].k+1)<1e-8);assert(Math.abs(a[0].kz)<1e-8);const b=directionalSpectrum({windDirection:0,waveDirection:0});assert(Math.abs(b[0].kx)<1e-8);assert(b[0].kz>0);assert.notDeepEqual(a.slice(2),directionalSpectrum({windDirection:180,waveDirection:90}).slice(2));});
test('directional CPU slopes agree with geometric slopes and GLSL uses the same settings',()=>{for(const direction of [0,90,180,359]){const weather={windDirection:direction,waveDirection:direction,wavePeriod:10},x=47,z=-20,t=3,e=.005,f=seaField(x,z,t,4,weather),sx=(seaHeight(x+e,z,t,4,weather)-seaHeight(x-e,z,t,4,weather))/(2*e);assert(Math.abs(f.slopeX-sx)<.035);assert(seaSettings(weather).every(Number.isFinite));}assert(seaHeightGLSL.includes('uSea'));});
test('the 9 m storm is carried by two long swells; CPU and fragment lighting use the same normalized weights',()=>{
 const weather={stormSwell:1,wavePeriod:7,windDirection:90,waveDirection:90},s=directionalSpectrum(weather);
 assert.ok(2*Math.PI/s[0].k>=215);
 assert.ok(2*Math.PI/s[1].k>=205);
 const energy=s.reduce((sum,w)=>sum+w.w*w.w,0);
 assert.ok((s[0].w**2+s[1].w**2)/energy>.96);
 assert.match(seaHeightGLSL,/float weight=uSwellWeight\[i\];h\+=amplitude\*weight\*sn;g\+=amplitude\*weight\*kv\*cs/);
});
test('the fast height sample still tracks the exact surface in calm water and long storms',()=>{
 for(const stormSwell of [0,.5,1])for(let t=0;t<12;t++){
  const x=26000+t*7,z=-50000+t*11,weather={stormSwell,windDirection:38,wavePeriod:11,waveDirection:250,wavePhases:[.7,-.2,2]};
  assert.equal(seaHeight(x,z,t,15.75,weather),seaField(x,z,t,15.75,weather).height);
 }
});
