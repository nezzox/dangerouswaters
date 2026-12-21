import {geometry} from './geometry.mjs?v=0.18.132';

const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
const lamps={amber:'#ffb647',blue:'#7ad9ff',red:'#ff6662',white:'#fffbdf',green:'#93ffb7',purple:'#e7a4ff'};
const metal=[.24,.31,.32],dark=[.09,.12,.15];

export function buoyMesh(style){
 const g=geometry(),b=geometry(),base=rgb(style.color),trim=rgb(style.trim);
 const cyl=(y,h,r,c=base,n=16)=>g.tube([0,y,0],[0,y+h,0],r,c,n);
 let mast=1.42;
 switch(style.shape){
  case 'orb':
   g.ellipsoid(0,.27,0,.68,.67,.68,base);cyl(.18,.17,.69,trim);mast=1.35;break;
  case 'bell':
   cyl(-.36,.32,.82);g.ellipsoid(0,.02,0,.78,.85,.78,base);cyl(.11,.18,.79,trim);break;
  case 'barrel':
   cyl(-.4,1.35,.61,base,14);cyl(-.2,.12,.65,trim);cyl(.66,.12,.65,trim);mast=1.62;break;
  case 'cross':
   cyl(-.38,.69,.47,base,8);
   for(let i=0;i<4;i++){const a=i*Math.PI/2,x=Math.cos(a),z=Math.sin(a);
    g.tube([x*.33,.03,z*.33],[x*1.03,.03,z*1.03],.26,base,8);
    g.ellipsoid(x*.98,.12,z*.98,.28,.33,.28,trim);}
   break;
  case 'teardrop':
   g.ellipsoid(0,.28,0,.54,.88,.54,base);g.ellipsoid(0,.7,0,.34,.58,.34,base);
   cyl(.14,.11,.55,trim);mast=1.53;break;
  case 'diamond':
   for(let i=0;i<4;i++){const a=i*Math.PI/2,b=(i+1)*Math.PI/2,p=[.84*Math.cos(a),.2,.84*Math.sin(a)],q=[.84*Math.cos(b),.2,.84*Math.sin(b)];
    g.tri(p,[0,1.12,0],q,i%2?base:trim);
    g.tri(p,q,[0,-.55,0],base);}
   mast=1.62;break;
  case 'ring':
   for(let i=0;i<18;i++){const a=i*Math.PI/9,n=a+Math.PI/9;
    g.tube([.63*Math.cos(a),.16,.63*Math.sin(a)],[.63*Math.cos(n),.16,.63*Math.sin(n)],.24,i%4===0?trim:base,10);}
   g.tube([-.58,.16,0],[.58,.16,0],.07,metal,8);
   mast=1.3;break;
  case 'cat':
   for(const z of [-.57,.57]){g.ellipsoid(0,.14,z,1.02,.37,.31,base);g.box(0,.38,z,.7,.13,.29,trim);}
   g.box(0,.39,0,.61,.16,1.32,trim);break;
  case 'cage':
   cyl(-.37,.7,.64,base,8);
   for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4,x=Math.cos(a),z=Math.sin(a);
    g.tube([x*.53,.28,z*.53],[x*.36,1.26,z*.36],.053,trim,8);}
   cyl(1.23,.1,.37,trim,8);mast=1.76;break;
  case 'cone':
   for(let i=0;i<12;i++){const a=i*Math.PI/6,b=a+Math.PI/6,p=[.72*Math.cos(a),-.13,.72*Math.sin(a)],q=[.72*Math.cos(b),-.13,.72*Math.sin(b)];
    g.tri(p,[0,1.16,0],q,i%3===0?trim:base);g.tri(p,q,[0,-.43,0],base);}
   mast=1.58;break;
  case 'capsule':
   g.tube([-.63,.2,0],[.63,.2,0],.43,base,14);
   for(const x of [-.64,.64])g.ellipsoid(x,.2,0,.32,.43,.43,trim);
   mast=1.28;break;
  case 'tower':
   cyl(-.3,.42,.71,trim,8);cyl(.09,1.22,.31,base,8);cyl(.64,.19,.33,trim,8);cyl(1.27,.17,.46,trim,8);
   mast=1.83;break;
  default:
   cyl(-.42,1.16,.43);cyl(.31,.24,.453,trim);mast=1.83;
 }
 g.tube([0,.05,0],[0,mast,0],.048,metal,9);
 if(style.signal==='double')g.box(.28,mast-.32,0,.54,.19,.05,trim);
 else if(style.signal==='beacon')g.box(.28,mast-.31,0,.55,.31,.04,base);
 g.tube([0,mast-.03,0],[0,mast+.15,0],.115,dark,10);
 const lamp=rgb(lamps[style.lamp]);
 b.tube([0,mast+.11,0],[0,mast+.27,0],.119,lamp,12,.21,2.1);
 if(style.signal==='double')b.tube([0,mast-.10,0],[0,mast-.025,0],.11,lamp,12,.24,1.7);
 return {body:g.array(),beacon:b.array()};
}
export function buoyLampOn(style,phase){
 if(style.signal==='steady')return true;
 if(style.signal==='double')return phase<.18||phase>.38&&phase<.56;
 if(style.signal==='beacon')return phase<.58;
 return phase<.32;
}
