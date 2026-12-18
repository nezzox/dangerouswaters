"""Extract a public-domain Natural Earth coastline and tile illustrative terrain.

Build: uv run --with shapely python scripts/build-gulf-geography.py ne_10m_land.geojson
Only derived game geometry is written. There is no runtime data dependency.
"""
import json
import math
import sys
from pathlib import Path

from shapely import constrained_delaunay_triangles
from shapely.geometry import Point, box, shape
from shapely.ops import unary_union
from shapely.prepared import prep

WEST, SOUTH, EAST, NORTH = -155, 50, -135, 66
clip = box(WEST, SOUTH, EAST, NORTH)
buildings_root = Path(__file__).resolve().parents[1]
source = json.loads(Path(sys.argv[1]).read_text())
# Clip first to preserve the same intersection as the original western block.
parts = [shape(feature["geometry"]).intersection(clip) for feature in source["features"]]
land = unary_union([p for p in parts if not p.is_empty]).simplify(.001, preserve_topology=True)
shore = land.boundary

def polygons(p):
    if p.geom_type == "Polygon":
        if not p.is_empty:
            yield p
    elif hasattr(p, "geoms"):
        for member in p.geoms:
            yield from polygons(member)

def ring(line):
    return [[round(x, 6), round(y, 6)] for x, y in line.coords]

pieces = [p for p in polygons(land) if p.area > .00000003]
coast = [{"outer": ring(p.exterior), "holes": [ring(r) for r in p.interiors]} for p in pieces]
(buildings_root / "gulf-coast-data.mjs").write_text(
    "// Public-domain Natural Earth land. See docs/geography.md.\n"
    "export const GULF_COAST_DATA=" + json.dumps(coast, separators=(",", ":")) + ";\n"
)

# A lattice creates interior height samples, so the land does not render as a
# single flat fan. Heights are illustrative, not survey data. Taper toward the
# former map edge, where the original terrain height is six meters.
meters = 111319.490793
cos_origin = math.cos(math.radians(53.9034))
prepared = prep(land)
points = {}
def vertex(lon, lat):
    key = round(lon, 6), round(lat, 6)
    if key not in points:
        lon, lat = key
        distance = shore.distance(Point(lon, lat)) * 82000
        ridge = .63 + .18 * math.sin(lon*4.8 + lat*8.6) + .16 * math.cos(lon*10.4 - lat*1.7)
        height = 6 + min(1050, distance*.034)*ridge*min(1, (lon-WEST)/.28)
        points[key] = [round((lon + 166.524)*meters*cos_origin, 2),
                       round((53.9034 - lat)*meters, 2), round(height, 2)]
    return points[key]

flat = []
cols, rows = 100, 145
for col in range(cols):
    x, nx = [WEST + (EAST-WEST)*i/cols for i in [col, col + 1]]
    for row in range(rows):
        y, ny = [SOUTH + (NORTH-SOUTH)*i/rows for i in [row, row + 1]]
        cell = box(x, y, nx, ny)
        if not prepared.intersects(cell):
            continue
        for p in polygons(land.intersection(cell)):
            for tri in constrained_delaunay_triangles(p).geoms:
                for lon, lat in list(tri.exterior.coords)[:3]:
                    flat.extend(vertex(lon, lat))
(buildings_root / "gulf-terrain-data.mjs").write_text(
    "// Triangulated Gulf land; heights are illustrative. See docs/geography.md.\n"
    "export const GULF_TERRAIN_DATA=new Float32Array(" + json.dumps(flat, separators=(",", ":")) + ");\n"
)
print(len(coast), "Gulf coast polygons;", len(flat) // 9, "terrain triangles")
