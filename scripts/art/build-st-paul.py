"""Original St. Paul WGS84 Blender art. No external imagery used as a texture.
Run: blender -b --python build-st-paul.py. Stage water/land are preview only."""
import bpy, math, random, json, struct, base64, sys, array
from pathlib import Path
from mathutils import Vector
from mathutils.geometry import tessellate_polygon, delaunay_2d_cdt
M=math
random.seed(108)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def coll(name):
 c=bpy.data.collections.new(name);bpy.context.scene.collection.children.link(c);return c
coast=coll('01 PREVIEW ONLY • shore and lagoon')
port=coll('02 GAME • breakwaters / docks / harbor yard')
town=coll('03 GAME • inland roads and town')
water=coll('04 PREVIEW ONLY • water and lighting')
def tocoll(o,c):
 for old in list(o.users_collection):old.objects.unlink(o)
 c.objects.link(o)
def mat(name,c,r=.75,m=0,emit=0,grain=0):
 a=bpy.data.materials.new(name);a.diffuse_color=(*c,1);a.use_nodes=True
 n=a.node_tree.nodes; l=a.node_tree.links; p=n.get("Principled BSDF")
 for k,v in [('Base Color',(*c,1)),('Roughness',r),('Metallic',m),('Emission Strength',emit)]: p.inputs[k].default_value=v
 p.inputs['Emission Color'].default_value=(*c,1);a['gameEmit']=emit
 if grain:
  noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=1.6;noise.inputs['Detail'].default_value=3.0
  tc=n.new('ShaderNodeTexCoord');l.new(tc.outputs['Geometry'] if 'Geometry' in tc.outputs else tc.outputs['Object'],noise.inputs['Vector'])
  stop=n.new('ShaderNodeValToRGB')
  for e,f in zip(stop.color_ramp.elements,(1-grain,1+grain)):e.color=(*[min(1,x*f) for x in c],1)
  l.new(noise.outputs['Fac'],stop.inputs['Fac']);l.new(stop.outputs[0],p.inputs['Base Color'])
  b=n.new('ShaderNodeBump');b.inputs['Strength'].default_value=.16;b.inputs['Distance'].default_value=.13;l.new(noise.outputs['Fac'],b.inputs['Height']);l.new(b.outputs[0],p.inputs['Normal'])
 return a
concrete=mat('Weathered pale concrete',(.42,.405,.36),grain=.19)
pavement=mat('Gravel shoulders / cold aggregate',(.24,.205,.168),grain=.32)
asphalt=mat('Warehouse St, wet grey asphalt',(.119,.122,.12),.74,grain=.14)
edge=mat('Road shoulder',(.230,.213,.180),.85)
yellow=mat('Safety oxide yellow',(.72,.40,.05),.63)
white=mat('Reflective highway paint & sign letters',(.82,.80,.69),.51)
rubber=mat('Old dock fender',(.031,.035,.038),.88)
darkmetal=mat('Galvanized pilings',(.151,.169,.177),.49,.51)
rust=mat('Salt-stained reddish hardware',(.198,.076,.044),.81,grain=.23)
glass=mat('Storm glass',(.055,.105,.133),.21,.39)
redPaint=mat('Harbor red paint',(.44,.07,.045),.52)
greenPaint=mat('Jetty green paint',(.048,.36,.25),.5)
redGlow=mat('Harbor light red',(.92,.09,.04),.32,0,2.1)
greenGlow=mat('Harbor light green',(.10,.82,.22),.32,0,1.9)
lamp=mat('Work-lamp amber',(.93,.68,.32),.45,0,1.1)
houseWalls=[mat('Vinyl siding '+n,c,.73,grain=.09) for n,c in [('cream',(.53,.49,.40)),('sage',(.25,.34,.28)),('blue',(.17,.28,.39)),('rust',(.42,.22,.14)),('off-white',(.59,.61,.55)),('teal',(.19,.36,.36))]]
roofs=[mat('Metal roof '+str(i),c,.62,grain=.18) for i,c in enumerate([(.30,.12,.08),(.20,.24,.28),(.18,.26,.33),(.45,.46,.39),(.26,.26,.23),(.40,.27,.12)])]
warehouse=mat('Trident weathered silver corrugated siding',(.51,.52,.47),.62,grain=.16)
roofPale=[mat('Trident pale roof '+str(i),c,.67,grain=.10) for i,c in enumerate([(.67,.69,.65),(.83,.82,.74),(.70,.72,.69),(.49,.54,.53)])]
tin=mat('Pale galvanized seams',(.48,.51,.51),.6,.18)
slate=[mat('Basalt riprap '+str(i),c,.89,grain=.16) for i,c in enumerate([(.118,.132,.133),(.17,.18,.17),(.21,.22,.205),(.25,.24,.207),(.137,.151,.166)])]
tundra=[mat('Tundra / summer grass '+str(i),c,.98,grain=.3) for i,c in enumerate([(.24,.278,.141),(.25,.265,.162),(.29,.27,.177),(.133,.194,.134),(.218,.24,.143)])]
# Official city G3 existing plan north orientation calibrated with measured USCG Lights 3/4.
P=(-170.28531682963708,57.12556570049353)
center=complex(891.2,-590.7)
cal=0.8498904762511549*complex(M.cos(M.radians(-.185858016)),M.sin(M.radians(-.185858016)))
def plan(px,py):
 v=(complex(px,-py)-center)*cal;return v.real,v.imag
