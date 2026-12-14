"""Small original Blender rock library for the Dutch Harbor breakwater."""
import json
import math
import random
from pathlib import Path

import bmesh
import bpy

root = Path(__file__).resolve().parents[2]
rocks = []
for k in range(8):
    rng = random.Random(1478 + 233 * k)
    n = 6 + k % 3
    shape = bmesh.new()
    tilt = rng.uniform(-0.2, 0.2)
    rotation = rng.random() * math.tau
    shape_points = []
    azimuths = [j * math.tau / n + rng.uniform(-.17, .17) for j in range(n)]
    for h, width, twist in [(-.59, .66, -.12), (-.02, .94, .05), (.67, .64, .19)]:
        for i, t in enumerate(azimuths):
            a = t + rotation + twist
            r = width * rng.uniform(.72, 1.03)
            x, y = math.cos(a) * r, math.sin(a) * r
            z = h + tilt * (x - y) + rng.uniform(-.15, .12)
            shape_points.append(shape.verts.new((x, y, max(-.72, min(.94, z)))))
    bmesh.ops.convex_hull(shape, input=shape_points, use_existing_faces=False)
    bmesh.ops.triangulate(shape, faces=list(shape.faces))
    shape.normal_update()
    shape.verts.index_update()
    rocks.append({
        "vertices": [[round(v.co.x, 4), round(v.co.z, 4), round(-v.co.y, 4)] for v in shape.verts],
        "faces": [[v.index for v in face.verts] for face in shape.faces],
    })
    mesh = bpy.data.meshes.new(f"Basalt_{k+1:02}")
    shape.to_mesh(mesh)
    obj = bpy.data.objects.new(mesh.name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location.x = k % 4 * 3
    obj.location.y = k // 4 * 3
    shape.free()
(root / "dutch-riprap-data.mjs").write_text(
    "// Original Blender asset. Regenerate with scripts/art/build-dutch-riprap.py.\n"
    "export const RIPRAP=" + json.dumps(rocks, separators=(",", ":")) + ";\n"
)
