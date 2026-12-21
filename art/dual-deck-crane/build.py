"""Original, fictional Dual Deck Crane for Dangerous Waters. Run in Blender 4.5.
Build normalized game pieces and an editable two-arm portfolio scene.
"""
import base64
import math
from pathlib import Path
import struct
import sys
import bpy
from mathutils import Matrix, Vector

out=Path(sys.argv[sys.argv.index('--')+1]).expanduser().resolve()
out.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
for col in list(bpy.data.collections):bpy.data.collections.remove(col)
materials={}
parts={}
def collection(name,parent=None):
    c=bpy.data.collections.new(name)
    (parent or bpy.context.scene.collection).children.link(c)
    return c
source=collection('01 • EDITABLE GAME PARTS (local pivots)')
presentation=collection('02 • Posed two-arm deck demonstration')
lights=collection('03 • Presentation camera and light (not exported)')

def pigment(name,code,rough=.58,emit=0,metal=.35):
    rgba=tuple(int(code[i:i+2],16)/255 for i in [0,2,4])
    m=bpy.data.materials.new(name);m.diffuse_color=(*rgba,1);m.use_nodes=True
    node=m.node_tree.nodes.get('Principled BSDF')
    node.inputs['Base Color'].default_value=(*rgba,1)
    node.inputs['Metallic'].default_value=metal
    node.inputs['Roughness'].default_value=rough
    node.inputs['Emission Color'].default_value=(*rgba,1)
    node.inputs['Emission Strength'].default_value=emit*.55
    materials[name]=(m,(*rgba,rough,emit))
    return m
bronze=pigment('Upper | rescue orange enamel','ca571e',.56)
bronz2=pigment('Upper | sun-worn ochre armor','b76c2b',.64)
bronz3=pigment('Upper | safety yellow','d7ac52',.54)
teal=pigment('Lower | offshore petroleum teal','306864',.57)
teal2=pigment('Lower | pale gray-green armor','487d77',.65)
signal=pigment('Lower | high visibility salt white','d5d9c8',.52)
navy=pigment('Base | cold marine steel blue','344954',.66)
gun=pigment('Graphite steel','293437',.66)
black=pigment('Rubber hoses and primary seals','172324',.82,metal=.03)
steel=pigment('Stainless pins and fasteners','a2afaa',.32,metal=.78)
plating=pigment('Galvanized strip','6a7c7d',.48)
gold=pigment('Amber mode lamp','ffbb58',.31,1.3,metal=.09)
blue=pigment('Teal mode lamp','97d9c8',.31,1.12,metal=.09)
salt=pigment('Oxidized weld and primer','765242',.86)
deck=pigment('Presentation deck only','4d5c62',.79)
def bp(v):
    x,y,z=v
    return (x,-z,y)
def gp(v):
    x,y,z=v
    return (x,z,-y)
BM=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
def node(name,verts,faces,col,mat,bevel=0):
    data=bpy.data.meshes.new(name)
    data.from_pydata([bp(v) for v in verts],[],faces);data.update()
    o=bpy.data.objects.new(name,data);col.objects.link(o);data.materials.append(mat)
    if bevel:
        b=o.modifiers.new('Painted edge radius','BEVEL');b.width=bevel;b.segments=2
    return o
def box(col,name,v,d,mat,bevel=0):
    x,y,z=v; w,h,t=(n/2 for n in d)
    pts=[(x+i*w,y+j*h,z+k*t) for i,j,k in [(-1,-1,-1),(1,-1,-1),(1,-1,1),(-1,-1,1),(-1,1,-1),(1,1,-1),(1,1,1),(-1,1,1)]]
    return node(name,pts,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(3,2,6,7),(0,3,7,4),(1,5,6,2)],col,mat,bevel)
