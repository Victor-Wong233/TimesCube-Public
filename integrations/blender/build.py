"""Run via Blender --background --factory-startup. Dimensions in the construction pass are mm."""

import argparse
import json
import math
import sys
from collections import defaultdict
from math import cos, pi, sin
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

cli = argparse.ArgumentParser()
cli.add_argument("--out", required=True)
cli.add_argument(
    "--source-v2", help="Optional existing Blender assembly. Retain the actual LCD, canopy and dimmer meshes."
)
cli.add_argument("--cad", help="Optional local-only OpenCascade assembly JSON")
cli.add_argument("--render", action="store_true")
cli.add_argument("--preview", help="Optional 600x1024 PNG for the studio project only")
opts = cli.parse_args(sys.argv[sys.argv.index("--") + 1 :])
out = Path(opts.out).resolve()
out.mkdir(parents=True, exist_ok=True)
if not bpy.app.background:
    raise RuntimeError("Use an isolated Blender background process")
if opts.source_v2 and Path(opts.source_v2).resolve() == out / "TimesCube.blend":
    raise ValueError("Choose a new folder to protect the approved v2 source")
bpy.ops.wm.read_factory_settings(use_empty=True)
# Append approved components from the actual prior .blend, never from a triangulated GLB.
# The equivalent construction below keeps builds portable without the private source file.
retained = {}
if opts.source_v2:
    with bpy.data.libraries.load(str(Path(opts.source_v2).resolve()), link=False) as (src, incoming):
        incoming.objects = sorted(
            n for n in src.objects if n in {"Shield", "Screen"} or n.startswith("Dimmer")
        )
    for obj in incoming.objects:
        retained[obj.name] = obj
        obj.name = "From v2 " + obj.name
        obj.data.materials.clear()
    assert len(retained) == 17 and {"Screen", "Shield"} <= retained.keys()
    for m in bpy.data.materials:
        m.name = "From v2 " + m.name
    print("Blender appended approved parts:", sorted(retained))
scene = bpy.context.scene
scene["version"] = "TimesCube 03B"
scene["source"] = "Blender v2 assembly" if retained else "Reproducible rebuild"
scene.unit_settings.system = "METRIC"
scene.unit_settings.length_unit = "MILLIMETERS"


def collection(name):
    c = bpy.data.collections.new(name)
    scene.collection.children.link(c)
    return c


group = collection("01   ·   Enclosure")
objects = []


def color(code):
    s = bytes.fromhex(code)
    return tuple((x / 255 / 12.92 if x <= 10 else ((x / 255 + 0.055) / 1.055) ** 2.4) for x in s) + (1,)


def finish(name, hex, metal=0, rough=0.4, emission=0, alpha=1):
    m = bpy.data.materials.new(name)
    if not m.node_tree:
        m.use_nodes = True
    sh = m.node_tree.nodes.get("Principled BSDF")
    m.diffuse_color = color(hex)
    sh.inputs["Base Color"].default_value = color(hex)
    sh.inputs["Metallic"].default_value = metal
    sh.inputs["Roughness"].default_value = rough
    if emission:
        sh.inputs["Emission Color"].default_value = color(hex)
        sh.inputs["Emission Strength"].default_value = emission
    if alpha < 1:
        sh.inputs["Alpha"].default_value = alpha
        m.surface_render_method = "BLENDED"
        m.use_backface_culling = True
    return m


alloy = finish("Lunar satin", "d8c8bf", 0.59, 0.365)
carrier = finish("Gunmetal carriage", "55545a", 0.56, 0.41)
grip = finish("Anodized tangerine", "f16604", 0.76, 0.265)
machined = finish("Knurled silver", "d5cfcc", 0.80, 0.32)
button = finish("Carbon dial", "26262a", 0.20, 0.44)
port = finish("Vent lining", "0b0c10", 0.12, 0.69)
socket = finish("Socket steel", "69615d", 0.8, 0.33)
lip = finish("Rebate", "383335", 0.56, 0.43)
rim = finish("Diamond polish", "f5eee4", 0.91, 0.23)
panel = finish("Magnesium", "a99c93", 0.63, 0.41)
ti = finish("Titanium", "868484", 0.76, 0.28)
black = finish("Graphite", "272930", 0.54, 0.28)
rubber = finish("Soft touch", "15161b", 0.05, 0.57)
gap = finish("Recess", "08090e", 0.04, 0.59)
interior = finish("Chamber", "10141b", 0.22, 0.42)
shadow = finish("Light trap", "030508", 0.06, 0.66)
ink = finish("Ink", "313238", 0.12, 0.43)
orange = finish("Solar orange", "ff6306", 0.23, 0.31)
halo = finish("Indicator", "ff6604", 0.21, 0.22, 1.05)
white = finish("Silkscreen", "fff8eb", 0.09, 0.4, 0.6)
glass = finish("Canopy", "49637e", 0.28, 0.115, 0, 0.115)
lcd = finish("Screen film", "062133", 0.18, 0.33, 0, 0.095)
ceiling = finish("LightTop", "8ddcff", 0.06, 0.21, 3)
ground = finish("LightBottom", "6cdbff", 0.06, 0.21, 2)
diffusers = [
    finish("DiffuserBottom", "1a343b", 0.37, 0.38, 0.28),
    finish("DiffuserTop", "173948", 0.22, 0.28, 0.55),
]
# Four underside windows have their own optical circuit. The two curved edge
# lenses expose the same ambient glow through the sides of the tapered skirt.
front_rgb = finish("RGBFront", "09e8ff", 0.03, 0.29, 0.86)
rear_rgb = finish("RGBRear", "0cdcff", 0.03, 0.29, 0.86)
left_rgb = finish("RGBLeft", "ef58ff", 0.03, 0.29, 0.86)
right_rgb = finish("RGBRight", "ef58ff", 0.03, 0.29, 0.86)
edges = [finish("RGBEdge" + side, "ffffff", 0.03, 0.29, 0.95) for side in ("Left", "Right")]
stops = [(0, "09e9ff"), (0.32, "00c8ff"), (0.55, "5564ff"), (0.82, "ca3bff"), (1, "ff49d7")]
gradient = np.array([color(s) for t, s in stops])
strip = np.column_stack(
    [np.interp(np.linspace(0, 1, 128), [t for t, s in stops], channel) for channel in gradient.T]
)
edge_image = bpy.data.images.new("RGB edge optics", 128, 4, alpha=False)
edge_image.pixels.foreach_set(np.tile(strip, (4, 1)).astype(np.float32).ravel())
edge_image.pack()
for mat in edges:
    tree = mat.node_tree
    source = tree.nodes.new("ShaderNodeTexImage")
    source.image = edge_image
    source.location = (-450, 300)
    for name in ("Base Color", "Emission Color"):
        tree.links.new(source.outputs["Color"], tree.nodes.get("Principled BSDF").inputs[name])
# Blender material for the dark expanded-metal liner behind the milled vents.
# Two offset grids tile a hexagonal cell. The mask never substitutes for the booleans.
weave = bpy.data.images.new("Anthracite microgrid", 256, 256, alpha=False)
v_grid, u_grid = (np.indices((256, 256)) + 0.5) / 256


