"""Model and export the original M/V Highwater Exchange.
Blender 4.5: blender -b --python art/highwater-exchange/build.py -- DIR
Game authors in metres with +X forward, +Y up, +Z starboard.
"""
import base64
import math
from pathlib import Path
import struct
import sys
import bpy
from mathutils import Vector

OUT = Path(sys.argv[sys.argv.index('--')+1]).expanduser().resolve()
OUT.mkdir(parents=True, exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
for col in list(bpy.data.collections):
    bpy.data.collections.remove(col)
materials = {}
export_groups = []

def paint(name, rgb, rough=.62, emit=0, metallic=.20):
    values = tuple(int(rgb[i:i+2],16)/255 for i in (0,2,4))
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*values,1)
    mat.use_nodes = True
    node = mat.node_tree.nodes.get('Principled BSDF')
    node.inputs['Base Color'].default_value = (*values,1)
    node.inputs['Roughness'].default_value = rough
    node.inputs['Metallic'].default_value = metallic
    node.inputs['Emission Color'].default_value = (*values,1)
    node.inputs['Emission Strength'].default_value = emit*.45
    materials[name] = (mat, (*values,rough,emit))
    return mat

navy=paint('Deep Prussian blue', '233d51')
navy2=paint('Weathered side plates','304b5d',.72)
navy3=paint('Sheltered blue steel','1f3444')
boot=paint('Antifouling red oxide','79382b',.78)
rust=paint('Dulled iron oxide','785344',.91)
stripe=paint('Warm painted sheer stripe','bd8752',.74)
zinc=paint('Galvanized structural steel','89948d',.44,metallic=.52)
gunmetal=paint('Oiled steel','26383e',.51,metallic=.49)
black=paint('Fender rubber and hatch seals','182326',.87,metallic=.02)
cream=paint('Sun-faded wheelhouse cream','d4cbb0',.71)
visor=paint('Cream highlights','ebe0c4',.49)
weather=paint('Heavy weathering and seams','a89574',.81)
teal=paint('Blue-green bridge glass','25474e',.22,metallic=.58)
window=paint('Pale horizon in glazing','46626a',.26,metallic=.54)
floor=paint('Deck anti-slip plate','647671',.88)
lane=paint('Dark receiver tread','455b59',.86)
pad=paint('Faded deck marking','bfaa63',.78)
orange=paint('Crane mustard enamel','c48736',.62)
clay=paint('Red oxide machinery','a85335',.66)
storage=paint('Cold-store forest enamel','426460',.64)
glow=paint('Warm task lamp','ffc66e',.32,1.20)
signal=paint('Amber marker and bridge spill','ffe3a3',.31,.53)
portlight=paint('Red port navigation lens','e14c36',.41,.7)
starlight=paint('Green starboard navigation lens','89d590',.37,.7)

def collection(name):
    col = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(col)
    export_groups.append(col)
    return col

def bp(p):
    x,y,z = p
    return (x,-z,y)

def gp(p):
    x,y,z = p
    return (x,z,-y)

def mesh(name, vs, faces, mats, col, assignment=None):
    data=bpy.data.meshes.new(name)
    data.from_pydata([bp(p) for p in vs],[],faces)
    data.update()
    obj=bpy.data.objects.new(name, data)
    col.objects.link(obj)
    for m in mats:data.materials.append(m)
    if assignment:
        for i,k in enumerate(assignment):data.polygons[i].material_index=k
    return obj

def box(name, p, dim, mat, col):
    x,y,z=p; w,h,d=(v/2 for v in dim)
    vs=[(x+i*w,y+j*h,z+k*d) for i,j,k in [(-1,-1,-1),(1,-1,-1),(1,-1,1),(-1,-1,1),(-1,1,-1),(1,1,-1),(1,1,1),(-1,1,1)]]
    return mesh(name,vs,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(3,2,6,7),(0,3,7,4),(1,5,6,2)],[mat],col)

def bar(name,a,b,width,depth,mat,col):
    a=Vector(a); delta=Vector(b)-a; v=delta.normalized()
    u=v.cross(Vector((0,1,0))) if abs(v.y)<.98 else v.cross(Vector((0,0,1)))
    u.normalize(); n=v.cross(u).normalized()
    vs=[a+t*delta+i*u*width/2+j*n*depth/2 for t,i,j in [(0,-1,-1),(0,1,-1),(0,1,1),(0,-1,1),(1,-1,-1),(1,1,-1),(1,1,1),(1,-1,1)]]
    return mesh(name,vs,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],[mat],col)

def pipe(name,a,b,r,mat,col,sides=8):
    a=Vector(a); delta=Vector(b)-a; v=delta.normalized()
    u=v.cross(Vector((0,1,0))) if abs(v.y)<.98 else v.cross(Vector((0,0,1)))
    u.normalize(); n=v.cross(u).normalized()
    vs=[a+delta*t+r*(math.cos(k*math.tau/sides)*u+math.sin(k*math.tau/sides)*n) for t in (0,1) for k in range(sides)]
    faces=[tuple(range(sides-1,-1,-1)),tuple(range(sides,sides*2))]
    faces.extend((k,(k+1)%sides,(k+1)%sides+sides,k+sides) for k in range(sides))
    return mesh(name,vs,faces,[mat],col)

