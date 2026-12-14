"""Generate Blender-authored industrial props for the native WebGL vertex layout.
Run Blender --background --factory-startup --threads 4 --python this-file.
"""
import base64
import json
import math
import struct
from pathlib import Path
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
palette = {
    "steel": (.29,.33,.32,.72,0), "lightSteel": (.48,.49,.43,.75,0),
    "oxidised": (.39,.27,.19,.82,0), "roof": (.22,.27,.28,.82,0),
    "trim": (.48,.48,.42,.71,0), "dark": (.075,.094,.084,.81,0),
    "glass": (.245,.36,.38,.14,0), "inside": (.121,.143,.126,.92,0),
    "amber": (1,.73,.38,.45,.95), "sodium": (.72,.47,.23,.7,.14),
    "yellow": (.65,.455,.14,.67,0), "rubber": (.086,.094,.088,.91,0),
    "wood": (.31,.24,.17,.86,0), "rope": (.51,.43,.29,.93,0),
    "green": (.255,.34,.29,.84,0), "blue": (.18,.29,.31,.76,0),
    "orange": (.76,.34,.12,.58,0), "concrete": (.43,.44,.40,.95,0),
    "chalk": (.54,.48,.31,.9,0), "red": (.51,.18,.12,.66,0),
    "white": (.61,.64,.59,.65,0), "sidingRed": (.48,.27,.20,.77,0),
    "sidingFaded": (.55,.32,.24,.83,0), "sidingCream": (.58,.56,.47,.81,0),
    "zinc": (.37,.42,.42,.72,0), "diesel": (.165,.22,.21,.76,0), "lampSteel": (.21,.25,.24,.65,0),
}
keys = list(palette)
mats = {}
for k, props in palette.items():
    material = bpy.data.materials.new(name=k)
    material.diffuse_color = (*props[:3],1)
    mats[k] = material

def add(kind, *args, **kw):
    before=set(bpy.data.objects)
    kind(*args, **kw)
    return next(iter(set(bpy.data.objects)-before))

def finish(obj, material):
    obj.data.materials.append(mats[material])
    return obj

def box(pos, dims, mat, rx=0, ry=0, rz=0):
    obj=add(bpy.ops.mesh.primitive_cube_add,size=2,location=pos,rotation=(rx,ry,rz))
    # Bake dimensions into local vertices, so rotation cannot warp the shape.
    for v in obj.data.vertices:
        for i in range(3):
            v.co[i]*=dims[i]*.5
    return finish(obj,mat)

def bar(a,b,width,mat):
    s,e=map(Vector,(a,b))
    d=e-s
    obj=box((s+e)*.5,(width,width,d.length),mat)
    obj.rotation_euler=d.to_track_quat("Z","Y").to_euler()
    return obj

def tube(a,b,r,mat,n=8):
    s,e=map(Vector,(a,b))
    d=e-s
    obj=add(bpy.ops.mesh.primitive_cylinder_add,vertices=n,radius=r,depth=d.length,location=(s+e)*.5)
    obj.rotation_euler=d.to_track_quat("Z","Y").to_euler()
    return finish(obj,mat)

def wire_loop(x,y,z,major,minor,mat,axis='Y'):
    rotation=(math.pi/2,0,0) if axis=='Y' else (0,0,0)
    return finish(add(bpy.ops.mesh.primitive_torus_add,major_segments=12,minor_segments=6,
                      major_radius=major,minor_radius=minor,location=(x,y,z),rotation=rotation),mat)

def panel(x,w,mat):
    box((x,-6,3.8),(w,.18,7.6),mat)
    for k in range(math.ceil(w/.46)):
        dx=x-w/2+.18+k*.46
        if dx<x+w/2-.08:
            box((dx,-6.11,4.0),(.077,.085,6.92),mat if k%4 else "lightSteel")
    box((x,-6.16,.27),(w,.13,.54),"oxidised")
    box((x,-6.19,7.49),(w,.17,.17),"trim")

