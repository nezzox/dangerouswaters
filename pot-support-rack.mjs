// Nordvind welded pot stand: same centres, seat height and footprint as
// the round rails it replaces. All reinforcement lives inside the envelope.
const zinc=[.43,.47,.46],zincBright=[.55,.57,.53],zincShade=[.344,.379,.381],
 zincDark=[.27,.31,.31],zincFrost=[.489,.521,.501],cap=[.325,.349,.329],
 steel=[.318,.362,.358],seal=[.128,.158,.147],rust=[.314,.218,.153],
 scrape=[.604,.611,.561],weld=[.455,.477,.441],wear=[.399,.406,.346];
const facePalette=[zinc,zincBright,zincFrost,zincShade,zincDark,zinc,zincFrost,zincBright];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=v=>{const n=Math.hypot(...v);return v.map(x=>x/n);};
const points=[[-1,-1],[-1,-1],[-1,1],[-1,1],[1,1],[1,1],[1,-1],[1,-1]];
function section(g,a,b,width,height,chamfer=.004,palette=facePalette,ends=cap){
 const dist=norm(b.map((v,k)=>v-a[k])),ref=Math.abs(dist[1])>.85?[1,0,0]:[0,1,0];
 const u=norm(cross(ref,dist)),v=cross(dist,u);
 const hw=width/2,hh=height/2,c=Math.min(chamfer,hw*.3,hh*.3);
 const ring=p=>points.map(([s,t],i)=>{
  const flatX=[0,3,4,7].includes(i),x=s*(hw-(flatX?c:0)),y=t*(hh-(flatX?0:c));
  return p.map((w,k)=>w+x*u[k]+y*v[k]);
 });
 const p=ring(a),q=ring(b);
 for(let i=0;i<8;i++){const j=(i+1)%8;g.quad(p[i],q[i],q[j],p[j],palette[i%palette.length],.78);}
 for(let i=1;i<7;i++){
  g.tri(p[0],p[i],p[i+1],ends,.76);g.tri(q[0],q[i+1],q[i],ends,.76);
 }
}
export function appendPotSupportRack(g,p){
 const [sx,sy,sz]=p.scale,top=p.y-.64*sy,base=1.74,mark=(x,y,z)=>[p.x+x*sx,y,p.z+z*sz];
 const beamY=top+.004;
 for(const z of [-.80,.80]){
  section(g,mark(-.86,beamY,z),mark(.86,beamY,z),.084,.099);
  // Scuffed pot skid faces, kept strictly inside the seat height.
  for(const x of [-.68,-.46,.21,.65]){
   const at=mark(x,top+.0537,z+(x>.2?.019:-.013));
   const span=.08+(Math.sin(x*30)+1)*.067;
   g.quad([at[0]-span/2,at[1],at[2]-.003],[at[0]-span/2,at[1],at[2]+.004],[at[0]+span/2,at[1],at[2]+.009],[at[0]+span/2,at[1],at[2]+.002],x>.3?wear:scrape,.87);
  }
  for(const end of [-1,1]){
   const cover=mark(end*.856,beamY,z);
   g.box(...cover,.006,.087,.072,cap,.80);
   // Tiny recessed weep outlet in the blanked end plate, above the weld.
   const a=mark(end*.860,beamY-.023,z);
   g.tube([a[0]-end*.002,a[1],a[2]],a,.010,seal,8,.95);
  }
 }
 for(const x of [-.82,.82]){
  section(g,mark(x,top-.004,-.86),mark(x,top-.004,.86),.083,.095);
  for(const z of [-.80,.80]){
   const sxSign=Math.sign(x),szSign=Math.sign(z),outer=p.x+x*sx,edge=p.z+z*sz;
   section(g,[outer,base+.028,edge],[outer,top-.028,edge],.072,.075);
   g.box(outer,base+.014,edge,.103,.028,.100,steel,.84);
   // Weld toe sits on the spreader plate, not floating above the deck.
   for(const side of [-1,1]){
    g.tube([outer-.033,base+.032,edge+side*.036],[outer+.033,base+.032,edge+side*.036],.008,weld,5,.82);
   }
   for(const side of [-1,1]){
    const boltX=outer+side*.037,boltZ=edge+side*sxSign*szSign*.035;
    g.box(boltX,base+.033,boltZ,.025,.010,.025,side===sxSign?rust:cap,.87);
    g.tube([boltX,base+.036,boltZ],[boltX,base+.048,boltZ],.009,steel,6,.79);
   }
   // Short, gusseted knees at each corner leave the entire centre open.
   const b0=mark(x,top-.232,z),b1=mark(x-sxSign*.27,top-.037,z);
   const c0=mark(x,top-.224,z),c1=mark(x,top-.047,z-szSign*.27);
   section(g,b0,b1,.034,.036,.003,[zincShade,zinc,zincFrost]);
   section(g,c0,c1,.030,.037,.003,[zinc,zincShade,zincFrost]);
   const a0=mark(x,top-.16,z-szSign*.031),a1=mark(x-sxSign*.142,top-.048,z-szSign*.031),a2=mark(x,top-.048,z-szSign*.031);
   g.tri(a0,a1,a2,steel,.82);
   const e0=mark(x-sxSign*.031,top-.151,z),e1=mark(x-sxSign*.031,top-.049,z-szSign*.121),e2=mark(x-sxSign*.031,top-.049,z);
   g.tri(e0,e1,e2,zincShade,.81);
   // Thin welded bearing plate under the old top contact plane.
   g.box(outer,top+.048,edge,.106,.014,.105,zincFrost,.81);
   g.box(outer-sxSign*.023,top+.052,edge+szSign*.018,.037,.006,.036,wear,.90);
  }
 }
}
