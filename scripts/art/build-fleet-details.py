"""Blender-authored shallow marine service modules, in game metres.
Local x/y follow a vertical cabin face; z=0 is the mounting plane, z>0 out.
No external assets and no animated hardware or gameplay changes.
"""
import base64, json, math, struct
from pathlib import Path
import bpy
from mathutils import Vector

PALETTE=[
 ("Marine painted steel",(.43,.48,.46),.56,0),
 ("Cast dark metal",(.155,.185,.186),.69,0),
 ("Brushed stainless steel",(.54,.56,.52),.39,0),
 ("Rubber insert",(.064,.079,.079),.87,0),
 ("Weathered amber enamel",(.74,.47,.16),.65,0),
 ("Oxide brown",(.30,.19,.12),.91,0),
 ("Muted marine blue",(.22,.38,.43),.48,0),
 ("Utility glass",(.105,.18,.19),.17,0),
 ("Reflective warning plate",(.75,.735,.64),.49,0),
]
mats=[]
for name,rgb,rough,emit in PALETTE:
    m=bpy.data.materials.new(name);m.diffuse_color=(*rgb,1);m.roughness=rough;mats.append(m)

def clear():
    bpy.ops.object.select_all(action="SELECT");bpy.ops.object.delete(use_global=False)
def xyz(p):return (p[0],-p[2],p[1])
def unxyz(p):return (p.x,p.z,-p.y)
def mesh(name,verts,faces,mat):
    data=bpy.data.meshes.new(name);data.from_pydata([xyz(v) for v in verts],[],faces);data.update()
    shape=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(shape);data.materials.append(mats[mat]);return shape
def box(name,p,dims,mat,bevel=0):
    a,b,c=(n/2 for n in dims);verts=[(p[0]+x*a,p[1]+y*b,p[2]+z*c) for x,y,z in
    [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]]
    shape=mesh(name,verts,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],mat)
    if bevel:
        bev=shape.modifiers.new("Machined bevel","BEVEL");bev.width=bevel;bev.segments=1
    return shape
def tube(name,a,b,r,mat,sides=10):
    a,b=Vector(a),Vector(b); axis=(b-a).normalized()
    u=axis.cross(Vector((0,1,0) if abs(axis.y)<.9 else (0,0,1))).normalized();v=axis.cross(u)
    rings=[tuple(start+r*(u*math.cos(i*math.tau/sides)+v*math.sin(i*math.tau/sides))) for start in [a,b] for i in range(sides)]
    faces=[tuple(range(sides-1,-1,-1)),tuple(range(sides,2*sides))]
    faces += [(i,(i+1)%sides,(i+1)%sides+sides,i+sides) for i in range(sides)]
    return mesh(name,rings,faces,mat)
def fasteners(xs,ys,z=.057,mat=2):
    for x in xs:
        for y in ys:tube("Hex captive fastener",(x,y,z-.012),(x,y,z+.012),.020,mat,6)
def flange(w=1.04,h=.61):
    box("Welded flush backing flange",(0,0,.017),(w,h,.036),0,.017)
    fasteners([-w*.43,w*.43],[-h*.38,h*.38],.039)
def intake():
    flange();box("Intake recess",(0,0,.043),(.87,.46,.020),3,.012)
    for i in range(7):box("Overlapping intake slat",(0,-.17+i*.056,.071),(.80,.031,.053),2 if i%2 else 1,.004)
    box("Rain lip",(0,.246,.064),(.92,.044,.108),0,.012)
def fan():
    flange(.79,.70);tube("Circular vent collar",(0,0,.038),(0,0,.072),.266,2,20)
    tube("Dark cowl opening",(0,0,.071),(0,0,.082),.226,3,20)
    for i in range(5):
        a=i*math.tau/5;tip=(.19*math.cos(a),.19*math.sin(a),.091)
        tube("Fan guard spoke",(0,0,.091),tip,.014,2,6)
    tube("Guard hub",(0,0,.078),(0,0,.105),.052,1,12)
    fasteners([-.28,.28],[-.25,.25],.055)
def hatch():
    flange(1.0,.62)
    box("Sealed inspection cover",(0,0,.054),(.86,.49,.057),0,.040)
    for y in [-.16,.16]:tube("Hinge pin",(-.408,y-.058,.075),(-.408,y+.058,.075),.032,2,8)
    tube("Recess handle",(.23,-.075,.088),(.23,.075,.088),.024,1,8)
    for y in [-.075,.075]:tube("Handle mounting pin",(.23,y,.065),(.23,y,.104),.022,2,6)
    box("Inspection tag",(-.12,.12,.086),(.28,.11,.015),8,.010)
