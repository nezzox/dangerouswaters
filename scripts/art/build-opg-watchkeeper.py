import bpy, math, random, os
from mathutils import Vector
from math import sin,cos,pi
random.seed(74)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
def mat(n,c,m=0,r=.5):
 a=bpy.data.materials.new(n); a.use_nodes=True; a.diffuse_color=(*c,1); q=a.node_tree.nodes.get('Principled BSDF');q.inputs['Base Color'].default_value=(*c,1);q.inputs['Metallic'].default_value=m;q.inputs['Roughness'].default_value=r;return a
teal=mat('Petrol enamel • hull',(.012,.112,.118),.35,.34)
rim=mat('Deck edge | oxidized teal',(.025,.19,.19),.45)
red=mat('Antifouling oxide',(.23,.044,.023),.12)
dark=mat('Wet rubber',(.011,.018,.02),.12,.66)
steel=mat('Salt-stained stainless',(.32,.43,.45),.78,.31)
deck=mat('Nonskid grey',(.073,.10,.104),.14,.65)
ivory=mat('Bone white paint',(.77,.79,.7),.12,.38)
orange=mat('Safety ember orange',(.87,.175,.038),.18)
glass=mat('Green wheelhouse glazing',(.018,.075,.088),.58,.15)
light=mat('Warm navigation / work lamp',(.99,.52,.15),.12,.26)
q=light.node_tree.nodes.get('Principled BSDF');q.inputs['Emission Color'].default_value=(1,.46,.12,1);q.inputs['Emission Strength'].default_value=1.65
white=mat('OPG lettering',(.93,.94,.85),.05)
life=mat('Liferaft shell',(.69,.75,.70),.15)
oil=mat('Brass hardware',(.39,.21,.066),.64)
for a,amount,scale in [(teal,.18,6),(deck,.28,10),(red,.17,7),(ivory,.055,12)]:
 nt=a.node_tree;n=nt.nodes; q=n.get('Principled BSDF')
 t=n.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=scale;t.inputs['Detail'].default_value=3
 ramp=n.new('ShaderNodeValToRGB'); base=tuple(q.inputs['Base Color'].default_value)[:3]
 for e,f in zip(ramp.color_ramp.elements,(1-amount,1+amount)):e.color=(*[min(1,v*f) for v in base],1)
 nt.links.new(t.outputs['Fac'],ramp.inputs[0]);nt.links.new(ramp.outputs[0],q.inputs['Base Color'])
 b=n.new('ShaderNodeBump');b.inputs['Strength'].default_value=.15;b.inputs['Distance'].default_value=.065;nt.links.new(t.outputs['Fac'],b.inputs['Height']);nt.links.new(b.outputs[0],q.inputs['Normal'])
def finish(o,n,a,b=0):
 o.name=n;o.data.materials.append(a)
 if b:
  p=o.modifiers.new('Soft fabricated edges','BEVEL');p.width=b;p.segments=3
  p=o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
 return o
def mesh(n,v,f,a,b=0,mats=None,inds=None):
 d=bpy.data.meshes.new(n);d.from_pydata(v,[],f);d.update();o=bpy.data.objects.new(n,d);bpy.context.collection.objects.link(o);finish(o,n,a,b)
 for m in (mats or []):d.materials.append(m)
 if inds:
  for p,i in zip(d.polygons,inds):p.material_index=i
 return o
def cube(n,p,s,a,b=.045,rz=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=p);o=bpy.context.object;o.dimensions=s;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.rotation_euler.z=rz;return finish(o,n,a,b)
def tube(n,a,b,r,m,verts=12,r2=None):
 A=Vector(a);B=Vector(b);d=B-A
 bpy.ops.mesh.primitive_cone_add(vertices=verts,radius1=r,radius2=r if r2 is None else r2,depth=d.length,location=(A+B)*.5)
 o=bpy.context.object;o.rotation_euler=d.to_track_quat('Z','Y').to_euler();finish(o,n,m)
 for p in o.data.polygons:p.use_smooth=len(p.vertices)==4
 return o
