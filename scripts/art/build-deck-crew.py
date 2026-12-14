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
parts={k:[] for k in ("torso","head","arm","forearm","thigh","shin")}
material_names=["Oilskin shell","Weathered oilskin","Bib trousers","Rubber","Reflective tape","Skin","Warm skin","Facial darks","Headwear","Reflective light","Seams"]
palette=[(.71,.34,.085),(.53,.235,.06),(.29,.25,.135),(.111,.139,.118),(.73,.76,.53),(.67,.46,.34),(.57,.35,.27),(.123,.09,.062),(.74,.59,.22),(.64,.64,.59),(.26,.205,.135)]
materials=[]
for k,rgb in zip(material_names,palette):
    m=bpy.data.materials.new(k);m.diffuse_color=(*rgb,1);materials.append(m)

def Loft(part,name,rings,material,steps=12,fold=0):
    # Game coordinates: +x forward, +y up, +z right.
    verts=[]
    for j,(y,x,z,rx,rz) in enumerate(rings):
        for i in range(steps):
            a=math.tau*i/steps
            r=1+fold*(.61*math.cos(3*a+j*2.00)+.39*math.sin(5*a-j*.84))
            verts.append((x+rx*r*math.cos(a),-(z+rz*r*math.sin(a)),y))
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

def oval(part,name,pos,scale,mat,steps=10):
    x,y,z=pos;rx,ry,rz=scale
    rings=[]
    for j in range(1,7):
        a=j*math.pi/7
        rings.append((y-ry*math.cos(a),x,z,rx*math.sin(a),rz*math.sin(a)))
    Loft(part,name,rings,mat,steps)

def strip(part,name,x,y,z,half_w,half_h,material):
    Loft(part,name,[(y-half_h,x,z,.012,half_w),(y+half_h,x,z,.013,half_w)],material,8)

# Fitted weatherproof parka over split waterproof bib, with shaped shoulder caps.
Loft("torso","Oilskin parka with waist and shoulder taper",[(.77,.013,0,.142,.248),(.84,.018,0,.175,.260),(.94,.014,0,.171,.245),(1.04,.028,0,.183,.235),(1.17,.012,0,.192,.250),(1.27,-.002,0,.183,.278),(1.34,-.009,0,.143,.274),(1.42,-.017,0,.103,.188),(1.469,.005,0,.091,.102)],0,16,.028)
Loft("torso","High bib waistband",[(.735,-.017,0,.141,.227),(.82,-.008,0,.163,.248),(.873,-.01,0,.158,.230)],2,14,.034)
Loft("torso","Raised storm collar",[(1.36,-.007,0,.104,.116),(1.457,-.012,0,.106,.114),(1.484,.025,0,.088,.101)],1,14)
strip("torso","Center weatherproof zip",.182,1.085,0,.012,.22,10)
for side in [-1,1]:
    strip("torso","Reflective chest identification",.174,1.235,side*.125,.059,.022,4)
    strip("torso","Pocket flap",.161,1.004,side*.13,.066,.028,1)
    oval("torso","Storm hood folded across the shoulder blades",(-.124,1.338,side*.105),(.081,.095,.102),1)
    strip("torso","Reflecting rear shoulder marker",-.169,1.235,side*.14,.060,.019,4)

# Sculpted jaw, muzzle and ear landmarks under a low marine hard hat.
Loft("head","Neck",[(1.395,.018,0,.055,.064),(1.523,.016,0,.056,.064)],5,12)
Loft("head","Face with jaw, cheek and temples",[(1.48,.040,0,.048,.050),(1.506,.032,0,.076,.064),(1.551,.022,0,.097,.083),(1.591,.008,0,.094,.084),(1.642,-.001,0,.093,.083),(1.68,-.009,0,.084,.079),(1.716,-.009,0,.047,.046)],5,16)
oval("head","Nose with natural bridge",(.101,1.572,0),(.027,.030,.023),5,8)
oval("head","Lips",(.108,1.535,0),(.006,.006,.027),6,8)
for side in [-1,1]:
    oval("head","Ear",(-.002,1.574,side*.083),(.021,.026,.014),6,8)
    oval("head","Eye in shadow",(.091,1.613,side*.040),(.012,.006,.018),7,8)
    oval("head","Brow",(.091,1.626,side*.041),(.012,.005,.022),7,8)
    oval("head","Headwear strap",(.017,1.556,side*.077),(.013,.054,.007),3,8)
Loft("head","Low rounded hard hat shell",[(1.643,.014,0,.118,.100),(1.658,.014,0,.125,.105),(1.680,-.010,0,.108,.103),(1.720,-.020,0,.100,.099),(1.753,-.025,0,.077,.081),(1.779,-.028,0,.043,.045),(1.784,-.028,0,.021,.023)],8,16,.015)
oval("head","Front rim",(.101,1.65,0),(.092,.014,.099),8)

# Every limb overlaps the articulated joint a few centimeters.
Loft("arm","Creased upper sleeve",[(.060,-.002,0,.077,.080),(.013,.001,0,.100,.098),(-.082,.008,0,.092,.090),(-.165,-.005,0,.083,.086),(-.24,.006,0,.073,.075),(-.334,.012,0,.067,.067)],0,12,.052)
Loft("arm","Upper sleeve reflective band",[(-.074,.008,0,.095,.092),(-.111,.007,0,.092,.092)],4,12)
Loft("forearm","Tapered lower sleeve",[(.042,.011,0,.064,.067),(-.005,.003,0,.075,.075),(-.088,.002,0,.075,.072),(-.164,.012,0,.060,.064),(-.238,.008,0,.052,.054)],0,12,.054)
Loft("forearm","Sealed workwear cuff",[(-.208,.007,0,.058,.060),(-.263,.007,0,.050,.053)],1,12)
Loft("forearm","Glove palm and grouped fingers",[(-.229,.011,0,.036,.047),(-.265,.019,0,.044,.055),(-.305,.026,0,.047,.049),(-.346,.035,0,.036,.042),(-.360,.039,0,.022,.031)],3,12)
oval("forearm","Glove thumb",(.063,-.305,0),(.021,.035,.021),3,8)
Loft("thigh","Shaped bib-overall leg",[(.120,0,0,.116,.115),(.055,-.005,0,.122,.115),(-.078,.005,0,.111,.109),(-.166,.012,0,.097,.099),(-.269,.012,0,.089,.092),(-.375,.007,0,.076,.078)],2,12,.04)
Loft("shin","Reinforced knee into gaiter",[(.035,.007,0,.087,.081),(-.045,.011,0,.091,.085),(-.127,.010,0,.078,.079),(-.234,.002,0,.073,.074),(-.311,.005,0,.067,.069)],2,12,.059)
Loft("shin","Knee panel",[(.018,.061,0,.029,.065),(-.043,.071,0,.030,.068),(-.111,.070,0,.022,.055)],1,10)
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
