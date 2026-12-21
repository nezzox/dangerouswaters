"""Generate the editable fictional DW launcher and packed runtime mesh.

Run inside Blender: blender -b --python scripts/build_pot_launcher.py -- ART_DIR MODULE_PATH
The unit-free game's authoring axes are X along, Y up, Z outboard.
"""
import base64
import math
import pathlib
import struct
import sys
import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1:]
out = pathlib.Path(args[0]); out.mkdir(parents=True, exist_ok=True)
module = pathlib.Path(args[1])
bpy.ops.object.select_all(action="SELECT"); bpy.ops.object.delete(use_global=False)
scene = bpy.context.scene
groups = {}
colors = {
    "washed safety amber": (.60, .34, .095), "faded safety yellow": (.77, .54, .16),
    "black warning bands": (.072, .077, .073), "salt-pitted navy": (.15, .235, .26),
    "worn demarcation": (.675, .675, .58), "zinc bolts": (.44,.485,.47),
    "bright roller faces": (.34,.385,.39), "gunmetal": (.11,.135,.14),
    "sealed rubber": (.050,.062,.060), "primer rub": (.37,.223,.118),
    "paired cable red": (.45,.119,.067), "armed amber": (.96,.57,.10),
    "idle green": (.30,.66,.42), "dark indicator": (.108,.165,.135),
}
def coord(p):
    x,y,z = p
    return Vector((x,-z,y))
def parts(group):
    if group not in groups:
        c = bpy.data.collections.new(group)
        scene.collection.children.link(c); groups[group] = c
    return groups[group]
def finish(o,name,c,group):
    o.name = name
    m = bpy.data.materials.get(c)
    if m is None:
        m = bpy.data.materials.new(c); m.diffuse_color = (*colors[c],1)
        m.use_nodes = True
        bs = m.node_tree.nodes.get('Principled BSDF')
        bs.inputs['Base Color'].default_value=(*colors[c],1)
        bs.inputs['Roughness'].default_value=.74 if ('rubber' in c or 'primer' in c) else .47
        bs.inputs['Metallic'].default_value=.45 if c in ('bright roller faces','zinc bolts','gunmetal') else .24
        if c in ('armed amber','idle green'):
            bs.inputs['Emission Color'].default_value=(*colors[c],1)
            bs.inputs['Emission Strength'].default_value=.5
    o.data.materials.append(m)
    for old in list(o.users_collection):
        old.objects.unlink(o)
    parts(group).objects.link(o)
    return o
def box(name,p,size,c,group='base',bevel=0,tilt=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=coord(p))
    o=bpy.context.object; o.scale=(size[0],size[2],size[1])
    o.rotation_euler.x=tilt
    if bevel:
        bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
        b=o.modifiers.new('Painted edge radius','BEVEL'); b.width=bevel; b.segments=1
        b=o.modifiers.new('Weighted corner normals','WEIGHTED_NORMAL'); b.keep_sharp=True
    return finish(o,name,c,group)
def rod(name,p1,p2,rad,c,group='base',steps=10):
    a,b=coord(p1),coord(p2)
    d=b-a
    bpy.ops.mesh.primitive_cylinder_add(vertices=steps,radius=rad,depth=d.length,location=(a+b)*.5)
    o=bpy.context.object
    o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
    for poly in o.data.polygons:
        if len(poly.vertices)==4: poly.use_smooth=True
    return finish(o,name,c,group)
def patches(name,p,size,c,group,shift=True):
    for i in range(3):
        x,y,z=p
        if shift: x+=(i-1)*.025
        box(name,(x,y+.002*i,z+i*.047),(size[0]*(1-.13*i),size[1],size[2]),c,group)

for side in [-1,1]:
    # Soleplates, four bolt rows and welded bracing direct load into the deck sill.
    box('Deck sill', (side*.684,.024,-.1),(.29,.048,.87),"gunmetal",bevel=.014)
    for z in [-.415,.240]:
        box('Cheek foot', (side*.68,.064,z),(.235,.080,.195),"salt-pitted navy",bevel=.018)
        for x in [-.769,-.61] if side<0 else [.61,.769]:
            for dz in [-.05,.05]:
                rod('Retained shoe bolt',(x,.102,z+dz),(x,.138,z+dz),.028,'zinc bolts',steps=6)
    box('Outboard cheek',(side*.676,.429,.31),(.143,.79,.25),"washed safety amber",bevel=.029)
    rod('Diagonal deck brace',(side*.68,.12,-.44),(side*.68,.68,.26),.080,'washed safety amber',steps=8)
    rod('Cheek bearing',(side*.59,.80,.33),(side*.833,.80,.33),.157,'salt-pitted navy',steps=16)
    rod('Bearing retainer',(side*.83,.80,.33),(side*.864,.80,.33),.099,'bright roller faces',steps=12)
    rod('Bearing pin',(side*.861,.80,.33),(side*.89,.80,.33),.040,'zinc bolts',steps=10)
    patches('Boot scuffs',(side*.66,.049,-.34),(.082,.010,.018),'primer rub','base')
    box('Trestle knee', (side*.683,.26,.12),(.133,.38,.32),"salt-pitted navy",bevel=.018)
    box('Guarded hinge marks', (side*.71,.823,.392),(.144,.060,.094),"faded safety yellow",bevel=.010)