def shed():
    # 28×12 m clad, open-front processing shed with a genuinely open bay.
    for x,w,mat in [(-11.5,5,"steel"),(1,6,"steel"),(10.95,6.1,"steel")]:
        panel(x,w,mat)
    for x,w in [(-5.5,7),(6,4)]:
        box((x,-6,6.82),(w,.25,1.56),"steel")
        box((x,-6.08,6.01),(w+.2,.29,.18),"trim")
        box((x-w/2,-6.09,2.95),(.19,.42,5.9),"oxidised")
        box((x+w/2,-6.09,2.95),(.19,.42,5.9),"oxidised")
    box((6,-5.95,2.95),(3.75,.10,5.84),"inside")
    for h in range(1,15):box((6,-6.024,.28+h*.367),(3.63,.045,.027),"steel")
    # Warm sources are recessed under the shroud, rather than floating off the facade.
    for x in [-12.6,-7.7,-3.3,1.8,7.2,12]:
        box((x,-6.28,5.82),(1.05,.48,.20),"dark")
        box((x,-6.32,5.698),(.91,.34,.044),"amber")
    for x in [-14,14]:
        box((x,0,3.86),(.23,12.15,7.72),"steel")
        for y in range(-5,6):
            box((x+(.132 if x>0 else -.132),y,3.95),(.085,.075,7.28),"lightSteel" if y%3==0 else "steel")
    box((0,5.95,3.82),(28,.2,7.64),"green")
    box((0,0,.06),(28,12,.12),"concrete")
    for side in [-1,1]:
        angle=side*math.atan2(-.24,1)
        box((0,side*3.049,8.35),(28.7,6.45,.17),"roof",rx=angle)
        for i in range(29):
            x=-14.12+i*1.01
            box((x,side*3.04,8.459),(.036,6.37,.073),"steel",rx=angle)
    box((0,0,9.135),(28.85,.29,.19),"trim")
    for x in [-12,9,11.8]:
        box((x,-6.16,4.35),(1.47,.07,1.11),"dark")
        box((x,-6.205,4.35),(1.27,.043,.91),"glass")
        box((x,-6.231,4.35),(.05,.037,.92),"trim")
    for y in [-4.6,-1.7,1.2,4.1]:
        box((-5.7,y,5.65),(2.9,.13,.10),"sodium")
    for x in [-7.2,-4,-1]:
        box((x,-1.8,1.05),(1.5,2.6,2.1),"inside")
        box((x,-1.8,2.13),(1.62,2.7,.12),"steel")
    for x in [-7.9,-6.4,-4.9]:
        tube((x,-6.75,.05),(x,-6.75,.86),.085,"yellow")
    # Eave gutters and downspouts.
    for y in [-6.25,6.25]:
        tube((-14.43,y,7.62),(14.43,y,7.62),.095,"steel")
        tube((13.82,y,.15),(13.82,y,7.62),.065,"trim")