def slab(name, plan, bottom, top, mat, col):
    vs=[(x,y,z) for y in (bottom,top) for x,z in plan]; n=len(plan)
    faces=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]
    faces.extend((i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n))
    return mesh(name,vs,faces,[mat],col)

def outline(x0,x1,z0,z1,d):
    return [(x0,z0+d),(x0+d,z0),(x1-d,z0),(x1,z0+d),(x1,z1-d),(x1-d,z1),(x0+d,z1),(x0,z1-d)]

def deckline(x0,x1,z0,z1,y=6.028,name='Deck stencil'):
    return box(name,((x0+x1)/2,y,(z0+z1)/2),(x1-x0,.009,z1-z0),pad,loading)

def lettering(name,text,size,p,mat,col,on_deck=False,port=False):
    font=bpy.data.curves.new(name,'FONT')
    font.body=text; font.align_x='CENTER';font.align_y='CENTER'
    font.size=size;font.extrude=.016;font.resolution_u=3
    obj=bpy.data.objects.new(name,font);col.objects.link(obj);font.materials.append(mat)
    obj.location=bp(p)
    obj.rotation_euler=(0,0,0) if on_deck else ((math.pi/2,0,math.pi) if port else (math.pi/2,0,0))
    return obj

# Stern to bow loft: near-vertical midship side at ±16 m, raised flared
# forecastle, lower forefoot, rounded stern chines and closed deck perimeter.
hull=collection('01 • Plated 190 m hull')
stations=[(-95,8.0),(-94,10.6),(-91,12.9),(-87,14.4),(-80,15.4),(-72,15.85),
          (-62,16),(-48,16),(-28,16),(-8,16),(12,16),(32,16),(49,16),
          (59,15.9),(67,15.35),(74,14.2),(81,12.17),(87,8.97),(91,5.51),(94,2.1),(95,.24)]
rings=[(-4.9,.60),(-2.2,.88),(.58,1),(1.2,1),(4.67,1),(4.86,.999),(6,.994)]
points=[]; indices={}
for i,(x,w) in enumerate(stations):
    for side in (-1,1):
        for j,(y,f) in enumerate(rings):
            bow=max(0,(x-52)/43)
            stern=max(0,(-x-73)/22)
            sheer=(2.65*bow*bow+.66*stern*stern)*max(0,(y-1.1)/4.9)
            # Forefoot rakes back relative to the stem.
            xp=x-5.3*bow*bow*max(0,(2-y)/7)
            indices[i,side,j]=len(points)
            points.append((xp,y+sheer,side*w*f))
faces=[]; assignments=[]
for i in range(len(stations)-1):
    for side in (-1,1):
        for j in range(len(rings)-1):
            face=[indices[i,side,j],indices[i+1,side,j],indices[i+1,side,j+1],indices[i,side,j+1]]
            if side<0:face.reverse()
            faces.append(face)
            assignments.append(0 if j<2 else 4 if j==4 else 3 if j==5 else 1+(i%5==1))
    j=len(rings)-1
    faces.append([indices[i,-1,j],indices[i,1,j],indices[i+1,1,j],indices[i+1,-1,j]])
    assignments.append(5)
    faces.append([indices[i,1,0],indices[i,-1,0],indices[i+1,-1,0],indices[i+1,1,0]])
    assignments.append(0)
for i in (0,len(stations)-1):
    edge=[indices[i,side,j] for side,js in [(-1,range(len(rings))),(1,range(len(rings)-1,-1,-1))] for j in js]
    faces.append(edge if i==0 else edge[::-1]);assignments.append(1)
mesh('Lofted hull • sheer, chines, boot top and deck',points,faces,[boot,navy,navy2,navy3,stripe,floor],hull,assignments)
for side in (-1,1):
    for k in range(5,len(stations)-5):
        x,w=stations[k]
        shade=navy3 if k%4 else rust
        box('Subtle welded plate edge',(x,2.38,side*(w+.006)),(.039,2.15,.016),shade,hull)
        for j in range(2):
            box('Drain streak',(x+.38+j*.29,4.52,side*(w+.006)),(.055,.22+j*.15,.018),shade,hull)
    for x in [-45,-28,-11,6,23,40]:
        box('Recessed topside scupper',(x,5.47,side*15.927),(1.40,.20,.10),black,hull)
        box('Oxide lip below scupper',(x,5.32,side*15.947),(1.18,.07,.06),rust,hull)
    for x in [-48,-43,-32,-27,-16,-11,0,5,16,21,32,37,48,53]:
        for dx in [-.77,.77]:
            box('Port-mounted fender backing',(x+dx,2.93,side*15.96),(.27,3.43,.28),zinc,hull)
        box('Quay fender rubber',(x,2.83,side*16.02),(1.70,3.18,.42),black,hull)
        for y in [1.71,2.31,2.91,3.51,4.20]:
            box('Ribbed dock fender',(x,y,side*16.18),(1.80,.21,.23),gunmetal,hull)
        box('Mustard fender cap',(x,4.70,side*16.16),(1.75,.24,.31),orange,hull)
    for x in [-57.4,53.8,58.4]:
        for j in range(5):
            box('Draft datum',(x+j%2*.13,.43+j*.34,side*16.023),(.42,.046,.039),cream,hull)
    lettering('Topsides painted name','HIGHWATER EXCHANGE',1.16,(40*side,5.25,side*16.10),cream,hull,port=side<0)
    lettering('Load line marks','H W   /   1 9 0',.46,(-6*side,1.58,side*16.025),visor,hull,port=side<0)

