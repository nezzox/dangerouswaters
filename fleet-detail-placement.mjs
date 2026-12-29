// Service modules are assigned to a specific family, not a random global kit.
// Each is inlaid into the actual straight lower cabin wall before the builder's
// existing mirror, aft-wheelhouse and size transformations.
const palette={
 1:['intake','hatch'],2:['intakeTwin','hydraulics'],3:['hydraulics','fan'],
 4:['hatch','safety'],5:['fan','intake'],6:['intakeTwin','hatch'],
 7:['winter','winter'],8:['intake','electrical'],9:['intakeTwin','safety'],
 10:['hydraulics','intakeTwin'],11:['hatch','fan'],12:['fan','safety'],
 13:['hydraulics','hatch'],14:['fan','hydraulics'],15:['hatch','intakeTwin'],
 16:['safety','intake'],17:['hydraulics','safety'],18:['winter','intakeTwin'],
 19:['hydraulics','electrical'],20:['intakeTwin','hydraulics'],21:['electrical','safety'],
 22:['electrical','fan'],23:['hydraulics','intakeTwin'],24:['intakeTwin','electrical'],
 25:['fan','electrical'],26:['hydraulics','hatch'],27:['intake','safety']
};
export const detailFamily=design=>Number(/^boat-(\d+)-/.exec(design?.id||'')?.[1]||0);
export function panelMounts({family,powertrain,a,b,bottom,top,side=0,single=false,icebound=false}){
 const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),height=top-bottom;
 if(length<1.38||height<.92)return [];
 const outward=[dz/length,0,-dx/length],tangent=[-dx/length,0,-dz/length];
 const parts=powertrain==='electric'?['electrical',family===6?'fan':'intakeTwin']:(palette[family]||palette[1]);
 const one=single||icebound||length<3.65||height<1.35;
 const slots=one?[.50]:[.30,.72];
 return slots.map((t,index)=>{
  const kind=parts[(side+index)%parts.length],scaleX=Math.min(icebound?.88:1.04,length*(one?.66:.31)),scaleY=Math.min(.92,height*.60);
  // inset rear flanges into the actual plane by 12mm (no floating hardware).
  const center=[a[0]+dx*t-outward[0]*.012,bottom+height*.48,a[1]+dz*t-outward[2]*.012];
  return {kind,center,tangent,outward,scale:[scaleX,scaleY,icebound?.64:.80],t,length,bottom,top};
 });
}
export function placePanel(m,[x,y,z]){
 const a=x*m.scale[0],b=y*m.scale[1],c=z*m.scale[2];
 return [m.center[0]+a*m.tangent[0]+c*m.outward[0],m.center[1]+b,m.center[2]+a*m.tangent[2]+c*m.outward[2]];
}
