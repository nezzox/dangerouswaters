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
 ("Marine navy", (.212,.282,.338), .58, 0),
 ("Scuffed boot stripe", (.35,.37,.31), .76, 0),
 ("Cream painted steel", (.71,.685,.59), .53, 0),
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
 ("Painted non-skid roof", (.37,.407,.39), .82, 0),
 ("Recently repaired steel", (.285,.333,.369), .69, 0),
 ("Wet seam oxide", (.296,.183,.134), .84, 0),
 ("Weathered sealant", (.146,.164,.16), .75, 0),
 ("Tarnished brass", (.51,.40,.25), .63, 0),
 ("Marine charcoal powdercoat", (.215,.235,.232), .54, 0),
 ("Machined stainless bevel", (.44,.466,.448), .43, 0),
 ("Worklight lens", (.91,.54,.245), .22, 1.67),
 ("Searchlight lens", (.57,.45,.26), .23, 1.7),
 ("Etched safety glass", (.34,.37,.354), .11, 0),
 ("Ceramic reflector", (.67,.63,.53), .26, 0),
 ("Tatters of old paint", (.55,.518,.40), .72, 0),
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
bevel_segments=2
def box(name, p, dims, mat, r=0):
    a,b,c=(n/2 for n in dims)
    verts=[(p[0]+x*a,p[1]+y*b,p[2]+z*c) for x,y,z in
           [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]]
    shape=obj(name,verts,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],mat)
    if r:
        bevel=shape.modifiers.new("Soft welded edge","BEVEL")
        bevel.width=r
        bevel.segments=bevel_segments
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
    for i,x in enumerate([-10.3,-8.4,-5.7,-2.5,1.2,3.8,6.1,8.0]):
        w=width(x)
        box("Steel scupper opening", (x,1.943,side*(w+.006)),(.36,.13,.025),5,.012)
        for k in range(3):
            off=rng.uniform(-.17,.17)
            head=rng.uniform(.034,.12); tail=rng.uniform(.14,.66)
            drift=rng.uniform(-.055,.055)
            def stain(dx,y):
                a=x+off+dx
                return (a,y,side*(width(a)+.012+.004*k))
            p=[stain(-head,1.92),stain(head,1.9),stain(head*.44+drift,1.90-tail*.47),
               stain(drift+.014,1.90-tail),stain(drift-.022,1.92-tail*.76),stain(-head*.66,1.92-tail*.30)]
            panel("Gravity streak below scupper",list(reversed(p)) if side>0 else p,16 if k!=1 else 7)
        # A low segment of abrasion under unusually heavy line/gear traffic.
        if i in (0,2,5):
            for dx in [-.29,-.20,.12]:
                lo=x+dx
                tube("Short chipped horizontal rub",(lo,1.54,side*(width(lo)+.014)),
                     (lo+.18,1.55,side*(width(lo+.18)+.014)),.014,15,5)
    for x in [-11.1,-8.9,-6.8,-1.7,2.4,4.7,8.75,10.06]:
        # A narrow, dark weld bead follows the hull instead of using a tiled grid.
        top=2.10 if x<8 else 1.74
        tube("Welded steel seam",q(x,.72,1.001),q(x+.022,top,1.001),.012,17,5)
    # Patched side plating shows a second coat that differs from sun-faded navy.
    for x,y in [(-8.98,1.13),(-4.33,1.15),(4.30,1.29),(8.11,1.07)]:
        dx=.68 if x<0 else .44
        p=[q(x-dx,y-.23,1.005),q(x+dx,y-.23,1.005),q(x+dx,y+.19,1.005),q(x-dx,y+.19,1.005)]
        panel("Local repair plate",p if side>0 else list(reversed(p)),15)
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
panel("Slightly overhung roof",list(reversed(e)),14)
for s in [-1,1]:
    # The roof paint stops at a metal gutter and downpipe rather than an exposed cube.
    tube("Rain gutter",(.21,6.071,s*2.78),(6.09,6.071,s*2.78),.023,8)
    path("Gutter drain",[(.29,5.98,s*2.79),(.29,5.73,s*2.76),(.25,5.57,s*2.48),
                         (.245,4.06,s*2.66),(.245,2.83,s*2.66)],.025,8)
    box("Grated inspection walkway", (4.39,6.076,s*1.82),(2.62,.048,.52),6,.017)
    for at in [3.27+i*.21 for i in range(11)]:
        box("Non-skid rib",(at,6.107,s*1.82),(.025,.013,.46),17)