def tube(col,name,a,b,r,mat,sides=12,r2=None,inner=0):
    a=Vector(a); delta=Vector(b)-a; v=delta.normalized()
    u=v.cross(Vector((0,1,0))) if abs(v.y)<.98 else v.cross(Vector((0,0,1)))
    u.normalize(); n=v.cross(u).normalized()
    if r2 is None:r2=r
    sizes=[(0,r),(1,r2)]+([(0,inner),(1,inner)] if inner else [])
    verts=[a+delta*t+rad*(math.cos(k*math.tau/sides)*u+math.sin(k*math.tau/sides)*n) for t,rad in sizes for k in range(sides)]
    faces=[]
    if not inner:faces.extend([tuple(range(sides-1,-1,-1)),tuple(range(sides,sides*2))])
    for i in range(sides):
        j=(i+1)%sides
        faces.append((i,j,j+sides,i+sides))
        if inner:faces.extend([(i+sides*2,i+sides*3,j+sides*3,j+sides*2),(i,i+sides*2,j+sides*2,j),(i+sides,j+sides,j+sides*3,i+sides*3)])
    return node(name,verts,faces,col,mat)
def profile(col,name,controls,mat,bevel=0):
    # Beam with individually shaped X stations and chamfered section corners.
    rings=[]
    for x,cy,hy,hz in controls:
        c=min(.048,hy*.34,hz*.34)
        rings.append([(x,cy+y,z) for y,z in [(-hy+c,-hz),(-hy,-hz+c),(-hy,hz-c),(-hy+c,hz),(hy-c,hz),(hy,hz-c),(hy,-hz+c),(hy-c,-hz)]])
    verts=[v for ring in rings for v in ring];n=len(rings)
    faces=[tuple(range(8)),tuple(range(8*(n-1)+7,8*(n-1)-1,-1))]
    for i in range(n-1):
        for j in range(8):
            k=(j+1)%8
            faces.append((i*8+j,(i+1)*8+j,(i+1)*8+k,i*8+k))
    return node(name,verts,faces,col,mat,bevel)
def words(col,name,text,p,size,mat,side=1):
    f=bpy.data.curves.new(name,'FONT');f.body=text;f.align_x='CENTER';f.align_y='CENTER';f.size=size;f.resolution_u=3;f.extrude=.0032
    o=bpy.data.objects.new(name,f);o.location=bp(p);col.objects.link(o);f.materials.append(mat)
    o.rotation_euler=(math.pi/2,0,0 if side>0 else math.pi)
    return o
def named(label,key):
    c=collection(label,source);parts[key]=c
    return c

base=named('Mast | welded pedestal, deck height 0 → lower turntable 1','pedestal')
tube(base,'Wide wafer deck mounting pad',(0,.008,0),(0,.065,0),.57,gun,14)
tube(base,'Beveled pedestal foot casting',(0,.065,0),(0,.145,0),.53,navy,14,.432)
tube(base,'Tapered central tower neck',(0,.09,0),(0,.83,0),.393,navy,12,.286)
tube(base,'Upper silver collar ring',(0,.79,0),(0,.85,0),.32,plating,14)
tube(base,'Turntable guard shroud',(0,.86,0),(0,.979,0),.321,gun,16)
for i in range(10):
    a=i*math.tau/10;x=.492*math.cos(a);z=.492*math.sin(a)
    tube(base,'Foot bolt and washer',(x,.063,z),(x,.103,z),.045,steel,6)
for i in range(4):
    a=math.tau*i/4+math.pi*.25;rx,rz=math.cos(a),math.sin(a)
    ps=[(.34,.08,-.096),(.53,.08,-.096),(.331,.53,-.075),(.34,.08,.096),(.53,.08,.096),(.331,.53,.075)]
    node('Welded deck corner gusset',[((d*rx-side*rz),y,(d*rz+side*rx)) for d,y,side in ps],
      [(0,2,1),(3,4,5),(0,1,4,3),(1,2,5,4),(0,3,5,2)],base,navy,.006)
for z in [-.334,.334]:
    box(base,'Mast removable access cover',(-.02,.52,z),(.32,.33,.083),gun,.021)
    for i in range(5):box(base,'Drain-protected vent',(-.02,.415+i*.052,z*1.12),(.20,.015,.020),plating,.003)
    for x in [-.134,.094]:
        for y in [.38,.67]:tube(base,'Welded cap screw',(x,y,z),(x,y,z*1.16),.017,steel,6)
