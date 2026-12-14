import test from 'node:test';
import assert from 'node:assert/strict';
import {surfaceWinter} from '../cold-visuals.mjs';

test('snow presentation uses observed snow and temperature, not rain or modified weather',()=>{
 const weather=Object.freeze({snow:.82,temperature:-7,rain:.6,wind:25,waves:4});
 assert.deepEqual(surfaceWinter(weather),[.82,-7]);
 assert.deepEqual(surfaceWinter({rain:1,temperature:4}),[0,4]);
 assert.deepEqual(surfaceWinter({temperature:-10}),[0,-10]);
 assert.deepEqual(surfaceWinter({snow:NaN,temperature:Infinity}),[0,6]);
 assert.deepEqual(surfaceWinter({snow:4,temperature:-200}),[1,-45]);
});

test('precipitation stays absent when dry and uses bounded, distinct rain and snow passes',async()=>{
 const {drawPrecipitation}=await import('../precipitation.mjs');
 const layer=()=>{
  const counts={fills:0,strokes:0,ellipses:0,lines:0,depth:0};
  const ctx={
   save(){counts.depth++;},restore(){counts.depth--;},
   beginPath(){},moveTo(){},
   createLinearGradient(){return {addColorStop(){}};},
   fillRect(){counts.fills++;},fill(){counts.fills++;},
   stroke(){counts.strokes++;},lineTo(){counts.lines++;},
   ellipse(...args){assert.ok(args.every(Number.isFinite));counts.ellipses++;}
  };
  return {ctx,counts};
 };
 const weather=Object.freeze({wind:28,windDirection:240,rain:0,snow:0});
 for(const [kind,mix] of Object.entries({dry:{},rain:{rain:1},snow:{snow:1}})){
  const {ctx,counts}=layer();
  drawPrecipitation(ctx,{...weather,...mix},30,1920,1080);
  assert.equal(counts.depth,0);
  if(kind==='dry')assert.deepEqual(counts,{fills:0,strokes:0,ellipses:0,lines:0,depth:0});
  if(kind==='rain'){assert.equal(counts.strokes,3);assert.ok(counts.lines>400&&counts.lines<1700);assert.equal(counts.ellipses,0);}
  if(kind==='snow'){assert.ok(counts.ellipses>400&&counts.ellipses<1300);assert.equal(counts.strokes,0);}
 }
});
