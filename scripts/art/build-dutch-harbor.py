"""Original working waterfront art proof. Reuses reference-only live cranes/boat/terrain.
World frame is the existing Dutch Quay: X along quay, +Y inland, +Z elevation.
Run in this directory with Blender: blender -b --python build-dutch-harbor.py."""
import bpy, json, math as m, random as r, struct
from mathutils import Vector
from mathutils.geometry import tessellate_polygon
from pathlib import Path
from array import array
r.seed(1982)
ROOT=Path.cwd()
ref=json.loads((ROOT/'live-quay-reference.json').read_text())
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def make_coll(s):
 c=bpy.data.collections.new(s);bpy.context.scene.collection.children.link(c);return c
apron=make_coll('01 PROOF • Working quay surfacing')
plants=make_coll('02 PROOF • Original industrial buildings')
wares=make_coll('03 PROOF • Industrial equipment and lighting')
reference=make_coll('04 LOCKED • Existing crane and boat reference poses')
shore=make_coll('05 PREVIEW ONLY • Aleutian terrain and sea')
stage=make_coll('06 PREVIEW ONLY • Lighting and cameras')
V={}
def mat(name,c,rough=.72,met=0,emit=0,grain=0,scale=3):
 a=bpy.data.materials.new(name);a.diffuse_color=(*c,1);a.use_nodes=True
 n=a.node_tree.nodes;L=a.node_tree.links;p=n.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=met
 p.inputs['Emission Color'].default_value=(*c,1);p.inputs['Emission Strength'].default_value=emit
 if grain:
  co=n.new('ShaderNodeTexCoord');t=n.new('ShaderNodeTexNoise');L.new(co.outputs['Object'],t.inputs['Vector']);t.inputs['Scale'].default_value=scale;t.inputs['Detail'].default_value=4.5;t.inputs['Roughness'].default_value=.72
  v=n.new('ShaderNodeValToRGB')
  for e,f in zip(v.color_ramp.elements,(1-grain,1+grain)):e.color=(*[min(1,x*f) for x in c],1)
  L.new(t.outputs['Fac'],v.inputs[0]);L.new(v.outputs[0],p.inputs['Base Color'])
  b=n.new('ShaderNodeBump');b.inputs['Strength'].default_value=.20;b.inputs['Distance'].default_value=.055 if scale>=1 else .27;L.new(t.outputs['Fac'],b.inputs['Height']);L.new(b.outputs[0],p.inputs['Normal'])
 return a
pale=mat('Galvanized roller doors',(.47,.49,.48),.58,.22,grain=.14)
roof=mat('Rainwashed zinc roofing',(.245,.281,.284),.47,.34,grain=.27)
white=mat('Old alabaster cladding',(.55,.53,.45),.70,.08,grain=.26)
tide=mat('Marine steel, lower tide band',(.080,.110,.088),.75,.12,grain=.34)
steel=mat('Salt-faded steel',(.182,.225,.229),.58,.38,grain=.18)
dark=mat('Carbon steel, wet oxide',(.041,.052,.054),.57,.28,grain=.30)
rubber=mat('Tarred rubber',(.018,.021,.022),.77,grain=.16)
oxide=mat('Oxidized Corten',(.235,.083,.034),.63,.19,grain=.28)
red=mat('Industrial red marine paint',(.367,.088,.048),.57,.28,grain=.22)
gold=mat('Equipment amber safety lacquer',(.77,.394,.035),.46,.18,grain=.16)
paint=mat('Worn safety markings',(.46,.305,.071),.69,grain=.45)
stripe=mat('Worn lime white markings',(.544,.524,.43),.69,grain=.4)
glass=mat('Cold, thick industrial glazing',(.059,.122,.154),.15,.42)
ap=mat('Wet asphalt with mixed aggregate',(.111,.129,.125),.43,grain=.40,scale=3.9)
puddle=mat('Still, shallow rain pooling',(.042,.060,.062),.17,.29,grain=.14)
con=mat('Salt-bloom concrete',(.314,.322,.283),.68,grain=.36,scale=2.1)
rocks=[mat('Broken volcanic riprap '+str(i),c,.87,grain=.24) for i,c in enumerate([(.078,.106,.112),(.165,.173,.157),(.128,.148,.148),(.21,.22,.21),(.086,.098,.107)])]
wood=mat('Wet forklift pallets',(.23,.153,.085),.74,grain=.26)
warm=mat('Warm vapor fixture lens',(1.,.57,.23),.30,emit=3.6)
intGlow=mat('Lit clerestory behind safety glass',(.71,.32,.115),.56,emit=1.35)
roadM=mat('Wet Ballyhoo haul road',(.071,.083,.086),.56,grain=.29)
panels=[
 mat('Cold store: silver-gray with zinc ribs',(.342,.391,.386),.54,.21,grain=.20),
 mat('Old fish plant: iron oxide red',(.333,.128,.081),.57,.18,grain=.25),
 mat('Engine maintenance: faded slate teal',(.115,.227,.221),.57,.16,grain=.23),
 mat('Refrigeration annex: dirty oyster',(.46,.446,.379),.56,.20,grain=.24),
]
mount=mat('Aleutian grasses and basalt',(.143,.19,.09),.95,grain=.6,scale=.033)
N=mount.node_tree.nodes;L=mount.node_tree.links;out=N.get('Principled BSDF')
g=N.new('ShaderNodeNewGeometry');sep=N.new('ShaderNodeSeparateXYZ');L.new(g.outputs['Normal'],sep.inputs[0])
mix=N.new('ShaderNodeMixRGB');L.new(sep.outputs['Z'],mix.inputs[0]);mix.inputs[1].default_value=(.090,.078,.070,1)
rr=next(q for q in N if q.type=='VALTORGB');L.new(rr.outputs[0],mix.inputs[2]);L.new(mix.outputs[0],out.inputs['Base Color'])
T=6.8
def add(C,name,ma,vs,fs):
 k=(C,name,ma);a,b=V.setdefault(k,([],[]));j=len(a);a.extend(vs);b.extend([tuple(j+i for i in f) for f in fs])