bridge=collection('02 • Bridge, catwalks and masts')
def structure(name,x0,x1,z0,z1,base,height,corner,mat,col,lid=visor):
    slab(name,outline(x0,x1,z0,z1,corner),base,base+height,mat,col)
    slab(name+' roof overhang',outline(x0-.32,x1+.37,z0-.31,z1+.31,corner+.12),base+height,base+height+.19,lid,col)

def railing(name,x0,x1,z,y,col,step=2.15):
    points=int(math.ceil((x1-x0)/step))
    for k in range(points+1):
        x=x0+(x1-x0)*k/points
        pipe(name+' stanchion',(x,y,z),(x,y+1.01,z),.052,zinc,col,6)
    for h in (.48,1.02):
        pipe(name+' safety rail',(x0,y+h,z),(x1,y+h,z),.044,zinc,col,6)

def ladder(name,x,z,start,end,col,wide=.65):
    for side in (-1,1):
        pipe(name+' stringer',(x+side*wide*.5,start,z),(x+side*wide*.5,end+.67,z),.046,zinc,col,6)
    for i in range(math.ceil((end-start)/.40)):
        y=start+min(end-start,.36*(i+1))
        pipe(name+' rung',(x-wide*.5,y,z),(x+wide*.5,y,z),.039,zinc,col,6)

tiers=[(-86,-54,-12.05,9.52,6.1,3.55,2.0),(-83,-55,-10.05,8.48,9.86,3.44,1.65),
       (-79,-56,-9.24,8.02,13.50,3.32,1.43)]
for t,(a,b,c,d,base,h,k) in enumerate(tiers):
    structure('Bridge tier '+str(t+1),a,b,c,d,base,h,k,cream if t<2 else navy2,bridge,visor if t<2 else cream)
    slab('Extended A-deck walkaround',outline(a-.65,b+1.25,c-1.10,d+1.05,k+.22),base+.20,base+.43,navy3,bridge)
    for z in [c-1.04,d+1]:
        railing('Bridge wing',a+k,b-k,z,base+.43,bridge,2.8)
    for j in range(9 if t==2 else 7):
        x=a+k+1.7+j*(b-a-2*k-3.4)/(8 if t==2 else 6)
        for z,side in [(c,-1),(d,1)]:
            center=(x,base+h*.68,z+side*.029)
            box('Window brass gasket',center,(1.98,1.32 if t==2 else .96,.13),gunmetal,bridge)
            box('Tinted insulated bridge glazing',(x,center[1],z+side*.108),(1.77,1.15 if t==2 else .80,.045),window if (j+t)%3==0 else teal,bridge)
            if t==2:
                box('Horizon glint',(x,center[1]+.40,z+side*.137),(1.52,.092,.032),window,bridge)
    for j in range(7):
        z=c+k+.85+j*(d-c-2*k-1.7)/6
        box('Forward glazing frame',(b+.021,base+h*.72,z),(.11,1.21,1.50),gunmetal,bridge)
        box('Forward panoramic glazing',(b+.104,base+h*.73,z),(.08,1.02,1.32),window if j%3==2 else teal,bridge)
    for j,x in enumerate((a+5.0,b-4.1)):
        z=d+.048
        box('Weather door casing',(x,base+1.08,z),(1.07,2.14,.11),gunmetal,bridge)
        box('Watertight door',(x,base+1.09,z+.075),(.88,1.94,.09),weather if t==2 else visor,bridge)
        box('Hinge side grip',(x+.29,base+1.06,z+.128),(.06,.32,.052),black,bridge)
    if t<2: ladder('Superstructure ladder',a+3.65,d+1.1,base+.43,base+h+.52,bridge)
    box('Painted bridge belt',(a+(b-a)*.5,base+.61,d+.075),(b-a-2*k,.20,.125),navy2,bridge)
