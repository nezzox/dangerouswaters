"""Original cruise vessels, 1 Blender unit = 1 metre. No external assets."""
import base64
import collections
import json
import math
import random
import struct
import sys
from pathlib import Path

import bpy
import bmesh
from mathutils import Vector

mode, root_arg, preview_arg = sys.argv[sys.argv.index("--") + 1:]
assert mode in ("liner", "expedition")
root, preview = Path(root_arg).resolve(), Path(preview_arg).resolve()
preview.mkdir(exist_ok=True, parents=True)
liner = mode == "liner"
key = "cruise-gulf-meridian" if liner else "cruise-expedition"
title = "Gulf Meridian" if liner else "Alaska Expedition"

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
scene = bpy.context.scene
vessel = bpy.data.collections.new("01 • Cruise ship at waterline")
studio = bpy.data.collections.new("02 • Render-only seascape")
scene.collection.children.link(vessel)
scene.collection.children.link(studio)
rng = random.Random(37)


def material(name, color, roughness, metal=0, emit=0):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = roughness
    b.inputs["Metallic"].default_value = metal
    if emit > 0:
        b.inputs["Emission Color"].default_value = (*color, 1)
        b.inputs["Emission Strength"].default_value = emit
    m["game_emission"] = emit
    return m


navy = material("Midnight navy enamel", (.018, .046, .093) if liner else (.024,.088,.085), .37, .22)
boot = material("Dark waterline strip", (.019, .025, .030), .58, .08)
oxide = material("Red oxide antifouling", (.20, .039, .030), .72, .12)
ivory = material("Off-white painted aluminium", (.76, .81, .80), .44, .14)
ash = material("Warm grey deckhouse shadows", (.41, .47, .47), .56, .15)
blue = material("Glacier-blue waist stripe", (.028, .20, .24), .42, .17)
glass = material("Observation glazing", (.023, .074, .097), .105, .52, -.12)
room = material("Cabin glazing", (.029, .055, .074), .28, .18)
light = material("Amber cabin panes", (.79, .46, .18), .28, .05, .72)
steel = material("Brushed rail stainless", (.49, .57, .56), .38, .52)
rubber = material("Tread, funnel cap and exhaust", (.028, .035, .039), .67)
wood = material("Teak above promenade", (.40, .245, .12), .69)
nonslip = material("Weathered non-slip deck", (.14, .20, .20), .68)
green = material("Helipad coating", (.045, .18, .16), .67)
orange = material("Safety orange tender canopy", (.84, .185, .038), .41, .19)
life = material("White raft canister", (.66, .72, .69), .44)
pool = material("Tiled blue pool", (.018, .35, .39), .17, .30)


class Batch:
    def __init__(self, label, mat, group=vessel):
        self.label, self.mat, self.group = label, mat, group
        self.v, self.f = [], []

    def shape(self, vertices, faces):
        start = len(self.v)
        self.v.extend(vertices)
        self.f.extend(tuple(start+i for i in f) for f in faces)

    def box(self, x, y, z, lx, ly, lz):
        a,b,c = lx/2,ly/2,lz/2
        self.shape([(x+i*a,y+j*b,z+k*c) for k in (-1,1) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]],
                   [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])

    def tube(self, a, b, r, sides=8, end=None):
        a,b = Vector(a),Vector(b)
        w=(b-a).normalized()
        u=w.cross(Vector((0,0,1) if abs(w.z)<.85 else (1,0,0))).normalized()
        v=w.cross(u)
        vertices=[tuple(c+(u*math.cos(2*math.pi*i/sides)+v*math.sin(2*math.pi*i/sides))*rr)
                  for c,rr in [(a,r),(b,end if end is not None else r)] for i in range(sides)]
        faces=[tuple(range(sides-1,-1,-1)),tuple(range(sides,2*sides))]
        faces.extend((i,(i+1)%sides,(i+1)%sides+sides,i+sides) for i in range(sides))
        self.shape(vertices, faces)

    def plate(self, outline, low, high):
        n = len(outline)
        self.shape([(x,y,z) for z in [low,high] for x,y in outline],
                   [tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]+
                   [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)])

    def make(self):
        if not self.v: return
        d=bpy.data.meshes.new(self.label)
        d.from_pydata(self.v,[],self.f)
        d.update()
        if self.group==vessel and self.label not in ("Lofted hull strake","Main deck weather surface","Keel closing panels"):
            bm=bmesh.new()
            bm.from_mesh(d)
            bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
            bm.to_mesh(d)
            bm.free()
        o=bpy.data.objects.new(self.label,d)
        o.data.materials.append(self.mat)
        self.group.objects.link(o)
        return o


