"""Original Old Harbor geometry. Original meshes; public chart/DEM/streets; no referenced image pixels."""
import bpy, math, random, json, sys, array, base64, bisect
from pathlib import Path
from mathutils import Vector
from mathutils.geometry import tessellate_polygon, delaunay_2d_cdt
M=math
random.seed(318)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def coll(name):
 c=bpy.data.collections.new(name);bpy.context.scene.collection.children.link(c);return c
coast=coll('01 PREVIEW ONLY • NOAA terrain and sea')
port=coll('02 GAME • Old Harbor City Dock and small craft scenery')
town=coll('03 GAME • Roads, houses and village landmarks')
water=coll('04 PREVIEW ONLY • Sea and staging')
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
def lightpole(c,p,z=4.2,angle=0,h=8):
 base=(*p,z)
 pole(c,'Port sodium light masts',darkmetal,base,(*p,z+h),.135,.069)
 a=local(p,1.65,0,z+h,angle)
 pole(c,'Lamp outreach brackets',darkmetal,(*p,z+h-.12),a,.064)
 box(c,'Warm work lights',lamp,(a[0],a[1],a[2]-.10),(.63,.28,.17),angle)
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
def letter(c,name,body,p,size,rot=(0,0,0),m=white):
 cu=bpy.data.curves.new(name,'FONT');cu.body=body;cu.align_x='CENTER';cu.size=size;cu.extrude=.014
 ob=bpy.data.objects.new(name,cu);c.objects.link(ob);ob.location=p;ob.rotation_euler=rot;ob.data.materials.append(m)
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

# Longitude/latitude geographic anchors are independently recovered from Alaska DOT / orthophoto work.
ENC=json.loads(Path('old-harbor-terrain.json').read_text())
D=ENC['ferryDock']
P=tuple(D['marineCenter']); PHI=M.radians(P[1])
# WGS84 radii of curvature for true local east and north meters.
e2=6.69437999014e-3; e=M.sqrt(1-e2*M.sin(PHI)**2)
E=M.pi/180*6378137.*M.cos(PHI)/e; N=M.pi/180*6378137.*(1-e2)/e**3
def geo(lon,lat):return (lon-P[0])*E,(lat-P[1])*N
def ll(x,y):return P[0]+x/E,P[1]+y/N
def gp(key):return geo(*D[key])
demdata=json.loads(Path('old-harbor-dem.json').read_text())
dem=array.array('H');dem.frombytes(base64.b64decode(demdata['data']))
if sys.byteorder!='little':dem.byteswap()
def demZ(x,y):
 lon,lat=ll(x,y);d=demdata;w=d['width'];h=d['height']
 ix=max(0,min(w-1.00001,(lon-d['west'])/(d['east']-d['west'])*w-.5))
 iy=max(0,min(h-1.00001,(d['north']-lat)/(d['north']-d['south'])*h-.5))
 a,b=int(ix),int(iy);u,v=ix-a,iy-b;p=b*w+a
 return ((dem[p]*(1-u)+dem[p+1]*u)*(1-v)+(dem[p+w]*(1-u)+dem[p+w+1]*u)*v)*.25
def zland(x,y):return max(.4,demZ(x,y))
def zr(x,y):return zland(x,y)+.095
def zg(x,y):return zland(x,y)+.14
deck=4.30
angle=M.atan2(gp('faceB')[1]-gp('faceA')[1],gp('faceB')[0]-gp('faceA')[0])
depth=16.764
faceL=M.dist(gp('faceA'),gp('faceB'))
A=(-faceL/2,0); B=(faceL/2,0)
def O(u,v,z):return local((0,0),u,v,z,angle)
def plano(p):return tuple(p[0]*i[0]+p[1]*i[1] for i in [(M.cos(angle),M.sin(angle)),(-M.sin(angle),M.cos(angle))])
# WGS84 measured live working face; official length 102ft, ortho resolves 30.26m within its error.
box(port,'55 × 102 foot prestressed concrete working deck',concrete,O(0,depth/2,deck-.37),(faceL,depth,.74),angle)
box(port,'Perimeter painted steel deck framing',darkmetal,O(0,depth/2,deck-.83),(faceL+.04,depth,.31),angle)
for u in [-12.7,-8.1,-3.3,1.5,6.3,11.1]:
 box(port,'W-beam pile caps',darkmetal,O(u,depth/2,deck-1.06),(.52,depth-.35,.40),angle)
 for v in [2,8.35,14.4]:
  pole(port,'36-inch galvanized pipe piles',darkmetal,O(u,v,-4.2),O(u,v,deck-1.0),.455,.46,13)
  pole(port,'Tidal staining on pile bases',slate[0],O(u,v,-.75),O(u,v,.47),.473,.459,13)
  if u in (-12.7,1.5,11.1):box(port,'Welded sacrificial anodes',tin,O(u+.45,v+.01,-.30),(.196,.16,.78),angle)
 for v in [3.8,11.4]:
  box(port,'Prestressed deck slab joins',tin,O(u,v,deck+.012),(.073,7.65,.025),angle)
box(port,'Wheelstop in dull safety yellow',yellow,O(0,15.95,deck+.11),(faceL-.68,.18,.22),angle)
for u in [-13.82,13.82]:
 for v in [2.4,8.5,13.76]:
  pole(port,'Tubular side guard posts',tin,O(u,v,deck),O(u,v,deck+1.12),.065,n=7)
 for z in [deck+.63,deck+1.10]:
  pole(port,'Tubular galvanized side guards',tin,O(u,2.4,z),O(u,13.9,z),.052,n=7)