def distance(offset):
    dx = np.abs((8 * u_grid - offset + 0.5) % 1 - 0.5)
    dy = np.abs((4 * v_grid - offset + 0.5) % 1 - 0.5) * math.sqrt(3)
    return np.maximum(dx, 0.5 * dx + math.sqrt(3) * 0.5 * dy)


cell = np.minimum(distance(0), distance(0.5))
wire = np.clip((cell - 0.361) * 13, 0, 1)
bead = np.maximum(0.0, np.roll(wire, -1, axis=0) - wire)
wire_pixels = np.ones((256, 256, 4), np.float32)
wire_pixels[:, :, :3] = (0.018 + 0.141 * wire + 0.137 * bead)[:, :, None] * np.array([0.95, 0.965, 1.0])
weave.pixels.foreach_set(wire_pixels.ravel())
weave.pack()
filter_map = port.node_tree.nodes.new("ShaderNodeTexImage")
filter_map.image = weave
filter_map.location = (-430, 310)
port.node_tree.links.new(
    filter_map.outputs["Color"], port.node_tree.nodes["Principled BSDF"].inputs["Base Color"]
)

# Tileable fine-grain powder coating, embedded as an actual sRGB texture.
rng = np.random.default_rng(81)
w = 512
grain = rng.normal(0, 0.022, (w, w, 1)) + rng.normal(0, 0.0015, (w, 1, 1))
pixels = np.ones((w, w, 4), dtype=np.float32)
pixels[:, :, :3] = np.clip(np.array([0.855, 0.794, 0.757]) + grain, 0, 1)
image = bpy.data.images.new("Ceramic · brushed pearl", w, w, alpha=False)
image.pixels.foreach_set(pixels.ravel())
image.pack()
tex = alloy.node_tree.nodes.new("ShaderNodeTexImage")
tex.image = image
alloy.node_tree.links.new(
    tex.outputs["Color"], alloy.node_tree.nodes.get("Principled BSDF").inputs["Base Color"]
)


def part(name, v, f, mat, bevel=0, segments=3, smooth=True):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(v, [], f)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    group.objects.link(obj)
    if mat:
        mesh.materials.append(mat)
    if smooth:
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        for face in bm.faces:
            face.smooth = True
        for edge in bm.edges:
            edge.smooth = edge.calc_face_angle(0) < 0.61
        bm.to_mesh(mesh)
        bm.free()
    if bevel:
        soften(obj, bevel, segments)
    if mat:
        objects.append(obj)
    return obj


def soften(obj, amount, segments=3):
    mod = obj.modifiers.new("Machined radius", "BEVEL")
    mod.width = amount
    mod.segments = 1 if amount <= 0.18 else 2 if amount <= 0.33 else segments
    mod.limit_method = "ANGLE"
    mod.angle_limit = 0.59
    mod.harden_normals = True
    mod.use_clamp_overlap = True
    wn = obj.modifiers.new("Face normals", "WEIGHTED_NORMAL")
    wn.keep_sharp = True
    wn.weight = 40


def contour(w, d, r, n=10):
    pts = []
    for i, (a, b) in enumerate([(1, 1), (-1, 1), (-1, -1), (1, -1)]):
        for j in range(n + 1):
            t = (i + j / n) * pi / 2
            pts.append((a * (w / 2 - r) + r * cos(t), b * (d / 2 - r) + r * sin(t)))
    return pts


def loft(name, sections, m, bevel=0):
    v = []
    for z, w, d, r in sections:
        v.extend((x, y, z) for x, y in contour(w, d, r))
    n = len(v) // len(sections)
    f = [list(reversed(range(n))), list(range(len(v) - n, len(v)))]
    for j in range(len(sections) - 1):
        for i in range(n):
            a = j * n + i
            b = j * n + (i + 1) % n
            f.append((a, b, b + n, a + n))
    return part(name, v, f, m, bevel)


def extrude(name, points, offset, mat, bevel=0):
    n = len(points)
    v = points + [tuple(Vector(p) + Vector(offset)) for p in points]
    f = [list(reversed(range(n))), list(range(n, 2 * n))]
    for i in range(n):
        j = (i + 1) % n
        f.append((i, j, n + j, n + i))
    return part(name, v, f, mat, bevel)


def slab(name, pos, size, m, r=0, axis="z", bevel=0):
    w, h, d = size
    pts = contour(w, h, r, 6) if r else [(w / 2, h / 2), (-w / 2, h / 2), (-w / 2, -h / 2), (w / 2, -h / 2)]
    o = extrude(name, [(x, y, -d / 2) for x, y in pts], (0, 0, d), m, bevel)
    o.location = pos
    if axis == "y":
        o.rotation_euler.x = pi / 2
    if axis == "x":
        o.rotation_euler = (pi / 2, 0, pi / 2)
    return o


def disc(name, pos, r, length, m, axis="y", bevel=0.15, n=40):
    pts = [(r * cos(i * 2 * pi / n), r * sin(i * 2 * pi / n), -length / 2) for i in range(n)]
    o = extrude(name, pts, (0, 0, length), m, bevel)
    o.location = pos
    if axis == "y":
        o.rotation_euler.x = pi / 2
    if axis == "x":
        o.rotation_euler.y = pi / 2
    return o


def tube(name, points, r, m, sides=7):
    v = []
    f = []
    for j, p in enumerate(points):
        z = (Vector(points[min(j + 1, len(points) - 1)]) - Vector(points[max(j - 1, 0)])).normalized()
        u = z.cross(Vector((0, 0, 1)) if abs(z.z) < 0.96 else Vector((0, 1, 0))).normalized()
        # Keep a constant axis for circular glyphs on vertical faces.
        if all(q[1] == points[0][1] for q in points):
            u = Vector((0, 1, 0))
        elif all(q[0] == points[0][0] for q in points):
            u = Vector((1, 0, 0))
        b = z.cross(u)
        for k in range(sides):
            a = k * 2 * pi / sides
            v.append(Vector(p) + r * (u * cos(a) + b * sin(a)))
            if j:
                prev = (j - 1) * sides + k
                h = (j - 1) * sides + (k + 1) % sides
                f.append((prev, h, h + sides, prev + sides))
    f.extend([tuple(reversed(range(sides))), tuple(range(len(v) - sides, len(v)))])
    return part(name, v, f, m)


def cut(obj, tool):
    bpy.context.view_layer.update()
    b = obj.modifiers.new("Pocket", "BOOLEAN")
    b.operation = "DIFFERENCE"
    b.solver = "EXACT"
    b.object = tool
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=b.name)
    bpy.data.objects.remove(tool, do_unlink=True)