batches = {}
def batch(label, mat):
    return batches.setdefault((label, mat.name), Batch(label,mat))

def chamfer(xa, xb, y, bevel):
    outline=[]
    for x,cy,angle in [(xb-bevel,-y+bevel,-90),(xb-bevel,y-bevel,0),
                       (xa+bevel,y-bevel,90),(xa+bevel,-y+bevel,180)]:
        for i in range(5):
            theta=math.radians(angle+22.5*i)
            outline.append((x+bevel*math.cos(theta),cy+bevel*math.sin(theta)))
    return outline

def stacked_deck(label, xa, xb, y, z, h, top=ivory):
    batch(label,top).plate(chamfer(xa,xb,y,min(5,y*.27)),z,z+h)
    batch("Deck edge accents",ash).plate(chamfer(xa-.25,xb+.25,y+.24,min(5,y*.27)),z,z+.36)

def bridge_mask(x,y,z,w,h,top=glass):
    batch("Window framing",rubber).box(x,y,z,.17,w+.18,h+.25)
    batch("Bridge glazing",top).box(x+.11,y,z,.08,w,h)


if liner:
    stations=[(-130,.20),(-127,6.5),(-122,11),(-114,14.4),(-103,16.3),(-88,17.1),
              (-67,17.45),(-30,17.6),(18,17.55),(56,17.38),(79,16.7),(95,14.8),
              (110,11.4),(119,8.0),(126,4.2),(130,.10)]
    levels=[(-8.1,.10),(-7.9,.55),(-5.4,.78),(-2.2,.89),(-.35,.93),(.8,.946),
            (4.5,.97),(8.3,.99),(12,1)]
else:
    stations=[(-60,.25),(-58,5.9),(-53,9.2),(-43,10.7),(-28,11.5),(-10,11.6),
              (16,11.55),(30,10.9),(41,9.3),(48,7.65),(55,4.6),(60,.12)]
    levels=[(-5.5,.16),(-5.3,.53),(-3.7,.74),(-1.6,.89),(-.35,.938),(.8,.954),
            (3.4,.976),(5.8,.99),(8.2,1)]


# Add smooth intermediate station shoulders while keeping bow and stern fine.
knots=stations
stations=[]
for i in range(len(knots)-1):
    a=knots[max(i-1,0)]; b=knots[i]; c=knots[i+1]; d=knots[min(i+2,len(knots)-1)]
    for j in range(3):
        t=j/3
        w=.5*(2*b[1]+(-a[1]+c[1])*t+(2*a[1]-5*b[1]+4*c[1]-d[1])*t*t
               +(-a[1]+3*b[1]-3*c[1]+d[1])*t*t*t)
        stations.append((b[0]+(c[0]-b[0])*t,w))
stations.append(knots[-1])


def hull_vertex(i,j,side):
    x,w=stations[i]
    z,q=levels[j]
    # Raked bow; raised forepeak with a full-width working stern.
    tip=(((x-knots[-5][0])/(stations[-1][0]-knots[-5][0])) if x>knots[-5][0] else 0)
    return (x+min(z,0)*tip*.70,side*w*q,z+max(0,z)*tip*.13)


for j in range(len(levels)-1):
    m=oxide if j<4 else boot if j==4 else navy if j<7 else blue
    shell=batch("Lofted hull strake",m)
    for i in range(len(stations)-1):
        for side in (-1,1):
            v=[hull_vertex(i,j,side),hull_vertex(i+1,j,side),hull_vertex(i+1,j+1,side),hull_vertex(i,j+1,side)]
            shell.shape(v,[(0,1,2,3) if side==-1 else (3,2,1,0)])
    for i in (0,len(stations)-1):
        v=[hull_vertex(i,j,-1),hull_vertex(i,j,1),hull_vertex(i,j+1,1),hull_vertex(i,j+1,-1)]
        shell.shape(v,[(3,2,1,0) if i==0 else (0,1,2,3)])