for u in [-11.2,0,11.2]:
 box(port,'Heavy timber-backed fender panel',rust,O(u,-.28,deck-1.48),(2.65,.55,2.89),angle)
 for x in [-.98,-.66,-.33,0,.33,.66,.98]:
  box(port,'Vertical wet fender battens',rubber,O(u+x,-.65,deck-1.55),(.285,.35,2.86),angle)
 for z in [deck-.18,deck-2.9]:
  box(port,'Fender steel frame cap',darkmetal,O(u,-.70,z),(2.72,.44,.17),angle)
 for x in [-.99,.99]:
  pole(port,'Fender restraint diagonal',tin,O(u+x,-.30,deck-.40),O(u+x,-.87,deck-1.71),.054,n=6)
 pole(port,'Capped mooring bollards',darkmetal,O(u,1.08,deck),O(u,1.08,deck+.43),.20,.17,12)
 pole(port,'Capped mooring bollards',darkmetal,O(u,1.08,deck+.37),O(u,1.08,deck+.54),.31,.27,12)
for U in [-13.2,12.5]:lightpole(port,O(U,14.5,0)[:2],deck,angle+(M.pi if U>0 else 0),6.25)
# Public report confirms fuel; visual cabinet/pipes are original representative detail, independent of dealership art.
box(port,'Dockside diesel pump housing',redPaint,O(-11.8,12.35,deck+.72),(2.8,1.12,1.44),angle)
box(port,'Diesel pump meter panel',darkmetal,O(-11.28,11.73,deck+1.06),(.78,.12,.43),angle)
box(port,'Diesel pump digit window',white,O(-11.28,11.66,deck+1.10),(.45,.028,.16),angle)
for u in [-13.4,-12.4,-11.4,-10.4]:pole(port,'Yellow diesel safety bollards',yellow,O(u,11.13,deck),O(u,11.13,deck+.82),.12,n=10)
torus(port,'Coiled dockside diesel hose',rubber,O(-12.29,11.74,deck+.62),( -M.sin(angle),M.cos(angle),0),.47,.077,n=16,k=7)
letter(port,'Bridge-side wayfinding','OLD HARBOR CITY DOCK',O(0,11.2,deck+.039),.54,(0,0,angle))
letter(port,'Fuel wayfinding','FUEL',O(-11.87,11.61,deck+1.07),.19,(M.pi/2,0,angle))
# Approach spans measured inland-to-head. Its 5.486m official width is preserved.
shore=gp('trestleInland');head=gp('trestleHead')
tx,ty,tl=lineframe(head,shore)
tangle=M.atan2(ty,tx)
top_shore=max(deck,demZ(*shore))
def T(u,v,z):return local(head,u,v,z,tangle)
def top(u):return deck+min(1,max(0,(u-26)/(tl-26)))*(top_shore-deck)
for i in range(10):
 u=i*tl/10;v=(i+1)*tl/10
 face(port,'Approach span precast concrete top',concrete,T(u,-2.743,top(u)),T(v,-2.743,top(v)),T(v,2.743,top(v)),T(u,2.743,top(u)))
 for sg in (-1,1):
  a,b=sg*2.743,sg*2.46
  face(port,'Approach span steel curb facia',tin,T(u,a,top(u)-.57),T(v,a,top(v)-.57),T(v,a,top(v)+.23),T(u,a,top(u)+.23))
  face(port,'Approach span concrete curbs',concrete,T(u,a,top(u)+.23),T(v,a,top(v)+.23),T(v,b,top(v)+.23),T(u,b,top(u)+.23))
  pole(port,'Clean galvanized rail edge',tin,T(u,sg*2.52,top(u)+1.16),T(v,sg*2.52,top(v)+1.16),.055,n=7)
  pole(port,'Mid rail behind timber curb',tin,T(u,sg*2.52,top(u)+.71),T(v,sg*2.52,top(v)+.71),.049,n=7)
  pole(port,'Approach guardrail stanchions',tin,T(u,sg*2.52,top(u)+.17),T(u,sg*2.52,top(u)+1.17),.057,n=7)
  p=T((u+v)/2,sg*1.86,0)[:2]
  pole(port,'30-inch approach piling',darkmetal,(*p,-3.75),(*p,top((u+v)/2)-.59),.383,.38,12)
  p=T(u,sg*2.521,0)[:2]
  box(port,'Reflective markers at truss joints',yellow,(*p,top(u)+.92),(.21,.135,.20),tangle)
 box(port,'Steel approach cross-caps',darkmetal,T((u+v)/2,0,top((u+v)/2)-.59),(.60,5.25,.55),tangle)
 box(port,'Approach expansion joints',slate[0],T(u,0,top(u)+.008),(.067,4.92,.025),tangle)
for s in [15,43,70]:lightpole(port,T(s,2.24,0)[:2],top(s),tangle-M.pi/2,5.5)
# Connect to the differently graded abutment and handoff to the measured gravel pad.
pa=gp('roadPad')
brush(town,'Old Harbor City Dock uphill apron shoulder',pavement,[shore,pa],10.2,lambda x,y:max(top_shore,zland(x,y))+.045)
box(port,'Concrete approach abutment',concrete,T(tl-.48,0,top_shore-.42),(1.6,6.0,.84),tangle)
pad_c=(pa[0],pa[1]);pad_a=angle+.13
pad_pts=[local(pad_c,u,v,0,pad_a)[:2] for u,v in [(-10.668,-7.62),(10.668,-7.62),(10.668,7.62),(-10.668,7.62)]]
plates(town,'Ferry dock gravel staging 50 × 70 feet',pavement,pad_pts,zr)
def framed_walk(a,b,nm):
 ux,uy,L=lineframe(a,b);a1=M.atan2(uy,ux)
 W=1.219
 def J(u,v,z):return local(a,u,v,z,a1)
 box(port,nm+' grated steel deck',tin,J(L*.5,0,deck-.025),(L,W,.16),a1)
 n=max(3,round(L/2.5))
 for side in (-1,1):
  for z in [.03,.55,1.14]:
   pole(port,nm+' steel tube chord',darkmetal,J(0,side*(W/2-.05),deck+z),J(L,side*(W/2-.05),deck+z),.048 if z==.55 else .068,n=7)
  for i in range(n):
   x=L*i/n;j=L*(i+1)/n
   pole(port,nm+' truss braces',tin,J(x,side*(W/2-.045),deck+.1+.95*(i%2)),J(j,side*(W/2-.045),deck+.1+.95*((i+1)%2)),.053,n=6)
   pole(port,nm+' truss posts',tin,J(x,side*(W/2-.04),deck),J(x,side*(W/2-.04),deck+1.12),.057,n=7)
 for i in range(1,round(L/.35)):
  u=i*L/round(L/.35)
  box(port,nm+' non-skid grate ribs',slate[0],J(u,0,deck+.057),(.065,W-.10,.025),a1)