def repair_shop():
    # A varied 25 m workshop: exposed steelwork inside an open bay, lean-to
    # stores, patched cladding, loading doors and a roof ventilation run.
    spans=[(-10.2,4.6,"sidingRed"),(-4.6,4.7,"sidingRed"),(6.95,10.8,"sidingFaded")]
    for x,w,mat in spans:
        box((x,-5.27,3.54),(w,.18,7.08),mat)
        box((x,-5.39,.33),(w,.16,.66),"concrete")
        for i in range(math.floor(w/.33)):
            r=x-w/2+.11+i*.33
            box((r,-5.41,3.82),(.047,.068,6.20),"sidingFaded" if i%7==0 else mat)
        for z in [2.67,5.25]:
            box((x,-5.403,z),(w,.032,.035),"sidingRed")
    for x in [-12.47,12.42]:
        box((x,.45,3.57),(.16,11.50,7.14),"sidingRed")
        for i in range(33):
            box((x+(-.112 if x<0 else .112),-5.22+i*.34,3.79),(.067,.044,6.37),"sidingFaded" if i%8==0 else "sidingRed")
    box((0,6.17,3.57),(24.75,.15,7.14),"sidingRed")
    box((-0.57,-5.28,6.50),(4.27,.23,1.22),"sidingCream")
    for x in [-2.74,1.59]:
        box((x,-5.45,3.01),(.16,.27,6.03),"zinc")
        box((x,-5.70,.47),(.31,.44,.89),"yellow")
    box((.15,-3.22,.056),(6.1,5.15,.112),"concrete")
    for y in [-4.6,-2.8,-1.03]:
        box((-.54,y,5.54),(2.07,.15,.084),"amber")
        bar((-2.76,y,5.84),(1.60,y,5.84),.096,"steel")
    for x in [-2.41,1.26]:
        bar((x,-5.32,5.70),(x,-.10,.13),.082,"steel")
        box((x,-.52,1.19),(.69,1.2,2.38),"blue")
    for x in [-10.49,-7.72,-4.58,4.08,8.85]:
        box((x,-5.43,4.11),(1.49,.145,1.15),"zinc")
        box((x,-5.51,4.11),(1.33,.047,1.00),"inside")
        for j in range(3):box((x-.42+j*.42,-5.545,4.11),(.37,.043,.875),"glass")
        box((x,-5.56,4.12),(1.40,.036,.058),"zinc")
        box((x,-5.57,3.57),(1.65,.18,.09),"zinc")
    for x in [4.25,8.16]:
        box((x,-5.49,1.4),(2.32,.19,2.83),"diesel")
        for j in range(16):box((x,-5.61,.12+j*.169),(2.20,.045,.032),"zinc")
        box((x,-5.55,2.93),(2.48,.33,.15),"steel")
        box((x,-5.71,2.86),(.51,.28,.044),"amber")
    for x in [-8.7,-.5,6.5]:
        box((x,-5.6,6.16),(.60,.54,.19),"steel")
        box((x,-5.65,6.055),(.47,.35,.049),"amber")
    for side in [-1,1]:
        angle=side*math.atan2(-.29,1)
        box((0,.45+side*2.91,7.91),(25.73,6.18,.19),"roof",rx=angle)
        for i in range(35):
            x=-12.38+i*.729
            box((x,.45+side*2.93,8.028),(.053,6.15,.077),"zinc" if i%4==0 else "steel",rx=angle)
    box((0,.45,8.79),(25.70,.23,.17),"zinc")
    for x in [-7.17,1.01,8.85]:
        y=2.95 if x<0 else 3.06
        box((x,y,8.32),(.98,.92,.76),"zinc")
        box((x,y,8.79),(1.30,1.19,.25),"steel")
        tube((x,y,8.84),(x,y,9.20),.40,"zinc",12)
    for x in [-11.4,11.75]:
        tube((x,-5.43,.30),(x,-5.43,7.1),.072,"zinc",7)
        tube((x,-5.55,7.12),(x,-5.91,7.12),.076,"zinc",7)
    # Proud concrete loading ramp framed by guard rails.
    box((.05,-6.47,.10),(6.42,2.55,.18),"concrete")
    for x in [-3.02,3.24]:
        tube((x,-5.63,.18),(x,-7.55,.18),.10,"yellow",7)
        for y in [-5.70,-7.44]:tube((x,y,.17),(x,y,.84),.067,"steel",7)
        tube((x,-5.72,.80),(x,-7.45,.80),.060,"yellow",7)

def forklift():
    box((0,.03,.62),(1.14,2.4,.51),"yellow")
    box((0,.74,1.12),(1.10,.83,.57),"yellow")
    box((0,.23,1.14),(.48,.53,.17),"rubber")
    box((0,.46,1.41),(.45,.14,.49),"rubber")
    for x in [-.47,.47]:
        for y in [-.72,.69]:
            tube((x,y,.34),(x+(-.22 if x<0 else .22),y,.34),.28,"rubber",12)
            tube((x+(-.219 if x<0 else .219),y,.34),(x+(-.245 if x<0 else .245),y,.34),.12,"steel",10)
        for y in [-.47,.55]:
            bar((x,y,.87),(x,y+.10,2.18),.067,"steel")
        box((x,-1.17,1.27),(.089,.12,2.4),"dark")
        box((x*.65,-1.6,.18),(.11,1.11,.07),"steel")
    box((0,0,2.18),(1.18,1.28,.08),"yellow")
    box((0,-1.17,1.0),(1.15,.12,.10),"dark")
    box((.35,.2,2.27),(.17,.18,.11),"orange")
    box((-.31,-.42,2.051),(.26,.17,.13),"amber")
    for x in [-.27,.27]:
        box((x,.995,1.02),(.31,.12,.19),"dark")
        for z in [.952,1.005,1.05]:box((x,1.061,z),(.277,.036,.020),"steel")
        box((x,-1.17,.73),(.18,.064,.13),"amber")
        tube((x,-.99,.43),(x,-.99,2.04),.038,"zinc",7)
    box((0,-1.39,.68),(.84,.079,.13),"zinc")
    for x in [-.43,.43]:
        box((x,-1.62,.24),(.22,.84,.105),"wood")
    for y in [-1.88,-1.57,-1.26]:
        box((0,y,.31),(1.23,.155,.069),"rope")
    box((0,-1.55,.58),(.96,.75,.49),"blue")
    box((0,-1.55,.84),(1.00,.79,.095),"zinc")