top=batch("Main deck weather surface",nonslip)
bottom=batch("Keel closing panels",oxide)
for i in range(len(stations)-1):
    for surface,j in [(top,len(levels)-1),(bottom,0)]:
        surface.shape([hull_vertex(i,j,-1),hull_vertex(i+1,j,-1),hull_vertex(i+1,j,1),hull_vertex(i,j,1)],
                      [(0,1,2,3)] if surface is top else [(3,2,1,0)])


def cabin_rows(xa,xb,spacing,y,z,prevTrim=False):
    for x in range(xa,xb,spacing):
        for s in (-1,1):
            if prevTrim:
                batch("Balcony soffits",ivory).box(x,s*(y+.43),z-.86,spacing-.15,1.05,.23)
                batch("Continuous balcony balustrades",steel).box(x,s*(y+.92),z-.31,spacing-.17,.13,.12)
            tone=light if rng.random()<.16 else (glass if prevTrim else room)
            batch("Cabin window recesses",rubber).box(x,s*(y+.025),z,spacing*.66,.08,1.53)
            batch("Scattered warm and dark cabin panes",tone).box(x,s*(y+.075),z,spacing*.60,.066,1.34)


if liner:
    stacked_deck("Pilothouse and accommodation lower tier",-120,103,16.05,12.0,6.55)
    stacked_deck("Continuous high promenade",-114,99,16.35,18.55,3.8,ash)
    stacked_deck("Balcony accommodation block",-108,92,14.58,22.35,14.9)
    stacked_deck("Boat deck overhang",-110,94,16.9,22.25,.62)
    for z in (24.40,27.82,31.25,34.67):
        cabin_rows(-100,86,4,14.6,z,True)
    cabin_rows(-109,98,4,16.07,15.90)
    cabin_rows(-107,95,5,16.37,20.23)
    stacked_deck("Observatory and atrium",-92,91,14.9,37.25,3.61)
    stacked_deck("Terraced upper sun deck",-82,82,13.3,40.86,3.72)
    stacked_deck("Bridge crown",66,94,15.7,40.92,4.35)
    cabin_rows(-89,64,5,14.95,39.16)
    cabin_rows(-78,64,5,13.32,42.84)
    front_x,front_half,front_height=94,11.1,43.32
    deck_z=44.6
    lifeboat_x=[-78,-60,-42,-24,-6,12,30,48,66]
    life_y,life_z,life_length=17.03,17.92,14.6
    rail_xa,rail_xb,rail_y=-80,82,13.33
else:
    stacked_deck("Explorer working promenade",-48,46,10.8,8.2,5.9)
    stacked_deck("Explorer accommodation lower",-34,43,9.45,14.1,3.65)
    stacked_deck("Explorer accommodation upper",-30,44,9.1,17.75,3.40)
    stacked_deck("Explorer forward bridge and observation",-13,44,9.65,21.15,3.80)
    cabin_rows(-43,42,4,10.81,10.74)
    cabin_rows(-29,42,4,9.47,16.32)
    cabin_rows(-25,40,4,9.13,19.65)
    cabin_rows(-9,37,5,9.68,23.21)
    front_x,front_half,front_height=44,6.4,23.20
    deck_z=24.95
    lifeboat_x=[-27,-13]
    life_y,life_z,life_length=9.95,11.30,10.5
    rail_xa,rail_xb,rail_y=-14,43,9.45

for i in range(10):
    bridge_mask(front_x+.01,(-.9+i*.2)*front_half,front_height,front_half*.181,1.52)
for s in (-1,1):
    for i in range(6):
        x=front_x-5-i*(3.25 if liner else 2.2)
        b=batch("Bridge side glass",glass)
        b.box(x,s*(15.74 if liner else 9.69),front_height,2.4 if liner else 1.65,.14,1.52)
        batch("Wing supports",ash).box(x,s*(15.37 if liner else 9.31),front_height-.84,.18,.98,.2)