lettering('Bridge nameboard','M/V HIGHWATER EXCHANGE',.91,(-67.4,11.38,8.56),navy3,bridge)
for z in [-6.70,5.25]:
    for j in range(2):
        x=-77.5-j*1.67
        pipe('Trunked engine exhaust',(x,16.9,z),(x-.65,21.3-j*.9,z),.76-j*.15,navy3,bridge,12)
        pipe('Oxide exhaust throat',(x-.56,20.72-j*.9,z),(x-.65,21.36-j*.9,z),.79-j*.15,clay,bridge,12)
        pipe('Exhaust stack cap',(x-.65,21.36-j*.9,z),(x-.65,21.48-j*.9,z),.78-j*.15,gunmetal,bridge,12)
    slab('Vent service plenum',outline(-81,-72,z-1.49,z+1.65,.42),16.9,18.05,navy2,bridge)
    for q in range(5):box('Engine vent louvre',(-76.5,17.35+q*.14,z+1.68),(6.1,.07,.07),zinc,bridge)
for z in [-3.6,3.6]:
    pipe('Radar rig lattice leg',(-69.8,17.02,z),(-63.7,23.18,z*.33),.16,zinc,bridge,8)
    pipe('Mast aft lattice leg',(-72.7,17.02,z),(-64.1,23.18,z*.33),.14,zinc,bridge,8)
    for j in range(3):
        pipe('Mast lattice diagonal',(-70.9+j*2.35,18.0+j*1.5,z*(.88-j*.19)),(-69.2+j*2.32,19.5+j*1.5,z*(.70-j*.19)),.066,gunmetal,bridge,6)
pipe('Main mast',(-63.8,18,0),(-63.8,27.50,0),.19,zinc,bridge,10)
pipe('Antenna staff',(-63.8,27.2,0),(-63.8,29,0),.044,gunmetal,bridge,6)
for y,reach in [(24.4,4.2),(27.3,1.6)]:
    pipe('Radar cross-tree',(-63.8,y,-reach),(-63.8,y,reach),.09,gunmetal,bridge,8)
    box('Radar scanner',(-63.8,y+.23,0),(.46,.22,reach*1.72),cream,bridge)
for z,mat in [(-8.14,portlight),(8.2,starlight)]:
    box('Navigation light hood',(-60.5,15.35,z),(.63,.59,.56),gunmetal,bridge)
    box('Navigation light lens',(-60.5,15.33,z+math.copysign(.32,z)),(.44,.33,.13),mat,bridge)
for z in [-5.2,5.2]:
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,radius=1,location=bp((-57.7,17.53,z)))
    o=bpy.context.object;o.name='Communications radome';o.scale=(1.03,1.02,.58);o.data.materials.append(cream)
    for c in list(o.users_collection):c.objects.unlink(o)
    bridge.objects.link(o)

loading=collection('03 • Open starboard auction receiving lanes')
slab('Reinforced receiver work deck',outline(-54.5,49,-2.62,13.4,1.18),6.004,6.025,lane,loading)
for x in range(-52,50,5):
    box('Tongued work deck plate',(x,6.04,5.5),(.075,.019,15.7),floor,loading)
for z in [12.4,13.1,-1.62]:
    for j in range(-53,51,3):
        if z<0 or ((j+54)%9!=0):deckline(j,j+1.63,z,z+.105)
for x in [-35,0,35]:
    for z in [10.54,11.38,12.24]:
        for dx in [-1,1]:
            bar('Receiving approach chevron',(x,6.05,z+.33),(x+dx*.42,6.05,z-.21),.09,.025,pad,loading)
for x in [-48.0,-29,-13,13,28,47]:
    for z in [12.65,14.4]:
        box('Recessed yellow deck attachment',(x,6.135,z),(.76,.11,.44),orange,loading)
        pipe('Tie point ring stem',(x,6.07,z),(x,6.35,z),.09,gunmetal,loading,8)
for x in [-35,0,35]:
    for dx in [-1,1]:
        box('Conveyor structural perimeter',(x+dx*2.19,6.68,5.68),(.29,.92,12.50),navy3,loading)
        box('Reinforced roller rails',(x+dx*2.15,7.15,5.66),(.18,.22,12.59),orange,loading)
        for z in [-.10,2.84,5.87,8.89,11.61]:
            bar('Roller triangular support',(x+dx*1.99,6.05,z-.57),(x+dx*2.03,6.85,z+.29),.14,.17,zinc,loading)
    for j in range(21):
        z=j*.57-.20
        pipe('Load-bearing conveyor roller',(x-2.04,7.02,z),(x+2.04,7.02,z),.211,zinc if j%6==0 else gunmetal,loading,8)
    box('Receiving head steel apron',(x,7.0,12.12),(4.65,.51,1.38),gunmetal,loading)
    box('Receiving lip mustard rail',(x,7.21,12.80),(4.6,.18,.27),orange,loading)
    for q in range(8):
        if q%2==0:box('Receiving lip safety black',(x-1.91+q*.545,7.21,12.944),(.35,.15,.024),black,loading)
    for t in (0,1):
        box('Recessed maintenance runner',(x-2.02+t*4.04,6.20,1),(.48,.20,1.48),clay,loading)
    lettering('Numbered hatch stencil',str(1+[-35,0,35].index(x)).zfill(2),1.69,(x-4.45,6.075,10.5),pad,loading,on_deck=True)