box('Inboard spreader beam', (0,.176,-.39),(1.43,.17,.182),"salt-pitted navy",bevel=.023)
box('Center crossbeam',(0,.29,.12),(1.32,.19,.175),"salt-pitted navy",bevel=.026)
box('Ribbed pump cabinet',(-.25,.285,-.39),(.49,.37,.31),"salt-pitted navy",bevel=.028)
for x in [-.41,-.365,-.32,-.275,-.23,-.185]:
    box('Pump grille', (x,.321,-.555),(.023,.16,.012),"gunmetal")
box('Pump lid',(-.25,.484,-.39),(.53,.047,.35),"worn demarcation",bevel=.009)
for side in [-1,1]:
    rod('Protected deck loom',(side*.28,.29,-.46),(side*.52,.31,-.34),.028,'sealed rubber')
    rod('Loom bend',(side*.52,.31,-.34),(side*.56,.49,-.13),.028,'sealed rubber')

box('Guarded control box',(.49,.636,-.44),(.22,.241,.237),"salt-pitted navy",bevel=.024)
box('Worn control face',(.49,.635,-.561),(.17,.18,.012),"worn demarcation",bevel=.009)
rod('Emergency control surround',(.47,.592,-.56),(.47,.592,-.593),.054,'gunmetal')
rod('Emergency stop mushroom',(.47,.592,-.595),(.47,.592,-.629),.047,'paired cable red')
for x in [.438,.546]:
    rod('Protected status lamp', (x,.683,-.562), (x,.683,-.596),.031,'gunmetal')
rod('Power-good lens',(.438,.683,-.597),(.438,.683,-.611),.023,'idle green','ready',steps=10)
rod('Cycle indicator',(.546,.683,-.597),(.546,.683,-.611),.023,'armed amber','cycle',steps=10)
for x in [.391,.586]:
    rod('Guarded grip tether',(x,.72,-.46),(x,.83,-.53),.025,'zinc bolts')
rod('Control guard handle',(.391,.83,-.53),(.586,.83,-.53),.025,'zinc bolts')

# Pivot-relative cradle lifts away from the static cheeks and clears the gunwale.
for side in [-1,1]:
    box('Cradle side frame',(side*.634,.036,.13),(.136,.22,1.53),"washed safety amber",'cradle',bevel=.038)
    box('Deck-side roller guard',(side*.685,.190,-.15),(.105,.18,.74),"salt-pitted navy",'cradle',bevel=.023)
    box('Outer rub edge',(side*.623,.168,.52),(.095,.12,.58),"primer rub",'cradle',bevel=.012)
    for z in [-.444,-.145,.145,.445,.712]:
        rod('Roller axle cap',(side*.56,.151,z),(side*.701,.151,z),.044,'zinc bolts','cradle')
    for z in [-.42,.22]:
        rod('Grab rail rise',(side*.63,.20,z),(side*.63,.425,z),.030,'zinc bolts','cradle')
    rod('Grab rail horizontal',(side*.63,.425,-.42),(side*.63,.425,.22),.030,'zinc bolts','cradle')
    patches('Exposed paint scuffs',(side*.636,.147,.05),(.060,.008,.02),'worn demarcation','cradle')

for i,z in enumerate([-.444,-.145,.145,.445,.712]):
    rod('Cage feed roller',(-.568,.146,z),(.568,.146,z),.076,
        'bright roller faces' if i in (0,3,4) else 'sealed rubber','cradle',steps=12)
    for side in [-1,1]:
        rod('Roller endplate',(side*.48,.146,z),(side*.567,.146,z),.080,'gunmetal','cradle')
for z in [-.52,.55]:
    box('Tie plate',(0,.018,z),(1.21,.074,.18),"salt-pitted navy",'cradle',bevel=.015)
box('Outboard catch lip',(0,.079,.88),(1.37,.17,.17),"faded safety yellow",'cradle',bevel=.022)
for i in range(7):
    box('Chevron hazard band',((i-3)*.174,.168,.882),(.080,.006,.15),"black warning bands",'cradle')
for side in [-1,1]:
    rod('Cradle frame eye',(side*.58,.078,-.54),(side*.71,.078,-.54),.067,'zinc bolts','cradle')
    box('Livery stencil plate',(side*.719,.106,.27),(.012,.10,.29),"worn demarcation",'cradle',bevel=.004)
    for z in [.198,.249,.297,.345]:
        box('Stamped maker mark',(side*.725,.115,z),(.006,.053,.022),"gunmetal",'cradle')