# Galvanized canister holds a life raft in a real, bolted cradle.
for x in [3.9,5.10]:
    box("Life raft cradle foot",(x,6.095,-1.43),(.23,.095,.85),6,.024)
    tube("Life raft tie", (x,6.14,-1.95),(x,6.55,-1.95),.038,17)
    tube("Life raft tie", (x,6.14,-.91),(x,6.55,-.91),.038,17)
tube("Evacuation raft canister",(3.61,6.48,-1.43),(5.4,6.48,-1.43),.405,11,14)
for x in [3.9,5.10]:
    tube("Canister straps",(x-.04,6.48,-1.43),(x+.04,6.48,-1.43),.414,17,14)
box("Raised service hatch",(4.96,6.17,.22),(.94,.24,.84),8,.058)
tube("Hatch grip",(4.76,6.31,.45),(5.17,6.31,.45),.039,6)
# Replace the oversized aft roof grille with a compact galvanized vent.
box("Weather ventilation cowl",(.48,6.35,-1.68),(.62,.56,.67),6,.093)
box("Weather ventilation hood",(.42,6.65,-1.68),(.81,.125,.79),8,.045)
for y in [6.22,6.31,6.40,6.49,6.58]:
    box("Ventilation louvers",(.157,y,-1.68),(.034,.037,.5),17,.007)
for s in [-1,1]:
    # Closed deck access panels, inset panel seams, hinge pins, drain holes.
    side=s*2.638
    box("Inspection panel",(5.55,2.66,side),(.77,.74,.032),8,.058)
    box("Inspection panel cover",(5.55,2.66,side+s*.027),(.68,.66,.036),3,.040)
    for h in [2.41,2.88]:
        tube("Inspection panel hinge",(5.20,h-.06,side+s*.056),(5.20,h+.06,side+s*.056),.033,6)
    tube("Latch",(5.75,2.57,side+s*.066),(5.75,2.74,side+s*.066),.025,18)
    for a in [1.71,2.43]:
        tube("Pipe run",(a,1.92,side+s*.02),(a,2.67,side+s*.02),.043,17)
    # Side marker plates stay within the physical Nordvind envelope.
    box("Navigation plate",(5.27,3.54,side),(.57,.24,.032),17,.036)

