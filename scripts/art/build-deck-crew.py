"""Generate a low-poly commercial fishing crew in Blender 4.5.
Run at repo root: blender -b --python scripts/art/build-deck-crew.py
Body parts use the game's existing hand, elbow, knee and shoe pivots.
"""
import base64
import json
import math
import struct
from pathlib import Path
import bpy
import bmesh

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
parts={k:[] for k in ("torso","head0","head1","head2","arm","forearm","thigh","shin")}
material_names=["Oilskin shell","Weathered oilskin","Bib trousers","Rubber","Reflective tape","Skin","Warm skin","Facial darks","Headwear","Reflective light","Seams","Woven nylon webbing","Buckle and fastening hardware"]
palette=[(.71,.34,.085),(.53,.235,.06),(.29,.25,.135),(.111,.139,.118),(.73,.76,.53),(.67,.46,.34),(.57,.35,.27),(.123,.09,.062),(.74,.59,.22),(.64,.64,.59),(.26,.205,.135),(.15,.16,.13),(.33,.31,.26)]
materials=[]
for k,rgb in zip(material_names,palette):
    m=bpy.data.materials.new(k);m.diffuse_color=(*rgb,1);materials.append(m)

def Loft(part,name,rings,material,steps=12,fold=0,drape=0):
    # Game coordinates: +x forward, +y up, +z right.
    verts=[]
    for j,(y,x,z,rx,rz) in enumerate(rings):
        for i in range(steps):
            a=math.tau*i/steps
            r=1+fold*(.61*math.cos(3*a+j*2.00)+.39*math.sin(5*a-j*.84))
            bend=math.sin(1.7*a+j*.69)*drape if 0<j<len(rings)-1 else 0
            verts.append((x+rx*r*math.cos(a),-(z+rz*r*math.sin(a)),y+bend))
    faces=[tuple(range(steps)),tuple(range(len(verts)-1,len(verts)-steps-1,-1))]
    for j in range(len(rings)-1):
        for i in range(steps):
            a=j*steps+i;b=j*steps+(i+1)%steps
            faces.append((b,a,a+steps,b+steps))
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    bm=bmesh.new();bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bmesh.ops.triangulate(bm,faces=list(bm.faces))
    bm.to_mesh(mesh);bm.free()
    for poly in mesh.polygons:poly.use_smooth=True
    o=bpy.data.objects.new(part+" / "+name,mesh);bpy.context.collection.objects.link(o)
    o.data.materials.append(materials[material]);parts[part].append((mesh,material))
    return o

def oval(part,name,pos,scale,mat,steps=10):
    x,y,z=pos;rx,ry,rz=scale
    rings=[]
    rings_count=5 if max(scale)<.070 else 6
    for j in range(1,rings_count+1):
        a=j*math.pi/(rings_count+1)
        rings.append((y-ry*math.cos(a),x,z,rx*math.sin(a),rz*math.sin(a)))
    Loft(part,name,rings,mat,steps)

def strip(part,name,x,y,z,half_w,half_h,material,steps=8):
    Loft(part,name,[(y-half_h,x,z,.012,half_w),(y+half_h,x,z,.013,half_w)],material,steps)

# Fitted weatherproof parka over split waterproof bib, with shaped shoulder caps.
parka=Loft("torso","Oilskin parka with waist and shoulder taper",[(.77,.013,0,.142,.248),(.84,.018,0,.175,.260),(.94,.016,0,.153,.232),(1.004,.020,0,.160,.232),(1.039,.021,0,.175,.237),(1.076,.016,0,.162,.235),(1.117,.012,0,.176,.241),(1.17,.013,0,.170,.250),(1.27,-.002,0,.178,.277),(1.34,-.009,0,.153,.287),(1.42,-.017,0,.103,.188),(1.469,.005,0,.091,.102)],0,14,.074,.010)
Loft("torso","High bib waistband",[(.735,-.017,0,.141,.227),(.82,-.008,0,.163,.248),(.873,-.01,0,.158,.230)],2,14,.034)
Loft("torso","Raised storm collar",[(1.36,-.007,0,.104,.116),(1.457,-.012,0,.106,.114),(1.484,.025,0,.088,.101)],1,14)
Loft("torso","Weatherproof zipper flap",[(.852,.177,0,.009,.018),(.950,.169,0,.009,.018),(1.054,.182,0,.009,.018),(1.174,.187,0,.009,.018),(1.277,.174,0,.009,.018),(1.366,.143,0,.009,.020)],10,8)
strip("torso","Zipper pull",.148,1.351,0,.006,.019,9)
# Crushed storm hood, a continuous panel rather than two shoulder spheres.
Loft("torso","Folded storm hood",[(1.263,-.128,0,.031,.087),(1.296,-.145,0,.040,.144),
 (1.349,-.160,0,.038,.151),(1.391,-.139,0,.032,.124),(1.428,-.110,0,.029,.079)],1,14,.095,.006)