def face(C,name,ma,*pts):add(C,name,ma,pts,[tuple(range(len(pts)))])
def up(C,name,ma,*pts):
 a,b,c=map(Vector,pts[:3]);face(C,name,ma,*((pts[::-1]) if (b-a).cross(c-a).z<0 else pts))
def box(C,name,ma,p,s,a=0):
 x,y,z=p;X,Y,Z=[t*.5 for t in s];u,v=m.cos(a),m.sin(a)
 q=[(x+i*u-j*v,y+i*v+j*u,z+k) for k in (-Z,Z) for i,j in [(-X,-Y),(X,-Y),(X,Y),(-X,Y)]]
 add(C,name,ma,q,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
def pole(C,name,ma,a,b,R=.10,R2=None,n=9):
 av,bv=Vector(a),Vector(b);d=bv-av
 if d.length<.00001:return
 q=d.normalized();temp=Vector((0,0,1)) if abs(q.z)<.88 else Vector((0,1,0));u=q.cross(temp).normalized();v=q.cross(u).normalized()
 pts=[tuple(o+ra*(u*m.cos(i*m.tau/n)+v*m.sin(i*m.tau/n))) for o,ra in [(av,R),(bv,R if R2 is None else R2)] for i in range(n)]
 add(C,name,ma,pts,[tuple(range(n-1,-1,-1)),tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)])
def torus(C,name,ma,p,axis,R,r,n=18,k=8):
 O=Vector(p);A=Vector(axis).normalized();T=Vector((0,0,1)) if abs(A.z)<.92 else Vector((1,0,0))
 U=A.cross(T).normalized();W=A.cross(U).normalized()
 Vt=[]
 for i in range(n):
  d=U*m.cos(i*m.tau/n)+W*m.sin(i*m.tau/n)
  for j in range(k):
   t=j*m.tau/k;Vt.append(tuple(O+(R+r*m.cos(t))*d+r*m.sin(t)*A))
 add(C,name,ma,Vt,[(i*k+j,((i+1)%n)*k+j,((i+1)%n)*k+(j+1)%k,i*k+(j+1)%k) for i in range(n) for j in range(k)])
def text(C,name,body,p,size,ma=white,flat=False):
 cu=bpy.data.curves.new(name,'FONT');cu.body=body;cu.align_x='CENTER';cu.size=size;cu.extrude=.013;cu.resolution_u=4
 ob=bpy.data.objects.new(name,cu);C.objects.link(ob);ob.location=p;ob.rotation_euler=(0,0,0) if flat else (m.pi/2,0,0);ob.data.materials.append(ma)
def point(u,v,z=T):
 b=max(0,(u-57.8)/38.2)
 return (u,v-4.1734*b*max(0,1-v/40),z-max(0,(b-.7)/.3)*.8*max(0,(z+2)/8.8))
def floor(a,b,c,d,ma=ap,z=T,kind='Apron pavement'):
 up(apron,kind,ma,point(a,c,z),point(b,c,z),point(b,d,z),point(a,d,z))
def randpoly(C,name,ma,x,y,z,rx,ry):
 coords=[Vector((x+m.cos(i*m.tau/8)*rx*r.uniform(.64,1.10),y+m.sin(i*m.tau/8)*ry*r.uniform(.63,1.05),z)) for i in range(8)]
 for f in tessellate_polygon([coords]):
  up(C,name,ma,*[coords[i] if isinstance(i,int) else i for i in f])
