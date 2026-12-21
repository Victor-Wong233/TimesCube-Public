"""Open the saved Blender file and independently import the simulator mesh in a fresh scene."""

import hashlib
import sys
from collections import Counter
from pathlib import Path

import bpy
from mathutils import Vector

folder = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
bpy.ops.wm.open_mainfile(filepath=str(folder / "TimesCube.blend"), load_ui=False)
scene = bpy.context.scene
assert scene["version"] == "TimesCube 03B"

names = Counter(o.name.split(".")[0] for o in scene.objects)
assert names["Carry rail"] == 2 and names["Knurl"] == 1
assert names["DimmerRidge"] == 11 and names["Tread"] == 4
assert names["Shoulder"] == 4 and names["Intake baffle"] == 14
assert names["Exhaust baffle"] == 15 and names["Sole light trap"] == 9
assert names["Edition"] == names["Model tag"] == 1
if scene["source"] == "Blender v2 assembly":
    assert sum(o.get("source_part") == "v2" for o in scene.objects) == 17
print("Blender source:", scene["source"])
assert scene.camera and len([o for o in scene.objects if o.type == "LIGHT"]) == 6


def extent(objects):
    points = [o.matrix_world @ v.co for o in objects for v in o.data.vertices]
    return [(max(v[i] for v in points) - min(v[i] for v in points)) * 1000 for i in range(3)]


cad = [o for o in scene.objects if o.name.startswith("CAD-")]
assert len(cad) in [0, 44] and all(o.users_collection[0].hide_render for o in cad)
if cad:
    assert all(abs(x - y) < 0.1 for x, y in zip(extent(cad), (129.8, 137.9, 244.5))), extent(cad)
for im in bpy.data.images:
    if im.type != "IMAGE":
        continue
    print("Embedded:", im.name, tuple(im.size), bool(im.packed_file))
    assert im.packed_file and min(im.size) > 0
print("STEP reference objects in the local project:", len(cad))

bpy.ops.wm.read_factory_settings(use_empty=True)
path = folder / "TimesCube.glb"
bpy.ops.import_scene.gltf(filepath=str(path))
mesh = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
assert not any(o.name.startswith("CAD-") for o in mesh)
assert all(o.data.materials and o.data.materials[0] for o in mesh)
assert all(
    any(o.name.split("_")[0] == name for o in mesh)
    for name in ("Body", "Shield", "Screen", "Knob", "Back", "Power", "LampKey", "Dimmer")
)
assert all(
    bpy.data.objects.get("Trim_" + name)
    for name in ["LightTop", "LightBottom", "DiffuserTop", "DiffuserBottom"]
)
assert sorted(tuple(i.size) for i in bpy.data.images if i.type == "IMAGE") == [
    (128, 4),
    (256, 256),
    (512, 512),
]


def ray(point, direction):
    hit = bpy.context.scene.ray_cast(
        bpy.context.evaluated_depsgraph_get(), Vector(point) * 0.001, Vector(direction)
    )
    assert hit[0], (point, direction)
    return hit[4].data.materials[0].name


for sign in [-1, 1]:
    for y, z in [(i * 10.2 - 14.1, 213.75) for i in range(4)] + [(i * 12.8 - 4.6, 60) for i in range(3)]:
        assert ray((sign * 90, y, z), (-sign, 0, 0)) == "Vent lining", (sign, y, z)
    for i in range(3):
        assert ray((sign * (8.6 + i * 9.5), 90, 220.6), (0, -1, 0)) == "Vent lining"
    for j in (-1, 1):
        assert ray((sign * 38 + 5.4, j * 38, -16), (0, 0, 1)) == "Soft touch"
for i in range(8):
    assert ray((-24.75 + i * 7.15, 90, 35.6), (0, -1, 0)) == "Vent lining"
assert ray((0, -90, 8.7), (0, 1, 0)) == "Vent lining"
for i in range(-4, 5):
    assert ray((0, i * 5.08, -18), (0, 0, 1)) == "Vent lining"
print("Vents: 4+3 on each side, rear chevrons and slits, nine sole openings. All four foot rings present.")


def expect_window(name, point, direction):
    # Check the first visible surface rather than counting hidden light meshes.
    hit = bpy.context.scene.ray_cast(
        bpy.context.evaluated_depsgraph_get(), Vector(point) * 0.001, Vector(direction)
    )
    assert hit[0] and hit[4].name == "Trim_RGB" + name, (name, point, hit[4])
    assert hit[4].data.materials[0].name == "RGB" + name


for d in (-18, 0, 18):
    for side, name in [(-1, "Left"), (1, "Right")]:
        expect_window(name, (side * 43, d, -10), (0, 0, 1))
        expect_window("Edge" + name, (side * 80, d, 8), (-side, 0, 0))
    for side, name in [(-1, "Front"), (1, "Rear")]:
        expect_window(name, (d, side * 43, -10), (0, 0, 1))
for side, name in [(-1, "Left"), (1, "Right")]:
    for end in [-1, 1]:
        expect_window("Edge" + name, (side * 50, end * 80, 8), (0, -end, 0))
print("Four underside RGB strips and both side guides visible from outside.")
dimensions = extent(mesh)
print("Size X Y Z in mm:", [round(x, 3) for x in dimensions])
# Compare the housing against STEP. Handles and hatch add to the design envelope.
assert all(abs(x - 125) < 0.1 for x in extent([bpy.data.objects["Body"]])[:2])
assert all(abs(x - y) < 0.1 for x, y in zip(dimensions, (131.225, 146.13, 258.54)))
display = bpy.data.objects["Screen"]
assert all(poly.normal.y < -0.99 for poly in display.data.polygons)
corners = set()
for loop in display.data.loops:
    pos = display.matrix_world @ display.data.vertices[loop.vertex_index].co
    uv = display.data.uv_layers.active.data[loop.index].uv
    assert abs(pos.y + 0.0428) < 0.00001
    assert abs(uv.x - (pos.x > 0)) < 1e-5 and abs(uv.y - (pos.z > 0.132)) < 1e-5
    corners.add(tuple(uv))
assert len(corners) == 4
print(
    "UV OK. Meshes:",
    len(mesh),
    "triangles:",
    sum(len(o.data.loop_triangles) for o in mesh),
    "materials:",
    len(bpy.data.materials),
)
print("Bytes:", path.stat().st_size, "SHA-256:", hashlib.sha256(path.read_bytes()).hexdigest())