for low,high in [(-2.31,1.09),(2.22,2.31)]:
    box("Aft bulkhead around working door",(.247,2.865,(low+high)*.5),(.035,2.27,high-low),3,.012)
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
    box("Bolted navigation light foot",(3.15,5.80,s*2.859),(.225,.071,.20),20,.016)
    box("Dark cast housing for navigation light",(3.15,5.855,s*2.908),(.176,.161,.132),19,.033)
    box("Sealed rounded navigation lens",(3.15,5.86,s*2.99),(.10,.12,.08),12 if s>0 else 13,.019)
    box("Shaded navigation hood",(3.15,5.922,s*2.974),(.149,.027,.132),19,.011)
    for x in [3.108,3.151,3.19]:
        box("Glass cover lens rib",(x,5.86,s*3.019),(.007,.090,.010),23,.003)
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
# Foredeck is separate from the crab-working area. Seat each item in a
# welded foundation and link the existing winch area to the bow hawse.
for side in [-1,1]:
    def hawse(x,y,d=0):
        return (x,y,side*(width(x)+d))
    tube("Hawse ring outer collar",hawse(9.26,1.44,.004),hawse(9.26,1.44,.058),.245,6,16)
    tube("Dark hawse throat",hawse(9.26,1.44,.054),hawse(9.26,1.44,.071),.151,5,16)
    # Anchor shaft, crown and visible triangular flukes follow the hull, rather
    # than hanging below an unseen mount.
    a=hawse(9.15,1.50,.071); b=hawse(8.86,.89,.075)
    tube("Bower anchor shank",a,b,.069,6,9)
    tube("Anchor crown",hawse(9.18,.88,.087),hawse(8.54,.87,.084),.078,6,10)
    for k in [-1,1]:
        low=hawse(8.87+k*.31,.88,.086)
        end=hawse(8.87+k*.44,1.13,.105)
        tube("Anchor fluke",low,end,.069,6,8)
        pts=[hawse(8.87+k*.14,1.02,.089),end,hawse(8.87+k*.43,.874,.090)]
        panel("Anchor fluke blade",pts,15)
    for x in [7.6,8.35,9.1]:
        box("Welded forepeak deck reinforcement",(x,1.726,side*1.6),(.07,.032,.58),8)
    box("Watertight chain pipe foundation",(9.39,1.764,side*.73),(.73,.126,.61),6,.046)
    tube("Chain pipe", (9.40,1.81,side*.72),(9.44,2.01,side*.72),.16,6,12)
    tube("Chain pipe mouth", (9.44,2.00,side*.72),(9.44,2.025,side*.72),.12,5,12)
    for i in range(5):
        h=2.025+.021*i
        tube("Anchor chain visible above pipe", (9.43+i*.09,h,side*.71),
             (9.51+i*.09,h,side*.67),.038,17,7)
# Antenna rail bases are fastened to a wide roof flange; a secondary horn and
# reference placard break up the solid cabin face without blocking windows.
box("Horn pair mounting shoe",(5.88,6.11,.78),(.34,.12,.43),8,.026)
for z in [.66,.90]:
    tube("Sound signal horn",(5.80,6.23,z),(6.13,6.27,z),.087,6,12)
    tube("Dark horn throat",(6.12,6.27,z),(6.14,6.27,z),.066,5,12)
for side in [-1,1]:
    tube("Wheelhouse storm grip",(4.98,3.54,side*2.675),(5.5,3.54,side*2.675),.028,6)
    for x in [5.0,5.48]:
        tube("Storm grip mounting foot",(x,3.54,side*2.628),(x,3.54,side*2.683),.036,6)
# Weatherproof deckhouse fittings, all attached to the existing shell. Never
# add anything in the crew doorway, pot rack or crane sweep.
bevel_segments=1
for side in [-1,1]:
    z=side*2.658
    box("Recessed air intake frame",(1.38,2.77,z),(.88,.52,.064),19,.040)
    box("Dark intake well",(1.38,2.77,z+side*.038),(.78,.42,.015),5,.016)
    for i in range(7):
        box("Raised marine intake slat",(1.38,2.595+i*.052,z+side*.058),(.72,.023,.042),6)
    for x in [1.01,1.75]:
        for y in [2.57,2.96]:
            tube("Vented grille captive bolt",(x,y,z+side*.028),(x,y,z+side*.077),.024,20,6)
    # Fitted brackets and a conduit below the window belt.
    path("Insulated hydraulic cable",[(.72,2.12,z),(.72,2.32,z+side*.042),
         (3.98,2.32,z+side*.042),(4.15,2.45,z)],.024,19,8)
    for x in [1.05,2.14,3.37,3.89]:
        box("Cable strap",(x,2.32,z+side*.05),(.05,.098,.050),20)
    # Visible reinforcement at the bow and drainage covers.
    for x in [6.82,7.53,8.24]:
        w=width(x)
        box("Inset deck drain cover",(x,1.74,side*(w-.24)),(.26,.022,.13),19,.016)
        for k in range(4):
            box("Drain grille rib",(x-.085+k*.056,1.758,side*(w-.24)),(.015,.016,.105),20)
    # Engine room vent on roof; keep rail, mast, raft, searchlights clear.
    box("Weatherproof roof intake foundation",(1.55,6.11,side*1.78),(.76,.11,.44),19,.048)
    box("Bevelled engine intake housing",(1.55,6.29,side*1.78),(.64,.31,.38),6,.052)
    for i in range(5):
        box("Roof vent grille",(1.55,6.18+i*.052,side*2.0),(.54,.022,.03),5)
    for x in [1.30,1.80]:
        tube("Roof intake mount screw",(x,6.16,side*1.94),(x,6.19,side*1.94),.023,20,6)