def light(C,name,p,watts,color,typ='AREA',size=2,aim=(0,0,-1)):
 d=bpy.data.lights.new(name,typ);d.energy=watts;d.color=color
 if typ=='AREA':d.shape='DISK';d.size=size
 if typ=='SPOT':d.shadow_soft_size=size;d.spot_size=m.radians(104);d.spot_blend=.56
 ob=bpy.data.objects.new(name,d);C.objects.link(ob);ob.location=p;ob.rotation_euler=Vector(aim).to_track_quat('-Z','Y').to_euler()
 return ob
# Hard dimensions match the existing 399 m quay including the documented bend.
for i,u in enumerate(range(-303,96,7)):
 b=min(u+7,96)
 floor(u,b,0,3.55,con,T,'Salt-cured coping')
 floor(u,b,3.55,40,ap,T,'Textured, unshifted work lane')
 for lo,hi,c in [(-1.6,2.4,tide),(2.4,6.37,con),(6.37,6.80,steel)]:
  face(apron,'Panelled bulkhead and salt line',c,point(b,0,lo),point(u,0,lo),point(u,0,hi),point(b,0,hi))
 pole(apron,'Recessed bulkhead connection joint',steel,point(u,-.033,2.50),point(u,-.033,6.34),.043,n=6)
 for z in [3.15,5.91]:
  pole(apron,'Galvanized wall tie plates',oxide,point(u+.29,.006,z),point(u+.29,-.075,z),.084,n=8)
 floor(u+.20,min(b-.11,u+4.0),3.48,3.59,paint,T+.025,'Broken water hazard stripe')
 floor(u+.35,min(b-.13,u+3.33),24.36,24.49,stripe,T+.024,'Loading lane limit')
 if i%2==0:
  q=point(u+3.14,-.38,4.35);torus(apron,'Heavy rubber fender from old trawler tires',rubber,q,(0,1,0),.81,.20)
  for k in range(4):pole(apron,'Fender chains and hangers',dark,point(u+2.88+k*.17,-.43,5.18),point(u+2.92+k*.14,-.19,6.32),.036,n=5)
for u in range(-298,92,9):
 pole(apron,'Mooring bollards at original worker rope anchors',dark,point(u,1.05,T-.005),point(u,1.05,T+.58),.265,.23,n=14)
 pole(apron,'Salt-worn bollard caps',oxide,point(u,1.05,T+.55),point(u,1.05,T+.66),.34,.27,n=12)
for i in range(88):
 u=r.uniform(-294,91);v=r.uniform(5.5,35);q=point(u,v,T+.031);randpoly(apron,'Broken pools reflecting port lighting',puddle,*q,r.uniform(.36,2.65),r.uniform(.12,.83))
for i,(u,v) in enumerate(ref['berths']):
 floor(u-4.6,u+4.6,14.2,14.31,paint,T+.015,'Paint only: no obstacles on unload deck')
 text(apron,'Apron bay service number',('0'+str(i+1)),point(u,15.2,T+.039),1.85,stripe,True)
 du=u-14
 box(reference,'Existing unload destination (unchanged position)',steel,(du,21,T+.90),(5,4,1.80))
 box(reference,'Existing unload destination lid',dark,(du,21,T+1.88),(4.5,3.55,.16))
 for s in (-1,1):
  floor(du-3.1,du+3.1,21+s*2.7-.036,21+s*2.7+.036,paint,T+.019,'Original unloading bin boundary')
# Stage-only ground steps back from the preexisting navigation-facing 40 m strip.
for i,u in enumerate(range(-304,101,12)):
 b=min(105,u+12)
 floor(u,b,40,62,con,6.77,'Rear industrial pavement platform')
 floor(u,b,60.5,71,roadM,6.821,'Interpretation of Ballyhoo Road')
 floor(u+.6,min(b-.2,u+3.4),65.44,65.57,paint,6.849,'Haul road interrupted paint')
 pole(apron,'Industrial road border curb',(con),point(u,60.45,6.85),point(b,60.45,6.85),.11,.11,n=6)