def dolphin(nm):
 p=gp(nm);D0=lambda u,v,z:local(p,u,v,z,angle)
 box(port,nm+' 4B mooring dolphin concrete cap',concrete,D0(0,0,deck-.35),(4.0,3.15,.70),angle)
 for u,v in [(-1.30,-.95),(1.30,-.95),(-1.27,.95),(1.27,.95)]:
  pole(port,nm+' battered piles',darkmetal,D0(u*1.45,v*1.55,-4.5),D0(u,v,deck-.60),.385,.35,12)
 for U in [-.89,.89]:
  pole(port,nm+' 2V fender framing',darkmetal,D0(U,-1.69,deck-3.1),D0(U,-1.59,deck+.05),.30,.26,11)
 for u in [-1.4,-.92,-.46,0,.46,.92,1.4]:
  box(port,nm+' Sitka spruce fender face',rust,D0(u,-1.92,deck-1.45),(.42,.30,2.83),angle)
 pole(port,nm+' berth cleat',darkmetal,D0(0,.1,deck),D0(0,.1,deck+.51),.31,.29,12)
 for u in [-1.66,1.66]:
  pole(port,nm+' railing posts',tin,D0(u,1.23,deck),D0(u,1.23,deck+.87),.055,n=7)
 pole(port,nm+' inshore safety rail',tin,D0(-1.66,1.23,deck+.87),D0(1.66,1.23,deck+.87),.055,n=7)
 return p
w1,e1,e2=[dolphin(q) for q in ['W1','E1','E2']]
framed_walk(w1,O(-faceL/2,1.1,0)[:2],'C1 west catwalk')
framed_walk(O(faceL/2,1.1,0)[:2],e1,'C2 east catwalk')
framed_walk(e1,e2,'C3 outer catwalk')

# Settlement street alignments: source is US Census TIGER/Line. The wharf parking access
# is the supplemental surveyed spur, not a fictional cargo terminal.
townroads=json.loads(Path('old-harbor-roads.json').read_text())['roads']
def sat(px,py):return geo(-153.31+px/1200*.009,57.204-py/800*.006)
def mar(px,py):return geo(-153.3075+px/1000*.0087,57.211-py/1000*.0072)
# Secondary pad access recovered from aerial where no municipal GIS centreline is published.
townroads.append({'name':'Dock access bend','kind':'S1400','points':[ll(*p) for p in [pa,sat(238,447),sat(236,421),sat(253,410),sat(299,401)]]})
for row in townroads:
 pts=[geo(*p) for p in row['points']];n=row['name']
 w=6.1 if n in ['Mountain View Dr','Sitkalidak Ave','Three Saints Ave'] else 4.65
 brush(town,n+' aggregate shoulders',edge,pts,w+1.9,zr)
 brush(town,n+' asphalt or local weathered chipseal',asphalt,pts,w,zg)
 if n=='Mountain View Dr': # Paved local main drive, weathered short road centre dashes.
  for a,b in zip(pts,pts[1:]):
   dx,dy,L=lineframe(a,b)
   for i in range(math.floor(L/14)):
    v=1+i*14;p=(a[0]+v*dx,a[1]+v*dy);q=(p[0]+3*dx,p[1]+3*dy)
    brush(town,'Muted road markings asphalt paint',white,[p,q],.115,lambda x,y:zg(x,y)+.029)

# Hand-interpreted separate low houses, lodge, sheds, and boats.
roof_ash=mat('Weathered dark blue standing-seam roof',(.105,.164,.247),.53,.20,grain=.20)
roof_cream=mat('Off-white coastal roof',(.66,.65,.59),.61,.14,grain=.14)
roof_rust=mat('Ocher painted corrugated roof',(.53,.25,.16),.55,.18,grain=.16)
roof_moss=mat('Muted green metal roof',(.178,.32,.28),.60,.14,grain=.19)
siding=mat('Weathered dockside white clapboards',(.61,.60,.53),.81,grain=.24)
beach=mat('Kodiak intertidal shale and shingle',(.165,.173,.147),.81,grain=.31)
asphalt.name='Weathered asphalt / chipseal'
houseWalls[2].name='Fog blue clapboard siding'
house_roof=[*roofs,roof_ash,roof_cream,roof_rust,roof_moss]
def inside(x,y,poly):
 o=False
 for (ax,ay),(bx,by) in zip(poly,poly[1:]+poly[:1]):
  if (ay>y)!=(by>y) and x<(bx-ax)*(y-ay)/(by-ay)+ax:o=not o
 return o