bevel_segments=2

# Name painted across the true transom: Blender's bundled Bfont is baked to triangles.
def lettering(name,location,scale,matrix,mat):
    text=bpy.data.curves.new(name+" metal lettering","FONT")
    text.body=name
    text.size=scale
    text.align_x="CENTER"
    text.align_y="CENTER"
    name=bpy.data.objects.new("Aft registration",text)
    bpy.context.collection.objects.link(name)
    name.location=xyz(location)
    # Blender local X reads across the transom; local Y is game vertical.
    from mathutils import Matrix
    name.rotation_euler=Matrix(matrix).to_euler()
    text.materials.append(mats[mat])
lettering("NORDVIND",(-12.015,1.17,0),.56,((0,0,-1),(-1,0,0),(0,1,0)),11)
# Replace the old tube-glyphs with thin readable, actual typography on port and starboard.
for side in [-1,1]:
    lettering("NORDVIND",(2.75,3.30,side*2.655),.51,((side,0,0),(0,0,-side),(0,1,0)),17)


# Blender performs tessellation and bevel evaluation before compact indexed export.
def export_mesh(out):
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
    with out.open("w") as f:
        f.write("// Generated by Blender; source scripts/art/build-nordvind.py. Millimetre coordinates.\n")
        f.write("export const positions = '"+pack([v for p in coords for v in p],"h")+"';\n")
        f.write("export const skin = [\n")
        for (_,rgb,r,e),ix in zip(materials,skins):
            if ix: f.write("  ["+str(list(rgb))+","+str(r)+","+str(e)+",'"+pack(ix,"H")+"'],\n")
        f.write("];\n")
    print(f"{out}: {len(coords)} Blender vertices, {sum(map(len,skins))//3} triangles, {out.stat().st_size} bytes")


export_mesh(Path("nordvind-blender-data.mjs"))
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

# Icebound's bridge keeps the existing shared footprint and all mount
# coordinates used by the game. Unlike the low Nordvind cabin, its tall
# bridge has a deep visor, a charcoal window belt and winter catwalk.
roof=5.7732
floor=ring(.23,6.65,2.62,.43,1.78)
sill=ring(.38,6.47,2.62,.46,4.30)
head=ring(.64,6.205,2.68,.55,roof-.23)
edge=ring(.37,6.505,2.91,.64,roof)
for i in range(8):
    j=(i+1)%8
    if i!=7:
        panel("Welded wheelhouse lower steel",[floor[i],sill[i],sill[j],floor[j]],3)
    panel("Charcoal glazing belt",[sill[i],head[i],head[j],sill[j]],17)
    panel("Heavy weather-shedding visor",[head[i],edge[i],edge[j],head[j]],8)
panel("Icebound roof slab",list(reversed(edge)),14)
# Aft bulkhead is divided by the existing door opening at z=1.65.
for low,high in [(-2.31,1.095),(2.21,2.31)]:
    box("Aft bulkhead with open door recess",(.245,3.035,(low+high)*.5),(.05,2.52,high-low),3,.012)