def fillet(points, radius, samples=5):
    """Tangent fillets on a 2D profile, including re-entrant corners."""
    result = []
    pts = [Vector(p) for p in points]
    for i, p in enumerate(pts):
        a, b = pts[i - 1] - p, pts[(i + 1) % len(pts)] - p
        r = radius[i] if isinstance(radius, (list, tuple)) else radius
        half = a.angle(b) * 0.5
        d = min(float(r) / math.tan(half), min(a.length, b.length) * 0.48)
        center = p + (a.normalized() + b.normalized()).normalized() * (d / math.cos(half))
        start = p + a.normalized() * d - center
        end = p + b.normalized() * d - center
        sweep = math.atan2(start.cross(end), start.dot(end))
        for j in range(samples + 1):
            u = sweep * j / samples
            x, y = start
            result.append((center.x + x * cos(u) - y * sin(u), center.y + x * sin(u) + y * cos(u)))
    return result


def wall(name, path, low, high, mat, axis, bevel=0):
    """Extrude on the side, back or sole, in common millimetre coordinates."""
    if axis == "x":
        return extrude(name, [(low, u, v) for u, v in path], (high - low, 0, 0), mat, bevel)
    if axis == "y":
        return extrude(name, [(u, low, v) for u, v in path], (0, high - low, 0), mat, bevel)
    return extrude(name, [(u, v, low) for u, v in path], (0, 0, high - low), mat, bevel)


def perforate(obj, paths, axis, low, high):
    """One exact Blender Boolean per grille. No decals on the outer housing."""
    tools = [wall("Cutter", path, low, high, None, axis) for path in paths]
    bpy.ops.object.select_all(action="DESELECT")
    for t in tools:
        t.select_set(True)
    bpy.context.view_layer.objects.active = tools[0]
    if len(tools) > 1:
        bpy.ops.object.join()
    cut(obj, tools[0])
    assert len(obj.data.polygons) > 0, obj.name


def finish_cuts(obj, radius):
    # Keep the flat surface on each side of a louvre planar after the Boolean.
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=0.00005)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.normal_update()
    for f in bm.faces:
        f.smooth = True
    for edge in bm.edges:
        edge.smooth = edge.calc_face_angle(0) < 0.60
    bm.to_mesh(obj.data)
    bm.free()
    soften(obj, radius, 3)


def diamond(name, loc, axis, radius, length, teeth, rows, depth, mat):
    """Closed 3D diamond cut around a shaft. End teeth sit under the turned collars."""
    v, faces = [], []
    pitch = length / rows

    def point(u, t, r):
        a = t * 2 * pi / teeth
        x, y = r * cos(a), r * sin(a)
        return (x, y, u)

    # Each ring is shifted by half a pitch. The valley edges lie on two helical families.
    for i in range(rows + 1):
        for j in range(teeth):
            v.append(point(i * pitch - length * 0.5, j + (i % 2) * 0.5, radius))
    for i in range(1, rows):
        for j in range(teeth):
            a = (i - 1) * teeth + j
            b = i * teeth + (j - (i % 2)) % teeth
            c = (i + 1) * teeth + j
            d = i * teeth + (j + 1 - (i % 2)) % teeth
            k = len(v)
            v.append(point(i * pitch - length * 0.5, j + (1 - i % 2) * 0.5, radius + depth))
            for u, w in [(a, d), (d, c), (c, b), (b, a)]:
                faces.append((u, w, k))
    for j in range(teeth):
        n = (j + 1) % teeth
        faces.append((j, n, teeth + j))
        a = rows * teeth
        faces.append((a + n, a + j, a - teeth + (j + rows % 2) % teeth))
    faces.extend([tuple(reversed(range(teeth))), tuple(range(rows * teeth, (rows + 1) * teeth))])
    obj = part(name, v, faces, mat, smooth=False)
    obj.location = loc
    obj.rotation_euler = (0, pi / 2, 0) if axis == "x" else (pi / 2, 0, 0)
    return obj


def bolt(x, y, z, axis="y", sign=-1, r=1.32):
    # Shallow counterbore, ground steel rim and a six-lobe drive recess.
    def at(d):
        return (x + (axis == "x") * sign * d, y + (axis == "y") * sign * d, z + (axis == "z") * sign * d)

    disc("Countersink", at(-0.028), 1.2 * r, 0.20, gap, axis, 0.05, 28)
    disc("Torx", at(0.067), r, 0.22, socket, axis, 0.082, 28)
    path = []
    for i in range(36):
        t = i * pi / 18
        a = r * (0.54 + 0.097 * cos(6 * t))
        path.append((a * cos(t), a * sin(t)))
    o = wall("Socket", path, -0.03, 0.03, gap, axis)
    o.location = at(0.19)


def clean(mesh, tolerance):
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=tolerance)
    bmesh.ops.dissolve_degenerate(bm, dist=tolerance, edges=list(bm.edges))
    bm.to_mesh(mesh)
    bm.free()


def text(name, words, loc, width, rot, m, spacing=1.04, height=None):
    curve = bpy.data.curves.new(name, "FONT")
    curve.body = words
    curve.resolution_u = 12
    curve.align_x = "CENTER"
    curve.align_y = "CENTER"
    curve.space_character = spacing
    curve.extrude = 0.0011
    o = bpy.data.objects.new(name, curve)
    group.objects.link(o)
    o.rotation_euler = rot
    o.location = loc
    bpy.context.view_layer.update()
    geo = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    clean(geo, 0.000010)
    lower, upper = [Vector([fn(v.co[k] for v in geo.vertices) for k in range(3)]) for fn in (min, max)]
    sx = width / (upper.x - lower.x)
    sy = height / (upper.y - lower.y) if height else sx
    geo.transform(Matrix.Diagonal((sx, sy, sx, 1)) @ Matrix.Translation(-(lower + upper) * 0.5))
    bpy.data.objects.remove(o, do_unlink=True)
    o = bpy.data.objects.new(name, geo)
    group.objects.link(o)
    o.location = loc
    o.rotation_euler = rot
    geo.materials.append(m)
    objects.append(o)
    return o


# STEP axes transformed to X, -Y, 132-Z. Rebuild the housing as closed solids.
housing = loft("Body", [(15.5, 125, 125, 30), (232, 125, 125, 30)], alloy)
cut(housing, slab("cavity", (0, 0, 133), (111, 113, 168), None, 23))
opening = [
    (-90, 43.5),
    (-45, 43.5),
    (-39, 45),
    (-36, 47),
    (-18, 63),
    (-16, 66),
    (-15, 70),
    (-15, 194),
    (-16, 198),
    (-18, 201),
    (-36, 217),
    (-39, 219),
    (-45, 220.5),
    (-90, 220.5),
]
cut(housing, extrude("front cut", [(-80, y, z) for y, z in opening], (160, 0, 0), None))
# Aligned feature origins for both flanks. Local coordinates are (depth, height).
upper_ports = []
for i in range(4):
    u = -22 + 10.2 * i
    upper_ports.append(fillet([(u, 220), (u + 6.4, 220), (u + 15.8, 207.5), (u + 9.4, 207.5)], 1.13))
lower_ports = []
for i in range(3):
    u = -10.6 + 12.8 * i
    v = 91.4 - i * 12.8
    lower_ports.append(
        fillet([(u, 57.8), (u + 7.6, 57.8), (28.1, v - 2.5), (28.1, v), (u + v - 57.8, v)], 1.1)
    )