def sat(px,py): return plan(689+(px-316)/.397,264+(py-399)/.397)
def geo(lon,lat):return ((lon-P[0])*111320*M.cos(M.radians(P[1])),(lat-P[1])*111132)
data=json.loads(Path('st-paul-dem.mjs').read_text().split('=',1)[1].strip().rstrip(';'))
dem=array.array('H');dem.frombytes(base64.b64decode(data['data']))
if sys.byteorder!='little':dem.byteswap()
ENC=json.loads(Path('st-paul-terrain.json').read_text())
def lonlat(x,y):return P[0]+x/(111320*M.cos(M.radians(P[1]))),P[1]+y/111132
def sampleDem(x,y):
 lon,lat=lonlat(x,y);w=data['width'];h=data['height']
 ix=max(0,min(w-1.00001,(lon-data['west'])/(data['east']-data['west'])*w-.5))
 iy=max(0,min(h-1.00001,(data['north']-lat)/(data['north']-data['south'])*h-.5))
 a=int(ix);b=int(iy);u=ix-a;v=iy-b;p=b*w+a
 return ((dem[p]*(1-u)+dem[p+1]*u)*(1-v)+(dem[p+w]*(1-u)+dem[p+w+1]*u)*v)*.25
def ztown(x,y):
 wx=x*1.085; s=-y*1.00169
 g=max(4.2,min(22,4.2+max(0,s-120)*.012+max(0,x-160)*.009))
 t=min(1,max(0,(M.hypot(wx,s)-125)/165));t=t*t*(3-2*t)
 return g*(1-t)+max(4.2,sampleDem(x,y))*t
def zland(x,y):
 # Give the engineered harbor floor clearance for asphalt, gravel and concrete.
 for ring in globals().get('PADS',()):
  inside=False
  for a,b in zip(ring,ring[1:]+ring[:1]):
   if (a[1]>y)!=(b[1]>y) and x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]:inside=not inside
  if inside:return 3.80
 if M.hypot(x*1.085,y)<300:return ztown(x,y)-.25
 return ztown(x,y)
def lineframe(a,b):
 d=M.dist(a,b)
 if d<.0001:return 1,0,0
 return (b[0]-a[0])/d,(b[1]-a[1])/d,d
V={}
def add(c,name,m,vs,fs):
 k=(c,name,m); vv,ff=V.setdefault(k,([],[]));i=len(vv)
 vv.extend(vs);ff.extend(tuple(i+j for j in f) for f in fs)
def face(c,name,m,*points):return add(c,name,m,points,[tuple(range(len(points)))])
def up(c,name,m,*pts):
 a,b,k=[Vector(q) for q in pts[:3]]
 if (b-a).cross(k-a).z<0:pts=pts[::-1]
 return face(c,name,m,*pts)
def local(p,u,v,z=0,a=0):
 x,y=p;return (x+u*M.cos(a)-v*M.sin(a),y+u*M.sin(a)+v*M.cos(a),z)
def box(c,name,m,p,s,rz=0):
 x,y,z=p;dx,dy,dz=[i/2 for i in s]
 vs=[local((x,y),u,v,z+w,rz) for w in (-dz,dz) for u,v in [(-dx,-dy),(dx,-dy),(dx,dy),(-dx,dy)]]
 add(c,name,m,vs,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
def pole(c,name,m,a,b,r=.25,r2=None,n=9):
 orig=Vector(a); delta=Vector(b)-orig
 if delta.length<.0001:return
 q=delta.normalized();temp=Vector((0,0,1)) if abs(q.z)<.90 else Vector((0,1,0))
 v=q.cross(temp).normalized();w=q.cross(v).normalized()
 pts=[tuple((Vector(o)+R*(v*M.cos(i*2*M.pi/n)+w*M.sin(i*2*M.pi/n)))) for o,R in [(a,r),(b,r if r2 is None else r2)] for i in range(n)]
 add(c,name,m,pts,[tuple(range(n-1,-1,-1)),tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)])
def torus(c,name,m,p,axis,R,r,n=13,k=6):
 o=Vector(p); a=Vector(axis).normalized();w=a.cross(Vector((0,0,1))).normalized() if abs(a.z)<.90 else Vector((1,0,0)); v=a.cross(w).normalized()
 pts=[]
 for i in range(n):
  b=2*M.pi*i/n;d=w*M.cos(b)+v*M.sin(b)
  for j in range(k):
   t=2*M.pi*j/k;pts.append(tuple(o+(R+r*M.cos(t))*d+r*M.sin(t)*a))
 fs=[(i*k+j,((i+1)%n)*k+j,((i+1)%n)*k+(j+1)%k,i*k+(j+1)%k) for i in range(n) for j in range(k)]
 add(c,name,m,pts,fs)
def plates(c,name,m,P,z):
 coords=[Vector((x,y,z(x,y) if callable(z) else z)) for x,y in P]
 for tri in tessellate_polygon([coords]):
  up(c,name,m,*[(coords[q] if isinstance(q,int) else q) for q in tri])
def brush(c,name,m,pts,width,z):
 # continuous normalized width road ribbon, densely sampled for known grade
 samples=[pts[0]]
 for a,b in zip(pts,pts[1:]):
  steps=max(1,int(M.dist(a,b)/9))
  for i in range(1,steps+1):samples.append(tuple(a[j]+(b[j]-a[j])*i/steps for j in (0,1)))
 L=[];R=[]
 for i,p in enumerate(samples):
  tx,ty,_=lineframe(samples[max(0,i-1)],samples[min(len(samples)-1,i+1)])
  pa=(p[0]-ty*width/2,p[1]+tx*width/2);pb=(p[0]+ty*width/2,p[1]-tx*width/2)
  L.append((*pa,z(*pa) if callable(z) else z));R.append((*pb,z(*pb) if callable(z) else z))
 for i in range(len(samples)-1):
  face(c,name,m,L[i],R[i],R[i+1],L[i+1])