box("Aft header",(.291,4.14,1.65),(.14,.41,1.11),3,.020)
for i,count in [(1,4),(3,5),(5,4),(7,4),(0,1),(2,1),(4,1),(6,1)]:
    j=(i+1)%8
    direction=Vector(sill[j])-Vector(sill[i])
    normal=Vector((direction.z,0,-direction.x)).normalized()
    def pp(u,v,depth):
        lo=Vector(sill[i]).lerp(Vector(sill[j]),u)
        hi=Vector(head[i]).lerp(Vector(head[j]),u)
        return tuple(lo.lerp(hi,v)+normal*depth)
    for k in range(count):
        u=(k+.055)/count; w=(k+.945)/count
        pts=[pp(u,.11,.027),pp(u,.85,.027),pp(w,.85,.027),pp(w,.11,.027)]
        panel("Heated marine bridge glass",pts,4)
        path("Glazing weather gasket",pts+[pts[0]],.043,5,7)
        tube("Glazing spray brow",pp(u-.006,.90,.09),pp(w+.006,.90,.09),.033,8)
        tube("Glass heater lead",pp(u+.015,.14,.037),pp(w-.014,.14,.037),.011,18,5)
        if i==3:
            tube("Heavy front windshield wiper",pp((u+w)*.5,.20,.062),pp(w-.017,.60,.061),.018,5)
for side in [-1,1]:
    # Separate lower structure from the glass belt visibly at a distance.
    tube("Wheelhouse stiffening ledge",(.72,4.19,side*2.64),(5.97,4.19,side*2.64),.052,8)
    for x in [1.32,2.11,4.8,5.62]:
        tube("Aperture drip guard",(x-.27,2.79,side*2.657),(x+.27,2.79,side*2.657),.021,8)
        box("Painted steel access inspection plate",(x,2.57,side*2.626),(.48,.38,.034),8,.030)
        for dx in [-.16,.16]:
            tube("Inspection fastener",(x+dx,2.51,side*2.63),(x+dx,2.51,side*2.653),.024,6,6)
    lettering("ICEBOUND",(3.42,3.27,side*2.654),.52,((side,0,0),(0,0,-side),(0,1,0)),17)
    tube("Protected grounding cable",(.75,2.17,side*2.654),(5.5,2.17,side*2.654),.035,17)
    for x in [1.0,2.8,5.3]:
        box("Cable guide bracket",(x,2.17,side*2.666),(.073,.128,.057),6,.01)
def q(x,y,z): return (x,roof+y,z)
# Heated orange utility lockers are low and outboard, clear of the original
# antenna stays (centre roof) and twin exhaust outlets (aft).
for z in [-1.56,1.56]:
    box("Heater locker feet",q(4.46,.08,z),(1.54,.16,.91),6,.035)
    box("Insulated de-icing gear locker",q(4.42,.47,z),(1.52,.72,.92),10,.12)
    box("Moulded heater access panel",q(4.42,.48,z+math.copysign(.48,z)),(1.13,.53,.043),8,.060)
    for x in [4.1,4.76]:
        box("Stainless keeper",q(x,.72,z+math.copysign(.464,z)),(.095,.12,.065),6,.017)
    tube("Orange equipment cabinet guard",q(3.72,.120,z+math.copysign(.53,z)),
         q(5.10,.120,z+math.copysign(.53,z)),.063,17)
    box("Tie-on ramp",q(4.42,.92,z),(.88,.16,.48),17,.04)
    for x in [4.13,4.63]:
        tube("Lid retaining bars",q(x,.97,z-.18),q(x,.97,z+.20),.034,6)
    for x in [2.28,3.54,4.90]:
        tube("Heated catwalk rail posts",q(x,.02,z+math.copysign(.74,z)),
             q(x,.51,z+math.copysign(.74,z)),.034,8)
    tube("Heated catwalk safety rail",q(2.28,.51,z+math.copysign(.74,z)),
         q(4.90,.51,z+math.copysign(.74,z)),.041,8)
    path("De-icing glycol pipe", [q(3.66,.25,z),q(3.43,.25,z),q(3.37,.1,z),q(2.18,.1,z)],.048,18)
    box("Auxiliary light mounting plate",q(5.15,.036,z*.63),(.25,.072,.235),20,.018)
    box("Auxiliary light stalk",q(5.15,.24,z*.63),(.118,.406,.095),19,.022)
    box("Auxiliary lamp body",q(5.16,.5,z*.63),(.31,.211,.292),19,.044)
    box("Auxiliary lamp rubber seal",q(5.308,.50,z*.63),(.052,.185,.266),5,.029)
    box("Auxiliary lamp toughened glass",q(5.333,.50,z*.63),(.034,.151,.22),23,.023)
    for x in [5.06,5.136,5.21]:
        box("Auxiliary lamp cooling fin",q(x,.5,z*.63),(.019,.213,.308),20,.008)
