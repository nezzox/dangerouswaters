"""Generate the side-branch Nordvind shell in Blender 4.5, in game metres.

Run from repository root: blender -b --python scripts/art/build-nordvind.py
The static indexed mesh carries scalar roughness and material colour directly;
it does not require Blender or a model-loading library in the browser.
"""
import base64
import math
from pathlib import Path
import random
import struct
import bpy
from mathutils import Vector

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = random.Random(1207)
materials = [
 ("Anti-fouling", (.255,.115,.084), .91, 0),
 ("Marine navy", (.155,.244,.315), .53, 0),
 ("Scuffed boot stripe", (.35,.37,.31), .76, 0),
 ("Cream painted steel", (.76,.74,.65), .47, 0),
 ("Dark warm bridge window", (.14,.22,.24), .12, 0),
 ("Rubber and seals", (.071,.093,.092), .86, 0),
 ("Galvanized equipment", (.34,.382,.364), .43, 0),
 ("Dried rust", (.44,.259,.175), .88, 0),
 ("Window weather lip", (.53,.53,.45), .52, 0),
 ("Oxidized fastener", (.23,.255,.25), .62, 0),
 ("Lifebuoy", (.82,.32,.115), .71, 0),
 ("Radar and lettering", (.83,.81,.725), .52, 0),
 ("Green navigation glass", (.12,.6,.35), .26, .85),
 ("Red navigation glass", (.72,.19,.12), .26, .85),
]
mats=[]
for name, rgb, rough, emit in materials:
    material=bpy.data.materials.new(name)
    material.diffuse_color=(*rgb,1)
    material.roughness=rough
    mats.append(material)

def xyz(p): return (p[0],-p[2],p[1])
def unxyz(p): return (p.x,p.z,-p.y)
def obj(name, verts, faces, mat):
    data=bpy.data.meshes.new(name)
    data.from_pydata([xyz(v) for v in verts],[],faces)
    data.update()
    shape=bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(shape)
    data.materials.append(mats[mat])
    return shape
def panel(name, p, mat):
    return obj(name,p,[tuple(range(len(p)))],mat)
def box(name, p, dims, mat, r=0):
    a,b,c=(n/2 for n in dims)
    verts=[(p[0]+x*a,p[1]+y*b,p[2]+z*c) for x,y,z in
           [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]]
    shape=obj(name,verts,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],mat)
    if r:
        bevel=shape.modifiers.new("Soft welded edge","BEVEL")
        bevel.width=r
        bevel.segments=2
    return shape
def tube(name, a,b,r,mat,sides=8):
    a,b=Vector(a),Vector(b)
    axis=(b-a).normalized()
    u=axis.cross(Vector((0,1,0) if abs(axis.y)<.9 else (0,0,1))).normalized()
    v=axis.cross(u)
    rings=[tuple(start+r*(u*math.cos(i*math.tau/sides)+v*math.sin(i*math.tau/sides)))
           for start in [a,b] for i in range(sides)]
    faces=[tuple(range(sides-1,-1,-1)),tuple(range(sides,2*sides))]
    faces += [(i,(i+1)%sides,(i+1)%sides+sides,i+sides) for i in range(sides)]
    return obj(name,rings,faces,mat)
def path(name, pts,r, mat, sides=6):
    for a,b in zip(pts,pts[1:]): tube(name,a,b,r,mat,sides)

# Cross-sections match fenders.mjs; the sheer and hatch still belong to the game.
stations=[(-12,2.8),(-10.5,3.45),(-3,3.65),(4,3.5),(8,2.7),(10.5,1.3),(12.2,.06)]
def width(x):
    for i,((a,aw),(b,bw)) in enumerate(zip(stations,stations[1:])):
        if x<=b:
            c,cw=stations[max(0,i-1)]
            d,dw=stations[min(i+2,len(stations)-1)]
            t=(x-a)/(b-a)
            return max(.06,(2*t**3-3*t*t+1)*aw+(t**3-2*t*t+t)*(b-a)*(bw-cw)/(b-c)
                       +(-2*t**3+3*t*t)*bw+(t**3-t*t)*(b-a)*(dw-aw)/(d-a))
    return .06