def line(n,pts,r,m,cyclic=False):
 c=bpy.data.curves.new(n,'CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=2;s=c.splines.new('POLY');s.points.add(len(pts)-1)
 for p,co in zip(s.points,pts):p.co=(*co,1)
 s.use_cyclic_u=cyclic;o=bpy.data.objects.new(n,c);bpy.context.collection.objects.link(o);o.data.materials.append(m);return o
def torus(n,p,R,r,a,rot=(0,0,0)):
 bpy.ops.mesh.primitive_torus_add(major_segments=32,minor_segments=10,location=p,major_radius=R,minor_radius=r,rotation=rot);o=finish(bpy.context.object,n,a)
 for q in o.data.polygons:q.use_smooth=True
 return o
def label(n,t,p,size,a,rot=(pi/2,0,0)):
 c=bpy.data.curves.new(n,'FONT');c.body=t;c.align_x='CENTER';c.align_y='CENTER';c.size=size;c.extrude=.004;c.bevel_depth=.002
 font='/usr/share/fonts/TTF/DejaVuSans-Bold.ttf'
 if os.path.isfile(font):c.font=bpy.data.fonts.load(font)
 o=bpy.data.objects.new(n,c);bpy.context.collection.objects.link(o);o.location=p;o.rotation_euler=rot;o.data.materials.append(a);return o
# transverse loft, high flared bow, full workboat stern.
stations=[(-9,2.1,1.1),(-8.75,2.63,1.16),(-7.3,2.86,1.22),(-4.3,3,1.25),(0,3.04,1.3),(3.8,2.97,1.42),(6.1,2.60,1.67),(7.7,1.85,1.93),(8.85,.94,2.14),(9.5,.04,2.31)]
levels=[(-1.48,.06),(-1.28,.49),(-.91,.73),(-.42,.88),(-.10,.93),(.18,.956),(.62,.982),(1,1)]
v=[]
for x,w,top in stations:
 for s in (-1,1):
  for z,wf in levels:
   v.append((x+(min(z,0)*.62 if x>7.5 else 0),s*w*wf,(z*top if z>0 else z)+(max(0,x-6)*.035 if z<0 else 0)))
f=[];ids=[]
for i in range(len(stations)-1):
 for side in range(2):
  for k in range(7):
   j=i*16+side*8+k;face=(j,j+16,j+17,j+1);f.append(face if side==0 else face[::-1]);ids.append(1 if k<4 else (2 if k==4 else 0))
 for k in [0,7]:
  j=i*16+k;f.append((j,j+8,j+24,j+16) if k==7 else (j,j+16,j+24,j+8));ids.append(3 if k==7 else 1)
for i in (0,len(stations)-1):
 j=i*16;f.append(tuple([j+k for k in range(8)]+[j+k for k in range(15,7,-1)]));ids.append(0)
h=mesh('OPG WATCHKEEPER | lofted steel hull',v,f,teal,.045,[red,ivory,deck],ids)
for side in [-1,1]:
 for z,r,a in [(.99,.055,rim),(.79,.09,dark)]:
  line('Welded sheer / rubber strake',[(x,side*(w+.025),top*z) for x,w,top in stations],r,a)
 for x,w,top in stations[2:9]:
  for dx in [-.10,.10]:
   p=(x+dx,side*(w*.98+.02),top*.69);tube('Side fairlead bolts',(p[0],p[1]-.02,p[2]),(p[0],p[1]+.02,p[2]),.035,steel,8)
 # long side inscription kept on broad flat portions of hull
 rot=(pi/2,0,0) if side==-1 else (pi/2,0,pi)
 sign=-1 if side==-1 else 1
 label('Hull name '+str(side),'W A T C H K E E P E R',(.2,side*3.052,.64),.33,white,rot)
 for x in [-8,-6.5,-4.9,5.6,6.65]:
  y=side*(2.88 if x<0 else (2.79 if x<6 else 2.45)); z=1.18 if x<0 else 1.65
  torus('Hanging dock tyre',(x,y,z-.19),.295,.10,dark,(pi/2,0,0))
  line('Fender lashing',[(x-.22,y,z+.23),(x-.04,y,z+.1),(x+.18,y,z+.23)],.029,oil)
 def width(x):
  for (x0,w0,z0),(x1,w1,z1) in zip(stations,stations[1:]):
   if x0<=x<=x1:
    t=(x-x0)/(x1-x0);return (w0+(w1-w0)*t,z0+(z1-z0)*t)
  return (0,2.3)
 pts=[]
 for x in [-8.85,-7.8,-6.3,-4.8,-3.3,-1.7,-.1,1.5,3.1,4.7,6,7.15,8.15,8.9,9.3]:
  w,z=width(x);y=side*(w-.12);pts.append((x,y,z+.76))
  tube('Guardrail upright',(x,y,z-.05),(x,y,z+.76),.049,steel)
 for dz in [0,-.34]:line('Continuous guardrail',[(x,y,z+dz) for x,y,z in pts],.052 if dz==0 else .03,steel)
 for x in [-7.3,-6.3,6.8,7.7]:
  w,z=width(x);y=side*min(w-.3,2.1)
  tube('Mooring bitt',(x,y,z),(x,y,z+.32),.14,dark,16);tube('Bitt cap',(x,y,z+.26),(x,y,z+.34),.18,steel,16)
# Aft workshop, wheelhouse, flybridge
cube('Wheelhouse lower shell',(.45,0,2.37),(6.5,4.35,2.06),ivory,.20)
cube('Dark green cabin kickplate',(.45,0,1.68),(6.62,4.45,.31),rim,.09)
cube('Inset deckhouse shadow trim',(.43,0,3.39),(6.66,4.56,.19),rim,.09)
def frustum(n,x0,x1,y,z0,z1,a,b=.08):
 v=[(x0,-y,z0),(x1,-y,z0),(x1,y,z0),(x0,y,z0),(x0+.2,-y+.20,z1),(x1-.36,-y+.20,z1),(x1-.36,y-.20,z1),(x0+.2,y-.20,z1)]
 return mesh(n,v,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],a,b)