def rock(p,z,r):
 n=random.choice([5,6,7]);a=random.random()*6.28
 radii=[r*random.uniform(.72,1.14) for _ in range(n)]
 ring=lambda k,h:[(p[0]+M.cos(a+i*6.28/n)*radii[i]*k,p[1]+M.sin(a+i*6.28/n)*radii[i]*k,z+h+random.uniform(-.17,.17)*r) for i in range(n)]
 vs=ring(.82,-.28*r)+ring(1,.17*r)+ring(.54,.65*r)
 for row in [0,1]:
  for i in range(n):
   j=(i+1)%n;face(port,'Basalt armor stones',random.choice(slate),vs[row*n+i],vs[row*n+j],vs[(row+1)*n+j],vs[(row+1)*n+i])
 face(port,'Basalt armor stones',random.choice(slate),*vs[-n:])
def breakwater(name,px,crest,base,top,rock_density=1):
 pts=[plan(*p) for p in px]
 for A,B in zip(pts,pts[1:]):
  tx,ty,length=lineframe(A,B);n=(-ty,tx)
  for m,a,b in [(slate[1],1,-1),(slate[2],-1,1)]:
   def off(P,d,z):return (P[0]+n[0]*d,P[1]+n[1]*d,z)
   face(port,name,m,off(A,a*crest,top),off(B,a*crest,top),off(B,a*base,-1.2),off(A,a*base,-1.2))
  face(port,name,pavement,off(A,-crest,top),off(B,-crest,top),off(B,crest,top),off(A,crest,top))
  for i in range(int(length/(3.8/rock_density))):
   k=(i+.45)*length/max(1,int(length/(3.8/rock_density)));p=(A[0]+tx*k,A[1]+ty*k)
   for side in (-1,1):
    for row in [0.12,.52,.90]:
     dis=(crest+(base-crest)*row)*side+random.uniform(-.85,.85)
     rock((p[0]+n[0]*dis+random.uniform(-.63,.63),p[1]+n[1]*dis+random.uniform(-.63,.63)),top*(1-row)-.18,random.uniform(1.05,2.3)*(1+row*.48))
 for x,y in [pts[0],pts[-1]]:
  for i in range(14):
   a=random.random()*6.28;r=random.uniform(crest*.65,base+1)
   rock((x+M.cos(a)*r,y+M.sin(a)*r),top*(1-r/(base+4))-.12,random.uniform(1.5,2.6))
 return pts
breakwater('Western main rubble breakwater · 1,050 ft',[(684,253),(694,292),(725,385),(763,475),(800,565),(829,653),(857,737)],6.4,16.3,4.35)
breakwater('Entrance detached rubble breakwater · 1,000 ft',[(906,265),(963,261),(1031,252),(1125,242),(1221,232)],5.4,12.4,3.8)
breakwater('Inner small-craft breakwater · 435 ft',[(1240,751),(1253,709),(1271,664),(1285,614)],2.9,6.2,2.2)
breakwater('Lagoon channel detached reef · 160 ft',[(1355,537),(1378,548),(1402,562)],2.5,6.0,1.3)
# Thin submerged training dikes show through the water only as dark rubble.
for name,pts in [('Sediment management training sill',[(1005,257),(1074,330),(1150,405),(1255,496)]),('Curved lagoon training sill',[(1206,245),(1175,276),(1160,306),(1160,348),(1177,400),(1220,465),(1255,496)])]:
 brush(port,name,slate[0],[plan(*p) for p in pts],5,-.33)
# The west apron widens around the office and water-end industrial building.
PADS=[[plan(*p) for p in ring] for ring in [
 [(664,254),(691,236),(725,264),(775,390),(825,492),(875,552),(894,622),(942,640),(987,655),(1065,680),(1110,698),(1145,722),(1200,729),(1231,745),(1330,768),(1395,803),(1300,859),(1150,838),(1070,828),(972,796),(882,800),(826,719),(786,628),(749,529),(711,428),(676,336)],
 [(1155,731),(1230,747),(1312,775),(1395,813),(1423,853),(1398,917),(1276,912),(1210,856),(1151,836)]
]]
Path('st-paul-art-aprons.json').write_text(json.dumps({'axes':['east','north'],'anchor':P,'flatGrade':3.80,'pads':PADS},indent=2))
plates(port,'Main harbor gravel apron',pavement,[plan(*p) for p in [(667,257),(692,239),(708,258),(766,399),(814,496),(862,557),(878,624),(934,641),(986,658),(1060,682),(1105,701),(1139,724),(1198,733),(1225,750),(1322,777),(1380,807),(1290,854),(1140,830),(1080,818),(977,787),(888,793),(834,714),(795,624),(762,536),(722,432),(683,338)]],4.08)
plates(port,'Eastern repair yard gravel',pavement,[plan(*p) for p in [(1162,733),(1230,749),(1312,779),(1390,816),(1420,848),(1392,913),(1280,903),(1218,853),(1160,834)]],4.07)
baseZ=4.2
def dock(name,A,B,depth,z=baseZ,material=concrete,detail=True):
 # Positive right of p94 NW–SE axis is the landside, in the Blender east/north frame.
 a,b=plan(*A),plan(*B);tx,ty,L=lineframe(a,b); angle=M.atan2(ty,tx);nx,ny=ty,-tx
 v=Vector(a); w=Vector(b)
 def q(u,to=0,h=z):return (a[0]+tx*u+nx*to,a[1]+ty*u+ny*to,h)
 P=[q(0),q(L),q(L,depth),q(0,depth)]
 up(port,name,material,*P)
 if name in ['CITY SOUTH DOCK • SERVICE ONLY','TDX Trident industrial quay, scenery only']:
  # Existing fixed wharf joins the crushed-stone apron on its landside edge.
  up(port,name+' landside tie-in',pavement,q(0,depth,z-.025),q(L,depth,z-.025),q(L+3,depth+15,z-.055),q(-3,depth+15,z-.055))
 for k in range(4):
  m=k if k<2 else k; i=(k+1)%4; at,bt=P[k],P[i]
  face(port,name,concrete,at,bt,(bt[0],bt[1],z-1.0),(at[0],at[1],z-1.0))
 for u in range(1,round(L),7):
  if not detail:break
  p=q(u,-.19,z-.48);box(port,name+' timbers',darkmetal,p,(1.05,.42,3.3),angle)
  if u%2:
   pole(port,name+' concrete pile',concrete,q(u,1.53,-1.05),q(u,1.53,z-.35),.29,.29,10)
   torus(port,name+' weathered tire fenders',rubber,q(u,-.51,z-.56),(-nx,-ny,0),.59,.18)
 for u in range(3,round(L),12):
  bt=q(u,1.12,z);pole(port,name+' mooring bollards',darkmetal,bt,q(u,1.12,z+.56),.20,.24,10)
  pole(port,name+' bollard cap',darkmetal,q(u,1.12,z+.49),q(u,1.12,z+.62),.32,.29,10)
 for u in range(0,round(L),7):
  a0=min(L,u+3.1)
  if a0>u:up(port,name+' broken safety stripe',yellow,q(u,.43,z+.018),q(a0,.43,z+.018),q(a0,.60,z+.018),q(u,.6,z+.018))
 return a,b,angle,q