# Project the webbing to the jacket itself rather than guessing its depth.
# Tracing Blender's true surface keeps the straps flush across the drape.
def jacket_x(y,z,face):
    hit,point,_,_=parka.ray_cast((face*.3,-z,y),(-face,0,0))
    return point.x if hit else face*.115
for sign in [-1,1]:
    for face in [-1,1]:
        verts=[]
        for i in range(13):
            y=.91+i*.039
            z=sign*(.103+.042*(i/12)**1.25)
            for edge in [-.015,.015]:
                dz=z+edge
                verts.append((jacket_x(y,dz,face)+face*.007,-dz,y))
        faces=[(2*i,2*i+1,2*i+2) for i in range(12)]+[(2*i+1,2*i+3,2*i+2) for i in range(12)]
        mesh=bpy.data.meshes.new("Flush shoulder webbing")
        mesh.from_pydata(verts,[],faces if face<0 else [t[::-1] for t in faces])
        mesh.update()
        for polygon in mesh.polygons:polygon.use_smooth=True
        parts["torso"].append((mesh,11))
        y,z=1.15,sign*.122
        x=jacket_x(y,z,face)
        strip("torso","Stitched tightening buckle",x+face*.003,y,z,.022,.013,12,4)
        strip("torso","Buckle webbing through slot",x+face*.008,y,z,.016,.005,11,4)
for side in [-1,1]:
    strip("torso","Stitched fabric chest patch",.150,1.235,side*.114,.049,.015,4)
    strip("torso","Welded slanted pocket flap",.149,1.006,side*.128,.058,.013,1)
    strip("torso","Reflecting rear shoulder marker",-.169,1.235,side*.14,.060,.019,4)

# Face parts are tiny at play distance, but the distinct physical silhouettes
# remain visible. Younger skipper with a cap, bearded deckhand in a watch cap,
# and broad-featured rigger in a proper helmet.
for role in range(3):
    key=f"head{role}"
    scale=(.96,1.04,1.075)[role]
    jaw=(.94,1.03,1.12)[role]
    face=(0,.005,-.004)[role]
    Loft(key,"Neck",[(1.395,.018,0,.056,.063),(1.523,.016,0,.056,.063)],5,12)
    Loft(key,"Angular jaw, cheeks, brow and temples",[
        (1.472,.036+face,0,.045,.045*jaw),(1.489,.022+face,0,.073,.060*jaw),
        (1.515,.025+face,0,.082,.070*jaw),(1.536,.020+face,0,.084,.076*scale),(1.553,.021+face,0,.087,.081*scale),
        (1.569,.015+face,0,.087,.086*scale),(1.590,.010+face,0,.080,.084*scale),(1.601,.010+face,0,.081,.084*scale),
        (1.623,.001+face,0,.092,.084*scale),(1.651,-.005,0,.087,.082*scale),
        (1.681,-.009,0,.081,.078*scale),(1.714,-.013,0,.047,.040)],5,20)
    # The nose is angular and attached to the forehead, not a dot on the face.
    Loft(key,"Nasal bridge and tip",[(1.556,.096+face,0,.014,.021*scale),(1.565,.109+face,0,.017,.021*scale),
        (1.585,.100+face,0,.018,.014*scale),(1.61,.086+face,0,.013,.012)],5,10)
    oval(key,"Lips",(.103+face,1.525,0),(.004,.003,.020*scale),6,8)
    for side in [-1,1]:
        oval(key,"Ear",(-.001,1.568,side*.081*scale),(.019,.024,.010),6,8)
        oval(key,"Shadow in recessed eye socket",(.085+face,1.601,side*.033*scale),(.007,.0030,.012),7,8)
        oval(key,"Subtle orbital ridge",(.086+face,1.617,side*.034*scale),(.011,.005,.021),5,8)
    if role==1:
        Loft(key,"Trimmed beard across chin and jaw",[(1.478,.036,0,.054,.050),(1.500,.030,0,.080,.067),(1.526,.039,0,.073,.070)],7,14,.04)
        Loft(key,"Rib-knit wool beanie",[(1.634,-.006,0,.099,.098),(1.653,-.007,0,.101,.099),
            (1.668,-.008,0,.102,.101),(1.724,-.017,0,.095,.087),(1.773,-.025,0,.071,.064),
            (1.801,-.029,0,.036,.035),(1.804,-.029,0,.016,.018)],8,20,.022)
        Loft(key,"Rolled knit hem",[(1.642,-.007,0,.104,.104),(1.667,-.008,0,.105,.104),(1.675,-.008,0,.097,.100)],1,20,.027)
    elif role==0:
        Loft(key,"Weathered six-panel work cap",[(1.645,.002,0,.099,.092),(1.670,-.005,0,.101,.093),
            (1.713,-.015,0,.085,.081),(1.753,-.022,0,.058,.059),(1.767,-.024,0,.021,.021)],8,18)
        Loft(key,"Curved peak",[(1.638,.092,0,.082,.079),(1.640,.091,0,.084,.080),(1.645,.080,0,.080,.082)],8,16)
    else:
        Loft(key,"Marine impact helmet",[(1.642,.006,0,.113,.108),(1.664,.006,0,.121,.11),
            (1.681,-.014,0,.109,.107),(1.720,-.018,0,.097,.101),(1.753,-.023,0,.077,.081),
            (1.779,-.028,0,.043,.045),(1.784,-.028,0,.021,.023)],8,18)
        oval(key,"Molded front rim",(.099,1.65,0),(.083,.012,.096),8,12)