def pickup():
    box((0,0,.75),(1.83,4.72,.47),"white")
    box((0,.80,1.28),(1.72,1.76,.59),"white")
    box((0,-.08,1.3),(1.55,.09,.43),"glass")
    box((0,1.66,1.3),(1.55,.086,.43),"glass")
    box((0,1.89,.97),(1.78,1.03,.22),"white")
    box((0,-2.36,.71),(1.91,.12,.18),"steel")
    box((0,2.36,.70),(1.91,.12,.18),"steel")
    box((0,-2.24,1.02),(1.76,.15,.37),"white")
    for side in [-1,1]:
        x=.84*side
        box((x,.79,1.32),(.038,1.62,.42),"glass")
        box((x,.78,1.34),(.057,.080,.46),"white")
        box((x,-1.25,1.00),(.155,2.02,.36),"white")
        box((x,-2.33,.98),(.19,.08,.23),"red")
        box((x,2.365,.94),(.25,.05,.18),"amber")
        for y in [-1.52,1.47]:
            tube((x,y,.39),(x+.22*side,y,.39),.34,"rubber",12)
            tube((x+.22*side,y,.39),(x+.25*side,y,.39),.137,"steel",12)

def box_truck():
    # Eyeline-size refrigerated delivery truck with visible undercarriage,
    # tandem rear axles, cooling unit and ribbed rear roll-up door.
    box((0,.27,.84),(1.73,6.15,.41),"diesel")
    box((0,1.58,1.15),(2.04,3.94,.37),"zinc")
    box((0,1.24,2.09),(2.42,4.51,1.91),"sidingCream")
    box((0,1.23,3.06),(2.48,4.61,.075),"white")
    for side in [-1,1]:
        for z in [1.32,1.46,2.79,2.95]:
            box((side*1.225,1.24,z),(.059,4.5,.067),"zinc")
        for k in range(17):
            box((side*1.224,-.94+k*.26,2.14),(.039,.042,1.51),"white" if k%4==0 else "sidingCream")
        box((side*1.248,1.23,1.50),(.033,4.25,.134),"blue")
        for y in [-2.12,1.84,2.75]:
            tube((side*.91,y,.51),(side*1.174,y,.51),.47,"rubber",16)
            tube((side*1.171,y,.51),(side*1.196,y,.51),.213,"zinc",14)
        box((side*.94,-2.71,2.20),(.13,1.12,.53),"diesel")
        box((side*.989,-2.88,2.25),(.049,.74,.38),"glass")
        tube((side*1.02,-2.94,2.28),(side*1.33,-2.95,2.37),.028,"zinc",7)
        box((side*1.325,-2.95,2.39),(.19,.109,.24),"steel")
        box((side*.97,-2.02,.92),(.42,.88,.14),"zinc")
        box((side*.94,-3.26,1.30),(.27,.16,.19),"amber")
        box((side*.91,3.57,1.12),(.25,.095,.15),"red")
    box((0,-2.18,1.58),(2.01,1.93,1.25),"diesel")
    box((0,-2.34,2.42),(2.0,1.57,.14),"blue")
    box((0,-3.15,2.13),(1.76,.13,.47),"glass")
    box((0,-3.26,1.50),(1.09,.11,.38),"dark")
    box((0,-3.30,1.09),(2.13,.14,.22),"zinc")
    for z in [1.39,1.48,1.57,1.66]:box((0,-3.324,z),(1.12,.036,.036),"zinc")
    box((0,-.965,2.78),(1.47,.36,.48),"white")
    for i in range(10):box((-.63+.14*i,-1.16,2.76),(.061,.046,.265),"dark")
    box((0,3.541,2.09),(2.16,.077,1.67),"zinc")
    for z in [1.39+.114*i for i in range(14)]:box((0,3.593,z),(2.13,.055,.028),"white")
    for x in [-.97,.97]:box((x,3.635,2.14),(.062,.04,1.62),"blue")
    box((0,3.55,.91),(2.28,.17,.13),"zinc")

