import test from 'node:test';
import assert from 'node:assert/strict';
import {auctionHull,HIGHWATER_WORK_LIGHTS} from '../floating-auction-art.mjs';
import {points,faces,palette} from '../highwater-exchange-mesh.mjs';

function verts(mesh){
 const vertices=[];
 for(let at=0;at<mesh.length;at+=11)vertices.push(mesh.subarray(at,at+11));
 return vertices;
}
function bounds(vertices,axis){
 let low=Infinity,high=-Infinity;
 for(const p of vertices){low=Math.min(low,p[axis]);high=Math.max(high,p[axis]);}
 return [low,high];
}

test('the authored auction buyer fits the original 190m berth and clear 32m beam',()=>{
 const ship=verts(auctionHull(190,32,1));
 assert.equal(ship.length%3,0);
 assert.ok(ship.length>100_000,'the extracted asset contains the authored fittings and decks');
 assert.deepEqual(bounds(ship,0),[-95,95]);
 const midship=ship.filter(([x,y])=>Math.abs(x)<53&&y>=.55&&y<=1.21);
 assert.deepEqual(bounds(midship,2),[-16,16]);
 // The player can moor along this receiving edge, not under protruding steelwork.
 const clearance=ship.filter(([x,y,z])=>Math.abs(x)<49&&y>5.99&&z>14.83);
 assert.ok(clearance.length>0);
 assert.ok(clearance.every(([,y,z])=>y<=6.05&&z<=16));
 const fenders=ship.filter(([x,y,z])=>Math.abs(x)<49&&y<4.96&&z>16);
 assert.ok(fenders.length>100);
 assert.ok(bounds(fenders,2)[1]<16.34);
 assert.ok(HIGHWATER_WORK_LIGHTS.every(({x,y,z})=>Math.abs(x)<=35&&y>6&&z<0));
});

test('native format is bounded and keeps unit normals with mirrored legacy hull widths',()=>{
 assert.ok(points.length+faces.length<750_000);
 assert.ok(palette.length>=20&&palette.some(p=>p[4]>1));
 const main=verts(auctionHull(190,32,1)),opposite=verts(auctionHull(158,29,-1));
 assert.equal(main.length,opposite.length);
 assert.deepEqual(bounds(opposite,0),[-79,79]);
 for(let i=0;i<main.length;i+=113){
  const n=opposite[i];
  assert.ok(n.every(Number.isFinite));
  assert.ok(Math.abs(Math.hypot(n[3],n[4],n[5])-1)<.00001);
 }
 const first=main[0],r=opposite[0];
 assert.ok(Math.abs(first[0]*158/190-r[0])<.00001);
 assert.equal(first[1],r[1]);
 assert.ok(Math.abs(first[2]*-29/32-r[2])<.00001);
});