# Identifiable working gear keeps the open edge clear yet gives the lower deck scale.
for x,z,n in [(-44,7.53,2),(-21,7.9,3),(-11,10.05,2),(11,6.6,2),(22,7.65,3),(44,7.5,2)]:
    for j in range(n):
        xx=x-j*1.03
        box('Stacked blue auction tote',(xx,6.49,z),(.91,.855,1.23),storage if j%2==0 else navy2,loading)
        box('Raised tote lip',(xx,6.94,z),(.95,.12,1.27),zinc,loading)
        for k in (-.38,.38):
            box('Moulded auction tote stiffener',(xx+k,6.49,z+.626),(.087,.70,.04),gunmetal,loading)
    xx=x+.64
    for b in (-.43,.43):
        box('Painted pallet runner',(xx-.88,6.13,z+b),(n*.99+.46,.19,.16),rust,loading)
for x,z in [(-19.1,10.50),(17.2,9.24),(42.7,10.40)]:
    box('Deck wash hose base',(x,6.13,z),(1.54,.18,1.18),zinc,loading)
    for dx in [-.58,.58]:
        box('Hose reel cheeks',(x+dx,6.72,z),(.15,1.12,1.14),orange,loading)
        pipe('Reel flange',(x+dx-.07,6.69,z),(x+dx+.072,6.69,z),.50,gunmetal,loading,10)
    pipe('Wrapped deck wash hose',(x-.56,6.69,z),(x+.56,6.69,z),.36,clay,loading,10)
    for j in range(7):
        a=x-.49+j*.144
        pipe('Reel hose layer',(a,6.69,z),(a+.07,6.69,z),.39,black,loading,8)
# Long central transfer, splitter stations and three cold-store roller doors.
for x0,x1 in [(-49,-21),(-20,17),(18,48)]:
    xc=(x0+x1)/2
    box('Main transfer belt deck',(xc,6.91,-2.26),(x1-x0,.48,2.7),gunmetal,loading)
    for z in (-3.64,-.89):box('Belt raised sidewall',(xc,7.24,z),(x1-x0,.43,.16),zinc,loading)
    for x in range(math.ceil(x0),math.floor(x1),2):
        box('Belt linking seam',(x,7.17,-2.26),(.037,.025,2.60),zinc,loading)
for x in [-35,0,35]:
    slab('Scale and stainless grading station',outline(x-4.7,x+4.7,-6.8,-3.65,.31),6.02,7.75,zinc,loading)
    box('Protected blue sorting inlet',(x,7.65,-4.95),(8.21,.83,2.81),navy2,loading)
    for j in range(7):box('Grader fins',(x-3.55+j*1.17,8.10,-4.95),(.18,.16,2.7),zinc,loading)
    box('Orange scale motor',(x+4.45,7.04,-3.82),(1.20,1.28,1.2),clay,loading)
    box('Protected electrical housing',(x-4.75,7.68,-7.16),(1.2,2.56,.90),cream,loading)
    box('Electrical status window',(x-4.75,8.29,-6.67),(.46,.41,.075),signal,loading)
for x in [-46,-23,10,24,46]:
    box('Lidded blue wet sorting tank',(x,6.88,3.28),(2.62,1.71,2.76),storage,loading)
    box('Tank lid steel mesh rim',(x,7.79,3.28),(2.68,.17,2.84),zinc,loading)
    for j in range(4):box('Non-slip tank lid ribs',(x-1.00+j*.67,7.899,3.28),(.077,.05,2.61),gunmetal,loading)

store=collection('04 • Cold-storage block and rooftop service walk')
structure('Long insulated packing hall',-50,53,-14.27,-7.11,6.04,5.16,1.24,weather,store,lane)
for q,x in enumerate([-35,0,35]):
    for dx in [-4.6,4.6]:
        box('Braced insulated doorway pier',(x+dx,8.55,-6.98),(.64,4.94,.53),navy2,store)
    box('Stainless roller door surround',(x,8.47,-6.90),(8.6,4.75,.31),gunmetal,store)
    box('Recessed insulated roller door',(x,8.45,-6.714),(7.98,4.5,.15),storage,store)
    for y in range(12):
        box('Roller shutter seam',(x,6.48+y*.345,-6.606),(7.96,.043,.09),gunmetal,store)
    box('Recessed upper bay awning',(x,10.82,-6.04),(8.9,.27,2.08),navy3,store)
    box('Yellow protective bay awning beam',(x,10.73,-5.02),(9.05,.34,.38),orange,store)
    for j in [-3,3]:
        bar('Canopy diagonal',(x+j,9.92,-7.05),(x+j,10.74,-5.17),.16,.19,zinc,store)
        box('Industrial fixture housing',(x+j,10.49,-5.63),(1.12,.34,.58),gunmetal,store)
        box('Amber industrial task lamp',(x+j,10.264,-5.60),(.86,.114,.40),glow,store)
    lettering('Warehouse number',f'0{q+1}',1.40,(x+6.4,9.40,-6.926),visor,store)