side_ports = upper_ports + lower_ports
# The upper exhaust forms an unbroken mirrored chevron. The lower stack has one slant.
rear_ports = []
for side in (-1, 1):
    for i in range(3):
        u = 1.2 + 9.5 * i
        rear_ports.append(
            fillet(
                [
                    (side * u, 225.7),
                    (side * (u + 5.7), 225.7),
                    (side * (u + 15.2), 215.2),
                    (side * (u + 9.5), 215.2),
                ],
                0.98,
            )
        )
rear_ports.append(fillet([(-6.5, 215.3), (0, 222.4), (6.5, 215.3)], 0.94))
for i in range(8):
    u = -30.8 + i * 7.15
    rear_ports.append(fillet([(u, 41.6), (u + 4.7, 41.6), (u + 12.1, 29.6), (u + 7.4, 29.6)], 0.91))
for sign in (-1, 1):
    perforate(housing, side_ports, "x", sign * 58.15, sign * 66.0)
# Turn the bottom bank into a single inset, so the grille terminates at two neat ends.
rear_frame = [(x, z + 35.6) for x, z in contour(65, 16.46, 2.81)]
perforate(housing, rear_ports[:7] + [rear_frame], "y", 58.6, 66.0)
finish_cuts(housing, 0.41)
# Dark perforation backers sit behind the shell, leaving visible machined return walls.
for sign in (-1, 1):
    for path in side_ports:
        wall("Intake baffle", path, sign * 58.1, sign * 62.08, port, "x")
rear_grid = wall(
    "Rear louvre frame", [(x, z + 35.6) for x, z in contour(64.23, 15.9, 2.54)], 59.34, 62.23, alloy, "y"
)
perforate(rear_grid, rear_ports[7:], "y", 58.55, 64)
finish_cuts(rear_grid, 0.228)
wall("Rear louvre backing", rear_frame, 58.4, 59.69, port, "y")
for path in rear_ports:
    wall("Exhaust baffle", path, 58.55, 61.74, port, "y")

loft("Top reveal", [(231.9, 124, 124, 29.5), (233, 124, 124, 29.5)], rubber)
loft(
    "Crown",
    [(232.75, 125, 125, 30), (234, 125, 125, 30), (243.6, 115.6, 115.6, 25.3), (244.5, 113, 113, 24)],
    alloy,
    0.38,
)
loft("Lower seal", [(14.85, 124, 124, 29.6), (15.7, 124, 124, 29.6)], gap)
skirt = loft(
    "Lower skirt",
    [(3, 110, 110, 22.5), (6.4, 117, 117, 26), (13, 124.6, 124.6, 29.8), (15.13, 125, 125, 30)],
    panel,
)
front_slot = fillet([(-29.25, 11.39), (29.25, 11.39), (26.8, 5.43), (-26.8, 5.43)], 2.05, 8)
perforate(skirt, [front_slot], "y", -66.0, -53.5)
finish_cuts(skirt, 0.43)
wall("Plinth air return", front_slot, -56.45, -53.35, port, "y")
base = loft("Base plate", [(0.7, 105, 105, 21), (3, 110, 110, 22.5)], panel)
for side in [-1, 1]:
    for t in [-1, 1]:
        for name, r, z, thickness, material in [
            ("Foot surround", 8.72, 1.0, 0.97, carrier),
            ("Foot isolation ring", 7.95, 0.87, 1.05, gap),
            ("Foot", 7.3, 0.95, 1.29, rubber),
            ("Foot pad", 5.99, 0.59, 0.64, button),
        ]:
            disc(name, (side * 38, t * 38, z), r, thickness, material, "z", 0.17, 44)
        # Rubber tread ring is on the ground plane. The recessed centre is non-contact.
        tread = disc("Tread", (side * 38, t * 38, 0.195), 6.25, 0.39, rubber, "z", 0, 48)
        cut(tread, disc("Heel cut", (side * 38, t * 38, 0.08), 4.78, 1, None, "z", 0, 48))
        finish_cuts(tread, 0.105)
        disc("Foot hub", (side * 38, t * 38, 0.27), 1.94, 0.083, gap, "z", 0.021, 28)
        bolt(side * 28, t * 28, 0.55, "z", -1, 1.19)
for x, y, lens in [(0, -43, front_rgb), (0, 43, rear_rgb), (-43, 0, left_rgb), (43, 0, right_rgb)]:
    # Machined pocket, recessed dark seal and domed diffuser. Foot pads stay lowest.
    def window(name, z, length, width, depth, material, bevel=0):
        size = (width, length, depth) if x else (length, width, depth)
        return slab(name, (x, y, z), size, material, width * 0.49, "z", bevel)

    cut(base, window("RGB pocket", 0.8, 53, 12.6, 2.4, None))
    window("Lens seal", 1.23, 52.8, 12.4, 1.78, black, 0.32)
    window("Lens aperture", 0.77, 50.5, 10.1, 1.05, gap, 0.23)
    window("Diffuser " + lens.name, 0.73, 48.2, 8.2, 1.12, lens, 0.46)
# A real nine-slot louvred bottom plate with four separate anti-slip feet.
sole_slots = [[(u, v + i * 5.08) for u, v in contour(43.7, 2.87, 1.40, 7)] for i in range(-4, 5)]
perforate(base, sole_slots, "z", -0.5, 2.25)
finish_cuts(base, 0.25)
sole = slab("Bottom grille", (0, 0, 0.66), (54, 52, 0.88), carrier, 6.2, "z")
perforate(sole, sole_slots, "z", -1, 2.9)
finish_cuts(sole, 0.24)
for path in sole_slots:
    wall("Sole light trap", path, 1.85, 2.28, port, "z")


def side_light(side, mat, margin, offset):
    """Sweep a rounded light guide around the curved, sloping base corners."""
    verts = []
    faces = []
    for i in range(-32, 33):
        angle = max(0, abs(i) - 12) * (1.10 + margin * 0.04) / 20
        roll = 2.5 * (1 - math.sqrt(1 - (max(0, abs(i) - 28) / 4) ** 2))
        zmin, zmax = 4.5 + roll - margin, 11.7 - roll + margin
        for z, inset in [(zmin, 0), (zmax, 0), (zmax, 0.9), (zmin, 0.9)]:
            radius = np.interp(z, [3, 6.4, 13], [22.5, 26, 29.8]) + offset - inset
            x = side * (32.5 + radius * cos(angle))
            y = 32.5 * max(-1, min(1, i / 12)) + math.copysign(radius * sin(angle), i)
            verts.append((x, y, z))
        if i > -32:
            for j in range(4):
                a = (i + 31) * 4 + j
                b = (i + 31) * 4 + (j + 1) % 4
                faces.append((a, b, b + 4, a + 4))
    faces.extend([(3, 2, 1, 0), tuple(range(len(verts) - 4, len(verts)))])
    part("Edge guide " + mat.name, verts, faces, mat, 0.16)