rings_all=[[[geo(*q) for q in ring[:-1]] for ring in [part['outer'],*part['holes']]] for part in ENC['land']]
def isLand(x,y):return any(inside(x,y,r[0]) and not any(inside(x,y,h) for h in r[1:]) for r in rings_all)
shorelines=[list(map(lambda q:geo(*q),line)) for line in ENC['coastlines']]
def on_land(p,L,W,a):
 uvs=[(u,v) for u in [-L*.5-1.6,0,L*.5+1.6] for v in [-W*.5-1.6,0,W*.5+1.6]]
 for shift in range(0,39,2):
  u0,v0=plano(p)
  q=O(u0,v0+shift,0)[:2]
  if all(isLand(*local(q,u,v,0,a)[:2]) for u,v in uvs):return q
 return None
def grounded(p,L,W,a):
 heights=[zland(*local(p,u,v,0,a)[:2]) for u in [-L*.5,L*.5] for v in [-W*.5,W*.5]]
 return max(heights)+.08, min(heights)
def cabin(title,p,L,W,a,wall,roof,H=3.12,peak=1.48,clad=True):
 z,b=grounded(p,L,W,a)
 # Foundation follows land instead of floating when the ten-metre DEM cell slopes.
 box(town,title+' darker crawlspace cladding',slate[0],(*p,(z+b-.22)/2),(L-.27,W-.23,z-b+.22),a)
 gable(town,title,p,L,W,H,peak,z,a,wall,roof,'house')
 O=lambda u,v,d:local(p,u,v,z+d,a)
 if clad:
  for side in (-1,1):
   for j in range(1,math.ceil(H/.38)):
    zz=j*.38
    box(town,title+' clapboards',wall,O(0,side*(W/2+.033),zz),(L-.14,.065,.060),a)
   for u in [-L/2+.10,L/2-.10]:
    box(town,title+' white corner boards',white,O(u,side*(W/2+.071),H*.5),(.145,.055,H),a)
   for j in range(1,int(L/1.35)+1):
    u=-L/2+j*1.35
    if u>(L/2):break
    pole(town,title+' standing seam roof',roof,O(u,side*(W/2+.23),H+.07),O(u,0,H+peak+.05),.040,n=5)
 for s in (-1,1):
  pole(town,title+' fascia/gutter',tin,O(-L/2-.32,s*(W/2+.29),H-.055),O(L/2+.32,s*(W/2+.29),H-.055),.06,n=6)
 return z
# East and west-facing houses are oriented separately. Positions and relative sizes were interpreted from enlarged
# private map references and location checks; no imagery used as a texture or bundled in .blend.
vill=[
(353,386,10,7,3,6,.47),(373,393,9,7,4,0,.51),(386,363,12,8,2,6,.58),(416,370,15,7,4,7,.55),(432,403,13,8,1,1,.54),
(405,442,16,8,4,8,-.25),(359,410,12,7,3,9,.51),(337,382,10,7,1,6,.53),(332,420,9,6,0,9,.45),
(363,331,12,7,2,6,.44),(402,338,10,7,0,2,.52),(459,311,16,8,0,8,.52),(443,286,13,7,4,7,.54),
(342,349,12,7,2,6,.59),(324,360,11,6,2,7,.59),(380,309,12,8,3,9,.58),(343,298,11,6,1,9,.52),
(321,289,12,8,1,8,.56),(300,296,10,7,4,7,.56),(275,319,11,7,4,8,.65),(290,337,11,7,3,9,.51),
(299,280,12,9,4,8,.47),(220,310,13,7,0,8,.32),(243,286,15,8,4,1,.72),(193,295,15,6,0,3,.42),
(374,250,10,6,4,7,.63),(402,212,13,6,4,7,.68),(421,214,11,7,0,8,.60),(458,201,10,7,2,6,.66),
(514,233,12,6,4,7,.44),(548,220,15,8,4,7,.49),(561,237,13,7,0,7,.45),(590,209,10,6,2,8,.52),
(527,179,11,7,3,8,.50),(507,137,14,7,4,7,.55),(608,125,17,7,4,7,.51),(575,90,12,7,0,8,.56),
(672,108,19,9,0,8,.63),(700,101,15,8,2,6,.72),(712,134,16,9,4,2,.56),(732,126,17,8,5,9,.45),
(701,60,24,10,0,8,.75),(762,36,13,8,4,2,.59),
]
for i,(px,py,L,W,wc,rc,a) in enumerate(vill):
 p=on_land(sat(px,py),L,W,a)
 if p is None:continue
 cabin('Old Harbor detached home %02d'%(i+1),p,L,W,a,houseWalls[wc],house_roof[rc],random.uniform(2.6,3.8),random.uniform(1.15,1.8))
 if i%6==0:
  q=local(p,0,-W*.62,0,a)[:2]
  brush(town,'House access gravel',pavement,[q,local(q,0,-7,0,a)[:2]],3.1,zr)
 if i%9==0:
  q=local(p,L*.56,W*.42,0,a)[:2];z=zland(*q)+.05
  pole(town,'Silver residential fuel tanks',tin,(*q,z+.66),(*local(q,2.,0,0,a)[:2],z+.66),.48,.46,13)
  for u in [.25,1.7]:
   box(town,'Residential heating tank footings',concrete,local(q,u,0,z+.19,a),(.3,.56,.27),a)