# Long, layered fish-processing buildings and working shed frontages are entirely behind v=26.
def warehouse(label,u,v,W,D,H,peak,ma,kind,sign,roofMat=roof):
 F=v-D*.5
 assert F>=26
 base=6.83
 G=plants
 box(G,label+' concrete raised foundation',con,(u,v,base+.22),(W+.27,D+.34,.44))
 box(G,label+' inner wall and main bay',dark,(u,v,base+H*.5),(W-.23,D-.28,H))
 for side in (-1,1):
  y=v+side*D/2
  for x in range(int(u-W/2)+1,int(u+W/2),1):
   box(G,label+' weathered vertical seams',ma,(x,y+side*.045,base+(H+.12)/2),(.087,.139,H-.24))
  for j in range(0,int(W/6)):
   center=u-W/2+3.02+j*6.0
   cm=ma if j%5 else panels[(kind+1)%len(panels)]
   box(G,label+' individually replaced panel bays',cm,(center,y,base+H*.59),(5.94,.075,H*.79))
   box(G,label+' saline lower drip edge',oxide,(center,y+side*.080,base+.42),(5.94,.135,.18))
   for k in range(3):
    windowX=center-1.42+k*1.41
    if j%3!=0 or side<0:
     box(G,label+' clerestory casing',steel,(windowX,y+side*.097,base+H*.79),(1.3,.114,.73))
     box(G,label+' glazing',intGlow if (j*7+k)%17==2 and side<0 else glass,(windowX,y+side*.160,base+H*.79),(1.15,.036,.59))
 if kind!=1:ridge=v+.6
 else:ridge=v+2.8
 for side in (-1,1):
  y=v+side*(D*.5+.58);z=base+H+.09
  up(G,label+' weathered roof',roofMat,(u-W/2-.48,y,z),(u+W/2+.48,y,z),(u+W/2+.48,ridge,z+peak),(u-W/2-.48,ridge,z+peak))
  pole(G,label+' continuous gutter',steel,(u-W/2-.56,y,z-.045),(u+W/2+.56,y,z-.045),.120,n=8)
  for x in range(int(u-W/2),int(u+W/2),2):
   pole(G,label+' standing-seam flashing',pale,(x,y,z+.065),(x,ridge,z+peak+.065),.020,n=5)
 for x in [u-W/2,u+W/2]:
  box(G,label+' cladding sidings',ma,(x,v,base+H*.55),(.19,D-.10,H-.10))
  face(G,label+' rough gable end',ma,(x,F,base+H+.07),(x,v+D/2,base+H+.07),(x,ridge,base+H+peak+.11))
  pole(G,label+' drainpipe',steel,(x,F-.31,base+.25),(x,F-.31,base+H-.52),.095)
  for i in range(6):
   z=base+1.13+i*(H-1)/7
   box(G,label+' drain bracket',pale,(x,F-.311,z),(.20,.20,.10))
 # Recessed roll-up loading bays / roof canopies, yellow protectors, painted bay number plates.
 for i in range(max(2,round(W/14))):
  x=u+(i-(max(2,round(W/14))-1)*.5)*12
  doorZ=base+2.12
  box(G,label+' loading door surround',dark,(x,F-.13,doorZ),(4.08,.14,4.1))
  box(G,label+' loading door leaf',pale,(x,F-.23,doorZ+.07),(3.75,.105,3.80))
  for j in range(17):box(G,label+' visible door louvers',steel,(x,F-.289,base+.28+j*.221),(3.75,.03,.044))
  box(G,label+' head shelter',roofMat,(x,F-.92,base+4.36),(4.97,1.79,.16))
  for s in (-1,1):
   pole(G,label+' canopy diagonal braces',steel,(x+s*2.16,F-.15,base+3.85),(x+s*2.16,F-1.78,base+4.31),.047)
   pole(G,label+' steel apron bollards',gold,(x+s*2.59,F-.85,base),(x+s*2.59,F-.85,base+1.17),.125)
  text(G,label+' bay number',str(i+1).zfill(2),(x,F-.18,base+4.53),.78,stripe)
  if i%2==0:
   box(G,label+' lamp cast mount',dark,(x+2.88,F-.214,base+4.45),(.66,.36,.25))
   box(G,label+' warm hooded wall lantern',warm,(x+2.88,F-.315,base+4.32),(.45,.19,.11))
   light(stage,label+' warm wall pool',(x+2.88,F-.71,base+4.30),1760,(1,.69,.40),'SPOT',.34,(0,-.17,-1))
 for dX in [-W*.24,W*.29]:
  for s in (0,1):
   X=u+dX+s*2.22;Y=v+D*.22;ZZ=base+H+peak-.30
   box(G,label+' rooftop condenser unit',pale,(X,Y,ZZ+.63),(1.66,1.22,1.22))
   for j in range(6):
    box(G,label+' condenser fan louvers',dark,(X,Y-.621,ZZ+.15+j*.156),(1.46,.036,.057))
 if sign:
  box(G,label+' primary identification panel',dark,(u,F-.12,base+H-.42),(min(W*.7,23.5),.17,1.67))
  text(G,label+' title',sign,(u,F-.221,base+H-.91),.986,stripe)