for side, mat in zip([-1, 1], edges):
    side_light(side, black, 1.1, 0.98)
    side_light(side, mat, 0, 1.42)

group = collection("02   ·   Optical bay")
# Machined rear wall, wraparound smoked cover and a separate live LCD.
slab("Cavity rear", (0, 49, 132), (109, 167, 6), shadow, 11, "y", 1)
for side in [-1, 1]:
    slab("Cavity side", (side * 53.6, 16, 132), (70, 164, 3.5), interior, 5, "x", 0.8)
    slab("Side return", (side * 52, 39, 132), (21, 160, 4), shadow, 4, "x", 0.65)
    slab("Rear reveal", (side * 48, 45.3, 132), (10, 157, 2), interior, 4, "y", 0.65)
    slab("Glazing rail", (side * 48, -40, 132), (7, 163, 7), black, 3, "y", 1)
    slab("Fine brightwork", (side * 50.1, -43.8, 132), (0.85, 153, 0.64), ti, 0.35, "y")
    slab("Amber datum", (side * 50.1, -44.2, 132), (0.76, 52, 0.4), orange, 0.3, "y")
slab("Lower mask", (0, -44, 49.15), (100, 11.4, 3.5), black, 3, "y", 0.4)
slab("Upper mask", (0, -44, 215.4), (100, 12.5, 3.5), black, 3, "y", 0.4)
for z, mat in [(51.05, ground), (212.3, ceiling)]:
    slab("Lightwell", (0, 1, z), (106, 91, 3.4), interior, 13, "z", 0.8)
    disc("Illuminated ring", (0, 0, z + (1.8 if z < 100 else -1.8)), 40, 0.4, mat, "z", 0.09, 88)
    disc(
        "Diffuser", (0, 0, z + (2.1 if z < 100 else -2.1)), 37.87, 0.4, diffusers[int(z > 100)], "z", 0.06, 88
    )
    slab("Light pipe", (0, -42, z), (82, 1.1, 0.73), mat, 0.5, "y")
front = [(-59.4, -14), (-59.4, -32)]
for i in range(1, 19):
    a = pi + i * pi / 36
    front.append((-32 + 27.4 * cos(a), -32 + 27.4 * sin(a)))
for i in range(19):
    a = -pi / 2 + i * pi / 36
    front.append((32 + 27.4 * cos(a), -32 + 27.4 * sin(a)))
front.append((59.4, -14))
verts = [(x, y, z) for x, y in front for z in (43.4, 220.6)]
cover = part(
    "Shield", verts, [(i, i + 2, i + 3, i + 1) for i in range(0, len(verts) - 2, 2)], glass, smooth=False
)
for f in cover.data.polygons:
    f.use_smooth = True
for side in [-1, 1]:
    slab("Glazing bead", (side * 60, -15.7, 132), (1.8, 127, 2), black, 0.75, "x", 0.45)
    for z, height in [(88, 24), (132, 36), (176, 24)]:
        slab("Window accent", (side * 61.12, -15.8, z), (1.33, height, 0.61), grip, 0.56, "x", 0.18)
# Black reveal around the top and bottom edges of the curved shield, inside the glazing.
for z in (45.0, 218.9):
    lip_profile = [(x * 0.996, y * 0.996) for x, y in front] + [
        (x * 0.951, y * 0.951) for x, y in reversed(front)
    ]
    wall("Canopy seal", lip_profile, z - 1.6, z + 1.6, black, "z", 0.21)
    slab("Glass backer", (0, -29, z), (112, 57.5, 2.77), rubber, 22.77, "z", 0.22)
# Default 600:1024 logical aspect, independently switchable to DWG active width.
display = part(
    "Screen",
    [(x, -42.8, z) for x, z in [(-45.18, 54.895), (45.18, 54.895), (45.18, 209.105), (-45.18, 209.105)]],
    [(0, 1, 2, 3)],
    lcd,
    smooth=False,
)
uv = display.data.uv_layers.new(name="Display")
for i, p in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]):
    uv.data[i].uv = p
text("Wordmark", "TIMESCUBE", (0, -45.82, 48.1), 36, (pi / 2, 0, 0), white, 1.6)

group = collection("03   ·   User controls")
for side in [-1, 1]:
    x = side * 27.5
    btn = "Back" if side < 0 else "Power"
    slab(btn, (x, -62.3, 29.9), (17, 17, 1.6), gap, 4, "y", 0.35)
    slab(btn, (x, -64, 29.9), (16.2, 16.2, 3.7), black, 3.8, "y", 0.92)
    slab(btn, (x, -65.79, 29.9), (15.69, 15.69, 2.12), orange if side > 0 else button, 3.65, "y", 0.96)
    bolt(38 * side, -62.06, 30, r=1.10)


# Thin planar ink inlays. Keep their surfaces parallel to the button face.
def ink_line(name, path, y, weight, mat):
    points = [Vector(t) for t in path]
    pair = []
    for i, p in enumerate(points):
        t = points[min(i + 1, len(points) - 1)] - points[max(0, i - 1)]
        n = Vector((-t.y, t.x)).normalized() * (weight / 2)
        pair.append((tuple(p + n), tuple(p - n)))
    outline = [a for a, _ in pair] + [b for _, b in reversed(pair)]
    wall(name, outline, y - 0.032, y + 0.032, mat, "y")
    for p in (points[0], points[-1]):
        disc(name, (p.x, y, p.y), weight / 2, 0.065, mat, "y", 0, 20)


ink_line("BackMark", [(-28.79, 33.3), (-31.13, 31.04), (-28.79, 28.94)], -66.872, 0.67, white)
back_arc = [(-26.37 + 1.97 * cos(t), 29.07 + 1.97 * sin(t)) for t in np.linspace(pi / 2, -pi / 2, 29)]
ink_line("BackMark", [(-30.86, 31.04)] + back_arc + [(-28.92, 27.1)], -66.881, 0.72, white)
for y in (-66.879, 66.326):
    x, z, material = (27.5, 29.9, white) if y < 0 else (0, 161, orange)
    arc = [(x + 3.20 * sin(a), z + 3.20 * cos(a)) for a in np.linspace(0.70, 2 * pi - 0.70, 56)]
    ink_line("PowerMark", arc, y, 0.67, material)
    ink_line("PowerMark", [(x, z + 3.94), (x, z + 0.49)], y, 0.7, material)
# Concentric turned bezel and an actual diamond-cut silver barrel. The orange line is at the seat.
for y, r, h, m, bevel in [
    (-62.61, 12.34, 1.42, gap, 0.23),
    (-63.33, 11.95, 0.86, carrier, 0.18),
    (-64.04, 11.51, 1.20, halo, 0.22),
    (-64.79, 11.07, 0.85, gap, 0.19),
    (-65.30, 10.83, 0.89, machined, 0.14),
    (-68.87, 10.3, 6.85, ti, 0.14),
    (-72.22, 10.86, 0.9, machined, 0.17),
    (-72.83, 10.66, 0.57, rim, 0.11),
    (-73.23, 10.15, 0.47, lip, 0.09),
    (-73.47, 9.90, 0.54, machined, 0.11),
    (-73.81, 9.53, 0.45, rim, 0.14),
    (-74.10, 8.96, 0.42, gap, 0.12),
    (-74.32, 8.69, 0.52, button, 0.21),
]:
    disc("Knob", (0, y, 29.9), r, h, m, "y", bevel, 80)