frustum('Raked wheelhouse',.3,4.85,1.92,3.48,5.10,ivory)
frustum('Teal wheelhouse roof',.27,4.83,2.036,5.04,5.27,rim)
def window(n,p1,p2,up,normal):
 A=Vector(p1);B=Vector(p2);U=Vector(up);N=Vector(normal)
 v=[A+N,B+N,B+U+N,A+U+N];mesh(n,v,[(0,1,2,3)],glass)
 line(n+' gasket',[tuple(p) for p in v],.048,dark,True)
for s in [-1,1]:
 for x in [.68,1.58,2.48,3.38]:
  window('Aft/side bridge glass',(x,s*1.869,3.94),(x+.74,s*1.869,3.94),(.13,-s*.104,.85),(0,s*.029,0))
 for y in [-1.22,0,1.22]:
  pass
 for x in [-1.81,-.86,2.26]:
  cube('Deckhouse glazing gasket',(x,s*2.186,2.63),(.72,.055,.61),dark,.07)
  cube('Deckhouse glazing',(x,s*2.217,2.63),(.56,.022,.46),glass,.054)
 rot=(pi/2,0,0) if s==-1 else (pi/2,0,pi)
 label('OPG cabin badge','O P G',(.74,s*2.203,2.62),.56,rim,rot)
 label('Ocean Preservation Group','OCEAN PRESERVATION GROUP',(.72,s*2.211,2.14),.205,rim,rot)
 torus('Life ring',(-2.39,s*2.23,2.40),.28,.078,orange,(pi/2,0,0))
 for t in (0,pi/2,pi,1.5*pi):
  x=-2.39+cos(t)*.28;z=2.40+sin(t)*.28
  cube('Life ring reflective tape',(x,s*2.30,z),(.11,.035,.092),ivory,.02)
 # brow light and steps
 cube('Bridge worklight bracket',(3.92,s*1.93,4.99),(.36,.28,.16),dark)
 cube('Bridge worklight lens',(3.94,s*2.08,4.99),(.24,.02,.095),light,.012)
 for j in range(7):
  x=-3.63+j*.15;z=1.55+j*.25
  cube('Aft access ladder tread',(x,s*1.86,z),(.30,.54,.07),steel,.02)
 for dy in [-.26,.26]:
  tube('Aft access ladder stringer',(-3.77,s*1.86+dy,1.4),(-2.66,s*1.86+dy,3.3),.055,steel,10)
for y in [-1.56,-.52,.52]:
 window('Forward windshield',(4.747,y,3.98),(4.747,y+.96,3.98),(-.176,0,.79),(.021,0,0))
 tube('Windshield wiper',(4.731,y+.70,4.08),(4.627,y+.18,4.52),.019,dark,8)