warehouse('North cold store',-21,43,43,24,8.65,3.52,panels[0],0,'DUTCH HARBOR  /  COLD STORAGE')
warehouse('Red processing plant',-92,48,54,30,11.50,2.65,panels[1],1,'BERING SEA  /  RECEIVING')
warehouse('Port repairs and machinery',36,44,40,25,9.17,2.24,panels[2],2,'PORT MECHANICAL')
warehouse('South pack-out',-166,47,63,26,10.22,3.0,panels[3],3,'WAREHOUSE  04')
warehouse('Outer night-shift warehouse',-250,46,74,25,8.71,2.87,panels[0],0,'')
warehouse('Utility dispatch annex',75,38,27,19,6.3,1.9,panels[3],3,'DISPATCH')
# Tanks sit in independent concrete bunds with ladder cage/vents and flat transfer piping.
def tank(u,v,R,H,i):
 z=6.85;C=wares
 pole(C,'Tank floor concrete ring',con,(u,v,z),(u,v,z+.26),R+.36,R+.29,n=28)
 pole(C,'Steel tank walls',pale,(u,v,z+.23),(u,v,z+H),R,R,n=36)
 pole(C,'Subtle conical tank head',white,(u,v,z+H),(u,v,z+H+.74),R+.06,.31,n=36)
 for h in [.42,H*.34,H*.65,H-.12]:
  pole(C,'Tank circumferential seam welds',steel,(u,v,z+h),(u,v,z+h+.044),R+.022,n=36)
 for s in (-1,1):
  pole(C,'Tank access ladder rail',steel,(u+s*.29,v-R-.13,z+.20),(u+s*.29,v-R-.13,z+H+.42),.037)
 for k in range(int(H/.32)):
  pole(C,'Tank access ladder rungs',steel,(u-.29,v-R-.14,z+.30+k*.32),(u+.29,v-R-.14,z+.30+k*.32),.025,n=7)
 for h in [H*.48,H*.72,H*.91]:
  torus(C,'Tank ladder cage guard ring',steel,(u,v-R-.14,z+h),(0,0,1),.43,.031,n=11,k=5)
 text(C,'Tank number',str(i),(u+.1,v-R-.015,z+H*.57),1.15,red)
 pole(C,'Pump return riser',oxide,(u+R+.28,v,z+.30),(u+R+.28,v,z+H*.8),.106)
for i,(u,v,R,H) in enumerate([(-53,38,3.19,7.8),(-44.5,39.4,3.42,8.9),(-56,47,3.74,9.5),(-47.5,48.5,3.14,8.7),(-208,51,4.37,9.0),(-217.5,49,4.38,9.3),(-206,37,3.52,7.6)],1):tank(u,v,R,H,i)
for u,v,L in [(-49.6,33.2,20.6),(-213,31.7,30.4)]:
 box(wares,'Tank manifold concrete containment curb',con,(u,v,7.07),(L,.32,.53))
 for yy,ma in [(.65,oxide),(1.21,steel)]:
  pole(wares,'Transfer manifold colour-coded pipes',ma,(u-L/2,v+yy,7.76),(u+L/2,v+yy,7.76),.112)
  for i in range(5):pole(wares,'Manifold standoff',steel,(u-L*.42+i*L*.2,v+yy,T),(u-L*.42+i*L*.2,v+yy,7.77),.067)
# Existing lane is kept empty of new collision objects. Small additions begin rear of v=26.
def container(u,v,L,level,ma,angle=0):
 z=T+level*2.66
 box(wares,'Container frames',dark,(u,v,z+1.29),(L+.12,2.52,2.57),angle)
 box(wares,'Steel freight containers',ma,(u,v,z+1.29),(L,2.46,2.45),angle)
 for i in range(0,int(L/.39)):
  x=u-L/2+.21+i*.39
  for s in [-1,1]:box(wares,'Container corrugated sides',ma,(x,v+s*1.253,z+1.29),(.098,.119,2.27))
 for f in [-.79,-.26,.27,.80]:
  pole(wares,'Vertical freight door lock rods',steel,(u+L*.501,v+f,z+.14),(u+L*.501,v+f,z+2.44),.035,n=6)
  box(wares,'Freight door latches',pale,(u+L*.503,v+f,z+.71),(.045,.20,.051))
for a in [(-209,55,12.2,0,red),(-209,55,12.2,1,panels[2]),(-219,42,6.2,0,roof),(-216,56,6.2,0,oxide),(-205,58.4,7.6,0,panels[2]),(-194,56,6.2,0,pale),(-57,55,9.2,0,oxide),(-45,56,8,0,panels[2]),(14,48,6.1,0,pale),(16,51.5,9.0,0,red),(45,60,6.1,0,oxide),(83,52,9.2,0,red),(91,55,6.2,0,pale)]:container(*a)
def pallet(u,v,h=0,ma=wood):
 Z=T+h
 for i in range(5):box(wares,'Pallet ash boards',ma,(u,v-.49+i*.243,Z+.16),(1.43,.20,.083))
 for i in (-.53,0,.53):box(wares,'Pallet reinforcement feet',wood,(u+i,v,Z+.07),(.20,1.18,.13))