words(base,'Dual crane base enamel badge','TWIN STAGE',(0,.72,.315),.064,signal)
spacer=named('Mast | isolated upper collar, lower 0 → upper 1','spacer')
tube(spacer,'Independent axial support',(0,0,0),(0,1,0),.199,navy,12)
for y in [0,.82,.955]:
    tube(spacer,'Bearing separator collar',(0,max(0,y-.025),0),(0,min(1,y+.036),0),.28,gun,16)
    tube(spacer,'Color coded bearing reference',(0,max(0,y-.011),0),(0,min(1,y+.009),0),.287,plating,16)
for i in range(4):
    a=i*math.pi/2+.24;x=.178*math.cos(a);z=.178*math.sin(a)
    tube(spacer,'Isolated spacer protection rib',(x,.28,z),(x,.793,z),.048,navy,6)
for side in [-1,1]:
    box(spacer,'Upper collar control housing',(.045,.72,side*.226),(.177,.19,.075),gun,.012)
    box(spacer,'Upper mode lamp lens',(.044,.749,side*.27),(.082,.036,.018),gold,.004)

# Two color-coded families share normalized piece conventions but not the same silhouette.
for role,main,accent,mark,lamp in [('lower',teal,teal2,signal,blue),('upper',bronze,bronz2,bronz3,gold)]:
    upper=role=='upper'
    col=named(role+' | 01 turntable',role+'.swivel')
    tube(col,'Slew drive face',(0,-.214,0),(0,-.152,0),.335,gun,18)
    tube(col,'Independent slewing ring',(0,-.152,0),(0,-.094,0),.315,plating,18)
    tube(col,'Ribbed rotating drive housing',(0,-.094,0),(0,-.029,0),.326,main,18)
    for j in range(12):
        a=math.tau*j/12;x=math.cos(a)*.292;z=math.sin(a)*.292
        tube(col,'Slew ring fastener',(x,-.056,z),(x,-.015,z),.027,steel,6)
    box(col,'Yaw motor casting',(-.255,-.068,0),(.333,.23,.47),main,.026)
    for s in [-1,1]:
        box(col,'Separate motor-side bracket',(-.078,.017,s*.21),(.31,.30,.087),accent,.018)
        box(col,'Grease protection cover',(-.28,-.022,s*.250),(.195,.133,.035),gun,.012)
        box(col,'Active arm mode lamp housing',(-.357,.049,s*.27),(.120,.079,.065),gun,.008)
        box(col,'Active arm prismatic lens',(-.357,.052,s*.307),(.078,.039,.017),lamp,.004)
    col=named(role+' | 02 pivot pin',role+'.hinge')
    tube(col,'Main through-hardened joint pin',(0,0,-.265),(0,0,.265),.124,gun,14)
    for s in (-1,1):
        tube(col,'Painted ear annulus',(0,0,s*.207),(0,0,s*.286),.206 if upper else .193,accent,16,inner=.107)
        tube(col,'Hardened bearing cap',(0,0,s*.254),(0,0,s*.302),.107,steel,14)
        tube(col,'Center locking pin',(0,0,s*.299),(0,0,s*.324),.058,gun,8)
        for j in range(4):
            a=math.pi*j/2+.25;x=.148*math.cos(a);y=.148*math.sin(a)
            tube(col,'Keeper bolt',(x,y,s*.286),(x,y,s*.308),.016,plating,6)
    col=named(role+' | 03 rigid box section 0 → 1',role+'.primary')
    shape=[(.01,.012,.215,.212),(.105,.012,.249,.23),(.36,.012,.233,.185),(.77,-.018,.156,.160),(.96,-.007,.145,.16),(.997,0,.128,.145)] if not upper else [
     (.006,.019,.193,.219),(.12,.026,.214,.197),(.32,.04,.203,.168),(.57,.011,.179,.149),(.85,-.02,.13,.142),(.998,0,.112,.129)]
    profile(col,'Tapered marine armor box',shape,main,.010)
    profile(col,'Welded darker underslung reinforcing beam',[(.13,-.186,.071,.178),(.29,-.183,.075,.159),(.68,-.142,.042,.137),(.92,-.105,.029,.127)],gun,.006)
    for s in [-1,1]:
        z=s*.23
        box(col,'Mount welded reinforcement at hinge',(.110,0,z),(.136,.323,.039),accent,.010)
        box(col,'Weathered ID plaque',(.36,.028,s*.191),(.208,.108,.029),gun,.007)
        words(col,'Color-coded arm identification','02 SET' if upper else '01 HAUL',(.36,.026,s*.212),.056,mark,s)
        for i in range(6):
            x=.70+i*.037
            box(col,'High-vis service stripes',(x,-.045,s*(.168-i*.003)),(.026,.078,.026),mark if i%2==0 else gun,.003)
        for x,y,r in [(.171,.078,.026),(.49,.127,.022),(.78,.089,.019)]:
            tube(col,'Pressed access fastener',(x,y,s*.178),(x,y,s*.215),r,steel,6)
        runs=[(.10,.169,s*.221),(.20,.232,s*.185),(.41,.211,s*.167),(.68,.155,s*.153),(.88,.101,s*.148)]
        for a,b in zip(runs,runs[1:]):tube(col,'Upper routing hose' if upper else 'Deck haul return conduit',a,b,.024,black,7)
        for x,y,z in runs[1:-1]:
            box(col,'Welded pipe keeper',(x,y,z),(.036,.060,.061),plating,.006)
    col=named(role+' | 04 extending jacket 0 → 1',role+'.sleeve')
    profile(col,'Rectangular nested boom sleeve',[(0,0,.142,.144),(.035,0,.167,.16),(.92,.002,.142,.127),(.97,0,.141,.127),(1,0,.122,.114)],main,.007)
    profile(col,'Recoiling dark scrapers',[(.87,0,.17,.157),(.90,0,.17,.157),(.97,0,.167,.151),(.995,0,.146,.138)],gun,.005)
    for s in [-1,1]:
        box(col,'Beveled sliding wear strip',(.474,.098,s*.124),(.832,.026,.031),plating,.006)
        box(col,'Travel witness stripe',(.555,-.074,s*.144),(.507,.027,.014),mark,.003)
        for j in range(3):box(col,'Travel witness tick',(.395+j*.145,-.097,s*.149),(.014,.046,.017),gun,.003)
    col=named(role+' | 05 sheave carrier, 0 = cable origin',role+'.sheave')
    profile(col,'Welded cable sheave head',[(-.252,.020,.15,.13),(-.097,.000,.174,.165),(.05,0,.155,.166),(.112,-.007,.094,.142)],accent,.014)
    tube(col,'Dark guide pulley',(0,0,-.147),(0,0,.147),.113,black,16)
    for s in [-1,1]:
        tube(col,'Pulley seat pin',(0,0,s*.158),(0,0,s*.197),.071,steel,10)
        tube(col,'Pulley end hex lock',(0,0,s*.196),(0,0,s*.218),.042,gun,6)
        box(col,'Reflective lifting head patch',(-.174,-.005,s*.158),(.102,.102,.030),mark,.008)
    for axisPart in ('barrel','rod'):
        col=named(role+' | 06 '+axisPart+' 0 → 1',role+'.'+axisPart)
        if axisPart=='rod':
            tube(col,'Polished visible piston rod',(0,0,0),(1,0,0),.055,steel,12)
            tube(col,'Spherical-end ferrule',(.94,0,0),(1,0,0),.078,gun,12)
        else:
            tube(col,'Hydraulic sleeve painted steel',(.04,0,0),(.965,0,0),.084,gun,12)
            for x,width in [(.040,.075),(.76,.044),(.936,.064)]:
                tube(col,'Protected sleeve band',(x,0,0),(x+width,0,0),.104,main,12)
            tube(col,'Bright seal collar',(.943,0,0),(1,0,0),.093,plating,12)
            tube(col,'Visible wrapped hose feed',(.12,.096,0),(.69,.096,0),.022,black,8)