a,b,da,city=dock('CITY SOUTH DOCK • SERVICE ONLY',(878.3,558.3),(904.1,623.1),12.8)
dock('City North cargo pier',(788,328),(803,361),12.6,4.08)
dock('City Pier 1',(835,498),(837,506),9,3.9)
dock('City Pier 2',(811,446),(816,454),9,3.9)
dock('TDX Trident industrial quay, scenery only',(950,630),(1044,664),15.9,4.0)
dock('West landing quay',(1092,713),(1134,730),13.1,3.48)
dock('Tribal repair quay',(1325,753),(1308,792),8,3.2)
# Floating slip system: main spine, spaced finger sections, cleats and visible pilings.
def floatwalk(a,b,w):
 A,B=plan(*a),plan(*b);dx,dy,le=lineframe(A,B); an=M.atan2(dy,dx)
 box(port,'Marina modular floats',darkmetal,(*[(A[i]+B[i])*.5 for i in (0,1)],.39),(le,w,.72),an)
 box(port,'Pale timber float decking',concrete,(*[(A[i]+B[i])*.5 for i in (0,1)],.80),(le,w*.94,.13),an)
 for i in range(1,int(le),6):
  x=A[0]+dx*i;y=A[1]+dy*i
  for s in (-1,1):
   a=(x-dy*w*.51*s,y+dx*w*.51*s)
   pole(port,'Small-boat guides',darkmetal,(*a,-.62),(*a,2.55),.18)
 for i in range(1,int(le),2):
  x=A[0]+dx*i;y=A[1]+dy*i
  box(port,'Timber float expansion seams',rubber,(x,y,.871),(.055,w*.92,.012),an)
floatwalk((1315,759),(1401,783),2.7)
floatwalk((1418,691),(1384,811),2.3)
for i in range(8):
 floatwalk((1413-i*4,703+i*13),(1430-i*4,708+i*13),1.2)
floatwalk((1378,648),(1369,672),2.0)
# east-side ramp against repair yard
r=[plan(*q) for q in [(1320,763),(1332,767),(1316,808),(1304,804)]]
up(port,'Angled concrete launch ramp',concrete,(*r[0],-.9),(*r[1],-.9),(*r[2],4.02),(*r[3],4.02))
# road ribbon and branching terminal yards
road_p=[(690,259),(702,311),(745,410),(778,502),(805,572),(833,644),(856,701),(888,744),(928,775),(975,791),(1050,798),(1137,817),(1228,837),(1350,821),(1475,774),(1498,710)]
brush(port,'Warehouse Street gravel shoulders',edge,[plan(*p) for p in road_p],13,4.405)
brush(port,'Warehouse Street asphalt from breakwater to town',asphalt,[plan(*p) for p in road_p],8.3,4.425)
# Georeferenced signposts and fixtures
for px,py,paint,glow in [(689,264,redPaint,redGlow),(907,265,greenPaint,greenGlow)]:
 p=plan(px,py);z=4.55
 box(port,'USCG AtoN concrete footing',concrete,(*p,z+.18),(2.3,2.3,.52))
 pole(port,'USCG jetty-light staff',paint,(*p,z),(*p,z+4.0),.16)
 pole(port,'USCG jetty-light lantern',glow,(*p,z+4.0),(*p,z+4.38),.25)
 box(port,'USCG jetty-light daymark',paint,(*p,z+2.6),(1.2,.12,1.18))
def lightpole(c,p,z=4.2,angle=0,h=8):
 base=(*p,z)
 pole(c,'Port sodium light masts',darkmetal,base,(*p,z+h),.135,.069)
 a=local(p,1.65,0,z+h,angle)
 pole(c,'Lamp outreach brackets',darkmetal,(*p,z+h-.12),a,.064)
 box(c,'Warm work lights',lamp,(a[0],a[1],a[2]-.10),(.63,.28,.17),angle)
for a0 in [(720,354),(798,513),(869,609),(948,650),(1052,691),(1165,735),(1275,803),(1380,813)]:
 lightpole(port,plan(*a0),4.24,-.31)
