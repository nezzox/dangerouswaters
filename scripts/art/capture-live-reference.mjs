/** Read-only snapshot of working quay geometry; writes outputs in this side directory only. */
import { readFile,writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const repo=resolve(process.argv[2]);
const uri=name=>pathToFileURL(resolve(repo,name)).href;
const {DUTCH_QUAY:q,isLand,worldToGeo,SERVICE_APRON}=await import(uri('world.mjs'));
const {geometry,buildVisualVessel}=await import(uri('geometry.mjs'));
const {groundHeight}=await import(uri('geography-mesh.mjs'));
const {boatById}=await import(uri('catalog.mjs'));
const {BERTHS}=await import(uri('harbor.mjs'));
const src=(await readFile(resolve(repo,'port-scenery.mjs'),'utf8')).replace('function buildPortalCrane(', 'export function buildPortalCrane(').replace(/from '\.\/(.+?)'/g,(_,n)=>'from '+JSON.stringify(uri(n.split('?')[0])));
const {buildPortalCrane,buildPortBoom,buildPortCraneHead,buildPortCraneHook}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
const world=(u,v)=>[q.x+q.tx*u-q.ty*v,q.y+q.ty*u+q.tx*v];
const local=(x,y)=>{const a=x-q.x,b=y-q.y;return [a*q.tx+b*q.ty,-a*q.ty+b*q.tx]};
const snapshot={quay:q,anchor:worldToGeo(q.x,q.y),apron:SERVICE_APRON,berths:BERTHS.map(p=>local(p.x,p.y)),cranes:[],grid:[]};
for(const [u,v] of snapshot.berths) snapshot.cranes.push({base:[u,8,24],pickup:[u,v,36.3],drop:[u-14,21,36.3]});
const g=geometry();buildPortalCrane(g,(u,v,h)=>[u,h,v],q.deck);
const exports={ 'crane-mast':g.array(),'crane-boom':buildPortBoom(),'crane-head':buildPortCraneHead(),'crane-hook':buildPortCraneHook(),'vessel-nordvind':buildVisualVessel(4,boatById('nordvind'))};
for(const [key,data] of Object.entries(exports))await writeFile(key+'.float32',Buffer.from(data.buffer,data.byteOffset,data.byteLength));
for(let u=-1760;u<=1660;u+=18){
 const row=[];
 for(let v=-1180;v<=2920;v+=18){
  const [x,y]=world(u,v),land=isLand(x,y);
  row.push([u,v,land?Math.round(groundHeight(x,y)*10)*.1:null]);
 }
 snapshot.grid.push(row);
}
await writeFile('live-quay-reference.json',JSON.stringify(snapshot));
console.log(JSON.stringify({anchor:snapshot.anchor,quay:q,berths:snapshot.berths,triangles:Object.fromEntries(Object.entries(exports).map(([k,a])=>[k,a.length/33]))}));