# Equipment on foredeck and open aft deck.
for x,y,l,w in [(-5.3,-.88,1.24,.89),(-5.3,.19,1.24,.89),(-6.64,.18,1.34,.9),(-6.61,-.95,1.38,.95)]:
 cube('Weathered cargo case',(x,y,1.56),(l,w,.54),rim,.07);cube('Cargo-case lid',(x,y,1.84),(l+.065,w+.065,.12),dark)
 for d in [-.29,.29]:cube('Safety webbing',(x+d,y,1.913),(.085,w+.06,.02),orange,.009)
for s in [-1,1]:
 for x in [-4.3,-7.5]:
  y=s*1.84
  tube('Aft deck cable drum',(x,y-.35,1.67),(x,y+.35,1.67),.29,oil,24)
  for dy in [-.36,.31]:tube('Drum cheek',(x,y+dy,1.67),(x,y+dy+.05,1.67),.345,rim,24)
  for dy in range(-5,6):torus('Layered cable wrap',(x,y+dy*.049,1.67),.294,.014,dark,(pi/2,0,0))
for s in [-1,1]:
 for x in [-1.65,-.61]:
  y=s*.89
  tube('Encapsulated life raft',(x-.49,y,3.75),(x+.49,y,3.75),.31,life,24)
  for d in [-.34,.34]:torus('Raft tie-down',(x+d,y,3.75),.31,.026,orange,(0,pi/2,0))
for s in [-1,1]:
 for x in [-2.2,-1.82]:
  tube('Stack base',(x,s*.48,3.43),(x+.05,s*.48,4.68),.14,steel,16)
  tube('Canted stack exit',(x+.05,s*.48,4.68),(x-.22,s*.48,4.91),.15,dark,16)
for j in range(8):
 x=5.9+j*.17
 cube('Foredeck hatch grip',(x,0,1.76+j*.025),(.045,1.47,.05),steel,.012)
cube('Foredeck machinery hatch',(6.4,0,1.69),(1.72,1.62,.21),rim,.09)
for s in [-1,1]:
 tube('Anchor winch axle',(7.62,-.69,2.01),(7.62,.69,2.01),.22,steel,20)
 tube('Anchor winch cheek',(7.62,s*.49-.07,2.01),(7.62,s*.49+.07,2.01),.35,dark,20)
 for j in range(12):
  x=7.68+j*.116
  torus('Foredeck chain link',(x,s*.33,2.08+.012*j),.085,.020,oil,(0,(j%2)*pi/2,0))
# Mast, radar, distinctly visible loudspeakers
for s in [-1,1]:
 tube('Goalpost mast leg',(2.07,s*1.17,5.19),(2.12,s*.92,6.81),.115,steel,12)
tube('Mast yardarm',(2.12,-1.40,6.8),(2.12,1.40,6.8),.085,steel,12)
tube('Mast spine',(2.12,0,5.30),(2.18,0,8.12),.098,steel,12,r2=.041)
tube('Radar pedestal',(2.13,0,6.80),(2.13,0,7.07),.19,dark)
cube('Horizontal radar bar',(2.13,0,7.13),(.23,2.72,.17),ivory,.06)
for s in [-1,1]:
 p=Vector((2.44,s*.83,6.59)); end=p+Vector((.65,s*.29,.065))
 tube('PA horn flare',p,end,.125,ivory,28,r2=.31)
 d=(end-p).normalized()
 tube('Horn recessed black cone',end-.069*d,end+.009*d,.227,dark,28)
 tube('Horn rim',end-.014*d,end+.034*d,.302,steel,28)
 tube('Horn interior face',end+.035*d,end+.046*d,.256,dark,28)
 for x in [.93,3.75]:
  tube('Whip aerial',(x,s*1.35,5.22),(x-.14,s*1.40,7.44),.023,dark,8,r2=.007)
 cube('Roof position light',(3.68,s*1.83,5.25),(.30,.21,.14),light,.035)
tube('Beacon base',(2.17,0,7.57),(2.17,0,7.67),.106,dark)
tube('Amber beacon',(2.17,0,7.67),(2.17,0,7.79),.092,light)
# Independent source collection, clear naming
scene=bpy.context.scene
vessel=bpy.data.collections.new('01 • OPG Watchkeeper | vessel');scene.collection.children.link(vessel)
for o in list(scene.objects):
 for c in list(o.users_collection):c.objects.unlink(o)
 vessel.objects.link(o)
origin=bpy.data.objects.new('WATCHKEEPER • waterline origin',None);vessel.objects.link(origin)
for o in list(vessel.objects):
 if o!=origin:o.parent=origin