for a in [-49,-12,18,39]:
    box('Cold-storage insulated panel',(a+4.0,8.3,-7.066),(7.03,4.31,.10),weather,store)
    for j in range(7):
        box('Standing-seam panel',(a+1.0+j,8.25,-6.995),(.10,4.18,.13),navy2 if j in (0,6) else cream,store)
for x in range(-45,51,8):
    box('Weathered rooftop vent bank',(x,11.58,-10.61),(3.25,.84,3.02),navy2,store)
    for j in range(5):
        box('Vent bank intake louvers',(x-1.10+j*.55,12.03,-10.61),(.17,.09,2.52),zinc,store)
pipe('Refrigerant supply line',(-48,11.82,-12.63),(52,11.82,-12.63),.14,zinc,store,8)
pipe('Refrigerant return line',(-48,11.69,-13.21),(52,11.69,-13.21),.135,clay,store,8)
for x in range(-47,51,6):
    box('Paired pipe clamp',(x,11.55,-12.96),(.27,.40,1.03),gunmetal,store)
railing('Packing hall rooftop catwalk',-48,51,-7.82,11.39,store,3.8)
for x in [-46,47]:ladder('Packing hall service ladder',x,-6.93,6.06,11.40,store)
box('Exchange service name board',(0,11.48,-6.97),(26.5,1.32,.42),navy3,store)
lettering('Exchange service sign','HIGHWATER   /   FISH  EXCHANGE',1.02,(0,11.46,-6.737),visor,store)

gantry=collection('05 • Three traveling lattice gantries and crab slings')
for i,x in enumerate([-44.5,-8.5,26.5]):
    for z in (-12.3,12.95):
        box('Gantry bolted footplate',(x,6.17,z),(2.09,.29,2.1),navy3,gantry)
        for dx in [-.54,.54]:
            for dz in [-.55,.55]:
                pipe('Gantry girder leg',(x+dx,6.29,z+dz),(x+dx,18.05,z+dz),.118,orange,gantry,6)
            for y in (6.6,9.42,12.22,15.10,17.92):
                bar('Tower horizontal tie',(x+dx,y,z-.55),(x+dx,y,z+.55),.16,.16,gunmetal,gantry)
            for n,y in enumerate((6.6,9.42,12.22,15.10)):
                s=(-1)**n
                bar('Tower Warren web',(x+dx,y,z-.55*s),(x+dx,y+2.55,z+.55*s),.16,.18,orange,gantry)
        for y in (6.6,10.8,14.56,17.91):
            bar('Gantry lower exterior tie',(x-.55,y,z+.56),(x+.55,y,z+.56),.17,.17,gunmetal,gantry)
        ladder('Hoist service ladder',x+.94,z-.64,6.39,17.53,gantry,.54)
    # Twin trussed span, broad deck-facing beam carrying real catwalk and trolley.
    for dx in [-.66,.66]:
        for y in [16.93,18.48]:
            bar('Full-span square truss chord',(x+dx,y,-13.25),(x+dx,y,14.25),.25,.25,orange,gantry)
        for j in range(13):
            z=-12.83+j*2.08
            y0,y1=(16.99,18.44) if j%2==0 else (18.44,16.99)
            bar('Full-span alternating web',(x+dx,y0,z),(x+dx,y1,z+2.02),.168,.168,orange,gantry)
        for j in range(6):
            z=-12.54+j*5.01
            bar('Hoist span partition tie',(x-.62,18.44,z),(x+.62,18.44,z),.18,.18,gunmetal,gantry)
    box('Truss grated maintenance catwalk',(x,17.02,.52),(1.29,.17,27.28),gunmetal,gantry)
    for dz in [-12.4,12.4]:
        box('Truss end equipment box',(x,17.83,dz),(1.95,1.37,1.3),navy3,gantry)
    trolley=[8.25,4.14,10.55][i]
    box('Traveling hoist trolley',(x,16.62,trolley),(1.81,.69,2.25),clay,gantry)
    for z in [trolley-.65,trolley+.65]:
        pipe('Hoist flanged winding drum',(x-.74,16.32,z),(x+.74,16.32,z),.22,gunmetal,gantry,10)
    lift=[11.5,12.75,10.00][i]
    for dx in [-.24,.24]:
        pipe('Suspended trolley cable',(x+dx,16.34,trolley),(x+dx,lift,trolley),.034,gunmetal,gantry,6)
    box('Striped crane block',(x,lift-.10,trolley),(.81,.76,.62),orange,gantry)
    for j in [-1,0,1]:
        bar('Black hook block safety stripe',(x-.42,lift-.39,trolley+j*.22),(x-.42,lift+.22,trolley+j*.22+.09),.088,.032,black,gantry)
    pipe('Swivel hoist hook shank',(x,lift-.46,trolley),(x,lift-.89,trolley),.12,zinc,gantry,8)
    for dx in [-1,1]:
        box('Gantry practical luminaire',(x+dx*.33,16.74,11.10),(1.10,.35,.60),navy3,gantry)
        box('Gantry amber LED emitter',(x+dx*.33,16.52,11.10),(.91,.10,.46),glow,gantry)

