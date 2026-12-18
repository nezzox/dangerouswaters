import {geometry} from './geometry.mjs?v=0.18.132';
import {QUAY,quayPoint} from './harbor.mjs?v=0.18.132';

// Small seasonal yard display and exterior strings. Off the working dock edge.
export function buildDutchHarborSeason(season){
 const g=geometry(), deck=QUAY.deck;
 const at=(u,v,h)=>{const p=quayPoint(u,v);return [p.x,deck+h,p.y];};
 const mast=[.22,.25,.23], wire=[.13,.15,.13], amber=[1,.57,.19], white=[1,.83,.49], red=[.62,.075,.037], leaf=[.074,.25,.127];
 const poles=(u0,u1,v,h)=>{for(const u of [u0,u1])g.tube(at(u,v,0),at(u,v,h+.15),.066,mast,7,.8);};
 const strands=(u0,u1,v,height,sag,color)=>{
  poles(u0,u1,v,height);
  let old=at(u0,v,height);
  for(let i=1;i<=28;i++){
   const k=i/28,a=at(u0+(u1-u0)*k,v,height-sag*4*k*(1-k));
   g.tube(old,a,.025,wire,5,.9);old=a;
   if(i<28)g.box(a[0],a[1]-.10,a[2],.145,.20,.145,color(i),.32,1.9);
  }
 };
 const display=at(45,20,0);
 const stand=(h,w,d,col)=>g.box(display[0],deck+h/2,display[2],w,h,d,col,.93);
 if(season==='christmas'){
  stand(.35,2.4,2.4,[.37,.28,.175]);
  g.tube(at(45,20,.25),at(45,20,8.1),.23,[.30,.16,.076],10,.95);
  for(let tier=0;tier<19;tier++){
   const h=.55+tier*.34,r=2.75*(1-tier/20),n=19;
   for(let j=0;j<n;j++){
    const a=2*Math.PI*j/n+tier*2.39,b=a+.26,m=r*(.84+.16*Math.cos(j*2.17+tier));
    const tip=at(45+Math.cos(a)*m,20+Math.sin(a)*m,h+.24*Math.cos(j));
    const side=at(45+Math.cos(b)*m*.91,20+Math.sin(b)*m*.91,h+.30);
    const inner=at(45+Math.cos(a)*m*.42,20+Math.sin(a)*m*.42,h+1.6-tier*.035);
    g.tri(tip,side,inner,j%5===0?[.072,.162,.09]:j%3===0?[.105,.27,.15]:leaf,.95);
    g.tri(side,tip,at(45,20,h+.32),[.055,.15,.085],.93);
    if((j+2*tier)%5===0)g.box(tip[0],tip[1]+.025,tip[2],.13,.15,.13,j%4?white:red,.33,1.95);
   }
  }
  for(const angle of [0,Math.PI/2]){
   const pt=(i,r)=>{const a=i*Math.PI/5;return at(45+Math.sin(a)*Math.cos(angle)*r,20+Math.sin(a)*Math.sin(angle)*r,8.28+Math.cos(a)*r);};
   for(let j=0;j<10;j++)g.tri(at(45,20,8.28),pt(j,j%2?.28:.65),pt(j+1,(j+1)%2?.28:.65),white,.35,1.8);
  }
  for(const [a,b] of [[-105,-77],[-30,-12],[24,45]])strands(a,b,24,4.35,.72,i=>i%5===0?red:white);
 }else if(season==='halloween'){
  for(const [k,[u,v,r]] of [[45,20,.73],[44,21,.49],[46,20.5,.44],[48,20,.55],[-76,17,.39],[-73,17,.49]].entries()){
   const [x,y,z]=at(u,v,r*.67);
   const skin=(i,j)=>{
    const a=2*Math.PI*i/32,b=Math.PI*j/8,m=r*(.89+.10*Math.cos(8*a))*Math.sin(b);
    return [x+Math.cos(a)*m,y+Math.cos(b)*r*.66,z+Math.sin(a)*m];
   };
   for(let i=0;i<32;i++)for(let j=0;j<8;j++){
    const col=(i+1)%4<2?[.75,.26,.04]:k%3?[.68,.21,.03]:[.83,.32,.045];
    g.quad(skin(i,j),skin(i+1,j),skin(i+1,j+1),skin(i,j+1),col,.82);
   }
   g.tube([x,y+r*.54,z],[x+.065,y+r*.94,z],r*.14,[.27,.23,.095],6,.92);
   for(const du of [-.21,.21])g.tri(at(u+du*r-.11*r,v-r*.85,r*.71),at(u+du*r+.11*r,v-r*.85,r*.71),at(u+du*r,v-r*.85,r*.99),amber,.4,2.4);
   const p=(a,h)=>at(u+a*r,v-r*.96,h*r);
   g.quad(p(-.39,.47),p(.39,.47),p(.30,.63),p(-.30,.63),amber,.5,2.4);
  }
  for(const [a,b] of [[-105,-77],[24,45]])strands(a,b,24,4.35,.65,i=>i%4===0?[.59,.23,.92]:amber);
 }else if(season==='midsummer'){
  stand(.28,1.55,1.55,[.31,.27,.195]);
  g.tube(at(45,20,.24),at(45,20,6.35),.11,mast,10,.88);
  g.tube(at(42.55,20,5.25),at(47.45,20,5.25),.095,leaf,10,.90);
  for(const u of [43.35,46.65]){
   g.tube(at(u,20,5.25),at(u,20,4.7),.018,wire,5);
   for(let i=0;i<22;i++){
    const p=k=>at(u+.72*Math.cos(k*Math.PI/11),20,3.98+.72*Math.sin(k*Math.PI/11));
    g.tube(p(i),p(i+1),.10,i%3===0?[.15,.36,.15]:leaf,6,.96);
    if(i%3===0)g.box(...p(i),.21,.16,.18,i%2?[.89,.85,.66]:[.77,.51,.73],.89);
   }
  }
  for(let i=0;i<25;i++){
   const h=.3+i*.24,a=i*2.399,r=.15;
   g.tri(at(45,20,h-.13),at(45+Math.cos(a)*r*2.2,20+Math.sin(a)*r*2.2,h+.21),at(45+Math.cos(a+.9)*r,20+Math.sin(a+.9)*r,h+.11),i%4?leaf:[.29,.43,.14],.97);
  }
  for(const [a,b] of [[-104,-77],[23,45]]){
   poles(a,b,24,4.6);
   const p=i=>at(a+(b-a)*i,24,4.6-.8*4*i*(1-i));
   for(let i=0;i<18;i++){
    g.tube(p(i/18),p((i+1)/18),.022,wire,5,.91);
    const [x,y,z]=p((i+.5)/18);
    g.tri([x-.25,y,z],[x+.25,y,z],[x+.05,y-.47,z],i%2?[.78,.64,.27]:[.16,.33,.62],.94);
   }
  }
 }
 return g.array();
}
