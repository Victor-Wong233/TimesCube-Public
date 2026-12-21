"""Blender/Cycles product proof cameras. All images are rendered from the same source scene."""

import argparse
import sys
from pathlib import Path

import bpy
from mathutils import Vector

p = argparse.ArgumentParser()
p.add_argument("folder", type=Path)
p.add_argument("angles", nargs="*")
p.add_argument("--scale", type=int, default=100)
p.add_argument("--samples", type=int, default=36)
p.add_argument("--gpu", action="store_true")
p.add_argument("--prefix", default="")
args = p.parse_args(sys.argv[sys.argv.index("--") + 1 :])
work = args.folder.resolve()
bpy.ops.wm.open_mainfile(filepath=str(work / "TimesCube.blend"), load_ui=False)
s = bpy.context.scene
cam = s.camera
if args.gpu:
    gpu = bpy.context.preferences.addons["cycles"].preferences
    gpu.compute_device_type = "OPTIX"
    gpu.refresh_devices()
    for d in gpu.devices:
        d.use = d.type == "OPTIX"
    if any(d.use for d in gpu.devices):
        s.cycles.device = "GPU"
s.render.threads_mode = "FIXED"
s.render.threads = 6
s.cycles.samples = args.samples
s.cycles.max_bounces = 6
s.cycles.use_denoising = True
s.cycles.use_adaptive_sampling = True
s.cycles.adaptive_threshold = 0.015
s.render.use_persistent_data = True
s.render.resolution_percentage = args.scale
s.render.image_settings.file_format = "PNG"
s.render.image_settings.color_mode = "RGB"
s.render.film_transparent = False
cam.data.clip_start = 0.001
cam.data.dof.use_dof = False
center = (0, 0, 129.4)
shots = {
    "Perspective": ((385, -658, 303), (0, 0, 124), 85, 1600, 1880),
    "Hero": ((301, -648, 322), (0, 0, 124), 78, 1600, 1880),
    "Front": ((0, -800, 129.4), center, -293, 990, 1680),
    "Right": ((800, 0, 129.4), center, -293, 990, 1680),
    "Left": ((-800, 0, 129.4), center, -293, 990, 1680),
    "Rear": ((0, 800, 129.4), center, -293, 990, 1680),
    "Top": ((0, 0, 800), center, -168, 1250, 1250),
    "Bottom": ((0, 0, -800), center, -168, 1250, 1250),
    "Handle": ((103, -259, 329), (3, -25, 242), 76, 1560, 800),
    "Control": ((102, -241, 87), (0, -64, 28), 73, 1560, 860),
    "Lower": ((284, -100, 112), (61, 0, 59.5), 61, 1360, 1160),
    "Air": ((297, -103, 249), (60, -1, 206), 86, 1560, 900),
    "Back": ((-196, 383, 213), (0, 0, 126), 46, 1200, 1660),
    "RearVent": ((-112, 323, 70), (0, 62, 45), 76, 1440, 930),
    "Feet": ((186, -95, -349), (0, 0, 7), 74, 1440, 1150),
    "Rail": ((126, -253, 316), (9, -25, 248), 102, 1540, 820),
}
for name in args.angles or shots:
    loc, target, lens, x, y = shots[name]
    bpy.data.objects["Studio floor"].hide_render = name not in {
        "Perspective",
        "Hero",
        "Control",
        "Back",
        "Lower",
    }
    cam.location = Vector(loc) * 0.001
    cam.rotation_euler = (Vector(target) * 0.001 - cam.location).to_track_quat("-Z", "Y").to_euler()
    if name == "Bottom":
        cam.rotation_euler.rotate_axis("Z", 3.14159265359)
    cam.data.dof.use_dof = name in {"Handle", "Control", "Air", "Rail", "Lower", "RearVent"}
    if cam.data.dof.use_dof:
        cam.data.dof.focus_distance = (cam.location - Vector(target) * 0.001).length
        cam.data.dof.aperture_fstop = {"Handle": 19, "Rail": 15, "Control": 28, "Lower": 35}.get(name, 24)
        cam.data.dof.focus_distance -= {"Handle": 0.008, "Rail": 0.006, "Control": 0.008}.get(name, 0)
        cam.data.dof.aperture_blades = 8
    cam.data.type = "ORTHO" if lens < 0 else "PERSP"
    if lens < 0:
        cam.data.ortho_scale = -lens * 0.001
    else:
        cam.data.lens = lens
    s.render.resolution_x = x
    s.render.resolution_y = y
    s.render.filepath = str(work / (args.prefix + name + ".png"))
    bpy.ops.render.render(write_still=True)