# Visually distinct enclosed tenders, launched from their individual davits.
for side in [-1,1]:
    for x in lifeboat_x:
        y=side*life_y
        shape=[(x+u*life_length,y+v*1.52) for u,v in
               [(-.5,-.35),(-.37,-.92),(.29,-.94),(.5,-.32),(.5,.32),(.29,.94),(-.37,.92),(-.5,.35)]]
        batch("Tender hull",oxide).plate(shape,life_z-.63,life_z+.04)
        batch("Enclosed rescue tenders",orange).plate(shape,life_z+.04,life_z+1.66)
        for t in [-.29,-.08,.14,.31]:
            batch("Tender cabin windows",glass).box(x+t*life_length,y+side*1.42,life_z+.93,life_length*.11,.14,.6)
        for b in (-.38,.38):
            dx=x+b*life_length
            batch("Individual tender davits",steel).tube((dx,y-side*.86,life_z+1.79),(dx,y+side*1.64,life_z+2.55),.15,6)
            batch("Tender hanging cables",rubber).tube((dx,y+side*1.40,life_z+1.46),(dx,y+side*1.64,life_z+2.55),.05,5)
    for x in range(rail_xa,rail_xb,3):
        batch("Upper safety rail stanchions",steel).tube((x,side*rail_y,deck_z),(x,side*rail_y,deck_z+1.15),.066,5)
    for z in (.54,1.15):
        batch("Upper safety guardrail tubes",steel).tube((rail_xa,side*rail_y,deck_z+z),(rail_xb-.7,side*rail_y,deck_z+z),.073,6)
    for x in range(-88 if liner else -39,75 if liner else -26,7):
        batch("Inflatable life raft canisters",life).tube((x,side*(15.45 if liner else 9.7),life_z+.22),
            (x+2.1,side*(15.45 if liner else 9.7),life_z+.22),.48,10)

if liner:
    for x in (-34,-13,15):
        batch("Weather deck timber",wood).plate(chamfer(x-9,x+9,8.2,1.5),deck_z,deck_z+.14)
    batch("Central pool coping",ivory).plate(chamfer(7,24,4.9,1.5),deck_z+.14,deck_z+.61)
    batch("Central blue swimming pool",pool).plate(chamfer(7.7,23.3,4.30,1.35),deck_z+.61,deck_z+.68)
    for x in range(-35,58,4):
        for side in (-1,1):
            batch("Timber sun loungers",ivory).box(x,side*(7.4 if x<23 else 5.2),deck_z+.36,2.1,.70,.2)
    for side in [-1,1]:
        x=-19; y=side*4.7
        batch("Raked funnel fairing",navy).tube((x,y,deck_z),(x-3,y,deck_z+11.25),3.49,18,2.38)
        batch("Funnel cap stripe",blue).tube((x-2.65,y,deck_z+9.92),(x-3,y,deck_z+11.25),2.71,18,2.49)
        batch("Individual funnel exhausts",rubber).tube((x-3,y,deck_z+11.18),(x-3.49,y,deck_z+12.39),1.37,14,.98)
else:
    for x in (-11,-5):
        batch("Raked expedition stacks",navy).tube((x,0,deck_z),(x-1.6,0,deck_z+6),1.64,16,1.20)
        batch("Capped stack vents",rubber).tube((x-1.46,0,deck_z+4.8),(x-1.66,0,deck_z+6.6),1.24,16,.91)
    batch("Aft helideck",green).plate(chamfer(-54,-33,8.8,4.3),14.12,14.5)
    for side in [-1,1]:
        batch("Helideck markings",ivory).box(-44,side*2.7,14.52,6,.47,.04)
        batch("Helideck border",ivory).box(-44,side*7.9,14.52,12,.16,.04)
        batch("Expedition davit pedestal",blue).tube((-31,side*8.15,14.2),(-31,side*8.15,16.3),.52,12)
        batch("Expedition davit boom",ivory).tube((-31,side*8.15,16.2),(-35,side*10.4,18.2),.34,8,.24)
    batch("Helideck H crossbar",ivory).box(-44,0,14.52,.47,5.8,.04)