def crab_pot():
    dx,dy,h=1.04,.98,1.07
    for z in [.07,.57,1.08]:
        for x in [-dx,dx]:bar((x,-dy,z),(x,dy,z),.044,"oxidised")
        for y in [-dy,dy]:bar((-dx,y,z),(dx,y,z),.044,"oxidised")
    for x in [-dx,dx]:
        for y in [-dy,dy]:bar((x,y,.05),(x,y,h+.05),.046,"oxidised")
    for y in [-dy,dy]:
        for i in range(8):
            x=-.91+i*.236
            bar((x,y,.07),(min(.98,x+.27),y,1.08),.018,"rope")
            bar((x,y,1.08),(min(.98,x+.27),y,.07),.016,"rope")
    for x in [-dx,dx]:
        for i in range(5):
            y=-.82+i*.38
            bar((x,y,.07),(x,min(.98,y+.28),1.08),.017,"rope")
    for i in range(8):bar((-1.03,-.89+i*.25,1.08),(1.03,-.89+i*.25,1.08),.018,"rope")
    for i in range(8):bar((-.93+i*.25,-.97,1.08),(-.93+i*.25,.97,1.08),.018,"rope")
    for x in [-.65,.3]:bar((x,-.97,.30),(x,.97,.30),.048,"steel")

def bollard():
    box((0,0,.095),(.93,.73,.17),"oxidised")
    tube((0,0,.15),(0,0,.73),.22,"dark",12)
    tube((-.41,0,.68),(.42,0,.68),.14,"yellow",12)
    for x in [-.32,.32]:
        for y in [-.24,.24]:tube((x,y,.16),(x,y,.21),.062,"steel",6)

def tire():
    # Mounted vertically against the existing quay, with a steel chain on each shoulder.
    wire_loop(0,-.24,-1.14,.55,.16,"rubber")
    for x in [-.33,.33]:
        for i in range(3):
            z=-.21-i*.14
            tube((x,-.19,z),(x,-.23,z-.14),.036,"oxidised",5)
    bar((0,.06,-1.87),(0,.06,-4.9),.77,"wood")

def pallet():
    for x in [-.55,0,.55]:
        box((x,0,.115),(.17,1.05,.16),"wood")
    for i in range(5):
        box((0,-.43+i*.211,.217),(1.24,.16,.07),"rope" if i%3==0 else "wood")
    for x in [-.48,.20]:
        box((x,-.14,.57),(.49,.65,.59),"green")
        box((x,-.14,.88),(.53,.69,.07),"steel")

def tank():
    # Fish-processing plant day tanks, with accessible ladder and pipe manifold.
    tube((0,0,.24),(0,0,7.23),2.18,"lightSteel",24)
    tube((0,0,7.23),(0,0,7.54),2.05,"roof",24)
    for z in [.21,2.4,4.7,7.06]:tube((0,0,z),(0,0,z+.115),2.22,"trim",24)
    tube((0,0,.06),(0,0,.30),2.36,"concrete",20)
    for x in [-.29,.29]:
        tube((x,-2.14,.20),(x,-2.14,7.51),.045,"steel",7)
    for i in range(20):
        z=.41+i*.36
        tube((-.291,-2.152,z),(.291,-2.152,z),.035,"steel",7)
    for x in [-.78,.78]:
        tube((x,1.43,6.45),(x,2.83,6.45),.073,"blue",8)
        tube((x,2.83,6.45),(x,2.83,1.3),.073,"blue",8)
        tube((x,2.83,1.27),(x,3.8,1.27),.14,"steel",8)

