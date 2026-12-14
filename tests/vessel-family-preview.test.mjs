import test from 'node:test';
import assert from 'node:assert/strict';
import {BOATS,STARTER} from '../catalog.mjs';
import {buildVisualVessel,buildVessel} from '../geometry.mjs';
import {deckSign,waterOpening,fishingHullProfile} from '../vessel-profile.mjs';
import {workLights} from '../deck-effects.mjs';

const catalog=[STARTER,...BOATS];
const hitsTriangle=(mesh,i,x,z)=>{
 const dx=x-mesh[i],dz=z-mesh[i+2];
 const a=mesh[i+11]-mesh[i],b=mesh[i+13]-mesh[i+2],c=mesh[i+22]-mesh[i],d=mesh[i+24]-mesh[i+2],area=a*d-b*c;
 if(Math.abs(area)<1e-8)return false;
 const s=(dx*d-dz*c)/area,t=(a*dz-b*dx)/area;
 return s>=-.00001&&t>=-.00001&&s+t<1.00001;
};
test('all playable and retired catalog variants retain every deck light position and bounded mesh cost',()=>{
 for(const boat of catalog){
  const stock=buildVessel(0,boat),preview=buildVisualVessel(0,boat),emissions=[];
  assert(preview.length>stock.length,boat.id+' should use the preview asset layout');
  assert(preview.length-stock.length<18000*33,boat.id+' has over 18k additional triangles');
  assert.equal(preview.length%33,0,boat.id);
  for(let i=0;i<preview.length;i+=11){
   for(let j=0;j<11;j++)assert(Number.isFinite(preview[i+j]),boat.id);
   assert(Math.abs(Math.hypot(preview[i+3],preview[i+4],preview[i+5])-1)<1e-5,boat.id);
   if(preview[i+10]>1.65)emissions.push([preview[i],preview[i+1],preview[i+2]]);
  }
  for(const light of workLights(boat)){
   const [x,y,z]=light.origin;
   assert(emissions.some(p=>Math.hypot(x*deckSign(boat)-p[0],y-p[1],z-p[2])<.01),boat.id+' emitter moved');
  }
 }
});
test('classic hull closures cover their keel; true hulls keep moon pools and split bow water passages open',()=>{
 const representative=catalog.filter((boat,i)=>i===0||boat.id.endsWith('-1'));
 for(const boat of representative){
  const preview=buildVisualVessel(0,boat),opening=waterOpening(boat);
  if(opening){
   const [lo,hi]=opening;
   for(const x of [lo+.3,(lo+hi)*.5,hi-.3]){
    for(let i=0;i<preview.length;i+=33){
     const y=[1,12,23].map(j=>preview[i+j]);
     if(y.some(a=>a<-1.35||a>2.00))continue;
     assert(!hitsTriangle(preview,i,x,0),boat.id+' plugged a working water opening at '+x);
    }
   }
  }else if(!fishingHullProfile(boat)){
   for(const x of [-11.5,-8.25,-3.3,1.9,6.35,10.05,11.8]){
    let found=false;
    for(let i=0;i<preview.length;i+=33){
     if([1,12,23].some(j=>Math.abs(preview[i+j]+1.3)>.012))continue;
     if(hitsTriangle(preview,i,x,0)){found=true;break;}
    }
    assert(found,boat.id+' keel has a gap at '+x);
   }
  }
 }
});
