import {harborElevation} from './harbor-elevation.mjs?v=0.18.130';
import {TERRAIN_DATA as data} from './terrain-data.mjs?v=0.18.130';
import {PORT_BUILDINGS,PORT_ROADS,PORT_PIERS} from './port-data.mjs?v=0.18.130';
import {geoToWorld,WORLD_LAND,isLand,MATTHEW_QUAY,DUTCH_QUAY,ST_PAUL_DIESEL,SERVICE_APRON} from './world.mjs?v=0.18.130';
import {geometry} from './geometry.mjs?v=0.18.130';
import {RIPRAP} from './dutch-riprap-data.mjs?v=0.18.130';
const bounds=[];for(let i=0;i<data.length;i+=9)bounds.push([Math.min(data[i],data[i+3],data[i+6]),Math.max(data[i],data[i+3],data[i+6]),Math.min(data[i+1],data[i+4],data[i+7]),Math.max(data[i+1],data[i+4],data[i+7])]);
export function groundHeight(x,y){for(let n=0;n<bounds.length;n++){const b=bounds[n];if(x<b[0]||x>b[1]||y<b[2]||y>b[3])continue;const i=n*9,ax=data[i],ay=data[i+1],bx=data[i+3],by=data[i+4],cx=data[i+6],cy=data[i+7],det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(det)<.001)continue;const a=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/det,c=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/det,d=1-a-c;if(a>=-.0001&&c>=-.0001&&d>=-.0001)return harborElevation(x,y,a*data[i+2]+c*data[i+5]+d*data[i+8]);}return 6;}
const city=PORT_BUILDINGS.map(b=>({...b,points:b.ring.map(([a,b])=>geoToWorld(a,b))})),roads=PORT_ROADS.map(r=>r.map(([a,b])=>geoToWorld(a,b))),piers=PORT_PIERS.map(r=>r.map(([a,b])=>geoToWorld(a,b)));
const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
export function pierTopTriangles(ring){
 const points=ring.slice(0,-1).filter((p,i)=>Math.hypot(p.x-ring[i?i-1:ring.length-2].x,p.y-ring[i?i-1:ring.length-2].y)>.001);
 const origin=points[0];
 if(points.length<3)return [];
 const area=points.reduce((total,a,i)=>total+cross(origin,a,points[(i+1)%points.length]),0);
 if(area>0)points.reverse();
 const triangles=[];
 while(points.length>3){
  let clipped=false;
  for(let i=0;i<points.length;i++){
   const a=points[(i+points.length-1)%points.length],b=points[i],c=points[(i+1)%points.length];
   const turn=cross(a,b,c);
   if(Math.abs(turn)<1e-6){points.splice(i,1);clipped=true;break;}
   if(turn>=0||points.some(p=>p!==a&&p!==b&&p!==c&&cross(a,b,p)<=0&&cross(b,c,p)<=0&&cross(c,a,p)<=0))continue;
   triangles.push([a,b,c]);points.splice(i,1);clipped=true;break;
  }
  if(!clipped)return [];
 }
 if(points.length===3)triangles.push(points.slice());
 return triangles;
}
function addPier(g,pier){
 const closed=Math.hypot(pier[0].x-pier.at(-1).x,pier[0].y-pier.at(-1).y)<.1;
 const at=(p,h)=>[p.x,h,p.y];
 if(closed){
  const triangles=pierTopTriangles(pier);
  if(!triangles.length)return;
  for(const triangle of triangles)g.tri(...triangle.map(p=>at(p,6)),[.34,.34,.30],.94);
  for(let i=1;i<pier.length;i++){
   const a=pier[i-1],b=pier[i];
   g.quad(at(a,-1),at(b,-1),at(b,6),at(a,6),[.23,.25,.24],.92);
  }
  return;
 }
 for(let i=1;i<pier.length;i++){
  const a=pier[i-1],b=pier[i],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,nx=-dy/d*2,ny=dx/d*2;
  g.quad([a.x+nx,2.1,a.y+ny],[b.x+nx,2.1,b.y+ny],[b.x-nx,2.1,b.y-ny],[a.x-nx,2.1,a.y-ny],[.32,.31,.27],.8);
 }
}
function shoreStone(g,x,y,z,size,seed){
 const rand=n=>{const f=Math.sin(seed*17.31+n*43.73)*43758.5453;return f-Math.floor(f);};
 const angle=rand(0)*Math.PI*2,stretch=.7+rand(1)*.6,shade=.17+rand(2)*.14;
 const color=[shade,shade*.98,shade*.92],middle=[],top=[];
 for(let i=0;i<6;i++){
  const a=angle+i*Math.PI/3,r=size*(.76+rand(3+i)*.44),dx=Math.cos(a)*r,dz=Math.sin(a)*r*stretch;
  middle.push([x+dx,y+size*(.12+.25*rand(10+i)),z+dz]);
  top.push([x+dx*.55,y+size*(.65+.45*rand(17+i)),z+dz*.55]);
 }
 for(let i=0;i<6;i++){
  const j=(i+1)%6,a=middle[i],b=middle[j];
  g.quad(a,top[i],top[j],b,color,.78,-2);
  g.quad([a[0],y-size*.65,a[2]],a,b,[b[0],y-size*.65,b[2]],color,.73,-2);
 }
 for(let i=1;i<5;i++)g.tri(top[0],top[i+1],top[i],color,.84,-2);
}