# Radomes and bridge mast, support lattice and foredeck mooring machinery.
for i,y in enumerate((-5.7,0,5.7) if liner else (-3.4,3.4)):
    x=(57 if liner else 29)-i*1.2
    radius=2.15 if liner else 1.38
    batch("Radome pedestal",ash).tube((x,y,deck_z),(x,y,deck_z+2.25),.80,12,.7)
    for j in range(8):
        a=-math.pi/2+j*math.pi/8
        b=a+math.pi/8
        if radius*math.cos(a)<.001:a+=.001
        if radius*math.cos(b)<.001:b-=.001
        batch("Faceted radar radomes",ivory).tube(
            (x,y,deck_z+2.2+radius*math.sin(a)),(x,y,deck_z+2.2+radius*math.sin(b)),
            radius*math.cos(a),14,radius*math.cos(b))
mx=71 if liner else 32
batch("Main radar mast",ivory).tube((mx,0,deck_z),(mx-2.35,0,deck_z+12),.45 if liner else .37,10,.21)
for side in [-1,1]:
    batch("Radar mast A-frame",steel).tube((mx+3,side*3,deck_z),(mx-1.2,0,deck_z+7),.26,8,.18)
for dz,r in [(8.4,3.2),(10.1,4.1),(11.6,2.3)]:
    batch("Radar rungs",rubber).box(mx-1.6,0,deck_z+dz,.42,r,.22)
batch("Mast position light",light).box(mx-2.35,0,deck_z+12.27,.35,.33,.62)
for s in (-1,1):
    bow_x=108 if liner else 50
    bz=13.1 if liner else 9
    for x in (bow_x-5,bow_x,bow_x+6):
        batch("Forecastle mooring bitts",rubber).tube((x,s*4.6,bz),(x,s*4.6,bz+1.15),.40,11)
        batch("Pair of anchor winches",steel).tube((x,s*2.38,bz+.48),(x,s*4.02,bz+.48),.57,12)
for obj in batches.values():
    obj.make()


if liner:
    # Built-in Blender font; raised lettering belongs to this fictional ship.
    for sign in (-1,1):
        data=bpy.data.curves.new("Fictional hull name","FONT")
        data.body="GULF MERIDIAN"
        data.align_x="CENTER"
        data.align_y="CENTER"
        data.size=2.65
        data.extrude=.023
        data.resolution_u=4
        obj=bpy.data.objects.new("Gulf Meridian hull name",data)
        obj.location=(23,sign*17.17,5.25)
        obj.rotation_euler=(math.pi/2,0,0 if sign<0 else math.pi)
        data.materials.append(ivory)
        vessel.objects.link(obj)
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active=obj
        bpy.ops.object.convert(target="MESH")


# Preview only: subtle cold swell, a broken bow ripple and atmospheric key.
sea=material("Cold blue-grey Gulf of Alaska",(.021,.101,.137),.26,.14)
nt=sea.node_tree
shader=nt.nodes.get("Principled BSDF")
shader.inputs["IOR"].default_value=1.333
noise=nt.nodes.new("ShaderNodeTexNoise")
noise.inputs["Scale"].default_value=185
noise.inputs["Detail"].default_value=4.2
bump=nt.nodes.new("ShaderNodeBump")
bump.inputs["Strength"].default_value=.29
bump.inputs["Distance"].default_value=.20
nt.links.new(noise.outputs["Fac"],bump.inputs["Height"])
nt.links.new(bump.outputs["Normal"],shader.inputs["Normal"])
extent=1800
samples=181
def swell(x,y):
    return -.16+.34*math.sin(.068*x+.12*y)+.19*math.sin(-.16*x+.18*y)+.09*math.sin(.25*x+.46*y)
grid=[((i/(samples-1)-.5)*extent,(j/(samples-1)-.5)*extent) for j in range(samples) for i in range(samples)]
water=Batch("Gulf swell preview",sea,studio)
water.shape([(x,y,swell(x,y)) for x,y in grid],
  [(n,n+1,n+1+samples,n+samples) for j in range(samples-1) for i in range(samples-1) for n in [j*samples+i]])
