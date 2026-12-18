"""Export NEW Dutch Harbor work only; preserve existing quay, crane/boat and navigation.
blender -b Dutch-Harbor-Working-Quay.blend --python export-dutch-harbor.py
The game frame maps [u,h,v] to [qx + tx*u - ty*v, h, qy + ty*u + tx*v].
"""
import bpy,array,base64,json,math,sys
from pathlib import Path
CENTER=Path.cwd()
scale=.02
def packed(values,kind):
 a=array.array(kind,values)
 if sys.byteorder!='little':a.byteswap()
 return base64.b64encode(a.tobytes()).decode()
def srgb(a):return min(1.,round(12.92*a if a<.0031308 else 1.055*a**(1/2.4)-.055,4))
skip=lambda n:n.startswith(('Existing work light poles','Outreach brackets','Sodium dock light fixtures','Sodium lamp textured lens','Reference hoist steel cable','Mooring cord from reference vessel'))
overlay=('Rear industrial pavement platform','Interpretation of Ballyhoo Road','Industrial road border curb','Haul road interrupted paint')
cells={}
dep=bpy.context.evaluated_depsgraph_get()
for co in bpy.data.collections:
 if not co.name.startswith(('01 PROOF','02 PROOF','03 PROOF')):continue
 for ob in co.objects:
  if ob.type not in {'MESH','FONT'} or skip(ob.name):continue
  if co.name.startswith('01') and not ob.name.startswith(overlay):continue
  group='landside' if ob.name.startswith(overlay) else 'industrial'
  if ob.type=='FONT':ob.data.resolution_u=3;ob.data.bevel_resolution=0
  e=ob.evaluated_get(dep);mesh=e.to_mesh();mesh.calc_loop_triangles()
  for tri in mesh.loop_triangles:
   ma=mesh.materials[tri.material_index]
   isfont=ob.type=='FONT'
   loc=[mesh.vertices[i].co.copy() for i in tri.vertices]
   # Keep Blender artwork readable; the native game view needs mirrored
   # glyph positions. Reflect about each centered font object's origin.
   if isfont:
    for v in loc:v.x=-v.x
   xyz=[tuple(e.matrix_world@v) for v in loc]
   if group=='landside' and min(p[1] for p in xyz)<39.9:continue
   # [u,v,z] to [u,z,v] ordinarily reverses handedness, except for
   # glyphs whose local reflection adds exactly one extra reversal.
   keys=[(round(x/scale),round(z/scale),round(y/scale)) for x,y,z in (xyz if isfont else xyz[::-1])]
   if len(set(keys))!=3:continue
   a,b,c=keys
   d=[b[i]-a[i] for i in range(3)];t=[c[i]-a[i] for i in range(3)]
   if not any(d[i-1]*t[i-2]-t[i-1]*d[i-2] for i in range(3)):continue
   ix=math.floor(sum(a[0] for a in keys)*scale/3/60)
   positions,table,mats=cells.setdefault((group,ix),([],{},{}))
   m0=mats.setdefault(ma.name,[ma,[]])[1]
   for key in keys:
    if key not in table:table[key]=len(positions)//3;positions.extend(key)
    m0.append(table[key])
  e.to_mesh_clear()
meshes=[]
for (kind,ix),(positions,table,mats) in sorted(cells.items()):
 skin=[]
 for ma,indices in mats.values():
  p=ma.node_tree.nodes.get('Principled BSDF')
  emit=round(float(p.inputs['Emission Strength'].default_value),2)
  if 'glazing' in ma.name.lower() and emit<.01:emit=-.12
  skin.append([[srgb(v) for v in ma.diffuse_color[:3]],round(p.inputs['Roughness'].default_value,2),emit,packed(indices,'H')])
 assert len(table)<65535 and -32768<min(positions)<=max(positions)<32767
 meshes.append(dict(kind=kind,slot=ix,bounds=[min(positions[::3])*scale,min(positions[2::3])*scale,max(positions[::3])*scale,max(positions[2::3])*scale],positions=packed(positions,'h'),skin=skin,triangles=sum(len(z[1])//3 for z in mats.values()),vertices=len(positions)//3))
d=dict(anchor=[47.3186402115,-70.0756194544],tangent=[-.811539539913,.584297505692],positionScale=scale,axes=['along','up','inland'],meshes=meshes)
out=CENTER/'dutch-harbor-blender-art.mjs'
out.write_text('// Blender-authored landside upgrade; excludes live crane, mooring, gameplay and preview content.\nexport const dutchHarborArt = '+json.dumps(d,separators=(',',':'))+';\n')
print(f"{len(meshes)} groups, {sum(x['vertices'] for x in meshes):,} vertices and {sum(x['triangles'] for x in meshes):,} tris, {out.stat().st_size:,} bytes")
