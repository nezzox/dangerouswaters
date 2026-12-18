import test from 'node:test';
import assert from 'node:assert/strict';
import {stPaulGrade,outsideTerrainTile,ST_PAUL_EAST_SCALE} from '../st-paul-grade.mjs';
test('the terrain clips around a precise harbor tile while preserving the original seam heights',()=>{
 const tile={left:0,right:10,top:0,bottom:10};
 const t=[[-20,-20,-20],[50,50,-20],[-20,-20,50]];
 const area=([a,b,c])=>Math.abs((b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]))*.5;
 const cut=outsideTerrainTile(t,tile);
 assert.ok(Math.abs(cut.reduce((n,x)=>n+area(x),0)-(area(t)-100))<1e-8);
 for(const tri of cut)for(const p of tri){assert.ok(p[0]<=0||p[0]>=10||p[2]<=0||p[2]>=10);assert.equal(p[0],p[1]);}
 assert.deepEqual(outsideTerrainTile([[3,2,3],[6,2,3],[4,2,6]],tile),[]);
});
test('St Paul ground grade meets the surveyed dock and rises gently in the town',()=>{
 assert.equal(stPaulGrade(0,0),4.2);assert.ok(ST_PAUL_EAST_SCALE>1.08&&ST_PAUL_EAST_SCALE<1.10);
 assert.ok(stPaulGrade(200,460)>8&&stPaulGrade(200,460)<10);
 assert.equal(stPaulGrade(1e4,1e4),22);
});
