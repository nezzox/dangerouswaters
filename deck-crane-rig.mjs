// Display rig only: the existing deck choreography still supplies the sheave position.
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const offset=(a,axis,d)=>a.map((v,i)=>v+axis[i]*d);
export function deckCraneRig(base,tip,heavy=false,compact=false,{minPitch=-Infinity,maxPitch=Infinity,yawOffset=0}={}){
 const dx=tip[0]-base[0],dy=tip[1]-base[1],dz=tip[2]-base[2];
 const run=Math.hypot(dx,dz),heading=Math.atan2(dz,dx)+yawOffset,line=Math.atan2(dy,run),d=Math.hypot(run,dy);
 const primary=compact?1.38:heavy?3.15:2.55, sleeve=compact?.88:heavy?1.95:1.55;
 // Fixed length main boom; keep enough room to fold the smallest sleeve.
 const want=Math.atan2(Math.max(compact?.86:1.9,dy+(compact?.55:1.35))+run*.08,run*.43);
 const minAngle=d>.0001?Math.acos(Math.max(-1,Math.min(1,(d*d+primary*primary-sleeve*sleeve)/(2*d*primary)))):0;
 const pitch=Math.max(minPitch,Math.min(maxPitch,Math.max(want,line+minAngle)));
 const flat=[Math.cos(heading),0,Math.sin(heading)],side=[-flat[2],0,flat[0]];
 const main=[flat[0]*Math.cos(pitch),Math.sin(pitch),flat[2]*Math.cos(pitch)];
 const elbow=offset(base,main,primary);
 const reach=distance(elbow,tip),axis=tip.map((v,i)=>(v-elbow[i])/Math.max(reach,.00001));
 const travel=Math.max(0,reach-sleeve),step=sleeve*.73;
 const stages=Math.ceil(travel/step);
 // Nested sections slide out in order, always retaining overlap inside the previous sleeve.
 const extensions=Array.from({length:stages+1},(_,i)=>offset(elbow,axis,Math.min(travel,i*step)));
 const bore=heavy?1.42:compact?.78:1;
 const pins=[
  [offset(base,flat,-.32),offset(base,main,primary*.58),-.27*bore,-.32*bore],
  [offset(elbow,main,-primary*.58),offset(elbow,axis,sleeve*.83),-.25*bore,.28*bore],
 ];
 const rams=pins.map(([a,b,y,z])=>[offset([a[0],a[1]+y,a[2]],side,z),offset([b[0],b[1]+y,b[2]],side,z)]);
 return {heading,elbow,primary,pitch,reach,sleeve,axis,extensions,rams,bore};
}