def export_asset():
    all_keys=list(materials)
    palette=[[round(n,5) for n in values] for _,values in materials.values()]
    data={}
    deps=bpy.context.evaluated_depsgraph_get()
    for part, col in parts.items():
        vertices=[];indices={};triangles=[]
        for original in col.objects:
            obj=original.evaluated_get(deps)
            mesh=obj.to_mesh()
            if mesh is None:continue
            mesh.calc_loop_triangles()
            lut=[]
            try:
                for v in mesh.vertices:
                    quantized=tuple(round(n*10000) for n in gp(obj.matrix_world @ v.co))
                    assert all(-(1<<15)<=n<(1<<15) for n in quantized),(part,quantized)
                    code=indices.setdefault(quantized,len(vertices))
                    if code==len(vertices):vertices.append(quantized)
                    lut.append(code)
                colors=[all_keys.index(m.name) for m in mesh.materials]
                for tri in mesh.loop_triangles:
                    a,b,c=(lut[i] for i in tri.vertices)
                    if len({a,b,c})==3:triangles.append((a,b,c,colors[tri.material_index]))
            finally:obj.to_mesh_clear()
        assert len(vertices)<65536
        data[part]=(vertices,triangles)
    return palette,data

if __name__=='__main__':
    palette,data=export_asset()
    package=Path(__file__).resolve().parents[2]/'dual-deck-crane-mesh.mjs'
    import json
    blobs={part:[
      base64.b64encode(b''.join(struct.pack('<hhh',*p) for p in vs)).decode(),
      base64.b64encode(b''.join(struct.pack('<HHHB',*t) for t in ft)).decode()
    ] for part,(vs,ft) in data.items()}
    package.write_text('// Fictional Blender dual crane; cm/100 indexed vertices and triangle material bytes.\n'+
      'export const materials='+json.dumps(palette,separators=(',',':'))+';\n'+
      'export const parts='+json.dumps(blobs,separators=(',',':'))+';\n')
    print('DUAL CRANE',len(data),'submeshes;',sum(len(p) for p,_ in data.values()),'points;',sum(len(t) for _,t in data.values()),'triangles;',package.stat().st_size,'bytes')