for p in water.make().data.polygons: p.use_smooth=True
froth=material("Grey turquoise sea foam",(.44,.67,.67),.65,.0)
cap=Batch("Broken stern wake",froth,studio)
end_x,aft,spread=(-130,-240,17.0) if liner else (-60,-126,11.6)
for s in (-1,1):
    for i in range(235):
        u=rng.random()
        x=end_x+u*(aft-end_x)
        y=s*(spread*.28+spread*.86*u+rng.uniform(-2.1,2.1))
        a=rng.uniform(.25,1.8); b=rng.uniform(.08,.38)
        cap.shape([(x-a,y,swell(x-a,y)+.14),(x,y-b,swell(x,y-b)+.14),
                   (x+a,y,swell(x+a,y)+.14),(x,y+b,swell(x,y+b)+.14)],[(0,1,2,3)])
cap.make()
world=bpy.data.worlds.new("Alaska salt air")
world.use_nodes=True
scene.world=world
background=world.node_tree.nodes.get("Background")
background.inputs["Color"].default_value=(.42,.55,.69,1)
background.inputs["Strength"].default_value=.44
sun=bpy.data.lights.new("Soft cold sun","SUN")
sun.energy=2.25
sun.angle=.28
light_obj=bpy.data.objects.new("Soft cold sun",sun)
studio.objects.link(light_obj)
light_obj.rotation_euler=(.49,-.50,-.31)
camera=bpy.data.cameras.new("Starboard bow")
camera.lens=50
camera.clip_end=2200
cam=bpy.data.objects.new("Starboard bow",camera)
studio.objects.link(cam)
cam.location=(225,-359,128) if liner else (111,-164,67)
cam.rotation_euler=(Vector((0,0,22 if liner else 12))-cam.location).to_track_quat("-Z","Y").to_euler()
scene.camera=cam
scene.render.engine="CYCLES"
scene.cycles.samples=16
scene.cycles.use_denoising=True
scene.render.resolution_x=1440
scene.render.resolution_y=900
scene.render.resolution_percentage=100
scene.render.image_settings.file_format="PNG"
scene.view_settings.view_transform="AgX"
bpy.ops.wm.save_as_mainfile(filepath=str(preview/(title+".blend")),compress=True)


def pack(values, kind):
    return base64.b64encode(struct.pack("<"+str(len(values))+kind,*values)).decode("ascii")


def srgb(v):
    return round(12.92*v if v<=.00313 else 1.055*v**(1/2.4)-.055,4)


# Original in-game pack: centimeters in game-space, interpreted as mm by
# buildOpgWatchkeeper then scaled by 10 by the cruise scene adapter.
coords, unique, surfaces = [], {}, collections.OrderedDict()
for obj in vessel.objects:
    mesh = obj.data
    mesh.calc_loop_triangles()
    m=mesh.materials[0]
    indices=surfaces.setdefault(m.name,(m,[]))[1]
    for tri in mesh.loop_triangles:
        keys=[]
        for i in tri.vertices:
            x,y,z=obj.matrix_world @ mesh.vertices[i].co
            keys.append((round(x*100),round(z*100),round(-y*100)))
        if len(set(keys))!=3: continue
        for k in keys:
            if k not in unique:
                unique[k]=len(coords)//3
                coords.extend(k)
            indices.append(unique[k])
skin=[]
for m,ids in surfaces.values():
    shader=m.node_tree.nodes.get("Principled BSDF")
    skin.append([[srgb(v) for v in m.diffuse_color[:3]],round(shader.inputs["Roughness"].default_value,3),
                 m["game_emission"],pack(ids,"H")])
assert len(coords)//3 < 65000
assert all(-32768 <= p <= 32767 for p in coords)
path=root/(key+"-data.mjs")
path.write_text("// Original Blender cruise ship. Source: scripts/art/build-gulf-cruises.py. Coordinates in cm.\n"
    +"export const positions = "+json.dumps(pack(coords,"h"))+";\n"
    +"export const skin = "+json.dumps(skin,separators=(",",":"))+";\n")
print(f"{title}: {len(coords)//3} vertices, {sum(len(s[1]) for s in surfaces.values())//3} triangles, {path.stat().st_size} bytes",flush=True)
scene.render.filepath=str(preview/(title+".png"))
bpy.ops.render.render(write_still=True)
