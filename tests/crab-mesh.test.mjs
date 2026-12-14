import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildDeckEquipment} from '../geometry.mjs';

test('working crab mesh has an armored top, pale underside and thin legs at legacy scale',()=>{
 const data=buildDeckEquipment().crab;
 assert.equal(data.length%33,0);
 assert(data.length<30000,'a compact mesh for repeated crabs');
 let x0=1,x1=-1,y0=1,y1=-1,z=0;
 const colors=new Set();
 let underside=0;
 for(let i=0;i<data.length;i+=11){
  const [x,y,a,nx,ny,nz,r,g,b,rough,emit]=data.subarray(i,i+11);
  assert([x,y,a,nx,ny,nz,r,g,b,rough,emit].every(Number.isFinite));
  assert(Math.abs(Math.hypot(nx,ny,nz)-1)<.001);
  assert.equal(emit,0);
  x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);z=Math.max(z,Math.abs(a));
  colors.add([r,g,b].join(','));
  if(y<.055&&r>.59&&g>.39&&b>.20)underside++;
 }
 assert(x0>=-.322&&x1>.34&&x1<=.428);
 assert(y0>=-.054&&y1>.15&&y1<=.188);
 assert(z>.38&&z<=.431);
 assert(colors.size>=10&&underside>35);
});