levels=[(-1.3,.55),(.24,.991),(.43,1),(.62,1),(1.72,1),(2.15,1)]
stripes=[0,2,1,1,1]
xs=sorted(set([round(-12+i*.30,4) for i in range(81)]+[p[0] for p in stations]))
for side in [-1,1]:
    def q(x,y,m):return (x,y,side*width(x)*m)
    for (low,high),mat in zip(zip(levels,levels[1:]),stripes):
        verts=[q(x,y,m) for x in xs for y,m in [low,high]]
        faces=[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(xs)-1)]
        if side>0: faces=[tuple(reversed(f)) for f in faces]
        skin=obj("Plated steel strake",verts,faces,mat)
    # Continuous gunwale and open rails keep all fishing and deck work visible.
    for y,r,mat in [(2.15,.058,6),(2.58,.025,6),(2.98,.034,3)]:
        path("Coaming and rails",[q(x,y,1) for x in xs[::3]+[xs[-1]] if y<2.3 or x> -12.01],r,mat)
    for at in xs[::5]:
        tube("Open railing stanchion",q(at,2.15,1),q(at,2.98,1),.033,6)
    for x in [-10.3,-8.4,-5.7,-2.5,1.2,3.8,6.1,8.0]:
        w=width(x)
        box("Mooring recess", (x,1.943,side*(w+.006)),(.36,.13,.025),5,.012)
        for k in range(3):
            off=rng.uniform(-.17,.17)
            panel("Paint chip & oxide",[(x+off-.12,1.78,side*(width(x+off-.12)+.013)),(x+off+.16,1.81,side*(width(x+off+.16)+.013)),
                                       (x+off+.03,1.43-rng.random()*.29,side*(width(x+off+.03)+.014))],7)
# Close the shell beneath the waterline without touching the working deck.
for lo,hi in zip(xs,xs[1:]):
    p=[(lo,-1.3,-width(lo)*.55),(hi,-1.3,-width(hi)*.55),
       (hi,-1.3,width(hi)*.55),(lo,-1.3,width(lo)*.55)]
    panel("Keel plate",p,0)
for x in [xs[0],xs[-1]]:
    for (la,ma),(lb,mb),mt in zip(levels,levels[1:],stripes):
        w=width(x)
        p=[(x,la,-w*ma),(x,la,w*ma),(x,lb,w*mb),(x,lb,-w*mb)]
        panel("Welded transom" if x<0 else "Stem plate",p if x<0 else list(reversed(p)),mt)
for y,r,mat in [(2.15,.066,6),(2.58,.028,6),(2.98,.035,3)]:
    tube("Transom bar",(-12,y,-2.8),(-12,y,2.8),r,mat)
for z in [-2.8,-1.9,-1,0,1,1.9,2.8]:
    tube("Transom stanchion",(-12,2.15,z),(-12,2.98,z),.032,6)

# Working deckhouse: preserve door opening on the aft face for the animated leaf.
def ring(a,b,w,c,y):
    return [(a,y,-w+c),(a+c,y,-w),(b-c,y,-w),(b,y,-w+c),
            (b,y,w-c),(b-c,y,w),(a+c,y,w),(a,y,w-c)]
a=ring(.24,6.42,2.63,.32,1.73);b=ring(.24,6.48,2.63,.32,4.0)
c=ring(.48,6.01,2.37,.37,5.63)
d=ring(-.12,6.46,2.83,.40,5.73); e=ring(-.12,6.46,2.83,.40,6.05)
for i in range(8):
    j=(i+1)%8
    if i != 7:
        panel("Lower deckhouse",[a[i],b[i],b[j],a[j]],3)
    panel("Raked cabin wall",[b[i],c[i],c[j],b[j]],3)
    panel("Weather lip",[d[i],e[i],e[j],d[j]],8)
panel("Slightly overhung roof",list(reversed(e)),3)
for low,high in [(-2.31,1.09),(2.22,2.31)]:
    box("Aft bulkhead around working door",(.247,2.865,(low+high)*.5),(.035,2.27,high-low),3,.012)
def lerp(a,b,t): return a*(1-t)+b*t
for i,count in [(1,4),(3,4),(5,4),(7,4),(0,1),(2,1),(4,1),(6,1)]:
    j=(i+1)%8
    direction=Vector(b[j])-Vector(b[i])
    normal=Vector((direction.z,0,-direction.x)).normalized()
    def p(u,v,depth):
        lo=Vector(b[i]).lerp(Vector(b[j]),u)
        hi=Vector(c[i]).lerp(Vector(c[j]),u)
        return tuple(lo.lerp(hi,v)+normal*depth)
    for k in range(count):
        u=(k+.09)/count; w=(k+.91)/count
        pts=[p(u,.11,.027),p(u,.89,.027),p(w,.89,.027),p(w,.11,.027)]
        panel("Blue-green safety glazing",pts,4)
        path("Steel window frame",pts+[pts[0]],.033,5)
        tube("External visor",p(u-.008,.91,.12),p(w+.008,.91,.12),.046,8)
        if i==3:
            tube("Wiper",p((u+w)*.5,.15,.058),p(w-.018,.58,.059),.017,5)