stage=bpy.data.collections.new('02 • Preview ocean and lights');scene.collection.children.link(stage)
def stage_obj(o):
 for c in list(o.users_collection):c.objects.unlink(o)
 stage.objects.link(o);return o
# Ocean with modeled wind chop plus shader micro ripples.
sea=mat('Cold Bering sea',(.022,.106,.131),.18,.27)
nt=sea.node_tree; q=nt.nodes.get('Principled BSDF');q.inputs['IOR'].default_value=1.333
val=nt.nodes.new('ShaderNodeTexNoise');val.inputs['Scale'].default_value=115;val.inputs['Detail'].default_value=4
b=nt.nodes.new('ShaderNodeBump');b.inputs['Strength'].default_value=.33;b.inputs['Distance'].default_value=.10;nt.links.new(val.outputs['Fac'],b.inputs['Height']);nt.links.new(b.outputs[0],q.inputs['Normal'])
N=150;L=95
def height(x,y):
 return -.34+.12*sin(x*.59+y*.36)+.10*sin(-.31*x+y*.91)+.046*sin(x*1.62+y*1.88)
v=[]; f=[]
for j in range(N):
 y=(j/(N-1)-.5)*L
 for i in range(N):
  x=(i/(N-1)-.5)*L;v.append((x,y,height(x,y)))
for j in range(N-1):
 for i in range(N-1):
  n=j*N+i;f.append((n,n+1,n+1+N,n+N))
o=stage_obj(mesh('Preview ocean surface',v,f,sea))
for face in o.data.polygons:face.use_smooth=True
foam=mat('Sea foam',(.38,.60,.59),.05,.58)
# Broken foam strokes close to hull, with spacing and variation.
for s in [-1,1]:
 for j in range(33):
  x=random.uniform(-15,8.3);w=2.93 if x<4 else 3-(x-4)*.43
  if x < -8.7:w-=(-x-8.7)*.34
  y=s*(w+random.uniform(.13,1.02))
  ll=random.uniform(.14,.72)
  pts=[(x+ll*k/4,y+s*(k*.026+sin(k*1.1)*.025),height(x+ll*k/4,y+s*(k*.026+sin(k*1.1)*.025))+.024) for k in range(5)]
  stage_obj(line('Broken surface foam',pts,random.uniform(.011,.029),foam))
world=bpy.data.worlds.new('Overcast maritime sky');world.use_nodes=True;scene.world=world
world.node_tree.nodes.get('Background').inputs[0].default_value=(.42,.60,.75,1)
world.node_tree.nodes.get('Background').inputs[1].default_value=.51
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
def area(n,p,e,size,c,target):
 d=bpy.data.lights.new(n,'AREA');d.energy=e;d.shape='DISK';d.size=size;d.color=c;o=bpy.data.objects.new(n,d);stage.objects.link(o);o.location=p;aim(o,target)
area('Break in clouds',(-7,-15,17),4900,14,(1,.86,.67),(0,0,2))
area('Sea sky fill',(2,10,16),4100,16,(.58,.81,1),(0,0,2))
area('Bridge highlights',(11,2,16),3000,10,(.89,.94,1),(0,0,1))
d=bpy.data.lights.new('Soft directional key','SUN');d.energy=1.25;d.angle=.28;o=bpy.data.objects.new('Soft directional key',d);stage.objects.link(o);o.rotation_euler=(.39,-.40,-.33)
def cam(n,p,t,lens):
 d=bpy.data.cameras.new(n);d.lens=lens;o=bpy.data.objects.new(n,d);stage.objects.link(o);o.location=p;aim(o,t);return o
hero=cam('01 • Bow approach', (19,-29,13.2),(.2,0,2.45),57)
stern=cam('02 • Aft deck', (-21,27,17),(-.25,0,2.35),58)
scene.camera=hero;scene.render.engine='CYCLES';scene.cycles.samples=16;scene.cycles.use_denoising=True
scene.render.resolution_x=1440;scene.render.resolution_y=900;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.view_settings.view_transform='AgX'
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('OPG-Watchkeeper.blend'),compress=True)
for c,n in [(hero,'OPG-Watchkeeper-Bow.png'),(stern,'OPG-Watchkeeper-Stern.png')]:
 scene.camera=c;scene.render.filepath=os.path.abspath(n);bpy.ops.render.render(write_still=True)
