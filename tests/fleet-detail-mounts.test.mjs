import test from 'node:test';
import assert from 'node:assert/strict';
import {fleetDetails} from '../fleet-detail-data.mjs';
import {BOATS,STARTER} from '../catalog.mjs';
import {detailFamily,panelMounts,placePanel} from '../fleet-detail-placement.mjs';
import {fishingHullProfile,FULL_CIRCLE_CABIN_OUTLINE} from '../vessel-profile.mjs';
function vertices(asset){
 const bytes=Uint8Array.from(atob(asset.positions),c=>c.charCodeAt(0)),v=new DataView(bytes.buffer);
 const p=[];for(let i=0;i<bytes.length;i+=6)p.push([v.getInt16(i,true)*.001,v.getInt16(i+2,true)*.001,v.getInt16(i+4,true)*.001]);return p;
}
test('Blender detail assets have a flat mounting flange, bounded depth and distinct meshes',()=>{
 assert.equal(Object.keys(fleetDetails).length,8);
 assert.equal(new Set(Object.values(fleetDetails).map(x=>x.positions)).size,8);
 for(const [kind,data] of Object.entries(fleetDetails)){
  const p=vertices(data);assert(data.triangles<900,kind);
  assert(Math.min(...p.map(v=>v[2]))<=0,kind);
  assert(Math.max(...p.map(v=>v[2]))<.15,kind);
 }
});
test('all catalog variants have attached panels within their actual lower cabin wall domain',()=>{
 for(const b of BOATS){
  const family=detailFamily(b),p=fishingHullProfile(b),faces=[];
  if(p){
   const {aft,bow,z,halfWidth,floor,sill}=p.cabin,lo=z-halfWidth,hi=z+halfWidth;
   const lower=p.hullStyle==='fullcircle'?FULL_CIRCLE_CABIN_OUTLINE:[[aft,lo],[bow-.23,lo],[bow,lo+.23],[bow,hi-.23],[bow-.23,hi],[aft,hi]];
   for(let i=0;i<lower.length-1;i++){
    const a=lower[i],end=lower[i+1],dx=end[0]-a[0],dz=end[1]-a[1];
    if(Math.abs(dx)>=Math.abs(dz)*.90&&Math.hypot(dx,dz)>1.38)
     faces.push({a,b:end,bottom:floor,top:sill,side:dx>0?0:1,single:p.hullStyle==='fullcircle'||halfWidth<1.4||['skybridge','nightglass'].includes(p.hullStyle)});
   }
  }else if(family===7)for(const z of [-2.62,2.62])faces.push({a:z<0?[2.54,z]:[4.25,z],b:z<0?[4.25,z]:[2.54,z],bottom:2.18,top:3.17,icebound:true,single:true});
  else for(const z of [-2.62,2.62])faces.push({a:z<0?[1.17,z]:[4.90,z],b:z<0?[4.90,z]:[1.17,z],bottom:1.78,top:3.65,side:z<0?0:1});
  let mounted=0;
  for(const face of faces){
   const dx=face.b[0]-face.a[0],dz=face.b[1]-face.a[1],length=Math.hypot(dx,dz);
   for(const m of panelMounts({...face,family,powertrain:b.powertrain})){
    mounted++;const points=vertices(fleetDetails[m.kind]).map(v=>placePanel(m,v));
    let minOut=Infinity,maxOut=-Infinity;
    for(const [x,y,z] of points){
     const u=((x-face.a[0])*dx+(z-face.a[1])*dz)/length;
     const depth=((x-face.a[0])*dz-(z-face.a[1])*dx)/length;
     minOut=Math.min(minOut,depth);maxOut=Math.max(maxOut,depth);
     assert(u>.06&&u<length-.06,b.id+' face ends');
     assert(y>face.bottom+.04&&y<face.top-.04,b.id+' floor or sill');
    }
    assert(minOut<0&&minOut>-.025,b.id+' attachment');
    assert(maxOut<.15&&maxOut>.03,b.id+' shallow equipment');
   }
  }
  assert(mounted>0,b.id+' skipped all mounted detail');
 }
 assert(!BOATS.includes(STARTER));
});