def gable(c,name,p,L,W,h,peak,z,ang,wall,roof,detail='house'):
 O=lambda u,v,w:local(p,u,v,z+w,ang)
 box(c,name+' siding',wall,O(0,0,h/2),(L,W,h),ang)
 face(c,name+' end gables',wall,O(-L/2,-W/2,h),O(-L/2,W/2,h),O(-L/2,0,h+peak))
 face(c,name+' end gables',wall,O(L/2,W/2,h),O(L/2,-W/2,h),O(L/2,0,h+peak))
 e=.36 if detail=='house' else .75
 for v in [-1,1]:
  up(c,name+' pitched roof',roof,O(-L/2-e,v*(W/2+e),h),O(L/2+e,v*(W/2+e),h),O(L/2+e,0,h+peak),O(-L/2-e,0,h+peak))
 for side in (-1,1):
  wallY=side*W*.5
  for k in range(1,max(2,int(L/4))):
   u=-L/2+L*k/max(2,int(L/4));wid=1.5 if detail=='house' else 1.62
   box(c,name+' pale window casing',white,O(u,wallY+side*.055,h*.59),(wid,.14,1.12),ang)
   box(c,name+' frost-blue windows',glass,O(u,wallY+side*.128,h*.59),(wid-.21,.03,.91),ang)
   box(c,name+' window mullion',tin,O(u,wallY+side*.151,h*.59),(.055,.035,.90),ang)
 if detail=='house':
  box(c,name+' entrance door',roofs[3],O(L*.25,W/2+.065,1.06),(1.05,.13,2.1),ang)
  box(c,name+' steps',concrete,O(L*.25,W/2+.55,.20),(1.5,.9,.4),ang)
  pole(c,name+' flue pipe',darkmetal,O(-L*.24,W*.3,h+.35),O(-L*.24,W*.3,h+peak+.46),.13)
# Low boxy office perched on the outer side of the road.
o=plan(846,602)
gable(port,'St. Paul Harbor Office',o,12,7,3.5,.83,4.24,-1.20,houseWalls[4],roofs[2],'shed')
def letter(c,name,body,p,size,rot=(0,0,0),m=white):
 cu=bpy.data.curves.new(name,'FONT');cu.body=body;cu.align_x='CENTER';cu.size=size;cu.extrude=.014
 ob=bpy.data.objects.new(name,cu);c.objects.link(ob);ob.location=p;ob.rotation_euler=rot;ob.data.materials.append(m)
signpos=local(o,0,3.57,6.46,-1.20)
letter(port,'Harbor Office nameboard','HARBOR OFFICE',signpos,.58,(M.pi/2,0,-1.20+M.pi))
# Accurate industrial footprint from G3 and pale multi-bay metal roof from close reference.
wn=plan(1011,715); wa=M.radians(-18.5)
def W(u,v,z):return local(wn,u,v,z,wa)
box(port,'Trident main factory facades',warehouse,W(0,0,7.55),(107,48,6.7),wa)
for a0,b0,idx in [(-56,-20,0),(-20,17,3),(17,56,1)]:
 for sg in (-1,1):
  up(port,'Trident 3-bay corrugated pale roof',roofPale[idx],W(a0,sg*24.8,11.02),W(b0,sg*24.8,11.02),W(b0,0,14.4),W(a0,0,14.4))
for sg in (-1,1):
 for u in range(-54,56,3):
  pole(port,'Trident standing metal roof seams',tin,W(u,sg*24.6,11.09),W(u,0,14.47),.045,n=5)
 for u in range(-50,54,4):
  pole(port,'Trident vertical siding ribs',tin,W(u,sg*24.06,4.32),W(u,sg*24.06,10.96),.046,n=5)
 for u in [-40,-29,-18,8,19,30,41]:
  box(port,'Louver shutter casings',roofs[3],W(u,sg*24.08,7.61),(2.26,.14,1.38),wa)
  box(port,'Shadowed factory louvers',darkmetal,W(u,sg*24.18,7.61),(2.02,.08,1.15),wa)
 for u in [-42,-30,14,24,34,44]:
  box(port,'Warehouse freight doors',rubber,W(u,sg*24.22,5.75),(3.4,.15,3.1),wa)
  for h in range(8):
   box(port,'Freight door slats',tin,W(u,sg*24.34,4.35+h*.35),(3.35,.025,.055),wa)
for u,v in [(-37,-6),(-25,13),(-13,10),(11,-13),(25,12),(40,-10)]:
 z=14.2-abs(v)*.13
 box(port,'Refrigeration housings',roofPale[3],W(u,v,z+1),(2.6,2.0,2.0),wa)
 pole(port,'Refrigeration vents',tin,W(u+.52,v,z+1.6),W(u+.52,v,z+2.7),.29)
letter(port,'Trident facade label','TRIDENT SEAFOODS',W(1,24.26,9.1),1.1,(M.pi/2,0,wa+M.pi))
gable(port,'TDX Anderson cold-store',plan(1116,778),22,12,5.2,1.25,4.21,-1.45,houseWalls[2],roofs[2],'shed')
gable(port,'Tribal vessel repair and ship supply',plan(1249,796),59,27,6.6,2.6,4.21,-1.21,warehouse,roofs[2],'shed')
gable(port,'Vessel repair utility annex',plan(1238,898),28,13,5.0,1.2,4.4,-1.22,houseWalls[4],roofs[3],'shed')
for q in [(1061,795),(957,806),(1143,919),(1217,870),(1224,923)]:
 gable(port,'Utility shed',plan(*q),random.uniform(7,15),random.uniform(5,9),3.2,.76,4.3,-1.21,random.choice(houseWalls),random.choice(roofs),'shed')
# Tubular fitted city/TDX fuel headers, bollard barriers, hoses and stenciled warning.
f0=city(34,2.7,4.25);fx,fy,_=f0
box(port,'Fuel cabinet',redPaint,(fx,fy,5.04),(2.6,1.15,1.58),da)
box(port,'Fuel cabinet safety panel',yellow,(fx,fy,5.85),(2.7,1.2,.13),da)
for u in [31.9,32.8,34.1,35.9,36.9]:
 p0=city(u,2.0,4.23);p1=city(u,2.0,5.16)
 pole(port,'Yellow fuel bollard',yellow,p0,p1,.14)
p1=city(18,3.5,4.60);p2=city(34,3.5,4.60);p3=city(34,2.7,4.60)
pole(port,'City fuel return pipe',redPaint,p1,p2,.115);pole(port,'City fuel return pipe',redPaint,p2,p3,.115)
for u in [26,35]:
 p=city(u,1.82,5.4)
 torus(port,'Coiled diesel delivery hose',rubber,p,(-M.sin(da),M.cos(da),0),.61,.09)
