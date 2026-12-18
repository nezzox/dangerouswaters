"""Run in the saved Watchkeeper blend: export original authored vessel only."""
import base64, json, struct, sys
from pathlib import Path
import bpy
out = Path(sys.argv[sys.argv.index('--')+1])
collection = next(c for c in bpy.data.collections if c.name.startswith('01 • OPG'))
for ob in collection.objects:
    if ob.type in {"CURVE", "FONT"}:
        ob.data.resolution_u = 2
        ob.data.bevel_resolution = 0
    if ob.type == "MESH" and len(ob.data.polygons) >= 200:
        dec = ob.modifiers.new("Game LOD", "DECIMATE")
        dec.ratio = .45
dep = bpy.context.evaluated_depsgraph_get()
verts, index, slots = [], {}, {}
for obj in collection.objects:
    if obj.type not in {'MESH', 'CURVE', 'FONT'}:
        continue
    e = obj.evaluated_get(dep)
    mesh = e.to_mesh()
    mesh.calc_loop_triangles()
    for tri in mesh.loop_triangles:
        mat = mesh.materials[tri.material_index]
        ids = slots.setdefault(mat.name, [mat, []])[1]
        keys = []
        for i in tri.vertices:
            x,y,z = e.matrix_world @ mesh.vertices[i].co
            keys.append((round(x*1000), round(z*1000), round(-y*1000)))
        if len(set(keys)) != 3:
            continue
        for key in keys:
            if key not in index:
                index[key] = len(verts)//3
                verts.extend(key)
            ids.append(index[key])
    e.to_mesh_clear()
def pack(values, kind):
    return base64.b64encode(struct.pack('<'+str(len(values))+kind,*values)).decode('ascii')
def si(v):return round((12.92*v if v<=.00313 else 1.055*v**(1/2.4)-.055),4)
skin=[]
for m, ids in slots.values():
    node=m.node_tree.nodes.get('Principled BSDF')
    r=round(node.inputs['Roughness'].default_value,2)
    emit=-.12 if 'glazing' in m.name else .6 if 'lamp' in m.name else 0
    skin.append([[si(v) for v in m.diffuse_color[:3]],r,emit,pack(ids,'H')])
assert len(verts)//3 < 65000
out.write_text('// Original Blender vessel; source: scripts/art/build-opg-watchkeeper.py. Millimetres.\nexport const positions = '+json.dumps(pack(verts,'h'))+';\nexport const skin = '+json.dumps(skin,separators=(',',':'))+';\n')
print(f"{len(verts)//3:,} vertices / {sum(len(s[1]) for s in slots.values())//3:,} triangles / {out.stat().st_size:,} bytes")