# Low, rounded radome and a guarded, contrasting maintenance hatch at the bow.
tube("Navigation pedestal",q(5.1,.02,0),q(5.1,.73,0),.115,6,12)
tube("Radome mount",q(5.10,.64,0),q(5.10,.78,0),.244,17,14)
bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,radius=1,location=xyz(q(5.10,.98,0)))
radome=bpy.context.object
radome.name="Iceproof satellite radome"
radome.scale=(.245,.245,.31)
radome.data.materials.append(mats[11])
box("Non-skid access to mast",q(3.74,.03,0),(1.80,.051,1.59),14,.032)
for x in [3.05+i*.17 for i in range(9)]:
    box("Catwalk tread",q(x,.062,0),(.026,.015,1.38),6)
export_mesh(Path("icebound-blender-data.mjs"))


def clear_art():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)

def lathe(name, rings, segments, mat):
    verts=[(x,r*math.sin(i*math.tau/segments),r*math.cos(i*math.tau/segments))
           for x,r in rings for i in range(segments)]
    faces=[]
    for j in range(len(rings)-1):
        for i in range(segments):
            n=(i+1)%segments
            faces.append((j*segments+i,(j+1)*segments+i,(j+1)*segments+n,j*segments+n))
    return obj(name,verts,faces,mat)

def disc(name, x, r, segments, mat):
    verts=[(x,0,0)]+[(x,r*math.sin(i*math.tau/segments),r*math.cos(i*math.tau/segments)) for i in range(segments)]
    return obj(name,verts,[(0,1+(i+1)%segments,1+i) for i in range(segments)],mat)

bevel_segments=1
clear_art()
# Full-size adjustable marine spotlight. Local x is outward; original
# photometric centre remains (0.026,0,0) in fixture space.
lathe("Tapered cast searchlight shell",[(-.449,.015),(-.421,.159),(-.370,.231),(-.304,.263),(-.196,.278),(-.134,.292),(-.068,.292)],20,19)
lathe("Machined ring and rubber seal",[(-.090,.295),(-.066,.312),(-.026,.317),(.011,.313),(.040,.290),(.040,.258),(.010,.245)],24,20)
lathe("Radial reflector",[(.012,.246),(-.064,.185),(.022,.137)],24,24)
lathe("Black glass seating gasket",[(.017,.148),(.026,.141),(.026,.118)],24,5)
disc("Positioned focussing lens",.026,.118,20,22)
# Circumferential bolt heads, backing heat-dissipation fins and axle caps.
for i in range(8):
    a=math.tau*i/8;y=.278*math.sin(a);z=.278*math.cos(a)
    tube("Retaining screw",(.030,y,z),(.050,y,z),.018,20,6)
for i in range(3):
    x=-.349+i*.057;r=.257+i*.012
    lathe("Casting cooling ribs",[(x,r-.027),(x+.012,r+.011),(x+.035,r+.011),(x+.045,r-.026)],20,19)
for z in [-1,1]:
    box("Yoke upright",(-.233,-.195,z*.342),(.116,.397,.072),19,.027)
    box("Welded yoke gusset",(-.212,-.391,z*.265),(.15,.077,.21),20,.023)
    tube("Tilt axle hardware",(-.227,-.02,z*.267),(-.227,-.02,z*.397),.074,20,12)
    tube("Locking axle nut",(-.227,-.02,z*.389),(-.227,-.02,z*.422),.045,19,6)
box("Searchlight foot",(-.212,-.43,0),(.368,.089,.415),19,.026)
for x in [-.335,-.10]:
    for z in [-.152,.152]:
        tube("Foot mounting bolt",(x,-.398,z),(x,-.372,z),.023,20,6)