def tote(u,v,h=0,ma=panels[2]):
 pallet(u,v,h)
 Z=T+h
 box(wares,'Large fish totes',ma,(u,v,Z+.61),(1.35,1.13,.91))
 box(wares,'Tote pressed lid',ma,(u,v,Z+1.07),(1.41,1.17,.07))
 for i in [-.46,-.20,.20,.46]:box(wares,'Tote stiffeners',pale,(u+i,v-.570,Z+.63),(.039,.075,.68))
for i in range(30):
 X=r.choice([-275,-236,-194,-162,-130,-62,-35,-6,82])+r.uniform(-3.2,3.1);Y=r.uniform(27.1,28.6)
 if i%3==0:tote(X,Y,0,r.choice(panels))
 else:pallet(X,Y)
def truck(name,u,v,trailer=False):
 # Park wholly out of crane, dockhands and approach footprint.
 C=wares
 z=T;L=9.85 if trailer else 4.65
 box(C,name+' steel chassis',dark,(u,v,z+.74),(L,2.48,.46))
 Fu=u+(L/2)-1.12
 box(C,name+' body',pale,(Fu,v,z+1.42),(2.66,2.51,1.54))
 box(C,name+' roof and cab',pale,(Fu-.19,v,z+2.57),(1.90,2.41,.84))
 for s in [-1,1]:
  box(C,name+' cab glazing',glass,(Fu-.12,v+s*1.207,z+2.53),(1.32,.052,.50))
  box(C,name+' side mirror',steel,(Fu+.59,v+s*1.43,z+2.57),(.14,.20,.32))
  box(C,name+' lamp',warm,(Fu+1.25,v+s*.85,z+1.26),(.052,.37,.22))
  for x in ([u-L/2+1.2,u-L/2+2.52,Fu+.62] if trailer else [u-1.38,u+1.43]):
   pole(C,name+' tire',(rubber),(x,v+s*1.05,z+.62),(x,v+s*1.34,z+.62),.61,.61,n=19)
   pole(C,name+' hub',pale,(x,v+s*1.35,z+.62),(x,v+s*1.38,z+.62),.30,.30,n=15)
 box(C,name+' windscreen',glass,(Fu+.78,v,z+2.57),(.054,1.94,.52))
 if trailer:
  box(C,name+' insulated refrigerated body',panels[0],(Fu-3.85,v,z+2.26),(6.55,2.62,2.93))
  box(C,name+' compressor grille',steel,(Fu-.61,v,z+2.94),(.062,1.8,.46))
  for i in range(0,6):box(C,name+' freight panel seams',pale,(Fu-6.7+i*1.09,v-1.33,z+2.24),(.078,.062,2.68))
 else:
  box(C,name+' open bed',panels[2],(Fu-1.82,v,z+1.07),(2.09,2.15,.45))
truck('White freezer rigid truck',-101,27.15,True)
truck('Facility technician pickup',-28,32,False)
truck('Packaging shuttle',-179,28.3,True)
truck('Overhaul contractor pickup',48,28,False)
# Work lamps, dock-side pools, pale rust stains and silt are original material work.
for idx,u in enumerate([-286,-223,-156,-89,-22,50]):
 v=5.65; x,y,z=point(u,v,15.59)
 pole(wares,'Existing work light poles / unchanged positions',steel,point(u,v),point(u,v,15.73),.16,.11,n=10)
 pole(wares,'Outreach brackets',steel,point(u,v,15.57),point(u,4.43,15.58),.089,n=9)
 box(wares,'Sodium dock light fixtures',dark,point(u,4.43,15.51),(.77,.68,.26))
 box(wares,'Sodium lamp textured lens',warm,point(u,4.43,15.36),(.65,.55,.09))
 light(stage,'Quay sodium area pool',point(u,4.43,15.26),4900,(1,.71,.40),'SPOT',.46,(0,.27,-1))
# Bind exact existing models into a separate Blender collection, for physical-fit comparison only.
def fromBuffer(name):
 f=array('f');f.frombytes((ROOT/(name+'.float32')).read_bytes());return f
materials={}
def referenceMat(key):
 if key not in materials:
  rgb,rough,emit=key[:3],key[3],key[4]
  if max(rgb)>.68 and (rgb[0]-rgb[2])>.23:
   col=(rgb[0]*.78,rgb[1]*.70,rgb[2]*.74)
  else:col=tuple(v**1.49 for v in rgb)
  materials[key]=mat('Live mesh reference '+str(key),col,rough,.16 if rough<.7 else .08,max(0,emit)*.65)
 return materials[key]