// Original Blender basalt blocks in the working harbor; generic banks retain the cheap distant shape.
function dutchRiprap(g,x,y,z,size,seed){
 const sample=n=>{const f=Math.sin(seed*44.141+n*73.326)*37147.793;return f-Math.floor(f);};
 const rock=RIPRAP[Math.floor(sample(0)*RIPRAP.length)];
 const spin=sample(1)*Math.PI*2,c=Math.cos(spin),s=Math.sin(spin);
 const sx=.74+sample(2)*.24,sz=.68+sample(3)*.29,sy=.78+sample(4)*.37;
 const lift=(sample(5)-.5)*.24;
 const verts=rock.vertices.map(([a,b,d])=>{
  a*=sx;d*=sz;
  return [x+size*(a*c-d*s),y+size*(b*sy+a*lift),z+size*(a*s+d*c)];
 });
 const tone=.232+sample(6)*.125,slate=sample(7);
 for(let i=0;i<rock.faces.length;i++){
  const [a,b,d]=rock.faces[i],chip=(sample(12+i)-.5)*.036;
  const thinVein=.014*(i%9===3);
  const color=[tone+chip+thinVein+slate*.017,tone+chip+thinVein+.004,tone+chip+thinVein+.018-slate*.029];
  g.tri(verts[a],verts[b],verts[d],color,.87,-2.35);
 }
}
// The modelled Dutch Harbor wall replaces the natural bank on this frontage.
// Keep the rest of each coast segment, including at either end of the quay.
const {start:quayStart,end:quayEnd,depth:quayDepth}=SERVICE_APRON;
const bankSeaEdge=-8;
const quayUV=({x,y})=>{
 const q=DUTCH_QUAY,dx=x-q.x,dy=y-q.y;
 return [dx*q.tx+dy*q.ty,dy*q.tx-dx*q.ty];
};
function bankSegments(a,b){
 const p=quayUV(a),q=quayUV(b);
 let enter=0,exit=1;
 for(const [i,lo,hi] of [[0,quayStart,quayEnd],[1,bankSeaEdge,quayDepth]]){
  const d=q[i]-p[i];
  if(Math.abs(d)<1e-6){if(p[i]<lo||p[i]>hi)return [[a,b]];continue;}
  const x=(lo-p[i])/d,y=(hi-p[i])/d;
  enter=Math.max(enter,Math.min(x,y));exit=Math.min(exit,Math.max(x,y));
  if(exit-enter<1e-6)return [[a,b]];
 }
 const at=t=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
 const keep=[];
 if(enter>1e-6)keep.push([a,at(enter)]);
 if(exit<1-1e-6)keep.push([at(exit),b]);
 return keep;
}
function pileShoreRocks(g,x,y,radius){
 let count=0;
 for(const {outer} of WORLD_LAND)for(let i=1;i<outer.length&&count<1600;i++){
  const a=outer[i-1],b=outer[i],dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
  if(length<1)continue;
  const tx=dx/length,ty=dy/length,offset=(x-a.x)*tx+(y-a.y)*ty;
  const range=Math.min(radius,650);
  if(Math.abs((x-a.x)*ty-(y-a.y)*tx)>range)continue;
  const startHeight=Math.max(6,groundHeight(a.x,a.y)),endHeight=Math.max(6,groundHeight(b.x,b.y));
  for(let d=Math.max(1,Math.ceil((offset-range)/3.25)*3.25);d<Math.min(length,offset+range)&&count<1600;d+=3.25){
   const sx=a.x+tx*d,sy=a.y+ty*d;
   if(Math.hypot(sx-x,sy-y)>range)continue;
   // Leave working quay faces and their approaches clear.
   const [u,v]=quayUV({x:sx,y:sy});
   // Allow the continuation of the rocky bank to meet the outer concrete tip.
   const beyondDutchTip=u>=quayEnd+3.1&&v>=-14&&v<0;
   if(Math.hypot(sx-MATTHEW_QUAY.x,sy-MATTHEW_QUAY.y)<260||!beyondDutchTip&&(Math.hypot(sx-47,sy+70)<230||u>quayStart-5&&u<quayEnd+5&&v>bankSeaEdge-5&&v<quayDepth+5))continue;
   const landSide=isLand(sx-ty*4,sy+tx*4)?1:-1;
   const seed=i*113+d+sx*.013+sy*.011;
   const bankHeight=startHeight+(endHeight-startHeight)*d/length;
   const height=Math.min(10,bankHeight),rows=Math.ceil(height/1.65);
   for(let row=0;row<rows&&count<1600;row++){
    const frac=row/Math.max(1,rows-1);
    const stagger=(row%2)*1.28+Math.sin(seed+row*2)*.29;
    const tipClearance=beyondDutchTip?Math.min(1,.15+(u-quayEnd-3.1)/35):1;
    const outward=(1-frac)*3.3*tipClearance+.34;
    const size=1.78+(Math.sin(seed+row*1.87)*.5+.5)*.58;
    const level=-.3+frac*(height-1.14)+Math.sin(seed+row)*.26;
    const px=sx+tx*stagger+ty*landSide*outward,pz=sy+ty*stagger-tx*landSide*outward;
    const isDutch=Math.hypot(sx-DUTCH_QUAY.x,sy-DUTCH_QUAY.y)<480;
    if(isDutch){
     const asymmetry=Math.sin(seed*1.07+row*2.7), variation=Math.sin(seed*.83-row*.67);
     dutchRiprap(g,px+tx*asymmetry*.30,level+variation*.17,pz+ty*asymmetry*.30,size*(1+variation*.14),seed+row*19);
     // A few smaller spalls at the waterline, within the original revetment.
     if(row===1&&asymmetry>.22&&count<1599){
      dutchRiprap(g,px+tx*1.15,level-.65,pz+ty*1.15,.42+.23*asymmetry,seed+111);
      count++;
     }
    }else shoreStone(g,px,level,pz,size,seed+row*19);
    count++;
   }
  }
 }
}
// Small non-blocking tundra rocks only near the regional ports. This is
// dressing on the existing low-relief geography, never new navigable land.
function regionalTundraStones(g,x,y){
 const place=[MATTHEW_QUAY,ST_PAUL_DIESEL].find(p=>Math.hypot(p.x-x,p.y-y)<1700);
 if(!place)return;
 const step=33,rand=n=>{const f=Math.sin(n*.9511+17.39)*43758.5453;return f-Math.floor(f);};
 let count=0;
 for(let a=-19;a<=19&&count<110;a++)for(let b=-19;b<=19&&count<110;b++){
  const seed=a*107+b*181;
  const px=place.x+(a+(rand(seed+2)-.5)*.81)*step,pz=place.y+(b+(rand(seed+9)-.5)*.81)*step;
  const distance=Math.hypot(px-place.x,pz-place.y);
  if(distance<130||distance>630||Math.hypot(px-x,pz-y)>910||rand(seed)>.22)continue;
  const size=1.4+rand(seed+13)*2.1;
  if(![[0,0],[size*2,0],[-size*2,0],[0,size*2],[0,-size*2]].every(([dx,dz])=>isLand(px+dx,pz+dz)))continue;
  const ground=groundHeight(px,pz);
  shoreStone(g,px,ground-size*.50,pz,size,seed);
  if(rand(seed+22)>.45){
   shoreStone(g,px+size*.7,ground-size*.64,pz+size*.4,size*.80,seed+27);
   count++;
  }
  count++;
 }
}
function terrainFace(g,triangle){
 const raised=triangle.map(([x,h,y])=>[x,harborElevation(x,y,h),y]);
 const height=raised.reduce((sum,p)=>sum+p[1],0)/3;
 const color=height>450?[.35,.36,.33]:height>210?[.24,.27,.23]:[.19,.26,.18];
 g.tri(raised[0],raised[2],raised[1],color,.97,-1);
}
function subdivideTerrain(g,points,level){
 if(!level){terrainFace(g,points);return;}
 const [a,b,c]=points,mid=(p,q)=>p.map((v,i)=>(v+q[i])/2);
 const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);
 for(const tri of [[a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]])subdivideTerrain(g,tri,level-1);
}
// Soften only terrain-top lighting across shared vertices. The heightfield,
// cliff banks, coastal pathing and silhouette remain exactly as authored.
function smoothTerrainNormals(data){
 const totals=new Map(),vertices=[];
 for(let i=0;i<data.length;i+=11){
  if(data[i+1]<12||data[i+4]<.22)continue;
  const key=`${Math.round(data[i]*64)}/${Math.round(data[i+1]*64)}/${Math.round(data[i+2]*64)}`;
  let sum=totals.get(key);
  if(!sum){sum=[0,0,0];totals.set(key,sum);}
  for(let k=0;k<3;k++)sum[k]+=data[i+3+k];
  vertices.push([i,sum]);
 }
 for(const [i,sum] of vertices){
  const length=Math.hypot(...sum)||1;
  const amount=Math.min(.82,(data[i+4]-.22)*1.12);
  const x=data[i+3]*(1-amount)+sum[0]/length*amount;
  const y=data[i+4]*(1-amount)+sum[1]/length*amount;
  const z=data[i+5]*(1-amount)+sum[2]/length*amount;
  const l=Math.hypot(x,y,z)||1;
  data[i+3]=x/l;data[i+4]=y/l;data[i+5]=z/l;
 }
}
export function buildGeography(x,y,radius=2200,local=false){if(Math.hypot(x,y)<2400)radius=Math.max(radius,3700);const g=geometry();for(let n=0;n<bounds.length;n++){const b=bounds[n];if(b[0]>x+radius||b[1]<x-radius||b[2]>y+radius||b[3]<y-radius)continue;const i=n*9,points=[0,3,6].map(j=>[data[i+j],data[i+j+2],data[i+j+1]]);
 const inHarborRegion=b[0]>-3650&&b[1]<2900&&b[2]>-7700&&b[3]<4900;
 const edge=Math.max(b[1]-b[0],b[3]-b[2]);
 subdivideTerrain(g,points,inHarborRegion&&edge<225?2:0);
 }
 smoothTerrainNormals(g.data);
 // Give the shoreline a solid bank instead of a floating paper-thin surface.
 for(const land of WORLD_LAND){for(const ring of [land.outer,...land.holes])for(let i=1;i<ring.length;i++){const a=ring[i-1],b=ring[i];if(Math.min(a.x,b.x)>x+radius||Math.max(a.x,b.x)<x-radius||Math.min(a.y,b.y)>y+radius||Math.max(a.y,b.y)<y-radius)continue;for(const [l,r] of bankSegments(a,b)){const lh=Math.max(6,groundHeight(l.x,l.y)),rh=Math.max(6,groundHeight(r.x,r.y));g.quad([l.x,-8,l.y],[r.x,-8,r.y],[r.x,rh,r.y],[l.x,lh,l.y],[.25,.27,.24],.98,-1);}}}
 // Buildings on the coastal slope keep a level roof; walls extend into the sampled terrain.
 for(const building of city){
  const points=building.points,at=points[0];
  if(Math.abs(at.x-x)>radius||Math.abs(at.y-y)>radius)continue;
  const grades=points.map(p=>groundHeight(p.x,p.y));
  const high=Math.max(...grades),low=Math.min(...grades);
  if(high-low>Math.max(14,building.height*1.6))continue; // coarse footprints across steep rock are not believable
  const roof=high+building.height;
  for(let j=1;j<points.length;j++){
   const a=points[j-1],b=points[j];
   const wall=high>26?[.28,.31,.29]:[.34,.38,.35];
   g.quad([a.x,grades[j-1]-2.3,a.y],[a.x,roof,a.y],[b.x,roof,b.y],[b.x,grades[j]-2.3,b.y],wall,.94,-.25);
  }
  for(let j=2;j<points.length-1;j++)g.tri([at.x,roof,at.y],[points[j-1].x,roof,points[j-1].y],[points[j].x,roof,points[j].y],[.22,.25,.25],.94,-.25);
 }
 for(const road of roads){if(road.every(p=>Math.abs(p.x-x)>radius||Math.abs(p.y-y)>radius))continue;for(let i=1;i<road.length;i++){const a=road[i-1],b=road[i],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,nx=-dy/d*2.6,ny=dx/d*2.6,ah=groundHeight(a.x,a.y)+.14,bh=groundHeight(b.x,b.y)+.14;g.quad([a.x+nx,ah,a.y+ny],[b.x+nx,bh,b.y+ny],[b.x-nx,bh,b.y-ny],[a.x-nx,ah,a.y-ny],[.18,.20,.20],.98);}}
 for(const pier of piers){
  if(!pier.every(p=>Math.abs(p.x-x)>radius||Math.abs(p.y-y)>radius))addPier(g,pier);
 }
 pileShoreRocks(g,x,y,radius);
 regionalTundraStones(g,x,y);
 if(local)for(let i=0;i<g.data.length;i+=11){g.data[i]-=x;g.data[i+2]-=y;}
 return g.array();}