path("Sealed power cable",[(-.417,-.095,-.08),(-.456,-.143,-.09),(-.441,-.282,-.106),(-.364,-.396,-.135)],.019,5)
export_mesh(Path("vessel-searchlight-data.mjs"))

clear_art()
# Rectangular weatherproof LED work lamp. The fixture sits over the original
# attachment brace; the lens faces the old light direction and centres at .116.
box("Deep finned marine light housing",(-.075,0,0),(.26,.382,.540),19,.063)
box("Angled mounting saddle",(-.142,-.164,0),(.145,.118,.433),20,.030)
for y in [-.123,-.061,0,.061,.123]:
    box("Cast heat-sink ribs",(-.205,y,0),(.038,.027,.478),19,.013)
box("Optical gasket frame",(.060,0,0),(.098,.373,.558),5,.048)
# Open bevel/frame, leaving the radiator and real lamp strips visible.
for z in [-.246,.246]:
    box("Stainless front frame",(.121,0,z),(.065,.334,.057),20,.019)
for y in [-.148,.148]:
    box("Stainless front frame",(.124,y,0),(.064,.061,.503),20,.019)
for y in [-.103,.103]:
    for z in [-.217,.217]:
        tube("Recess bolt",(.143,y,z),(.164,y,z),.018,20,6)
box("Moulded reflector tray",(.103,0,0),(.020,.255,.442),24,.032)
for z in [-.150,0,.150]:
    box("Ribbed LED strip ceramic",(.114,0,z),(.016,.229,.102),23,.019)
    strip=[(.116,0,z),(.116,-.074,z-.041),(.116,-.074,z+.041),(.116,.074,z+.041),(.116,.074,z-.041)]
    obj("Emitting lens strip",strip,[(0,2,1),(0,3,2),(0,4,3),(0,1,4)],21)
    for y in [-.056,-.004,.048]:
        box("Prismatic lens bevel",(.127,y,z),(.009,.011,.094),24,.004)
for z in [-.238,.238]:
    tube("Adjustment pin",(-.09,-.10,z),(-.09,-.10,z*1.22),.043,20,9)
path("Waterproof gland cable",[(-.235,.006,-.119),(-.258,-.020,-.134),(-.255,-.071,-.147),(-.183,-.192,-.168)],.014,5)
export_mesh(Path("vessel-worklight-data.mjs"))

clear_art()
# Welded service module for the classic and specialized hulls. Boat code
# scales and places it inside the real wheelhouse roof outline.
box("Welded equipment mounting shoe",(0,.029,0),(.93,.058,.50),19,.017)
box("Marine electrical service chest",(0,.183,0),(.796,.297,.411),15,.060)
box("Salt-tight removable cover",(0,.331,0),(.829,.041,.44),20,.020)
box("Raised warning plate",(.071,.353,0),(.274,.012,.118),25,.004)
for x in [-.30,.30]:
    box("Two-point closure clasp",(x,.282,.213),(.063,.141,.032),20,.009)
for x in [-.31,.31]:
    for z in [-.153,.153]:
        tube("Cover captive screws",(x,.345,z),(x,.369,z),.020,20,6)
for x in [-.25,.25]:
    tube("Sealed below-deck supply cable",(x,.078,-.196),(x,.032,-.265),.023,5)
export_mesh(Path("vessel-service-data.mjs"))

clear_art()
# An outboard cast doubler plate and rubbing insert. Local z=0 is the
# true topside skin; the narrow offset is non-physical and purely visual.
box("Welded doubler edging",(0,0,.002),(.64,.191,.025),19,.019)
box("Sacrificial abrasion plate",(0,0,.019),(.516,.130,.026),20,.011)
for x in [-.222,.222]:
    tube("Flush bolt",(x,0,.023),(x,0,.043),.025,19,6)
box("Inset dark wear strip",(0,-.013,.032),(.34,.051,.014),5,.008)
export_mesh(Path("vessel-sideplate-data.mjs"))