def transform(col,key,at,axis=(1,0,0),length=1,scale=1,yscale=None):
    v=Vector(axis).normalized(); z=v.cross(Vector((0,1,0)))
    z=Vector((0,0,1)) if z.length<.00001 else z.normalized()
    y=z.cross(v).normalized()
    m=Matrix((v*length,y*(scale if yscale is None else yscale),z*scale)).transposed().to_4x4()
    m.translation=Vector(at)
    for o in parts[key].objects:
        a=o.copy();a.name=key+' | '+o.name;col.objects.link(a)
        a.matrix_world=BM@m@BM.inverted()@o.matrix_world

def demonstration_arm(role,base,el,tip,hold):
    c=collection('Demo '+role+' working pose',presentation)
    upper=role=='upper'
    t=Vector(tip);e=Vector(el);b=Vector(base)
    flat=(e-b).copy();flat.y=0
    ext=t-e
    transform(c,role+'.swivel',b,flat)
    transform(c,role+'.hinge',b,flat)
    transform(c,role+'.primary',b,e-b,(e-b).length)
    transform(c,role+'.hinge',e,flat,scale=.93)
    step=1.55*.74
    head=e
    for i in range(math.ceil(max(0,ext.length-1.55)/step)+1):
        head=e+ext.normalized()*min(i*step,max(0,ext.length-1.55))
        transform(c,role+'.sleeve',head,ext,min(ext.length,1.55),max(.31,.88-i*.13))
    transform(c,role+'.sheave',t,ext)
    for start,end in [(b+Vector((-.20,-.27,-.32)),b+(e-b)*.62+Vector((0,-.20,-.30))),
                      (b+(e-b)*.43+Vector((0,-.24,.23)),e+ext.normalized()*.93+Vector((0,-.21,.23)))]:
        a=end-start
        separation=min(.95,a.length)
        transform(c,role+'.barrel',start,a,separation)
        if a.length>separation:transform(c,role+'.rod',start+a.normalized()*separation,a,a.length-separation)
    tube(c,'Independent longline to pot',t,hold,.029,black,8)
    x,y,z=hold
    # Fictional crab cage for scale reference, not exported with the crane.
    for dx in [-.63,.63]:
        for dz in [-.63,.63]:
            tube(c,'Cage upright',(x+dx,y-.78,z+dz),(x+dx,y+.04,z+dz),.032,plating,8)
    for side in (-1,1):
        for yy in (y-.79,y+.04):
            tube(c,'Cage edge',(x+side*.63,yy,z-.63),(x+side*.63,yy,z+.63),.042,plating,8)
            tube(c,'Cage edge',(x-.63,yy,z+side*.63),(x+.63,yy,z+side*.63),.042,plating,8)
        for i in range(-4,5):
            q=i*.125
            tube(c,'Cage net',(x+q,y-.76,z+side*.624),(x+q,y+.02,z+side*.624),.008,gun,6)
            tube(c,'Cage net',(x+side*.624,y-.76,z+q),(x+side*.624,y+.02,z+q),.008,gun,6)
        for j in range(5):
            yy=y-.71+j*.15
            tube(c,'Cage net',(x-.62,yy,z+side*.624),(x+.62,yy,z+side*.624),.008,black,6)
            tube(c,'Cage net',(x+side*.624,yy,z-.63),(x+side*.624,yy,z+.63),.008,black,6)
    box(c,'Cage lower steel catcher',(x,y-.78,z),(1.24,.073,1.24),black,.015)

