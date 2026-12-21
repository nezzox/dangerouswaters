import {geometry} from './geometry.mjs?v=0.18.138';

const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);

// Broad snow plates, a translucent-looking blue cut and jagged flooded seams.
// The outside rim uses the exact navigation footprint, even on smaller floes.
export function buildSeaIce(shape, thickness, variant=0){
 const g=geometry(),hex=variant*3.71;
 const noise=i=>.5+.5*Math.sin(i*12.9898+hex);
 const color=(shade,base)=>base.map(v=>v*shade);
 const edge=shape.map(({x,y},i)=>[x,thickness*(.06+.24*noise(i)),y]);
 const bevel=edge.map((p,i)=>[p[0]*.89,p[1]+thickness*(.07+.10*noise(i+9)),p[2]*.89]);
 const inner=edge.map((p,i)=>[p[0]*(.38+.16*noise(i+41)),thickness*(.22+.24*noise(i+20)),p[2]*(.38+.16*noise(i+41))]);
 const bottom=edge.map(p=>[p[0]*.91,-thickness*.76,p[2]*.91]);
 const waterCut=edge.map(p=>[p[0],-thickness*.085,p[2]]);
 const center=[0,thickness*.395,0];
 for(let i=0;i<edge.length;i++){
  const j=(i+1)%edge.length,bs=bevel[i],bt=bevel[j],as=inner[i],at=inner[j];
  g.quad(bottom[j],bottom[i],waterCut[i],waterCut[j],color(.86+noise(i)*.27,[.20,.46,.54]),.44);
  g.quad(waterCut[j],waterCut[i],edge[i],edge[j],color(.8+noise(i+2)*.34,[.36,.63,.69]),.33);
  g.quad(edge[j],edge[i],bs,bt,color(.84+noise(i+3)*.17,[.65,.83,.88]),.60);
  g.quad(bt,bs,as,at,color(.85+noise(i+8)*.16,[.77,.88,.92]),.78);
  g.tri(at,as,center,color(.91+noise(i+22)*.11,[.85,.92,.95]),.88);

  if(noise(i+1)<.70){
   // Cut diagonally across a snow plate; vertices sit slightly above its facets.
   const a=mix(bs,bt,.23+noise(i+3)*.13), b=mix(bs,as,.65),c=mix(bs,bt,.28+noise(i+3)*.13);
   g.tri(a.map((p,k)=>p+(k===1?.028:0)),b.map((p,k)=>p+(k===1?.028:0)),c.map((p,k)=>p+(k===1?.028:0)),[.43,.68,.77],.57);
  }
  if(noise(i+5)>.68){
   const b=mix(as,at,.5),a=mix(b,center,.58),c=mix(at,center,.53);
   g.tri(b.map((p,k)=>p+(k===1?.032:0)),a.map((p,k)=>p+(k===1?.032:0)),c.map((p,k)=>p+(k===1?.032:0)),[.66,.82,.86],.51);
  }
 }
 return g.array();
}