# Every limb overlaps the articulated joint a few centimeters.
Loft("arm","Creased upper sleeve",[(.092,-.008,0,.048,.052),(.064,-.008,0,.085,.088),(.01,.001,0,.085,.090),(-.049,.008,0,.079,.084),(-.096,.004,0,.084,.085),(-.135,-.004,0,.078,.080),(-.185,-.009,0,.078,.078),(-.230,.004,0,.068,.071),(-.252,.008,0,.074,.074),(-.280,.009,0,.069,.069),(-.318,.013,0,.063,.065),(-.346,.017,0,.062,.060)],0,16,.075,.009)
Loft("arm","Upper sleeve stitched fabric band",[(-.139,-.004,0,.081,.083),(-.158,-.006,0,.081,.083)],4,14,.047,.005)
Loft("forearm","Tapered lower sleeve",[(.042,.011,0,.064,.067),(-.005,.003,0,.075,.075),(-.066,.002,0,.072,.074),(-.098,.004,0,.077,.077),(-.139,.008,0,.061,.064),(-.163,.012,0,.067,.067),(-.197,.008,0,.063,.064),(-.223,.008,0,.053,.056),(-.238,.008,0,.052,.054)],0,14,.086,.010)
Loft("forearm","Sealed workwear cuff",[(-.208,.007,0,.058,.060),(-.263,.007,0,.050,.053)],1,12)
Loft("forearm","Glove palm and grouped fingers",[(-.229,.011,0,.036,.047),(-.265,.019,0,.044,.055),(-.305,.026,0,.047,.049),(-.346,.035,0,.036,.042),(-.360,.039,0,.022,.031)],3,12)
oval("forearm","Glove thumb",(.063,-.305,0),(.021,.035,.021),3,8)
Loft("thigh","Shaped bib-overall leg",[(.120,0,0,.116,.115),(.055,-.005,0,.122,.115),(-.036,.005,0,.108,.107),(-.082,.006,0,.114,.111),(-.14,.010,0,.097,.101),(-.166,.012,0,.101,.103),(-.206,.013,0,.093,.092),(-.247,.018,0,.095,.098),(-.284,.013,0,.084,.087),(-.318,.010,0,.091,.092),(-.375,.007,0,.076,.078)],2,14,.083,.012)
Loft("shin","Reinforced knee into gaiter",[(.035,.007,0,.087,.081),(-.037,.014,0,.090,.085),(-.093,.012,0,.084,.082),(-.124,.010,0,.089,.087),(-.152,.008,0,.073,.078),(-.192,.001,0,.077,.078),(-.231,.002,0,.067,.071),(-.264,.007,0,.074,.074),(-.311,.005,0,.067,.069)],2,14,.085,.010)
Loft("shin","Knee reinforcement of same bib fabric",[(.018,.058,0,.027,.063),(-.043,.067,0,.029,.065),(-.111,.061,0,.023,.052)],10,10)
Loft("shin","Molded nonslip boot", [(-.236,-.007,0,.069,.074),(-.308,-.002,0,.077,.083),(-.350,.037,0,.128,.081),(-.401,.048,0,.138,.086)],3,14)
Loft("shin","Thick boot sole", [(-.397,.050,0,.139,.088),(-.418,.049,0,.137,.089),(-.430,.047,0,.130,.085)],10,14)

pack={}
for part,source in parts.items():
    data=bytearray()
    for mesh,mat in source:
        for tri in mesh.polygons:
            for index in tri.vertices:
                v=mesh.vertices[index]
                p=(v.co.x,v.co.z,-v.co.y)
                n=(v.normal.x,v.normal.z,-v.normal.y)
                data.extend(struct.pack("<hhhbbbB",*[round(x*16000) for x in p],*[round(x*127) for x in n],mat))
    pack[part]=base64.b64encode(data).decode()
Path("deck-crew-data.mjs").write_text("// Blender-generated by scripts/art/build-deck-crew.py. Each vertex is 10 bytes.\nexport const deckCrewData="+json.dumps(pack,separators=(",",":"))+";\n")
