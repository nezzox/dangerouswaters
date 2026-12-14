// One compact cold-water king crab, in the existing catch-prop bind pose:
// forward +X, shell up, and the same centre/spread as the original mesh.
// Dark dorsal plates alternate with cream articulations when it tumbles.
export function appendKingCrab(g){
 const copper=[.411,.280,.195],burnt=[.285,.186,.130],plum=[.337,.223,.171],ochre=[.576,.447,.271],
  plate=[.672,.548,.392],underside=[.765,.659,.494],hinge=[.56,.444,.30],caramel=[.492,.347,.248],
  eye=[.104,.071,.055],crystal=[.42,.338,.246],point=[.29,.194,.126];
 const mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
 const d=(a,b)=>a.map((u,k)=>u-b[k]),scale=(v,t)=>v.map(u=>u*t);
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const unit=v=>scale(v,1/Math.hypot(...v));
 const sum=(...v)=>v[0].map((_,k)=>v.reduce((n,a)=>n+a[k],0));
 const calc=(a,b,t)=>sum(a,scale(d(b,a),t));
 // Irregular taper from broad shoulders to squared rostrum. The tiny marginal
 // and dorsal teeth are silhouette geometry rather than painted circles.
 const contour=[[.172,0],[.159,.062],[.116,.109],[.061,.144],[-.008,.148],[-.084,.133],[-.133,.096],[-.151,.048],[-.154,0],[-.151,-.048],[-.133,-.096],[-.084,-.133],[-.008,-.148],[.061,-.144],[.116,-.109],[.159,-.062]];
 const rings=[[-.012,.66], [.026,.88],[.066,1],[.116,.82],[.145,.40]].map(([y,s],j)=>contour.map(([x,z],i)=>{
  const bump=j===2&&i%2===1?1.04:1;
  return [x*s*bump,y+(j>=2?Math.sin(i*2.7+j)*.005:0),z*s*bump];
 }));
 const top=[.007,.152,0],bottom=[.004,-.016,0];
 for(let i=0;i<contour.length;i++){
  const k=(i+1)%contour.length;
  g.tri(bottom,rings[0][i],rings[0][k],i%4===0?plate:underside,.69);
  for(let j=0;j<rings.length-1;j++){
   const palette=j===0?[underside,plate,hinge,plate]:j===1?[hinge,ochre,copper,caramel]:[burnt,copper,plum,ochre,caramel];
   const color=palette[(i*7+j)%palette.length];
   g.quad(rings[j][i],rings[j+1][i],rings[j+1][k],rings[j][k],color,.69);
  }
  g.tri(rings.at(-1)[i],top,rings.at(-1)[k],[copper,plum,burnt,caramel][i%4],.67);
 }
 for(let i=1;i<contour.length;i+=2){
  const [,y]=rings[2][i],[x,,z]=rings[2][i],radial=unit([x,0,z]),tangent=[-radial[2],0,radial[0]];
  const peak=sum([x,y+.025,z],scale(radial,.019));
  const l=sum([x,y-.006,z],scale(tangent,.015)),r=sum([x,y-.006,z],scale(tangent,-.015));
  g.tri(l,peak,r,i%4===1?ochre:plate,.72);
  g.tri(r,peak,[x*.88,y+.016,z*.88],burnt,.72);
 }
 for(const [x,z,height] of [[-.065,.054,.157],[-.071,-.056,.157],[-.006,.08,.157],[.01,-.076,.164],[.061,.047,.170],[.063,-.043,.171],[-.045,0,.183],[.023,0,.178]]){
  const peak=[x+.009,height,z],root=height-.032;
  const a=[x+.018,root,z],b=[x-.01,root,z+.014],c=[x-.015,root,z-.012];
  g.tri(a,peak,b,caramel,.76);g.tri(b,peak,c,plum,.74);g.tri(c,peak,a,ochre,.76);
 }
 // Faceted link cross-sections use one ring through the elbow. This avoids
 // round pipes/caps along every segment and makes undersides turn cream.
 function link(path,radii,colors,sides=5,section=1){
  const axis=unit(d(path.at(-1),path[0])),a=unit(cross([0,1,0],axis)),b=cross(axis,a);
  const ring=(at,r)=>Array.from({length:sides},(_,i)=>{
   const angle=i*Math.PI*2/sides;
   return sum(at,scale(a,r*Math.cos(angle)),scale(b,r*Math.sin(angle)*section));
  });
  const facets=path.map((at,i)=>ring(at,radii[i]));
  for(let j=0;j<path.length-1;j++)for(let i=0;i<sides;i++){
   const k=(i+1)%sides,angle=(i+.5)*Math.PI*2/sides;
   const color=Math.sin(angle)>.13?colors[0]:Math.sin(angle)<-.25?colors[1]:mix(colors[0],colors[1],.35);
   g.quad(facets[j][i],facets[j][k],facets[j+1][k],facets[j+1][i],color,.72);
  }
  if(radii.at(-1)>.006){const cap=facets.at(-1);for(let i=1;i<sides-1;i++)g.tri(cap[0],cap[i],cap[i+1],colors[1],.72);}
 }
 // King crab's three exposed walking pairs, plus the small tucked rear pair.
 // The three jointed pairs fan outward across multiple silhouettes, not a row.
 const legs=[
  {x:.079,kx:.122,ex:.173,tx:.119,reaches:[.209,.335,.415],h:[.064,.021,-.039]},
  {x:.005,kx:-.003,ex:-.061,tx:-.147,reaches:[.226,.347,.421],h:[.071,.023,-.040]},
  {x:-.080,kx:-.139,ex:-.222,tx:-.303,reaches:[.214,.306,.381],h:[.068,.022,-.042]},
  {x:-.112,kx:-.160,ex:-.218,tx:-.243,reaches:[.134,.179,.231],h:[.031,-.010,-.029]},
 ];
 for(const s of [-1,1])for(let i=0;i<legs.length;i++){
  const l=legs[i],lo=i===3,knee=[l.kx,l.h[0],s*l.reaches[0]],elbow=[l.ex,l.h[1],s*l.reaches[1]],to=[l.tx,l.h[2],s*l.reaches[2]],body=[l.x,.027,s*(lo?.091:.109)];
  const bump=(s===1?1:-1)*.006,ext=[elbow[0]+bump,elbow[1],elbow[2]],tip=[to[0]+bump,to[1],to[2]];
  const tint=[copper,caramel,burnt,plum][i];
  link([body,calc(body,knee,.49),knee],[lo?.012:.029,lo?.016:.024,lo?.013:.018],[tint,underside],lo?4:5,.76);
  if(lo)link([knee,ext],[.014,.011],[tint,plate],4,.83);
  else link([knee,calc(knee,ext,.28),ext],[.018,.022,.012],[mix(ochre,tint,.35),plate],5,.83);
  if(lo)link([ext,tip],[.01,.002],[copper,plate],4,.85);
  else link([ext,calc(ext,tip,.62),tip],[.012,.008,.0018],[copper,underside],4,.85);
  if(!lo)g.tri([knee[0]-.009,knee[1]+.01,knee[2]],[knee[0]+.007,knee[1]+.027,knee[2]],[knee[0]+.011,knee[1]+.009,knee[2]+s*.011],ochre,.68);
 }
 for(const s of [-1,1]){
  const big=s===1,width=big?.041:.029,a=[.113,.041,s*.069],b=[.162,.089,s*.154],
   joint=[big?.248:.237,.062,s*(big?.207:.230)],base=[big?.326:.291,.055,s*(big?.220:.253)];
  link([a,b,joint],[.023,.022,.023],[copper,underside],6,.78);
  link([joint,calc(joint,base,.57),base],[.022,width,width*.75],[big?plum:copper,underside],7,1);
  // Fixed finger curves inward; the movable finger leaves an actual gap.
  const finger=(out)=>{
   const bend=[base[0]+(big?.052:.047),.048,base[2]+s*(out?.042:-.027)],end=[big?.418:.373,.045,base[2]+s*(out?.008:-.006)];
   const root=[base[0]-.005,.059,base[2]+s*(out?.023:-.02)];
   link([root,bend,end],[width*(out?.53:.43),.013,.0025],[out?caramel:ochre,out?plate:underside],5,.8);
   const inner=[bend[0]-.014,.052,bend[2]-s*(out?.012:-.012)];
   g.tri(root,inner,bend,point,.71);
  };
  finger(true);finger(false);
  const stalk=[.158,.085,s*.045],end=[.185,.091,s*.050];
  link([stalk,end],[.009,.008],[copper,hinge],4);
  link([end,[.191,.096,s*.054]],[.007,.005],[eye,eye],4);
  g.tri([end[0],.1,end[2]],[.187,.1,end[2]],[.186,.099,end[2]+.005],crystal,.55);
 }
}