letter(port,'City South Dock name','CITY SOUTH DOCK',city(31,2.45,4.232),.70,(0,0,da))
for px,py in [(1008,906),(1038,901)]:
 p=plan(px,py);z=5.0
 pole(town,'TDX white fuel storage tanks',tin,(*p,z),(*p,z+6.6),8.0,8.0,26)
 pole(town,'Slightly pitched tank roofs',roofPale[0],(*p,z+6.6),(*p,z+7.73),8.0,.05,26)
 for dx in [-.45,.45]:pole(town,'Tank access ladder',darkmetal,(p[0]+8.1,p[1]+dx,z+.15),(p[0]+8.1,p[1]+dx,z+7.19),.075)
 for rung in range(19):pole(town,'Tank access ladder rungs',darkmetal,(p[0]+8.15,p[1]-.45,z+.3+rung*.36),(p[0]+8.15,p[1]+.45,z+.3+rung*.36),.065, n=5)
# Shipping containers, a pickup, fuel truck, tidy working equipment.
def container(p,z,L=6.1,a=0,c=None):
 c=c or random.choice([redPaint,houseWalls[2],houseWalls[5],warehouse,roofs[3]])
 O=lambda u,v,w:local(p,u,v,z+w,a)
 box(port,'Freight containers',c,O(0,0,1.25),(L,2.46,2.5),a)
 for s in [-1,1]:
  for j in range(int(L/0.43)):
   box(port,'Container corrugations',c,O(-L/2+.21+j*.43,s*1.24,1.22),(.077,.105,2.15),a)
 for dv in [-.44,.44]:
  pole(port,'Container door latch',tin,O(L*.502,dv,.20),O(L*.502,dv,2.23),.032,n=5)
for u,v,L,a0 in [(891,705,6.1,.4),(902,705,6.1,.4),(925,659,6.1,-.28),(912,770,6.1,-.34),(1077,777,6.1,-.34),(1153,759,6.1,-.34),(1170,774,6.1,-.34),(1199,743,12,-.34),(1243,858,6.1,-.46),(1290,830,6.1,.21)]:
 container(plan(u,v),4.24,L,a0)
def truck(name,p,z,a,col,trailer=False):
 O=lambda u,v,w:local(p,u,v,z+w,a)
 box(port,name+' frame',darkmetal,O(0,0,.62),(7.7 if trailer else 4.66,2.27,.35),a)
 box(port,name+' cab',col,O(1.30,0,1.12),(2.40,2.13,1.07),a)
 box(port,name+' cab top',col,O(.56,0,2.03),(1.60,1.94,.97),a)
 for si in [-1,1]:box(port,name+' side windshield',glass,O(.68,si*.985,2.12),(1.12,.045,.58),a)
 box(port,name+' front windshield',glass,O(1.375,0,2.1),(.038,1.73,.54),a)
 if trailer:pole(port,name+' horizontal tanker',white,O(-3.55,0,1.57),O(-.29,0,1.57),1.02,1.02,18)
 else:box(port,name+' flat cargo bed',col,O(-1.47,0,1.01),(2.0,2.06,.49),a)
 for u in ([-2.65,-1.77,1.62] if trailer else [-1.6,1.57]):
  for si in [-1,1]:
   pole(port,name+' matte tires',rubber,O(u,si*.99,.47),O(u,si*1.17,.47),.48,n=13)
   pole(port,name+' wheel hubs',tin,O(u,si*1.17,.47),O(u,si*1.20,.47),.208,n=11)
 for si in [-1,1]:box(port,name+' headlamps',lamp,O(2.51,si*.74,1),(.048,.31,.20),a)
truck('Municipal diesel bowser',plan(855,633),4.24,-1.2,redPaint,True)
truck('Harbormaster pickup',plan(840,595),4.24,-1.2,houseWalls[4])
truck('TDX yard pickup',plan(1140,804),4.24,.26,houseWalls[2])
truck('Workshop pickup',plan(1264,836),4.24,.33,houseWalls[3])

# Roll-up repair bays, dockside bump strips, bundled cylinders, and hand truck staging.
repair=plan(1249,796)
for u in [-17,-5,7,17]:
 p0=local(repair,u,13.58,6.17,-1.21)
 box(port,'Workshop roll-up bay',darkmetal,p0,(4.56,.16,3.8),-1.21)
 for i in range(10):
  box(port,'Workshop bay door tracks',tin,local(repair,u,13.70,4.4+i*.34,-1.21),(4.48,.055,.06),-1.21)