def instantiate(name,arr,wrap=lambda x,y,z:(x,z,y)):
 # Vertex-sharing weld uses the authored live shape and original triangle order corrected for handedness.
 mats=[];idx=[];verts=[];fs=[];seen={};nmap={}
 for i in range(0,len(arr),33):
  t0=tuple(round(a,3) for a in arr[i+6:i+11])
  ma=referenceMat(t0)
  if ma not in nmap:nmap[ma]=len(mats);mats.append(ma)
  row=[]
  for j in [i,i+22,i+11]:
   q=tuple(round(a,5) for a in wrap(*arr[j:j+3]))
   if q not in seen:seen[q]=len(verts);verts.append(q)
   row.append(seen[q])
  if len(set(row))!=3:continue
  fs.append(row);idx.append(nmap[ma])
 me=bpy.data.meshes.new(name);me.from_pydata(verts,[],fs);me.update()
 ob=bpy.data.objects.new(name,me);reference.objects.link(ob)
 for ma in mats:me.materials.append(ma)
 for f,i in zip(me.polygons,idx):f.material_index=i
 return ob
mast=fromBuffer('crane-mast');head=fromBuffer('crane-head');boom=fromBuffer('crane-boom');hook=fromBuffer('crane-hook')
for i,c in enumerate(ref['cranes']):
 u=c['base'][0];p=(u,8,24)
 # Show one crane swung to the original receiving-bin XY; other live crane poses are idle.
 target=c['drop'] if i==0 else c['pickup']
 a=m.atan2(target[1]-p[1],target[0]-p[0]);co,si=m.cos(a),m.sin(a);stretch=m.dist(p[:2],target[:2])/3
 instantiate('Live crane '+str(i+1)+' fixed foundation',mast,lambda x,y,z:(u+x,8+z,y))
 instantiate('Live crane '+str(i+1)+' head',head,lambda x,y,z:(u+x*co-z*si,8+x*si+z*co,24+y))
 instantiate('Live crane '+str(i+1)+' articulated boom',boom,lambda x,y,z:(u+x*stretch*co-z*si,8+x*stretch*si+z*co,24+y))
 q=(target[0],target[1],13 if i==0 else 18)
 pole(wares,'Reference hoist steel cable',steel,target,(q[0],q[1],q[2]+1.1),.035,n=7)
 instantiate('Live crane '+str(i+1)+' hook reference',hook,lambda x,y,z:(q[0]+x*co-z*si,q[1]+x*si+z*co,q[2]+y))
bot=instantiate('Live Nordvind at working berth (reference)',fromBuffer('vessel-nordvind'),lambda x,y,z:(x,-12+z,y))
for v0 in [-13.9,-12.1]:
 pole(wares,'Mooring cord from reference vessel',dark,(-8.1,v0,2.8),(-19,1.05,7.21),.029,n=7)
 pole(wares,'Mooring cord from reference vessel',dark,(8.1,v0,2.8),(15,1.05,7.21),.029,n=7)
# Use the existing in-game DEM as reference mesh, with local platform grade unchanged.
gr=ref['grid']
def pH(pt,edge=False):
 x,y,z=pt
 if z is None:return (x,y,-1.7)
 if -310<x<107 and 0<y<88:return (x,y,min(6.6,max(1.05,z-.1)))
 return (x,y,z if z>0 else 1.12)
vs=[pH(p) for row in gr for p in row];edges=len(gr[0]);faces=[]
for i in range(len(gr)-1):
 for j in range(edges-1):
  points=[gr[i][j],gr[i+1][j],gr[i+1][j+1],gr[i][j+1]]
  wet=sum(p[2] is None for p in points)
  if wet>=3:continue
  k=i*edges+j;faces.append((k,k+edges,k+edges+1,k+1))
add(shore,'Reference Unalaska coastline and 3DEP terrain',mount,vs,faces)
# Irregular basalt where the concrete quay meets the natural bank, not a row of clones.
for u0,u1 in [(-345,-305),(96,131)]:
 for u in range(u0,u1):
  for j in range(4):
   x=u+r.uniform(-.27,.54);y=1.3+j*1.3+r.uniform(-.3,.5);z=1.15+j*1.07
   radius=r.uniform(.65,1.58);n=r.choice([5,6,7]);a=r.random()*m.tau
   pts=[(x+m.cos(a+k*m.tau/n)*radius*sc*r.uniform(.7,1.18),y+m.sin(a+k*m.tau/n)*radius*sc*r.uniform(.65,1.21),z+hh+r.uniform(-.28,.27)) for sc,hh in [(1,-.23),(.72,.76*radius)] for k in range(n)]
   add(shore,'Weathered basalt bank-to-quay transition',r.choice(rocks),pts,[(k,(k+1)%n,(k+1)%n+n,k+n) for k in range(n)]+[tuple(range(n,2*n))])
