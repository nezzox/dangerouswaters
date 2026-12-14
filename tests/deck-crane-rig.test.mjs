import test from 'node:test';
import assert from 'node:assert/strict';
import {deckCraneRig} from '../deck-crane-rig.mjs';
import {boatById} from '../catalog.mjs';
import {cranePivotLocal,hasRotaryCrane,isDeepwell,workingCraneSide} from '../crane-style.mjs';
import {deckWorkPose} from '../deck-work.mjs';
import {isNightglass,isSplitBow} from '../vessel-profile.mjs';

const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
test('deck machining keeps the main boom rigid, telescope sleeves overlapping and the sheave above the unmodified load',()=>{
 for(const id of ['nordvind','boat-7-1','boat-13-10','boat-24-1','nightglass','skybridge']){
  const design=boatById(id),layout=design.hauler,side=workingCraneSide(layout),base=cranePivotLocal(design,side);
  const heavy=hasRotaryCrane(design),compact=isDeepwell(design)||isNightglass(design)||isSplitBow(design);
  for(const kind of ['deploy','haul']){
   const strokes=[];
   for(let i=0;i<89;i++){
    const pose=deckWorkPose({kind,layout,side,elapsed:i/10,duration:10},{deck:8,career:{boat:design.id}},design);
    if(!pose.craneActive)continue;
    const [x,y,z]=pose.position,tip=pose.craneTip??[x,Math.max(6.2,y+2),z];
    const g=deckCraneRig(base,tip,heavy,compact);
    assert.ok(Math.abs(distance(base,g.elbow)-g.primary)<1e-8);
    assert.ok(g.reach>=g.sleeve-1e-8);
    assert.ok(g.extensions.slice(1).every((p,k)=>distance(p,g.extensions[k])<=g.sleeve*.73+1e-8));
    assert.ok(distance(g.extensions.at(-1).map((v,k)=>v+g.axis[k]*g.sleeve),tip)<1e-8);
    assert.ok(g.rams.flat(2).every(Number.isFinite));
    strokes.push(g.reach);
   }
   assert.ok(Math.max(...strokes)-Math.min(...strokes)>.18,design.name+' changes reach without resizing main boom');
  }
 }
});