for at in [1.32,2.45,3.63,4.81,5.62]:
    for s in [-1,1]:
        box("Panel seam", (at,3.17,s*2.636),(.022,1.32,.014),8)
        for y in [2.41,3.54]:
            box("Weathered bolt", (at,y,s*2.652),(.055,.058,.025),9)
for s in [-1,1]:
    for x in [.75,1.15,5.7]:
        tube("Hand rail foot",(x,6.04,s*2.50),(x,6.37,s*2.50),.029,6)
    tube("Cabin rooftop rail",(.75,6.37,s*2.5),(5.7,6.37,s*2.5),.032,6)
    box("Nav light bracket",(3.15,5.83,s*2.89),(.18,.22,.17),5,.027)
    box("Navigation lens",(3.15,5.86,s*2.99),(.10,.12,.08),12 if s>0 else 13,.015)
# Emergency life ring secured against aft bulkhead, away from crew doorway.
loc=(-.1,3.2,-1.15)
points=[(loc[0],loc[1]+.35*math.cos(i*math.tau/16),loc[2]+.35*math.sin(i*math.tau/16)) for i in range(17)]
for i in range(16): tube("Life ring",points[i],points[i+1],.065,11 if i%4==0 else 10)

# Trussed mast and fitted radar array; stack matches the unmodified exhaust hook.
for s in [-1,1]:
    tube("Trussed mast leg",(2.75,6.04,.55*s),(2.78,9.85,.13*s),.060,6)
    tube("Mast stay",(5.35,6.05,.88*s),(2.76,9.08,.12*s),.016,6)
    tube("Spreaders",(2.78,8.69,0),(2.78,8.69,1.5*s),.043,6)
    for p in [1.35,4.50]:
        tube("Whip aerial",(p,6.06,s*1.1),(p-.18,8.44,s*1.1),.016,6)
tube("Mast post",(2.77,6.07,0),(2.77,10.76,0),.052,6)
box("Radar motor",(2.77,9.33,0),(.38,.19,.45),6,.038)
box("Radar scanner",(2.77,9.56,0),(.19,.18,2.69),11,.044)
box("Radar array service platform",(2.77,8.85,0),(.65,.12,.87),6,.021)
box("Diesel uptake",(.3,6.42,-1.5),(.65,1.51,.64),6,.09)
tube("Soot-blackened exhaust cap",(.3,7.15,-1.5),(.3,7.32,-1.5),.22,5,12)
for side in [-1,1]:
    tube("Transom cleat",(-11.45,2.1,1.8*side),(-10.91,2.1,1.8*side),.08,6)
# Name painted across the true transom: Blender's bundled Bfont is baked to triangles.
def lettering():
    text=bpy.data.curves.new("NORDVIND name","FONT")
    text.body="NORDVIND"
    text.size=.56
    text.align_x="CENTER"
    text.align_y="CENTER"
    name=bpy.data.objects.new("Aft registration",text)
    bpy.context.collection.objects.link(name)
    name.location=xyz((-12.015,1.17,0))
    # Blender local X reads across the transom; local Y is game vertical.
    from mathutils import Matrix
    name.rotation_euler=Matrix(((0,0,-1),(-1,0,0),(0,1,0))).to_euler()
    text.materials.append(mats[11])
lettering()

# Indexed mesh export. Blender does all tessellation and bevel evaluation.
coords=[];index={};skins=[[] for _ in materials]
graph=bpy.context.evaluated_depsgraph_get()
for shape in bpy.context.scene.objects:
    e=shape.evaluated_get(graph)
    mesh=e.to_mesh()
    if not mesh: continue
    mesh.calc_loop_triangles()
    m=mesh.materials[0]
    group=next(i for i, original in enumerate(mats) if m.name == original.name)
    for tri in mesh.loop_triangles:
        for i in tri.vertices:
            p=tuple(round(n*1000) for n in unxyz(e.matrix_world @ mesh.vertices[i].co))
            if p not in index: index[p]=len(coords);coords.append(p)
            skins[group].append(index[p])
    e.to_mesh_clear()
def pack(values, fmt):
    return base64.b64encode(b"".join(struct.pack("<"+fmt,v) for v in values)).decode()
out=Path("nordvind-blender-data.mjs")
with out.open("w") as f:
    f.write("// Generated by Blender; source scripts/art/build-nordvind.py. Millimetre coordinates.\n")
    f.write("export const positions = '"+pack([v for p in coords for v in p],"h")+"';\n")
    f.write("export const skin = [\n")
    for (_,rgb,r,e),ix in zip(materials,skins):
        if ix: f.write("  ["+str(list(rgb))+","+str(r)+","+str(e)+",'"+pack(ix,"H")+"'],\n")
    f.write("];\n")
print(f"{out}: {len(coords)} Blender vertices, {sum(map(len,skins))//3} triangles, {out.stat().st_size} bytes")