diamond("Knurl", (0, -68.79, 29.9), "y", 10.55, 7.38, 60, 14, 0.25, machined)
slab("Index", (0, -74.60, 36.03), (0.61, 3.85, 0.14), white, 0.24, "y", 0.04)
# Angled control surround follows the same datum as the vent above it.
for x0, x1, margin, m in [(62.22, 62.83, 0.0, carrier), (62.77, 63.15, 0.67, rubber)]:
    outline = [
        (-33 + margin, 17.5 + margin),
        (29.8 - margin, 17.5 + margin),
        (29.8 - margin, 42.7 - margin),
        (-19 + margin, 42.7 - margin),
        (-33 + margin, 28.7 - margin),
    ]
    wall("Encoder well", fillet(outline, (4.6, 4.8, 4.8, 3.1, 3.1)), x0, x1, m, "x", 0.16)
for x, r, h, m in [
    (63.7, 10, 1.2, gap),
    (65.2, 9.5, 3.1, panel),
    (67, 8.9, 0.86, rim),
    (67.5, 8.3, 0.64, ti),
]:
    disc("Dimmer", (x, -9.1, 29.9), r, h, m, "x", 0.2, 56)
for i in range(-5, 6):
    slab(
        "DimmerRidge",
        (67.88, -9.1 + i * 1.27, 29.9),
        (0.38, 2 * math.sqrt(60 - (i * 1.27) ** 2), 0.29),
        rim,
        0.15,
        "x",
    )
slab("LampKey", (64, 18.4, 29.9), (16, 16, 3.3), black, 3, "x", 0.85)
tube(
    "LampGlyph",
    [(65.73, 18.4 + 2.18 * sin(a), 29.9 + 2.18 * cos(a)) for a in np.linspace(0, pi * 2, 28)],
    0.29,
    white,
)
for i in range(8):
    tube(
        "LampGlyph",
        [(65.73, 18.4 + t * sin(i * pi / 4), 29.9 + t * cos(i * pi / 4)) for t in [3.4, 4.8]],
        0.27,
        white,
    )

group = collection("04   ·   Rails & bumpers")
# Four wedge-shaped towers. The sloping facets are milled from the same profile.
slab("Roof insert", (0, 0, 244.57), (102, 102, 0.81), panel, 21, "z", 0.22)
slab("Roof tray", (0, 0, 244.97), (90, 92, 1.08), lip, 15, "z", 0.33)
slab("Ceramic cap", (0, 0, 245.50), (88.6, 90.6, 1.17), alloy, 14.4, "z", 0.36)


def mount(sx, sy):
    base = Vector((sx * 39.8, sy * 26.0, 0))
    u = Vector((sx * 0.75, sy * math.sqrt(1 - 0.75**2), 0))
    v = Vector((-u.y, u.x, 0))
    up = Vector((0, 0, 1))

    def pos(a, b, z):
        return base + u * a + v * b + up * z

    pad = slab("Bridge pad", pos(1, 0, 245.23), (28, 25.3, 1.49), rubber, 5.7, "z", 0.57)
    pad.rotation_euler.z = math.atan2(u.y, u.x)
    profile = [(-12.2, 245.45), (14, 245.45), (14, 247.0), (2.5, 258.5), (-6.6, 258.5), (-10.3, 255.4)]
    front = [pos(d, -11, z) for d, z in profile]
    boss = extrude("Shoulder", front, v * 22, carrier)
    normal = (u + up).normalized()
    tangent = (up - u).normalized()
    center = pos(8.41, 0, 252.59)

    def face(name, distance, w, h, depth, radius, material, bevel=0):
        outline = fillet([(-w / 2, -h / 2), (w / 2, -h / 2), (w * 0.395, h / 2), (-w * 0.395, h / 2)], radius)
        return extrude(
            name,
            [center + v * x + tangent * y + normal * distance for x, y in outline],
            normal * depth,
            material,
            bevel,
        )

    cut(boss, face("Carriage pocket", -3.3, 17, 12.25, 4.2, 1.95, None))
    cut(boss, disc("Fastener pocket", pos(-2.2, 0, 258.35), 1.57, 1.7, None, "z", 0, 36))
    finish_cuts(boss, 0.38)
    face("Grip insert", -3.36, 16.77, 12.15, 1.04, 1.88, gap, 0.38)
    face("Grip cushion", -2.53, 14.91, 10.55, 0.61, 1.49, rubber, 0.28)
    bolt(*pos(-2.2, 0, 257.60), "z", 1, 1.12)


for sy in (-1, 1):
    y = sy * 26
    for side in (-1, 1):
        mount(side, sy)
        disc("Retention collar", (side * 29.57, y, 252.99), 5.42, 10.94, black, "x", 0.33, 56)
        disc("Rail spacer", (side * 24.86, y, 252.99), 5.55, 1.45, rubber, "x", 0.14, 56)
        disc("Turned end", (side * 22.89, y, 252.99), 5.17, 2.81, grip, "x", 0.18, 64)
        disc("Lathe glint", (side * 23.74, y, 252.99), 5.16, 0.19, orange, "x", 0.04, 64)
        disc("Relief line", (side * 21.46, y, 252.99), 4.97, 0.33, lip, "x", 0.05, 64)
    diamond("Carry rail", (0, y, 252.99), "x", 4.87, 43.68, 34, 94, 0.185, grip)
for y in (-26, 26):
    slab("Grip shadow", (0, y, 246.15), (59.2, 18.2, 0.67), panel, 6.1, "z", 0.28)
# A recessed amber light bar sits flush in a graphite slot below the front shoulder.
slab("Status recess", (0, -62.4, 226.6), (60, 5.65, 1.13), lip, 2.61, "y", 0.39)
slab("Status rail", (0, -62.89, 226.6), (57.55, 3.96, 1.0), grip, 1.94, "y", 0.31)
rail_core = finish("Light filament", "ff9c32", 0.12, 0.28, 2.75)
slab("PowerLed", (0, -63.30, 226.6), (52.6, 1.71, 0.48), halo, 0.81, "y", 0.18)
slab("LED core", (0, -63.54, 226.6), (50.83, 0.71, 0.13), rail_core, 0.34, "y", 0.055)