def lamp():
    box((0,0,.13),(.65,.62,.24),"steel")
    tube((0,0,.15),(0,0,3.6),.105,"lampSteel")
    tube((0,0,3.6),(0,-.38,3.86),.083,"lampSteel")
    box((0,-.41,3.87),(.58,.47,.15),"lampSteel")
    box((0,-.48,3.78),(.48,.33,.05),"amber")

def crane():
    # A shore-side mobile yard crane, not the existing operational berth crane.
    box((0,0,.42),(3.9,5.3,.74),"dark")
    for x in [-1.72,1.72]:
        box((x,0,.42),(.74,4.93,.75),"rubber")
        for k in range(9):box((x,-2.29+k*.55,.80),(.8,.09,.055),"steel")
    tube((0,0,.80),(0,0,1.25),1.42,"yellow",12)
    box((0,.44,1.91),(2.65,2.65,1.55),"yellow")
    box((1.05,-.97,2.07),(1.05,.76,1.68),"yellow")
    box((1.06,-1.37,2.23),(.86,.05,1.0),"glass")
    points=[(-.57,-1,2.5),(-.57,-5.5,13.4)]
    for x in [-1.02,-.12]:
        a=(x,points[0][1],points[0][2]);b=(x,points[1][1],points[1][2])
        for z in [-.30,.30]:bar((a[0],a[1],a[2]+z),(b[0],b[1],b[2]+z),.092,"yellow")
        for j in range(8):
            t=j/8
            s=(x,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t)
            e=(x,a[1]+(b[1]-a[1])*(t+.125),a[2]+(b[2]-a[2])*(t+.125))
            bar((s[0],s[1],s[2]-.29),(e[0],e[1],e[2]+.29),.058,"yellow")
            bar((-1.02,s[1],s[2]+.29),(-.12,s[1],s[2]+.29),.045,"yellow")
    tube((-.57,-5.5,13.6),(-.57,-5.5,4.12),.030,"dark",6)
    box((-.57,-5.5,4.11),(.26,.26,.31),"yellow")

def write_model(name,builder):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    builder()
    bpy.context.view_layer.update()
    vertices, faces, lookup = [], [], {}
    for obj in bpy.context.scene.objects:
        mesh=obj.data
        mesh.calc_loop_triangles()
        for t in mesh.loop_triangles:
            face=[]
            for v in (t.vertices[0],t.vertices[2],t.vertices[1]):
                p=tuple(round(float(x)*1000) for x in (obj.matrix_world @ mesh.vertices[v].co))
                if p not in lookup:
                    lookup[p]=len(vertices)//3
                    vertices.extend((p[0],p[2],p[1]))
                face.append(lookup[p])
            faces.extend((*face,keys.index(mesh.materials[t.material_index].name)))
    assert max(map(abs,vertices))<32768
    show=lambda seq,f:base64.b64encode(struct.pack('<'+f*len(seq),*seq)).decode()
    print(name,len(vertices)//3,len(faces)//4)
    return [name,show(vertices,'h'),show(faces,'H')]

assets=[write_model(name,fn) for name,fn in [
    ('shed',shed),('repairShop',repair_shop),('forklift',forklift),('pickup',pickup),('boxTruck',box_truck),('crabPot',crab_pot),
    ('bollard',bollard),('tire',tire),('pallet',pallet),('lamp',lamp),('crane',crane),('tank',tank)]]
with (ROOT / 'dutch-yard-assets.mjs').open('w') as f:
    f.write("// Generated by art/dutch-harbor/build-yard.py using Blender. Signed millimetres and indexed triangles.\n")
    f.write("export const dutchYardPalette="+json.dumps(list(palette.values()),separators=(',',':'))+";\n")
    f.write("const packed="+json.dumps(assets,separators=(',',':'))+";\n")
    f.write("const decode=(b,signed)=>{const bytes=Uint8Array.from(atob(b),c=>c.charCodeAt(0)), view=new DataView(bytes.buffer);return Array.from({length:bytes.length/2},(_,i)=>signed?view.getInt16(i*2,true)*.001:view.getUint16(i*2,true));};\n")
    f.write("export const dutchYardAssets=packed.map(([id,p,f])=>[id,decode(p,true),decode(f,false)]);\n")