transform(presentation,'pedestal',(0,0,0),yscale=2.92)
transform(presentation,'spacer',(0,2.92,0),yscale=1.22)
demonstration_arm('lower',(0,2.92,0),(1.59,3.98,1.41),(3.25,2.72,2.26),(3.25,1.65,2.26))
demonstration_arm('upper',(0,4.14,0),(-1.83,5.35,1.37),(-4.05,4.44,2.79),(-4.05,.82,2.79))

box(presentation,'Demo trawler deck only',(0,-.195,0),(12.3,.39,3.9),deck,.03)
box(presentation,'Demo safety edge only',(0,.028,1.94),(12.3,.048,.15),bronz3,.01)
for i in [-5,-4,-1,0,1,4,5]:
    box(presentation,'Worn deck plank seam only',(i*1.03,.007,0),(.016,.01,3.5),gun)
for i in [-5.0,-4.04,-3.15,-2.36,2.62,3.23,4.15,5.03]:
    box(presentation,'Demo line slot',(i,.035,1.57),(.42,.020,.11),salt,.005)
words(presentation,'Deck safety stencil','AFT WORKING DECK',(0,.25,1.97),.17,signal)
def scene_object(c,name,data,p,look=None):
    o=bpy.data.objects.new(name,data);o.location=bp(p);c.objects.link(o)
    if look is not None:o.rotation_euler=(Vector(bp(look))-o.location).to_track_quat('-Z','Y').to_euler()
    return o
def lamp_at(name,p,look,w,power,color):
    d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=w;d.color=color
    return scene_object(lights,name,d,p,look)
lamp_at('Cold deck broad key',(2.5,9,6.6),(0,1.6,0),7.4,2550,(.88,.96,1))
lamp_at('Warm dock bounce',(-4.7,3.1,-4.5),(0,2.8,0),7,1725,(1,.72,.44))
lamp_at('Steel edge fill',(6,4.5,-1.7),(0,2.2,0),4,1720,(.64,.85,1))
cam=bpy.data.cameras.new('Dual cradle reference')
cam.type='ORTHO';cam.ortho_scale=13.45
camera=scene_object(lights,'Dual cradle reference',cam,(8.4,7.65,15.2),(0,2.6,.68))
scene=bpy.context.scene
scene.camera=camera
scene.world.color=(.18,.19,.21)
scene.render.engine='BLENDER_EEVEE_NEXT'
scene.render.resolution_x=1400;scene.render.resolution_y=920;scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.view_settings.view_transform='AgX';scene.render.image_settings.file_format='PNG'
scene.render.filepath=(out/'Dual Deck Crane - independent arms.png').as_posix()
source.hide_render=True
source.hide_viewport=True
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.region_3d.view_distance=9.4
            area.spaces.active.region_3d.view_location=(0,0,2.5)
            area.spaces.active.region_3d.view_rotation=camera.rotation_euler.to_quaternion()
bpy.ops.wm.save_as_mainfile(filepath=(out/'Dual Deck Crane.blend').as_posix(),compress=True)
if '--preview' in sys.argv:bpy.ops.render.render(write_still=True)