group = collection("05   ·   Flanks & service door")
# A single die profile in the two local YZ planes. The only handed parts are graphics and controls.
for sign in (-1, 1):

    def flank(name, path, low, high, mat, bevel=0):
        return wall(name, path, sign * low, sign * high, mat, "x", bevel)

    def waist(d):
        return fillet(
            [
                (-12.1 + d, 69.6 + d),
                (-8.4 - d * 0.42, 69.6 + d),
                (20.1 - d * 0.42, 98.1 + d),
                (30.9 - d, 98.1 + d),
                (30.9 - d, 199.6 - d),
                (-12.1 + d, 199.6 - d),
            ],
            (2.9, 2.15, 3.55, 4.4, 4.69, 4.69),
            8,
        )

    flank("Flank gasket", waist(0), 62.26, 62.74, lip, 0.084)
    flank("Flank cover", waist(0.39), 62.63, 62.98, alloy, 0.145)
    # Shallow oblique emboss with a separate perimeter bevel.
    path = fillet([(-4.5, 151.6), (23.8, 179.9), (23.8, 182.5), (-4.5, 154.2)], 0.85)
    flank("Emboss", path, 62.945, 63.138, alloy, 0.084)
    for y, z in [(-6.96, 193.6), (25.5, 193.6), (-7.12, 77.65), (25.5, 104.6)]:
        bolt(sign * 62.98, y, z, "x", sign, 1.53)
    for y in (-27.2, 29.3):
        bolt(sign * 62.51, y, 219.6, "x", sign, 0.99)
    if sign == 1:
        rot = (pi / 2, 0, pi / 2)
        text("Edition", "01", (63.07, 8.68, 136.7), 21.42, rot, ink, 1.06, 17.8)
        text("Model tag", "TIMESCUBE", (63.07, 8.68, 122.11), 24.28, rot, ink, 1.034, 3.32)
        for y, width, m in [(0.2, 7.6, orange), (8.86, 6.54, ti)]:
            slab("ID marker", (63.045, y, 115.35), (width, 1.31, 0.184), m, 0.61, "x", 0.065)

# Continuous mould parting lines run around both rear corner radii, without floating ends.
for z, start_y in [(202.03, -18.95), (51.95, -30.2)]:
    points = [(62.52, start_y, z)]
    for s in (1, -1):
        for j in range(19):
            a = (j / 18 + (1 if s < 0 else 0)) * pi / 2
            points.append((s * 32.5 + 30.02 * cos(a), 32.5 + 30.02 * sin(a), z))
    points.append((-62.52, start_y, z))
    tube("Parting line", points, 0.109, lip, 8)

# Rear access hatch with a real dark joint, paired orange hinge spindles and one rear power key.
for y, w, h, m in [(62.33, 89.9, 126.5, rubber), (62.87, 88.9, 125.5, panel), (63.36, 88.34, 125.0, alloy)]:
    slab("Service hatch", (0, y, 129.6), (w, h, 1.1), m, 7.6, "y", 0.41)
for x in (-38.7, 38.7):
    for z in (73.4, 185.8):
        bolt(x, 63.95, z, "y", 1, 1.49)
    for z in (36, 221):
        bolt(x, 61.97, z, "y", 1, 1.25)
# Preserve the interface without obstructing the lower air slots.
slab("USB surround", (0, 62.53, 23.98), (13.4, 5.3, 1.16), carrier, 2.52, "y", 0.28)
slab("USB C", (0, 63.15, 23.98), (9.12, 3.41, 0.53), gap, 1.67, "y", 0.16)
slab("Connector", (0, 63.44, 23.98), (6.78, 0.71, 0.41), ti, 0.33, "y")
slab("Rear power", (0, 64.8, 161), (18.8, 18.8, 3), button, 3.4, "y", 0.92)
for x in (-44, -36.6):
    disc("Hatch rail", (x, 67.5, 132), 2.65, 72, grip, "z", 0.28)
    for z in (99.7, 164.3):
        disc("Hinge ferrule", (x, 67.5, z), 2.93, 2.45, orange, "z", 0.19)
for z in (96, 168):
    slab("Latch", (-40.3, 65.9, z), (19.1, 10.7, 10.6), black, 2, "y", 0.78)
    for x in (-44, -36.6):
        bolt(x, 71.24, z, "y", 1, 1.06)

# Freeze evaluated bevels before export and project coating texture in object space.
bpy.context.view_layer.update()
deps = bpy.context.evaluated_depsgraph_get()
for o in objects:
    if o.modifiers:
        evaluated = bpy.data.meshes.new_from_object(o.evaluated_get(deps))
        o.modifiers.clear()
        o.data = evaluated
    mesh = o.data
    if o == housing or o.name.startswith("Shoulder"):
        clean(mesh, 0.00055)
    if mesh.materials[0] in edges:
        uv = mesh.uv_layers.new(name="Edge spectrum")
        for loop in mesh.loops:
            v = mesh.vertices[loop.vertex_index].co
            uv.data[loop.index].uv = (0.5 + v.y / 122, 0.5)
    if mesh.materials[0] in (alloy, port):
        lattice = mesh.materials[0] == port
        period = (6.32, 0.79 * 4 * math.sqrt(3)) if lattice else (46, 46)
        uv = mesh.uv_layers.new(name="Expanded metal" if lattice else "Satin grain")
        for f in mesh.polygons:
            axis = max(range(3), key=lambda i: abs(f.normal[i]))
            for j in f.loop_indices:
                pos = mesh.vertices[mesh.loops[j].vertex_index].co
                uv.data[j].uv = (pos[(axis + 1) % 3] / period[0], pos[(axis + 2) % 3] / period[1])
    mesh.transform(Matrix.Scale(0.001, 4))
    o.location *= 0.001
    if o.name in retained:
        # Preserve the exact approved Blender parts, including the native UV layout.
        old = retained.pop(o.name)
        assert len(old.data.vertices) == len(mesh.vertices), o.name
        assert max((v.co - u.co).length for v, u in zip(old.data.vertices, mesh.vertices)) < 1e-7
        assert (o.location - old.location).length < 1e-7
        old.data.materials.append(mesh.materials[0])
        o.data = old.data
        o["source_part"] = "v2"
        bpy.data.objects.remove(old, do_unlink=True)
    o.select_set(True)
assert not retained
bpy.context.view_layer.update()
# Batch static details by finish on disposable copies; retain editable parts in the .blend.
groups = defaultdict(list)
for o in objects:
    o.select_set(False)
    name = o.name.split(".")[0]
    tag = {
        "PowerMark": "Power",
        "BackMark": "Back",
        "Knurl": "Knob",
        "Index": "Knob",
        "LampGlyph": "LampKey",
        "DimmerRidge": "Dimmer",
        "Rear power": "Power",
    }.get(name, name)
    if tag not in ["Screen", "Shield", "Knob", "Back", "Power", "LampKey", "Dimmer", "Body"]:
        tag = "Trim"
    groups[(tag, o.data.materials[0].name)].append(o)
copies = []
for (tag, material), parts in groups.items():
    for part_obj in parts:
        obj = part_obj.copy()
        obj.data = part_obj.data.copy()
        scene.collection.objects.link(obj)
        obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    if len(parts) > 1:
        bpy.ops.object.join()
    if tag in ("Screen", "Shield", "Body"):
        parts[0].name = "Source " + tag
        obj.name = tag
    else:
        obj.name = tag + "_" + material.replace(" ", "")
    obj.select_set(False)
    # Appending v2 can change the numeric suffixes Blender assigns to copied meshes.
    obj.data.name = "Surface " + obj.name
    copies.append(obj)