def safety():
    flange(.80,.66);box("Emergency shutoff cabinet",(0,0,.059),(.66,.53,.071),4,.047)
    box("Dark recessed indicator",(-.065,.095,.102),(.30,.135,.021),7,.018)
    box("Service marking",(-.065,-.10,.101),(.24,.09,.013),8,.007)
    for y in [-.14,.14]:box("Lid hinge",(-.29,y,.094),(.075,.070,.042),1,.008)
    tube("Toggle latch",(.20,-.08,.105),(.20,.091,.105),.024,2,8)
def intakeTwin():
    flange(1.12,.66)
    for x in [-.248,.248]:
        box("Black ventilation recess",(x,0,.05),(.438,.47,.034),1,.016)
        for i in range(6):box("Deep louver",(x,-.15+i*.06,.077),(.385,.030,.055),2,.004)
    box("Heavy dividing bar",(0,0,.069),(.049,.54,.07),0,.012)
    box("Drip cap",(0,.272,.056),(1.0,.048,.095),0,.009)
def hydraulics():
    flange(1.04,.63);box("Recessed valve surround",(0,0,.055),(.90,.48,.066),1,.026)
    for x in [-.27,0,.27]:
        tube("Valve trim ring",(x,.035,.086),(x,.035,.109),.077,2,12)
        tube("Dark pressure dial",(x,.035,.109),(x,.035,.115),.060,7,12)
        tube("Dial needle",(x-.035,.013,.118),(x+.018,.062,.118),.006,8,5)
        box("Channel identifier",(x,-.14,.099),(.16,.047,.016),8,.004)
    box("Lower cable cover",(0,-.206,.069),(.78,.045,.080),0,.009)
def winter():
    flange(1.05,.63);box("Insulated intake shell",(0,0,.059),(.90,.48,.074),0,.040)
    for x in [-.32,-.16,0,.16,.32]:box("Vertical ice-resistant air slots",(x,0,.099),(.077,.35,.025),3,.010)
    box("Heater strip",(0,-.203,.107),(.78,.061,.022),4,.007)
    fasteners([-.36,.36],[-.15,.15],.105)
def electrical():
    flange(1.04,.65);box("Weatherproof electrical housing",(0,0,.060),(.86,.51,.077),6,.044)
    box("Inset breaker panel",(0,.058,.103),(.65,.27,.021),1,.018)
    for x in [-.23,-.075,.075,.23]:
        box("Breaker recess",(x,.058,.115),(.094,.16,.02),3,.007)
        box("Toggle keeper",(x,.02,.129),(.053,.065,.022),8,.005)
    box("Identification band",(0,-.15,.107),(.58,.066,.016),8,.007)

def pack(values,fmt):return base64.b64encode(b"".join(struct.pack("<"+fmt,v) for v in values)).decode()
def export():
    coords=[];index={};skins=[[] for _ in PALETTE];graph=bpy.context.evaluated_depsgraph_get()
    for shape in bpy.context.scene.objects:
        e=shape.evaluated_get(graph);m=e.to_mesh()
        if not m:continue
        m.calc_loop_triangles();group=next(i for i, orig in enumerate(mats) if m.materials[0].name==orig.name)
        for tri in m.loop_triangles:
            for vertex in tri.vertices:
                p=tuple(round(n*1000) for n in unxyz(e.matrix_world@m.vertices[vertex].co))
                if p not in index:index[p]=len(coords);coords.append(p)
                skins[group].append(index[p])
        e.to_mesh_clear()
    # all fittings must touch their cabin wall and remain shallow.
    assert max(abs(p[0]) for p in coords)<=570 and max(abs(p[1]) for p in coords)<=360
    assert min(p[2] for p in coords)<=0 and max(p[2] for p in coords)<=150
    return {"positions":pack([v for p in coords for v in p],"h"),"skin":[[list(rgb),r,e,pack(ix,"H")] for (_,rgb,r,e),ix in zip(PALETTE,skins) if ix], "triangles":sum(map(len,skins))//3}
assets={}
for fn in [intake,fan,hatch,safety,intakeTwin,hydraulics,winter,electrical]:
    clear();fn();assets[fn.__name__]=export()
Path("fleet-detail-data.mjs").write_text("// Blender 4.5 generated indexed marine detail kit; source scripts/art/build-fleet-details.py.\nexport const fleetDetails="+json.dumps(assets,separators=(",",":"))+";\n")
print({k:v["triangles"] for k,v in assets.items()})