# Main inland reddish lodge cluster and municipal boatyard, not a terminal.
for title,p,L,W,a,H,r in [
 ('Kodiak coast lodge wing',sat(552,66),31,14,.60,4.0,roof_rust),
 ('Kodiak coast lodge street wing',sat(507,90),25,13,.83,4.0,roof_rust),
 ('Upper village public hall',sat(610,26),34,17,.76,4.6,roof_cream),
 ('Old Harbor small-boat yard shop',mar(421,505),19,11,1.20,3.75,roof_moss),
 ('Marine yard storage barn',mar(444,475),23,9,1.07,3.8,roof_rust),
 ('Fishing gear warehouse',mar(476,405),19,11,1.12,3.8,roof_cream),
 ('Small marine office',mar(499,358),10,7,1.11,3.5,roof_ash),
 ('Shore road maintenance garage',mar(514,322),18,10,.94,3.6,roof_cream),
]:
 p=on_land(p,L,W,a)
 if p is None:continue
 z=cabin(title,p,L,W,a,siding,r,H,1.5)
 if 'lodge' not in title:
  Q=lambda u,v,zz:local(p,u,v,z+zz,a)
  for k in (-1,1):
   u=k*L*.22
   box(town,title+' ribbed roll-up doors',slate[0],Q(u,W*.501,1.46),(3.8,.14,2.85),a)
   for j in range(1,10):
    box(town,title+' roll-up door slats',tin,Q(u,W*.515,.25+j*.25),(3.74,.048,.045),a)
# HABS AK-53 measured 30'5" × 57'9", three low blue gables and distinct onion domes.
church=sat(227,413);changle=-.12
churchz,_=grounded(church,17.6,9.3,changle)
def C(u,v,h):return local(church,u,v,churchz+h,changle)
def churchpart(title,u,L,W,H,peak):
 pp=C(u,0,0)[:2]
 gable(town,title,pp,L,W,H,peak,churchz,changle,siding,roof_ash,'shed')
 box(town,title+' raised timber base',slate[0],C(u,0,-.17),(L-.13,W-.11,.44),changle)
churchpart('Three Saints Church nave',0,11.12,9.27,3.52,1.49)
churchpart('Three Saints Church east sanctuary',7.23,3.37,6.14,3.01,1.13)
churchpart('Three Saints Church west narthex',-7.12,3.33,3.39,3.14,.91)
crossBlue=mat('Three Saints Church light blue trim',(.33,.56,.75),.68)
for u,h,r,n in [(-7.12,4.05,1.29,4),(0,5.02,1.25,6),(7.23,4.14,.90,4)]:
 box(town,'Three Saints Church white cupola base',siding,C(u,0,h+.66),(r*1.65,r*1.65,1.3),changle if n==4 else changle+.35)
 for s in (-1,1):
  box(town,'Bell tower arched shadow openings',slate[0],C(u,s*r*.827,h+.71),(r*.72,.034,.76),changle)
  pole(town,'Bell tower opening pale blue lintel',crossBlue,C(u-r*.35,s*r*.827,h+1.15),C(u+r*.35,s*r*.827,h+1.15),.065,n=6)
 pole(town,'Shingled cupola transition',roof_ash,C(u,0,h+1.23),C(u,0,h+1.95),r*1.15,r*.35,n)
 profile=[(0,.35),(.20,.50),(.42,.53),(.61,.37),(.86,.13),(1.00,.046)]
 k=r*1.16
 for (ha,ra),(hb,rb) in zip(profile,profile[1:]):
  pole(town,'Three Saints blue onion domes',roof_ash,C(u,0,h+1.9+ha*k),C(u,0,h+1.9+hb*k),ra*k,rb*k,16)
 base=h+1.9+k
 pole(town,'Three Saints Orthodox blue cross',crossBlue,C(u,0,base),C(u,0,base+.91),.046,n=7)
 for zz,off in [(.69,.17),(.49,.29),(.26,.205)]:
  pole(town,'Three Saints crossbars',crossBlue,C(u-off,0,base+zz+(off*.38 if zz<.3 else 0)),C(u+off,0,base+zz),.037,n=7)
steps=C(-9.04,0,0)
for i in range(3):box(town,'Three Saints entrance stair',concrete,C(-9.32-i*.28,0,.36-i*.13),(.44,2.8,.22),changle)
box(town,'Three Saints blue front doors',crossBlue,C(-8.80,0,1.03),(.11,1.72,2.06),changle)
for a in [pa,sat(303,427),sat(469,351),sat(607,221),mar(367,835),mar(496,575),mar(536,382)]:
 lightpole(town,a,zland(*a),angle-.6,4.9)
for i,(p,a) in enumerate([(sat(313,393),.43),(sat(428,374),.42),(sat(527,248),.66),(mar(490,555),1.2),(mar(456,589),.70),(mar(586,366),1.12),(mar(624,386),.28)]):
 if isLand(*p):truck('Old Harbor shore pickup %d'%i,p,zland(*p)+.12,a,houseWalls[i%len(houseWalls)])
