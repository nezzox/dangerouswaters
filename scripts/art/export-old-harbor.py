"""Renderer-native cell groups from the separately editable Blender source scene."""
import array, bpy, json, base64, sys
from pathlib import Path
out=Path(sys.argv[sys.argv.index('--')+1])
scale=.05
def pack(vals,t):
 a=array.array(t,vals)
 if sys.byteorder!='little':a.byteswap()
 return base64.b64encode(a.tobytes()).decode('ascii')
def si(v):return round((12.92*v if v<=.00313 else 1.055*v**(1/2.4)-.055),4)
dep=bpy.context.evaluated_depsgraph_get()
meshes=[]
for prefix,typ in [('02','port'),('03','town')]:
 coll=next(c for c in bpy.data.collections if c.name.startswith(prefix+' '))
 cells={}
 for ob in coll.objects:
  if ob.type not in {'MESH','FONT'}:continue
  if ob.type=='FONT':
   ob.data.resolution_u=3;ob.data.bevel_resolution=0
  e=ob.evaluated_get(dep);m=e.to_mesh();m.calc_loop_triangles()
  for tri in m.loop_triangles:
   mat=m.materials[tri.material_index]
   keys=[]
   for i in tri.vertices:
    x,y,z=e.matrix_world@m.vertices[i].co
    keys.append((round(x/scale),round(z/scale),round(-y/scale)))
   if len(set(keys))!=3:continue
   a,b,c=keys
   d=[b[i]-a[i] for i in range(3)];q=[c[i]-a[i] for i in range(3)]
   if not any(d[i-1]*q[i-2]-q[i-1]*d[i-2] for i in range(3)):continue
   cx=sum(p[0] for p in keys)*scale/3; cz=sum(p[2] for p in keys)*scale/3
   mode=typ
   if typ=='town':
    isroad='asphalt' in mat.name or 'gravel' in mat.name.lower() or 'shoulder' in mat.name.lower() or 'gravel' in ob.name.lower()
    mode='road' if isroad else 'town'
   vv,ii,sl=cells.setdefault((mode,int(cx//176),int(cz//176)),([],{},{}))
   ids=sl.setdefault(mat.name,[mat,[]])[1]
   for key in keys:
    if key not in ii:ii[key]=len(vv)//3;vv.extend(key)
    ids.append(ii[key])
  e.to_mesh_clear()
 for (mode,ix,iz),(vv,ii,sl) in sorted(cells.items()):
  assert min(vv)>-32768 and max(vv)<32767 and len(vv)//3<65535,(mode,ix,iz,len(vv)//3,min(vv),max(vv))
  skin=[]
  for mat,ids in sl.values():
   rough=round(mat.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value,2)
   emit=round(float(mat.get('gameEmit',0)),2)
   if 'glass' in mat.name.lower():emit=-.12
   skin.append([[si(v) for v in mat.diffuse_color[:3]],rough,emit,pack(ids,'H')])
  meshes.append(dict(kind=mode,bounds=[min(vv[::3])*scale,min(vv[2::3])*scale,max(vv[::3])*scale,max(vv[2::3])*scale],positions=pack(vv,'h'),skin=skin,triangles=sum(len(z[1])//3 for z in sl.values()),vertices=len(vv)//3))
d=dict(anchor=[-153.3068125,57.1997175],positionScale=scale,axes=['east','up','south'],sourceGrade='4.30 m above assumed MSL for working deck, 3DEP bilinear settlement grades',meshes=meshes)
out.write_text('// Original Blender harbor art, without review land, ocean, lights or camera.\nexport const oldHarborArt = '+json.dumps(d,separators=(',',':'))+';\n')
print(f"{len(meshes)} groups, {sum(x['vertices'] for x in meshes):,} vertices and {sum(x['triangles'] for x in meshes):,} tris, {out.stat().st_size:,} bytes")
