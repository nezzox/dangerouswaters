import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCrewParts} from '../geometry.mjs';

const parts=['torso','head','arm','forearm','thigh','shin'];
const bounds=(data,i)=>{const a=[];for(let j=i;j<data.length;j+=11)a.push(data[j]);return [Math.min(...a),Math.max(...a)];};
test('Blender crew respects animated joint origins and browser vertex budget',()=>{
 const asset=buildCrewParts();
 assert.deepEqual(Object.keys(asset),parts);
 let count=0;
 for(const mesh of Object.values(asset)){
  assert.ok(mesh instanceof Float32Array&&mesh.length>0&&mesh.length%33===0);
  assert.ok(mesh.every(Number.isFinite));
  count+=mesh.length/11;
 }
 assert.ok(count<14000);
 for(const role of [1,2])assert.ok(Object.values(buildCrewParts(role)).reduce((sum,mesh)=>sum+mesh.length/11,0)<14000);
 const [left,right]=bounds(asset.torso,2);assert.ok(left<-.265&&right>.265);
 const [neck,hat]=bounds(asset.head,1);assert.ok(neck<1.48&&hat>1.74&&hat<1.84);
 for(const key of ['arm','forearm','thigh','shin']){
  const [lo,hi]=bounds(asset[key],1);
  assert.ok(lo<-.30&&hi>.025,`${key} must cover its animated joint`);
 }
 const [sole]=bounds(asset.shin,1);assert.ok(sole>-.44&&sole<-.40);
});
test('roles have different workwear and do not mutate a shared mesh',()=>{
 const original=buildCrewParts(0),later=buildCrewParts(1);
 assert.ok(original.torso.some((x,i)=>i%11>=6&&i%11<=8&&x!==later.torso[i]));
 const old=original.torso[0];original.torso[0]=42;
 assert.equal(buildCrewParts(0).torso[0],old);
});

test('head profiles distinguish three people even with material color removed',()=>{
 const heads=[0,1,2].map(role=>buildCrewParts(role).head);
 const coordinates=head=>[...head].filter((_,i)=>i%11<3);
 for(let i=0;i<3;i++){
  const [neck,hat]=bounds(heads[i],1);
  assert.ok(neck<1.46&&hat>1.74&&hat<1.84);
  for(let j=0;j<i;j++)assert.notDeepEqual(coordinates(heads[i]),coordinates(heads[j]));
 }
 const shoulder=buildCrewParts().arm;
 assert.ok(bounds(shoulder,1)[1]>.075,'rounded shoulder needs to stay under the torso in motion');
});

test('workwear is predominantly matte and retains pigment variation across the same panel',()=>{
 const source=buildCrewParts(0);
 for(const key of ['torso','arm','thigh']){
  const mesh=source[key],samples=[];
  for(let i=0;i<mesh.length;i+=11)samples.push([mesh[i+6],mesh[i+9]]);
  assert.ok(samples.filter(([,rough])=>rough>=.83).length>samples.length*.80);
  const orange=samples.filter(([r,rough])=>r>.40&&rough>=.83).map(([r])=>r);
  if(key!=='thigh')assert.ok(new Set(orange.map(value=>value.toFixed(3))).size>25);
 }
});

test('straps and buckles are visible in high and low light without changing rig pivots',()=>{
 const mesh=buildCrewParts(0).torso;
 const points=[];
 for(let i=0;i<mesh.length;i+=11)if(Math.abs(mesh[i+10]+.12)<.001)points.push(mesh.slice(i,i+3));
 assert.ok(points.length>=80);
 const marks=points.map(v=>v[2]);
 assert.ok(Math.max(...marks)>.085&&Math.min(...marks)<-.085);
 assert.ok(points.some(v=>v[1]>1.31)&&points.some(v=>v[1]<.93));
});

test('crew plant and bend subtly only while a visible pot pours on an active haul',async()=>{
 const {haulingStance}=await import('../crew-haul-stance.mjs');
 const member={role:1,moving:false},pose={action:'watch'},view={visible:true,sequence:.55};
 assert.equal(haulingStance(member,pose,view,false),null);
 assert.equal(haulingStance({...member,moving:true},pose,view,true),null);
 assert.equal(haulingStance({...member,sick:'retching'},pose,view,true),null);
 assert.equal(haulingStance(member,pose,{...view,sequence:.23},true),null);
 assert.equal(haulingStance(member,pose,{...view,sequence:.91},true),null);
 const brace=haulingStance(member,pose,view,true),controls=haulingStance({...member,role:0},{action:'controls'},view,true);
 assert.ok(brace.sink>controls.sink&&brace.knee>controls.knee&&brace.stance<.05);
 assert.equal(brace.side,-1);
 assert.equal(controls.side,1);
});