sea=mat('Bering inlet — original layered water',(.021,.071,.091),.22,.19)
N=sea.node_tree.nodes;L=sea.node_tree.links;P=N.get('Principled BSDF');tc=N.new('ShaderNodeTexCoord')
scale=N.new('ShaderNodeVectorMath');scale.operation='MULTIPLY';scale.inputs[1].default_value=(.44,1.55,1);L.new(tc.outputs['Object'],scale.inputs[0])
no=N.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=.47;no.inputs['Detail'].default_value=4;no.inputs['Roughness'].default_value=.66;L.new(scale.outputs[0],no.inputs['Vector'])
b=N.new('ShaderNodeBump');b.inputs['Strength'].default_value=.41;b.inputs['Distance'].default_value=.28;L.new(no.outputs['Fac'],b.inputs['Height']);L.new(b.outputs[0],P.inputs['Normal'])
P.inputs['Coat Weight'].default_value=.26
box(shore,'Preview ocean only',sea,(-120,0,-.15),(9000,9000,.20))
foam=mat('Thin refractive foam over black water',(.33,.46,.445),.51,.02,grain=.72,scale=1.35)
for i in range(214):
 u=r.uniform(-294,90);y=r.uniform(-1.14,-.18);p=point(u,y,-.040);randpoly(shore,'Broken foam traces, waterline only',foam,*p,r.uniform(.22,1.54),r.uniform(.018,.10))
for (C,name,ma),(X,F) in V.items():
 if not F:continue
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(X,[],F);mesh.update()
 ob=bpy.data.objects.new(name,mesh);C.objects.link(ob);mesh.materials.append(ma)
 if name.startswith('Reference Unalaska'):
  for p in mesh.polygons:p.use_smooth=True
# Fogbox is deliberately subtle: distance fades, main apron retains contrast.
fog=mat('Near-saturated marine haze',(.33,.47,.54))
n=fog.node_tree.nodes;L=fog.node_tree.links;pr=n.new('ShaderNodeVolumeScatter');pr.inputs['Density'].default_value=.00031;pr.inputs['Color'].default_value=(.53,.61,.69,1);pr.inputs['Anisotropy'].default_value=.16
L.new(pr.outputs[0],n.get('Material Output').inputs['Volume']);n.remove(n.get('Principled BSDF'))
bpy.ops.mesh.primitive_cube_add(size=2, location=(0,900,175))
F=bpy.context.object;F.name='Preview-only Aleutian marine haze';F.dimensions=(5200,5200,850);F.data.materials.append(fog)
for cc in list(F.users_collection):cc.objects.unlink(F)
stage.objects.link(F)
scene=bpy.context.scene;scene.world=bpy.data.worlds.new('Early winter coastal dusk')
scene.world.use_nodes=True;N=scene.world.node_tree.nodes;L=scene.world.node_tree.links
bg=N.get('Background');bg.inputs['Strength'].default_value=.46
# A bright marine horizon under blue-gray overcast, contrasted with a late-break sun.
co=N.new('ShaderNodeTexCoord');sp=N.new('ShaderNodeSeparateXYZ');L.new(co.outputs['Normal'],sp.inputs[0])
mp=N.new('ShaderNodeMapRange');mp.inputs['From Min'].default_value=-.3;mp.inputs['From Max'].default_value=.14;L.new(sp.outputs['Z'],mp.inputs[0])
ramp=N.new('ShaderNodeValToRGB');E=ramp.color_ramp.elements;E[0].color=(.16,.22,.31,1);E[1].color=(.67,.66,.60,1)
L.new(mp.outputs[0],ramp.inputs[0]);L.new(ramp.outputs[0],bg.inputs['Color'])
S=light(stage,'Cloudbreak oblique coastal sun',(0,0,0),1.8,(1,.83,.68),'SUN',0,(.37,.78,-.60));S.data.angle=.13
light(stage,'Cold sky softbox',(-65,-95,105),196000,(.63,.81,1),'AREA',122,(0,.32,-1))
def camera(name,p,at,focal):
 d=bpy.data.cameras.new(name);d.lens=focal;d.clip_end=12500
 o=bpy.data.objects.new(name,d);stage.objects.link(o);o.location=p;o.rotation_euler=(Vector(at)-o.location).to_track_quat('-Z','Y').to_euler();return o
front=camera('A • Working quay from water',(-38,-81,22),(-1,23,17.0),40)
context=camera('B • Entire industrial frontage',(-232,-259,113),(-77,38,30.0),38)
scene.render.engine='CYCLES';scene.cycles.samples=36;scene.cycles.use_denoising=True
scene.render.resolution_x=1728;scene.render.resolution_y=1008;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.view_settings.view_transform='AgX';scene.camera=front
scene['world_anchor']=str(ref['quay']);scene['quay_u_v_berths']=str(ref['berths'])
scene['safe_clearance']='Decorative industrial solids begin at v >= 25.6m. Original crane/destination/lamps read from live for preview only.'
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'Dutch-Harbor-Working-Quay.blend'),compress=True)
for C,n in [(front,'Dutch-Harbor-01-Working-Quay.png'),(context,'Dutch-Harbor-02-Industrial-Frontage.png')]:
 scene.camera=C;scene.render.filepath=str(ROOT/n);bpy.ops.render.render(write_still=True)
