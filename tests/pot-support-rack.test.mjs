import {test} from 'node:test';
import assert from 'node:assert/strict';
import {geometry} from '../geometry.mjs';
import {appendPotSupportRack} from '../pot-support-rack.mjs';
import {rackFrames} from '../vessel-style.mjs';
import {STARTER} from '../catalog.mjs';

test('square Nordvind pot supports preserve their previous clearances and pot contact points',()=>{
 const frames=rackFrames(STARTER);
 assert(frames.length>0);
 for(const p of frames){
  const g=geometry();appendPotSupportRack(g,p);
  const [sx,sy,sz]=p.scale,top=p.y-.64*sy;
  const limits=[Math.max(.86*sx,.82*sx+.055),Math.max(.86*sz,.8*sz+.055)];
  assert(g.data.length>2500&&g.data.length<43000);
  assert.equal(g.data.length%33,0);
  const faces=new Set();
  for(let i=0;i<g.data.length;i+=11){
   const [x,y,z,nx,ny,nz,...surface]=g.data.slice(i,i+11);
   assert([x,y,z,nx,ny,nz,...surface].every(Number.isFinite));
   assert(Math.abs(Math.hypot(nx,ny,nz)-1)<.001);
   assert(Math.abs(x-p.x)<limits[0]+.0001);
   assert(Math.abs(z-p.z)<limits[1]+.0001);
   assert(y>=1.7399&&y<=top+.0551);
   if(y<top-.25)assert(Math.abs(x-p.x)>.70*sx&&Math.abs(z-p.z)>.66*sz,'walk-under area is clear below short corner gussets');
   faces.add(surface.slice(0,3).join(','));
  }
  assert(faces.size>=8,'contrasting ends, galvanized faces and hardware');
 }
});
