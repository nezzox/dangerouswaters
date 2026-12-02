import test from 'node:test';
import assert from 'node:assert/strict';
import {BOATS,STARTER} from '../catalog.mjs';
import {FISHING_HULL_STYLES,OFFSHORE_HULL_STYLES} from '../vessel-profile.mjs';
import {drawFishingPlan} from '../vessel-plan.mjs';

test('Canvas fallback can draw every new hull with full equipment and anchored lights',()=>{
 const ops=[];
 const matrix=(method,...args)=>{assert(args.every(Number.isFinite),method);ops.push([method,...args]);};
 const ctx={
  save(){},restore(){},beginPath(){},closePath(){},stroke(){},fill(){},
  arc(...args){matrix('arc',...args);},lineTo(...args){matrix('line',...args);},moveTo(...args){matrix('move',...args);},
  fillRect(...args){matrix('rect',...args);},strokeRect(...args){matrix('stroke',...args);},
  createRadialGradient(...args){matrix('gradient',...args);return {addColorStop(){}};}
 };
 assert.equal(drawFishingPlan(ctx,STARTER),false);
 const patterns=new Set();
 for(const b of BOATS.filter(b=>b.hullStyle)){
  ops.length=0;
  assert.equal(drawFishingPlan(ctx,b,{deck:b.pots,lights:true,rank:5}),true,b.id);
  assert(ops.some(x=>x[0]==='gradient'),b.id);
  if(b.pots)assert(ops.some(x=>x[0]==='stroke')||b.hauler==='rotary',b.id);
  if(b.rank===1||['skybridge','nightglass','longwake','splitbow'].includes(b.hullStyle))patterns.add(JSON.stringify(ops.slice(0,12)));
 }
 assert.equal(patterns.size,FISHING_HULL_STYLES.length+OFFSHORE_HULL_STYLES.length);
});
