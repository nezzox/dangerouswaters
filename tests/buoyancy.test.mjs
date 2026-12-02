import {test} from 'node:test';import assert from 'node:assert/strict';import {createBuoyancy,stepBuoyancy} from '../buoyancy.mjs';import {createFenderMotion,stepFenderMotion,ropePoints} from '../fenders.mjs';import {seaField,seaHeight} from '../sea-spectrum.mjs';
test('vessel responds with inertia, settles without runaway motion and freezes on pause',()=>{const b=createBuoyancy(),target={height:1,pitch:.2,roll:-.3};stepBuoyancy(b,target,.05);assert(b.height>0&&b.height<.1);for(let i=0;i<400;i++)stepBuoyancy(b,target,.05);assert(Math.abs(b.height-1)<.001);assert(Math.abs(b.pitch-.2)<.001);const before=JSON.stringify(b);stepBuoyancy(b,{height:-1,pitch:0,roll:0},0);assert.equal(JSON.stringify(b),before);});
test('suspended fenders carry momentum, damp and remain within contact limits; rope has free curvature',()=>{const bodies=createFenderMotion();bodies[0].vs=1;stepFenderMotion(bodies,.05,0,0,0,0);assert(bodies[0].swing>0);for(let i=0;i<600;i++)stepFenderMotion(bodies,.05,0,0,0,0);assert(Math.abs(bodies[0].swing)<.002);const a=[0,3,0],b=[.1,2,.6],rope=ropePoints(a,b,1,0);assert.deepEqual(rope[0],a);assert(Math.hypot(...rope.at(-1).map((x,i)=>x-b[i]))<1e-9);assert(rope[6][1]<2.5);});
test('compressed swell has finite, consistent geometric slopes',()=>{for(const waves of [.5,2.5,5.5])for(let t=0;t<10;t+=.7){const x=30+t*4,z=-12+t*2,f=seaField(x,z,t,waves),e=.005,sx=(seaHeight(x+e,z,t,waves)-seaHeight(x-e,z,t,waves))/(2*e);assert(Number.isFinite(f.compression));assert(Math.abs(f.slopeX-sx)<.035);}});
test('long vessels average out short crests and carry more heave inertia than a small hull',async()=>{
 const {hullWaveTarget}=await import('../buoyancy.mjs');
 const wave=(x,z)=>Math.cos(x*.17)+z*.018,heading=0,from={x:0,y:0,heading};
 const small={length:24,beam:7.6,roll:1},large={length:64,beam:14,roll:.7};
 assert(hullWaveTarget(from,small,wave).height>hullWaveTarget(from,large,wave).height+.25);
 const a=createBuoyancy(),b=createBuoyancy(),target={height:3,pitch:.1,roll:.1};
 stepBuoyancy(a,target,.18,small);stepBuoyancy(b,target,.18,large);
 assert(a.height>b.height*1.35);
 for(let i=0;i<500;i++)stepBuoyancy(b,target,.032,large);
 assert(Math.abs(b.height-3)<.001);
});