# Articulated actuator rendered between the base and pivot-relative attachment; native +Y axis.
rod('Actuator sleeve',(0,0,0),(0,1,0),.067,'gunmetal','sleeve',steps=12)
rod('Sleeve wiper',(0,.84,0),(0,1,0),.078,'salt-pitted navy','sleeve',steps=12)
rod('Exposed silver rod',(0,0,0),(0,1,0),.042,'bright roller faces','ram',steps=12)
rod('Actuator fork top',(0,.86,0),(0,1,0),.061,'washed safety amber','ram',steps=12)

# The high trestle is a game-art fit over the ship's existing guard rail.
fixed=bpy.data.objects.new('Raised launcher deck trestle',None)
parts('base').objects.link(fixed)
for group in ('base','cycle','ready'):
    for o in groups[group].objects:
        if o!=fixed: o.parent=fixed
fixed.scale.z=1.48
bpy.context.view_layer.update()

# Render-only actions stay separate from the bind poses above.
def export_packed():
    chunks=[]; total=0
    deps=bpy.context.evaluated_depsgraph_get()
    for name,c in groups.items():
        raw=bytearray()
        for o in c.objects:
            if o.type!='MESH': continue
            e=o.evaluated_get(deps); mesh=e.to_mesh(); mesh.calc_loop_triangles()
            normal_matrix=e.matrix_world.to_3x3().inverted().transposed()
            mat=colors[o.data.materials[0].name]
            rgb=tuple(round(q*255) for q in mat)
            for tri in mesh.loop_triangles:
                for loop,vi in zip(tri.loops,tri.vertices):
                    p=e.matrix_world @ mesh.vertices[vi].co
                    n=(normal_matrix @ mesh.corner_normals[loop].vector).normalized()
                    raw.extend(struct.pack('<hhhbbbBBB',round(p.x*4096),round(p.z*4096),round(-p.y*4096),
                                           round(n.x*127),round(n.z*127),round(-n.y*127),*rgb))
            e.to_mesh_clear()
        total+=len(raw)//36
        chunks.append(" "+name+":'"+base64.b64encode(raw).decode()+"'")
    source="""// Authored in Blender by scripts/build_pot_launcher.py. Quantized triangle corners.
const parts={
""" + ",\n".join(chunks) + """
};
const unpacked=new Map();
export function potLauncherMesh(key){
 if(unpacked.has(key))return unpacked.get(key);
 if(!Object.hasOwn(parts,key))return null;
 const encoded=atob(parts[key]),raw=Uint8Array.from(encoded,x=>x.charCodeAt(0));
 const data=new DataView(raw.buffer),out=new Float32Array(raw.length/12*11);
 for(let i=0,k=0;i<raw.length;i+=12,k+=11){
  for(let j=0;j<3;j++){out[k+j]=data.getInt16(i+j*2,true)/4096;
   out[k+j+3]=data.getInt8(i+j+6)/127;out[k+j+6]=data.getUint8(i+j+9)/255;}
  out[k+9]=.68;out[k+10]=key==='ready'||key==='cycle'?.8:0;
 }
 unpacked.set(key,out);
 return out;
}
export const POT_LAUNCHER_PARTS=Object.freeze(Object.keys(parts));
"""
    module.write_text(source)
    print(f'POT LAUNCHER: {sum(len(c.objects) for c in groups.values())} editable parts, {total} triangles, {module.stat().st_size} bytes')
export_packed()

# Store the mechanical art in one editable file, with a pivot control to inspect tilt.
d=groups['cradle']
pivot=bpy.data.objects.new('Cradle animation pivot', None)
d.objects.link(pivot); pivot.location=coord((0,1.184,.33))
bpy.context.view_layer.update()
for o in list(d.objects):
    if o!=pivot: o.parent=pivot  # objects authored pivot-relative for the browser.
for group in ('ram','sleeve'):
    groups[group].hide_render=True
    for o in groups[group].objects: o.hide_set(True)
def aim(o,p):o.rotation_euler=(coord(p)-o.location).to_track_quat('-Z','Y').to_euler()
def lights(name,p,energy,size,color):
    bpy.ops.object.light_add(type='AREA',location=coord(p))
    o=bpy.context.object;o.name=name;o.data.energy=energy;o.data.shape='DISK';o.data.size=size;o.data.color=color;aim(o,(0,.6,.2))
lights('Overcast key',(-4.4,6.8,-5.7),900,6.5,(1,.89,.75))
lights('Pale sea bounce',(5,2.1,4.2),540,5,(.63,.8,1))
lights('Cold rim',(-5,3.8,5.4),360,3,(.72,.89,1))
scene.world.color=(.19,.21,.23)
bpy.ops.object.camera_add(location=coord((3.63,2.78,-3.85))); camera=bpy.context.object
aim(camera,(0,.56,.25));camera.data.type='ORTHO';camera.data.ortho_scale=3.10;scene.camera=camera
scene.render.engine='CYCLES';scene.cycles.samples=36
scene.render.resolution_x=960;scene.render.resolution_y=720;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.film_transparent=False
scene.render.filepath=str(out/'Pot Launcher - mounted unit.png')
bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Dangerous Waters - Pot Launcher.blend'))