for qq,ct in [((968,675),6),((1057,776),8),((1081,738),5),((1240,780),6),((938,649),5)]:
 p0=plan(*qq)
 for i in range(ct):
  x=p0[0]+(i%4)*1.3;y=p0[1]+(i//4)*1.25
  box(port,'Harbor timber dunnage',roofs[5],(x,y,4.25),(1.2,1.05,.20),.22)
  if i%2==0:
   box(port,'Weatherproof supply totes',houseWalls[5],(x,y,4.74),(1.04,.98,.85),.18)
  else:
   pole(port,'Stacked corrugated drums',redPaint,(x,y,4.38),(x,y,5.13),.35,.35,11)
for uv,c0 in [((866,616),rust),((899,645),yellow),((1020,682),yellow),((1049,700),rust)]:
 p0=plan(*uv)
 pole(port,'Low quay safety bollards',c0,(*p0,4.2),(*p0,5.15),.17,.145)

# Small craft sit inside the narrow inner basin, scenery not interactive.
for I,(px,py,a0) in enumerate([(1416,728,-.29),(1408,754,-.29),(1400,780,-.29),(1364,731,1.18)]):
 p=plan(px,py);l=10-I*.6;w=2.8
 vs=[local(p,u,v,z,a0) for z in (.12,1.05) for u,v in [(-l/2,-w/2),(-l/2,w/2),(l*.25,w*.43),(l/2,0),(l*.25,-w*.43)]]
 add(port,'Small skiffs – decorative only',roofs[I],vs,[(4,3,2,1,0),(5,6,7,8,9)]+[(i,(i+1)%5,(i+1)%5+5,i+5) for i in range(5)])
 box(port,'Small skiff cabins',houseWalls[4],local(p,.2,0,1.43,a0),(2.9,1.93,1.05),a0)
 box(port,'Small skiff wheelhouse glazing',glass,local(p,1.66,0,1.58,a0),(.07,1.73,.45),a0)
# Real street topology hand-transcribed from the user's map, by named road and block.
townroads=[
 ('Polovina Turnpike',[(691,573),(699,499),(706,422),(714,342),(742,284),(775,217),(811,126),(850,70)],8.7),
 ('Existing Haul Road',[(500,633),(526,661),(573,648),(628,622),(668,595),(691,573)],8.0),
 ('Harbor spur',[(501,633),(482,617),(463,610)],6.2),
 ('Venia Minor Street',[(694,520),(726,525),(762,532),(807,548)],6.5),
 ('Kandalehin Avenue',[(800,552),(797,585),(796,625),(778,669),(758,683)],6.3),
 ('Kandalehin local lanes',[(763,532),(758,581),(754,630),(748,673),(758,683),(680,695)],4.7),
 ('Side Town loop',[(717,352),(730,398),(759,429),(799,446),(835,444),(847,412),(854,357),(832,336),(826,318)],5.8),
 ('Hill View Road',[(731,388),(761,362),(789,387),(816,403),(846,407)],4.5),
 ('Lagoon Loop',[(714,342),(742,298),(777,285),(807,294),(818,325),(832,336)],5.0),
 ('Village main cross street',[(472,694),(521,711),(597,703),(680,695),(748,673)],7.3),
 ('Church Street',[(497,649),(506,688),(525,736),(535,783),(538,818),(538,857),(544,874)],7.1),
 ('Rim Rock Drive',[(447,680),(426,728),(430,767),(443,813),(491,846),(544,874)],5.0),
 ('Tolstoi Boulevard',[(459,681),(473,711),(486,759),(504,804),(508,858)],5.7),
 ('South village lattice',[(435,730),(469,755),(525,736)],4.8),
 ('South village lower cross street',[(442,775),(483,793),(535,783),(572,768)],5.0),
 ('King Street',[(553,790),(552,830),(544,874)],4.7),
 ('Landing Road',[(679,695),(712,742),(747,790),(762,833),(748,878),(725,945),(696,1002),(658,1059)],5.4),
]
# U.S. Census public-domain TIGER/Line road center lines, using real local grades.
for row in json.loads(Path('st-paul-roads.json').read_text())['roads']:
 if row['name'] in ('Harbor Rd',):
  continue # Blender’s detailed warehouse/harbor road sits at platform grade.
 pts=[geo(*p) for p in row['points']]
 w=3.0 if row['kind']=='S1500' else 6.05 if any(t in row['name'] for t in ['Tpke','Blvd','Reef']) else 4.65
 brush(coast,row['name']+' aggregate verge',edge,pts,w+1.65,lambda x,y:ztown(x,y)+.095)
 brush(coast,row['name'],asphalt,pts,w,lambda x,y:ztown(x,y)+.111)
# Small-scale village lots remain visibly separated rather than generic apartment blocks.
occupied=[]
blocks=[
 ([(460,688),(475,734),(488,779),(505,821)],2,True,0.84),
 ([(498,682),(509,716),(520,751),(536,801),(541,846)],2,True,0.85),
 ([(445,752),(448,784),(460,814),(499,841)],-2,False,0.87),
 ([(551,789),(554,824),(546,865)],0,True,0.94),
 ([(587,699),(639,697),(672,693)],1,True,.85),
 ([(765,545),(763,579),(759,608),(754,646),(750,671)],1,True,.96),
 ([(800,550),(798,595),(792,637),(778,670)],-1,True,.96),
 ([(739,405),(764,428),(799,441),(832,444)],-1,False,.70),
 ([(788,365),(817,383),(844,391)],-1,False,.63),
 ([(789,290),(798,318),(813,348)],-1,False,.65)
]
def houses(pts,side,both,density):
 for A,B in zip([sat(*p) for p in pts],[sat(*p) for p in pts][1:]):
  tx,ty,L=lineframe(A,B);ang=M.atan2(ty,tx)
  for i in range(max(1,int(L/27))):
   along=(i+.48)*L/max(1,int(L/27))
   for S in ([-1,1] if both else [1 if side>0 else -1]):
    if random.random()>density:continue
    shift=S*random.uniform(11,21)
    p=(A[0]+tx*along-ty*shift,A[1]+ty*along+tx*shift)
    if any(M.dist(p,q)<20 for q in occupied):continue
    occupied.append(p)
    gable(town,'Village home',p,random.uniform(8.7,15.2),random.uniform(6,9),random.uniform(2.9,4.25),random.uniform(1.40,2.5),ztown(*p)+.12,ang+random.choice([0,0,.05,M.pi/2]),random.choice(houseWalls),random.choice(roofs))
for pp,side,both,d in blocks:houses(pp,side,both,d)
for title,px,py,L,W,ang,style in [('St. Paul Island School',566,759,45,21,-.19,2),('TDX Museum',495,724,26,13,-1.35,1),('Post office',684,571,22,10,-1.53,4),('Aleut Tribal Office',724,487,33,12,-.89,4),('Fire station',882,75,27,13,-.55,2)]:
 p=sat(px,py);gable(town,title,p,L,W,4.10,1.05,ztown(*p)+.12,ang,houseWalls[style],roofs[style],'shed')
# Small white vernacular Orthodox church, identifiable from the LOC HABS record.
cp=geo(-170.280888,57.12088);z=ztown(*cp)
gable(town,'Saints Peter and Paul church',cp,17.2,8.1,5.2,2.9,z,.10,houseWalls[4],roofs[1])
pc=local(cp,-5.7,0,z,.10)
box(town,'Orthodox chapel bell tower',houseWalls[4],(pc[0],pc[1],z+6.4),(4.1,4.3,4.45),.10)
pole(town,'Church octagonal spire',roofs[1],(pc[0],pc[1],z+8.68),(pc[0],pc[1],z+11.95),2.68,.22,8)
pole(town,'Church cross stem',white,(pc[0],pc[1],z+11.90),(pc[0],pc[1],z+13),.07)
pole(town,'Church cross arms',white,(pc[0]-.42,pc[1],z+12.65),(pc[0]+.42,pc[1],z+12.65),.058)
# Sparse treeless coast: use only contours or traced shape in preview, authored grass materials.
from mathutils import geometry
# Cut the chart-sourced main island into a terrain mesh; the NOAA holes below
# intentionally remain open water. Grid ~18m matches the USGS sample footprint.
def makeLand(land):
 rings=[[geo(*q) for q in ring] for ring in [land['outer']]+land['holes']]
 vv=[]; edges=[]; index=[]
 for ring in rings:
  start=len(vv)
  vv.extend(Vector(q) for q in ring)
  edges.extend((start+i,start+(i+1)%len(ring)) for i in range(len(ring)))
  index.append(list(range(start,len(vv))))
 outer=rings[0];xs=[x for x,y in outer]; ys=[y for x,y in outer]
 def inside(x,y,poly):
  o=False
  for a,b in zip(poly,poly[1:]+poly[:1]):
   if (a[1]>y)!=(b[1]>y) and x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]:o=not o
  return o
 for x in range(int(min(xs)),int(max(xs)),19):
  for y in range(int(min(ys)),int(max(ys)),19):
   q=(x+random.uniform(-3,3),y+random.uniform(-3,3))
   if inside(*q,outer) and not any(inside(*q,ring) for ring in rings[1:]):vv.append(Vector(q))
 pts,edges2,faces,*other=delaunay_2d_cdt(vv,edges,index,1,.005)
 for f in faces:
  xy=[pts[i] for i in f]
  x=sum(q.x for q in xy)/len(xy);y=sum(q.y for q in xy)/len(xy)
  z=ztown(x,y)
  if not inside(x,y,outer) or any(inside(x,y,ring) for ring in rings[1:]):continue
  # The land inside the engineered quay uses subdued aggregate and low natural tundra.
  a=tundra[0] if z<15 else tundra[4]
  up(coast,'Pribilof tundra presentation terrain',a,*[(q.x,q.y,zland(q.x,q.y)) for q in xy])
 for ring in rings:
  for a,b in zip(ring,ring[1:]+ring[:1]):
   tx,ty,dist=lineframe(a,b)
   face(coast,'Volcanic cliff skirt at spring tide',slate[1],(*a,zland(*a)),(*b,zland(*b)),(*b,-.3),(*a,-.3))