fore=collection('06 • Raised bow, mooring winches and protective rails')
foreplan=[(56,-14.42),(69,-13.58),(78,-11.52),(86,-8.36),(91,-4.40),(94,-1.59),(94,1.59),(91,4.40),(86,8.36),(78,11.52),(69,13.58),(56,14.42)]
slab('Raised enclosed forecastle',foreplan,6.01,8.33,navy2,fore)
slab('Cambered forecastle anti-slip roof',foreplan,8.33,8.48,floor,fore)
def handrail_plan(name,pts,y,col):
    for (a,b) in zip(pts,pts[1:]):
        x,z=a; xx,zz=b
        for t in (0,.5):
            p=x+(xx-x)*t;q=z+(zz-z)*t
            pipe(name+' stanchion',(p,y,q),(p,y+1.03,q),.049,zinc,col,6)
        for h in [.49,1.03]:pipe(name+' rail',(x,y+h,z),(xx,y+h,zz),.048,zinc,col,6)
handrail_plan('Forecastle bow rail',[(x,z*.97) for x,z in foreplan],8.49,fore)
for side in [-1,1]:
    railing('Wing rail forward',53,59,side*15.51,6.05,fore,1.9)
    if side<0:railing('After receiving lane port safety rail',-52,55,-15.58,6.05,fore,3.8)
    railing('After receiving lane stern wing rail',-88,-56,side*14.77,6.26,fore,3.7)
    for x,z in [(88,4.24),(83,7.36),(76,10.9),(61,12.96),(53,13.85),(-56,13.90),(-87,11.88),(-92,8.28)]:
        zz=z*side
        y=8.50 if x>56 else 6.37 if x< -85 else 6.10
        box('Deck-mounted mooring bollard base',(x,y+.088,zz),(2.01,.176,.93),zinc,fore)
        for delta in [-.54,.54]:
            pipe('Twin fairlead bollard',(x+delta,y+.09,zz),(x+delta,y+.98,zz),.235,gunmetal,fore,10)
            pipe('Cast bollard rounded cap',(x+delta,y+.98,zz),(x+delta,y+1.10,zz),.310,pad,fore,10)
    for x,z in [(61.3,10.6),(72.6,6.7)]:
        zz=z*side
        box('Mooring winch bed',(x,8.66,zz),(3.8,.34,2.44),navy3,fore)
        for dx in [-1.47,1.47]:
            box('Pillow block winch bearing',(x+dx,9.28,zz),(.46,1.19,1.66),clay,fore)
            pipe('Brake rotor rim',(x+dx-.09,9.30,zz),(x+dx+.10,9.30,zz),.90,gunmetal,fore,12)
        pipe('Coiled mooring wire drum',(x-1.42,9.30,zz),(x+1.42,9.30,zz),.67,zinc,fore,12)
        for j in range(16):
            p=x-1.32+j*.170
            pipe('Laid mooring rope wraps',(p,9.30,zz),(p+.057,9.30,zz),.69,weather if j%3==0 else gunmetal,fore,8)
    z=10.05*side
    for j in range(9):
        x=53.33+j*.28
        box('Forecastle stair open steel tread',(x,6.0+j*.29,z),(.32,.107,1.19),zinc,fore)
    for dd in (-.68,.68):
        pipe('Forecastle stair rail',(53.0,7.0,z+dd),(56,9.46,z+dd),.058,zinc,fore,6)
# Hatches and chain tracks divide the forecastle hull into working surfaces.
for x in [63,73,81]:
    w=6.9 if x<80 else 4.74
    slab('Forecastle hawse cover',outline(x-2.37,x+2.37,-w*.5,w*.5,.34),8.49,8.74,gunmetal,fore)
    for z in range(-2,3):
        box('Raised forecastle hatch stiffener',(x,8.80,z*.81),(4.13,.14,.12),zinc,fore)
for sign in [-1,1]:
    pipe('Heavy mooring cable at bow',(77,8.66,sign*4.4),(87.3,8.81,sign*4.15),.12,gunmetal,fore,8)
    for j in range(11):
        x=77+j*.89
        box('Hawse cable link',(x,8.67,sign*4.47),(.44,.16,.28),rust if j%3==0 else gunmetal,fore)
