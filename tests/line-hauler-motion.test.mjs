import {test} from 'node:test';
import assert from 'node:assert/strict';
import {haulerMotion} from '../line-hauler.mjs';

test('patch visually sticks and jolts the active loaded winch without moving idle or failed gear',()=>{
 const sample=(stage,kind='haul')=>Array.from({length:160},(_,i)=>haulerMotion({kind,elapsed:i*.15,duration:24},stage));
 const patch=sample('patched'),healthy=sample('healthy');
 assert(patch.some(p=>p.rate>.01&&p.rate<.38));
 assert(patch.some(p=>p.rate>2&&p.jolt>.5));
 assert(!patch.some(p=>p.rate>5));
 assert(patch.some(p=>p.rate===0&&p.jolt===0));
 assert(healthy.every(p=>(p.rate===0||p.rate===5)&&p.jolt===0));
 assert(sample('patched','deploy').every(p=>p.rate===0&&p.jolt===0));
 assert(sample('failed').every(p=>p.rate===0&&p.jolt===0));
});