for obj in copies:
    obj.select_set(True)
bpy.ops.export_scene.gltf(
    filepath=str(out / "TimesCube.glb"),
    export_format="GLB",
    use_selection=True,
    export_yup=True,
    export_materials="EXPORT",
    export_texcoords=True,
    export_normals=True,
    export_extras=False,
)
for obj in copies:
    bpy.data.objects.remove(obj, do_unlink=True)
for tag in ("Screen", "Shield", "Body"):
    bpy.data.objects["Source " + tag].name = tag
bpy.ops.outliner.orphans_purge(do_recursive=True)
print("Exported", len(objects), "parts")
if opts.preview:
    poster = bpy.data.images.load(str(Path(opts.preview).resolve()))
    assert tuple(poster.size) == (600, 1024)
    poster.pack()
    poster.filepath = "//Display.png"
    lcd.node_tree.nodes.clear()
    surface = lcd.node_tree.nodes.new("ShaderNodeOutputMaterial")
    glow = lcd.node_tree.nodes.new("ShaderNodeEmission")
    tile = lcd.node_tree.nodes.new("ShaderNodeTexImage")
    tile.image = poster
    tile.location = (-510, 0)
    glow.location = (-205, 0)
    glow.inputs["Strength"].default_value = 1.55
    lcd.node_tree.links.new(tile.outputs["Color"], glow.inputs["Color"])
    lcd.node_tree.links.new(glow.outputs[0], surface.inputs[0])
# The reference collection is only added to the local Blender project AFTER glTF export.
if opts.cad:
    group = collection("90   ·   STEP reference (LOCAL ONLY)")
    source = json.loads(Path(opts.cad).read_text(encoding="utf8"))
    assert len(source["meshes"]) == 44
    for i, p in enumerate(source["meshes"]):
        pts = np.array(p["attributes"]["position"]["array"]).reshape((-1, 3))
        pts[:, 1] *= -1
        pts[:, 2] = 132 - pts[:, 2]
        faces = np.array(p["index"]["array"]).reshape((-1, 3))
        obj = part("CAD-%02d" % i, (pts * 0.001).tolist(), faces.tolist(), None, smooth=False)
        obj.display_type = "WIRE"
    group.hide_render = True
    group.hide_viewport = True
group = collection("06   ·   Product studio")
scene.world = bpy.data.worlds.new("Charcoal studio")
scene.world.color = (0.011, 0.012, 0.016)


def aim(o, target=(0, 0, 0.13)):
    o.rotation_euler = (Vector(target) - o.location).to_track_quat("-Z", "Y").to_euler()


def light(name, loc, width, height, watts, rgb):
    data = bpy.data.lights.new(name, "AREA")
    data.shape = "RECTANGLE"
    data.size = width
    data.size_y = height
    data.energy = watts
    data.color = rgb
    o = bpy.data.objects.new(name, data)
    group.objects.link(o)
    o.location = loc
    aim(o)


for args in [
    ("Softbox", (-0.29, -0.33, 0.48), 0.29, 0.43, 3.45, (1, 0.935, 0.88)),
    ("Strip", (0.32, -0.14, 0.28), 0.081, 0.45, 1.85, (0.88, 0.93, 1)),
    ("Rim", (-0.18, 0.24, 0.32), 0.31, 0.074, 2.45, (0.66, 0.83, 1)),
    ("Top", (0.08, 0.12, 0.49), 0.245, 0.163, 1.49, (1, 0.86, 0.72)),
    ("Bottom softbox", (0.095, -0.09, -0.235), 0.245, 0.143, 1.56, (0.88, 0.93, 1)),
    ("Front fill", (-0.11, -0.41, 0.18), 0.19, 0.26, 0.57, (1, 0.92, 0.86)),
]:
    light(*args)
cam = bpy.data.cameras.new("Lens")
cam.lens = 83
scene.camera = bpy.data.objects.new("Product camera", cam)
group.objects.link(scene.camera)
scene.camera.location = (0.365, -0.659, 0.302)
aim(scene.camera)
scene.render.engine = "CYCLES"
scene.cycles.samples = 64
scene.cycles.max_bounces = 6
scene.cycles.use_denoising = True
scene.render.resolution_percentage = 100
# Keep the unlit camera background separate from reflections. The floor is studio-only.
floor_mat = finish("Smoked basalt", "252629", 0.19, 0.43)
bpy.ops.mesh.primitive_plane_add(size=120, location=(0, 0, -0.00006))
floor = bpy.context.object
floor.name = "Studio floor"
for c in list(floor.users_collection):
    c.objects.unlink(floor)
group.objects.link(floor)
floor.data.materials.append(floor_mat)
floor.hide_set(True)
floor.visible_shadow = False
floor.visible_diffuse = False
floor.visible_glossy = True
floor.hide_render = False
for material, source, strength, height in [(alloy, tex, 0.21, 0.000046), (port, filter_map, 0.44, 0.00018)]:
    tree = material.node_tree
    source.location = (-790, 290)
    bump = tree.nodes.new("ShaderNodeBump")
    bump.location = (-280, -90)
    bump.inputs["Strength"].default_value = strength
    bump.inputs["Distance"].default_value = height
    tree.links.new(source.outputs["Color"], bump.inputs["Height"])
    tree.links.new(bump.outputs["Normal"], tree.nodes["Principled BSDF"].inputs["Normal"])
# Use a smooth Fresnel blend on the canopy in the Blender studio only. WebGL uses the exported shield.
t = glass.node_tree
sh = t.nodes.get("Principled BSDF")
sh.inputs["Alpha"].default_value = 1.0
sh.inputs["Base Color"].default_value = color("445262")
sh.inputs["Roughness"].default_value = 0.14
tr = t.nodes.new("ShaderNodeBsdfTransparent")
fr = t.nodes.new("ShaderNodeFresnel")
fr.inputs["IOR"].default_value = 1.37
mix = t.nodes.new("ShaderNodeMixShader")
t.links.new(fr.outputs[0], mix.inputs[0])
t.links.new(tr.outputs[0], mix.inputs[1])
t.links.new(sh.outputs[0], mix.inputs[2])
t.links.new(mix.outputs[0], t.nodes.get("Material Output").inputs["Surface"])
mix.location = (400, 80)
tr.location = (80, 480)
fr.location = (80, 610)
t.nodes.get("Material Output").location = (620, 80)

scene.render.resolution_x = 1480
scene.render.resolution_y = 1740
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
bpy.ops.object.select_all(action="DESELECT")
bpy.context.view_layer.objects.active = housing
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == "VIEW_3D":
            s = area.spaces.active
            s.overlay.show_overlays = False
            s.shading.color_type = "MATERIAL"
            s.region_3d.view_distance = 0.49
            s.region_3d.view_location = (0, 0, 0.13)
            s.region_3d.view_rotation = scene.camera.rotation_euler.to_quaternion()
            s.clip_start = 0.0005
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(out / "TimesCube.blend"))
if opts.render:
    scene.render.filepath = str(out / "Studio.png")
    bpy.ops.render.render(write_still=True)