for z in [-9.2,9.2]:
    box('Forecastle tie-down crate',(58.5,9.34,z),(1.85,1.71,2.77),clay,fore)
    box('Weathered lid',(58.5,10.15,z),(1.95,.19,2.81),gunmetal,fore)
lettering('Bollard hazard stencil','KEEP CLEAR',1.14,(67.8,8.501,0),pad,fore,on_deck=True)
pipe('Stem flag mast',(89,8.48,0),(89,11.48,0),.074,gunmetal,fore,8)
box('Stem running light',(89,11.41,0),(.23,.27,.25),signal,fore)
for x,z,name in [(-90.7,-8.3,'Harbor launch'),(-90.3,5.6,'Emergency float capsule')]:
    slab(name,outline(x-3.1,x+3.1,z-1.35,z+1.35,1.01),6.39,7.45,clay,fore)
    box(name+' cream deck',(x+1.1,7.69,z),(2.45,.42,1.98),visor,fore)
    for j in [-1,1]:
        box('Davit cradle',(x+j*2.36,6.56,z),(.30,.81,3.21),gunmetal,fore)
        bar('Rescue davit',(x+j*2.45,6.65,z-1.76),(x+j*2.40,9.31,z+.64),.25,.29,zinc,fore)

# Quantized positions + indexed triangle/material stream keeps the export substantially
# smaller than serializing full triangulated position/normal/color floats as source.
frames=[];tris=[];points_by_key={}
material_keys=list(materials)
palette=[values for _,values in materials.values()]
deps=bpy.context.evaluated_depsgraph_get()
for col in export_groups:
    for source in col.objects:
        obj=source.evaluated_get(deps)
        data=obj.to_mesh()
        if data is None:continue
        data.calc_loop_triangles()
        ids=[]
        try:
            for vertex in data.vertices:
                p=gp(obj.matrix_world @ vertex.co)
                key=tuple(round(v*100) for v in p)
                idx=points_by_key.setdefault(key,len(frames))
                if idx==len(frames):frames.append(key)
                ids.append(idx)
            mats=[material_keys.index(m.name) for m in data.materials]
            for t in data.loop_triangles:
                a,b,c=(ids[i] for i in t.vertices)
                if len({a,b,c})<3:continue
                tris.append((a,b,c,mats[t.material_index]))
        finally:obj.to_mesh_clear()
assert len(frames)<65_536 and len(palette)<256
px=base64.b64encode(b''.join(struct.pack('<hhh',*p) for p in frames)).decode()
tx=base64.b64encode(b''.join(struct.pack('<HHHB',*t) for t in tris)).decode()
JS=Path(__file__).resolve().parents[2]/'highwater-exchange-mesh.mjs'
palette_text=str([tuple(round(v,5) for v in values) for values in palette]).replace('(','[').replace(')',']')
JS.write_text(f'''// M/V Highwater Exchange, Blender-authored. Regenerate: art/highwater-exchange/build.py
// Signed little-endian cm positions; u16 triangle indices + u8 material index.
export const palette={palette_text};
export const points='{px}';
export const faces='{tx}';
''')
print('HIGHWATER',len(export_groups),'editable groups;',len(frames),'points;',len(tris),'triangles;',JS.stat().st_size,'bytes')

# Editable scene and neutral portfolio gallery; staging objects are excluded from export.
stage=bpy.data.collections.new('99 • Presentation lights and camera (not exported)')
bpy.context.scene.collection.children.link(stage)
def stage_obj(name,data,p):
    o=bpy.data.objects.new(name, data)
    o.location=bp(p)
    stage.objects.link(o)
    return o
def aim(o,p):
    o.rotation_euler=(Vector(bp(p))-o.location).to_track_quat('-Z','Y').to_euler()
sun=bpy.data.lights.new('High large sky sun','SUN')
sun.energy=3;sun.angle=.18
aim(stage_obj('Portfolio side key',sun,(103,93,30)),(12,0,-1))
bpy.context.scene.world.color=(.20,.23,.26)
camera=bpy.data.cameras.new('Working starboard side')
camera.lens=46
obj=stage_obj('Working starboard side',camera,(112,125,236))
aim(obj,(0,5,0))
scene=bpy.context.scene
scene.camera=obj
scene.render.engine='BLENDER_EEVEE_NEXT'
scene.render.resolution_x=1500;scene.render.resolution_y=920;scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.view_settings.view_transform='AgX'
scene.render.image_settings.file_format='PNG'
scene.render.filepath=(OUT/'Highwater-Exchange-Blender.png').as_posix()
for o in bpy.context.selected_objects:o.select_set(False)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.region_3d.view_distance=180
            area.spaces.active.region_3d.view_location=(0,0,9)
            area.spaces.active.region_3d.view_rotation=obj.rotation_euler.to_quaternion()
bpy.ops.wm.save_as_mainfile(filepath=(OUT/'Highwater Exchange.blend').as_posix(),compress=True)
if '--preview' in sys.argv:bpy.ops.render.render(write_still=True)
