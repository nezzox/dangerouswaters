// Signed severity; negative is port, positive is starboard. Purely visual:
// a tow can restore minimum steerage without undoing structural damage.
export const CRITICAL_HULL=25;
export function hullCondition(vessel){
 const {hull,hullCasualty}=vessel;
 if(hull>=100)return 0;
 const recorded=Number.isFinite(hullCasualty)&&Math.abs(hullCasualty)<=1?hullCasualty:0;
 const critical=Number.isFinite(hull)&&hull<=CRITICAL_HULL ? .48+.52*(1-Math.max(0,hull)/CRITICAL_HULL) : 0;
 return (Math.sign(recorded)||1)*Math.max(Math.abs(recorded),critical);
}
export function recordHullCasualty(vessel,side){
 const old=vessel.hullCasualty;
 const condition=hullCondition(vessel);
 if(condition){
  const priorSide=Number.isFinite(old)&&Math.abs(old)<=1?Math.sign(old):0;
  vessel.hullCasualty=(priorSide||(side===-1?-1:1))*Math.abs(condition);
 }
 else delete vessel.hullCasualty;
 return vessel.hullCasualty;
}
export function damageHull(vessel,amount,side){
 if(!Number.isFinite(amount)||amount<=0)return vessel.hull;
 vessel.hull=Math.max(0,(vessel.hull??100)-amount);
 recordHullCasualty(vessel,side);
 return vessel.hull;
}
export function hullListPose(waves,condition,beam){
 if(!condition)return waves;
 // Scale by beam to keep the low-side deck from clipping deep into the sea.
 const list=Math.min(.27,2.25/Math.max(1,beam));
 return {pitch:waves.pitch,roll:waves.roll+condition*list,height:waves.height-Math.abs(condition)*.18};
}