# Distinct picturesque small craft harbour is scenery. The ferry ship caller uses the separate berth above.
def floatwalk(A,B,title,z=.52,width=2.15,piles=True):
 x,y,L=lineframe(A,B);a=M.atan2(y,x)
 H=lambda u,v,h:local(A,u,v,h,a)
 box(port,title+' wood decking',rust,H(L/2,0,z-.10),(L,width,.21),a)
 box(port,title+' black flotation',rubber,H(L/2,0,z-.36),(L-.05,width-.12,.38),a)
 for s in [-1,1]:
  box(port,title+' weathered edge boards',tin,H(L/2,s*width*.47,z+.05),(L,.14,.12),a)
 for u in range(1,round(L*2.7)):
  x0=u/2.7
  if x0>=L:break
  box(port,title+' plank strip',roof_cream,H(x0,0,z+.016),(.052,width-.16,.022),a)
 if piles:
  for t in range(int(L//12)+1):
   for side in [-1,1]:
    p=H(min(t*12+.6,L-.5),side*(width*.5+.16),0)
    pole(port,title+' float mooring piles',darkmetal,(p[0],p[1],-2.7),(p[0],p[1],2.08),.142,.122,10)
 return a
B0,B1,B2,B3=map(lambda q:mar(*q),[(582,540),(657,443),(667,568),(754,459)])
entr=mar(521,594)
floatwalk(entr,B0,'Narrow shore ramp',.92,1.9)
floatwalk(B0,B1,'Small Boat Harbor west float')
floatwalk(B0,B2,'Small Boat Harbor cross-float')
floatwalk(B2,B3,'Small Boat Harbor east float')
def smallboat(p,a,L,m):
 O0=lambda x,y,z:local(p,x,y,z,a)
 W=L*.29
 ring=[(-L*.50,-W*.41),(-L*.50,W*.41),(-L*.30,W*.5),(L*.18,W*.46),(L*.42,W*.23),(L*.50,0),(L*.42,-W*.23),(L*.18,-W*.46),(-L*.30,-W*.5)]
 vs=[O0(u,f*v,z) for z,f in [(-.22,.74),(.27,.98),(.82,1.)] for u,v in ring]
 n=len(ring)
 add(port,'Static commercial skiff hull',m,vs,[tuple(range(n-1,-1,-1)),tuple(range(n*2,n*3))]+[(i+j*n,(i+1)%n+j*n,(i+1)%n+(j+1)*n,i+(j+1)*n) for j in [0,1] for i in range(n)])
 box(port,'Skiff deck / gunwale shadow',darkmetal,O0(-L*.05,0,.849),(L*.61,W*.79,.058),a)
 box(port,'Fiberglass skiff cabins',houseWalls[4],O0(L*.13,0,1.29),(L*.29,W*.72,1.05),a)
 box(port,'Skiff cabin glazing',glass,O0(L*.278,0,1.41),(.041,W*.62,.44),a)
 for s in (-1,1):
  box(port,'Skiff cabin glazing',glass,O0(L*.14,s*W*.372,1.41),(L*.20,.042,.44),a)
 pole(port,'Small-boat antennae',tin,O0(L*.12,.34,1.78),O0(L*.10,.34,2.83),.038,n=6)
 if L<9.0:box(port,'Small-boat outboards',darkmetal,O0(-L*.532,0,.40),(.43,.48,1.04),a)
for side,a,b in [(1,B0,B1),(-1,B2,B3)]:
 tx0,ty0,L=lineframe(a,b);ag=M.atan2(ty0,tx0)
 for k in range(1,8):
  f=k/8.;q=(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f)
  r=local(q,0,side*7.0,0,ag)[:2]
  floatwalk(q,r,'Small-boat finger pontoons',.52,1.14,False)
  if (k+side)%3:smallboat(local(q,-3,side*5,0,ag)[:2],ag+side*M.pi*.5,random.uniform(6.6,9.8),random.choice([roofs[1],redPaint,roof_cream,roofs[3],roofs[4]]))
# Small harbor ramp and non-interactive smaller dock survive as place landmarks.
for a,b in [((627,363),(696,378)),((696,378),(719,353))]:
 floatwalk(mar(*a),mar(*b),'Small boat ramp public side pier',1.18,1.85)

# Distinct, short gravel flanks and parked boats/trailers, with natural willow/alder on steep inland hills.
for j,(q,k) in enumerate([(mar(490,576),6),(mar(556,357),7),(mar(667,303),5),(sat(214,475),3),(sat(511,143),4)]):
 for i in range(k):
  q0=(q[0]+ (i%3)*3.1,q[1]+(i//3)*3.3)
  if not isLand(*q0):continue
  z=zland(*q0)
  box(town,'Stacked yard timber sleepers',roofs[5],(*q0,z+.20),(2.18,1.58,.40),.28)
  if i%2==0:
   box(town,'Stacked weatherproof gear storage',houseWalls[5],(*q0,z+.75),(1.6,1.04,.67),.36)
  else:
   pole(town,'Red re-used harbor equipment drums',redPaint,(*q0,z+.42),(*q0,z+1.25),.37,.37,11)
for q in [mar(452,606),mar(494,637),mar(554,433)]:
 if not isLand(*q):continue
 z=zland(*q);a=.85
 box(town,'Small boat yard trailer chassis',tin,(*q,z+.43),(6.1,.24,.25),a)
 for vv in [-.86,.86]:
  pole(town,'Trailer tires',rubber,local(q,-.61,vv,z+.43,a),local(q,-.61,vv+.22,z+.43,a),.38,n=12)
  pole(town,'Cradle runners',darkmetal,local(q,-2.62,vv,z+.54,a),local(q,1.65,vv,z+.56,a),.085,n=6)
 box(town,'Tarp-covered trailer boats',roofs[2],(*q,z+1.11),(4.5,2.1,1.15),a)

# Scattered stones *on* the waterfront, not a fictional continuous engineered quay.
for L in shorelines:
 for a,b in zip(L,L[1:]):
  tx,ty,dist=lineframe(a,b)
  for i in range(max(1,round(dist/4.5))):
   f=(i+.45)/max(1,round(dist/4.5))
   x=a[0]+tx*f*dist;y=a[1]+ty*f*dist
   if x<-205 or y>1130 or y<-270 or abs(x)>850:continue
   if random.random()>.60 or math.dist((x,y),shore)<9:continue
   for k in range(random.randint(1,3)):
    p=(x+random.uniform(-1.5,1.5),y+random.uniform(-1.5,1.5))
    rock(p,.27+random.uniform(-.24,.27),random.uniform(.39,1.48))
# Stage terrain triangulates chart polygon boundaries with a nonuniform DEM-sampled interior.
tundra=[]
for j,(name,c0) in enumerate([
('Dry coastal moss',(.188,.231,.105)),('Dark gullied alder meadow',(.076,.124,.074)),('Lush nuniaq grass',(.213,.262,.111)),('Olive tussocks',(.220,.215,.098)),('Peaty burgundy patch',(.174,.132,.075)),
('Inland alpine brown green',(.133,.161,.090)),('Old Harbor grey shingle upper shore',(.205,.205,.168)),('Damp mixed dark meadow',(.115,.154,.081)),
]):
 tundra.append(mat(name,c0,.94,grain=.30))
def grassindex(x,y,z):
 r=.92*M.sin(.015*x+.013*y)+.55*M.sin(.028*x-.007*y)+.64*M.sin(.024*x)*M.cos(.017*y)+.27*M.sin(.032*x+.041*y)
 if z<1.6:return 6
 if z<12:return 0 if r<.80 else 2
 if r<-1.03:return 1
 if r<-.53:return 7
 if r<.03:return 0 if z<93 else 5
 if r<.64:return 2
 if r<1.15:return 3
 return 4
# A world-position material gives continuous relief and vegetation color, never per-triangle texture patches.
grass=mat('Kodiak coastal meadow, continuous procedural strata',(.205,.277,.107),.88)
nd=grass.node_tree.nodes;lk=grass.node_tree.links;pn=nd.get('Principled BSDF');gn=nd.new('ShaderNodeNewGeometry')
hn=nd.new('ShaderNodeSeparateXYZ');lk.new(gn.outputs['Position'],hn.inputs[0])
def gnoise(scale,detail):
 x=nd.new('ShaderNodeTexNoise');x.inputs['Scale'].default_value=scale;x.inputs['Detail'].default_value=detail
 lk.new(gn.outputs['Position'],x.inputs['Vector']);return x
field=gnoise(.010,4.0);r=nd.new('ShaderNodeValToRGB')
r.color_ramp.elements[0].position=.21;r.color_ramp.elements[0].color=(.037,.101,.049,1)
r.color_ramp.elements[1].position=.78;r.color_ramp.elements[1].color=(.221,.253,.107,1)
for x,col in [(.42,(.091,.161,.072,1)),(.56,(.176,.224,.102,1)),(.66,(.234,.213,.102,1))]:r.color_ramp.elements.new(x).color=col
lk.new(field.outputs['Fac'],r.inputs['Fac'])
beachh=nd.new('ShaderNodeMapRange');beachh.inputs['From Min'].default_value=.28;beachh.inputs['From Max'].default_value=3.0
beachh.interpolation_type='SMOOTHERSTEP';lk.new(hn.outputs['Z'],beachh.inputs['Value'])
mix=nd.new('ShaderNodeMixRGB');mix.inputs[1].default_value=(.196,.200,.171,1);lk.new(beachh.outputs[0],mix.inputs[0]);lk.new(r.outputs[0],mix.inputs[2])
small=gnoise(1.7,3.8);fine=gnoise(10,2.0); b1=nd.new('ShaderNodeBump');b2=nd.new('ShaderNodeBump')
lk.new(fine.outputs[0],b1.inputs['Height']);b1.inputs['Strength'].default_value=.24;b1.inputs['Distance'].default_value=.13
lk.new(small.outputs[0],b2.inputs['Height']);lk.new(b1.outputs[0],b2.inputs['Normal']);b2.inputs['Strength'].default_value=.26;b2.inputs['Distance'].default_value=.38
lk.new(b2.outputs[0],pn.inputs['Normal']);lk.new(mix.outputs[0],pn.inputs['Base Color'])
def makeland(rings):
 vv=[];ee=[];iids=[]
 for p in rings:
  start=len(vv)
  vv += [Vector(q) for q in p]
  ee += [(start+i,start+(i+1)%len(p)) for i in range(len(p))]
  iids.append(list(range(start,len(vv))))
 outer=rings[0];xs=[x for x,y in outer];ys=[y for x,y in outer]
 for x in range(int(min(xs)),int(max(xs))+1,21):
  for y in range(int(min(ys)),int(max(ys))+1,21):
   p=(x+random.uniform(-3,3),y+random.uniform(-3,3))
   if -430 < x < 820 and -280 < y < 1200:continue
   if inside(*p,outer) and not any(inside(*p,q) for q in rings[1:]):vv.append(Vector(p))
 for x in range(int(max(-430,min(xs))),int(min(820,max(xs)))+1,7):
  for y in range(int(max(-280,min(ys))),int(min(1200,max(ys)))+1,7):
   p=(x+random.uniform(-1,1),y+random.uniform(-1,1))
   if inside(*p,outer) and not any(inside(*p,q) for q in rings[1:]):vv.append(Vector(p))
 pts,edges2,faces,*other=delaunay_2d_cdt(vv,ee,iids,1,.005)
 boundary={(round(x,3),round(y,3)) for p in rings for x,y in p}
 landZ=lambda x,y:.40 if (round(x,3),round(y,3)) in boundary else zland(x,y)
 tt=[]
 for f in faces:
  xy=[pts[i] for i in f];x=sum(q.x for q in xy)/len(xy);y=sum(q.y for q in xy)/len(xy)
  if not inside(x,y,outer) or any(inside(x,y,q) for q in rings[1:]):continue
  q0,q1,q2=xy[:3]
  if (q1.x-q0.x)*(q2.y-q0.y)-(q1.y-q0.y)*(q2.x-q0.x)<0:f=f[::-1]
  tt.append(f)
 add(coast,'Faithful stage terrain · NOAA and USGS',grass,[(q.x,q.y,landZ(q.x,q.y)-.018) for q in pts],tt)
 for ring in rings:
  for a,b in zip(ring,ring[1:]+ring[:1]):
   face(coast,'Gravel intertidal terrain lip',beach,(*a,.382),(*b,.382),(*b,-.29),(*a,-.29))
for rings in rings_all:makeland(rings)
# Native maritime alder clumps hug break-of-slope. No huge pine forest on Kodiak pasture.
alder1=mat('Kodiak coastal alder shade',(.070,.136,.080),.89,grain=.18)
alder2=mat('Kodiak coastal alder crowns',(.134,.216,.088),.90,grain=.19)
alder3=mat('Kodiak coastal willow leaf clusters',(.107,.174,.095),.86,grain=.16)
bark=mat('Coastal birch bark',(.23,.193,.112),.92)
def shrub(c,p,z,h,r):
 x,y=p
 pole(c,'Low coastal alder stems',bark,(x,y,z-.09),(x+.25,y-.07,z+h*.58),.09,.038,5)
 for j in range(3):
  a=random.random()*6.283;d=random.uniform(.25,.55)*r
  q=(x+d*M.cos(a),y+d*M.sin(a),z+h*(.68+.17*random.random()))
  rr=r*random.uniform(.61,.95);hh=h*random.uniform(.37,.54)
  pole(c,'Rhythm of wind-pruned alder leaf masses',random.choice([alder1,alder2,alder3]),(q[0],q[1],q[2]-hh*.46),(q[0]+.13,q[1]+.05,q[2]+hh*.45),rr,rr*.55,7)
# Town vegetation only clear of walls, circuits, and piers. Additional slopes remain presentation-only.
for k in range(2950):
 x=random.uniform(-690,470);y=random.uniform(-350,1280);z=zland(x,y)
 if z<10.4 or z>98 or not isLand(x,y) or grassindex(x,y,z) not in [1,7]:continue
 if math.dist((x,y),church)<21:continue
 c=town if (k<1000 and -400<x<200 and -150<y<760) else coast
 shrub(c,(x,y),z,random.uniform(1.38,4.52),random.uniform(.64,2.1))
# Mild streaks/tint plus reference-only procedural water; coast is not exported in this art module.
sea=mat('Sitkalidak Strait glacial salt water',(.026,.093,.122),.225,.17)
n=sea.node_tree.nodes;l=sea.node_tree.links;p=n.get('Principled BSDF')
geoN=n.new('ShaderNodeNewGeometry')
noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=.38;noise.inputs['Detail'].default_value=4.2;noise.inputs['Roughness'].default_value=.68;l.new(geoN.outputs['Position'],noise.inputs['Vector'])
noise2=n.new('ShaderNodeTexNoise');noise2.inputs['Scale'].default_value=.025;noise2.inputs['Detail'].default_value=3.0;l.new(geoN.outputs['Position'],noise2.inputs['Vector'])
ramp=n.new('ShaderNodeValToRGB')
ramp.color_ramp.elements[0].color=(.011,.052,.075,1)
ramp.color_ramp.elements[1].color=(.044,.125,.144,1)
l.new(noise2.outputs['Fac'],ramp.inputs['Fac']);l.new(ramp.outputs[0],p.inputs['Base Color'])
bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.40;bump.inputs['Distance'].default_value=.22
l.new(noise.outputs['Fac'],bump.inputs['Height']);l.new(bump.outputs['Normal'],p.inputs['Normal'])
box(water,'Stage ocean only',sea,(-220,150,-.26),(10000,10000,.43))
for (c,name,m),(vs,fs) in V.items():
 if not fs:continue
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(vs,[],fs);mesh.update()
 ob=bpy.data.objects.new(name,mesh);c.objects.link(ob);mesh.materials.append(m)
 if name.startswith('Faithful stage terrain'):
  for polygon in mesh.polygons:polygon.use_smooth=True
scene=bpy.context.scene
scene.world=bpy.data.worlds.new('Low cloud light over Kodiak Island');scene.world.use_nodes=True
bg=scene.world.node_tree.nodes.get('Background');bg.inputs['Color'].default_value=(.51,.64,.78,1);bg.inputs['Strength'].default_value=.56
sd=bpy.data.lights.new('Soft afternoon sun','SUN');sd.energy=1.74;sd.angle=.110
sun=bpy.data.objects.new('Soft afternoon sun',sd);water.objects.link(sun);sun.rotation_euler=(.58,.59,-.34)
def cam(name,pos,target,lens):
 d=bpy.data.cameras.new(name);d.lens=lens; d.clip_end=16000
 q=bpy.data.objects.new(name,d);water.objects.link(q);q.location=pos;q.rotation_euler=(Vector(target)-q.location).to_track_quat('-Z','Y').to_euler()
 return q
hero=cam('01 Old Harbor and the ferry berth from the strait',(335,-247,171),(-36,139,23),37)
close=cam('02 Working face and mooring dolphins',(102,-111,40),(-29,50,5),47)
marina=cam('03 Small craft harbor from the southeast',(755,458,198),(280,717,19),48)
scene.render.engine='CYCLES';scene.cycles.samples=14;scene.cycles.use_denoising=True
scene.render.resolution_x=1440;scene.render.resolution_y=900;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.view_settings.view_transform='AgX';scene.camera=hero
scene['dockCoordinates']='57.1997175, -153.3068125; original geo-referenced art, not for navigation'
scene['measurements']='Alaska DOT & PF Shore Facilities Survey 2022 / NOAA chart; 4.30 m dock datum estimated; 3DEP road grade'
scene['reference_policy']='No source map pixels or third-party photo textures in project.'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(Path.cwd()/'Old-Harbor-Ferry-Dock.blend'),compress=True)
for C,n in [(hero,'Old-Harbor-Overview.png'),(close,'Old-Harbor-Ferry-Dock.png'),(marina,'Old-Harbor-Small-Craft.png')]:
 scene.camera=C;scene.render.filepath=str(Path.cwd()/n);bpy.ops.render.render(write_still=True)