for polygon in ENC['land']:makeLand(polygon)
# Finish ground planes: fixed pier pavement at nominal grade overrides visual review shoreline.
# Ocean surface setup.
sea=mat('Bering Sea • cold water',(.028,.089,.111),.22,.19)
nd=sea.node_tree.nodes;lk=sea.node_tree.links
noise=nd.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=.35;noise.inputs['Detail'].default_value=4.0;noise.inputs['Roughness'].default_value=.73
tex=nd.new('ShaderNodeTexCoord');lk.new(tex.outputs['Object'],noise.inputs['Vector'])
bump=nd.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.27;bump.inputs['Distance'].default_value=.45
lk.new(noise.outputs['Fac'],bump.inputs['Height']);lk.new(bump.outputs['Normal'],nd.get('Principled BSDF').inputs['Normal'])
box(water,'Preview ocean only',sea,(-220,150,-.37),(12000,12000,.43))
for (c,name,m),(vs,fs) in V.items():
 if not fs:continue
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(vs,[],fs);mesh.update()
 ob=bpy.data.objects.new(name,mesh);c.objects.link(ob);mesh.materials.append(m)
# Fogless maritime daylight for shape review; terrain remains visible under overcast.
scene=bpy.context.scene;scene.world=bpy.data.worlds.new('Bering Sea overcast sky')
scene.world.use_nodes=True; bg=scene.world.node_tree.nodes.get('Background');bg.inputs['Color'].default_value=(.51,.64,.78,1);bg.inputs['Strength'].default_value=.48
ld=bpy.data.lights.new('Cloud-break sun','SUN');ld.energy=1.32;ld.angle=.17
light=bpy.data.objects.new('Cloud-break sun',ld);water.objects.link(light);light.rotation_euler=(.48,-.58,-.40)
def cam(name,pos,target,lens):
 d=bpy.data.cameras.new(name);d.lens=lens; d.clip_end=16000
 q=bpy.data.objects.new(name,d);water.objects.link(q);q.location=pos;q.rotation_euler=(Vector(target)-q.location).to_track_quat('-Z','Y').to_euler()
 return q
hero=cam('01 Harbor overflight',(-425,493,415),(52,-55,0),36)
close=cam('02 South Dock and Warehouse Street',(-144,101,46),(35,-42,0),43)
scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=True
scene.render.resolution_x=1440;scene.render.resolution_y=920;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.view_settings.view_transform='AgX';scene.camera=hero
bpy.ops.wm.save_as_mainfile(filepath=str(Path.cwd()/'St-Paul-Harbor.blend'),compress=True)
for C,n in [(hero,'St-Paul-Harbor-Overview.png'),(close,'St-Paul-South-Dock.png')]:
 scene.camera=C;scene.render.filepath=str(Path.cwd()/n);bpy.ops.render.render(write_still=True)
